const deadlineService = require('../services/deadlineService');
const { requireFields } = require('../utils/validators');

async function index(req, res, next) {
  try {
    const deadlines = await deadlineService.listDeadlines(req.user.id, req.query);
    res.json({ deadlines });
  } catch (err) {
    next(err);
  }
}

async function show(req, res, next) {
  try {
    const deadline = await deadlineService.getDeadlineById(Number(req.params.id), req.user.id);
    res.json({ deadline });
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    requireFields(req.body, ['title', 'category', 'dueDate']);
    const deadline = await deadlineService.createDeadline(req.user.id, req.body);
    res.status(201).json({ deadline });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    requireFields(req.body, ['title', 'category', 'dueDate']);
    const deadline = await deadlineService.updateDeadline(Number(req.params.id), req.user.id, req.body);
    res.json({ deadline });
  } catch (err) {
    next(err);
  }
}

async function toggleComplete(req, res, next) {
  try {
    const isCompleted = req.body?.isCompleted !== undefined ? Boolean(req.body.isCompleted) : true;
    const result = await deadlineService.toggleComplete(Number(req.params.id), req.user.id, isCompleted);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function rescheduleImpact(req, res, next) {
  try {
    const impact = await deadlineService.previewRescheduleImpact(
      Number(req.params.id),
      req.user.id,
      req.query.newDate
    );
    res.json({ impact });
  } catch (err) {
    next(err);
  }
}

async function reschedule(req, res, next) {
  try {
    requireFields(req.body, ['newDate']);
    const deadline = await deadlineService.rescheduleDeadline(
      Number(req.params.id),
      req.user.id,
      req.body.newDate
    );
    res.json({ deadline });
  } catch (err) {
    next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const result = await deadlineService.deleteDeadline(Number(req.params.id), req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  index,
  show,
  store,
  update,
  toggleComplete,
  rescheduleImpact,
  reschedule,
  destroy,
};
