const Settings = require('../models/Settings');

const DEFAULT_SETTINGS = [
  { key: 'delivery_fee', value: 15, label: 'سعر التوصيل (ج.م)' },
  { key: 'restaurant_name', value: 'الخديوي', label: 'اسم المطعم' },
  { key: 'restaurant_phone', value: '01000000000', label: 'رقم هاتف المطعم' },
  { key: 'restaurant_address', value: 'القاهرة، مصر', label: 'عنوان المطعم' },
  { key: 'print_copies', value: 2, label: 'عدد نسخ الطباعة' },
  { key: 'auto_assign_driver', value: true, label: 'تعيين طيار تلقائياً' },
  { key: 'require_phone_google',    value: true, label: 'إلزامية رقم الهاتف عند الدخول بجوجل' },
  { key: 'delivery_timeout_minutes', value: 5,    label: 'وقت انتظار الطيار قبل التحويل (دقائق)' },
];

// GET /api/settings — public (delivery_fee needed by frontend)
exports.getPublicSettings = async (req, res) => {
  try {
    const publicKeys = ['delivery_fee', 'restaurant_name', 'restaurant_phone', 'restaurant_address'];
    const settings = await Settings.find({ key: { $in: publicKeys } });
    const result = {};
    publicKeys.forEach(k => {
      const s = settings.find(x => x.key === k);
      result[k] = s ? s.value : null;
    });
    res.json({ settings: result });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب الإعدادات' });
  }
};

// GET /api/settings/all — admin only
exports.getAllSettings = async (req, res) => {
  try {
    // Ensure defaults exist
    for (const def of DEFAULT_SETTINGS) {
      const exists = await Settings.findOne({ key: def.key });
      if (!exists) await Settings.create(def);
    }
    const settings = await Settings.find().sort({ key: 1 });
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في جلب الإعدادات' });
  }
};

// PUT /api/settings — admin updates any setting
exports.updateSetting = async (req, res) => {
  try {
    const { key, value } = req.body;
    if (!key) return res.status(400).json({ message: 'المفتاح مطلوب' });
    const setting = await Settings.findOneAndUpdate(
      { key },
      { value, updatedBy: req.user._id },
      { new: true, upsert: true }
    );
    // Broadcast to all clients
    req.io.emit('settingUpdated', { key, value });
    res.json({ message: 'تم تحديث الإعداد', setting });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في التحديث' });
  }
};

// PUT /api/settings/bulk — update multiple at once
exports.bulkUpdate = async (req, res) => {
  try {
    const { settings } = req.body; // array of {key, value}
    const updated = [];
    for (const s of settings) {
      const doc = await Settings.findOneAndUpdate(
        { key: s.key },
        { value: s.value, updatedBy: req.user._id },
        { new: true, upsert: true }
      );
      updated.push(doc);
    }
    req.io.emit('settingsUpdated', { settings: updated });
    res.json({ message: 'تم تحديث الإعدادات', settings: updated });
  } catch (error) {
    res.status(500).json({ message: 'خطأ في التحديث' });
  }
};
