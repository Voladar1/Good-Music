const { UserRepository } = require("./userRepository");
const { UserModel } = require("../models/userModel");

class InMemoryUserRepository extends UserRepository {
  constructor(seedUsers) {
    super();
    this.users = seedUsers.map((user) => new UserModel(user));
  }

  async findByLogin(login) {
    if (typeof login !== "string") {
      return null;
    }

    const normalizedLogin = login.trim().toLowerCase();

    if (!normalizedLogin) {
      return null;
    }

    return this.users.find(
      (user) => user.username.toLowerCase() === normalizedLogin || user.email.toLowerCase() === normalizedLogin
    ) || null;
  }

  async findByUsername(username) {
    if (typeof username !== "string") {
      return null;
    }

    const normalizedUsername = username.trim().toLowerCase();

    if (!normalizedUsername) {
      return null;
    }

    return this.users.find((user) => user.username.toLowerCase() === normalizedUsername) || null;
  }

  async findByEmail(email) {
    if (typeof email !== "string") {
      return null;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      return null;
    }

    return this.users.find((user) => user.email.toLowerCase() === normalizedEmail) || null;
  }

  async create(userData) {
    const nextId = this.users.reduce((maxId, user) => Math.max(maxId, user.id), 0) + 1;

    const createdUser = new UserModel({
      id: nextId,
      email: userData.email,
      passwordHash: userData.passwordHash,
      username: userData.username,
      role: Number.isInteger(Number(userData.role)) ? Number(userData.role) : 1,
      createdAt: new Date()
    });

    this.users.push(createdUser);

    return createdUser;
  }

  async updatePasswordHash(userId, passwordHash) {
    const parsedUserId = Number(userId);
    const user = this.users.find((item) => item.id === parsedUserId);

    if (!user) {
      return null;
    }

    user.passwordHash = passwordHash;
    return user;
  }
}

module.exports = {
  InMemoryUserRepository
};