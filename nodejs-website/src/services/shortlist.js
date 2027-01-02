// Total form fees and date clashes for the exams a student is thinking of taking.
const { EXAMS } = require('../data/deadlines');
const { FEES } = require('../data/examFees');

const GENDERS = ['Female', 'Male', 'Third gender'];
const DAY = 24 * 60 * 60 * 1000;

function costOf(ids, who = {}) {
  const rows = EXAMS.filter((exam) => ids.includes(exam.id)).map((exam) => {
    const fee = FEES[exam.id];
    return { id: exam.id, name: exam.name, amount: fee ? fee.amount(who) : null, ...(fee && { per: fee.per, year: fee.year, source: fee.source, sourceName: fee.sourceName, note: fee.note }) };
  });
  return { rows, total: rows.reduce((sum, row) => sum + (row.amount || 0), 0), unknown: rows.filter((row) => row.amount === null).map((row) => row.name) };
}

// Pairs of exam sittings from different exams that share a day or fall on back-to-back days.
// "May" clash: a student sits one day or shift of a multi-day exam, not all of it.
function clashes(ids) {
  const sittings = EXAMS.filter((exam) => ids.includes(exam.id))
    .flatMap((exam) => exam.dates.filter((date) => date.id.endsWith('-exam')).map((date) => ({ ...date, exam: exam.id })));
  const found = [];
  sittings.forEach((a, i) => sittings.slice(i + 1).forEach((b) => {
    if (a.exam === b.exam) return;
    const gap = Math.max(Date.parse(b.day) - Date.parse(a.end), Date.parse(a.day) - Date.parse(b.end)) / DAY;
    if (gap <= 1) found.push({ first: a, second: b, overlap: gap <= 0, tentative: a.status === 'tentative' || b.status === 'tentative' });
  }));
  return found.sort((x, y) => x.first.day.localeCompare(y.first.day));
}

module.exports = { costOf, clashes, GENDERS };
