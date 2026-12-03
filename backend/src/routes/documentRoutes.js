const express = require('express');
const documentController = require('../controllers/documentController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', documentController.index);
router.get('/:id', documentController.show);
router.post('/', documentController.store);
router.put('/:id', documentController.update);
router.delete('/:id', documentController.destroy);

module.exports = router;
