const deadlineModel = require('../models/deadlineModel');
const notificationModel = require('../models/notificationModel');
const { toIsoDate, todayIso, diffDays } = require('../utils/dates');
const { createHttpError } = require('../utils/validators');

/**
 * Evaluate active deadlines for a user and generate deduplicated reminders
 * at sensible intervals: 7d, 3d, 1d, and overdue.
 */
async function syncRemindersForUser(userId) {
  const deadlines = await deadlineModel.findAllByUser(userId);
  const today = todayIso();

  for (const dl of deadlines) {
    if (dl.is_completed) continue;

    const dueIso = toIsoDate(dl.due_date);
    const daysLeft = diffDays(today, dueIso);

    let reminderType = null;
    let message = '';

    if (daysLeft < 0) {
      const overdueDays = Math.abs(daysLeft);
      reminderType = 'overdue';
      message = `"${dl.title}" is overdue by ${overdueDays} day${overdueDays === 1 ? '' : 's'} (due ${dueIso}).`;
    } else if (daysLeft <= 1) {
      reminderType = '1d';
      message =
        daysLeft === 0
          ? `"${dl.title}" is due today (${dueIso}).`
          : `"${dl.title}" is due tomorrow (${dueIso}).`;
    } else if (daysLeft <= 3) {
      reminderType = '3d';
      message = `"${dl.title}" is due in ${daysLeft} days (${dueIso}).`;
    } else if (daysLeft <= 7) {
      reminderType = '7d';
      message = `"${dl.title}" is coming up in ${daysLeft} days (${dueIso}).`;
    }

    if (reminderType) {
      await notificationModel.insertIfNotExists({
        userId,
        deadlineId: dl.id,
        reminderType,
        triggerDate: dueIso,
        message,
      });
    }
  }
}

async function listNotifications(userId) {
  await syncRemindersForUser(userId);
  const [rows, unreadCount] = await Promise.all([
    notificationModel.findAllByUser(userId),
    notificationModel.countUnread(userId),
  ]);

  const notifications = rows.map((n) => ({
    id: n.id,
    deadlineId: n.deadline_id,
    deadlineTitle: n.deadline_title,
    dueDate: toIsoDate(n.due_date),
    importance: n.importance,
    category: n.category,
    isCompleted: n.is_completed,
    reminderType: n.reminder_type,
    triggerDate: toIsoDate(n.trigger_date),
    message: n.message,
    isRead: n.is_read,
    createdAt: n.created_at,
  }));

  return { notifications, unreadCount };
}

async function markNotificationRead(id, userId) {
  const updated = await notificationModel.markRead(id, userId);
  if (!updated) throw createHttpError(404, 'Notification not found');
  return updated;
}

async function markAllNotificationsRead(userId) {
  await notificationModel.markAllRead(userId);
  return { success: true };
}

module.exports = {
  syncRemindersForUser,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
