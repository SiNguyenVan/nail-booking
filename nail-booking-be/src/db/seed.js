require('dotenv').config();
const db = require('../config/db');
const { initDb } = require('./init');
const { hashPassword } = require('../utils/hash.util');
const { Role } = require('../enums');

function resetData() {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    DELETE FROM appointment_services;
    DELETE FROM appointments;
    DELETE FROM working_hours;
    DELETE FROM staff_services;
    DELETE FROM services;
    DELETE FROM categories;
    DELETE FROM staff;
    DELETE FROM accounts;
    DELETE FROM sqlite_sequence;
    PRAGMA foreign_keys = ON;
  `);
}

function seed({ reset = false } = {}) {
  initDb();

  if (reset) {
    resetData();
  }

  const existingStaff = db.prepare('SELECT COUNT(*) AS count FROM staff').get().count;
  if (existingStaff > 0 && !reset) {
    console.log('Database already has seed data. Use --reset to clear and re-seed.');
    return;
  }

  const runSeed = db.transaction(() => {
    // 1. Staff
    const insertStaff = db.prepare(`
      INSERT INTO staff (name, phone, bio, image, is_active, is_deleted)
      VALUES (@name, @phone, @bio, @image, @is_active, 0)
    `);

    const staffList = [
      {
        name: 'Anna Kowalska',
        phone: '+48501100201',
        bio: 'Specjalistka manicure hybrydowego i minimalistycznych zdobień.',
        image: '/images/nail-art-french.jpg',
        is_active: 1,
      },
      {
        name: 'Marta Zielińska',
        phone: '+48501100202',
        bio: 'Mistrzyni przedłużania paznokci żelem oraz korekty architektury.',
        image: '/images/nail-art-chrome.jpg',
        is_active: 1,
      },
      {
        name: 'Zuzanna Wójcik',
        phone: '+48501100203',
        bio: 'Ekspertka pedicure SPA, manicure klasycznego i pielęgnacji dłoni.',
        image: '/images/hero-lounge.jpg',
        is_active: 1,
      },
    ];

    const staffIds = staffList.map((s) => Number(insertStaff.run(s).lastInsertRowid));

    // 2. Categories
    const insertCategory = db.prepare(`
      INSERT INTO categories (name, description, display_order, is_active)
      VALUES (@name, @description, @display_order, @is_active)
    `);

    const categoriesData = [
      {
        name: 'Manicure',
        description: 'Stylizacja i pielęgnacja paznokci dłoni.',
        display_order: 1,
        is_active: 1,
      },
      {
        name: 'Przedłużanie i żel',
        description: 'Przedłużanie paznokci żelem oraz uzupełnianie odrostu.',
        display_order: 2,
        is_active: 1,
      },
      {
        name: 'Pedicure',
        description: 'Pielęgnacja stóp i stylizacja paznokci u stóp.',
        display_order: 3,
        is_active: 1,
      },
      {
        name: 'Pielęgnacja i zdjęcie',
        description: 'Bezpieczne usuwanie stylizacji i zabiegi regenerujące.',
        display_order: 4,
        is_active: 1,
      },
    ];

    const [manicureCatId, gelCatId, pedicureCatId, careCatId] = categoriesData.map((c) =>
      Number(insertCategory.run(c).lastInsertRowid)
    );

    // 3. Services (giá lưu theo grosze: 1 PLN = 100 gr)
    const insertService = db.prepare(`
      INSERT INTO services (category_id, name, description, image, price, duration_minutes, is_active)
      VALUES (@category_id, @name, @description, @image, @price, @duration_minutes, @is_active)
    `);

    const SERVICE_IMAGES = {
      [manicureCatId]: '/images/nail-art-french.jpg',
      [gelCatId]: '/images/nail-art-chrome.jpg',
      [pedicureCatId]: '/images/hero-lounge.jpg',
      [careCatId]: '/images/nail-art-french.jpg',
    };

    const servicesData = [
      {
        category_id: manicureCatId,
        name: 'Manicure hybrydowy',
        description: 'Opracowanie skórek, nadanie kształtu i malowanie lakierem hybrydowym.',
        price: 12000,
        duration_minutes: 60,
      },
      {
        category_id: manicureCatId,
        name: 'Manicure klasyczny',
        description: 'Pielęgnacja dłoni, opracowanie skórek i odżywka lub lakier klasyczny.',
        price: 8000,
        duration_minutes: 45,
      },
      {
        category_id: gelCatId,
        name: 'Przedłużanie paznokci żelem',
        description: 'Przedłużenie na formie żelem budującym z wybranym kolorem hybrydowym.',
        price: 19000,
        duration_minutes: 120,
      },
      {
        category_id: gelCatId,
        name: 'Uzupełnienie żelu',
        description: 'Korekta odrostu żelowego, opracowanie skórek i nowy kolor.',
        price: 15000,
        duration_minutes: 90,
      },
      {
        category_id: pedicureCatId,
        name: 'Pedicure hybrydowy',
        description: 'Pełny pedicure podologiczno-kosmetyczny z malowaniem hybrydowym.',
        price: 16000,
        duration_minutes: 75,
      },
      {
        category_id: careCatId,
        name: 'Zdjęcie hybrydy + odżywka',
        description: 'Delikatne usunięcie stylizacji hybrydowej i aplikacja odżywki keratynowej.',
        price: 5000,
        duration_minutes: 30,
      },
      {
        category_id: manicureCatId,
        name: 'Manicure japoński P.Shine',
        description: 'Naturalna regeneracja płytki pastą witaminową A+E z pyłkiem pszczelim i połyskiem.',
        price: 10000,
        duration_minutes: 50,
      },
      {
        category_id: manicureCatId,
        name: 'Manicure hybrydowy French / Babyboomer',
        description: 'Stylizacja hybrydowa z precyzyjnym ręcznie malowanym frenchem lub delikatnym ombre.',
        price: 14500,
        duration_minutes: 75,
      },
      {
        category_id: manicureCatId,
        name: 'Manicure hybrydowy z bazą proteinową',
        description: 'Wzmocnienie i delikatna nadbudowa naturalnej płytki bazą proteinową HEMA-Free.',
        price: 13500,
        duration_minutes: 65,
      },
      {
        category_id: manicureCatId,
        name: 'Manicure męski pielęgnacyjny',
        description: 'Opracowanie skórek, wyrównanie płytki i matowe wykończenie z kremem nawilżającym.',
        price: 7500,
        duration_minutes: 40,
      },
      {
        category_id: manicureCatId,
        name: 'Manicure Glazed / Efekt Perły',
        description: 'Modny efekt perłowej tafli na bazie mlecznej lub nude w stylu quiet luxury.',
        price: 14000,
        duration_minutes: 70,
      },
      {
        category_id: gelCatId,
        name: 'Przedłużanie paznokci żelem (długość L)',
        description: 'Architektoniczne przedłużenie długich paznokci żelem na formie z kolorem.',
        price: 23000,
        duration_minutes: 140,
      },
      {
        category_id: gelCatId,
        name: 'Żel na naturalnej płytce',
        description: 'Utwardzenie naturalnych paznokci żelem budującym bez przedłużania.',
        price: 14500,
        duration_minutes: 80,
      },
      {
        category_id: gelCatId,
        name: 'Uzupełnienie akrylożelu',
        description: 'Korekta odrostu akrylożelem, opracowanie kształtu i nowy kolor hybrydowy.',
        price: 16500,
        duration_minutes: 95,
      },
      {
        category_id: gelCatId,
        name: 'Naprawa 1 złamanego paznokcia',
        description: 'Rekonstrukcja pojedynczego paznokcia żelem lub akrylożelem.',
        price: 2500,
        duration_minutes: 20,
      },
      {
        category_id: pedicureCatId,
        name: 'Pedicure klasyczny SPA',
        description: 'Opracowanie pięt i paznokci, kąpiel solna, peeling cukrowy oraz odżywka.',
        price: 13000,
        duration_minutes: 60,
      },
      {
        category_id: pedicureCatId,
        name: 'Pedicure hybrydowy (tylko paznokcie)',
        description: 'Opracowanie skórek i płytki paznokci u stóp wraz z malowaniem hybrydowym.',
        price: 11500,
        duration_minutes: 50,
      },
      {
        category_id: pedicureCatId,
        name: 'Pedicure z kąpielą parafinową',
        description: 'Kompleksowy pedicure SPA zakończony ciepłą parafiną i masażem stóp.',
        price: 19500,
        duration_minutes: 90,
      },
      {
        category_id: careCatId,
        name: 'Zdjęcie żelu / akrylożelu + manicure',
        description: 'Bezpieczne zdjęcie masy żelowej, opracowanie skórek i aplikacja odżywki.',
        price: 7500,
        duration_minutes: 45,
      },
      {
        category_id: careCatId,
        name: 'Zabieg IBX System – odbudowa płytki',
        description: 'Głęboka regeneracja osłabionych i rozdwajających się paznokci od wewnątrz.',
        price: 6500,
        duration_minutes: 30,
      },
    ];

    const serviceIds = servicesData.map((svc) =>
      Number(
        insertService.run({
          ...svc,
          image: svc.image ?? SERVICE_IMAGES[svc.category_id] ?? '/images/hero-lounge.jpg',
          is_active: 1,
        }).lastInsertRowid
      )
    );

    // 3. Staff <-> Services
    const insertStaffService = db.prepare(`
      INSERT INTO staff_services (staff_id, service_id, custom_price)
      VALUES (@staff_id, @service_id, @custom_price)
    `);

    const [annaId, olenaId, linhId] = staffIds;
    const [hybridId, classicId, gelExtId, gelRefillId, pedicureId, removalId] = serviceIds;

    const staffServices = [
      // Anna: hybrid, classic, gel refill, removal
      { staff_id: annaId, service_id: hybridId, custom_price: null },
      { staff_id: annaId, service_id: classicId, custom_price: null },
      { staff_id: annaId, service_id: gelRefillId, custom_price: null },
      { staff_id: annaId, service_id: removalId, custom_price: null },

      // Olena: hybrid, gel extension (custom price 210,00 zł), gel refill (custom 165,00 zł), removal
      { staff_id: olenaId, service_id: hybridId, custom_price: 13000 },
      { staff_id: olenaId, service_id: gelExtId, custom_price: 21000 },
      { staff_id: olenaId, service_id: gelRefillId, custom_price: 16500 },
      { staff_id: olenaId, service_id: removalId, custom_price: null },

      // Linh: hybrid, classic, pedicure, removal
      { staff_id: linhId, service_id: hybridId, custom_price: null },
      { staff_id: linhId, service_id: classicId, custom_price: null },
      { staff_id: linhId, service_id: pedicureId, custom_price: null },
      { staff_id: linhId, service_id: removalId, custom_price: null },
    ];

    for (const ss of staffServices) {
      insertStaffService.run(ss);
    }

    // 4. Working hours (1 = Mon .. 6 = Sat)
    const insertWorkingHour = db.prepare(`
      INSERT INTO working_hours (staff_id, day_of_week, start_time, end_time)
      VALUES (@staff_id, @day_of_week, @start_time, @end_time)
    `);

    for (const staffId of staffIds) {
      for (let day = 1; day <= 5; day++) {
        insertWorkingHour.run({
          staff_id: staffId,
          day_of_week: day,
          start_time: staffId === olenaId ? '10:00' : '09:00',
          end_time: staffId === olenaId ? '19:00' : '18:00',
        });
      }
      // Thứ 7
      insertWorkingHour.run({
        staff_id: staffId,
        day_of_week: 6,
        start_time: '09:00',
        end_time: '15:00',
      });
    }

    // 5. Appointments & Appointment Services
    const insertAppointment = db.prepare(`
      INSERT INTO appointments (
        staff_ids, customer_name, customer_phone, customer_email,
        start_at, end_at, status, total_price, note, cancel_reason
      )
      VALUES (
        @staff_ids, @customer_name, @customer_phone, @customer_email,
        @start_at, @end_at, @status, @total_price, @note, @cancel_reason
      )
    `);

    const insertAppointmentService = db.prepare(`
      INSERT INTO appointment_services (
        appointment_id, service_id, price_at_booking, duration_at_booking
      )
      VALUES (@appointment_id, @service_id, @price_at_booking, @duration_at_booking)
    `);

    const appointmentsData = [
      {
        staff_id: annaId,
        customer_name: 'Katarzyna Nowak',
        customer_phone: '+48601234567',
        customer_email: 'katarzyna.nowak@example.pl',
        start_at: '2026-12-05T09:00:00Z',
        end_at: '2026-12-05T10:00:00Z',
        status: 'CONFIRMED',
        total_price: 12000,
        note: 'Kolor nude / pastelowy róż.',
        cancel_reason: null,
        items: [{ service_id: hybridId, price_at_booking: 12000, duration_at_booking: 60 }],
      },
      {
        staff_id: olenaId,
        customer_name: 'Izabela Grabowska',
        customer_phone: '+48509876543',
        customer_email: 'izabela.grabowska@example.pl',
        start_at: '2026-12-05T10:00:00Z',
        end_at: '2026-12-05T12:00:00Z',
        status: 'PENDING',
        total_price: 21000,
        note: 'Forma migdał, średnia długość.',
        cancel_reason: null,
        items: [{ service_id: gelExtId, price_at_booking: 21000, duration_at_booking: 120 }],
      },
      {
        staff_id: linhId,
        customer_name: 'Maja Król',
        customer_phone: '+48789123456',
        customer_email: 'maja.krol@example.pl',
        start_at: '2026-12-05T11:00:00Z',
        end_at: '2026-12-05T13:15:00Z',
        status: 'CONFIRMED',
        total_price: 28000,
        note: 'Manicure i pedicure hybrydowy podczas jednej wizyty.',
        cancel_reason: null,
        items: [
          { service_id: hybridId, price_at_booking: 12000, duration_at_booking: 60 },
          { service_id: pedicureId, price_at_booking: 16000, duration_at_booking: 75 },
        ],
      },
      {
        staff_id: annaId,
        customer_name: 'Emilia Jankowska',
        customer_phone: '+48512345678',
        customer_email: 'emilia.jankowska@example.pl',
        start_at: '2026-12-03T13:00:00Z',
        end_at: '2026-12-03T13:45:00Z',
        status: 'COMPLETED',
        total_price: 8000,
        note: null,
        cancel_reason: null,
        items: [{ service_id: classicId, price_at_booking: 8000, duration_at_booking: 45 }],
      },
      {
        staff_id: annaId,
        customer_name: 'Zofia Zielińska',
        customer_phone: '+48602333444',
        customer_email: null,
        start_at: '2026-12-05T09:00:00Z',
        end_at: '2026-12-05T09:30:00Z',
        status: 'CANCELLED',
        total_price: 5000,
        note: null,
        cancel_reason: 'Klientka przełożyła wizytę na przyszły tydzień.',
        items: [{ service_id: removalId, price_at_booking: 5000, duration_at_booking: 30 }],
      },
      // Ngày mùng 1 (2026-12-01)
      {
        staff_id: annaId,
        customer_name: 'Magdalena Wiśniewska',
        customer_phone: '+48603111222',
        customer_email: 'magdalena.w@example.pl',
        start_at: '2026-12-01T09:00:00Z',
        end_at: '2026-12-01T10:00:00Z',
        status: 'COMPLETED',
        total_price: 12000,
        note: 'Klasyczna czerwień na święta.',
        cancel_reason: null,
        items: [{ service_id: hybridId, price_at_booking: 12000, duration_at_booking: 60 }],
      },
      {
        staff_id: olenaId,
        customer_name: 'Natalia Krawczyk',
        customer_phone: '+48504222333',
        customer_email: 'natalia.krawczyk@example.pl',
        start_at: '2026-12-01T10:30:00Z',
        end_at: '2026-12-01T12:30:00Z',
        status: 'COMPLETED',
        total_price: 21000,
        note: 'Kształt kwadrat, mleczny beż.',
        cancel_reason: null,
        items: [{ service_id: gelExtId, price_at_booking: 21000, duration_at_booking: 120 }],
      },
      {
        staff_id: linhId,
        customer_name: 'Agnieszka Dąbrowska',
        customer_phone: '+48791333444',
        customer_email: 'agnieszka.d@example.pl',
        start_at: '2026-12-01T14:00:00Z',
        end_at: '2026-12-01T15:15:00Z',
        status: 'COMPLETED',
        total_price: 16000,
        note: 'Pedicure przed wyjazdem.',
        cancel_reason: null,
        items: [{ service_id: pedicureId, price_at_booking: 16000, duration_at_booking: 75 }],
      },
      // Ngày mùng 2 (2026-12-02)
      {
        staff_id: annaId,
        customer_name: 'Weronika Mazur',
        customer_phone: '+48605444555',
        customer_email: 'weronika.mazur@example.pl',
        start_at: '2026-12-02T10:00:00Z',
        end_at: '2026-12-02T11:30:00Z',
        status: 'COMPLETED',
        total_price: 15000,
        note: 'Uzupełnienie po 3 tygodniach.',
        cancel_reason: null,
        items: [{ service_id: gelRefillId, price_at_booking: 15000, duration_at_booking: 90 }],
      },
      {
        staff_id: linhId,
        customer_name: 'Paulina Kamińska',
        customer_phone: '+48511555666',
        customer_email: null,
        start_at: '2026-12-02T11:00:00Z',
        end_at: '2026-12-02T12:00:00Z',
        status: 'NO_SHOW',
        total_price: 12000,
        note: null,
        cancel_reason: 'Klientka nie pojawiła się na wizycie.',
        items: [{ service_id: hybridId, price_at_booking: 12000, duration_at_booking: 60 }],
      },
      {
        staff_id: olenaId,
        customer_name: 'Joanna Pawlak',
        customer_phone: '+48784666777',
        customer_email: 'joanna.pawlak@example.pl',
        start_at: '2026-12-02T14:00:00Z',
        end_at: '2026-12-02T15:30:00Z',
        status: 'COMPLETED',
        total_price: 16500,
        note: 'Kolor bordo z delikatnym brokatem.',
        cancel_reason: null,
        items: [{ service_id: gelRefillId, price_at_booking: 16500, duration_at_booking: 90 }],
      },
      // Ngày mùng 3 (2026-12-03)
      {
        staff_id: annaId,
        customer_name: 'Karolina Lewandowska',
        customer_phone: '+48607777888',
        customer_email: 'karolina.l@example.pl',
        start_at: '2026-12-03T09:30:00Z',
        end_at: '2026-12-03T10:30:00Z',
        status: 'COMPLETED',
        total_price: 12000,
        note: 'Delikatny french.',
        cancel_reason: null,
        items: [{ service_id: hybridId, price_at_booking: 12000, duration_at_booking: 60 }],
      },
      {
        staff_id: olenaId,
        customer_name: 'Julia Szymańska',
        customer_phone: '+48508888999',
        customer_email: 'julia.sz@example.pl',
        start_at: '2026-12-03T11:00:00Z',
        end_at: '2026-12-03T13:00:00Z',
        status: 'COMPLETED',
        total_price: 21000,
        note: 'Przedłużenie żelowe migdał.',
        cancel_reason: null,
        items: [{ service_id: gelExtId, price_at_booking: 21000, duration_at_booking: 120 }],
      },
      {
        staff_id: linhId,
        customer_name: 'Aleksandra Piotrowska',
        customer_phone: '+48792999000',
        customer_email: 'aleksandra.p@example.pl',
        start_at: '2026-12-03T15:00:00Z',
        end_at: '2026-12-03T17:00:00Z',
        status: 'COMPLETED',
        total_price: 24000,
        note: 'Manicure klasyczny oraz pedicure hybrydowy.',
        cancel_reason: null,
        items: [
          { service_id: classicId, price_at_booking: 8000, duration_at_booking: 45 },
          { service_id: pedicureId, price_at_booking: 16000, duration_at_booking: 75 },
        ],
      },
    ];

    for (const appt of appointmentsData) {
      const { items, staff_id: legacyStaffId, ...apptRow } = appt;
      const staffIdsArr = Array.isArray(appt.staff_ids) ? appt.staff_ids : [legacyStaffId];
      const apptId = Number(
        insertAppointment.run({
          ...apptRow,
          staff_ids: JSON.stringify(staffIdsArr),
        }).lastInsertRowid
      );
      for (const item of items) {
        insertAppointmentService.run({ appointment_id: apptId, ...item });
      }
    }

    // 6. Accounts (Admin + Customers)
    const insertAccount = db.prepare(`
      INSERT INTO accounts (name, email, phone, password_hash, role, locale, is_active)
      VALUES (@name, @email, @phone, @password_hash, @role, @locale, @is_active)
    `);

    const accountsData = [
      {
        name: 'Administrator Salonu',
        email: 'admin@nailbooking.pl',
        phone: '+48500000001',
        password_hash: hashPassword('Admin@123'),
        role: Role.ADMIN,
        locale: 'pl',
        is_active: 1,
      },
      {
        name: 'Katarzyna Nowak',
        email: 'katarzyna.nowak@example.pl',
        phone: '+48601234567',
        password_hash: hashPassword('Customer@123'),
        role: 'CUSTOMER',
        locale: 'pl',
        is_active: 1,
      },
      {
        name: 'Maja Król',
        email: 'maja.krol@example.pl',
        phone: '+48789123456',
        password_hash: hashPassword('Customer@123'),
        role: 'CUSTOMER',
        locale: 'pl',
        is_active: 1,
      },
    ];

    for (const acc of accountsData) {
      insertAccount.run(acc);
    }
  });

  runSeed();
  console.log('Database seeded successfully.');
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  seed({ reset });
  db.close();
}

module.exports = { seed };
