const mongoose = require('mongoose');

// What a parent or guardian agreed to, when, and to which version of the notice.
const parentConsentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  tokenHash: { type: String, required: true, index: true },
  expires: Date, // for an unanswered link only; an answered one stays open so that consent can be withdrawn
  status: { type: String, enum: ['pending', 'given', 'withdrawn'], default: 'pending' },
  parentName: { type: String, maxlength: 100 },
  relationship: { type: String, enum: ['Mother', 'Father', 'Legal guardian'] },
  noticeVersion: String,
  method: String, // how the parent was checked; only "self-declared" so far
  givenAt: Date,
  withdrawnAt: Date
}, { timestamps: true });

module.exports = mongoose.model('ParentConsent', parentConsentSchema);
