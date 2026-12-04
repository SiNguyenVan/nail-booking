import { apiGet, apiPost, apiPut } from './client'

export function mapCategoryFromApi(item) {
  return {
    id: item.id,
    name: item.name,
    label: item.name,
    description: item.description || '',
    displayOrder: item.display_order ?? 0,
    serviceCount: item.service_count ?? 0,
    isActive: Boolean(item.is_active),
  }
}

export function mapServiceFromApi(item) {
  return {
    id: item.id,
    categoryId: item.category_id,
    category: item.category_id,
    categoryName: item.category_name || '',
    name: item.name,
    shortDesc: item.description || '',
    description: item.description || '',
    image: item.image || null,
    duration: item.duration_minutes,
    price: Number((item.price / 100).toFixed(2)),
    priceGrosze: item.price,
    badge: item.category_name || null,
    highlights: [],
    isActive: Boolean(item.is_active),
    staff: Array.isArray(item.staff)
      ? item.staff.map((st) => ({
          id: st.id,
          name: st.name,
          phone: st.phone || '',
          image: st.image || '',
          customPrice:
            st.custom_price !== null && st.custom_price !== undefined
              ? Number((st.custom_price / 100).toFixed(2))
              : null,
          effectivePrice: Number(((st.effective_price || item.price || 0) / 100).toFixed(2)),
        }))
      : [],
  }
}

export async function fetchAllServices({ signal } = {}) {
  const res = await apiGet('/api/services/all', {}, { signal, auth: false })
  const items = Array.isArray(res?.data) ? res.data : []
  return items.map(mapServiceFromApi)
}

export async function fetchServiceById(id, { signal } = {}) {
  const res = await apiGet(`/api/services/${id}`, {}, { signal })
  return res?.data ? mapServiceFromApi(res.data) : null
}

export async function fetchCategories({ signal } = {}) {
  const res = await apiGet('/api/categories', {}, { signal })
  const items = Array.isArray(res?.data) ? res.data : []
  return items.map(mapCategoryFromApi)
}

export async function createServiceApi(payload) {
  const res = await apiPost('/api/services', payload, { auth: true })
  return mapServiceFromApi(res.data)
}

export async function updateServiceStaffApi(serviceId, staff) {
  const res = await apiPut(
    `/api/services/${serviceId}/staff`,
    { staff },
    { auth: true }
  )
  return Array.isArray(res?.data) ? res.data : []
}

export async function fetchServices(
  {
    q = '',
    categoryId = null,
    minPrice = null,
    maxPrice = null,
    page = 1,
    limit = 6,
    sortBy = 'id',
    sortOrder = 'asc',
  } = {},
  { signal } = {}
) {
  const res = await apiGet(
    '/api/services',
    {
      q,
      categoryId,
      minPrice,
      maxPrice,
      page,
      limit,
      sortBy,
      sortOrder,
    },
    { signal }
  )

  const items = Array.isArray(res?.data) ? res.data : []
  const pagination = res?.pagination || {
    page,
    limit,
    total: items.length,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  }

  return {
    data: items.map(mapServiceFromApi),
    pagination,
  }
}
