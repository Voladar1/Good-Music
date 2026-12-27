const { randomUUID } = require("crypto");
const { createLogger } = require("../logging/logger");

const httpLogger = createLogger("http");

function requestLogging(req, res, next) {
  const requestId = req.header("x-request-id") || randomUUID();
  const startedAt = Date.now();

  req.requestId = requestId;
  req.log = httpLogger.child({ RequestId: requestId });

  res.setHeader("x-request-id", requestId);

  req.log.info(
    {
      method: req.method,
      path: req.originalUrl
    },
    "Incoming HTTP request"
  );

  res.on("finish", () => {
    req.log.info(
      {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt
      },
      "HTTP request completed"
    );
  });

  next();
}

module.exports = {
  requestLogging
};