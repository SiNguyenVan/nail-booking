import { apiGet, apiPost, apiPatch } from './client'

export function mapAppointmentServiceFromApi(svc) {
  return {
    id: svc.id,
    appointmentId: svc.appointment_id,
    serviceId: svc.service_id,
    serviceName: svc.service_name ?? svc.name ?? '',
    serviceImage: svc.service_image || null,
    priceAtBooking:
      svc.price_at_booking !== undefined
        ? Number((svc.price_at_booking / 100).toFixed(2))
        : undefined,
    priceAtBookingGrosze: svc.price_at_booking,
    durationAtBooking: svc.duration_at_booking,
  }
}

export function mapAppointmentFromApi(item) {
  const startAt = item.start_at || ''
  const endAt = item.end_at || ''
  const date = startAt.slice(0, 10)
  const time = startAt.slice(11, 16)
  const endTime = endAt.slice(11, 16)

  const appointmentServices = Array.isArray(item.appointment_services)
    ? item.appointment_services.map(mapAppointmentServiceFromApi)
    : []

  const totalDurationFromServices = appointmentServices.reduce(
    (sum, s) => sum + (s.durationAtBooking || 0),
    0
  )

  let duration = totalDurationFromServices
  if (!duration && startAt && endAt) {
    const diffMs = new Date(endAt).getTime() - new Date(startAt).getTime()
    duration = Math.max(0, Math.round(diffMs / 60000))
  }

  return {
    id: `APT-${item.id}`,
    rawId: item.id,
    clientName: item.customer_name,
    clientPhone: item.customer_phone,
    clientEmail: item.customer_email || '',
    stylistId: item.staff_id,
    stylistName: item.staff_name,
    stylistPhone: item.staff_phone || '',
    appointmentServices,
    serviceIds: appointmentServices.map((s) => s.serviceId),
    serviceNames: appointmentServices.map((s) => s.serviceName),
    date,
    time,
    endTime,
    startAt,
    endAt,
    duration,
    totalPrice: Number(((item.total_price || 0) / 100).toFixed(2)),
    totalPriceGrosze: item.total_price || 0,
    status: String(item.status || 'PENDING').toLowerCase(),
    paymentStatus: String(item.status || '').toUpperCase() === 'COMPLETED' ? 'paid' : 'unpaid',
    notes: item.note || '',
    cancelReason: item.cancel_reason || '',
    createdAt: item.created_at ? item.created_at.slice(0, 16).replace('T', ' ') : '',
  }
}

export async function fetchAppointments(
  {
    page = 1,
    limit = 6,
    q = '',
    date = '',
    staffId = '',
    staffName = '',
    status = '',
    sortBy = 'start_at',
    sortOrder = 'desc',
  } = {},
  { signal } = {}
) {
  const res = await apiGet(
    '/api/appointments',
    {
      page,
      limit,
      q,
      date,
      staffId,
      staffName,
      status,
      sortBy,
      sortOrder,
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
    data: items.map(mapAppointmentFromApi),
    pagination,
  }
}

export async function fetchAppointmentById(appointmentId, { signal } = {}) {
  const res = await apiGet(`/api/appointments/${appointmentId}`, {}, { signal, auth: true })
  return res?.data ? mapAppointmentFromApi(res.data) : null
}

export async function fetchAppointmentServices(appointmentId, { signal } = {}) {
  const res = await apiGet(`/api/appointments/${appointmentId}/services`, {}, { signal, auth: true })
  const items = Array.isArray(res?.data) ? res.data : []
  return items.map(mapAppointmentServiceFromApi)
}

export async function fetchAppointmentCalendarSummary(month, { signal } = {}) {
  const res = await apiGet(
    '/api/appointments/calendar-summary',
    { month },
    { signal, auth: true }
  )
  return res?.data || { month, days: [] }
}

export async function createAppointmentApi(payload) {
  const res = await apiPost('/api/appointments', payload, { auth: false })
  return res?.data ? mapAppointmentFromApi(res.data) : null
}

export async function updateAppointmentStatusApi(
  appointmentId,
  { status, cancelReason = undefined }
) {
  const payload = { status: String(status).toUpperCase() }
  if (cancelReason !== undefined) {
    payload.cancel_reason = cancelReason
  }
  const res = await apiPatch(`/api/appointments/${appointmentId}/status`, payload, {
    auth: true,
  })
  return res?.data ? mapAppointmentFromApi(res.data) : null
}

export async function fetchAppointmentStaff({ signal } = {}) {
  const res = await apiGet('/api/appointments/staff', {}, { signal, auth: true })
  return Array.isArray(res?.data) ? res.data : []
}
