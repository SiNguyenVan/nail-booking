const db = require('../config/db');

const SORT_COLUMNS = {
  id: 'a.id',
  start_at: 'a.start_at',
  created_at: 'a.created_at',
  total_price: 'a.total_price',
};

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function parseStaffIds(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(Number).filter((n) => Number.isInteger(n) && n > 0) : [];
  } catch {
    return [];
  }
}

function attachStaffInfo(rows) {
  if (rows.length === 0) return [];

  const allStaffIds = new Set();
  const parsedPerRow = rows.map((row) => {
    const ids = parseStaffIds(row.staff_ids);
    ids.forEach((id) => allStaffIds.add(id));
    return ids;
  });

  const staffMap = new Map();
  if (allStaffIds.size > 0) {
    const idList = Array.from(allStaffIds);
    const placeholders = idList.map(() => '?').join(', ');
    const staffRows = db
      .prepare(`SELECT id, name, phone FROM staff WHERE id IN (${placeholders})`)
      .all(...idList);
    for (const st of staffRows) {
      staffMap.set(st.id, st);
    }
  }

  return rows.map((row, idx) => {
    const staffIds = parsedPerRow[idx];
    const staffMembers = staffIds.map((id) => staffMap.get(id)).filter(Boolean);
    const primary = staffMembers[0] || null;
    const { staff_ids: _rawStaffIds, ...rest } = row;
    return {
      ...rest,
      staff_ids: staffIds,
      staff_name: staffMembers.map((s) => s.name).join(', '),
      staff_phone: primary ? primary.phone : null,
    };
  });
}

function searchAndPaginate({
  search = '',
  status = null,
  staffId = null,
  staffName = '',
  date = null,
  from = null,
  to = null,
  page = 1,
  limit = 10,
  sortBy = 'start_at',
  sortOrder = 'desc',
} = {}) {
  const conditions = [];
  const params = {};

  if (search) {
    conditions.push(`(
      lower(a.customer_name) LIKE lower(@search) ESCAPE '\\'
      OR a.customer_phone LIKE @search ESCAPE '\\'
      OR lower(COALESCE(a.customer_email, '')) LIKE lower(@search) ESCAPE '\\'
      OR EXISTS (
        SELECT 1
        FROM json_each(a.staff_ids) js
        INNER JOIN staff st ON st.id = js.value
        WHERE lower(st.name) LIKE lower(@search) ESCAPE '\\'
      )
    )`);
    params.search = `%${escapeLike(search)}%`;
  }

  if (status) {
    conditions.push('a.status = @status');
    params.status = status;
  }

  if (staffId !== null) {
    conditions.push('EXISTS (SELECT 1 FROM json_each(a.staff_ids) js WHERE js.value = @staffId)');
    params.staffId = staffId;
  }

  if (staffName) {
    conditions.push(`EXISTS (
      SELECT 1
      FROM json_each(a.staff_ids) js
      INNER JOIN staff st ON st.id = js.value
      WHERE lower(st.name) LIKE lower(@staffName) ESCAPE '\\'
    )`);
    params.staffName = `%${escapeLike(staffName)}%`;
  }

  if (date) {
    conditions.push('substr(a.start_at, 1, 10) = @date');
    params.date = date;
  }

  if (from) {
    conditions.push('a.start_at >= @from');
    params.from = from;
  }

  if (to) {
    conditions.push('a.start_at <= @to');
    params.to = to;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderCol = SORT_COLUMNS[sortBy] || SORT_COLUMNS.start_at;
  const orderDir = sortOrder === 'asc' ? 'ASC' : 'DESC';
  const offset = (page - 1) * limit;

  const sql = `
    SELECT
      a.id,
      a.staff_ids,
      a.customer_name,
      a.customer_phone,
      a.customer_email,
      a.start_at,
      a.end_at,
      a.status,
      a.total_price,
      a.note,
      a.cancel_reason,
      a.created_at,
      COUNT(*) OVER() AS total_count
    FROM appointments a
    ${whereClause}
    ORDER BY ${orderCol} ${orderDir}, a.id DESC
    LIMIT @limit OFFSET @offset
  `;

  const rows = db.prepare(sql).all({
    ...params,
    limit,
    offset,
  });

  if (rows.length === 0) {
    let total = 0;
    if (page > 1) {
      const countSql = `SELECT COUNT(*) AS total FROM appointments a ${whereClause}`;
      total = db.prepare(countSql).get(params).total;
    }
    return { items: [], total };
  }

  const total = rows[0].total_count;
  const appointmentIds = rows.map((row) => row.id);
  const placeholders = appointmentIds.map(() => '?').join(', ');

  const servicesSql = `
    SELECT
      aps.appointment_id,
      s.name
    FROM appointment_services aps
    INNER JOIN services s ON s.id = aps.service_id
    WHERE aps.appointment_id IN (${placeholders})
    ORDER BY aps.id ASC
  `;

  const serviceRows = db.prepare(servicesSql).all(...appointmentIds);
  const servicesByApptId = new Map();

  for (const row of serviceRows) {
    if (!servicesByApptId.has(row.appointment_id)) {
      servicesByApptId.set(row.appointment_id, []);
    }
    servicesByApptId.get(row.appointment_id).push({ name: row.name });
  }

  const withStaff = attachStaffInfo(
    rows.map(({ total_count: _totalCount, ...appt }) => appt)
  );

  const items = withStaff.map((appt) => ({
    ...appt,
    appointment_services: servicesByApptId.get(appt.id) || [],
  }));

  return { items, total };
}

function findById(id) {
  const sql = `
    SELECT
      a.id,
      a.staff_ids,
      a.customer_name,
      a.customer_phone,
      a.customer_email,
      a.start_at,
      a.end_at,
      a.status,
      a.total_price,
      a.note,
      a.cancel_reason,
      a.created_at
    FROM appointments a
    WHERE a.id = @id
    LIMIT 1
  `;
  const row = db.prepare(sql).get({ id });
  if (!row) return null;
  return attachStaffInfo([row])[0];
}

function findServicesByAppointmentId(appointmentId) {
  const sql = `
    SELECT
      aps.id,
      aps.appointment_id,
      aps.service_id,
      s.name AS service_name,
      s.image AS service_image,
      aps.price_at_booking,
      aps.duration_at_booking
    FROM appointment_services aps
    INNER JOIN services s ON s.id = aps.service_id
    WHERE aps.appointment_id = @appointmentId
    ORDER BY aps.id ASC
  `;

  return db.prepare(sql).all({ appointmentId });
}

function hasOverlappingAppointment(staffIds, startAt, endAt) {
  const placeholders = staffIds.map(() => '?').join(', ');
  const sql = `
    SELECT a.id
    FROM appointments a
    INNER JOIN json_each(a.staff_ids) js
    WHERE js.value IN (${placeholders})
      AND a.status NOT IN ('CANCELLED', 'NO_SHOW')
      AND a.start_at < ?
      AND a.end_at > ?
    LIMIT 1
  `;
  return Boolean(db.prepare(sql).get(...staffIds, endAt, startAt));
}

function findStaffCustomPrices(primaryStaffId, serviceIds) {
  if (!primaryStaffId || serviceIds.length === 0) return new Map();
  const placeholders = serviceIds.map(() => '?').join(', ');
  const rows = db
    .prepare(`
      SELECT service_id, custom_price
      FROM staff_services
      WHERE staff_id = ? AND service_id IN (${placeholders})
    `)
    .all(primaryStaffId, ...serviceIds);

  const map = new Map();
  for (const r of rows) {
    if (r.custom_price !== null && r.custom_price !== undefined) {
      map.set(r.service_id, r.custom_price);
    }
  }
  return map;
}

function create({
  staff_ids,
  customer_name,
  customer_phone,
  customer_email,
  start_at,
  end_at,
  total_price,
  note = null,
  items = [],
}) {
  const tx = db.transaction(() => {
    const info = db
      .prepare(`
        INSERT INTO appointments (
          staff_ids, customer_name, customer_phone, customer_email,
          start_at, end_at, status, total_price, note
        )
        VALUES (
          @staff_ids, @customer_name, @customer_phone, @customer_email,
          @start_at, @end_at, 'PENDING', @total_price, @note
        )
      `)
      .run({
        staff_ids: JSON.stringify(staff_ids),
        customer_name,
        customer_phone,
        customer_email,
        start_at,
        end_at,
        total_price,
        note,
      });

    const appointmentId = Number(info.lastInsertRowid);

    const insertService = db.prepare(`
      INSERT INTO appointment_services (
        appointment_id, service_id, price_at_booking, duration_at_booking
      )
      VALUES (@appointment_id, @service_id, @price_at_booking, @duration_at_booking)
    `);
    for (const item of items) {
      insertService.run({
        appointment_id: appointmentId,
        service_id: item.service_id,
        price_at_booking: item.price_at_booking,
        duration_at_booking: item.duration_at_booking,
      });
    }

    return appointmentId;
  });

  const createdId = tx();
  const created = findById(createdId);
  const appointment_services = findServicesByAppointmentId(createdId);
  return {
    ...created,
    appointment_services,
  };
}

function countByDateAndStatusForMonth(month) {
  const sql = `
    SELECT
      substr(start_at, 1, 10) AS date,
      status,
      COUNT(*) AS count
    FROM appointments
    WHERE substr(start_at, 1, 7) = @month
    GROUP BY substr(start_at, 1, 10), status
    ORDER BY date ASC, status ASC
  `;
  return db.prepare(sql).all({ month });
}

function updateStatus(id, { status, cancel_reason = undefined }) {
  if (cancel_reason !== undefined) {
    db.prepare(`
      UPDATE appointments
      SET status = @status, cancel_reason = @cancel_reason
      WHERE id = @id
    `).run({ id, status, cancel_reason });
  } else {
    db.prepare(`
      UPDATE appointments
      SET status = @status
      WHERE id = @id
    `).run({ id, status });
  }

  return findById(id);
}

function findActiveStaff() {
  const sql = `
    SELECT id, name, phone, bio, image, is_active
    FROM staff
    WHERE is_active = 1 AND is_deleted = 0
    ORDER BY id ASC
  `;
  return db.prepare(sql).all();
}

module.exports = {
  searchAndPaginate,
  findById,
  findServicesByAppointmentId,
  hasOverlappingAppointment,
  findStaffCustomPrices,
  create,
  countByDateAndStatusForMonth,
  updateStatus,
  findActiveStaff,
};
