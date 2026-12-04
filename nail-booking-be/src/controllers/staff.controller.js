const staffService = require('../services/staff.service');
const { OkResponse, CreatedResponse, PaginatedResponse } = require('../responses');

function listStaff(req, res, next) {
  try {
    const { data, pagination } = staffService.listStaff(req.query);
    return new PaginatedResponse({ data, pagination }).send(res);
  } catch (err) {
    return next(err);
  }
}

function listAllStaff(req, res, next) {
  try {
    const data = staffService.getAllActiveStaff(req.query);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getStaffById(req, res, next) {
  try {
    const data = staffService.getStaffById(req.params.id);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function createStaff(req, res, next) {
  try {
    const data = staffService.createStaff(req.body);
    return new CreatedResponse({
      message: 'Staff created successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function updateStaff(req, res, next) {
  try {
    const data = staffService.updateStaff(req.params.id, req.body);
    return new OkResponse({
      message: 'Staff updated successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function deleteStaff(req, res, next) {
  try {
    const data = staffService.deleteStaff(req.params.id);
    return new OkResponse({
      message: 'Staff deleted successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function updateWorkingHours(req, res, next) {
  try {
    const data = staffService.updateWorkingHours(req.params.id, req.body.working_hours);
    return new OkResponse({
      message: 'Working hours updated successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function updateStaffServices(req, res, next) {
  try {
    const data = staffService.updateStaffServices(req.params.id, req.body.services);
    return new OkResponse({
      message: 'Staff services updated successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStaff,
  listAllStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff,
  updateWorkingHours,
  updateStaffServices,
};
