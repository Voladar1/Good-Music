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
}

module.exports = {
  InMemoryUserRepository
};