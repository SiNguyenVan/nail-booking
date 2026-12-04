const db = require('../config/db');

const SORT_COLUMNS = {
  id: 's.id',
  name: 's.name',
  price: 's.price',
  duration_minutes: 's.duration_minutes',
};

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function searchAndPaginate({
  search = '',
  categoryId = null,
  minPrice = null,
  maxPrice = null,
  page = 1,
  limit = 10,
  sortBy = 'id',
  sortOrder = 'asc',
} = {}) {
  const conditions = [
    's.is_active = 1',
    's.is_deleted = 0',
    '(s.category_id IS NULL OR (c.is_active = 1 AND c.is_deleted = 0))',
  ];
  const params = {};

  if (search) {
    conditions.push(
      "(lower(s.name) LIKE lower(@search) ESCAPE '\\' OR lower(COALESCE(s.description, '')) LIKE lower(@search) ESCAPE '\\')"
    );
    params.search = `%${escapeLike(search)}%`;
  }

  if (categoryId !== null) {
    conditions.push('s.category_id = @categoryId');
    params.categoryId = categoryId;
  }

  if (minPrice !== null) {
    conditions.push('s.price >= @minPrice');
    params.minPrice = minPrice;
  }

  if (maxPrice !== null) {
    conditions.push('s.price <= @maxPrice');
    params.maxPrice = maxPrice;
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const orderCol = SORT_COLUMNS[sortBy] || SORT_COLUMNS.id;
  const orderDir = sortOrder === 'desc' ? 'DESC' : 'ASC';
  const offset = (page - 1) * limit;

  const countSql = `
    SELECT COUNT(*) AS total
    FROM services s
    LEFT JOIN categories c ON c.id = s.category_id
    ${whereClause}
  `;
  const { total } = db.prepare(countSql).get(params);

  const dataSql = `
    SELECT
      s.id,
      s.category_id,
      c.name AS category_name,
      s.name,
      s.description,
      s.image,
      s.price,
      s.duration_minutes,
      s.is_active
    FROM services s
    LEFT JOIN categories c ON c.id = s.category_id
    ${whereClause}
    ORDER BY ${orderCol} ${orderDir}, s.id ASC
    LIMIT @limit OFFSET @offset
  `;

  const items = db.prepare(dataSql).all({
    ...params,
    limit,
    offset,
  });

  return { items, total };
}

function findAllActive() {
  const sql = `
    SELECT
      s.id,
      s.category_id,
      c.name AS category_name,
      s.name,
      s.description,
      s.image,
      s.price,
      s.duration_minutes,
      s.is_active
    FROM services s
    LEFT JOIN categories c ON c.id = s.category_id
    WHERE s.is_active = 1
      AND s.is_deleted = 0
      AND (s.category_id IS NULL OR (c.is_active = 1 AND c.is_deleted = 0))
    ORDER BY COALESCE(c.display_order, 9999) ASC, s.id ASC
  `;
  return db.prepare(sql).all();
}

function findById(id) {
  const sql = `
    SELECT
      s.id,
      s.category_id,
      c.name AS category_name,
      s.name,
      s.description,
      s.image,
      s.price,
      s.duration_minutes,
      s.is_active,
      s.is_deleted
    FROM services s
    LEFT JOIN categories c ON c.id = s.category_id
    WHERE s.id = @id
    LIMIT 1
  `;

  return db.prepare(sql).get({ id });
}

function create({
  category_id = null,
  name,
  description = null,
  image = null,
  price,
  duration_minutes,
  is_active = 1,
  is_deleted = 0,
}) {
  const stmt = db.prepare(`
    INSERT INTO services (
      category_id, name, description, image, price, duration_minutes, is_active, is_deleted
    )
    VALUES (
      @category_id, @name, @description, @image, @price, @duration_minutes, @is_active, @is_deleted
    )
  `);

  const info = stmt.run({
    category_id,
    name,
    description,
    image,
    price,
    duration_minutes,
    is_active: is_active ? 1 : 0,
    is_deleted: is_deleted ? 1 : 0,
  });

  return findById(Number(info.lastInsertRowid));
}

function findStaffByServiceId(serviceId) {
  const sql = `
    SELECT
      st.id,
      st.name,
      st.phone,
      st.image,
      ss.custom_price,
      COALESCE(ss.custom_price, s.price) AS effective_price
    FROM staff_services ss
    INNER JOIN staff st ON st.id = ss.staff_id
    INNER JOIN services s ON s.id = ss.service_id
    WHERE ss.service_id = @serviceId
      AND st.is_active = 1
      AND st.is_deleted = 0
    ORDER BY st.id ASC
  `;
  return db.prepare(sql).all({ serviceId });
}

function replaceStaff(serviceId, staffItems) {
  const tx = db.transaction((items) => {
    db.prepare('DELETE FROM staff_services WHERE service_id = @serviceId').run({ serviceId });
    const insert = db.prepare(`
      INSERT INTO staff_services (staff_id, service_id, custom_price)
      VALUES (@staff_id, @serviceId, @custom_price)
    `);
    for (const item of items) {
      insert.run({
        staff_id: item.staff_id,
        serviceId,
        custom_price: item.custom_price ?? null,
      });
    }
  });

  tx(staffItems);
  return findStaffByServiceId(serviceId);
}

module.exports = {
  searchAndPaginate,
  findAllActive,
  findById,
  findStaffByServiceId,
  replaceStaff,
  create,
};
