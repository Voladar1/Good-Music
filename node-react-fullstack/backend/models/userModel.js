class UserModel {
  constructor({ id, email, passwordHash, username, createdAt }) {
    this.id = id;
    this.email = email;
    this.passwordHash = passwordHash;
    this.username = username;
    this.createdAt = createdAt;
  }
}

module.exports = {
  UserModel
};