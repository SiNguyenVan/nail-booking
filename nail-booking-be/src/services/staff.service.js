const staffRepository = require('../repositories/staff.repository');
const serviceRepository = require('../repositories/service.repository');
const { BadRequestError, NotFoundError } = require('../responses');

function formatStaff(row) {
  const result = {
    id: row.id,
    name: row.name,
    phone: row.phone,
    bio: row.bio,
    image: row.image,
    is_active: Boolean(row.is_active),
    is_deleted: Boolean(row.is_deleted),
  };
  if (Array.isArray(row.service_ids)) {
    result.service_ids = row.service_ids;
  }
  return result;
}

function parseStaffId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Invalid staff id: must be an integer >= 1');
  }
  return id;
}

function listStaff(query = {}) {
  const search = typeof (query.q ?? query.search) === 'string'
    ? (query.q ?? query.search).trim()
    : '';
  const activeOnly = String(query.activeOnly).toLowerCase() === 'true';

  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = (query.limit ?? query.pageSize) !== undefined
    ? Number(query.limit ?? query.pageSize)
    : 20;

  if (!Number.isInteger(rawPage) || rawPage < 1) {
    throw new BadRequestError('Invalid page: must be an integer >= 1');
  }

  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
    throw new BadRequestError('Invalid limit: must be an integer between 1 and 100');
  }

  const { items, total } = staffRepository.searchAndPaginate({
    search,
    activeOnly,
    page: rawPage,
    limit: rawLimit,
  });

  const totalPages = Math.ceil(total / rawLimit);

  return {
    data: items.map(formatStaff),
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

function getAllActiveStaff(query = {}) {
  let serviceIds = [];
  if (query.serviceIds) {
    const rawList = String(query.serviceIds)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsed = rawList.map(Number);
    if (parsed.some((n) => !Number.isInteger(n) || n < 1)) {
      throw new BadRequestError('Invalid serviceIds: must be comma-separated positive integers');
    }
    serviceIds = Array.from(new Set(parsed));
  }

  return staffRepository.findAllActive({ serviceIds }).map(formatStaff);
}

function getStaffById(rawId) {
  const id = parseStaffId(rawId);
  const staff = staffRepository.findById(id);
  if (!staff) {
    throw new NotFoundError('Staff not found');
  }
  const working_hours = staffRepository.findWorkingHoursByStaffId(id);
  const services = staffRepository.findServicesByStaffId(id);

  return {
    ...formatStaff(staff),
    working_hours,
    services,
  };
}

function createStaff(payload = {}) {
  const created = staffRepository.create({
    name: payload.name,
    phone: payload.phone,
    bio: payload.bio || null,
    image: payload.image || null,
    is_active: payload.is_active ?? 1,
    is_deleted: payload.is_deleted ?? 0,
  });

  return formatStaff(created);
}

function updateStaff(rawId, payload = {}) {
  const id = parseStaffId(rawId);
  const existing = staffRepository.findById(id);
  if (!existing) {
    throw new NotFoundError('Staff not found');
  }

  const updates = {};
  if (payload.name !== undefined) updates.name = payload.name;
  if (payload.phone !== undefined) updates.phone = payload.phone;
  if (payload.bio !== undefined) updates.bio = payload.bio || null;
  if (payload.image !== undefined) updates.image = payload.image || null;
  if (payload.is_active !== undefined) updates.is_active = payload.is_active;
  if (payload.is_deleted !== undefined) updates.is_deleted = payload.is_deleted;

  const updated = staffRepository.update(id, updates);
  return formatStaff(updated);
}

function deleteStaff(rawId) {
  const id = parseStaffId(rawId);
  const existing = staffRepository.findById(id);
  if (!existing) {
    throw new NotFoundError('Staff not found');
  }

  staffRepository.softDelete(id);
  return { id, deleted: true };
}

function updateWorkingHours(rawId, workingHours = []) {
  const id = parseStaffId(rawId);
  const existing = staffRepository.findById(id);
  if (!existing) {
    throw new NotFoundError('Staff not found');
  }

  // Check overlapping or duplicate shifts within the same day
  const byDay = new Map();
  for (const item of workingHours) {
    if (!byDay.has(item.day_of_week)) byDay.set(item.day_of_week, []);
    byDay.get(item.day_of_week).push(item);
  }
  for (const [day, shifts] of byDay.entries()) {
    const sorted = [...shifts].sort((a, b) => a.start_time.localeCompare(b.start_time));
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].start_time < sorted[i - 1].end_time) {
        throw new BadRequestError(`Overlapping working hours on day_of_week ${day}`);
      }
    }
  }

  return staffRepository.replaceWorkingHours(id, workingHours);
}

function updateStaffServices(rawId, services = []) {
  const id = parseStaffId(rawId);
  const existing = staffRepository.findById(id);
  if (!existing) {
    throw new NotFoundError('Staff not found');
  }

  // Deduplicate by service_id & verify every service exists
  const uniqueMap = new Map();
  for (const item of services) {
    const svc = serviceRepository.findById(item.service_id);
    if (!svc || svc.is_deleted) {
      throw new NotFoundError(`Service ${item.service_id} not found`);
    }
    uniqueMap.set(item.service_id, {
      service_id: item.service_id,
      custom_price: item.custom_price ?? null,
    });
  }

  return staffRepository.replaceServices(id, Array.from(uniqueMap.values()));
}

module.exports = {
  listStaff,
  getAllActiveStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff,
  updateWorkingHours,
  updateStaffServices,
};
