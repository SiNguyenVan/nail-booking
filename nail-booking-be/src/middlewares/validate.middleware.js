const { BadRequestError } = require('../responses');

function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new BadRequestError('Validation failed', details));
    }

    req.body = result.data;
    return next();
  };
}

module.exports = {
  validateBody,
};
