const deadlineModel = require('../models/deadlineModel');
const notificationModel = require('../models/notificationModel');
const { computeDeadlineStatus, computeReadiness } = require('./readinessService');
const { syncRemindersForUser } = require('./reminderService');
const { toIsoDate, todayIso, diffDays, addDays, addYears } = require('../utils/dates');
const { createHttpError } = require('../utils/validators');

const VALID_IMPORTANCE = ['High', 'Medium', 'Low'];

function formatDeadline(row, linkedDocs = [], referenceDate = todayIso()) {
  const dueDate = toIsoDate(row.due_date);
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    dueDate,
    daysRemaining: diffDays(referenceDate, dueDate),
    importance: row.importance,
    description: row.description || '',
    isRecurring: row.is_recurring,
    recurrenceInterval: row.recurrence_interval,
    isCompleted: row.is_completed,
    completedAt: row.completed_at,
    status: computeDeadlineStatus(row, referenceDate),
    readiness: computeReadiness(linkedDocs, referenceDate),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateDeadlinePayload(payload) {
  const importance = payload.importance || 'Medium';
  if (!VALID_IMPORTANCE.includes(importance)) {
    throw createHttpError(400, `Importance must be one of: ${VALID_IMPORTANCE.join(', ')}`);
  }
  const dueDate = toIsoDate(payload.dueDate);
  if (!dueDate) {
    throw createHttpError(400, 'Please provide a valid dueDate (YYYY-MM-DD)');
  }
  return {
    title: payload.title,
    category: payload.category,
    dueDate,
    importance,
    description: payload.description || '',
    isRecurring: Boolean(payload.isRecurring),
    documentIds: Array.isArray(payload.documentIds) ? payload.documentIds : [],
  };
}

async function listDeadlines(userId, filters = {}) {
  const [rows, docsMap] = await Promise.all([
    deadlineModel.findAllByUser(userId),
    deadlineModel.findDocumentsMapForUser(userId),
  ]);

  const today = todayIso();
  let items = rows.map((row) => formatDeadline(row, docsMap.get(row.id) || [], today));

  if (filters.status && filters.status !== 'All') {
    items = items.filter((d) => d.status.toLowerCase() === String(filters.status).toLowerCase());
  }
  if (filters.category && filters.category !== 'All') {
    items = items.filter((d) => d.category.toLowerCase() === String(filters.category).toLowerCase());
  }
  if (filters.importance && filters.importance !== 'All') {
    items = items.filter((d) => d.importance.toLowerCase() === String(filters.importance).toLowerCase());
  }
  if (filters.search) {
    const q = String(filters.search).toLowerCase();
    items = items.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q)
    );
  }

  return items;
}

async function getDeadlineById(id, userId) {
  const row = await deadlineModel.findById(id, userId);
  if (!row) throw createHttpError(404, 'Deadline not found');
  const docs = await deadlineModel.findDocumentsForDeadline(id, userId);
  return formatDeadline(row, docs);
}

async function createDeadline(userId, payload) {
  const clean = validateDeadlinePayload(payload);
  const created = await deadlineModel.create(userId, clean, clean.documentIds);
  await syncRemindersForUser(userId);
  const docs = await deadlineModel.findDocumentsForDeadline(created.id, userId);
  return formatDeadline(created, docs);
}

async function updateDeadline(id, userId, payload) {
  const clean = validateDeadlinePayload(payload);
  const updated = await deadlineModel.update(id, userId, clean, clean.documentIds);
  if (!updated) throw createHttpError(404, 'Deadline not found');

  await notificationModel.deleteForDeadline(id, userId);
  await syncRemindersForUser(userId);

  const docs = await deadlineModel.findDocumentsForDeadline(id, userId);
  return formatDeadline(updated, docs);
}

/**
 * Toggle completion. If completing a yearly recurring deadline,
 * automatically schedule next year's instance with the same required documents.
 */
async function toggleComplete(id, userId, isCompleted) {
  const existing = await deadlineModel.findById(id, userId);
  if (!existing) throw createHttpError(404, 'Deadline not found');

  const updated = await deadlineModel.setCompleted(id, userId, isCompleted);
  const docs = await deadlineModel.findDocumentsForDeadline(id, userId);

  let nextRecurringDeadline = null;
  if (Boolean(isCompleted) && !existing.is_completed && existing.is_recurring && existing.recurrence_interval === 'yearly') {
    const nextDueDate = addYears(toIsoDate(existing.due_date), 1);
    const docIds = docs.map((d) => d.id);
    const createdNext = await deadlineModel.create(
      userId,
      {
        title: existing.title,
        category: existing.category,
        dueDate: nextDueDate,
        importance: existing.importance,
        description: existing.description,
        isRecurring: true,
      },
      docIds
    );
    nextRecurringDeadline = formatDeadline(createdNext, docs);
  }

  await syncRemindersForUser(userId);
  return {
    deadline: formatDeadline(updated, docs),
    nextRecurringDeadline,
  };
}

/**
 * Preview what else is affected when rescheduling a deadline to newDate:
 * 1. New status (Upcoming / Due Soon / Overdue)
 * 2. Linked documents that will be missing or expired by newDate
 * 3. Other incomplete deadlines within ±3 days of newDate (schedule congestion)
 * 4. Shifted reminder dates (7d, 3d, 1d before newDate)
 */
async function previewRescheduleImpact(id, userId, newDateRaw) {
  const newDate = toIsoDate(newDateRaw);
  if (!newDate) throw createHttpError(400, 'Please provide a valid newDate (YYYY-MM-DD)');

  const target = await deadlineModel.findById(id, userId);
  if (!target) throw createHttpError(404, 'Deadline not found');

  const [linkedDocs, allDeadlines] = await Promise.all([
    deadlineModel.findDocumentsForDeadline(id, userId),
    deadlineModel.findAllByUser(userId),
  ]);

  const oldDate = toIsoDate(target.due_date);
  const today = todayIso();
  const newStatus = computeDeadlineStatus({ ...target, due_date: newDate }, today);

  const affectedDocuments = linkedDocs
    .map((doc) => {
      const expiry = toIsoDate(doc.expiry_date);
      const expiredByNewDate = doc.status !== 'Missing' && Boolean(expiry && expiry < newDate);
      const alreadyMissing = doc.status === 'Missing';
      if (!expiredByNewDate && !alreadyMissing) return null;
      return {
        id: doc.id,
        name: doc.name,
        expiryDate: expiry,
        reason: alreadyMissing
          ? 'Currently marked Missing'
          : `Expires on ${expiry} (before rescheduled date ${newDate})`,
      };
    })
    .filter(Boolean);

  const overlappingDeadlines = allDeadlines
    .filter((d) => d.id !== target.id && !d.is_completed)
    .filter((d) => Math.abs(diffDays(newDate, toIsoDate(d.due_date))) <= 3)
    .map((d) => ({
      id: d.id,
      title: d.title,
      dueDate: toIsoDate(d.due_date),
      importance: d.importance,
    }));

  return {
    deadlineId: target.id,
    title: target.title,
    oldDate,
    newDate,
    oldStatus: computeDeadlineStatus(target, today),
    newStatus,
    affectedDocuments,
    overlappingDeadlines,
    reminderSchedule: {
      sevenDay: addDays(newDate, -7),
      threeDay: addDays(newDate, -3),
      oneDay: addDays(newDate, -1),
    },
  };
}

async function rescheduleDeadline(id, userId, newDateRaw) {
  const newDate = toIsoDate(newDateRaw);
  if (!newDate) throw createHttpError(400, 'Please provide a valid newDate (YYYY-MM-DD)');

  const updated = await deadlineModel.updateDueDate(id, userId, newDate);
  if (!updated) throw createHttpError(404, 'Deadline not found');

  await notificationModel.deleteForDeadline(id, userId);
  await syncRemindersForUser(userId);

  const docs = await deadlineModel.findDocumentsForDeadline(id, userId);
  return formatDeadline(updated, docs);
}

async function deleteDeadline(id, userId) {
  const deleted = await deadlineModel.remove(id, userId);
  if (!deleted) throw createHttpError(404, 'Deadline not found');
  return { deletedId: deleted.id };
}

module.exports = {
  VALID_IMPORTANCE,
  formatDeadline,
  listDeadlines,
  getDeadlineById,
  createDeadline,
  updateDeadline,
  toggleComplete,
  previewRescheduleImpact,
  rescheduleDeadline,
  deleteDeadline,
};
