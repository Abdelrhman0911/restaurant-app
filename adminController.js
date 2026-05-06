const User = require('../models/User');
const Order = require('../models/Order');

// ─── Get All Users ─────────────────────────────────────────────────────────────
const getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = {};
    if (role) filter.role = role;

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب المستخدمين', error: error.message });
  }
};

// ─── Get Dashboard Stats ───────────────────────────────────────────────────────
const getStats = async (req, res) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      acceptedOrders,
      deliveredOrders,
      rejectedOrders,
      totalRevenue,
      totalClients,
      totalDrivers,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: { $in: ['accepted', 'preparing', 'delivering'] } }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({ status: 'rejected' }),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } },
      ]),
      User.countDocuments({ role: 'client' }),
      User.countDocuments({ role: 'driver' }),
    ]);

    res.json({
      totalOrders,
      pendingOrders,
      acceptedOrders,
      deliveredOrders,
      rejectedOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalClients,
      totalDrivers,
    });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب الإحصائيات', error: error.message });
  }
};

// ─── Create Driver Account (Admin only) ───────────────────────────────────────
const createDriver = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'البريد الإلكتروني مستخدم بالفعل' });
    }

    const driver = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone,
      role: 'driver',
    });

    res.status(201).json(driver);
  } catch (error) {
    res.status(500).json({ message: 'خطأ في إنشاء حساب الطيار', error: error.message });
  }
};

// ─── Toggle User Active Status ─────────────────────────────────────────────────
const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });
    if (user.role === 'admin') return res.status(403).json({ message: 'لا يمكن تعطيل حساب أدمن' });

    user.isActive = !user.isActive;
    await user.save();
    res.json({ message: `تم ${user.isActive ? 'تفعيل' : 'تعطيل'} الحساب`, user });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في تحديث الحساب', error: error.message });
  }
};

module.exports = { getUsers, getStats, createDriver, toggleUserStatus };
