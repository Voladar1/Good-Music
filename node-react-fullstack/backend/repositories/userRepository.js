class UserRepository {
  async findByLogin(login) {
    throw new Error("Not implemented: findByLogin(login)");
  }

  async findByUsername(username) {
    throw new Error("Not implemented: findByUsername(username)");
  }

  async findByEmail(email) {
    throw new Error("Not implemented: findByEmail(email)");
  }

  async create(userData) {
    throw new Error("Not implemented: create(userData)");
  }

  async updatePasswordHash(userId, passwordHash) {
    throw new Error("Not implemented: updatePasswordHash(userId, passwordHash)");
  }
}

module.exports = {
  UserRepository
};