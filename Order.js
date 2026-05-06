const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name:     { type: String, required: true },
  price:    { type: Number, required: true },
  image:    { type: String },
  quantity: { type: Number, required: true, min: 1 },
});

const timelineEntrySchema = new mongoose.Schema({
  status:    { type: String, required: true },
  label:     { type: String, required: true },
  note:      { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
  actor:     { type: String, default: '' },
});

const orderSchema = new mongoose.Schema({
  orderNumber:       { type: String, unique: true },
  client:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  driver:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  // Drivers who rejected or timed-out on this order — skip them in next assignment
  skippedDrivers:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  items:             [orderItemSchema],
  subtotal:          { type: Number, required: true },
  deliveryFee:       { type: Number, default: 0 },
  totalPrice:        { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending','accepted','rejected','preparing','picked','delivering','delivered'],
    default: 'pending'
  },
  address:           { type: String, required: true },
  location:          { lat: { type: Number, required: true }, lng: { type: Number, required: true } },
  notes:             { type: String, default: '' },
  timeline:          [timelineEntrySchema],
  rejectionReason:   { type: String, default: '' },
  acceptedAt:        Date,
  pickedAt:          Date,
  deliveredAt:       Date,
  // Timer tracking
  currentDriverAssignedAt: Date,
}, { timestamps: true });

orderSchema.pre('save', async function(next) {
  if (this.isNew) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `ORD-${1001 + count}`;
    this.timeline.push({ status: 'pending', label: 'تم إرسال الطلب', timestamp: new Date() });
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
