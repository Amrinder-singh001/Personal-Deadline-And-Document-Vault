const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

/**
 * Run idempotent SQL schema migration.
 */
async function runMigrations() {
  if (!pool) {
    throw new Error('DATABASE_URL is not configured. Copy backend/.env.example to backend/.env first.');
  }

  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Database schema migrated successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}

module.exports = { runMigrations };
