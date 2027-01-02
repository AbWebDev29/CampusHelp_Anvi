const colleges = require('../public/js/colleges');
const counsellingData = require('../data/counselling');
const { FEES, CHECKED_ON: FEES_CHECKED } = require('../data/fees');
const loans = require('../data/loans');
const { STATES } = require('../profile/fields');
const cutoffData = require('../services/cutoffs');
const { getProfile } = require('../services/profile');
const { rupees } = require('../services/tracker');
const { show } = require('../services/dates');

const number = (value) => (value ? new Intl.NumberFormat('en-IN').format(value) : '–');
const options = (list, selected) => list.map((item) => ({ value: item, selected: item === selected }));
const text = (value) => (typeof value === 'string' ? value.trim().slice(0, 100) : '');
// The pages work without a login, so a profile that cannot be read only means nothing is filled in
const profileOf = (req) => (req.session.user ? getProfile(req.session.user.id).catch(() => null) : null);

const hub = (req, res) => res.render(res.locals.hi ? 'guides-hi' : 'guides', { user: req.session.user });
const counselling = (req, res) => res.render('counselling', { user: req.session.user, ...counsellingData });
const firstMonth = (req, res) => res.render(res.locals.hi ? 'first-30-days-hi' : 'first-30-days', { user: req.session.user });

// Which saved rank fits: reserved seats are filled by category rank, open seats by the common rank.
function savedRank(profile, system, category) {
  const key = system === 'iit' ? 'jeeAdvanced' : 'jeeMain';
  return profile[`${key}${category === 'General' ? '' : 'Category'}Rank`] || '';
}

async function cutoffs(req, res, next) {
  try {
    const data = cutoffData.load();
    const profile = (await profileOf(req)) || {};
    // The form sends "go", so a cleared box stays cleared and is not filled from the profile again
    const asked = req.query.go === '1';
    const query = {
      system: req.query.system === 'iit' ? 'iit' : 'nit',
      category: cutoffData.CATEGORIES[req.query.category] ? req.query.category : profile.category || 'General',
      state: STATES.includes(req.query.state) ? req.query.state : asked ? '' : profile.state12 || '',
      female: asked ? req.query.female === '1' : profile.gender === 'Female',
      pwd: req.query.pwd === '1',
      text: text(req.query.text),
      round: text(req.query.round)
    };
    const rank = text(req.query.rank).replace(/,/g, '');
    query.rank = /^\d{1,7}$/.test(rank) ? rank : asked || query.pwd ? '' : savedRank(profile, query.system, query.category);
    const result = data && cutoffData.search(data, query);
    res.render('cutoffs', {
      user: req.session.user, ready: Boolean(data), query, iit: query.system === 'iit',
      categories: options(Object.keys(cutoffData.CATEGORIES), query.category), states: options(STATES, query.state),
      rounds: data && Array.from({ length: data.rounds }, (_, i) => ({ value: i + 1, selected: i + 1 === result.round })),
      years: data && data.years, isLast: data && result.round === data.rounds, backtest: data && data.backtest,
      total: result && result.total, counts: result && result.rank ? result.counts : null, shown: result && result.rows.length,
      rankName: `${query.system === 'iit' ? 'JEE Advanced' : 'JEE Main'} ${query.pwd ? 'PwD rank in your category' : query.category === 'General' ? 'common rank (CRL)' : 'category rank'}`,
      rows: result && result.rows.map((row) => ({ ...row, program: row.program.replace(/, Bachelor of Technology\)$/, ')'), close: number(row.close), earlier: row.earlier.map(number) }))
    });
  } catch (err) { next(err); }
}

const INCOME = { low: 'Up to ₹1 lakh', mid: '₹1 to 5 lakh', high: 'Above ₹5 lakh' };
const GROUP = { general: 'General, EWS, OBC-NCL', reserved: 'SC, ST, PwD' };
function costs(req, res) {
  res.render('costs', {
    user: req.session.user, checkedOn: show(FEES_CHECKED),
    cards: FEES.map((card) => ({
      ...card, name: colleges.find((college) => college.id === card.id).name,
      rows: card.rows.map((item) => ({ ...item, who: GROUP[item.group], incomeText: item.income ? INCOME[item.income] : 'Any income', fee: rupees(item.amount), total: card.hostel && rupees(item.amount + card.hostel) }))
    }))
  });
}

async function scholarships(req, res, next) {
  try {
    const profile = (await profileOf(req)) || {};
    res.render('scholarships', {
      user: req.session.user, ...loans, checkedOn: show(loans.CHECKED_ON),
      genders: options(['Female', 'Male', 'Other'], profile.gender), categories: options(Object.keys(cutoffData.CATEGORIES), profile.category),
      states: options(STATES, profile.state12),
      colleges: colleges.map((college) => ({ name: college.name, found: !loans.NOT_FOUND.includes(college.id), campus: loans.CAMPUS[college.id] }))
    });
  } catch (err) { next(err); }
}

module.exports = { hub, counselling, firstMonth, cutoffs, costs, scholarships };
