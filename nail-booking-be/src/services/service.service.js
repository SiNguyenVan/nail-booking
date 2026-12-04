const serviceRepository = require('../repositories/service.repository');
const categoryRepository = require('../repositories/category.repository');
const staffRepository = require('../repositories/staff.repository');
const { BadRequestError, NotFoundError } = require('../responses');

const ALLOWED_SORT_BY = new Set(['id', 'name', 'price', 'duration_minutes']);

function parseOptionalInt(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new BadRequestError(`Invalid ${fieldName}: must be a non-negative integer`);
  }
  return parsed;
}

function searchServices(query = {}) {
  const search = typeof (query.q ?? query.search) === 'string'
    ? (query.q ?? query.search).trim()
    : '';

  const categoryId = parseOptionalInt(query.categoryId ?? query.category_id, 'categoryId');
  const minPrice = parseOptionalInt(query.minPrice, 'minPrice');
  const maxPrice = parseOptionalInt(query.maxPrice, 'maxPrice');

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new BadRequestError('minPrice cannot be greater than maxPrice');
  }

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

  const sortBy = ALLOWED_SORT_BY.has(query.sortBy) ? query.sortBy : 'id';
  const sortOrder = String(query.sortOrder || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';

  const { items, total } = serviceRepository.searchAndPaginate({
    search,
    categoryId,
    minPrice,
    maxPrice,
    page: rawPage,
    limit: rawLimit,
    sortBy,
    sortOrder,
  });

  const totalPages = Math.ceil(total / rawLimit);

  return {
    data: items.map((item) => ({
      ...item,
      is_active: Boolean(item.is_active),
    })),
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

function getAllServices() {
  return serviceRepository.findAllActive().map((item) => ({
    ...item,
    is_active: Boolean(item.is_active),
  }));
}

function getServiceById(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Invalid service id: must be an integer >= 1');
  }

  const service = serviceRepository.findById(id);
  if (!service || service.is_deleted) {
    throw new NotFoundError('Service not found');
  }

  const staff = serviceRepository.findStaffByServiceId(id);

  return {
    id: service.id,
    category_id: service.category_id,
    category_name: service.category_name,
    name: service.name,
    description: service.description,
    image: service.image,
    price: service.price,
    duration_minutes: service.duration_minutes,
    is_active: Boolean(service.is_active),
    staff,
  };
}

function createService(payload = {}) {
  const {
    category_id = null,
    name,
    description = null,
    image = null,
    price,
    duration,
    is_active = 1,
    is_deleted = 0,
  } = payload;

  if (category_id !== null) {
    const category = categoryRepository.findById(category_id);
    if (!category || category.is_deleted) {
      throw new NotFoundError('Category not found');
    }
  }

  const created = serviceRepository.create({
    category_id,
    name,
    description: description || null,
    image: image || null,
    price,
    duration_minutes: duration,
    is_active,
    is_deleted,
  });

  return {
    id: created.id,
    category_id: created.category_id,
    category_name: created.category_name,
    name: created.name,
    description: created.description,
    image: created.image,
    price: created.price,
    duration_minutes: created.duration_minutes,
    is_active: Boolean(created.is_active),
    is_deleted: Boolean(created.is_deleted),
  };
}

function updateServiceStaff(rawId, staffItems = []) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Invalid service id: must be an integer >= 1');
  }

  const service = serviceRepository.findById(id);
  if (!service || service.is_deleted) {
    throw new NotFoundError('Service not found');
  }

  const uniqueMap = new Map();
  for (const item of staffItems) {
    const staff = staffRepository.findById(item.staff_id);
    if (!staff) {
      throw new NotFoundError(`Staff ${item.staff_id} not found`);
    }
    uniqueMap.set(item.staff_id, {
      staff_id: item.staff_id,
      custom_price: item.custom_price ?? null,
    });
  }

  return serviceRepository.replaceStaff(id, Array.from(uniqueMap.values()));
}

module.exports = {
  searchServices,
  getAllServices,
  getServiceById,
  createService,
  updateServiceStaff,
};
