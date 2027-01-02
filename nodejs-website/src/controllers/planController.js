const crypto = require('crypto');
const mongoose = require('mongoose');
const Application = require('../models/application');
const Plan = require('../models/plan');
const { EXAMS, NOT_ANNOUNCED, CHECKED_ON } = require('../data/deadlines');
const { DOCUMENTS, documentsFor } = require('../data/documents');
const { getProfile } = require('../services/profile');
const { examsFor, eventsFor, toIcs, when } = require('../services/calendar');
const { cleanSubscription, vapidKeys } = require('../services/reminders');
const { todayIn, daysUntil, show, cleanDay, inWords } = require('../services/dates');

const MAX_EVENTS = 50;
const MAX_BROWSERS = 5;
const list = (value) => (Array.isArray(value) ? value : [value]).filter((item) => typeof item === 'string');
const baseUrl = (req) => process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || `${req.protocol}://${req.get('host')}`;
const change = (userId, update) => Plan.updateOne({ user: userId }, update, { upsert: true });

async function gather(userId) {
  const [plan, applications, profile] = await Promise.all([Plan.findOne({ user: userId }).lean(), Application.find({ user: userId }).lean(), getProfile(userId)]);
  return { plan, applications, category: profile && profile.category };
}

async function renderDeadlines(req, res, { status = 200, error, form } = {}) {
  const saved = await gather(req.session.user.id);
  const today = todayIn();
  const chosen = examsFor(saved.plan, saved.applications);
  const events = eventsFor(saved).map((event) => ({ ...event, when: when(event), left: inWords(daysUntil(event.day, today)), days: daysUntil(event.end, today), past: event.end < today, soon: event.deadline && daysUntil(event.day, today) >= 0 && daysUntil(event.day, today) <= 7, running: event.day < today && event.end >= today }));
  const { calendarToken, shareToken } = saved.plan || {};
  const keys = await vapidKeys();
  res.status(status).set('cache-control', 'no-store').render('deadlines', {
    user: req.session.user, error, form, upcoming: events.filter((event) => !event.past), past: events.filter((event) => event.past && event.mine),
    exams: EXAMS.map((exam) => ({ ...exam, chosen: chosen.includes(exam.id) })),
    missing: EXAMS.filter((exam) => chosen.includes(exam.id) && exam.missing),
    notAnnounced: NOT_ANNOUNCED.join(', '), checkedOn: show(CHECKED_ON),
    calendarLink: calendarToken && `${baseUrl(req)}/calendar/${calendarToken}.ics`,
    webcalLink: calendarToken && `${baseUrl(req)}/calendar/${calendarToken}.ics`.replace(/^https?:/, 'webcal:'),
    pushKey: keys.publicKey,
    shareLink: shareToken && `${baseUrl(req)}/share/${shareToken}`
  });
}

const deadlines = (req, res, next) => renderDeadlines(req, res).catch(next);

async function saveExams(req, res, next) {
  try {
    const exams = list(req.body && req.body.exams).filter((id) => EXAMS.some((exam) => exam.id === id));
    await change(req.session.user.id, { $set: { exams } });
    res.redirect('/deadlines');
  } catch (err) { next(err); }
}

async function addEvent(req, res, next) {
  try {
    const title = list(req.body && req.body.title)[0]?.trim().replace(/\s+/g, ' ').slice(0, 120);
    const day = cleanDay(req.body && req.body.day);
    const fail = (error) => renderDeadlines(req, res, { status: 400, error, form: { title, day } });
    if (!title || !day) return await fail('Enter what is due and its date.');
    const plan = await Plan.findOne({ user: req.session.user.id }).select('events').lean();
    if (plan && plan.events.length >= MAX_EVENTS) return await fail(`You can add up to ${MAX_EVENTS} dates. Remove an old one first.`);
    await change(req.session.user.id, { $push: { events: { title, day } } });
    return res.redirect('/deadlines');
  } catch (err) { return next(err); }
}

async function removeEvent(req, res, next) {
  try {
    if (mongoose.isValidObjectId(req.params.id)) await Plan.updateOne({ user: req.session.user.id }, { $pull: { events: { _id: req.params.id } } });
    res.redirect('/deadlines');
  } catch (err) { next(err); }
}

const sendIcs = (res, events) => res.type('text/calendar; charset=utf-8').set('cache-control', 'no-store').send(toIcs(events));

async function download(req, res, next) {
  try {
    res.attachment('campushelp-deadlines.ics');
    sendIcs(res, eventsFor(await gather(req.session.user.id)));
  } catch (err) { next(err); }
}

// The link a calendar app reads. A new link switches the old one off.
async function newLink(req, res, next) {
  try {
    await change(req.session.user.id, { $set: { calendarToken: crypto.randomBytes(24).toString('hex') } });
    res.redirect('/deadlines#calendar');
  } catch (err) { next(err); }
}

async function feed(req, res, next) {
  try {
    if (!/^[a-f0-9]{48}$/.test(req.params.token)) return next();
    const plan = await Plan.findOne({ calendarToken: req.params.token }).select('user').lean();
    if (!plan) return next();
    return sendIcs(res, eventsFor(await gather(plan.user)));
  } catch (err) { return next(err); }
}

async function subscribe(req, res, next) {
  try {
    const subscription = cleanSubscription(req.body);
    if (!subscription) return res.status(400).json({ error: 'This browser’s reminder address was not accepted.' });
    // One browser belongs to one student, whoever logged in to it last
    await Plan.updateMany({ 'push.endpoint': subscription.endpoint }, { $pull: { push: { endpoint: subscription.endpoint } } });
    await change(req.session.user.id, { $push: { push: { $each: [subscription], $slice: -MAX_BROWSERS } } });
    return res.json({ saved: true });
  } catch (err) { return next(err); }
}

async function unsubscribe(req, res, next) {
  try {
    const endpoint = list(req.body && req.body.endpoint)[0] || '';
    await Plan.updateOne({ user: req.session.user.id }, { $pull: { push: { endpoint } } });
    res.json({ removed: true });
  } catch (err) { next(err); }
}

async function checklist(req, res, next) {
  try {
    const { plan, category } = await gather(req.session.user.id);
    const done = new Set((plan && plan.done) || []);
    const today = todayIn();
    const items = documentsFor({ category, gapYear: plan && plan.gapYear, hostel: plan && plan.hostel })
      .map((item) => ({ ...item, done: done.has(item.id), byText: show(item.by), late: !done.has(item.id) && !item.optional && item.by < today }));
    const groups = [...new Set(items.map((item) => item.group))].map((title) => ({ title, items: items.filter((item) => item.group === title) }));
    res.set('cache-control', 'no-store').render('checklist', {
      user: req.session.user, category, groups, total: items.length, ready: items.filter((item) => item.done).length,
      gapYear: plan && plan.gapYear, hostel: plan && plan.hostel, saved: req.query.saved === '1'
    });
  } catch (err) { next(err); }
}

async function saveChecklist(req, res, next) {
  try {
    const body = req.body || {};
    const shown = new Set(list(body.shown));
    const ticked = list(body.done);
    const plan = await Plan.findOne({ user: req.session.user.id }).select('done').lean();
    // Ticks on items that were not on the page stay as they were
    const kept = ((plan && plan.done) || []).filter((id) => !shown.has(id));
    const done = [...new Set([...kept, ...ticked])].filter((id) => DOCUMENTS.some((item) => item.id === id));
    await change(req.session.user.id, { $set: { done, gapYear: body.gapYear === 'yes', hostel: body.hostel === 'yes' } });
    res.redirect('/checklist?saved=1');
  } catch (err) { next(err); }
}

module.exports = { deadlines, saveExams, addEvent, removeEvent, download, newLink, feed, subscribe, unsubscribe, checklist, saveChecklist };
