const Order = require('../models/Order');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const {
  assignDriverWithTimer,
  getLeastLoadedDriver,
} = require('../services/driverAssignment');

const STATUS_LABELS = {
  pending:    'في انتظار الموافقة',
  accepted:   'تم قبول الطلب',
  rejected:   'تم رفض الطلب',
  preparing:  'جاري التحضير',
  picked:     'تم استلام الطلب من المطعم',
  delivering: 'الطيار في الطريق إليك',
  delivered:  'تم التوصيل بنجاح',
};

const broadcastOrder = (io, order) => {
  const data = typeof order.toObject === 'function' ? order.toObject() : order;
  io.emit('orderUpdated', { order: data });
};

// POST /api/orders
exports.createOrder = async (req, res) => {
  try {
    const { items, address, location, notes } = req.body;
    const deliveryFee = await Settings.get('delivery_fee', 15);
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) return res.status(404).json({ message: 'منتج غير موجود' });
      if (!product.available) return res.status(400).json({ message: `${product.name} غير متاح` });
      subtotal += product.price * item.quantity;
      orderItems.push({ product: product._id, name: product.name, price: product.price, image: product.image, quantity: item.quantity });
    }

    const order = await Order.create({
      client: req.user._id, items: orderItems,
      subtotal, deliveryFee, totalPrice: subtotal + deliveryFee,
      address, location, notes: notes || '',
    });
    await order.populate('client', 'name email phone avatar');

    req.io.emit('newOrder', { order: order.toObject() });
    req.io.to('admins').emit('newOrder', { order: order.toObject() });
    res.status(201).json({ message: 'تم إرسال الطلب', order });
  } catch (err) {
    res.status(500).json({ message: 'خطأ', error: err.message });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ client: req.user._id })
      .populate('driver', 'name phone avatar').sort({ createdAt: -1 });
    res.json({ orders });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.getAllOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 50, driverId, from, to } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (driverId) filter.driver = driverId;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(to);
    }
    const orders = await Order.find(filter)
      .populate('client', 'name email phone avatar')
      .populate('driver', 'name phone avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1).skip((page - 1) * limit);
    const total = await Order.countDocuments(filter);
    res.json({ orders, total, pages: Math.ceil(total / limit) });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('client', 'name email phone avatar')
      .populate('driver', 'name phone avatar');
    if (!order) return res.status(404).json({ message: 'الطلب غير موجود' });
    res.json({ order });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

// PUT /api/orders/:id/accept
exports.acceptOrder = async (req, res) => {
  try {
    const { driverId } = req.body;
    const order = await Order.findById(req.params.id).populate('client', 'name socketId');
    if (!order) return res.status(404).json({ message: 'الطلب غير موجود' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'الطلب ليس في الانتظار' });

    order.status = 'accepted';
    order.acceptedAt = new Date();
    order.skippedDrivers = [];
    order.timeline.push({ status: 'accepted', label: STATUS_LABELS.accepted, timestamp: new Date(), actor: req.user.name });
    await order.save();

    broadcastOrder(req.io, order);

    // تعيين الطيار: يدوي أو تلقائي مع تايمر
    if (driverId) {
      order.driver = driverId;
      order.currentDriverAssignedAt = new Date();
      await order.save();
      const driver = await require('../models/User').findById(driverId).select('name phone socketId');
      if (driver?.socketId) req.io.to(driver.socketId).emit('newDelivery', { order: order.toObject() });
      req.io.to('drivers').emit('newDelivery', { order: order.toObject() });
      broadcastOrder(req.io, order);
      res.json({ message: 'تم القبول', order: order.toObject(), assignedDriver: driver });
    } else {
      // تلقائي مع تايمر — يعمل في الخلفية
      assignDriverWithTimer(req.io, order._id, []).catch(console.error);
      res.json({ message: 'تم القبول — جاري تعيين طيار', order: order.toObject() });
    }
  } catch (err) {
    res.status(500).json({ message: 'خطأ', error: err.message });
  }
};

exports.rejectOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id).populate('client', 'name socketId');
    if (!order) return res.status(404).json({ message: 'الطلب غير موجود' });
    if (order.status !== 'pending') return res.status(400).json({ message: 'لا يمكن الرفض' });

    order.status = 'rejected';
    order.rejectionReason = reason || 'تم الرفض من قِبل الإدارة';
    order.timeline.push({ status: 'rejected', label: STATUS_LABELS.rejected, note: order.rejectionReason, timestamp: new Date(), actor: req.user.name });
    await order.save();
    broadcastOrder(req.io, order);
    res.json({ message: 'تم الرفض', order: order.toObject() });
  } catch (err) { res.status(500).json({ message: 'خطأ' }); }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id)
      .populate('client', 'name socketId phone')
      .populate('driver', 'name phone');
    if (!order) return res.status(404).json({ message: 'الطلب غير موجود' });
    if (req.user.role === 'driver' && String(order.driver?._id) !== String(req.user._id))
      return res.status(403).json({ message: 'ليس لديك صلاحية' });

    order.status = status;
    if (status === 'picked') order.pickedAt = new Date();
    if (status === 'delivered') order.deliveredAt = new Date();
    order.timeline.push({ status, label: STATUS_LABELS[status], timestamp: new Date(), actor: req.user.name });
    await order.save();
    broadcastOrder(req.io, order);
    res.json({ message: STATUS_LABELS[status], order: order.toObject() });
  } catch (err) { res.status(500).json({ message: 'خطأ' }); }
};

exports.getStats = async (req, res) => {
  try {
    const now = new Date();
    const sDay   = new Date(now); sDay.setHours(0,0,0,0);
    const sWeek  = new Date(now); sWeek.setDate(now.getDate()-now.getDay()); sWeek.setHours(0,0,0,0);
    const sMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sYear  = new Date(now.getFullYear(), 0, 1);

    const rev = async (from) => {
      const r = await Order.aggregate([
        { $match: { status: 'delivered', createdAt: { $gte: from } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' }, count: { $sum: 1 } } }
      ]);
      return r[0] || { total: 0, count: 0 };
    };

    const [d,w,m,y,pending,total] = await Promise.all([
      rev(sDay), rev(sWeek), rev(sMonth), rev(sYear),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments(),
    ]);

    res.json({
      totalOrders: total, pendingOrders: pending,
      revenue: {
        daily: d.total, dailyCount: d.count,
        weekly: w.total, weeklyCount: w.count,
        monthly: m.total, monthlyCount: m.count,
        yearly: y.total, yearlyCount: y.count,
      }
    });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.getPrintData = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('client', 'name phone').populate('driver', 'name phone');
    if (!order) return res.status(404).json({ message: 'الطلب غير موجود' });
    const [copies, restaurantName, restaurantPhone] = await Promise.all([
      Settings.get('print_copies', 2),
      Settings.get('restaurant_name', 'المطعم'),
      Settings.get('restaurant_phone', ''),
    ]);
    res.json({ order, copies, restaurantName, restaurantPhone });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.getOnlineUsers = async (req, res) => {
  try {
    const { onlineUsers } = require('../sockets/socketManager');
    const list = [];
    onlineUsers.forEach((info, userId) => list.push({ userId, ...info }));
    res.json({ onlineUsers: list, total: list.length });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};
