const Application = require('../models/application');
const Data = require('../models/data');
const Document = require('../models/document');
const ParentConsent = require('../models/parentConsent');
const Plan = require('../models/plan');
const User = require('../models/user');

// Removes everything held about one student. The account goes last, so a failure part-way can be retried.
async function deleteStudent(userId) {
  await Promise.all([Data, Application, Document, Plan, ParentConsent].map((model) => model.deleteMany({ user: userId })));
  await User.deleteOne({ _id: userId });
}

// Accounts with no login for the given number of months.
function inactiveSince(months, now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - months);
  return User.find({ $or: [{ lastLoginAt: { $lt: cutoff } }, { lastLoginAt: null, createdAt: { $lt: cutoff } }] }).select('_id lastLoginAt createdAt').lean();
}

module.exports = { deleteStudent, inactiveSince };
