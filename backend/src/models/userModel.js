const { query } = require('../config/db');

/**
 * Find a user record by email (includes password_hash for login verification).
 */
async function findByEmail(email) {
  const result = await query(
    'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
    [email.toLowerCase().trim()]
  );
  return result.rows[0] || null;
}

/**
 * Find a safe user profile by ID (excludes password_hash).
 */
async function findById(id) {
  const result = await query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Insert a new user and return the safe profile.
 */
async function createUser({ name, email, passwordHash }) {
  const result = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [name.trim(), email.toLowerCase().trim(), passwordHash]
  );
  return result.rows[0];
}

module.exports = {
  findByEmail,
  findById,
  createUser,
};
