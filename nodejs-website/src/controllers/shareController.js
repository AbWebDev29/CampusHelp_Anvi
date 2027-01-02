// A read-only page a student can show a parent. It carries no application IDs, notes, profile or documents.
const crypto = require('crypto');
const Application = require('../models/application');
const Plan = require('../models/plan');
const User = require('../models/user');
const { documentsFor } = require('../data/documents');
const { getProfile } = require('../services/profile');
const { eventsFor, when } = require('../services/calendar');
const { statusOf, rupees } = require('../services/tracker');
const { todayIn, show } = require('../services/dates');

function summary({ plan, applications, category }, today = todayIn()) {
  const done = new Set((plan && plan.done) || []);
  const documents = documentsFor({ category, gapYear: plan && plan.gapYear, hostel: plan && plan.hostel }).filter((item) => !item.optional);
  return {
    applications: applications.map((item) => ({
      college: item.collegeName, status: Application.STATUSES.find((s) => s.id === statusOf(item)).label,
      deadline: item.deadline && show(item.deadline), feePaid: item.feePaid > 0 ? rupees(item.feePaid) : '', refundBy: item.refundBy && show(item.refundBy)
    })),
    // Dates the student typed themselves stay private
    upcoming: eventsFor({ plan, applications, category })
      .filter((event) => event.end >= today && !event.id && !event.suggestion)
      .map((event) => ({ title: event.title, when: when(event), tentative: event.tentative })),
    ready: documents.filter((item) => done.has(item.id)).length, total: documents.length
  };
}

async function page(req, res, next) {
  try {
    if (!/^[a-f0-9]{48}$/.test(req.params.token)) return next();
    const plan = await Plan.findOne({ shareToken: req.params.token }).lean();
    const student = plan && await User.findById(plan.user).select('name').lean();
    if (!student) return next();
    const [applications, profile] = await Promise.all([Application.find({ user: plan.user }).lean(), getProfile(plan.user)]);
    res.set({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' })
      .render('share', { student: student.name, token: req.params.token, ...summary({ plan, applications, category: profile && profile.category }) });
  } catch (err) { next(err); }
}

// A new link switches the old one off.
async function newLink(req, res, next) {
  try {
    await Plan.updateOne({ user: req.session.user.id }, { $set: { shareToken: crypto.randomBytes(24).toString('hex') } }, { upsert: true });
    res.redirect('/deadlines#share');
  } catch (err) { next(err); }
}

async function off(req, res, next) {
  try {
    await Plan.updateOne({ user: req.session.user.id }, { $unset: { shareToken: 1 } });
    res.redirect('/deadlines#share');
  } catch (err) { next(err); }
}

module.exports = { page, newLink, off, summary };
