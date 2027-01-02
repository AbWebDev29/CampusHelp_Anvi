const test = require('node:test');
const assert = require('node:assert');
const { todayIn, daysUntil, addDays, cleanDay, inWords } = require('../src/services/dates');
const { cleanDetails, atRisk } = require('../src/services/tracker');
const { eventsFor, toIcs } = require('../src/services/calendar');
const { dueReminders, cleanSubscription, message } = require('../src/services/reminders');
const consent = require('../src/services/consent');
const { band, search, homeOf } = require('../src/services/cutoffs');
const { documentsFor } = require('../src/data/documents');
const { schemes, match } = require('../src/public/js/scholarships');
const counselling = require('../src/data/counselling');

test('days follow India time and reject unreal dates', () => {
  assert.equal(todayIn(new Date('2027-01-01T19:00:00Z')), '2027-01-02');
  assert.equal(daysUntil('2027-03-01', '2027-02-28'), 1);
  assert.equal(addDays('2027-12-31', 1), '2028-01-01');
  assert.equal(cleanDay('2027-02-30'), '');
  assert.equal(cleanDay({ $gt: '' }), '');
  assert.equal(inWords(-1), '1 day ago');
});

test('tracker details are checked and money at risk is flagged', () => {
  assert.equal(cleanDetails({ feePaid: '₹1,25,000' }).values.feePaid, 125000);
  for (const bad of [{ feePaid: '-5' }, { deadline: '2027-13-01' }, { status: 'hacked' }, { nextStep: 'x'.repeat(201) }]) assert.ok(cleanDetails(bad).error);

  const item = (extra) => ({ _id: '1', collegeName: 'A', status: 'accepted', ...extra });
  const { alerts, paidTotal } = atRisk([
    item({ feePaid: 1000, refundBy: '2027-07-10' }),
    item({ _id: '2', collegeName: 'B', feePaid: 2000 }),
    item({ _id: '3', collegeName: 'C', status: 'withdrawn', feePaid: 500, deadline: '2027-07-02' })
  ], '2027-07-01');
  assert.equal(paidTotal, 3000);
  assert.ok(alerts.some((alert) => alert.college === 'A' && /Withdraw by/.test(alert.message)));
  assert.ok(alerts.some((alert) => alert.college === 'B' && /no refund cut-off/.test(alert.message)));
  assert.ok(alerts.some((alert) => /2 seats/.test(alert.message)));
  assert.ok(!alerts.some((alert) => alert.college === 'C'));
});

test('the calendar file is valid, folded and keeps one entry per deadline', () => {
  const application = { _id: 'a1', collegeKey: 'x', collegeName: 'Long; college, name '.repeat(6).trim(), status: 'applied', deadline: '2027-04-10', nextStep: 'Pay\nfee' };
  const ics = (day) => toIcs(eventsFor({ plan: { exams: [], done: [], events: [] }, applications: [{ ...application, deadline: day }] }), new Date('2027-01-01T00:00:00Z'));
  const text = ics('2027-04-10');
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\n') && text.endsWith('END:VCALENDAR\r\n'));
  assert.ok(text.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  assert.match(text, /DTSTART;VALUE=DATE:20270410\r\nDTEND;VALUE=DATE:20270411/);
  const plain = text.replace(/\r\n /g, '');
  assert.ok(plain.includes('Long\\; college\\, name'));
  assert.ok(plain.includes('DESCRIPTION:Pay\\nfee'));
  const uids = (file) => [...file.matchAll(/UID:(\S+)/g)].map((found) => found[1]);
  assert.equal(new Set(uids(text)).size, uids(text).length);
  const common = uids(text).filter((uid) => uids(ics('2027-04-20')).includes(uid));
  assert.equal(common.length, uids(text).length, 'moving a deadline moves the entry');
});

test('each reminder goes out once per step, and only to real push services', () => {
  const event = { key: 'app-1:2027-04-10', title: 'Pay', day: '2027-04-10', deadline: true };
  assert.equal(dueReminders([event], [], '2027-04-01').length, 0);
  const [first] = dueReminders([event], [], '2027-04-04');
  assert.equal(first.key, 'app-1:2027-04-10@7');
  assert.equal(dueReminders([event], [first.key], '2027-04-05').length, 0);
  assert.equal(dueReminders([event], [first.key], '2027-04-08')[0].key, 'app-1:2027-04-10@3');
  assert.equal(dueReminders([event], [], '2027-04-11').length, 0);
  assert.equal(message([first]).title, 'Pay in 6 days');

  const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
  assert.ok(cleanSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys }));
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/x', 'https://evilfcm.googleapis.com.evil.test/x', 'https://push.apple.com.evil.test/']) {
    assert.equal(cleanSubscription({ endpoint, keys }), null);
  }
});

test('under-18s need a parent once the rule is in force', () => {
  assert.equal(consent.ageOn('2009-05-14', '2027-05-13'), 17);
  assert.equal(consent.ageOn('2009-05-13', '2027-05-13'), 18);
  assert.equal(consent.cleanBirth('2026-01-01', '2027-01-01'), '');
  const minor = { births: ['2010-01-01'] };
  assert.equal(consent.decide({ ...minor, today: '2027-05-12' }).blocked, null);
  assert.ok(consent.decide({ ...minor, today: '2027-05-13' }).blocked);
  assert.equal(consent.decide({ ...minor, status: 'given', today: '2027-05-13' }).blocked, null);
  assert.ok(consent.decide({ ...minor, status: 'withdrawn', today: '2027-01-01' }).blocked);
  assert.equal(consent.decide({ births: ['2000-01-01', '2010-01-01'], today: '2027-01-01' }).minor, true, 'the younger date counts');
  assert.ok(consent.decide({ births: [null], today: '2027-05-13' }).blocked);
  assert.ok(consent.cleanAnswer({ parentName: 'A', relationship: 'Mother', agree: 'yes' }).error);
  assert.ok(consent.cleanAnswer({ parentName: 'A', relationship: 'Mother', adult: 'yes', agree: 'yes' }).values);
});

test('a rank is compared with every year and the right seat pool', () => {
  assert.equal(band(900, [1000, 1100, 1200]), 'likely');
  assert.equal(band(901, [1000, 1100, 1200]), 'borderline');
  assert.equal(band(1321, [1000, 1100, 1200]), 'unlikely');
  assert.equal(band(1, [1000]), 'borderline', 'one year is not enough');
  const institute = 'National Institute of Technology, Tiruchirappalli';
  assert.equal(homeOf(institute), 'Tamil Nadu');
  const data = { rounds: 1, institutes: [institute], programs: ['Civil'], quotas: ['HS', 'OS'], seats: ['OPEN', 'SC'],
    rows: [[0, 0, 0, 0, 0, [5000], [5000, 5000]], [0, 0, 1, 0, 0, [4000], [4000, 4000]], [0, 0, 0, 0, 1, [9000], [9000, 9000]], [0, 0, 0, 1, 0, [70], [70, 70]]] };
  const closes = (query) => search(data, { system: 'nit', category: 'General', ...query }).rows.map((row) => row.close);
  assert.deepEqual(closes({ state: 'Tamil Nadu' }), [5000]);
  assert.deepEqual(closes({ state: 'Kerala' }), [4000]);
  assert.deepEqual(closes({ state: 'Tamil Nadu', female: '1' }), [5000, 9000]);
  assert.deepEqual(closes({ state: 'Tamil Nadu', category: 'SC' }), [70]);
  assert.deepEqual(closes({ state: 'Tamil Nadu', rank: '8000' }), []);
});

test('the checklist only hides what surely does not apply', () => {
  const ids = (answers) => documentsFor(answers).map((item) => item.id);
  assert.ok(!ids({ category: 'General' }).some((id) => id.startsWith('cat-')));
  assert.ok(ids({ category: 'OBC-NCL' }).includes('cat-obc') && !ids({ category: 'OBC-NCL' }).includes('cat-ews'));
  assert.ok(ids({}).includes('cat-ews'));
  assert.ok(!ids({}).includes('gap') && ids({ gapYear: true }).includes('gap'));
});

test('scholarship matches never claim more than the answers support', () => {
  assert.ok(schemes.length >= 10 && schemes.length <= 15);
  assert.ok(schemes.every((scheme) => scheme.guide.startsWith('https://') && scheme.rules.length));
  assert.ok(match({}).every((scheme) => scheme.result !== 'likely'));
  assert.ok(match({ income: '99', gender: 'Male', category: 'General', otherAid: 'yes' }).some((scheme) => scheme.result === 'no'));
});

test('every task in the counselling guide has its own tick', () => {
  const tasks = [counselling.BEFORE, ...counselling.ROUNDS.map((round) => round.tasks), counselling.AFTER, counselling.CSAB].flat();
  assert.equal(new Set(tasks.map((task) => task.id)).size, tasks.length);
});
