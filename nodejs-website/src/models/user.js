const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  // Raised on password reset, which signs out every older session
  sessionVersion: { type: Number, default: 0 },
  resetTokenHash: String,
  resetExpires: Date
});
const User = mongoose.model('User', userSchema);
module.exports = User;
