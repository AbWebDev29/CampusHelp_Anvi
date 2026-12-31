// Runs the two updates when they are due. Each records its own success, so one failing does not hold back the other.
const CollegeData = require('../models/collegeData');
const { isDue } = require('./schedule');
const { fetchLatestRanking } = require('./nirf');
const { lookUp } = require('./admissions');
const { getClient } = require('./claude');
const { builtInAdmissions } = require('./collegeStore');

const RETRY_AFTER = 6 * 60 * 60 * 1000;
let running = false;

async function updateRanking(now) {
  const latest = await fetchLatestRanking({ now });
  await CollegeData.updateOne({ _id: 'nirf' }, { data: latest, checkedAt: now, lastError: null }, { upsert: true });
  return `NIRF ${latest.year} ranking saved`;
}

async function updateAdmissions(now, saved) {
  if (!getClient()) return 'Admission dates skipped: ANTHROPIC_API_KEY is not set';
  const data = { ...((saved && saved.data) || {}) };
  let updated = 0;
  let failed = 0;
  for (const row of builtInAdmissions) {
    try {
      const next = await lookUp(data[row.id] || row, now);
      if (next) { data[row.id] = next; updated += 1; }
    } catch (err) {
      failed += 1;
      console.error(`Admission lookup failed for ${row.id}:`, err.message);
    }
  }
  if (failed === builtInAdmissions.length) throw new Error('Every admission lookup failed');
  await CollegeData.updateOne({ _id: 'admissions' }, { data, checkedAt: now, lastError: null }, { upsert: true });
  return `Admission dates refreshed for ${updated} of ${builtInAdmissions.length} colleges`;
}

async function runUpdates({ force = false, now = new Date() } = {}) {
  if (running) return [];
  running = true;
  const results = [];
  try {
    for (const [id, update] of [['nirf', updateRanking], ['admissions', updateAdmissions]]) {
      if (id === 'admissions' && !getClient()) continue;
      const saved = await CollegeData.findById(id).lean();
      const recentlyTried = saved && saved.attemptedAt && now - saved.attemptedAt < RETRY_AFTER;
      if (!force && (recentlyTried || !isDue(saved && saved.checkedAt, now))) continue;
      // Saved before the work starts, so a restart in the middle does not pay for it again straight away.
      await CollegeData.updateOne({ _id: id }, { attemptedAt: now }, { upsert: true });
      try {
        results.push(await update(now, saved));
      } catch (err) {
        await CollegeData.updateOne({ _id: id }, { lastError: err.message });
        results.push(`${id} update failed: ${err.message}`);
      }
    }
  } finally {
    running = false;
  }
  return results;
}

// The free Render instance sleeps when idle, so the check runs on every start and then hourly.
function startScheduler() {
  const tick = () => runUpdates()
    .then((results) => results.forEach((line) => console.log(line)))
    .catch((err) => console.error('College data check failed:', err.message));
  setTimeout(tick, 10000).unref();
  setInterval(tick, 60 * 60 * 1000).unref();
}

module.exports = { runUpdates, startScheduler };
