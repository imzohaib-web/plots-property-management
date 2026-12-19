/**
 * Custom application error with HTTP status code and optional validation details.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {Array<object>} [errors]
   */
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

/**
 * 404 handler for unmatched API routes.
 */
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error-handling middleware.
 * Normalizes Mongoose, JSON parse, and ApiError exceptions without exposing internals.
 */
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  if (err.type === 'entity.parse.failed' && err instanceof SyntaxError) {
    statusCode = 400;
    message = 'Invalid JSON request body';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path || 'identifier'}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = err.keyPattern ? Object.keys(err.keyPattern) : [];
    message = duplicateFields.length
      ? `Duplicate record for ${duplicateFields.join(', ')}`
      : 'Duplicate record already exists';
  } else if (statusCode >= 500 && !(err instanceof ApiError)) {
    message = 'An unexpected server error occurred';
    errors = undefined;
  }

  const payload = {
    success: false,
    message,
  };

  if (Array.isArray(errors) && errors.length > 0) {
    payload.errors = errors;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  ApiError,
  notFound,
  errorHandler,
};
