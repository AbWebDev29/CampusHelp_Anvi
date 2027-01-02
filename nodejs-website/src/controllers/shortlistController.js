const Application = require('../models/application');
const Plan = require('../models/plan');
const { EXAMS } = require('../data/deadlines');
const { CHECKED_ON } = require('../data/examFees');
const { CATEGORIES } = require('../services/cutoffs');
const { getProfile } = require('../services/profile');
const { costOf, clashes, GENDERS } = require('../services/shortlist');
const { examsFor, when } = require('../services/calendar');
const { rupees } = require('../services/tracker');
const { show } = require('../services/dates');

// Open to everyone. A logged-in student starts from the exams they follow and their profile.
async function shortlist(req, res, next) {
  try {
    const asked = req.query.go === '1';
    const userId = req.session.user && req.session.user.id;
    // Nothing is filled in if the saved data cannot be read
    const [plan, applications, profile] = userId
      ? await Promise.all([Plan.findOne({ user: userId }).lean(), Application.find({ user: userId }).lean(), getProfile(userId)]).catch(() => [null, [], null])
      : [null, [], null];
    const chosen = (asked ? [].concat(req.query.exams || []) : userId ? examsFor(plan, applications) : [])
      .filter((id) => EXAMS.some((exam) => exam.id === id));
    const saved = profile || {};
    const who = {
      gender: GENDERS.includes(req.query.gender) ? req.query.gender : asked || !GENDERS.includes(saved.gender) ? 'Male' : saved.gender,
      category: CATEGORIES[req.query.category] ? req.query.category : saved.category || 'General',
      pwd: req.query.pwd === '1'
    };
    const cost = costOf(chosen, who);
    const options = (list, selected) => list.map((value) => ({ value, selected: value === selected }));
    res.render('exams', {
      user: req.session.user, checkedOn: show(CHECKED_ON), pwd: who.pwd, chosen,
      exams: EXAMS.map((exam) => ({ id: exam.id, name: exam.name, chosen: chosen.includes(exam.id) })),
      genders: options(GENDERS, who.gender), categories: options(Object.keys(CATEGORIES), who.category),
      rows: cost.rows.map((row) => ({ ...row, fee: row.amount === null ? null : rupees(row.amount), old: row.year < 2027 })),
      total: rupees(cost.total), unknown: cost.unknown.join(', '),
      clashes: clashes(chosen).map((item) => ({ ...item, firstWhen: when(item.first), secondWhen: when(item.second) }))
    });
  } catch (err) { next(err); }
}

module.exports = { shortlist };
