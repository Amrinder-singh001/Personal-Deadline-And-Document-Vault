const demoService = require('../services/demoService');

async function loadDemo(req, res, next) {
  try {
    const result = await demoService.loadBusyMonthDemo(req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { loadDemo };
