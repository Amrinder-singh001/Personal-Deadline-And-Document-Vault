const { query, pool } = require('../config/db');

async function findAllByUser(userId) {
  const result = await query(
    `SELECT id, user_id, title, category, due_date, importance, description,
            is_recurring, recurrence_interval, is_completed, completed_at, created_at, updated_at
     FROM deadlines
     WHERE user_id = $1
     ORDER BY is_completed ASC, due_date ASC, id DESC`,
    [userId]
  );
  return result.rows;
}

async function findById(id, userId) {
  const result = await query(
    `SELECT id, user_id, title, category, due_date, importance, description,
            is_recurring, recurrence_interval, is_completed, completed_at, created_at, updated_at
     FROM deadlines
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return result.rows[0] || null;
}

async function create(userId, data, documentIds = []) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO deadlines
        (user_id, title, category, due_date, importance, description, is_recurring, recurrence_interval)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, user_id, title, category, due_date, importance, description,
                 is_recurring, recurrence_interval, is_completed, completed_at, created_at, updated_at`,
      [
        userId,
        data.title.trim(),
        data.category.trim(),
        data.dueDate,
        data.importance,
        data.description || '',
        Boolean(data.isRecurring),
        data.isRecurring ? 'yearly' : null,
      ]
    );
    const created = result.rows[0];
    await syncRequiredDocumentsWithClient(client, created.id, userId, documentIds);
    await client.query('COMMIT');
    return created;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function update(id, userId, data, documentIds = null) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `UPDATE deadlines
       SET title = $1,
           category = $2,
           due_date = $3,
           importance = $4,
           description = $5,
           is_recurring = $6,
           recurrence_interval = $7,
           updated_at = NOW()
       WHERE id = $8 AND user_id = $9
       RETURNING id, user_id, title, category, due_date, importance, description,
                 is_recurring, recurrence_interval, is_completed, completed_at, created_at, updated_at`,
      [
        data.title.trim(),
        data.category.trim(),
        data.dueDate,
        data.importance,
        data.description || '',
        Boolean(data.isRecurring),
        data.isRecurring ? 'yearly' : null,
        id,
        userId,
      ]
    );
    const updated = result.rows[0] || null;
    if (!updated) {
      await client.query('ROLLBACK');
      return null;
    }
    if (Array.isArray(documentIds)) {
      await syncRequiredDocumentsWithClient(client, id, userId, documentIds);
    }
    await client.query('COMMIT');
    return updated;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateDueDate(id, userId, newDueDate) {
  const result = await query(
    `UPDATE deadlines
     SET due_date = $1, updated_at = NOW()
     WHERE id = $2 AND user_id = $3
     RETURNING id, user_id, title, category, due_date, importance, description,
               is_recurring, recurrence_interval, is_completed, completed_at, created_at, updated_at`,
    [newDueDate, id, userId]
  );
  return result.rows[0] || null;
}

async function setCompleted(id, userId, isCompleted) {
  const result = await query(
    `UPDATE deadlines
     SET is_completed = $1,
         completed_at = CASE WHEN $1 THEN NOW() ELSE NULL END,
         updated_at = NOW()
     WHERE id = $2 AND user_id = $3
     RETURNING id, user_id, title, category, due_date, importance, description,
               is_recurring, recurrence_interval, is_completed, completed_at, created_at, updated_at`,
    [Boolean(isCompleted), id, userId]
  );
  return result.rows[0] || null;
}

async function remove(id, userId) {
  const result = await query(
    'DELETE FROM deadlines WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );
  return result.rows[0] || null;
}

async function syncRequiredDocumentsWithClient(client, deadlineId, userId, documentIds) {
  await client.query('DELETE FROM deadline_documents WHERE deadline_id = $1', [deadlineId]);

  const uniqueIds = [...new Set(documentIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (uniqueIds.length === 0) return;

  // Ensure only documents owned by this user are linked
  await client.query(
    `INSERT INTO deadline_documents (deadline_id, document_id)
     SELECT $1, id FROM documents WHERE user_id = $2 AND id = ANY($3::int[])
     ON CONFLICT DO NOTHING`,
    [deadlineId, userId, uniqueIds]
  );
}

async function findDocumentsMapForUser(userId) {
  const result = await query(
    `SELECT dd.deadline_id, doc.id, doc.name, doc.doc_type, doc.expiry_date, doc.status
     FROM deadline_documents dd
     JOIN deadlines dl ON dl.id = dd.deadline_id
     JOIN documents doc ON doc.id = dd.document_id
     WHERE dl.user_id = $1
     ORDER BY doc.name ASC`,
    [userId]
  );

  const map = new Map();
  for (const row of result.rows) {
    if (!map.has(row.deadline_id)) map.set(row.deadline_id, []);
    map.get(row.deadline_id).push(row);
  }
  return map;
}

async function findDocumentsForDeadline(deadlineId, userId) {
  const result = await query(
    `SELECT doc.id, doc.name, doc.doc_type, doc.expiry_date, doc.status
     FROM deadline_documents dd
     JOIN deadlines dl ON dl.id = dd.deadline_id
     JOIN documents doc ON doc.id = dd.document_id
     WHERE dd.deadline_id = $1 AND dl.user_id = $2
     ORDER BY doc.name ASC`,
    [deadlineId, userId]
  );
  return result.rows;
}

module.exports = {
  findAllByUser,
  findById,
  create,
  update,
  updateDueDate,
  setCompleted,
  remove,
  findDocumentsMapForUser,
  findDocumentsForDeadline,
};
