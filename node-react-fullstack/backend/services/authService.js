class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async login(rawLogin, password) {
    if (typeof rawLogin !== "string" || typeof password !== "string") {
      return {
        ok: false,
        status: 400,
        message: "Login and password are required."
      };
    }

    const normalizedLogin = rawLogin.trim();

    if (!normalizedLogin || !password) {
      return {
        ok: false,
        status: 400,
        message: "Login and password are required."
      };
    }

    const user = await this.userRepository.findByLogin(normalizedLogin);

    if (!user || user.passwordHash !== password) {
      return {
        ok: false,
        status: 401,
        message: "Invalid login or password."
      };
    }

    const displayName = user.username;

    return {
      ok: true,
      status: 200,
      message: "Login successful.",
      user: {
        login: user.username,
        displayName
      }
    };
  }
}

module.exports = {
  AuthService
};