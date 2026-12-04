const appointmentService = require('../services/appointment.service');
const { OkResponse, CreatedResponse, PaginatedResponse } = require('../responses');

function listAppointments(req, res, next) {
  try {
    const { data, pagination } = appointmentService.listAppointments(req.query);
    return new PaginatedResponse({ data, pagination }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getAppointmentById(req, res, next) {
  try {
    const data = appointmentService.getAppointmentById(req.params.id);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getAppointmentServices(req, res, next) {
  try {
    const data = appointmentService.getAppointmentServices(req.params.id);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getCalendarSummary(req, res, next) {
  try {
    const data = appointmentService.getCalendarSummary(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function createAppointment(req, res, next) {
  try {
    const data = appointmentService.createAppointment(req.body);
    return new CreatedResponse({
      message: 'Appointment created successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function updateAppointmentStatus(req, res, next) {
  try {
    const data = appointmentService.updateAppointmentStatus(req.params.id, req.body);
    return new OkResponse({
      message: 'Appointment status updated successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function listStaff(_req, res, next) {
  try {
    const data = appointmentService.listStaff();
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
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
