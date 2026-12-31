// Weekly from October to June (admission season), quarterly from July to September. Months are read in India time.
const DAY = 24 * 60 * 60 * 1000;
const WEEKLY = 7 * DAY;
const QUARTERLY = 91 * DAY;

function intervalFor(now) {
  const month = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Kolkata' }).format(now));
  return month >= 7 && month <= 9 ? QUARTERLY : WEEKLY;
}

function isDue(lastRun, now = new Date()) {
  return !lastRun || now - new Date(lastRun) >= intervalFor(now);
}

module.exports = { isDue, intervalFor, WEEKLY, QUARTERLY };
