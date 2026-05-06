const express = require('express');
const router = express.Router();
const { getAllUsers, createUser, updateUser, deleteUser, getUserStats, updatePhone } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('admin'), getAllUsers);
router.post('/', authenticate, authorize('admin'), createUser);
router.put('/me/phone', authenticate, updatePhone);
router.get('/:id/stats', authenticate, authorize('admin'), getUserStats);
router.put('/:id', authenticate, authorize('admin'), updateUser);
router.delete('/:id', authenticate, authorize('admin'), deleteUser);

module.exports = router;
