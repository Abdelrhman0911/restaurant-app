const User = require('../models/User');
const Order = require('../models/Order');
const DriverOrderLog = require('../models/DriverOrderLog');

exports.getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'البريد مسجل بالفعل' });
    const user = await User.create({ name, email, password, role, phone });
    res.status(201).json({ message: 'تم إنشاء الحساب', user: user.toJSON() });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, phone, isActive, role } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { name, phone, isActive, role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });
    if (isActive === false) req.io.emit('forceLogout', { userId: req.params.id });
    res.json({ message: 'تم التحديث', user });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'غير موجود' });
    if (user.role === 'admin') return res.status(403).json({ message: 'لا يمكن حذف مدير' });
    await User.findByIdAndDelete(req.params.id);
    req.io.emit('forceLogout', { userId: req.params.id });
    res.json({ message: 'تم الحذف' });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

// ── إحصائيات شاملة ────────────────────────────────────────────────────────────
exports.getUserStats = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    if (!user) return res.status(404).json({ message: 'غير موجود' });

    const now = new Date();
    const sDay   = new Date(now); sDay.setHours(0,0,0,0);
    const sWeek  = new Date(now); sWeek.setDate(now.getDate()-now.getDay()); sWeek.setHours(0,0,0,0);
    const sMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sYear  = new Date(now.getFullYear(), 0, 1);

    let stats = {};

    if (user.role === 'driver') {
      // إحصائيات الطيار من DriverOrderLog (إيراد التوصيل فقط)
      const logStats = async (from) => {
        const r = await DriverOrderLog.aggregate([
          { $match: { driver: user._id, action: 'delivered', createdAt: { $gte: from } } },
          { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$deliveryFee' } } }
        ]);
        return r[0] || { count: 0, revenue: 0 };
      };
      const [daily, weekly, monthly, yearly,
             todayRejects, todayTimeouts,
             recentLogs, activeOrders] = await Promise.all([
        logStats(sDay), logStats(sWeek), logStats(sMonth), logStats(sYear),
        DriverOrderLog.countDocuments({ driver: user._id, action: 'rejected', createdAt: { $gte: sDay } }),
        DriverOrderLog.countDocuments({ driver: user._id, action: 'timeout', createdAt: { $gte: sDay } }),
        DriverOrderLog.find({ driver: user._id })
          .populate('order', 'orderNumber totalPrice status address createdAt')
          .sort({ createdAt: -1 }).limit(30),
        Order.find({ driver: user._id, status: { $in: ['accepted','preparing','picked','delivering'] } })
          .populate('client', 'name phone').select('orderNumber status address totalPrice createdAt'),
      ]);
      stats = { daily, weekly, monthly, yearly, todayRejects, todayTimeouts, recentLogs, activeOrders };
    } else {
      // إحصائيات العميل من Orders
      const orderStats = async (from) => {
        const r = await Order.aggregate([
          { $match: { client: user._id, status: 'delivered', createdAt: { $gte: from } } },
          { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } }
        ]);
        return r[0] || { count: 0, revenue: 0 };
      };
      const [daily, weekly, monthly, yearly, recentOrders] = await Promise.all([
        orderStats(sDay), orderStats(sWeek), orderStats(sMonth), orderStats(sYear),
        Order.find({ client: user._id })
          .populate('driver', 'name phone')
          .sort({ createdAt: -1 }).limit(30),
      ]);
      stats = { daily, weekly, monthly, yearly, todayRejects: 0, todayTimeouts: 0, recentOrders };
    }

    res.json({ user, stats });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

exports.updatePhone = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone || phone.length < 7) return res.status(400).json({ message: 'رقم الهاتف غير صالح' });
    const user = await User.findByIdAndUpdate(req.user._id, { phone }, { new: true }).select('-password');
    res.json({ message: 'تم التحديث', user });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};
