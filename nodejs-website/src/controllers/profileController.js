const bcrypt = require('bcrypt');
const Application = require('../models/application');
const Data = require('../models/data');
const Document = require('../models/document');
const User = require('../models/user');
const { GROUPS, DOCUMENTS } = require('../profile/fields');
const { getProfile, saveProfile, clean, toGroups } = require('../services/profile');
const { getColleges, getAdmissions } = require('../services/collegeStore');
const { currentUser } = require('../security/session');
const { hasKey, encryptBuffer, decryptBuffer, maskAadhaar } = require('../security/crypto');

const dateIn = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

async function documentList(userId) {
  const saved = await Document.find({ user: userId }).select('kind size').lean();
  return DOCUMENTS.map((doc) => ({ ...doc, saved: saved.some((item) => item.kind === doc.kind) }));
}

// The form, filled with what is already saved. The Aadhaar number is never sent back to the form.
function formModel(values) {
  return GROUPS.map((group) => ({
    title: group.title,
    fields: group.fields.map((field) => {
      const aadhaar = field.name === 'adharNumber';
      const value = aadhaar ? '' : values[field.name] || '';
      return {
        ...field,
        value,
        hint: aadhaar && values.adharNumber ? `Saved: ${maskAadhaar(values.adharNumber)}. Leave blank to keep it.` : '',
        options: field.options && field.options.map((option) => ({ option, selected: option === value }))
      };
    })
  }));
}

async function renderForm(req, res, { status = 200, error = null, values } = {}) {
  const saved = (await getProfile(req.session.user.id)) || {};
  res.status(status).set('cache-control', 'no-store').render('data', {
    error,
    groups: formModel({ ...saved, ...values, adharNumber: saved.adharNumber }),
    documents: await documentList(req.session.user.id),
    canEncrypt: hasKey()
  });
}

const editProfile = (req, res, next) => renderForm(req, res).catch(next);

async function save(req, res, next) {
  try {
    const { values, error } = clean(req.body);
    const problem = error || (req.body.consent !== 'yes' && 'Tick the consent box to save your details.');
    if (problem) return await renderForm(req, res, { status: 400, error: problem, values: req.body });
    const { skippedAadhaar } = await saveProfile(req.session.user.id, values);
    return res.redirect(skippedAadhaar ? '/extension?aadhaar=unsaved' : '/extension');
  } catch (err) {
    console.error('Saving a profile failed:', err.message);
    return renderForm(req, res, { status: 500, error: 'Failed to save data', values: req.body }).catch(next);
  }
}

async function workspace(req, res, next) {
  try {
    const [profile, admissions, documents] = await Promise.all([
      getProfile(req.session.user.id), getAdmissions(), documentList(req.session.user.id)
    ]);
    res.set('cache-control', 'no-store').render('extension', {
      user: req.session.user,
      groups: profile && toGroups(profile),
      documents: documents.filter((doc) => doc.saved),
      admissions: admissions.map((row) => ({ ...row, checked: row.checkedOn && dateIn(row.checkedOn) })),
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
    res.redirect('/data#documents');
  } catch (err) { next(err); }
}

const account = (req, res) => res.render('account', { user: req.session.user });

async function deleteAccount(req, res, next) {
  try {
    const userId = req.session.user.id;
    const user = await User.findById(userId);
    const password = req.body && typeof req.body.password === 'string' ? req.body.password : '';
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).render('account', { user: req.session.user, message: 'That password is not right.' });
    }
    await Promise.all([Data, Application, Document].map((model) => model.deleteMany({ user: userId })));
    await User.deleteOne({ _id: userId });
    return req.session.destroy(() => res.render('login', { message: 'Your account and everything in it has been deleted.' }));
  } catch (err) { return next(err); }
}

module.exports = { editProfile, save, workspace, apply, profileJson, upload, download, removeDocument, account, deleteAccount };
