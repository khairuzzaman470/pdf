function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Not Found: ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  const statusFromErr = err && Number.isInteger(err.statusCode) ? err.statusCode : null;
  const status = statusFromErr || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  res.status(status).json({
    message: err.message || "Server error",
  });
}

module.exports = { notFound, errorHandler };
