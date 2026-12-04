import { apiGet, apiPost, apiPut, apiDelete } from './client'

export function mapStaffFromApi(item) {
  return {
    id: item.id,
    name: item.name,
    phone: item.phone || '',
    bio: item.bio || '',
    image: item.image || '',
    isActive: Boolean(item.is_active),
    isDeleted: Boolean(item.is_deleted),
    serviceIds: Array.isArray(item.service_ids) ? item.service_ids : [],
    workingHours: Array.isArray(item.working_hours)
      ? item.working_hours.map((wh) => ({
          id: wh.id,
          dayOfWeek: wh.day_of_week,
          startTime: wh.start_time,
          endTime: wh.end_time,
        }))
      : [],
    services: Array.isArray(item.services)
      ? item.services.map((svc) => ({
          id: svc.id,
          name: svc.name,
          defaultPrice: Number(((svc.default_price || 0) / 100).toFixed(2)),
          customPrice:
            svc.custom_price !== null && svc.custom_price !== undefined
              ? Number((svc.custom_price / 100).toFixed(2))
              : null,
          effectivePrice: Number(((svc.effective_price || 0) / 100).toFixed(2)),
          durationMinutes: svc.duration_minutes,
        }))
      : [],
  }
}

export async function fetchAllStaff({ serviceIds = [], signal } = {}) {
  const params =
    Array.isArray(serviceIds) && serviceIds.length > 0
      ? { serviceIds: serviceIds.join(',') }
      : {}
  const res = await apiGet('/api/staff/all', params, { signal, auth: false })
  const items = Array.isArray(res?.data) ? res.data : []
  return items.map(mapStaffFromApi)
}

export async function fetchStaffById(id, { signal } = {}) {
  const res = await apiGet(`/api/staff/${id}`, {}, { signal, auth: true })
  return res?.data ? mapStaffFromApi(res.data) : null
}

export async function fetchStaffList(
  { q = '', page = 1, limit = 12, activeOnly = false } = {},
  { signal } = {}
) {
  const res = await apiGet(
    '/api/staff',
    {
      q,
      page,
      limit,
      activeOnly: activeOnly ? 'true' : undefined,
    },
    { signal, auth: true }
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
    data: items.map(mapStaffFromApi),
    pagination,
  }
}

export async function createStaffApi(payload) {
  const res = await apiPost('/api/staff', payload, { auth: true })
  return mapStaffFromApi(res.data)
}

export async function updateStaffApi(id, payload) {
  const res = await apiPut(`/api/staff/${id}`, payload, { auth: true })
  return mapStaffFromApi(res.data)
}

export async function updateStaffWorkingHoursApi(staffId, workingHours) {
  const res = await apiPut(
    `/api/staff/${staffId}/working-hours`,
    { working_hours: workingHours },
    { auth: true }
  )
  return Array.isArray(res?.data) ? res.data : []
}

export async function updateStaffServicesApi(staffId, services) {
  const res = await apiPut(
    `/api/staff/${staffId}/services`,
    { services },
    { auth: true }
  )
  return Array.isArray(res?.data) ? res.data : []
}

export async function deleteStaffApi(id) {
  return apiDelete(`/api/staff/${id}`, { auth: true })
}
