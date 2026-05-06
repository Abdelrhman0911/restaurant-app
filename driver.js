const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/driverController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/orders',               authenticate, authorize('driver'), ctrl.getDriverOrders);
router.get('/stats/me',             authenticate, authorize('driver'), ctrl.getMyStats);
router.get('/list',                 authenticate, authorize('admin'),  ctrl.getDriverList);
router.put('/orders/:id/reject',    authenticate, authorize('driver'), ctrl.rejectDelivery);
router.put('/orders/:id/pick',      authenticate, authorize('driver'), ctrl.pickOrder);
router.put('/orders/:id/delivering',authenticate, authorize('driver'), ctrl.startDelivering);
router.put('/orders/:id/delivered', authenticate, authorize('driver'), ctrl.deliverOrder);

module.exports = router;
