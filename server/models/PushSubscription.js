const mongoose = require('mongoose');

// One phone or browser that asked for its teacher's class reminders
const pushSubscriptionSchema = new mongoose.Schema({
  endpoint: { type: String, required: true, unique: true },
  keys: { p256dh: { type: String, required: true }, auth: { type: String, required: true } },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  morning: { type: Boolean, default: true },
  preclass: { type: Boolean, default: true },
  // What has already been sent on `date`
  date: { type: String, default: '' },
  summarySent: { type: Boolean, default: false },
  shown: { type: String, default: '' },        // the state the day's card was last drawn for
  dismissed: { type: Boolean, default: false },
  reminded: { type: [String], default: [] },
  snooze: { at: { type: Date }, slot: { type: Number } }
}, { timestamps: true });

module.exports = mongoose.model('PushSubscription', pushSubscriptionSchema);
