// The senior-mentor pilot, sign-up only: it records who is interested. People do the matching, outside the site.
const Plan = require('../models/plan');

const TOPICS = ['Choosing a college or branch', 'Counselling rounds', 'Money: fees, loans, scholarships', 'Settling in on campus'];

async function page(req, res, next) {
  try {
    const plan = await Plan.findOne({ user: req.session.user.id }).select('mentorTopic').lean();
    const topic = plan && plan.mentorTopic;
    res.set('cache-control', 'no-store').render('mentor', { user: req.session.user, topic, topics: TOPICS.map((value) => ({ value, selected: value === topic })) });
  } catch (err) { next(err); }
}

async function save(req, res, next) {
  try {
    const topic = req.body && req.body.topic;
    if (!TOPICS.includes(topic)) return res.redirect('/mentor');
    await Plan.updateOne({ user: req.session.user.id }, { $set: { mentorTopic: topic } }, { upsert: true });
    return res.redirect('/mentor');
  } catch (err) { return next(err); }
}

async function remove(req, res, next) {
  try {
    await Plan.updateOne({ user: req.session.user.id }, { $unset: { mentorTopic: 1 } });
    res.redirect('/mentor');
  } catch (err) { next(err); }
}

module.exports = { page, save, remove, TOPICS };
