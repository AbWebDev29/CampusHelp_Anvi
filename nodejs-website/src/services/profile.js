const Data = require('../models/data');
const { GROUPS, FIELDS } = require('../profile/fields');
const { NOTICE_VERSION } = require('./notice');
const { hasKey, encrypt, decrypt, maskAadhaar } = require('../security/crypto');

// Older versions saved a new entry on every edit, so the newest one is the profile.
const latest = (userId) => Data.findOne({ user: userId }).sort({ createdAt: -1 }).lean();

// The saved profile as plain strings, or null.
function toValues(entry) {
  if (!entry) return null;
  return Object.fromEntries(FIELDS.map(({ name }) => {
    let value = entry[name];
    if (name === 'adharNumber') value = decrypt(value);
    const subject = /^subject(\d)$/.exec(name);
    if (subject) value = (entry.subjects || [])[Number(subject[1]) - 1];
    return [name, value == null ? '' : String(value)];
  }));
}

const getProfile = async (userId) => toValues(await latest(userId));
const hasConsented = async (userId) => Boolean((await latest(userId) || {}).consentAt);

// The date of birth arrives as three dropdowns.
function joinDate(body, name) {
  const [y, m, d] = ['Year', 'Month', 'Day'].map((part) => Number(body[name + part]));
  if (!y || !m || !d) return '';
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date > new Date()) return 'invalid';
  return date.toISOString().slice(0, 10);
}

// Checks one section (or any list of fields). Returns { values } or { error } naming the first problem.
// keepAadhaar: a number is already saved, so an empty box keeps it.
function clean(body = {}, fields = FIELDS, { keepAadhaar = false } = {}) {
  const values = {};
  for (const field of fields) {
    let raw = typeof body[field.name] === 'string' ? body[field.name].trim().slice(0, 300) : '';
    if (field.type === 'date' && !raw) raw = joinDate(body, field.name);
    if (field.name === 'adharNumber') raw = raw.replace(/[\s-]/g, '');
    const fail = (why) => ({ error: `${field.label}: ${why}` });
    if (!raw) {
      if (!field.optional && !(field.name === 'adharNumber' && keepAadhaar)) return fail('required');
      values[field.name] = '';
      continue;
    }
    if (field.options && !field.options.includes(raw)) return fail('choose one from the list');
    if (field.type === 'number') {
      const number = Number(raw);
      if (!Number.isFinite(number) || number < (field.min ?? -Infinity) || number > (field.max ?? Infinity)) return fail('that number is out of range');
    }
    if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return fail('that date does not exist or is in the future');
    if (field.name === 'pincode' && !/^\d{6}$/.test(raw)) return fail('enter 6 digits');
    if (field.name === 'adharNumber' && !/^\d{12}$/.test(raw)) return fail('enter 12 digits');
    values[field.name] = raw;
  }
  return { values };
}

// Stores the given fields only. Without DATA_KEY a new Aadhaar number is not stored.
async function saveProfile(userId, values) {
  const current = await latest(userId);
  const set = { ...values };
  if (!current || !current.consentAt) Object.assign(set, { consentAt: new Date(), consentVersion: NOTICE_VERSION });
  if ('subject1' in values) {
    const keys = Object.keys(values).filter((name) => /^subject\d$/.test(name));
    set.subjects = keys.map((name) => values[name]).filter(Boolean);
    keys.forEach((name) => delete set[name]);
  }
  // An optional number left empty is stored as null, because Number('') is 0
  for (const name of ['year10', 'year12', 'jeeMainPercentile', 'jeeMainRank', 'jeeMainCategoryRank', 'jeeAdvancedRank', 'jeeAdvancedCategoryRank']) if (name in set) set[name] = set[name] === '' ? null : Number(set[name]);
  const skippedAadhaar = Boolean(values.adharNumber) && !hasKey();
  if (values.adharNumber && hasKey()) set.adharNumber = encrypt(values.adharNumber);
  else delete set.adharNumber;
  if (current) await Data.updateOne({ _id: current._id, user: userId }, { $set: set }, { runValidators: true });
  else await Data.create({ ...set, user: userId });
  return { skippedAadhaar };
}

// Rows for display: what is shown (Aadhaar masked) and what Copy puts on the clipboard.
function toGroups(values) {
  return GROUPS.map((group) => ({
    title: group.title,
    rows: group.fields
      .filter((field) => values[field.name])
      .map((field) => ({
        label: field.label,
        shown: field.name === 'adharNumber' ? maskAadhaar(values[field.name]) : values[field.name],
        copy: values[field.name],
        private: field.name === 'adharNumber'
      }))
  })).filter((group) => group.rows.length);
}

module.exports = { getProfile, hasConsented, saveProfile, clean, toValues, toGroups };
