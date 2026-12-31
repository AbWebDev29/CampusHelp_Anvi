const mongoose = require('mongoose');

// Latest fetched college data, one document per kind: "nirf" and "admissions".
const collegeDataSchema = new mongoose.Schema({
  _id: String,
  data: mongoose.Schema.Types.Mixed,
  checkedAt: Date,
  attemptedAt: Date,
  lastError: String
}, { minimize: false });

module.exports = mongoose.model('CollegeData', collegeDataSchema);
