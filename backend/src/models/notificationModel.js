const { query } = require('../config/db');

async function insertIfNotExists({ userId, deadlineId, reminderType, triggerDate, message }) {
  const result = await query(
    `INSERT INTO notifications (user_id, deadline_id, reminder_type, trigger_date, message)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, deadline_id, reminder_type, trigger_date) DO NOTHING
     RETURNING id`,
    [userId, deadlineId, reminderType, triggerDate, message]
  );
  return result.rows[0] || null;
}

async function findAllByUser(userId) {
  const result = await query(
    `SELECT n.id, n.deadline_id, n.reminder_type, n.trigger_date, n.message, n.is_read, n.created_at,
            d.title AS deadline_title, d.due_date, d.importance, d.category, d.is_completed
     FROM notifications n
     JOIN deadlines d ON d.id = n.deadline_id
     WHERE n.user_id = $1
     ORDER BY n.is_read ASC, n.created_at DESC, n.id DESC`,
    [userId]
  );
  return result.rows;
}

async function countUnread(userId) {
  const result = await query(
    'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );
  return result.rows[0]?.count || 0;
}

async function markRead(id, userId) {
  const result = await query(
    `UPDATE notifications SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING id, is_read`,
    [id, userId]
  );
  return result.rows[0] || null;
}

async function markAllRead(userId) {
  await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE', [userId]);
}

async function deleteForDeadline(deadlineId, userId) {
  await query('DELETE FROM notifications WHERE deadline_id = $1 AND user_id = $2', [deadlineId, userId]);
}

module.exports = {
  insertIfNotExists,
  findAllByUser,
  countUnread,
  markRead,
  markAllRead,
  deleteForDeadline,
};
