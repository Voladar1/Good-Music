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
      SELECT id, email, password_hash, username, role, created_at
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
      role: row.role,
      createdAt: row.created_at
    });
  }

  async findByUsername(username) {
    if (typeof username !== "string") {
      return null;
    }

    const normalizedUsername = username.trim().toLowerCase();

    if (!normalizedUsername) {
      return null;
    }

    const query = `
      SELECT id, email, password_hash, username, role, created_at
      FROM users
      WHERE LOWER(username) = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [normalizedUsername]);

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    return new UserModel({
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      username: row.username,
      role: row.role,
      createdAt: row.created_at
    });
  }

  async findByEmail(email) {
    if (typeof email !== "string") {
      return null;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      return null;
    }

    const query = `
      SELECT id, email, password_hash, username, role, created_at
      FROM users
      WHERE LOWER(email) = $1
      LIMIT 1
    `;

    const result = await this.pool.query(query, [normalizedEmail]);

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    return new UserModel({
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      username: row.username,
      role: row.role,
      createdAt: row.created_at
    });
  }

  async create(userData) {
    const query = `
      INSERT INTO users (email, password_hash, username, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, email, password_hash, username, role, created_at
    `;

    const role = Number.isInteger(Number(userData.role)) ? Number(userData.role) : 1;
    const result = await this.pool.query(query, [userData.email, userData.passwordHash, userData.username, role]);
    const row = result.rows[0];

    return new UserModel({
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      username: row.username,
      role: row.role,
      createdAt: row.created_at
    });
  }

  async updatePasswordHash(userId, passwordHash) {
    const query = `
      UPDATE users
      SET password_hash = $2
      WHERE id = $1
      RETURNING id, email, password_hash, username, role, created_at
    `;

    const result = await this.pool.query(query, [userId, passwordHash]);

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];

    return new UserModel({
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      username: row.username,
      role: row.role,
      createdAt: row.created_at
    });
  }
}

module.exports = {
  PostgresUserRepository
};