const mongoose = require('mongoose');

const dataSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true
  },
  age: {
    type: Number,
  },
  mobileNumber: {
    type: String,
    trim: true
  },
  emailId: {
    type: String,
    trim: true
  },
  // Encrypted when saved (see security/crypto.js)
  adharNumber: {
    type: String,
    trim: true
  },
  area: String,
  city: String,
  dateOfBirth: String,
  gender: String,
  category: String,
  state: String,
  pincode: String,
  school10: String,
  year10: Number,
  school12: String,
  year12: Number,
  jeeMainPercentile: Number,
  jeeMainRank: Number,
  otherExams: String,
  consentAt: Date,
  consentVersion: String, // the privacy notice agreed to (services/notice.js)
  state12: String,
  jeeMainCategoryRank: Number,
  jeeAdvancedRank: Number,
  jeeAdvancedCategoryRank: Number,
  address: {
    type: String,
    trim: true
  },
  fathersName: {
    type: String,
    trim: true
  },
  mothersName: {
    type: String,
    trim: true
  },
  fatherMobileNumber: {
    type: String,
    trim: true
  },
  fatherEmail: {
    type: String,
    trim: true
  },
  motherMobileNumber: {
    type: String,
    trim: true
  },
  motherEmail: {
    type: String,
    trim: true
  },
  boardOfEducation: {
    type: String,
    trim: true
  },
  seniorSecondaryPercentage: {
    type: Number,
  },
  secondaryPercentage: {
    type: Number,
  },
  subjects: {
    type: [String]
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Data', dataSchema);
