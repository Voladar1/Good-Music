const { Pool } = require("pg");

let pool;

function getPostgresPool() {
  if (pool) {
    return pool;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured while PostgreSQL mode is enabled.");
  }

  pool = new Pool({
    connectionString
  });

  return pool;
}

async function closePostgresPool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

module.exports = {
  getPostgresPool,
  closePostgresPool
};