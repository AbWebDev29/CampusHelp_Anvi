const mongoose = require('mongoose');
const Application = require('../models/application');
const colleges = require('../public/js/colleges');
const { cleanDetails, atRisk, statusOf, hasApplied, rupees } = require('../services/tracker');
const { show } = require('../services/dates');

const { STATUSES } = Application;
const clean = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

async function renderList(req, res, { status = 200, error = null, form = {} } = {}) {
  let applications = [];
  let risk = { alerts: [], paidTotal: 0 };
  try {
    const saved = await Application.find({ user: req.session.user.id }).sort({ createdAt: -1 }).lean();
    risk = atRisk(saved);
    applications = saved.map((item) => ({
      ...item,
      college: colleges.find((college) => college.id === item.collegeKey),
      applied: hasApplied(item),
      statusText: STATUSES.find((status) => status.id === statusOf(item)).label,
      deadlineText: item.deadline && show(item.deadline),
      feeText: item.feePaid > 0 && rupees(item.feePaid),
      refundText: item.refundBy && show(item.refundBy),
      addedOn: item.createdAt.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })
    }));
  } catch (err) {
    console.error('Loading applications failed:', err.message);
    status = 500;
    error = 'Your applications could not be loaded. Please try again.';
  }
  res.status(status).render('applications', {
    user: req.session.user, applications, colleges, error, form,
    statuses: STATUSES.map((item) => ({ ...item, selected: item.id === form.status })),
    alerts: risk.alerts,
    paidTotal: risk.paidTotal > 0 && rupees(risk.paidTotal)
  });
}

async function list(req, res) {
  if (mongoose.isValidObjectId(req.query.edit)) {
    try {
      const item = await Application.findOne({ _id: req.query.edit, user: req.session.user.id }).lean();
      if (item) return renderList(req, res, { form: { ...item, id: String(item._id), college: item.collegeName, status: statusOf(item) } });
    } catch (err) {
      console.error('Loading an application failed:', err.message);
    }
  }
  const college = colleges.find((item) => item.id === req.query.college);
  return renderList(req, res, { form: { college: college && college.name } });
}

async function save(req, res) {
  const { college: rawCollege, applicationId: rawId } = req.body || {};
  const form = { ...req.body, college: clean(rawCollege), applicationId: clean(rawId) };
  const editing = mongoose.isValidObjectId(form.id) && typeof form.id === 'string';
  if (!form.college) return renderList(req, res, { status: 400, error: 'Enter the college.', form });
  const { values, error } = cleanDetails(req.body);
  if (error) return renderList(req, res, { status: 400, error, form });
  // Without an ID the student is still planning; with one and no status, they have applied
  if (!values.status) values.status = form.applicationId ? 'applied' : 'planning';
  if (!form.applicationId && values.status === 'applied') {
    return renderList(req, res, { status: 400, error: 'Enter the application ID, or choose “Planning to apply”.', form });
  }
  if (form.college.length > 150 || form.applicationId.length > 60) {
    return renderList(req, res, { status: 400, error: 'That college name or application ID is too long.', form });
  }

  const typed = form.college.toLowerCase();
  const known = colleges.find((college) => [college.name, college.short].some((name) => name.toLowerCase() === typed));
  const details = { applicationId: form.applicationId, ...values };
  const filled = Object.fromEntries(Object.entries(details).filter(([, value]) => value !== ''));
  const emptied = Object.fromEntries(Object.entries(details).filter(([, value]) => value === '').map(([key]) => [key, 1]));
  try {
    if (editing) {
      // The edit form shows everything, so an emptied box clears that detail. The college itself stays.
      await Application.updateOne({ _id: form.id, user: req.session.user.id }, { $set: filled, ...(Object.keys(emptied).length && { $unset: emptied }) }, { runValidators: true });
    } else {
      // The add form starts empty, so adding a college again must not wipe or downgrade what was saved
      const key = { user: req.session.user.id, collegeKey: known ? known.id : `other:${typed}` };
      if (!clean(req.body.status)) {
        const saved = await Application.findOne(key).lean();
        if (saved && (!form.applicationId || (saved.status && saved.status !== 'planning'))) delete filled.status;
      }
      await Application.updateOne(key, { $set: { ...filled, collegeName: known ? known.name : form.college } }, { upsert: true, runValidators: true });
    }
  } catch (err) {
    console.error('Saving an application failed:', err.message);
    return renderList(req, res, { status: 500, error: 'The application could not be saved. Please try again.', form });
  }
  res.redirect('/applications');
}

async function remove(req, res) {
  try {
    if (mongoose.isValidObjectId(req.params.id)) {
      await Application.deleteOne({ _id: req.params.id, user: req.session.user.id });
    }
  } catch (err) {
    console.error('Removing an application failed:', err.message);
    return renderList(req, res, { status: 500, error: 'The application could not be removed. Please try again.' });
  }
  res.redirect('/applications');
}

// Public page. Signed-in students also see which listed colleges they have applied to.
async function compare(req, res) {
  const user = req.session.user;
  const applied = {};
  if (user) {
    try {
      const saved = await Application.find({ user: user.id }).lean();
      saved.filter(hasApplied).forEach((item) => { applied[item.collegeKey] = item.applicationId; });
    } catch (err) {
      console.error('Loading applied colleges failed:', err.message);
    }
  }
  res.render('compare-colleges', { user, applied: JSON.stringify(applied) });
}

module.exports = { list, save, remove, compare };
