class UserModel {
  constructor({ id, email, passwordHash, username, role, createdAt }) {
    this.id = id;
    this.email = email;
    this.passwordHash = passwordHash;
    this.username = username;
    this.role = Number.isInteger(Number(role)) ? Number(role) : 1;
    this.createdAt = createdAt;
  }
}

module.exports = {
  UserModel
};