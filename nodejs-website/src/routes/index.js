const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const applicationController = require('../controllers/applicationController');
const anviController = require('../controllers/anviController');
const { getColleges, getAdmissions } = require('../services/collegeStore');
const Data = require('../models/data');
const User = require('../models/user');

// Middleware to check if user is logged in
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  // Come back here after logging in
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
  res.redirect('/login#login');
};

// Public routes
router.get('/', (req, res) => {
  res.redirect('/login');
});

router.get('/signup', (req, res) => {
  res.render('signup', { message: null });
});

router.post('/signup', authController.signup);

router.get('/login', (req, res) => {
  res.render('login', { message: null });
});

router.post('/login', authController.login);

router.get('/logout', authController.logout);

// College list with the latest saved ranking; registered before the static files in app.js
router.get('/js/colleges.js', async (req, res) => {
  res.type('js').set('cache-control', 'no-cache').send(`window.COLLEGES = ${JSON.stringify(await getColleges())};`);
});

// The chatbot answers 401 itself, so it is not behind the redirecting middleware
router.post('/api/anvi', anviController.chat);

// College list and comparison: open to everyone
router.get('/compare-colleges', applicationController.compare);

// Protected routes

// Data entry form (after signup or via "Add New Entry")
router.get('/data', isAuthenticated, (req, res) => {
  res.render('data', { user: req.session.user, error: null });
});

// Handle data form submission
router.post('/data', isAuthenticated, async (req, res) => {
  try {
    // Collect all fields from req.body (adjust as per your form)
    const {
      name,
      age,
      mobileNumber,
      emailId,
      adharNumber,
      address,
      fathersName,
      mothersName,
      fatherMobileNumber,
      fatherEmail,
      motherMobileNumber,
      motherEmail,
      boardOfEducation,
      seniorSecondaryPercentage,
      secondaryPercentage,
      subjects // should be an array or comma-separated string
    } = req.body;
    // Validate required fields
    await Data.create({
      name,
      age,
      mobileNumber,
      emailId,
      adharNumber,
      address,
      fathersName,
      mothersName,
      fatherMobileNumber,
      fatherEmail,
      motherMobileNumber,
      motherEmail,
      boardOfEducation,
      seniorSecondaryPercentage,
      secondaryPercentage,
      subjects: typeof subjects === 'string' ? subjects.split(',').map(s => s.trim()) : (Array.isArray(subjects) ? subjects : []),
      user: req.session.user.id
    });

    res.redirect('/extension');
  } catch (error) {
    // Reload the data form with error message
    res.render('data', {
      error: 'Failed to save data',
      user: req.session.user
    });
  }
});

// Show all data entries for the user (after login)
router.get('/extension', isAuthenticated, async (req, res) => {
  const admissions = (await getAdmissions()).map((row) => ({
    ...row,
    checked: row.checkedOn && new Date(row.checkedOn).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' })
  }));
  try {
    const dataEntries = await Data.find({ user: req.session.user.id });
    res.render('extension', {
      user: req.session.user,
      dataEntries,
      admissions,
      error: null
    });
  } catch (error) {
    res.render('extension', {
      user: req.session.user,
      dataEntries: [],
      admissions,
      error: 'Failed to load data'
    });
  }
});

// Application tracker
router.get('/applications', isAuthenticated, applicationController.list);
router.post('/applications', isAuthenticated, applicationController.save);
router.post('/applications/:id/delete', isAuthenticated, applicationController.remove);

module.exports = router;
