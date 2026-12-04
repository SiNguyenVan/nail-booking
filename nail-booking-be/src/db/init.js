require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // Migrate legacy appointments table that still has staff_id FK column
  const apptTableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='appointments'")
    .get();

  if (apptTableExists) {
    const apptCols = db.prepare('PRAGMA table_info(appointments)').all().map((c) => c.name);
    if (apptCols.includes('staff_id')) {
      const hasStaffIds = apptCols.includes('staff_ids');
      db.exec(`
        PRAGMA foreign_keys = OFF;
        DROP TRIGGER IF EXISTS trg_appointments_no_overlap_insert;
        DROP TRIGGER IF EXISTS trg_appointments_no_overlap_update;
        DROP INDEX IF EXISTS idx_appointments_staff_start;
        DROP INDEX IF EXISTS idx_appointment_staff_staff;
        DROP TABLE IF EXISTS appointment_staff;

        CREATE TABLE appointments_new (
          id             INTEGER PRIMARY KEY AUTOINCREMENT,
          staff_ids      TEXT    NOT NULL DEFAULT '[]',
          customer_name  TEXT    NOT NULL,
          customer_phone TEXT    NOT NULL
                         CHECK (
                             length(customer_phone) BETWEEN 9 AND 16
                             AND customer_phone GLOB '+[1-9]*'
                             AND substr(customer_phone, 2) NOT GLOB '*[^0-9]*'
                         ),
          customer_email TEXT,
          start_at       TEXT    NOT NULL,
          end_at         TEXT    NOT NULL,
          status         TEXT    NOT NULL DEFAULT 'PENDING'
                         CHECK (status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS',
                                           'COMPLETED', 'CANCELLED', 'NO_SHOW')),
          total_price    INTEGER NOT NULL DEFAULT 0 CHECK (total_price >= 0),
          note           TEXT,
          cancel_reason  TEXT,
          created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
          CHECK (end_at > start_at)
        );

        INSERT INTO appointments_new (
          id, staff_ids, customer_name, customer_phone, customer_email,
          start_at, end_at, status, total_price, note, cancel_reason, created_at
        )
        SELECT
          id,
          ${hasStaffIds ? "CASE WHEN staff_ids IS NOT NULL AND staff_ids != '[]' THEN staff_ids ELSE '[' || staff_id || ']' END" : "'[' || staff_id || ']'"},
          customer_name, customer_phone, customer_email,
          start_at, end_at, status, total_price, note, cancel_reason, created_at
        FROM appointments;

        DROP TABLE appointments;
        ALTER TABLE appointments_new RENAME TO appointments;
        PRAGMA foreign_keys = ON;
      `);
    }
  }

  db.exec(schemaSql);

  const serviceCols = db.prepare('PRAGMA table_info(services)').all().map((c) => c.name);
  if (!serviceCols.includes('image')) {
    db.exec('ALTER TABLE services ADD COLUMN image TEXT');
  }
  if (serviceCols.includes('vat_rate')) {
    db.exec('ALTER TABLE services DROP COLUMN vat_rate');
  }

  const staffCols = db.prepare('PRAGMA table_info(staff)').all().map((c) => c.name);
  if (!staffCols.includes('image')) {
    db.exec('ALTER TABLE staff ADD COLUMN image TEXT');
  }
  if (!staffCols.includes('is_deleted')) {
    db.exec('ALTER TABLE staff ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0');
  }
}

if (require.main === module) {
  initDb();
  console.log('Database schema initialized successfully.');
  db.close();
}

module.exports = { initDb };
