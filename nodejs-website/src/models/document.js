const mongoose = require('mongoose');

// One uploaded file of each kind per student; the bytes are encrypted.
const documentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, required: true },
  type: { type: String, required: true },
  size: { type: Number, required: true },
  data: { type: Buffer, required: true }
}, { timestamps: true });
documentSchema.index({ user: 1, kind: 1 }, { unique: true });

module.exports = mongoose.model('StudentDocument', documentSchema);
