const categoryService = require('../services/category.service');
const { OkResponse, CreatedResponse } = require('../responses');

function listCategories(_req, res, next) {
  try {
    const data = categoryService.getAllCategories();
    return new OkResponse({ data }).send(res);
  } catch (err) {
    return next(err);
  }
}

function createCategory(req, res, next) {
  try {
    const data = categoryService.createCategory(req.body);
    return new CreatedResponse({
      message: 'Category created successfully',
      data,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCategories,
  createCategory,
};
