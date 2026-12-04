import { apiGet } from './client'
import { mapAppointmentFromApi } from './appointment.api'

function groszeToPln(value) {
  return Number(((value || 0) / 100).toFixed(2))
}

export async function fetchDashboardOverview(
  { endDate = '', pendingLimit = 5, upcomingLimit = 6 } = {},
  { signal } = {}
) {
  const res = await apiGet(
    '/api/dashboard/overview',
    { endDate, pendingLimit, upcomingLimit },
    { signal, auth: true }
  )

  const raw = res?.data || {}
  const kpis = raw.kpis || {}
  const weekly = raw.weekly_revenue || { days: [] }
  const pending = raw.pending || { total_pending: 0, items: [] }
  const upcoming = Array.isArray(raw.upcoming) ? raw.upcoming : []

  return {
    kpis: {
      activeRevenue: groszeToPln(kpis.active_revenue),
      completedRevenue: groszeToPln(kpis.completed_revenue),
      activeCount: kpis.active_appointments_count || 0,
      pendingCount: kpis.pending_appointments_count || 0,
      confirmedCount: kpis.confirmed_appointments_count || 0,
      completedCount: kpis.completed_appointments_count || 0,
      cancelledCount: kpis.cancelled_appointments_count || 0,
      totalCount: kpis.total_appointments_count || 0,
      averageValue: Math.round(groszeToPln(kpis.average_appointment_value)),
    },
    weeklyRevenue: {
      startDate: weekly.start_date || '',
      endDate: weekly.end_date || '',
      days: (weekly.days || []).map((d) => ({
        date: d.date,
        day: d.day_label,
        nails: groszeToPln(d.manicure_gel_revenue),
        spa: groszeToPln(d.pedicure_care_revenue),
        total: groszeToPln(d.total_revenue),
      })),
    },
    pending: {
      totalPending: pending.total_pending || 0,
      items: (pending.items || []).map(mapAppointmentFromApi),
    },
    upcoming: upcoming.map(mapAppointmentFromApi),
  }
}
