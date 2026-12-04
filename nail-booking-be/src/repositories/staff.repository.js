const db = require('../config/db');

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function searchAndPaginate({ search = '', activeOnly = false, page = 1, limit = 10 } = {}) {
  const conditions = ['is_deleted = 0'];
  const params = {};

  if (activeOnly) {
    conditions.push('is_active = 1');
  }

  if (search) {
    conditions.push(`(
      lower(name) LIKE lower(@search) ESCAPE '\\'
      OR COALESCE(phone, '') LIKE @search ESCAPE '\\'
      OR lower(COALESCE(bio, '')) LIKE lower(@search) ESCAPE '\\'
    )`);
    params.search = `%${escapeLike(search)}%`;
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const offset = (page - 1) * limit;

  const sql = `
    SELECT
      id,
      name,
      phone,
      bio,
      image,
      is_active,
      is_deleted,
      COUNT(*) OVER() AS total_count
    FROM staff
    ${whereClause}
    ORDER BY id ASC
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
      const countSql = `SELECT COUNT(*) AS total FROM staff ${whereClause}`;
      total = db.prepare(countSql).get(params).total;
    }
    return { items: [], total };
  }

  const total = rows[0].total_count;
  const items = rows.map(({ total_count: _totalCount, ...staff }) => staff);

  return { items, total };
}

function findAllActive({ serviceIds = [] } = {}) {
  let rows;
  if (serviceIds.length > 0) {
    const placeholders = serviceIds.map(() => '?').join(', ');
    const sql = `
      SELECT st.id, st.name, st.phone, st.bio, st.image, st.is_active, st.is_deleted
      FROM staff st
      INNER JOIN staff_services ss ON ss.staff_id = st.id
      WHERE st.is_active = 1
        AND st.is_deleted = 0
        AND ss.service_id IN (${placeholders})
      GROUP BY st.id
      HAVING COUNT(DISTINCT ss.service_id) = ?
      ORDER BY st.id ASC
    `;
    rows = db.prepare(sql).all(...serviceIds, serviceIds.length);
  } else {
    const sql = `
      SELECT id, name, phone, bio, image, is_active, is_deleted
      FROM staff
      WHERE is_active = 1 AND is_deleted = 0
      ORDER BY id ASC
    `;
    rows = db.prepare(sql).all();
  }

  if (rows.length === 0) return [];

  const staffIds = rows.map((r) => r.id);
  const placeholders = staffIds.map(() => '?').join(', ');
  const links = db
    .prepare(`
      SELECT staff_id, service_id
      FROM staff_services
      WHERE staff_id IN (${placeholders})
      ORDER BY service_id ASC
    `)
    .all(...staffIds);

  const serviceIdsByStaff = new Map();
  for (const link of links) {
    if (!serviceIdsByStaff.has(link.staff_id)) {
      serviceIdsByStaff.set(link.staff_id, []);
    }
    serviceIdsByStaff.get(link.staff_id).push(link.service_id);
  }

  return rows.map((row) => ({
    ...row,
    service_ids: serviceIdsByStaff.get(row.id) || [],
  }));
}

function findById(id) {
  const sql = `
    SELECT id, name, phone, bio, image, is_active, is_deleted
    FROM staff
    WHERE id = @id AND is_deleted = 0
    LIMIT 1
  `;

  return db.prepare(sql).get({ id });
}

function create({ name, phone, bio = null, image = null, is_active = 1, is_deleted = 0 }) {
  const stmt = db.prepare(`
    INSERT INTO staff (name, phone, bio, image, is_active, is_deleted)
    VALUES (@name, @phone, @bio, @image, @is_active, @is_deleted)
  `);

  const info = stmt.run({
    name,
    phone,
    bio,
    image,
    is_active: is_active ? 1 : 0,
    is_deleted: is_deleted ? 1 : 0,
  });

  const sql = `
    SELECT id, name, phone, bio, image, is_active, is_deleted
    FROM staff
    WHERE id = @id
    LIMIT 1
  `;

  return db.prepare(sql).get({ id: Number(info.lastInsertRowid) });
}

function update(id, fields) {
  const allowed = ['name', 'phone', 'bio', 'image', 'is_active', 'is_deleted'];
  const setClauses = [];
  const params = { id };

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      setClauses.push(`${key} = @${key}`);
      params[key] = fields[key];
    }
  }

  if (setClauses.length === 0) {
    return findById(id);
  }

  const sql = `
    UPDATE staff
    SET ${setClauses.join(', ')}
    WHERE id = @id AND is_deleted = 0
  `;
  db.prepare(sql).run(params);

  return db
    .prepare('SELECT id, name, phone, bio, image, is_active, is_deleted FROM staff WHERE id = @id LIMIT 1')
    .get({ id });
}

function softDelete(id) {
  const stmt = db.prepare(`
    UPDATE staff
    SET is_deleted = 1, is_active = 0
    WHERE id = @id AND is_deleted = 0
  `);
  return stmt.run({ id }).changes > 0;
}

function findWorkingHoursByStaffId(staffId) {
  const sql = `
    SELECT id, day_of_week, start_time, end_time
    FROM working_hours
    WHERE staff_id = @staffId
    ORDER BY day_of_week ASC, start_time ASC
  `;
  return db.prepare(sql).all({ staffId });
}

function findServicesByStaffId(staffId) {
  const sql = `
    SELECT
      s.id,
      s.name,
      s.price AS default_price,
      ss.custom_price,
      COALESCE(ss.custom_price, s.price) AS effective_price,
      s.duration_minutes
    FROM staff_services ss
    INNER JOIN services s ON s.id = ss.service_id
    WHERE ss.staff_id = @staffId AND s.is_deleted = 0
    ORDER BY s.id ASC
  `;
  return db.prepare(sql).all({ staffId });
}

function replaceWorkingHours(staffId, workingHours) {
  const tx = db.transaction((items) => {
    db.prepare('DELETE FROM working_hours WHERE staff_id = @staffId').run({ staffId });
    const insert = db.prepare(`
      INSERT INTO working_hours (staff_id, day_of_week, start_time, end_time)
      VALUES (@staffId, @day_of_week, @start_time, @end_time)
    `);
    for (const item of items) {
      insert.run({
        staffId,
        day_of_week: item.day_of_week,
        start_time: item.start_time,
        end_time: item.end_time,
      });
    }
  });

  tx(workingHours);
  return findWorkingHoursByStaffId(staffId);
}

function replaceServices(staffId, services) {
  const tx = db.transaction((items) => {
    db.prepare('DELETE FROM staff_services WHERE staff_id = @staffId').run({ staffId });
    const insert = db.prepare(`
      INSERT INTO staff_services (staff_id, service_id, custom_price)
      VALUES (@staffId, @service_id, @custom_price)
    `);
    for (const item of items) {
      insert.run({
        staffId,
        service_id: item.service_id,
        custom_price: item.custom_price ?? null,
      });
    }
  });

  tx(services);
  return findServicesByStaffId(staffId);
}

module.exports = {
  searchAndPaginate,
  findAllActive,
  findById,
  findWorkingHoursByStaffId,
  findServicesByStaffId,
  replaceWorkingHours,
  replaceServices,
  create,
  update,
  softDelete,
};
