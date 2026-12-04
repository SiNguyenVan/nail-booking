const dashboardRepository = require('../repositories/dashboard.repository');
const { BadRequestError } = require('../responses');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DAY_LABELS_PL = ['Nd', 'Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'];

function validateOptionalDate(value, fieldName) {
  if (value === undefined || value === null || value === '') return null;
  const trimmed = String(value).trim();
  if (!DATE_REGEX.test(trimmed)) {
    throw new BadRequestError(`Invalid ${fieldName}: must be in YYYY-MM-DD format`);
  }
  return trimmed;
}

function parseLimit(raw, defaultValue, max = 50) {
  if (raw === undefined || raw === null || raw === '') return defaultValue;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) {
    throw new BadRequestError(`Invalid limit: must be an integer between 1 and ${max}`);
  }
  return parsed;
}

function getKpis(query = {}) {
  const from = validateOptionalDate(query.from, 'from');
  const to = validateOptionalDate(query.to, 'to');

  if (from && to && from > to) {
    throw new BadRequestError('from date cannot be after to date');
  }

  const stats = dashboardRepository.getKpis({ from, to });
  const activeCount = stats.active_appointments_count || 0;
  const averageAppointmentValue =
    activeCount > 0 ? Math.round(stats.active_revenue / activeCount) : 0;

  return {
    ...stats,
    average_appointment_value: averageAppointmentValue,
  };
}

function getWeeklyRevenue(query = {}) {
  const endDateStr =
    validateOptionalDate(query.endDate, 'endDate') ||
    new Date().toISOString().slice(0, 10);

  const [y, m, d] = endDateStr.split('-').map(Number);
  const endDateObj = new Date(Date.UTC(y, m - 1, d));

  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(endDateObj.getTime() - i * 86400000);
    dates.push({
      date: dt.toISOString().slice(0, 10),
      day_label: DAY_LABELS_PL[dt.getUTCDay()],
    });
  }

  const startDateStr = dates[0].date;
  const rows = dashboardRepository.getDailyRevenueByCategory(startDateStr, endDateStr);

  const byDate = new Map();
  for (const item of dates) {
    byDate.set(item.date, {
      date: item.date,
      day_label: item.day_label,
      manicure_gel_revenue: 0,
      pedicure_care_revenue: 0,
      total_revenue: 0,
    });
  }

  for (const row of rows) {
    const entry = byDate.get(row.date);
    if (!entry) continue;
    const catLower = String(row.category_name || '').toLowerCase();
    if (catLower.includes('manicure') || catLower.includes('żel') || catLower.includes('zel')) {
      entry.manicure_gel_revenue += row.revenue;
    } else {
      entry.pedicure_care_revenue += row.revenue;
    }
    entry.total_revenue += row.revenue;
  }

  return {
    start_date: startDateStr,
    end_date: endDateStr,
    days: Array.from(byDate.values()),
  };
}

function getPendingAppointments(query = {}) {
  const limit = parseLimit(query.limit, 5, 50);
  return dashboardRepository.getPendingAppointments(limit);
}

function getUpcomingAppointments(query = {}) {
  const limit = parseLimit(query.limit, 6, 50);
  return dashboardRepository.getUpcomingAppointments(limit);
}

function getOverview(query = {}) {
  return {
    kpis: getKpis(query),
    weekly_revenue: getWeeklyRevenue(query),
    pending: getPendingAppointments({ limit: query.pendingLimit }),
    upcoming: getUpcomingAppointments({ limit: query.upcomingLimit }),
  };
}

module.exports = {
  getKpis,
  getWeeklyRevenue,
  getPendingAppointments,
  getUpcomingAppointments,
  getOverview,
};
