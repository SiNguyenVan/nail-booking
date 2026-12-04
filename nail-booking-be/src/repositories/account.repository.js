const db = require('../config/db');

function findByEmailOrPhone(identifier) {
  const sql = `
    SELECT id, name, email, phone, password_hash, role, locale, is_active, created_at
    FROM accounts
    WHERE lower(email) = lower(@identifier) OR phone = @identifier
    LIMIT 1
  `;

  return db.prepare(sql).get({ identifier });
}

function findById(id) {
  const sql = `
    SELECT id, name, email, phone, role, locale, is_active, created_at
    FROM accounts
    WHERE id = @id
    LIMIT 1
  `;

  return db.prepare(sql).get({ id });
}

module.exports = {
  findByEmailOrPhone,
  findById,
};
