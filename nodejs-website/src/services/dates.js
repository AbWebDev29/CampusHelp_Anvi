// Calendar days are plain YYYY-MM-DD strings in India time, so no server time zone can shift a deadline.
const DAY = 24 * 60 * 60 * 1000;

const todayIn = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
const daysUntil = (day, today = todayIn()) => Math.round((Date.parse(day) - Date.parse(today)) / DAY);
const addDays = (day, count) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
const show = (day) => new Date(day).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });

// A real calendar day, or ''.
function cleanDay(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(text)) return '';
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text ? text : '';
}

function inWords(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return days > 0 ? `in ${days} days` : `${-days} day${days === -1 ? '' : 's'} ago`;
}

module.exports = { todayIn, daysUntil, addDays, show, cleanDay, inWords };
