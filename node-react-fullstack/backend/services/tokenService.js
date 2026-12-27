const jwt = require("jsonwebtoken");

class TokenService {
  constructor(secret, expiresIn) {
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  generateAccessToken(user) {
    return jwt.sign(
      {
        sub: String(user.id),
        username: user.login,
        email: user.email,
        role: Number.isInteger(Number(user.role)) ? Number(user.role) : 1
      },
      this.secret,
      { expiresIn: this.expiresIn }
    );
  }

  verifyAccessToken(token) {
    return jwt.verify(token, this.secret);
  }
}

module.exports = {
  TokenService
};