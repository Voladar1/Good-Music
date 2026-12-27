const { serializeException } = require("../logging/logger");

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
  try {
    const { authService, tokenService, logger } = getRequiredAuthContext(req);
    const { login: rawLogin, password } = req.body;
    const result = await authService.login(rawLogin, password);

    if (!result.ok) {
      logger.warn({ login: rawLogin, statusCode: result.status }, "Login request rejected");

      return res.status(result.status).json({
        ok: false,
        message: result.message
      });
    }

    logger.info({ login: result.user.login }, "Login completed successfully");
    const accessToken = tokenService.generateAccessToken(result.user);

    return res.json({
      ok: true,
      message: result.message,
      user: result.user,
      accessToken
    });
  } catch (error) {
    if (req.services && req.services.logger) {
      req.services.logger.error({ exception: serializeException(error) }, "Unhandled exception in login flow");
    }

    return res.status(500).json({
      ok: false,
      message: `Auth flow failed: ${error.message}`
    });
  }
}

async function register(req, res) {
  try {
    const { authService, tokenService, logger } = getRequiredAuthContext(req);
    const { email, username, password } = req.body;
    const result = await authService.register(email, username, password);

    if (!result.ok) {
      logger.warn({ email, username, statusCode: result.status }, "Register request rejected");

      return res.status(result.status).json({
        ok: false,
        message: result.message
      });
    }

    logger.info({ login: result.user.login, email: result.user.email }, "User registered successfully");
    const accessToken = tokenService.generateAccessToken(result.user);

    return res.status(result.status).json({
      ok: true,
      message: result.message,
      user: result.user,
      accessToken
    });
  } catch (error) {
    if (error && error.code === "23505") {
      req.services.logger.warn({ email: req.body && req.body.email, username: req.body && req.body.username }, "Unique constraint conflict during register");

      return res.status(409).json({
        ok: false,
        message: "User with this email or username already exists."
      });
    }

    if (req.services && req.services.logger) {
      req.services.logger.error({ exception: serializeException(error) }, "Unhandled exception in register flow");
    }

    return res.status(500).json({
      ok: false,
      message: `Auth flow failed: ${error.message}`
    });
  }
}

function me(req, res) {
  if (!req.authUser) {
    return res.status(401).json({
      ok: false,
      message: "Unauthorized request."
    });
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