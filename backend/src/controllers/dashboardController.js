const deadlineService = require('../services/deadlineService');
const documentService = require('../services/documentService');
const reminderService = require('../services/reminderService');
const notificationModel = require('../models/notificationModel');

const IMPORTANCE_RANK = { High: 1, Medium: 2, Low: 3 };
const STATUS_RANK = { Overdue: 1, 'Due Soon': 2, Upcoming: 3, Completed: 4 };

/**
 * GET /api/dashboard
 * Returns KPI summary, prioritized timeline, and deadlines with missing/expired document warnings.
 */
async function show(req, res, next) {
  try {
    const userId = req.user.id;
    await reminderService.syncRemindersForUser(userId);

    const [deadlines, documents, unreadNotifications] = await Promise.all([
      deadlineService.listDeadlines(userId),
      documentService.listDocuments(userId),
      notificationModel.countUnread(userId),
    ]);

    const summary = {
      totalDeadlines: deadlines.length,
      upcomingDeadlines: deadlines.filter((d) => d.status === 'Upcoming').length,
      dueSoonDeadlines: deadlines.filter((d) => d.status === 'Due Soon').length,
      overdueDeadlines: deadlines.filter((d) => d.status === 'Overdue').length,
      completedDeadlines: deadlines.filter((d) => d.status === 'Completed').length,
      totalDocuments: documents.length,
      readyDocuments: documents.filter((d) => d.status === 'Ready').length,
      missingDocuments: documents.filter((d) => d.status === 'Missing').length,
      expiredDocuments: documents.filter((d) => d.status === 'Expired').length,
      unreadNotifications,
    };

    // Prioritized timeline: active tasks sorted by urgency -> dueDate -> importance
    const prioritizedTimeline = deadlines
      .filter((d) => !d.isCompleted)
      .sort((a, b) => {
        const statusDiff = (STATUS_RANK[a.status] || 9) - (STATUS_RANK[b.status] || 9);
        if (statusDiff !== 0) return statusDiff;
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return (IMPORTANCE_RANK[a.importance] || 9) - (IMPORTANCE_RANK[b.importance] || 9);
      });

    const documentWarnings = prioritizedTimeline.filter((d) => d.readiness.hasWarning);

    res.json({
      summary,
      prioritizedTimeline,
      documentWarnings,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { show };
