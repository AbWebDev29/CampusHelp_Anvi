const crypto = require('crypto');
const bcrypt = require('bcrypt');
const User = require('../models/user');
const limiter = require('../security/limiter');
const { signIn } = require('../security/session');
const { ageOn, cleanBirth } = require('../services/consent');
const { configured, sendMail } = require('../services/mailer');

const MINUTE = 60 * 1000;
const failedByAccount = limiter(5, 15 * MINUTE);
const failedByAddress = limiter(30, 15 * MINUTE);
const resetRequests = limiter(3, 60 * MINUTE);
const signups = limiter(10, 60 * MINUTE);

// Query operators arrive as objects, so anything that is not a string is dropped.
const text = (value) => (typeof value === 'string' ? value : '');
const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');
const weak = (password) => password.length < 8 || Buffer.byteLength(password) > 72;
const WEAK = 'Use a password of 8 to 72 characters.';

async function signup(req, res) {
  const body = req.body || {};
  const name = text(body.name).trim();
  const email = text(body.email).trim();
  const password = text(body.password);
  const dateOfBirth = cleanBirth(body.dateOfBirth);
  const again = (message, status = 400) => res.status(status).render('signup', { message, form: { name, email, dateOfBirth } });
  if (!name || !email) return again('Enter your name and email.');
  if (!dateOfBirth) return again('Enter your date of birth.');
  if (weak(password)) return again(WEAK);
  if (signups.blocked(req.ip)) return again('Too many new accounts from here. Try again later.', 429);
  try {
    if (await User.findOne({ email })) return again('Email already registered');
    signups.hit(req.ip);
    const user = await User.create({ name, email, dateOfBirth, password: await bcrypt.hash(password, 10) });
    await signIn(req, user);
    return res.redirect(ageOn(dateOfBirth) < 18 ? '/account#parent' : '/data');
  } catch (err) {
    console.error('Signup failed:', err.message);
    return again('Signup failed', 500);
  }
}

async function login(req, res) {
  const email = text(req.body && req.body.email).trim();
  const password = text(req.body && req.body.password);
  const again = (message, status = 200) => res.status(status).render('login', { message });
  const account = `${req.ip}|${email.toLowerCase()}`;
  if (failedByAccount.blocked(account) || failedByAddress.blocked(req.ip)) {
    return again('Too many failed attempts. Wait 15 minutes and try again.', 429);
  }
  try {
    const user = email && await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      failedByAccount.hit(account);
      failedByAddress.hit(req.ip);
      return again('Wrong email or password.');
    }
    failedByAccount.clear(account);
    const returnTo = await signIn(req, user);
    return res.redirect(returnTo || '/extension');
  } catch (err) {
    console.error('Login error:', err.message);
    return again('Login failed.', 500);
  }
}

function logout(req, res) {
  req.session.destroy(() => res.redirect('/login'));
}

const forgotPage = (req, res) => res.render('forgot', { ready: configured() });

// The reply is the same whether or not the email has an account.
async function forgot(req, res) {
  if (!configured()) return res.status(503).render('forgot', { ready: false });
  const email = text(req.body && req.body.email).trim();
  const done = () => res.render('forgot', { ready: true, sent: true });
  if (!email || resetRequests.blocked(email.toLowerCase()) || resetRequests.blocked(req.ip)) return done();
  resetRequests.hit(email.toLowerCase());
  resetRequests.hit(req.ip);
  done();
  try {
    const user = await User.findOne({ email });
    if (!user) return undefined;
    const token = crypto.randomBytes(32).toString('hex');
    await User.updateOne({ _id: user._id }, { resetTokenHash: hash(token), resetExpires: new Date(Date.now() + 30 * MINUTE) });
    // Never built from the request's Host header, which a stranger can set.
    const base = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 3000}`;
    await sendMail({
      to: user.email,
      subject: 'Reset your CampusHelp password',
      text: `Open this link within 30 minutes to choose a new password:\n\n${base}/reset/${token}\n\nIf you did not ask for this, ignore this email.`
    });
  } catch (err) {
    console.error('Sending a password reset failed:', err.message);
  }
  return undefined;
}

const validToken = (token) => (/^[a-f0-9]{64}$/.test(token)
  ? User.findOne({ resetTokenHash: hash(token), resetExpires: { $gt: new Date() } })
  : null);

async function resetPage(req, res, next) {
  try {
    res.set('referrer-policy', 'no-referrer').render('reset', { token: req.params.token, valid: Boolean(await validToken(req.params.token)) });
  } catch (err) { next(err); }
}

async function reset(req, res, next) {
  const { token } = req.params;
  const password = text(req.body && req.body.password);
  try {
    if (weak(password)) return res.status(400).render('reset', { token, valid: true, message: WEAK });
    const passwordHash = await bcrypt.hash(password, 10);
    // One update that both checks and spends the token, so a link works once.
    const user = /^[a-f0-9]{64}$/.test(token) && await User.findOneAndUpdate(
      { resetTokenHash: hash(token), resetExpires: { $gt: new Date() } },
      { $set: { password: passwordHash }, $unset: { resetTokenHash: 1, resetExpires: 1 }, $inc: { sessionVersion: 1 } }
    );
    if (!user) return res.status(400).render('reset', { token, valid: false });
    return res.render('login', { message: 'Password changed. Log in with the new one.' });
  } catch (err) { return next(err); }
}

module.exports = { signup, login, logout, forgotPage, forgot, resetPage, reset };
