const dashboardService = require('../services/dashboard.service');
const { OkResponse } = require('../responses');

function getOverview(req, res, next) {
  try {
    const data = dashboardService.getOverview(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getKpis(req, res, next) {
  try {
    const data = dashboardService.getKpis(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getWeeklyRevenue(req, res, next) {
  try {
    const data = dashboardService.getWeeklyRevenue(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getPendingAppointments(req, res, next) {
  try {
    const data = dashboardService.getPendingAppointments(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getUpcomingAppointments(req, res, next) {
  try {
    const data = dashboardService.getUpcomingAppointments(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOverview,
  getKpis,
  getWeeklyRevenue,
  getPendingAppointments,
  getUpcomingAppointments,
};
