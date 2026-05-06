const mongoose = require('mongoose');

// سجل كل تفاعل الطيار مع الطلبات — قبول، رفض، انتهاء المدة
const driverOrderLogSchema = new mongoose.Schema({
  driver:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  action:     { type: String, enum: ['assigned', 'accepted', 'rejected', 'timeout', 'delivered'], required: true },
  note:       { type: String, default: '' },
  deliveryFee:{ type: Number, default: 0 }, // سعر التوصيل وقت الطلب
  createdAt:  { type: Date, default: Date.now },
});

driverOrderLogSchema.index({ driver: 1, createdAt: -1 });
driverOrderLogSchema.index({ order: 1 });

module.exports = mongoose.model('DriverOrderLog', driverOrderLogSchema);
