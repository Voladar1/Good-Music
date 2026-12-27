function authorizeAdmin(req, res, next) {
  if (!req.authUser) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized request."
    });
  }

  const role = Number(req.authUser.role);

  if (!Number.isInteger(role) || role !== 0) {
    return res.status(403).json({
      ok: false,
      message: "Admin role is required."
    });
  }

  return next();
}

module.exports = {
  authorizeAdmin
};