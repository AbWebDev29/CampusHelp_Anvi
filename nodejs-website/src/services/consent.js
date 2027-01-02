// Age check and parental consent. Under India's data protection law a child is anyone under 18, and the main duties
// start on 13 May 2027. Until then students are asked; from that day nothing new is stored for a minor without it.
// The parent is not identity-checked, so this is a record of consent and may not count as "verifiable" consent.
const crypto = require('crypto');
const User = require('../models/user');
const ParentConsent = require('../models/parentConsent');
const { getProfile } = require('./profile');
const { NOTICE_VERSION } = require('./notice');
const { todayIn, cleanDay } = require('./dates');

const DEFAULT_START = '2027-05-13';
const startsOn = () => cleanDay(process.env.PARENT_CONSENT_FROM) || DEFAULT_START;
const LINK_DAYS = 7;
const RELATIONSHIPS = ['Mother', 'Father', 'Legal guardian'];
const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

function ageOn(birth, today = todayIn()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth || '')) return null;
  const years = Number(today.slice(0, 4)) - Number(birth.slice(0, 4));
  return today.slice(5) >= birth.slice(5) ? years : years - 1;
}

// A sign-up date of birth: a real day giving an age from 10 to 100.
function cleanBirth(value, today = todayIn()) {
  const text = typeof value === 'string' ? value.trim() : '';
  const date = new Date(`${text}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) return '';
  const age = ageOn(text, today);
  return age >= 10 && age <= 100 ? text : '';
}

// What is allowed now. minor is null when no date of birth is known. If two dates disagree, the younger one counts.
function decide({ births, status, today = todayIn() }) {
  const ages = births.map((birth) => ageOn(birth, today)).filter((age) => age !== null);
  const minor = ages.length ? Math.min(...ages) < 18 : null;
  const inForce = today >= startsOn();
  let blocked = null;
  if (minor && status === 'withdrawn') blocked = 'Your parent or guardian withdrew consent, so nothing new can be saved. See your Account page.';
  else if (minor && inForce && status !== 'given') blocked = 'You are under 18, so a parent or guardian has to agree first. Get their link from your Account page.';
  else if (minor === null && inForce) blocked = 'Add your date of birth on the Account page first.';
  return { minor, given: status === 'given', status: status || 'none', inForce, blocked };
}

async function consentState(userId, extraBirth) {
  const [user, profile, consent] = await Promise.all([
    User.findById(userId).select('dateOfBirth').lean(), getProfile(userId), ParentConsent.findOne({ user: userId }).lean()
  ]);
  const state = decide({ births: [user && user.dateOfBirth, profile && profile.dateOfBirth, extraBirth], status: consent && (consent.withdrawnAt ? 'withdrawn' : consent.status) });
  return { ...state, consent };
}

// A new link replaces the old one and starts over, so it is refused once consent is given.
// After a withdrawal, withdrawnAt stays until the parent agrees again, so a new link alone does not unblock saving
async function createLink(userId, now = new Date()) {
  const token = crypto.randomBytes(32).toString('hex');
  await ParentConsent.findOneAndUpdate({ user: userId },
    { $set: { tokenHash: hash(token), expires: new Date(now.getTime() + LINK_DAYS * 86400000), status: 'pending' }, $unset: { parentName: 1, relationship: 1, method: 1, givenAt: 1, noticeVersion: 1 } },
    { upsert: true });
  return token;
}

async function findByToken(token, now = new Date()) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const consent = await ParentConsent.findOne({ tokenHash: hash(token) }).lean();
  return !consent || (consent.status === 'pending' && consent.expires < now) ? null : consent;
}

function cleanAnswer(body = {}) {
  const parentName = typeof body.parentName === 'string' ? body.parentName.trim().slice(0, 100) : '';
  if (!parentName) return { error: 'Enter your full name.' };
  if (!RELATIONSHIPS.includes(body.relationship)) return { error: 'Choose how you are related to the student.' };
  if (body.adult !== 'yes' || body.agree !== 'yes') return { error: 'Tick both boxes to give consent.' };
  return { values: { parentName, relationship: body.relationship } };
}

const give = (consent, values) => ParentConsent.updateOne({ _id: consent._id, status: 'pending' },
  { $set: { ...values, status: 'given', method: 'self-declared', noticeVersion: NOTICE_VERSION, givenAt: new Date() }, $unset: { expires: 1, withdrawnAt: 1 } });
const withdraw = (consent) => ParentConsent.updateOne({ _id: consent._id }, { $set: { status: 'withdrawn', withdrawnAt: new Date() }, $unset: { expires: 1 } });

module.exports = { ageOn, cleanBirth, decide, consentState, createLink, findByToken, cleanAnswer, give, withdraw, startsOn, LINK_DAYS, RELATIONSHIPS };
