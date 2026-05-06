const Order = require('../models/Order');
const User = require('../models/User');
const DriverOrderLog = require('../models/DriverOrderLog');
const {
  driverRejectDelivery,
  driverAcceptedDelivery,
  driverDelivered,
} = require('../services/driverAssignment');

const updateDriverStatus = async (req, res, newStatus) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, driver: req.user._id })
      .populate('client', 'name phone socketId');
    if (!order) return res.status(404).json({ message: 'الطلب غير موجود أو غير مخصص لك' });

    const labels = { picked:'تم استلام الطلب من المطعم', delivering:'الطيار في الطريق للعميل', delivered:'تم التوصيل بنجاح' };
    order.status = newStatus;
    if (newStatus === 'picked')     order.pickedAt    = new Date();
    if (newStatus === 'delivered')  order.deliveredAt = new Date();

    order.timeline.push({ status: newStatus, label: labels[newStatus], timestamp: new Date(), actor: req.user.name });
    await order.save();

    // سجّل في الـ log
    if (newStatus === 'picked')    await driverAcceptedDelivery(order._id, req.user._id);
    if (newStatus === 'delivered') await driverDelivered(order._id, req.user._id);

    const orderData = order.toObject();
    req.io.emit('orderUpdated', { order: orderData });
    if (order.client?.socketId) req.io.to(order.client.socketId).emit('orderUpdated', { order: orderData });
    req.io.to('admins').emit('orderUpdated', { order: orderData });

    res.json({ message: labels[newStatus], order: orderData });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

exports.getDriverOrders = async (req, res) => {
  try {
    const orders = await Order.find({ driver: req.user._id })
      .populate('client', 'name phone avatar').sort({ createdAt: -1 });
    res.json({ orders });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.getDriverList = async (req, res) => {
  try {
    const drivers = await User.find({ role: 'driver', isActive: true })
      .select('name phone email avatar socketId lastSeen');
    res.json({ drivers });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

// الطيار يرفض التوصيلة قبل استلامها
exports.rejectDelivery = async (req, res) => {
  try {
    await driverRejectDelivery(req.io, req.params.id, req.user._id);
    res.json({ message: 'تم الرفض — جاري تعيين طيار آخر' });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

exports.pickOrder       = (req, res) => updateDriverStatus(req, res, 'picked');
exports.startDelivering = (req, res) => updateDriverStatus(req, res, 'delivering');
exports.deliverOrder    = (req, res) => updateDriverStatus(req, res, 'delivered');

// ── إحصائيات الطيار الكاملة ───────────────────────────────────────────────────
exports.getMyStats = async (req, res) => {
  try {
    const driverId = req.user._id;
    const now = new Date();
    const sDay   = new Date(now); sDay.setHours(0,0,0,0);
    const sWeek  = new Date(now); sWeek.setDate(now.getDate()-now.getDay()); sWeek.setHours(0,0,0,0);
    const sMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sYear  = new Date(now.getFullYear(), 0, 1);

    // إحصائيات من DriverOrderLog
    const logStats = async (from) => {
      const r = await DriverOrderLog.aggregate([
        { $match: { driver: driverId, action: 'delivered', createdAt: { $gte: from } } },
        { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$deliveryFee' } } }
      ]);
      return r[0] || { count: 0, revenue: 0 };
    };

    const rejectedCount = async (from) => DriverOrderLog.countDocuments({
      driver: driverId, action: 'rejected', createdAt: { $gte: from }
    });
    const timeoutCount = async (from) => DriverOrderLog.countDocuments({
      driver: driverId, action: 'timeout', createdAt: { $gte: from }
    });

    const [daily, weekly, monthly, yearly,
           todayRejects, todayTimeouts,
           recentLogs, activeOrders] = await Promise.all([
      logStats(sDay), logStats(sWeek), logStats(sMonth), logStats(sYear),
      rejectedCount(sDay), timeoutCount(sDay),
      DriverOrderLog.find({ driver: driverId })
        .populate('order', 'orderNumber totalPrice status address createdAt')
        .sort({ createdAt: -1 }).limit(30),
      Order.find({ driver: driverId, status: { $in: ['accepted','preparing','picked','delivering'] } })
        .populate('client', 'name phone').select('orderNumber status address totalPrice createdAt'),
    ]);

    res.json({
      stats: { daily, weekly, monthly, yearly, todayRejects, todayTimeouts },
      recentLogs,
      activeOrders,
    });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};
