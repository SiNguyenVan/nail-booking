-- Nail booking app - MVP schema (SQLite / better-sqlite3)
-- Quy ước: mọi cột giá lưu bằng GROSZE (1 PLN = 100 gr). Ví dụ 120,00 zł = 12000.
-- Quy ước thời gian:
--   - TIME: 'HH:MM' (24h, zero-padded, VD '09:00')
--   - TIMESTAMPTZ: ISO-8601 UTC ('YYYY-MM-DDTHH:MM:SSZ')

PRAGMA foreign_keys = ON;

-- 1. Thợ nail
CREATE TABLE IF NOT EXISTS staff (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    phone      TEXT,
    bio        TEXT,
    image      TEXT,
    is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1))
);

-- 2. Danh mục dịch vụ
CREATE TABLE IF NOT EXISTS categories (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL UNIQUE,
    description   TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted    INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1))
);

-- 3. Dịch vụ
CREATE TABLE IF NOT EXISTS services (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id      INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    name             TEXT    NOT NULL,
    description      TEXT,
    image            TEXT,
    price            INTEGER NOT NULL CHECK (price >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    is_deleted       INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1))
);

-- 3. Thợ nào làm được dịch vụ nào
CREATE TABLE IF NOT EXISTS staff_services (
    staff_id     INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    service_id   INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    custom_price INTEGER CHECK (custom_price IS NULL OR custom_price >= 0), -- NULL = dùng giá mặc định
    PRIMARY KEY (staff_id, service_id)
);

-- 4. Giờ làm việc (day_of_week: 1 = Thứ 2 ... 7 = Chủ nhật)
CREATE TABLE IF NOT EXISTS working_hours (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_id    INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time  TEXT    NOT NULL,
    end_time    TEXT    NOT NULL,
    CHECK (end_time > start_time),
    UNIQUE (staff_id, day_of_week, start_time)
);

-- 5. Lịch hẹn (khách đặt dạng guest: lưu thông tin ngay trên lịch)
CREATE TABLE IF NOT EXISTS appointments (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    staff_ids      TEXT    NOT NULL DEFAULT '[]', -- Mảng JSON các staff_id, VD '[1,2]'
    customer_name  TEXT    NOT NULL,
    customer_phone TEXT    NOT NULL
                   CHECK (
                       length(customer_phone) BETWEEN 9 AND 16
                       AND customer_phone GLOB '+[1-9]*'
                       AND substr(customer_phone, 2) NOT GLOB '*[^0-9]*'
                   ), -- Tương đương ^\+[1-9][0-9]{7,14}$ (VD +48501234567)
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

-- Chống double booking cho mọi nhân viên trong mảng staff_ids (bỏ qua lịch đã hủy/no-show)
CREATE TRIGGER IF NOT EXISTS trg_appointments_no_overlap_insert
BEFORE INSERT ON appointments
WHEN NEW.status NOT IN ('CANCELLED', 'NO_SHOW')
BEGIN
    SELECT RAISE(ABORT, 'Overlapping appointment for this staff member')
    WHERE EXISTS (
        SELECT 1
        FROM appointments a
        INNER JOIN json_each(a.staff_ids) AS existing_s
        INNER JOIN json_each(NEW.staff_ids) AS new_s ON new_s.value = existing_s.value
        WHERE a.status NOT IN ('CANCELLED', 'NO_SHOW')
          AND a.start_at < NEW.end_at
          AND a.end_at > NEW.start_at
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_appointments_no_overlap_update
BEFORE UPDATE ON appointments
WHEN NEW.status NOT IN ('CANCELLED', 'NO_SHOW')
BEGIN
    SELECT RAISE(ABORT, 'Overlapping appointment for this staff member')
    WHERE EXISTS (
        SELECT 1
        FROM appointments a
        INNER JOIN json_each(a.staff_ids) AS existing_s
        INNER JOIN json_each(NEW.staff_ids) AS new_s ON new_s.value = existing_s.value
        WHERE a.id != NEW.id
          AND a.status NOT IN ('CANCELLED', 'NO_SHOW')
          AND a.start_at < NEW.end_at
          AND a.end_at > NEW.start_at
    );
END;

-- 6. Dịch vụ trong lịch hẹn (snapshot giá và thời lượng lúc đặt)
CREATE TABLE IF NOT EXISTS appointment_services (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id      INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    service_id          INTEGER NOT NULL REFERENCES services(id),
    price_at_booking    INTEGER NOT NULL CHECK (price_at_booking >= 0),
    duration_at_booking INTEGER NOT NULL CHECK (duration_at_booking > 0)
);

-- 7. Tài khoản (Admin / Customer)
CREATE TABLE IF NOT EXISTS accounts (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT,
    phone         TEXT
                  CHECK (
                      phone IS NULL OR (
                          length(phone) BETWEEN 9 AND 16
                          AND phone GLOB '+[1-9]*'
                          AND substr(phone, 2) NOT GLOB '*[^0-9]*'
                      )
                  ), -- VD +48501234567
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'CUSTOMER'
                  CHECK (role IN ('ADMIN', 'CUSTOMER')),
    locale        TEXT    NOT NULL DEFAULT 'pl'
                  CHECK (locale IN ('pl', 'en', 'uk', 'vi')),
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    CHECK (email IS NOT NULL OR phone IS NOT NULL) -- phải có ít nhất 1 cách đăng nhập
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_services_category         ON services (category_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start_at     ON appointments (start_at);
CREATE INDEX IF NOT EXISTS idx_appointments_phone        ON appointments (customer_phone, start_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointment_services_appt ON appointment_services (appointment_id);
CREATE INDEX IF NOT EXISTS idx_working_hours_staff_day   ON working_hours (staff_id, day_of_week);

-- Email không phân biệt hoa thường, phone là duy nhất (NULL được phép trùng nhau)
CREATE UNIQUE INDEX IF NOT EXISTS uq_accounts_email ON accounts (lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_accounts_phone ON accounts (phone)        WHERE phone IS NOT NULL;
