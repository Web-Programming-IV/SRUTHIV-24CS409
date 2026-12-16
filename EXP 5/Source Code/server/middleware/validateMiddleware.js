const { validationResult } = require('express-validator');

/**
 * Collects express-validator errors and returns a standardized 422 response.
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const formatted = errors.array().map((e) => ({
    field: e.path || e.param,
    message: e.msg,
  }));

  return res.status(422).json({
    success: false,
    message: formatted[0]?.message || 'Validation failed',
    errors: formatted,
  });
}

module.exports = { handleValidationErrors };
