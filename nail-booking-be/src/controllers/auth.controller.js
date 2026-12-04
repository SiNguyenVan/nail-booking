const authService = require('../services/auth.service');
const { OkResponse } = require('../responses');

function login(req, res, next) {
  try {
    const result = authService.login(req.body);
    return new OkResponse({
      message: 'Login successful',
      data: result,
    }).send(res);
  } catch (err) {
    return next(err);
  }
}

function me(req, res) {
  return new OkResponse({
    data: req.user,
  }).send(res);
}

module.exports = {
  login,
  me,
};
