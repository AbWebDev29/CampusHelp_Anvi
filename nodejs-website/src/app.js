const express = require('express');
const crypto = require('crypto');
const path = require('path');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');
const hbs = require('hbs');
const fs = require('fs');
const routes = require('./routes');
require('dotenv').config();
const connectDB = require('./models/db.js');
const { startScheduler } = require('./services/updater');
const { startReminders } = require('./services/reminders');

// Connect to MongoDB
connectDB();
console.log('App started!');
const app = express();
// Password reset is offered only when email sending is set up
app.locals.canReset = require('./services/mailer').configured();
const PORT = process.env.PORT || 3000;

// Render terminates HTTPS in front of the app
app.set('trust proxy', 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Before the session: a slow image answering after a login would otherwise send back the old session cookie
for (const folder of ['img', 'css']) app.use(`/${folder}`, express.static(path.join(__dirname, 'public', folder)));

// Session configuration
// Sessions are kept in MongoDB so a restart does not sign students out. That needs a fixed SECRET_KEY.
const store = process.env.SESSION_STORE === 'memory' ? undefined : MongoStore.create({
  clientPromise: mongoose.connection.asPromise().then((connection) => connection.getClient()),
  ttl: 3600
});
app.use(session({
  store,
  secret: process.env.SECRET_KEY || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  rolling: true, // the hour counts from the last page opened
  cookie: { maxAge: 3600000, sameSite: 'lax', secure: 'auto' } // secure over HTTPS
}));
if (!process.env.DATA_KEY) console.warn('DATA_KEY is not set: Aadhaar numbers and documents will not be saved');

// View engine setup
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));
for (const file of fs.readdirSync(path.join(__dirname, 'views/partials'))) {
  hbs.registerPartial(path.parse(file).name, fs.readFileSync(path.join(__dirname, 'views/partials', file), 'utf8'));
}
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Routes, then static files (the routes serve /js/colleges.js with the latest ranking)
app.use('/', routes);
app.use(express.static(path.join(__dirname, 'public')));

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startScheduler();
  startReminders();
});
// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});
// 404 Not Found middleware
app.use((req, res, next) => {
  res.status(404).send('Page not found');
});
// Export app for testing
module.exports = app;
// This is a simple Express application that connects to a MongoDB database,
// uses session management, and serves static files. It also sets up a view engine
// and includes error handling middleware. The application listens on a specified port
