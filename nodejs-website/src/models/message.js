const mongoose = require('mongoose');

// Messages from the welcome page's contact form; read them in Atlas, collection "messages".
const messageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  message: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
