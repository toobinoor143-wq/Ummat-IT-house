function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, _req, res, _next) {
  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  let message = error.message;
  if (error.name === "ValidationError" || error.name === "CastError" || error.type === "entity.parse.failed") statusCode = 400;
  if (error.code === 11000) { statusCode = 409; message = "A record with that unique value already exists."; }
  if (statusCode >= 500) console.error(error.message);

  res.status(statusCode).json({
    message: statusCode >= 500 ? "An unexpected server error occurred." : message,
  });
}

module.exports = { notFound, errorHandler };
