const serviceService = require('../services/service.service');
const { OkResponse, PaginatedResponse, CreatedResponse } = require('../responses');

function listServices(req, res, next) {
  try {
    const { data, pagination } = serviceService.searchServices(req.query);
    return new PaginatedResponse({ data, pagination }).send(res);
  } catch (err) {
    return next(err);
  }
}

function listAllServices(_req, res, next) {
  try {
    const data = serviceService.getAllServices();
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function getServiceById(req, res, next) {
  try {
    const data = serviceService.getServiceById(req.params.id);
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function createService(req, res, next) {
  try {
    const data = serviceService.createService(req.body);
    return new CreatedResponse({
      message: 'Service created successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function updateServiceStaff(req, res, next) {
  try {
    const data = serviceService.updateServiceStaff(req.params.id, req.body.staff);
    return new OkResponse({
      message: 'Service staff updated successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listServices,
  listAllServices,
  getServiceById,
  createService,
  updateServiceStaff,
};
