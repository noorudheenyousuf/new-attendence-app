const mongoose = require('mongoose');

// The server's own Web Push key pair, made once on first use and kept out of backups and the code
const pushKeySchema = new mongoose.Schema({
  _id: { type: String },
  publicKey: { type: String, required: true },
  privateKey: { type: String, required: true }
});

module.exports = mongoose.model('PushKey', pushKeySchema);
