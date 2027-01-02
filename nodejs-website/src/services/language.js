// English by default, Hindi by choice, remembered in a cookie. Only some pages are translated.
const CODES = ['en', 'hi'];
const cookie = (res, code) => res.cookie('lang', code, { maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: 'lax' });

function language(req, res, next) {
  const asked = req.query && CODES.includes(req.query.lang) ? req.query.lang : null;
  if (asked) cookie(res, asked);
  const saved = /(?:^|;\s*)lang=(en|hi)(?:;|$)/.exec(req.headers.cookie || '');
  res.locals.hi = (asked || (saved && saved[1])) === 'hi';
  next();
}

// The nav's switch: set the choice and go back to the page it was pressed on, on this site only.
function switchTo(req, res) {
  if (CODES.includes(req.params.code)) cookie(res, req.params.code);
  let back = '/guides';
  try {
    const from = new URL(req.get('referer'));
    if (from.host === req.get('host') && !from.pathname.startsWith('//')) back = from.pathname;
  } catch { /* no referrer */ }
  res.redirect(back);
}

module.exports = { language, switchTo };
