const Data = require('../models/data');
const { GROUPS, FIELDS } = require('../profile/fields');
const { hasKey, encrypt, decrypt, maskAadhaar } = require('../security/crypto');

// Older versions saved a new entry on every edit, so the newest one is the profile.
const latest = (userId) => Data.findOne({ user: userId }).sort({ createdAt: -1 }).lean();

// The saved profile as plain strings, or null.
function toValues(entry) {
  if (!entry) return null;
  return Object.fromEntries(FIELDS.map(({ name }) => {
    let value = entry[name];
    if (name === 'adharNumber') value = decrypt(value);
    if (name === 'subjects') value = (value || []).join(', ');
    return [name, value == null ? '' : String(value)];
  }));
}

const getProfile = async (userId) => toValues(await latest(userId));

// Returns { values } ready to store, or { error } naming the first problem.
function clean(body = {}) {
  const values = {};
  for (const field of FIELDS) {
    const raw = typeof body[field.name] === 'string' ? body[field.name].trim().slice(0, 300) : '';
    const fail = (why) => ({ error: `${field.label}: ${why}` });
    if (!raw) {
      if (field.required) return fail('required');
      values[field.name] = '';
      continue;
    }
    if (field.options && !field.options.includes(raw)) return fail('choose one from the list');
    if (field.type === 'number') {
      const number = Number(raw);
      if (!Number.isFinite(number) || number < (field.min ?? -Infinity) || number > (field.max ?? Infinity)) return fail('that number is out of range');
    }
    if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return fail('use a valid date');
    values[field.name] = raw;
  }
  if (values.pincode && !/^\d{6}$/.test(values.pincode)) return { error: 'PIN code: enter 6 digits' };
  values.adharNumber = values.adharNumber.replace(/[\s-]/g, '');
  if (values.adharNumber && !/^\d{12}$/.test(values.adharNumber)) return { error: 'Aadhaar number: enter 12 digits' };
  return { values };
}

// An empty Aadhaar box keeps the number already saved. Without DATA_KEY a new number is not stored.
async function saveProfile(userId, values) {
  const current = await latest(userId);
  const set = { ...values, subjects: values.subjects.split(',').map((s) => s.trim()).filter(Boolean), consentAt: new Date() };
  for (const name of ['year10', 'year12', 'jeeMainPercentile', 'jeeMainRank']) set[name] = set[name] === '' ? null : Number(set[name]);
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
      .filter((field) => values[field.name] !== '')
      .map((field) => ({
        label: field.name === 'subjects' ? 'Subjects' : field.label,
        shown: field.name === 'adharNumber' ? maskAadhaar(values[field.name]) : values[field.name],
        copy: values[field.name],
        private: field.name === 'adharNumber'
      }))
  })).filter((group) => group.rows.length);
}

module.exports = { getProfile, saveProfile, clean, toValues, toGroups };
