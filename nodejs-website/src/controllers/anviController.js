const Application = require('../models/application');
const { ask, cleanHistory } = require('../services/anvi');
const { currentUser } = require('../security/session');
const { configured } = require('../services/gemini');
const { getColleges, getAdmissions } = require('../services/collegeStore');

// The free tier has its own limits, so cap each student and the whole site. Counts reset on restart.
const PER_STUDENT_HOURLY = 20;
const SITE_DAILY = Number(process.env.ANVI_DAILY_LIMIT) || 300;
const HOUR = 60 * 60 * 1000;
const asked = new Map();
let day = { start: 0, count: 0 };

function allow(userId, now = Date.now()) {
  if (now - day.start >= 24 * HOUR) { day = { start: now, count: 0 }; asked.clear(); }
  const recent = (asked.get(userId) || []).filter((time) => now - time < HOUR);
  if (recent.length >= PER_STUDENT_HOURLY || day.count >= SITE_DAILY) return false;
  asked.set(userId, [...recent, now]);
  day.count += 1;
  return true;
}

async function chat(req, res) {
  if (!(await currentUser(req).catch(() => null))) return res.status(401).json({ error: 'Log in to chat with Anvi.' });
  if (!configured()) return res.status(503).json({ error: 'Anvi is not switched on yet. Please try again later.' });
  const history = cleanHistory(req.body && req.body.history);
  if (!history) return res.status(400).json({ error: `Type a question of up to 2000 characters.` });
  const userId = String(req.session.user.id);
  if (!allow(userId)) return res.status(429).json({ error: 'Anvi has had too many questions for now. Please try again later.' });
  try {
    const [colleges, admissions, applications] = await Promise.all([
      getColleges(), getAdmissions(),
      Application.find({ user: userId, applicationId: { $nin: ['', null] } }).lean().catch(() => [])
    ]);
    res.json(await ask({ history, colleges, admissions, appliedTo: applications.map((item) => item.collegeName) }));
  } catch (err) {
    console.error('Anvi request failed:', err.status || '', err.message);
    if (err.status === 429) return res.status(429).json({ error: 'Anvi has reached its free limit for now. Please try again later.' });
    res.status(502).json({ error: 'Anvi could not answer just now. Please try again.' });
  }
}

module.exports = { chat, allow };
