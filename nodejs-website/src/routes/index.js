const fs = require('fs');
const path = require('path');
const express = require('express');
const zip = require('../services/zip');
const router = express.Router();
const authController = require('../controllers/authController');
const applicationController = require('../controllers/applicationController');
const profileController = require('../controllers/profileController');
const anviController = require('../controllers/anviController');
const contactController = require('../controllers/contactController');
const planController = require('../controllers/planController');
const guideController = require('../controllers/guideController');
const consentController = require('../controllers/consentController');
const shortlistController = require('../controllers/shortlistController');
const shareController = require('../controllers/shareController');
const mentorController = require('../controllers/mentorController');
const { language, switchTo } = require('../services/language');
const { UP } = require('../data/stateCounselling');
const { getColleges } = require('../services/collegeStore');
const { isAuthenticated } = require('../security/session');

router.use(language);
router.get('/language/:code', switchTo);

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
router.post('/contact', contactController.send);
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

// Guides: open to everyone
router.get('/guides', guideController.hub);
router.get('/counselling', guideController.counselling);
router.get('/cutoffs', guideController.cutoffs);
router.get('/costs', guideController.costs);
router.get('/scholarships', guideController.scholarships);
router.get('/first-30-days', guideController.firstMonth);
router.get('/exams', shortlistController.shortlist);
router.get('/counselling/up', (req, res) => res.render('counselling-up', { user: req.session.user, ...UP }));

// Opened by a parent or a calendar app, which have no login: the long random address is the key
router.get('/parent/:token', consentController.parentPage);
router.post('/parent/:token', consentController.parentAnswer);
router.get('/calendar/:token.ics', planController.feed);
router.get('/share/:token', shareController.page);

// Protected routes
router.get('/data', isAuthenticated, profileController.editProfile);
router.post('/data/:section', isAuthenticated, profileController.saveSection);
router.get('/extension', isAuthenticated, profileController.workspace);
router.get('/apply/:college', isAuthenticated, profileController.apply);

const fileBody = express.raw({ type: ['image/jpeg', 'image/png', 'application/pdf'], limit: '1mb' });
router.get('/documents/:kind', isAuthenticated, profileController.download);
router.post('/documents/:kind', isAuthenticated, fileBody, profileController.upload);
router.post('/documents/:kind/delete', isAuthenticated, profileController.removeDocument);

router.get('/account', isAuthenticated, (req, res, next) => consentController.renderAccount(req, res).catch(next));
router.post('/account/birth', isAuthenticated, consentController.saveBirth);
router.post('/account/parent', isAuthenticated, consentController.newLink);
router.post('/account/delete', isAuthenticated, profileController.deleteAccount);

// Deadlines, reminders and the document checklist
router.get('/deadlines', isAuthenticated, planController.deadlines);
router.post('/deadlines/exams', isAuthenticated, consentController.requireConsent, planController.saveExams);
router.post('/deadlines/events', isAuthenticated, consentController.requireConsent, planController.addEvent);
router.post('/deadlines/events/:id/delete', isAuthenticated, planController.removeEvent);
router.get('/deadlines.ics', isAuthenticated, planController.download);
router.post('/deadlines/link', isAuthenticated, consentController.requireConsent, planController.newLink);
router.post('/reminders', isAuthenticated, consentController.requireConsent, planController.subscribe);
router.post('/reminders/off', isAuthenticated, planController.unsubscribe);
router.get('/checklist', isAuthenticated, planController.checklist);
router.post('/checklist', isAuthenticated, consentController.requireConsent, planController.saveChecklist);

// Read-only link for a parent, and the mentor sign-up
router.post('/share', isAuthenticated, consentController.requireConsent, shareController.newLink);
router.post('/share/off', isAuthenticated, shareController.off);
router.get('/mentor', isAuthenticated, mentorController.page);
router.post('/mentor', isAuthenticated, consentController.requireConsent, mentorController.save);
router.post('/mentor/off', isAuthenticated, mentorController.remove);

// Application tracker
router.get('/applications', isAuthenticated, applicationController.list);
router.post('/applications', isAuthenticated, consentController.requireConsent, applicationController.save);
router.post('/applications/:id/delete', isAuthenticated, applicationController.remove);

module.exports = router;
