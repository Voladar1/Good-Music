const multer = require("multer");
const { serializeException } = require("../logging/logger");

function resolveStatusCode(error) {
  if (!error) {
    return 500;
  }

  if (Number.isInteger(error.statusCode)) {
    return error.statusCode;
  }

  if (Number.isInteger(error.status)) {
    return error.status;
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    return 413;
  }

  if (error instanceof multer.MulterError) {
    return 400;
  }

  if (error.code === "23505") {
    return 409;
  }

  if (error.code === "22P02") {
    return 400;
  }

  if (error.name === "SyntaxError" && Object.prototype.hasOwnProperty.call(error, "body")) {
    return 400;
  }

  return 500;
}

function resolveErrorMessage(error, statusCode) {
  if (statusCode >= 500) {
    return "Unhandled server error.";
  }

  if (error && typeof error.message === "string" && error.message.trim()) {
    return error.message;
  }

  return "Request failed.";
}

function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = resolveStatusCode(error);
  const message = resolveErrorMessage(error, statusCode);
  const logger = (req.services && req.services.logger) || req.log;

  if (logger && typeof logger.error === "function") {
    logger.error(
      {
        statusCode,
        exception: serializeException(error)
      },
      "Request failed"
    );
  }

  return res.status(statusCode).json({
    ok: false,
    message
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};