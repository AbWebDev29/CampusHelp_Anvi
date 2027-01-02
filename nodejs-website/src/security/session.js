const User = require('../models/user');

// The signed-in student, or null if the session has ended (account deleted or password changed).
async function currentUser(req) {
  const user = req.session.user;
  if (!user) return null;
  const stored = await User.findById(user.id).select('sessionVersion').lean();
  if (stored && (stored.sessionVersion || 0) === (user.v || 0)) return user;
  await new Promise((resolve) => req.session.regenerate(resolve));
  return null;
}

// A fresh session id on every sign-in, keeping the page to return to.
function signIn(req, user) {
  const { returnTo } = req.session;
  User.updateOne({ _id: user._id }, { lastLoginAt: new Date() }).catch((err) => console.error('Saving the login time failed:', err.message));
  return new Promise((resolve, reject) => req.session.regenerate((err) => {
    if (err) return reject(err);
    req.session.user = { id: String(user._id), email: user.email, name: user.name, v: user.sessionVersion || 0 };
    resolve(returnTo);
  }));
}

async function isAuthenticated(req, res, next) {
  try {
    if (await currentUser(req)) return next();
  } catch (err) {
    return next(err);
  }
  // Come back here after logging in
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
  res.redirect('/login#login');
}

module.exports = { currentUser, signIn, isAuthenticated };
