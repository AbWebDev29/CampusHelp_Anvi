const fs = require('fs');
const path = require('path');
const express = require('express');
const zip = require('../services/zip');
const router = express.Router();
const authController = require('../controllers/authController');
const applicationController = require('../controllers/applicationController');
const profileController = require('../controllers/profileController');
const anviController = require('../controllers/anviController');
const { getColleges } = require('../services/collegeStore');
const { isAuthenticated } = require('../security/session');

// Public routes
router.get('/', (req, res) => res.redirect('/login'));
router.get('/signup', (req, res) => res.render('signup', { message: null }));
router.post('/signup', authController.signup);
router.get('/login', (req, res) => res.render('login', { message: null }));
router.post('/login', authController.login);
router.get('/logout', authController.logout);
router.get('/forgot', authController.forgotPage);
router.post('/forgot', authController.forgot);
router.get('/reset/:token', authController.resetPage);
router.post('/reset/:token', authController.reset);
// The browser extension, zipped from its folder
const extensionDir = path.join(__dirname, '../my-autofill-extension');
router.get('/autofill/campushelp-autofill.zip', (req, res) => {
  const files = fs.readdirSync(extensionDir).filter((name) => !name.startsWith('.'))
    .map((name) => ({ name: `campushelp-autofill/${name}`, data: fs.readFileSync(path.join(extensionDir, name)) }));
  res.attachment('campushelp-autofill.zip').send(zip(files));
});
router.get('/privacy', (req, res) => res.render('privacy', { user: req.session.user }));

// College list with the latest saved ranking; registered before the static files in app.js
router.get('/js/colleges.js', async (req, res) => {
  res.type('js').set('cache-control', 'no-cache').send(`window.COLLEGES = ${JSON.stringify(await getColleges())};`);
});

// These answer 401 themselves, so they are not behind the redirecting middleware
router.post('/api/anvi', anviController.chat);
router.get('/api/profile', profileController.profileJson);

// College list and comparison: open to everyone
router.get('/compare-colleges', applicationController.compare);

// Protected routes
router.get('/data', isAuthenticated, profileController.editProfile);
router.post('/data/:section', isAuthenticated, profileController.saveSection);
router.get('/extension', isAuthenticated, profileController.workspace);
router.get('/apply/:college', isAuthenticated, profileController.apply);

const fileBody = express.raw({ type: ['image/jpeg', 'image/png', 'application/pdf'], limit: '1mb' });
router.get('/documents/:kind', isAuthenticated, profileController.download);
router.post('/documents/:kind', isAuthenticated, fileBody, profileController.upload);
router.post('/documents/:kind/delete', isAuthenticated, profileController.removeDocument);

router.get('/account', isAuthenticated, profileController.account);
router.post('/account/delete', isAuthenticated, profileController.deleteAccount);

// Application tracker
router.get('/applications', isAuthenticated, applicationController.list);
router.post('/applications', isAuthenticated, applicationController.save);
router.post('/applications/:id/delete', isAuthenticated, applicationController.remove);

module.exports = router;
