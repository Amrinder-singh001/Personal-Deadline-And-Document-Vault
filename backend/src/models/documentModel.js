const { query } = require('../config/db');

/**
 * Fetch all documents belonging to a user.
 */
async function findAllByUser(userId) {
  const result = await query(
    `SELECT id, user_id, name, doc_type, issue_date, expiry_date, status, notes, created_at, updated_at
     FROM documents
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC`,
    [userId]
  );
  return result.rows;
}

/**
 * Fetch a single document owned by a user.
 */
async function findById(id, userId) {
  const result = await query(
    `SELECT id, user_id, name, doc_type, issue_date, expiry_date, status, notes, created_at, updated_at
     FROM documents
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return result.rows[0] || null;
}

/**
 * Create a new document record.
 */
async function create(userId, { name, docType, issueDate, expiryDate, status, notes }) {
  const result = await query(
    `INSERT INTO documents (user_id, name, doc_type, issue_date, expiry_date, status, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, user_id, name, doc_type, issue_date, expiry_date, status, notes, created_at, updated_at`,
    [userId, name.trim(), docType.trim(), issueDate || null, expiryDate || null, status, notes || '']
  );
  return result.rows[0];
}

/**
 * Update an existing document record owned by a user.
 */
async function update(id, userId, { name, docType, issueDate, expiryDate, status, notes }) {
  const result = await query(
    `UPDATE documents
     SET name = $1,
         doc_type = $2,
         issue_date = $3,
         expiry_date = $4,
         status = $5,
         notes = $6,
         updated_at = NOW()
     WHERE id = $7 AND user_id = $8
     RETURNING id, user_id, name, doc_type, issue_date, expiry_date, status, notes, created_at, updated_at`,
    [name.trim(), docType.trim(), issueDate || null, expiryDate || null, status, notes || '', id, userId]
  );
  return result.rows[0] || null;
}

/**
 * Delete a document record owned by a user.
 */
async function remove(id, userId) {
  const result = await query(
    'DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );
  return result.rows[0] || null;
}

/**
 * Map document_id -> linked deadlines for a user.
 */
async function findLinkedDeadlinesMap(userId) {
  const result = await query(
    `SELECT dd.document_id, d.id, d.title, d.due_date, d.is_completed
     FROM deadline_documents dd
     JOIN deadlines d ON d.id = dd.deadline_id
     WHERE d.user_id = $1
     ORDER BY d.due_date ASC`,
    [userId]
  );

  const map = new Map();
  for (const row of result.rows) {
    if (!map.has(row.document_id)) map.set(row.document_id, []);
    map.get(row.document_id).push({
      id: row.id,
      title: row.title,
      due_date: row.due_date,
      is_completed: row.is_completed,
    });
  }
  return map;
}

module.exports = {
  findAllByUser,
  findById,
  create,
  update,
  remove,
  findLinkedDeadlinesMap,
};
