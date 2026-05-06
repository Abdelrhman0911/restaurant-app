const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Settings = require('../models/Settings');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'البريد الإلكتروني مسجل بالفعل' });
    const user = await User.create({ name, email, password, phone: phone || '', role: 'client' });
    const token = generateToken(user._id);
    res.status(201).json({ message: 'تم التسجيل', token, user: user.toJSON() });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

// POST /api/auth/login — NO lockout, just check password normally
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // Always return same message to avoid user enumeration
    if (!user) return res.status(401).json({ message: 'البريد أو كلمة المرور غير صحيحة' });

    // Check if account is disabled
    if (!user.isActive) {
      return res.status(403).json({ message: 'تم تعطيل حسابك. تواصل مع الإدارة.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'البريد أو كلمة المرور غير صحيحة' });

    user.lastSeen = new Date();
    await user.save();
    const token = generateToken(user._id);
    res.json({ message: 'مرحباً', token, user: user.toJSON() });
  } catch (err) { res.status(500).json({ message: 'خطأ' }); }
};

// POST /api/auth/google
exports.googleAuth = async (req, res) => {
  try {
    const { googleId, email, name, avatar } = req.body;
    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      user = await User.create({ name, email, googleId, avatar: avatar || '', role: 'client', phone: '' });
    } else {
      if (!user.isActive) return res.status(403).json({ message: 'تم تعطيل حسابك. تواصل مع الإدارة.' });
      if (!user.googleId) { user.googleId = googleId; if (avatar) user.avatar = avatar; }
    }

    user.lastSeen = new Date();
    await user.save();
    const token = generateToken(user._id);
    const requirePhone = await Settings.get('require_phone_google', true);
    const needsPhone = requirePhone && !user.phone;

    res.json({ message: 'تم الدخول', token, user: user.toJSON(), needsPhone });
  } catch (err) { res.status(500).json({ message: 'خطأ', error: err.message }); }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ user: req.user.toJSON() });
};
