const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // A college id from public/js/colleges.js, or "other:<name>" for a college outside that list
  collegeKey: { type: String, required: true },
  collegeName: { type: String, required: true, maxlength: 150 },
  applicationId: { type: String, required: true, maxlength: 60 }
}, { timestamps: true });

// One application per college per student; saving again updates the ID
applicationSchema.index({ user: 1, collegeKey: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
