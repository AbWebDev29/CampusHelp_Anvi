const test = require('node:test');
const assert = require('node:assert');
const { isDue } = require('../src/services/schedule');
const { parseRanking } = require('../src/services/nirf');
const { validate } = require('../src/services/admissions');
const { cleanHistory, redact } = require('../src/services/anvi');
const { mergeColleges, builtInAdmissions } = require('../src/services/collegeStore');
const { allow } = require('../src/controllers/anviController');

const daysAgo = (now, days) => new Date(now - days * 86400000);

test('weekly from October to June, quarterly from July to September', () => {
  for (const month of ['10', '12', '01', '06']) {
    const now = new Date(`2027-${month}-15T12:00:00+05:30`);
    assert.equal(isDue(daysAgo(now, 8), now), true, month);
    assert.equal(isDue(daysAgo(now, 6), now), false, month);
  }
  const august = new Date('2027-08-15T12:00:00+05:30');
  assert.equal(isDue(daysAgo(august, 60), august), false);
  assert.equal(isDue(daysAgo(august, 92), august), true);
  assert.equal(isDue(null, august), true);
});

test('reads rank and score from a NIRF row', () => {
  const html = '<tbody><tr><td>IR-E-U-0456</td><td>IIT Madras<div><table><tbody><tr><td>95.70</td></tr></tbody></table></div></td><td>Chennai</td><td>Tamil Nadu</td><td>88.72</td><td>1</td></tr></tbody>';
  assert.deepEqual(parseRanking(html), { 'IR-E-U-0456': { score: 88.72, rank: '1' } });
});

test('a newer ranking replaces rank and score and drops colleges that left it', () => {
  const merged = mergeColleges({ year: 2026, colleges: { 'IR-E-U-0456': { rank: '2', score: 80 } } });
  const byId = Object.fromEntries(merged.map((c) => [c.id, c]));
  assert.equal(byId['iit-madras'].rank, '2');
  assert.equal(byId['iit-madras'].rankYear, 2026);
  assert.equal(byId['iit-delhi'].rank, 'Not in the top 100');
  assert.equal(mergeColleges(null).find((c) => c.id === 'iit-delhi').rank, '2');
});

test('admission details are accepted only from the official domain', () => {
  const current = builtInAdmissions.find((row) => row.id === 'vit');
  const input = { found: true, cycle: '2027', route: 'VITEEE 2027', applicationWindow: 'a', examWindow: 'b', status: 'c', sourceUrl: 'https://viteee.vit.ac.in/' };
  assert.equal(validate(input, current, new Date()).cycle, '2027');
  assert.equal(validate({ ...input, sourceUrl: 'https://vit.ac.in.example.com/' }, current, new Date()), null);
  assert.equal(validate({ ...input, sourceUrl: 'javascript:alert(1)' }, current, new Date()), null);
  assert.equal(validate({ ...input, cycle: '2024' }, current, new Date()), null);
  assert.equal(validate({ ...input, found: false }, current, new Date()), null);
});

test('personal numbers are removed and history is checked', () => {
  const out = redact('Aadhaar 1234 5678 9012, call 9876543210, mail a.b@x.com, JEE rank 15000');
  assert.doesNotMatch(out, /1234|98765|a\.b@/);
  assert.match(out, /15000/);
  assert.equal(cleanHistory([{ role: 'assistant', content: 'hi' }]), null);
  assert.equal(cleanHistory([{ role: 'user', content: 'x'.repeat(2001) }]), null);
  assert.equal(cleanHistory([{ role: 'system', content: 'x' }]), null);
  assert.equal(cleanHistory([{ role: 'user', content: 'q' }]).length, 1);
});

test('each student gets 20 questions an hour', () => {
  const now = Date.now();
  for (let i = 0; i < 20; i += 1) assert.equal(allow('a', now), true);
  assert.equal(allow('a', now), false);
  assert.equal(allow('b', now), true);
});

test('Anvi sends the chat to Gemini and reads the reply', async (t) => {
  process.env.GEMINI_API_KEY = 'test-key';
  let sent;
  t.mock.method(global, 'fetch', async (url, options) => {
    sent = { url, ...options, body: JSON.parse(options.body) };
    return Response.json({ candidates: [{ content: { parts: [{ text: 'hidden', thought: true }, { text: 'Hello.' }] } }] });
  });
  const history = [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'yes?' }, { role: 'user', content: 'fees' }];
  const reply = await require('../src/services/anvi').ask({ history, colleges: [], admissions: [] });
  assert.deepEqual(reply, { answer: 'Hello.', sources: [] });
  assert.match(sent.url, /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(sent.headers['x-goog-api-key'], 'test-key');
  assert.deepEqual(sent.body.contents.map((item) => item.role), ['user', 'model', 'user']);
});
