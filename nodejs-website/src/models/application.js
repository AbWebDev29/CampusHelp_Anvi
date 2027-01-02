const mongoose = require('mongoose');

const STATUSES = [
  { id: 'planning', label: 'Planning to apply' },
  { id: 'applied', label: 'Applied' },
  { id: 'offered', label: 'Seat offered' },
  { id: 'accepted', label: 'Seat accepted' },
  { id: 'joined', label: 'Joined' },
  { id: 'withdrawn', label: 'Withdrawn' },
  { id: 'rejected', label: 'Not selected' }
];

const applicationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // A college id from public/js/colleges.js, or "other:<name>" for a college outside that list
  collegeKey: { type: String, required: true },
  collegeName: { type: String, required: true, maxlength: 150 },
  applicationId: { type: String, default: '', maxlength: 60 }, // empty until the student has applied
  status: { type: String, enum: STATUSES.map((status) => status.id) }, // unset on older entries, which were all applied
  // Days are YYYY-MM-DD in India time
  deadline: String,
  feePaid: { type: Number, min: 0 }, // rupees
  refundBy: String,
  nextStep: { type: String, maxlength: 200 }
}, { timestamps: true });

// One application per college per student; saving again updates the ID
applicationSchema.index({ user: 1, collegeKey: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
