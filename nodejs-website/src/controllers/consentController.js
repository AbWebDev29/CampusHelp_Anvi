const User = require('../models/user');
const limiter = require('../security/limiter');
const consent = require('../services/consent');
const { show, todayIn } = require('../services/dates');

const answers = limiter(20, 60 * 60 * 1000);
const dayOf = (date) => date && show(todayIn(new Date(date)));
const baseUrl = (req) => process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || `${req.protocol}://${req.get('host')}`;

// link: a parent link just made. It is shown once, because only its hash is stored.
async function renderAccount(req, res, { status = 200, message, link, birthMessage } = {}) {
  const userId = req.session.user.id;
  const [state, user] = await Promise.all([consent.consentState(userId), User.findById(userId).select('dateOfBirth').lean()]);
  const record = state.consent;
  res.status(status).set('cache-control', 'no-store').render('account', {
    user: req.session.user, message, birthMessage, link, linkDays: consent.LINK_DAYS,
    birth: user && user.dateOfBirth && show(user.dateOfBirth),
    unknownAge: state.minor === null,
    minor: state.minor, given: state.given, withdrawn: state.status === 'withdrawn', waiting: state.status === 'pending',
    parentName: record && record.parentName, relationship: record && record.relationship, givenOn: record && dayOf(record.givenAt),
    startsOn: show(consent.startsOn()), inForce: state.inForce
  });
}

// Set once. Changing it later would let a minor step around the parent's consent.
async function saveBirth(req, res, next) {
  try {
    const dateOfBirth = consent.cleanBirth(req.body && req.body.dateOfBirth);
    if (!dateOfBirth) return await renderAccount(req, res, { status: 400, birthMessage: 'Enter your real date of birth.' });
    await User.updateOne({ _id: req.session.user.id, dateOfBirth: null }, { $set: { dateOfBirth } });
    return res.redirect('/account#parent');
  } catch (err) { return next(err); }
}

async function newLink(req, res, next) {
  try {
    const state = await consent.consentState(req.session.user.id);
    if (!state.minor || state.given) return res.redirect('/account#parent');
    const token = await consent.createLink(req.session.user.id);
    return await renderAccount(req, res, { link: `${baseUrl(req)}/parent/${token}` });
  } catch (err) { return next(err); }
}

async function parentView(req, res, { status = 200, error } = {}) {
  const record = await consent.findByToken(req.params.token);
  const student = record && await User.findById(record.user).select('name').lean();
  res.status(student ? status : 404).set({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' }).render('parent', {
    valid: Boolean(student), student: student && student.name, error, token: req.params.token,
    own: Boolean(student && req.session.user && req.session.user.id === String(record.user)),
    pending: record && record.status === 'pending', given: record && record.status === 'given', withdrawn: record && record.status === 'withdrawn',
    parentName: record && record.parentName, givenOn: record && dayOf(record.givenAt), relationships: consent.RELATIONSHIPS
  });
}

const parentPage = (req, res, next) => parentView(req, res).catch(next);

async function parentAnswer(req, res, next) {
  try {
    if (answers.blocked(req.ip)) return res.status(429).send('Too many tries. Wait an hour and open the link again.');
    answers.hit(req.ip);
    const record = await consent.findByToken(req.params.token);
    if (!record) return await parentView(req, res);
    if (req.session.user && req.session.user.id === String(record.user)) return await parentView(req, res, { status: 403 });
    if (req.body.action === 'withdraw') {
      await consent.withdraw(record);
    } else if (record.status === 'pending') {
      const { values, error } = consent.cleanAnswer(req.body);
      if (error) return await parentView(req, res, { status: 400, error });
      await consent.give(record, values);
    }
    return res.redirect(`/parent/${req.params.token}`);
  } catch (err) { return next(err); }
}

// Stops saving for a minor without a parent's consent. Removing things stays possible.
async function requireConsent(req, res, next) {
  try {
    const { blocked } = await consent.consentState(req.session.user.id);
    if (!blocked) return next();
    return req.is('json') ? res.status(403).json({ error: blocked }) : res.redirect('/account#parent');
  } catch (err) { return next(err); }
}

module.exports = { requireConsent, renderAccount, saveBirth, newLink, parentPage, parentAnswer };
