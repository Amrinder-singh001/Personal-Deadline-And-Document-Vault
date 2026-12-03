const express = require('express');
const demoController = require('../controllers/demoController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/load', requireAuth, demoController.loadDemo);

module.exports = router;
