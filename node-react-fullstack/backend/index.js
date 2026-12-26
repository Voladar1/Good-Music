require("dotenv").config();

const express = require("express");
const cors = require("cors");
const authController = require("./controllers/authController");
const { requestScope } = require("./middleware/requestScope");

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());
app.use(requestScope);

app.get("/api/message", (req, res) => {
  res.json({
    message: "Hello from Node.js backend!",
    stackHint: "Ping-pong."
  });
});

app.post("/api/auth/login", authController.login);

app.listen(port, () => {
  console.log(`Backend is running on http://localhost:${port}`);
});