const { AuthService } = require("../services/authService");
const { TrackService } = require("../services/trackService");
const { TokenService } = require("../services/tokenService");
const { createRepositories } = require("../repositories/repositoryFactory");
const { createLogger } = require("../logging/logger");

const repositories = createRepositories();
const tokenSecret = process.env.JWT_SECRET;
const tokenExpiresIn = process.env.JWT_EXPIRES_IN || "2h";
const scopeLogger = createLogger("requestScope");

if (!tokenSecret) {
  throw new Error("JWT_SECRET is not configured.");
}

const tokenService = new TokenService(tokenSecret, tokenExpiresIn);

scopeLogger.info({ repositoryMode: repositories.mode }, "Repositories initialized");

function requestScope(req, res, next) {
  const serviceLogger = createLogger("auth").child({ RequestId: req.requestId });

  req.services = {
    authService: new AuthService(repositories.userRepository),
    trackService: new TrackService(repositories.trackRepository),
    tokenService,
    logger: serviceLogger
  };

  req.repositories = repositories;

  next();
}

module.exports = {
  requestScope
};