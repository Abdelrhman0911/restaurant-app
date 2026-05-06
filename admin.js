const express = require('express');
const router = express.Router();
const { getUsers, getStats, createDriver, toggleUserStatus } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.get('/stats', protect, authorize('admin'), getStats);
router.get('/users', protect, authorize('admin'), getUsers);
router.post('/drivers', protect, authorize('admin'), createDriver);
router.put('/users/:id/toggle', protect, authorize('admin'), toggleUserStatus);

module.exports = router;
