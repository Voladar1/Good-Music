const pino = require("pino");

const rootLogger = pino({
  level: process.env.LOG_LEVEL || "info",
  base: null,
  messageKey: "message",
  timestamp: () => `,"date":"${new Date().toISOString()}"`,
  formatters: {
    level: (label) => ({ level: label })
  }
});

function createLogger(sourceContext) {
  return rootLogger.child({ logger: sourceContext });
}

function serializeException(error) {
  if (!error) {
    return null;
  }

  return {
    name: error.name,
    message: error.message,
    stack: error.stack
  };
}

module.exports = {
  createLogger,
  serializeException
};