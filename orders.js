const express = require('express');
const router = express.Router();
const {
  createOrder, getMyOrders, getAllOrders, getOrder,
  acceptOrder, rejectOrder, updateStatus, getStats,
  getPrintData, getOnlineUsers
} = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/',                  authenticate, authorize('client'),          createOrder);
router.get('/my',                 authenticate, authorize('client'),          getMyOrders);
router.get('/stats',              authenticate, authorize('admin'),           getStats);
router.get('/online',             authenticate, authorize('admin'),           getOnlineUsers);
router.get('/',                   authenticate, authorize('admin'),           getAllOrders);
router.get('/print/:id',          authenticate,                               getPrintData);
router.get('/:id',                authenticate,                               getOrder);
router.put('/:id/accept',         authenticate, authorize('admin'),           acceptOrder);
router.put('/:id/reject',         authenticate, authorize('admin'),           rejectOrder);
router.put('/:id/status',         authenticate, authorize('admin', 'driver'), updateStatus);

module.exports = router;
