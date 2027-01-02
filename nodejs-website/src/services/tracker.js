// What the tracker says about one application, and which seats or fees need attention.
const { STATUSES } = require('../models/application');
const { todayIn, daysUntil, show, cleanDay, inWords } = require('./dates');

const SOON = 14; // days
const CLOSED = ['withdrawn', 'rejected', 'joined'];
const HOLDING = ['accepted', 'joined'];
const text = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');
const rupees = (value) => `₹${new Intl.NumberFormat('en-IN').format(value)}`;
const statusOf = (item) => item.status || 'applied';
// An entry without an application ID is only a plan, so the college lists must not show it as applied.
const hasApplied = (item) => Boolean(item.applicationId);

// Checks the optional part of the tracker form. Returns { values } or { error }; empty boxes come back as ''.
function cleanDetails(body = {}) {
  const values = { status: text(body.status), nextStep: text(body.nextStep) };
  if (values.status && !STATUSES.some((status) => status.id === values.status)) return { error: 'Choose a status from the list.' };
  if (values.nextStep.length > 200) return { error: 'Keep the next step under 200 characters.' };
  for (const [key, label] of [['deadline', 'deadline'], ['refundBy', 'refund cut-off']]) {
    values[key] = cleanDay(body[key]);
    if (text(body[key]) && !values[key]) return { error: `Enter a real date for the ${label}.` };
  }
  const fee = text(body.feePaid).replace(/[₹,\s]/g, '');
  if (fee && !/^\d{1,8}$/.test(fee)) return { error: 'Enter the fee paid as a whole number of rupees.' };
  values.feePaid = fee ? Number(fee) : '';
  return { values };
}

// Alerts, most urgent first. Nothing here promises a refund: the college's own rule decides.
function atRisk(applications, today = todayIn()) {
  const alerts = [];
  const open = applications.filter((item) => !CLOSED.includes(statusOf(item)));
  const add = (item, days, message) => alerts.push({ college: item.collegeName, id: String(item._id), days, message });
  for (const item of open) {
    if (item.deadline) {
      const days = daysUntil(item.deadline, today);
      if (days < 0) add(item, days, `The deadline you saved passed ${inWords(days)} (${show(item.deadline)}). Update it if this is done.`);
      else if (days <= SOON) add(item, days, `Deadline ${inWords(days)} (${show(item.deadline)})${item.nextStep ? `: ${item.nextStep}` : '.'}`);
    }
  }
  const paid = applications.filter((item) => item.feePaid > 0 && !['joined', 'withdrawn'].includes(statusOf(item)));
  for (const item of paid) {
    if (!item.refundBy) {
      add(item, 30, `${rupees(item.feePaid)} paid and no refund cut-off saved. Find it on the college’s refund page.`);
      continue;
    }
    const days = daysUntil(item.refundBy, today);
    if (days < 0) add(item, days, `The refund cut-off for ${rupees(item.feePaid)} passed on ${show(item.refundBy)}. Ask the college before you withdraw.`);
    else if (days <= SOON) add(item, days, `Withdraw ${days === 0 ? 'today' : `by ${show(item.refundBy)}`} if you will not join: ${rupees(item.feePaid)} is at stake.`);
  }
  const held = applications.filter((item) => HOLDING.includes(statusOf(item)));
  if (held.length > 1) {
    alerts.push({ college: held.map((item) => item.collegeName).join(', '), days: 0, message: `You hold ${held.length} seats. Choose one and withdraw the others before their refund cut-offs.` });
  }
  return { alerts: alerts.sort((a, b) => a.days - b.days), paidTotal: paid.reduce((sum, item) => sum + item.feePaid, 0) };
}

module.exports = { cleanDetails, atRisk, statusOf, hasApplied, rupees, CLOSED };
