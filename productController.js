const Product = require('../models/Product');
const Order = require('../models/Order');

exports.getProducts = async (req, res) => {
  try {
    const { category, available } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (available !== undefined) filter.available = available === 'true';
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ products });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'المنتج غير موجود' });
    res.json({ product });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.createProduct = async (req, res) => {
  try {
    const product = await Product.create(req.body);
    req.io.emit('productUpdated', { action: 'created', product });
    res.status(201).json({ message: 'تم الإضافة', product });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ message: 'المنتج غير موجود' });
    req.io.emit('productUpdated', { action: 'updated', product });
    res.json({ message: 'تم التحديث', product });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'المنتج غير موجود' });
    req.io.emit('productUpdated', { action: 'deleted', productId: req.params.id });
    res.json({ message: 'تم الحذف' });
  } catch { res.status(500).json({ message: 'خطأ' }); }
};

// GET /api/products/stats — إحصائيات المنتجات يومي/أسبوعي/شهري/سنوي
exports.getProductStats = async (req, res) => {
  try {
    const now = new Date();
    const sDay   = new Date(now); sDay.setHours(0,0,0,0);
    const sWeek  = new Date(now); sWeek.setDate(now.getDate()-now.getDay()); sWeek.setHours(0,0,0,0);
    const sMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sYear  = new Date(now.getFullYear(), 0, 1);

    const statsFor = async (from) => {
      const result = await Order.aggregate([
        { $match: { status: 'delivered', createdAt: { $gte: from } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name:     { $first: '$items.name' },
            totalQty: { $sum: '$items.quantity' },
            totalRev: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          }
        },
        { $sort: { totalQty: -1 } },
        { $limit: 20 },
      ]);
      return result;
    };

    const [daily, weekly, monthly, yearly] = await Promise.all([
      statsFor(sDay), statsFor(sWeek), statsFor(sMonth), statsFor(sYear),
    ]);

    res.json({ daily, weekly, monthly, yearly });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};
