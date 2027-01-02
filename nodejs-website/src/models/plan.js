const mongoose = require('mongoose');

// A student's own deadlines, document ticks and reminder settings. One per student.
const planSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  exams: { type: [String], default: undefined }, // ids from data/deadlines.js; unset means our suggestion
  events: [{ title: { type: String, maxlength: 120 }, day: String }],
  done: [String], // ids from data/documents.js
  gapYear: Boolean,
  hostel: Boolean,
  calendarToken: { type: String, index: { unique: true, sparse: true } }, // opens the calendar link without a login
  shareToken: { type: String, index: { unique: true, sparse: true } }, // opens the read-only page for a parent
  mentorTopic: String, // set while the student wants a senior mentor
  push: [{ _id: false, endpoint: String, keys: { p256dh: String, auth: String } }],
  sent: [String] // reminders already sent, so none repeats
}, { timestamps: true });

module.exports = mongoose.model('Plan', planSchema);
