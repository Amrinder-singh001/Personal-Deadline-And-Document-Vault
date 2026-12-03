const { Pool } = require('pg');
const env = require('./env');

const pool = env.databaseUrl
  ? new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
    })
  : null;

/**
 * Execute a parameterized SQL query against PostgreSQL.
 */
async function query(text, params = []) {
  if (!pool) {
    const err = new Error('DATABASE_URL is not configured in backend/.env');
    err.statusCode = 500;
    throw err;
  }
  return pool.query(text, params);
}

module.exports = {
  pool,
  query,
};
