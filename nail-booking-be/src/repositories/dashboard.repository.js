const db = require('../config/db');

function parseStaffIds(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(Number).filter((n) => Number.isInteger(n) && n > 0) : [];
  } catch {
    return [];
  }
}

function getKpis({ from = null, to = null } = {}) {
  const conditions = [];
  const params = {};

  if (from) {
    conditions.push('substr(start_at, 1, 10) >= @from');
    params.from = from;
  }
  if (to) {
    conditions.push('substr(start_at, 1, 10) <= @to');
    params.to = to;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      COALESCE(SUM(CASE WHEN status NOT IN ('CANCELLED', 'NO_SHOW') THEN total_price ELSE 0 END), 0) AS active_revenue,
      COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN total_price ELSE 0 END), 0) AS completed_revenue,
      COUNT(CASE WHEN status NOT IN ('CANCELLED', 'NO_SHOW') THEN 1 END) AS active_appointments_count,
      COUNT(CASE WHEN status = 'PENDING' THEN 1 END) AS pending_appointments_count,
      COUNT(CASE WHEN status = 'CONFIRMED' THEN 1 END) AS confirmed_appointments_count,
      COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END) AS completed_appointments_count,
      COUNT(CASE WHEN status IN ('CANCELLED', 'NO_SHOW') THEN 1 END) AS cancelled_appointments_count,
      COUNT(*) AS total_appointments_count
    FROM appointments
    ${whereClause}
  `;

  return db.prepare(sql).get(params);
}

function getDailyRevenueByCategory(startDate, endDate) {
  const sql = `
    SELECT
      substr(a.start_at, 1, 10) AS date,
      COALESCE(c.name, 'Inne') AS category_name,
      COALESCE(SUM(aps.price_at_booking), 0) AS revenue,
      COUNT(DISTINCT a.id) AS appointments_count
    FROM appointments a
    INNER JOIN appointment_services aps ON aps.appointment_id = a.id
    INNER JOIN services s ON s.id = aps.service_id
    LEFT JOIN categories c ON c.id = s.category_id
    WHERE a.status NOT IN ('CANCELLED', 'NO_SHOW')
      AND substr(a.start_at, 1, 10) >= @startDate
      AND substr(a.start_at, 1, 10) <= @endDate
    GROUP BY substr(a.start_at, 1, 10), COALESCE(c.name, 'Inne')
    ORDER BY date ASC
  `;

  return db.prepare(sql).all({ startDate, endDate });
}

function attachStaffAndServices(rows) {
  if (rows.length === 0) return [];

  const apptIds = rows.map((r) => r.id);
  const apptPlaceholders = apptIds.map(() => '?').join(', ');

  const serviceRows = db
    .prepare(`
      SELECT aps.appointment_id, s.name
      FROM appointment_services aps
      INNER JOIN services s ON s.id = aps.service_id
      WHERE aps.appointment_id IN (${apptPlaceholders})
      ORDER BY aps.id ASC
    `)
    .all(...apptIds);

  const servicesMap = new Map();
  for (const row of serviceRows) {
    if (!servicesMap.has(row.appointment_id)) servicesMap.set(row.appointment_id, []);
    servicesMap.get(row.appointment_id).push({ name: row.name });
  }

  const allStaffIds = new Set();
  const parsedStaffPerRow = rows.map((r) => {
    const ids = parseStaffIds(r.staff_ids);
    ids.forEach((id) => allStaffIds.add(id));
    return ids;
  });

  const staffMap = new Map();
  if (allStaffIds.size > 0) {
    const idList = Array.from(allStaffIds);
    const staffPlaceholders = idList.map(() => '?').join(', ');
    const staffRows = db
      .prepare(`SELECT id, name FROM staff WHERE id IN (${staffPlaceholders})`)
      .all(...idList);
    for (const st of staffRows) {
      staffMap.set(st.id, st.name);
    }
  }

  return rows.map((row, idx) => {
    const staffIds = parsedStaffPerRow[idx];
    const staffNames = staffIds.map((id) => staffMap.get(id)).filter(Boolean);
    const { staff_ids: _rawStaffIds, ...rest } = row;
    return {
      ...rest,
      staff_ids: staffIds,
      staff_name: staffNames.join(', '),
      appointment_services: servicesMap.get(row.id) || [],
    };
  });
}

function getPendingAppointments(limit = 5) {
  const countRow = db
    .prepare("SELECT COUNT(*) AS total FROM appointments WHERE status = 'PENDING'")
    .get();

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
      a.created_at
    FROM appointments a
    WHERE a.status = 'PENDING'
    ORDER BY a.start_at ASC, a.id ASC
    LIMIT @limit
  `;

  const rows = db.prepare(sql).all({ limit });
  return {
    total_pending: countRow.total,
    items: attachStaffAndServices(rows),
  };
}

function getUpcomingAppointments(limit = 6) {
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
      a.created_at
    FROM appointments a
    ORDER BY a.start_at DESC, a.id DESC
    LIMIT @limit
  `;

  const rows = db.prepare(sql).all({ limit });
  return attachStaffAndServices(rows);
}

module.exports = {
  getKpis,
  getDailyRevenueByCategory,
  getPendingAppointments,
  getUpcomingAppointments,
};
