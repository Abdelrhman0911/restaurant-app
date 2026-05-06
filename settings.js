const express = require('express');
const router = express.Router();
const { getPublicSettings, getAllSettings, updateSetting, bulkUpdate } = require('../controllers/settingsController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', getPublicSettings);
router.get('/all', authenticate, authorize('admin'), getAllSettings);
router.put('/', authenticate, authorize('admin'), updateSetting);
router.put('/bulk', authenticate, authorize('admin'), bulkUpdate);

module.exports = router;
