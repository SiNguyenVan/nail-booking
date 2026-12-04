const appointmentRepository = require('../repositories/appointment.repository');
const staffRepository = require('../repositories/staff.repository');
const serviceRepository = require('../repositories/service.repository');
const { BadRequestError, NotFoundError, ConflictError } = require('../responses');

const ALLOWED_STATUSES = new Set([
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]);

const ALLOWED_SORT_BY = new Set(['id', 'start_at', 'created_at', 'total_price']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

function parseOptionalPositiveInt(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new BadRequestError(`Invalid ${fieldName}: must be an integer >= 1`);
  }
  return parsed;
}

function listAppointments(query = {}) {
  const search = typeof (query.q ?? query.search ?? query.customerName) === 'string'
    ? (query.q ?? query.search ?? query.customerName).trim()
    : '';

  const staffName = typeof (query.staffName ?? query.staff_name) === 'string'
    ? (query.staffName ?? query.staff_name).trim()
    : '';

  let status = null;
  if (query.status !== undefined && query.status !== null && query.status !== '') {
    const normalized = String(query.status).trim().toUpperCase();
    if (!ALLOWED_STATUSES.has(normalized)) {
      throw new BadRequestError(
        `Invalid status: must be one of ${Array.from(ALLOWED_STATUSES).join(', ')}`
      );
    }
    status = normalized;
  }

  let date = null;
  if (query.date !== undefined && query.date !== null && query.date !== '') {
    const trimmed = String(query.date).trim();
    if (!DATE_REGEX.test(trimmed)) {
      throw new BadRequestError('Invalid date: must be in YYYY-MM-DD format');
    }
    date = trimmed;
  }

  const staffId = parseOptionalPositiveInt(query.staffId ?? query.staff_id, 'staffId');
  const from = typeof query.from === 'string' && query.from.trim() ? query.from.trim() : null;
  const to = typeof query.to === 'string' && query.to.trim() ? query.to.trim() : null;

  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = (query.limit ?? query.pageSize) !== undefined
    ? Number(query.limit ?? query.pageSize)
    : 10;

  if (!Number.isInteger(rawPage) || rawPage < 1) {
    throw new BadRequestError('Invalid page: must be an integer >= 1');
  }

  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
    throw new BadRequestError('Invalid limit: must be an integer between 1 and 100');
  }

  const sortBy = ALLOWED_SORT_BY.has(query.sortBy) ? query.sortBy : 'start_at';
  const sortOrder = String(query.sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

  const { items, total } = appointmentRepository.searchAndPaginate({
    search,
    status,
    staffId,
    staffName,
    date,
    from,
    to,
    page: rawPage,
    limit: rawLimit,
    sortBy,
    sortOrder,
  });

  const totalPages = Math.ceil(total / rawLimit);

  return {
    data: items,
    pagination: {
      page: rawPage,
      limit: rawLimit,
      total,
      totalPages,
      hasNext: rawPage < totalPages,
      hasPrev: rawPage > 1,
    },
  };
}

function getAppointmentById(rawAppointmentId) {
  const appointmentId = Number(rawAppointmentId);
  if (!Number.isInteger(appointmentId) || appointmentId < 1) {
    throw new BadRequestError('Invalid appointment id: must be an integer >= 1');
  }

  const appointment = appointmentRepository.findById(appointmentId);
  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }

  return appointment;
}

function getAppointmentServices(rawAppointmentId) {
  const appointmentId = Number(rawAppointmentId);
  if (!Number.isInteger(appointmentId) || appointmentId < 1) {
    throw new BadRequestError('Invalid appointment id: must be an integer >= 1');
  }

  const appointment = appointmentRepository.findById(appointmentId);
  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }

  return appointmentRepository.findServicesByAppointmentId(appointmentId);
}

function getCalendarSummary(query = {}) {
  const now = new Date();
  const defaultMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const month = query.month ? String(query.month).trim() : defaultMonth;

  if (!MONTH_REGEX.test(month)) {
    throw new BadRequestError('Invalid month: must be in YYYY-MM format');
  }

  const rows = appointmentRepository.countByDateAndStatusForMonth(month);
  const byDate = new Map();

  for (const row of rows) {
    if (!byDate.has(row.date)) {
      byDate.set(row.date, {
        date: row.date,
        total: 0,
        activeCount: 0,
        countsByStatus: {
          PENDING: 0,
          CONFIRMED: 0,
          IN_PROGRESS: 0,
          COMPLETED: 0,
          CANCELLED: 0,
          NO_SHOW: 0,
        },
      });
    }

    const entry = byDate.get(row.date);
    entry.total += row.count;
    if (row.status !== 'CANCELLED' && row.status !== 'NO_SHOW') {
      entry.activeCount += row.count;
    }
    if (entry.countsByStatus[row.status] !== undefined) {
      entry.countsByStatus[row.status] += row.count;
    }
  }

  return {
    month,
    days: Array.from(byDate.values()),
  };
}

function createAppointment(payload = {}) {
  const uniqueStaffIds = Array.from(new Set(payload.staff_ids));
  const uniqueServiceIds = Array.from(new Set(payload.service_ids));

  // Verify every staff member exists and is active
  const staffMembers = [];
  for (const sid of uniqueStaffIds) {
    const st = staffRepository.findById(sid);
    if (!st || !st.is_active) {
      throw new NotFoundError(`Staff ${sid} not found or inactive`);
    }
    staffMembers.push(st);
  }

  // Verify every service exists and is active
  const services = [];
  for (const svcId of uniqueServiceIds) {
    const svc = serviceRepository.findById(svcId);
    if (!svc || svc.is_deleted || !svc.is_active) {
      throw new NotFoundError(`Service ${svcId} not found or inactive`);
    }
    services.push(svc);
  }

  // Resolve start_at ISO UTC string
  const rawStart = payload.start_at || `${payload.date}T${payload.time}:00Z`;
  const startDateObj = new Date(rawStart);
  if (Number.isNaN(startDateObj.getTime())) {
    throw new BadRequestError('Invalid start_at date/time');
  }

  const customPrices = appointmentRepository.findStaffCustomPrices(
    uniqueStaffIds[0],
    uniqueServiceIds
  );

  let totalPrice = 0;
  let totalDurationMinutes = 0;
  const items = services.map((svc) => {
    const priceAtBooking = customPrices.get(svc.id) ?? svc.price;
    totalPrice += priceAtBooking;
    totalDurationMinutes += svc.duration_minutes;
    return {
      service_id: svc.id,
      price_at_booking: priceAtBooking,
      duration_at_booking: svc.duration_minutes,
    };
  });

  const startAtIso = startDateObj.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const endDateObj = new Date(startDateObj.getTime() + totalDurationMinutes * 60000);
  const endAtIso = endDateObj.toISOString().replace(/\.\d{3}Z$/, 'Z');

  if (appointmentRepository.hasOverlappingAppointment(uniqueStaffIds, startAtIso, endAtIso)) {
    throw new ConflictError('Wybrana stylistka ma już rezerwację w tym terminie');
  }

  try {
    const created = appointmentRepository.create({
      staff_ids: uniqueStaffIds,
      customer_name: payload.customer_name,
      customer_phone: payload.customer_phone,
      customer_email: payload.customer_email,
      start_at: startAtIso,
      end_at: endAtIso,
      total_price: totalPrice,
      note: payload.note || null,
      items,
    });

    return {
      ...created,
      staff_names: staffMembers.map((s) => s.name),
    };
  } catch (err) {
    if (err.message && err.message.includes('Overlapping appointment')) {
      throw new ConflictError('Wybrana stylistka ma już rezerwację w tym terminie');
    }
    throw err;
  }
}

function updateAppointmentStatus(rawId, { status, cancel_reason } = {}) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Invalid appointment id: must be an integer >= 1');
  }

  const existing = appointmentRepository.findById(id);
  if (!existing) {
    throw new NotFoundError('Appointment not found');
  }

  try {
    return appointmentRepository.updateStatus(id, { status, cancel_reason });
  } catch (err) {
    if (err.message && err.message.includes('Overlapping appointment')) {
      throw new ConflictError('Staff already has an overlapping appointment at this time');
    }
    throw err;
  }
}

function listStaff() {
  return appointmentRepository.findActiveStaff().map((st) => ({
    ...st,
    is_active: Boolean(st.is_active),
  }));
}

module.exports = {
  listAppointments,
  getAppointmentById,
  getAppointmentServices,
  getCalendarSummary,
  createAppointment,
  updateAppointmentStatus,
  listStaff,
};
