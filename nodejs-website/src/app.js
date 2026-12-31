const express = require('express');
const crypto = require('crypto');
const path = require('path');
const session = require('express-session');
const routes = require('./routes');
require('dotenv').config();
const connectDB = require('./models/db.js');
const { startScheduler } = require('./services/updater');

// Connect to MongoDB
connectDB();
console.log('App started!');
const app = express();
const PORT = process.env.PORT || 3000;

// Render terminates HTTPS in front of the app
app.set('trust proxy', 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
// Sessions live in memory, so a per-start secret loses nothing. Set SECRET_KEY if you add a persistent store or run several instances.
app.use(session({
  secret: process.env.SECRET_KEY || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 3600000, sameSite: 'lax', secure: 'auto' } // 1 hour; secure over HTTPS
}));

// View engine setup
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Routes, then static files (the routes serve /js/colleges.js with the latest ranking)
app.use('/', routes);
app.use(express.static(path.join(__dirname, 'public')));

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startScheduler();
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
