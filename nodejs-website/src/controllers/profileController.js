const bcrypt = require('bcrypt');
const Application = require('../models/application');
const Document = require('../models/document');
const User = require('../models/user');
const { GROUPS, DOCUMENTS } = require('../profile/fields');
const { getProfile, hasConsented, saveProfile, clean, toGroups } = require('../services/profile');
const { getColleges, getAdmissions } = require('../services/collegeStore');
const { consentState } = require('../services/consent');
const { deleteStudent } = require('../services/account');
const { hasApplied } = require('../services/tracker');
const { renderAccount } = require('./consentController');
const { currentUser } = require('../security/session');
const { hasKey, encryptBuffer, decryptBuffer, maskAadhaar } = require('../security/crypto');

const dateIn = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

async function documentList(userId) {
  const saved = await Document.find({ user: userId }).select('kind size').lean();
  return DOCUMENTS.map((doc) => ({ ...doc, saved: saved.some((item) => item.kind === doc.kind) }));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const choices = (list, selected) => list.map(([value, text]) => ({ value: String(value), text, selected: String(value) === selected }));
const range = (from, to) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + (to > from ? i : -i));

// Day, month and year dropdowns for a saved YYYY-MM-DD.
function dateParts(name, value) {
  const [year, month, day] = (value || '').split('-').map((part) => String(Number(part)));
  const thisYear = new Date().getFullYear();
  return [
    { name: `${name}Day`, placeholder: 'Day', options: choices(range(1, 31).map((n) => [n, n]), day) },
    { name: `${name}Month`, placeholder: 'Month', options: choices(MONTHS.map((text, i) => [i + 1, text]), month) },
    { name: `${name}Year`, placeholder: 'Year', options: choices(range(thisYear - 10, thisYear - 60).map((n) => [n, n]), year) }
  ];
}

// The form, filled with what is already saved. The Aadhaar number is never sent back to the form.
function formModel(values) {
  return GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    fields: group.fields.map((field) => {
      const aadhaar = field.name === 'adharNumber';
      let value = aadhaar ? '' : values[field.name] || '';
      // Text typed before this became a list, such as "cbse", still selects its entry
      if (field.options) value = field.options.find((option) => option.toLowerCase() === value.toLowerCase()) || '';
      const saved = aadhaar && Boolean(values.adharNumber);
      return {
        ...field,
        value,
        saved,
        required: !saved && !field.optional,
        hint: saved ? `Saved: ${maskAadhaar(values.adharNumber)}. Leave blank to keep it.` : field.hint,
        parts: field.type === 'date' ? dateParts(field.name, value) : null,
        options: field.options && choices(field.options.map((option) => [option, option]), value)
      };
    })
  }));
}

async function editProfile(req, res, next) {
  try {
    const userId = req.session.user.id;
    const [values, consented, documents, parent] = await Promise.all([getProfile(userId), hasConsented(userId), documentList(userId), consentState(userId)]);
    res.set('cache-control', 'no-store').render('data', {
      groups: formModel(values || {}), consented, documents, canEncrypt: hasKey(), askParent: parent.blocked || (parent.minor && !parent.given)
    });
  } catch (err) { next(err); }
}

// Saves one section; the page sends it in the background, so nothing typed elsewhere is lost.
async function saveSection(req, res, next) {
  const group = GROUPS.find((item) => item.id === req.params.section);
  if (!group) return next();
  try {
    const userId = req.session.user.id;
    const saved = (await getProfile(userId)) || {};
    const { values, error } = clean(req.body, group.fields, { keepAadhaar: Boolean(saved.adharNumber) });
    if (error) return res.status(400).json({ error });
    if (req.body.consent !== 'yes' && !(await hasConsented(userId))) return res.status(400).json({ error: 'Tick the consent box to save your details.' });
    const { blocked } = await consentState(userId, values.dateOfBirth);
    if (blocked) return res.status(403).json({ error: blocked });
    const { skippedAadhaar } = await saveProfile(userId, values);
    return res.json({
      message: skippedAadhaar ? 'Saved, except the Aadhaar number: secure storage is not switched on.' : `${group.title} saved.`,
      aadhaar: values.adharNumber && !skippedAadhaar ? maskAadhaar(values.adharNumber) : undefined
    });
  } catch (err) {
    console.error('Saving a profile failed:', err.message);
    return res.status(500).json({ error: 'Could not save. Try again.' });
  }
}

async function workspace(req, res, next) {
  try {
    const userId = req.session.user.id;
    const [profile, admissions, documents, colleges, applications] = await Promise.all([
      getProfile(userId), getAdmissions(), documentList(userId), getColleges(), Application.find({ user: userId }).lean()
    ]);
    const applied = new Map(applications.filter(hasApplied).map((item) => [item.collegeKey, item.applicationId]));
    const privateColleges = colleges.filter((college) => college.isPrivate);
    res.set('cache-control', 'no-store').render('extension', {
      user: req.session.user,
      privateCount: privateColleges.length,
      applied: JSON.stringify(Object.fromEntries(applied)),
      appliedCount: privateColleges.filter((college) => applied.has(college.id)).length,
      groups: profile && toGroups(profile),
      documents: documents.filter((doc) => doc.saved),
      missing: documents.filter((doc) => !doc.saved).map((doc) => doc.label).join(', '),
      // Keyed by college id for the workspace table
      admissions: JSON.stringify(Object.fromEntries(admissions.map((row) => [row.id === 'chandigarh' ? 'cu' : row.id, { ...row, checked: row.checkedOn && dateIn(row.checkedOn) }]))),
      aadhaarUnsaved: req.query.aadhaar === 'unsaved'
    });
  } catch (err) { next(err); }
}

// Apply mode: one college, with every saved detail beside its site.
async function apply(req, res, next) {
  try {
    const college = (await getColleges()).find((item) => item.id === req.params.college);
    if (!college) return next();
    const userId = req.session.user.id;
    const [profile, documents, application] = await Promise.all([
      getProfile(userId), documentList(userId), Application.findOne({ user: userId, collegeKey: college.id }).lean()
    ]);
    return res.set('cache-control', 'no-store').render('apply', {
      college,
      admissionsUrl: college.admissions && college.admissions[0],
      admissionsText: college.admissions && college.admissions[1],
      groups: profile && toGroups(profile),
      documents: documents.filter((doc) => doc.saved),
      application
    });
  } catch (err) { return next(err); }
}

// For the browser extension. No CORS headers, so other websites cannot read it.
async function profileJson(req, res, next) {
  try {
    res.set('cache-control', 'no-store');
    if (!(await currentUser(req))) return res.status(401).json({ error: 'Log in to CampusHelp first.' });
    const profile = await getProfile(req.session.user.id);
    if (!profile) return res.status(404).json({ error: 'Save your student profile first.' });
    if (req.query.aadhaar !== '1') delete profile.adharNumber;
    return res.json({ profile });
  } catch (err) { return next(err); }
}

const known = (kind) => DOCUMENTS.some((doc) => doc.kind === kind);

// Trust the file's first bytes, not the type the browser claims.
function fileType(bytes) {
  const head = bytes.subarray(0, 8).toString('hex');
  if (head.startsWith('ffd8ff')) return 'image/jpeg';
  if (head === '89504e470d0a1a0a') return 'image/png';
  if (head.startsWith('255044462d')) return 'application/pdf';
  return null;
}

async function upload(req, res, next) {
  const { kind } = req.params;
  if (!known(kind)) return next();
  if (!hasKey()) return res.status(503).json({ error: 'Document storage is not switched on yet.' });
  const type = Buffer.isBuffer(req.body) && fileType(req.body);
  if (!type) return res.status(400).json({ error: 'Upload a JPG, PNG or PDF of up to 1 MB.' });
  try {
    const { blocked } = await consentState(req.session.user.id);
    if (blocked) return res.status(403).json({ error: blocked });
    await Document.findOneAndUpdate(
      { user: req.session.user.id, kind },
      { type, size: req.body.length, data: encryptBuffer(req.body) },
      { upsert: true }
    );
    return res.json({ saved: true });
  } catch (err) { return next(err); }
}

async function download(req, res, next) {
  try {
    const doc = known(req.params.kind) && await Document.findOne({ user: req.session.user.id, kind: req.params.kind });
    if (!doc || !hasKey()) return next();
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' }[doc.type];
    return res.set({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
      .attachment(`${doc.kind}.${extension}`).type(doc.type).send(decryptBuffer(doc.data));
  } catch (err) { return next(err); }
}

async function removeDocument(req, res, next) {
  try {
    if (known(req.params.kind)) await Document.deleteOne({ user: req.session.user.id, kind: req.params.kind });
    if (req.accepts(['html', 'json']) === 'json') return res.json({ removed: true });
    return res.redirect('/data#documents');
  } catch (err) { next(err); }
}

async function deleteAccount(req, res, next) {
  try {
    const userId = req.session.user.id;
    const user = await User.findById(userId);
    const password = req.body && typeof req.body.password === 'string' ? req.body.password : '';
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return renderAccount(req, res, { status: 400, message: 'That password is not right.' });
    }
    await deleteStudent(userId);
    return req.session.destroy(() => res.render('login', { message: 'Your account and everything in it has been deleted.' }));
  } catch (err) { return next(err); }
}

module.exports = { editProfile, saveSection, workspace, apply, profileJson, upload, download, removeDocument, deleteAccount };
