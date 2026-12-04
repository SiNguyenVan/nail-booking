class ErrorResponse extends Error {
  constructor(message = 'Internal Server Error', statusCode = 500, code = 'INTERNAL_SERVER_ERROR', details = undefined) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

class BadRequestError extends ErrorResponse {
  constructor(message = 'Bad Request', details = undefined) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

class UnauthorizedError extends ErrorResponse {
  constructor(message = 'Unauthorized', details = undefined) {
    super(message, 401, 'UNAUTHORIZED', details);
  }
}

class ForbiddenError extends ErrorResponse {
  constructor(message = 'Forbidden', details = undefined) {
    super(message, 403, 'FORBIDDEN', details);
  }
}

class NotFoundError extends ErrorResponse {
  constructor(message = 'Not Found', details = undefined) {
    super(message, 404, 'NOT_FOUND', details);
  }
}

class ConflictError extends ErrorResponse {
  constructor(message = 'Conflict', details = undefined) {
    super(message, 409, 'CONFLICT', details);
  }
}

class UnprocessableEntityError extends ErrorResponse {
  constructor(message = 'Unprocessable Entity', details = undefined) {
    super(message, 422, 'UNPROCESSABLE_ENTITY', details);
  }
}

class InternalServerError extends ErrorResponse {
  constructor(message = 'Internal Server Error', details = undefined) {
    super(message, 500, 'INTERNAL_SERVER_ERROR', details);
  }
}

function sendError(res, err) {
  const statusCode = err.statusCode || err.status || 500;
  const code = err.code || (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'ERROR');
  const message = err.message || 'Internal Server Error';

  const body = {
    success: false,
    statusCode,
    code,
    message,
  };

  if (err.details !== undefined) {
    body.details = err.details;
  }

  return res.status(statusCode).json(body);
}

module.exports = {
  ErrorResponse,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  UnprocessableEntityError,
  InternalServerError,
  sendError,
};
