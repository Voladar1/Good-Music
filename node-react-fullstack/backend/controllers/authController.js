const { createHttpError } = require("../errors/httpError");

function getRequiredAuthContext(req) {
  if (!req.services || !req.services.authService) {
    throw new Error("Auth service is not available.");
  }

  if (!req.services.tokenService) {
    throw new Error("Token service is not available.");
  }

  if (!req.services.logger) {
    throw new Error("Request logger is not available.");
  }

  return {
    authService: req.services.authService,
    tokenService: req.services.tokenService,
    logger: req.services.logger
  };
}

async function login(req, res) {
  const { authService, tokenService, logger } = getRequiredAuthContext(req);
  const { login: rawLogin, password } = req.body;
  const result = await authService.login(rawLogin, password);

  if (!result.ok) {
    logger.warn({ login: rawLogin, statusCode: result.status }, "Login request rejected");
    throw createHttpError(result.status, result.message);
  }

  logger.info({ login: result.user.login }, "Login completed successfully");
  const accessToken = tokenService.generateAccessToken(result.user);

  return res.json({
    ok: true,
    message: result.message,
    user: result.user,
    accessToken
  });
}

async function register(req, res) {
  const { authService, tokenService, logger } = getRequiredAuthContext(req);
  const { email, username, password } = req.body;
  const result = await authService.register(email, username, password);

  if (!result.ok) {
    logger.warn({ email, username, statusCode: result.status }, "Register request rejected");
    throw createHttpError(result.status, result.message);
  }

  logger.info({ login: result.user.login, email: result.user.email }, "User registered successfully");
  const accessToken = tokenService.generateAccessToken(result.user);

  return res.status(result.status).json({
    ok: true,
    message: result.message,
    user: result.user,
    accessToken
  });
}

function me(req, res) {
  if (!req.authUser) {
    throw createHttpError(401, "Unauthorized request.");
  }

  return res.json({
    ok: true,
    user: {
      id: req.authUser.sub,
      username: req.authUser.username,
      email: req.authUser.email,
      role: Number.isInteger(Number(req.authUser.role)) ? Number(req.authUser.role) : 1
    }
  });
}

module.exports = {
  login,
  register,
  me
};