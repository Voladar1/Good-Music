class UserRepository {
  async findByLogin(login) {
    throw new Error("Not implemented: findByLogin(login)");
  }
}

module.exports = {
  UserRepository
};