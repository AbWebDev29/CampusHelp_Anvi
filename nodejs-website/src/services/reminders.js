// Browser notifications 7, 3, 1 and 0 days before a deadline. The free server sleeps when idle, so each run also
// catches up: a deadline gets the reminder for the nearest step it has reached, once.
const webpush = require('web-push');
const Plan = require('../models/plan');
const Setting = require('../models/setting');
const Application = require('../models/application');
const { getProfile } = require('./profile');
const { eventsFor } = require('./calendar');
const { todayIn, daysUntil, inWords } = require('./dates');

const STEPS = [0, 1, 3, 7];
// The browser makers' own push services. The address comes from the visitor, so nothing else may be called.
const SERVICES = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];

function cleanSubscription(body) {
  const { endpoint, keys } = body || {};
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !keys) return null;
  let url;
  try { url = new URL(endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || url.port || !SERVICES.some((service) => service.test(url.hostname))) return null;
  if (![keys.p256dh, keys.auth].every((key) => typeof key === 'string' && /^[\w-]{10,200}=*$/.test(key))) return null;
  return { endpoint: url.href, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

// Made once and kept in the database. New keys would cut off everyone who already turned reminders on.
async function vapidKeys() {
  const saved = await Setting.findById('vapid').lean();
  if (saved) return saved.value;
  await Setting.updateOne({ _id: 'vapid' }, { $setOnInsert: { value: webpush.generateVAPIDKeys() } }, { upsert: true }).catch((err) => { if (err.code !== 11000) throw err; });
  return (await Setting.findById('vapid').lean()).value;
}

// Deadlines that have reached a step not yet sent: [{ key, event, days }].
function dueReminders(events, sent, today = todayIn()) {
  return events.filter((event) => event.deadline).flatMap((event) => {
    const days = daysUntil(event.day, today);
    const step = days < 0 ? undefined : STEPS.find((item) => days <= item);
    const key = `${event.key}@${step}`;
    return step === undefined || sent.includes(key) ? [] : [{ key, event, days }];
  });
}

function message(due) {
  const [first, ...others] = [...due].sort((a, b) => a.days - b.days);
  return { title: `${first.event.title} ${inWords(first.days)}`, body: others.length ? `And ${others.length} more. Open your deadlines.` : first.event.note || 'Open your deadlines.', url: '/deadlines' };
}

async function remind(plan, options, today) {
  const [applications, profile] = await Promise.all([Application.find({ user: plan.user }).lean(), getProfile(plan.user)]);
  const due = dueReminders(eventsFor({ plan, applications, category: profile && profile.category }), plan.sent || [], today);
  if (!due.length) return 0;
  const keys = due.map((item) => item.key);
  // Claimed before sending, so two runs at once cannot both send
  const claimed = await Plan.updateOne({ _id: plan._id, sent: { $nin: keys } }, { $push: { sent: { $each: keys, $slice: -300 } } });
  if (!claimed.modifiedCount) return 0;
  const payload = JSON.stringify(message(due));
  const results = await Promise.all(plan.push.map((subscription) => webpush.sendNotification(subscription, payload, options)
    .then(() => 'sent', (err) => ([404, 410].includes(err.statusCode) ? subscription.endpoint : 'failed'))));
  const gone = results.filter((result) => result.startsWith('https:'));
  if (gone.length) await Plan.updateOne({ _id: plan._id }, { $pull: { push: { endpoint: { $in: gone } } } });
  if (!results.includes('sent') && results.includes('failed')) await Plan.updateOne({ _id: plan._id }, { $pullAll: { sent: keys } }); // try again next time
  return results.filter((result) => result === 'sent').length;
}

async function sendReminders(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(now));
  if (hour < 8 || hour > 20) return 0; // no notifications at night
  const keys = await vapidKeys();
  const site = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'https://campushelp-anvi.onrender.com';
  const options = { TTL: 24 * 60 * 60, timeout: 10000, vapidDetails: { subject: site, publicKey: keys.publicKey, privateKey: keys.privateKey } };
  let count = 0;
  for await (const plan of Plan.find({ 'push.0': { $exists: true } }).lean().cursor()) {
    try {
      count += await remind(plan, options, todayIn(now));
    } catch (err) {
      console.error('A reminder failed:', err.message);
    }
  }
  return count;
}

function startReminders() {
  const tick = () => sendReminders()
    .then((count) => count && console.log(`${count} deadline reminders sent`))
    .catch((err) => console.error('Sending reminders failed:', err.message));
  setTimeout(tick, 20000).unref();
  setInterval(tick, 60 * 60 * 1000).unref();
}

module.exports = { cleanSubscription, vapidKeys, dueReminders, message, sendReminders, startReminders };
