require("dotenv").config();

const express = require("express");
const cors = require("cors");
const authController = require("./controllers/authController");
const trackController = require("./controllers/trackController");
const { createLogger } = require("./logging/logger");
const { authenticate } = require("./middleware/authenticate");
const { authorizeAdmin } = require("./middleware/authorizeAdmin");
const { requestLogging } = require("./middleware/requestLogging");
const { requestScope } = require("./middleware/requestScope");

const app = express();
const port = Number(process.env.PORT) || 5000;
const appLogger = createLogger("app");

app.use(cors());
app.use(express.json());
app.use(requestLogging);
app.use(requestScope);

app.get("/api/message", (req, res) => {
  if (req.log) {
    req.log.info("Message endpoint requested");
  }

  res.json({
    message: "Hello from Node.js backend!",
    stackHint: "Ping-pong."
  });
});

app.post("/api/auth/login", authController.login);
app.post("/api/auth/register", authController.register);
app.get("/api/me", authenticate, authController.me);
app.get("/api/tracks", authenticate, trackController.list);
app.put("/api/tracks/:trackId/like", authenticate, trackController.setLiked);
app.post("/api/admin/tracks", authenticate, authorizeAdmin, trackController.create);
app.delete("/api/admin/tracks", authenticate, authorizeAdmin, trackController.removeMany);

app.listen(port, () => {
  appLogger.info({ port }, "Backend is running");
});