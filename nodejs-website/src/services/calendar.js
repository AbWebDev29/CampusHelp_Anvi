// Builds one student's dates and turns them into a calendar file.
const crypto = require('crypto');
const { EXAMS } = require('../data/deadlines');
const { documentsFor } = require('../data/documents');
const { statusOf, CLOSED } = require('./tracker');
const { addDays, show } = require('./dates');

// Until the student chooses, follow the exams everyone needs and those of the colleges being tracked.
function examsFor(plan, applications) {
  if (plan && plan.exams) return plan.exams;
  const tracked = new Set(applications.map((item) => item.collegeKey));
  return EXAMS.filter((exam) => exam.everyone || (exam.colleges || []).some((id) => tracked.has(id))).map((exam) => exam.id);
}

// Every event as { key, title, day, end, tentative, deadline, note, source }, in date order.
// An application's event has its date in the key, so a changed date is reminded about again.
function eventsFor({ plan, applications = [], category }) {
  const events = [];
  const chosen = examsFor(plan, applications);
  for (const exam of EXAMS.filter((item) => chosen.includes(item.id))) {
    for (const date of exam.dates) {
      events.push({ key: `${date.id}:${date.day}`, title: date.title, day: date.day, end: date.end, tentative: date.status === 'tentative', deadline: Boolean(date.deadline), note: date.note, source: exam.source, sourceName: exam.sourceName });
    }
  }
  for (const item of applications) {
    if (CLOSED.includes(statusOf(item))) continue;
    if (item.deadline) events.push({ key: `app-${item._id}:${item.deadline}`, title: `${item.collegeName}: deadline`, day: item.deadline, end: item.deadline, deadline: true, mine: true, note: item.nextStep });
    if (item.refundBy && item.feePaid > 0) events.push({ key: `refund-${item._id}:${item.refundBy}`, title: `${item.collegeName}: refund cut-off`, day: item.refundBy, end: item.refundBy, deadline: true, mine: true, note: 'Withdraw by this day if you will not join' });
  }
  for (const item of (plan && plan.events) || []) {
    events.push({ key: `own-${item._id}:${item.day}`, id: String(item._id), title: item.title, day: item.day, end: item.day, deadline: true, mine: true });
  }
  const done = new Set((plan && plan.done) || []);
  const waiting = {};
  for (const item of documentsFor({ category, gapYear: plan && plan.gapYear, hostel: plan && plan.hostel })) {
    if (done.has(item.id) || item.optional) continue;
    (waiting[item.by] = waiting[item.by] || []).push(item.title);
  }
  for (const [day, titles] of Object.entries(waiting)) {
    events.push({ key: `documents:${day}`, title: `Have ${titles.length} document${titles.length === 1 ? '' : 's'} ready`, day, end: day, deadline: true, mine: true, note: titles.join('; '), suggestion: true });
  }
  return events.sort((a, b) => a.day.localeCompare(b.day));
}

// Text in a calendar file: escaped, and folded so that no line is longer than 75 bytes (RFC 5545).
const escape = (text) => text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1');
function fold(line) {
  const parts = [];
  let part = '';
  for (const character of line) {
    if (Buffer.byteLength(part + character) > (parts.length ? 74 : 75)) { parts.push(part); part = ''; }
    part += character;
  }
  return [...parts, part].join('\r\n ');
}

function toIcs(events, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const compact = (day) => day.replace(/-/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CampusHelp//Deadlines//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:CampusHelp deadlines', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
  for (const event of events) {
    const title = event.tentative ? `${event.title} (tentative)` : event.title;
    const details = [event.note, event.suggestion && 'Suggested by CampusHelp, not an official date.', event.source && `Check the official page before you act. Source: ${event.source}`].filter(Boolean).join('\n');
    lines.push('BEGIN:VEVENT',
      // The day is left out of the UID so that a moved date updates the entry instead of adding a second one
      `UID:${crypto.createHash('sha256').update(event.suggestion ? event.key : event.key.split(':')[0]).digest('hex').slice(0, 32)}@campushelp`,
      `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(event.day)}`, `DTEND;VALUE=DATE:${compact(addDays(event.end, 1))}`,
      `SUMMARY:${escape(title)}`, `STATUS:${event.tentative ? 'TENTATIVE' : 'CONFIRMED'}`, 'TRANSP:TRANSPARENT');
    if (details) lines.push(`DESCRIPTION:${escape(details)}`);
    for (const before of ['-P7D', '-P1D']) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(title)}`, `TRIGGER:${before}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

const when = (event) => (event.end === event.day ? show(event.day) : `${show(event.day)} to ${show(event.end)}`);

module.exports = { examsFor, eventsFor, toIcs, when };
