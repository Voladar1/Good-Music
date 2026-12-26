const { UserRepository } = require("./userRepository");
const { UserModel } = require("../models/userModel");

class PostgresUserRepository extends UserRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  async findByLogin(login) {
    if (typeof login !== "string") {
      return null;
    }

    const normalizedLogin = login.trim().toLowerCase();

    if (!normalizedLogin) {
      return null;
    }

    const query = `
      SELECT id, email, password_hash, username, created_at
      FROM users
      WHERE LOWER(username) = $1 OR LOWER(email) = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [normalizedLogin]);

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    return new UserModel({
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      username: row.username,
      createdAt: row.created_at
    });
  }
}

module.exports = {
  PostgresUserRepository
};