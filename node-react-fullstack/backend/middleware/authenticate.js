const { createHttpError } = require("../errors/httpError");

function authenticate(req, res, next) {
  if (!req.services || !req.services.tokenService || !req.services.logger) {
    return next(createHttpError(500, "Authentication infrastructure is not available."));
  }

  const authHeader = req.header("authorization");

  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    req.services.logger.warn("Missing or invalid Authorization header");
    return next(createHttpError(401, "Authorization token is required."));
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    req.services.logger.warn("Empty bearer token in Authorization header");
    return next(createHttpError(401, "Authorization token is required."));
  }

  try {
    req.authUser = req.services.tokenService.verifyAccessToken(token);
    return next();
  } catch (error) {
    req.services.logger.warn({ tokenError: error.message }, "Token validation failed");
    return next(createHttpError(401, "Token is invalid or expired."));
  }
}

module.exports = {
  authenticate
};