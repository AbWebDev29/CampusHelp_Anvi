const test = require('node:test');
const assert = require('node:assert');
const { costOf, clashes } = require('../src/services/shortlist');
const { summary } = require('../src/controllers/shareController');
const { language, switchTo } = require('../src/services/language');

test('form fees follow gender and category, and unknown fees are listed, not guessed', () => {
  const general = costOf(['jee-main', 'jee-advanced', 'viteee'], { gender: 'Male', category: 'General' });
  assert.equal(general.total, 1000 + 1450);
  assert.deepEqual(general.unknown, ['JEE Advanced']);
  assert.equal(costOf(['jee-main'], { gender: 'Male', category: 'OBC-NCL' }).total, 900);
  assert.equal(costOf(['jee-main', 'bitsat'], { gender: 'Female', category: 'General' }).total, 800 + 3100);
  assert.equal(costOf(['jee-main'], { gender: 'Male', category: 'SC' }).total, 500);
});

test('clashes are between different exams only', () => {
  assert.equal(clashes(['jee-main']).length, 0);
  const pairs = clashes(['bitsat', 'srmjeee', 'aeee']).map((item) => `${item.first.id} ${item.second.id}`);
  assert.ok(pairs.includes('srm1-exam aeee-exam'));
  assert.ok(!pairs.includes('bits1-exam srm1-exam') && !pairs.includes('srm1-exam bits1-exam'));
  assert.equal(clashes(['comedk', 'jee-advanced']).length, 0);
});

test('the parent page leaves out IDs, notes and the student’s own dates', () => {
  const data = summary({
    plan: { exams: [], events: [{ _id: 'e1', title: 'SECRET-EVENT', day: '2027-06-01' }], done: ['ten'] },
    applications: [{ _id: '1', collegeName: 'A', applicationId: 'SECRET-ID', status: 'applied', deadline: '2027-03-01', nextStep: 'SECRET-STEP', feePaid: 1000 }]
  }, '2027-01-02');
  assert.ok(!JSON.stringify(data).includes('SECRET'));
  assert.equal(data.applications[0].feePaid, '₹1,000');
  assert.equal(data.ready, 1);
});

test('language is remembered, and switching never leaves the site', () => {
  const res = { locals: {}, cookie(name, value) { this.set = value; }, redirect(url) { this.to = url; } };
  language({ query: {}, headers: { cookie: 'a=1; lang=hi' } }, res, () => {});
  assert.equal(res.locals.hi, true);
  language({ query: { lang: 'xx' }, headers: {} }, res, () => {});
  assert.equal(res.locals.hi, false);
  const from = (referer) => { switchTo({ params: { code: 'hi' }, get: (name) => (name === 'host' ? 'campus.test' : referer) }, res); return res.to; };
  assert.equal(from('https://campus.test/guides'), '/guides');
  assert.equal(from('https://campus.test//evil.example'), '/guides');
  assert.equal(from('https://evil.example/x'), '/guides');
});
