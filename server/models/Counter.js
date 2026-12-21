const mongoose = require('mongoose');

// Highest number ever handed out per sequence, so deleted numbers are never reused
const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 }
});

module.exports = mongoose.model('Counter', counterSchema);
