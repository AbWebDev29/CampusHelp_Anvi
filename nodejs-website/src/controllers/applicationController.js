const mongoose = require('mongoose');
const Application = require('../models/application');
const colleges = require('../public/js/colleges');

const clean = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

async function renderList(req, res, { status = 200, error = null, form = {} } = {}) {
  let applications = [];
  try {
    const saved = await Application.find({ user: req.session.user.id }).sort({ createdAt: -1 }).lean();
    applications = saved.map((item) => ({
      ...item,
      college: colleges.find((college) => college.id === item.collegeKey),
      addedOn: item.createdAt.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })
    }));
  } catch (err) {
    console.error('Loading applications failed:', err.message);
    status = 500;
    error = 'Your applications could not be loaded. Please try again.';
  }
  res.status(status).render('applications', { user: req.session.user, applications, colleges, error, form });
}

function list(req, res) {
  const college = colleges.find((item) => item.id === req.query.college);
  return renderList(req, res, { form: { college: college && college.name } });
}

async function save(req, res) {
  const { college: rawCollege, applicationId: rawId } = req.body || {};
  const form = { college: clean(rawCollege), applicationId: clean(rawId) };
  if (!form.college || !form.applicationId) {
    return renderList(req, res, { status: 400, error: 'Enter both the college and its application ID.', form });
  }
  if (form.college.length > 150 || form.applicationId.length > 60) {
    return renderList(req, res, { status: 400, error: 'That college name or application ID is too long.', form });
  }

  const typed = form.college.toLowerCase();
  const known = colleges.find((college) => [college.name, college.short].some((name) => name.toLowerCase() === typed));
  try {
    await Application.findOneAndUpdate(
      { user: req.session.user.id, collegeKey: known ? known.id : `other:${typed}` },
      { $set: { collegeName: known ? known.name : form.college, applicationId: form.applicationId } },
      { upsert: true, runValidators: true }
    );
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
      saved.forEach((item) => { applied[item.collegeKey] = item.applicationId; });
    } catch (err) {
      console.error('Loading applied colleges failed:', err.message);
    }
  }
  res.render('compare-colleges', { user, applied: JSON.stringify(applied) });
}

module.exports = { list, save, remove, compare };
