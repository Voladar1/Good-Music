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

  verifyAccessTokenForStream(token, graceSeconds) {
    const parsedGraceSeconds = Number(graceSeconds);
    const effectiveGraceSeconds = Number.isFinite(parsedGraceSeconds) && parsedGraceSeconds >= 0 ? parsedGraceSeconds : 0;
    const decoded = jwt.verify(token, this.secret, { ignoreExpiration: true });

    if (!decoded || !decoded.exp) {
      return decoded;
    }

    const nowInSeconds = Math.floor(Date.now() / 1000);

    if (nowInSeconds > Number(decoded.exp) + effectiveGraceSeconds) {
      throw new Error("Token is expired for stream playback.");
    }

    return decoded;
  }
}

module.exports = {
  TokenService
};