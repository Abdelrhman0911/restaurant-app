const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String },  // nullable for Google OAuth users
  role: { type: String, enum: ['admin', 'client', 'driver'], default: 'client' },
  phone: { type: String, default: '' },
  avatar: { type: String, default: '' },
  googleId: { type: String, default: null },  // for Google OAuth
  isActive: { type: Boolean, default: true },
  lastSeen: { type: Date, default: Date.now },
  // Driver-specific: socket ID for real-time notifications
  socketId: { type: String, default: null },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON output
userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
