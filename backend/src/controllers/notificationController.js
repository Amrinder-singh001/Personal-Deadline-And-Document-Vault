const reminderService = require('../services/reminderService');

async function index(req, res, next) {
  try {
    const result = await reminderService.listNotifications(req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const notification = await reminderService.markNotificationRead(Number(req.params.id), req.user.id);
    res.json({ notification });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    const result = await reminderService.markAllNotificationsRead(req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  index,
  markRead,
  markAllRead,
};
