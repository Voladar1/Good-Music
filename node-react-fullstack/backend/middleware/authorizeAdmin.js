const { createHttpError } = require("../errors/httpError");

function authorizeAdmin(req, res, next) {
  if (!req.authUser) {
    return next(createHttpError(401, "Unauthorized request."));
  }

  const role = Number(req.authUser.role);

  if (!Number.isInteger(role) || role !== 0) {
    return next(createHttpError(403, "Admin role is required."));
  }

  return next();
}

module.exports = {
  authorizeAdmin
};