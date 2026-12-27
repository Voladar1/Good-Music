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
        id: user.id,
        login: user.username,
        displayName,
        email: user.email,
        role: user.role
      }
    };
  }

  async register(rawEmail, rawUsername, rawPassword) {
    if (typeof rawEmail !== "string" || typeof rawUsername !== "string" || typeof rawPassword !== "string") {
      return {
        ok: false,
        status: 400,
        message: "Email, username and password are required."
      };
    }

    const email = rawEmail.trim().toLowerCase();
    const username = rawUsername.trim();
    const password = rawPassword;

    if (!email || !username || !password) {
      return {
        ok: false,
        status: 400,
        message: "Email, username and password are required."
      };
    }

    const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!hasValidEmail) {
      return {
        ok: false,
        status: 400,
        message: "Email format is invalid."
      };
    }

    const existingByUsername = await this.userRepository.findByUsername(username);

    if (existingByUsername) {
      return {
        ok: false,
        status: 409,
        message: "Username is already taken."
      };
    }

    const existingByEmail = await this.userRepository.findByEmail(email);

    if (existingByEmail) {
      return {
        ok: false,
        status: 409,
        message: "Email is already registered."
      };
    }

    const createdUser = await this.userRepository.create({
      email,
      username,
      passwordHash: password,
      role: 1
    });

    return {
      ok: true,
      status: 201,
      message: "Registration successful.",
      user: {
        id: createdUser.id,
        login: createdUser.username,
        displayName: createdUser.username,
        email: createdUser.email,
        role: createdUser.role
      }
    };
  }
}

module.exports = {
  AuthService
};