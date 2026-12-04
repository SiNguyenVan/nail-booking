const db = require('../config/db');

function findAll() {
  const sql = `
    SELECT
      c.id,
      c.name,
      c.description,
      c.display_order,
      c.is_active,
      COUNT(CASE WHEN s.is_active = 1 AND s.is_deleted = 0 THEN 1 END) AS service_count
    FROM categories c
    LEFT JOIN services s ON s.category_id = c.id
    WHERE c.is_active = 1 AND c.is_deleted = 0
    GROUP BY c.id
    ORDER BY c.display_order ASC, c.id ASC
  `;

  return db.prepare(sql).all();
}

function findById(id) {
  const sql = `
    SELECT id, name, description, display_order, is_active, is_deleted
    FROM categories
    WHERE id = @id
    LIMIT 1
  `;

  return db.prepare(sql).get({ id });
}

function findByName(name) {
  const sql = `
    SELECT id, name, description, display_order, is_active, is_deleted
    FROM categories
    WHERE lower(name) = lower(@name)
    LIMIT 1
  `;

  return db.prepare(sql).get({ name });
}

function create({ name, description = null, display_order = 0, is_active = 1, is_deleted = 0 }) {
  const stmt = db.prepare(`
    INSERT INTO categories (name, description, display_order, is_active, is_deleted)
    VALUES (@name, @description, @display_order, @is_active, @is_deleted)
  `);

  const info = stmt.run({
    name,
    description,
    display_order,
    is_active: is_active ? 1 : 0,
    is_deleted: is_deleted ? 1 : 0,
  });

  return findById(Number(info.lastInsertRowid));
}

module.exports = {
  findAll,
  findById,
  findByName,
  create,
};
