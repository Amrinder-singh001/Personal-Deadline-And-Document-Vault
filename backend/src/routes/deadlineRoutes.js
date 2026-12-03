const express = require('express');
const deadlineController = require('../controllers/deadlineController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', deadlineController.index);
router.get('/:id', deadlineController.show);
router.post('/', deadlineController.store);
router.put('/:id', deadlineController.update);
router.patch('/:id/complete', deadlineController.toggleComplete);
router.get('/:id/reschedule-impact', deadlineController.rescheduleImpact);
router.patch('/:id/reschedule', deadlineController.reschedule);
router.delete('/:id', deadlineController.destroy);

module.exports = router;
