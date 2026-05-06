const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  label: { type: String },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

settingsSchema.statics.get = async function(key, defaultValue = null) {
  const doc = await this.findOne({ key });
  return doc ? doc.value : defaultValue;
};

settingsSchema.statics.set = async function(key, value, label, userId) {
  return this.findOneAndUpdate({ key }, { value, label, updatedBy: userId }, { upsert: true, new: true });
};

module.exports = mongoose.model('Settings', settingsSchema);
