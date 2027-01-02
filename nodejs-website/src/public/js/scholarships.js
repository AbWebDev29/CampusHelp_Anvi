// Scholarship rules, used by the page (browser) and the tests (server). Answers never leave the browser.
// Each rule gives true, false or null (not enough information). Amounts and limits are from each scheme's guidelines
// on scholarships.gov.in, read on 1 January 2027. "window" is the last one seen; 2027 windows are not announced.
(function () {
  'use strict';

  const G = 'https://scholarships.gov.in/public/schemeGuidelines/';
  const NORTH_EAST = ['Arunachal Pradesh', 'Assam', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Sikkim', 'Tripura'];

  // a = answers. income is the top of the chosen band, in lakh rupees.
  const oneOf = (key, list, text) => ({ text, test: (a) => (a[key] ? list.includes(a[key]) : null) });
  const yes = (key, text) => ({ text, test: (a) => (a[key] ? a[key] === 'yes' : null) });
  const income = (limit) => ({ text: `Family income up to ₹${limit} lakh a year`, test: (a) => (a.income ? Number(a.income) <= limit : null) });
  const noOther = { text: 'No other scholarship or fee waiver', test: (a) => (a.otherAid ? a.otherAid === 'no' : null) };
  const firstYear = yes('firstYear', 'Starting the first year of a degree');
  const aicte = { text: 'An AICTE-approved college', test: (a) => (a.college === 'aicte' ? true : null) };
  const notified = { text: 'A college on the scheme’s own list', test: (a) => (a.college === 'central' ? true : null) };

  const schemes = [
    { id: 'pmusp', name: 'PM-USP Central Sector Scholarship', amount: '₹12,000 a year for three years, then ₹20,000', guide: `${G}CSSS_GUIDLINES_07022024_updated.pdf`, window: '2 June to 31 December 2026',
      rules: [income(4.5), yes('top20', 'Top 20% of your board in Class 12'), noOther] },
    { id: 'pragati', name: 'AICTE Pragati, for girls', amount: '₹50,000 a year', guide: `${G}AICTE/AICTE_2010_G.pdf`, window: '1 June to 31 December 2026',
      rules: [oneOf('gender', ['Female'], 'Girls only, two in a family'), income(8), firstYear, aicte, noOther] },
    { id: 'saksham', name: 'AICTE Saksham, for students with a disability', amount: '₹50,000 a year', guide: `${G}AICTE/AICTE_2012_G.pdf`, window: '1 June to 31 December 2026',
      rules: [yes('disability', 'Disability of 40% or more'), income(8), firstYear, aicte, noOther] },
    { id: 'swanath', name: 'AICTE Swanath', amount: '₹50,000 a year', guide: `${G}AICTE/AICTE_3039_G.pdf`, window: '1 June to 31 December 2026',
      rules: [yes('hardship', 'Orphan, a parent lost to Covid-19, a parent killed in action, or a parent critically ill'), income(8), aicte, noOther] },
    { id: 'obc-top', name: 'Top Class Education for OBC, EBC and DNT students', amount: 'Tuition, ₹3,000 a month, books and a laptop grant', guide: `${G}ApprovedmodifieddraftofTopClassCollege.pdf`, window: '1 June to 11 December 2026',
      rules: [{ text: 'OBC, economically backward (EBC) or DNT', test: (a) => (!a.category || ['General', 'EWS'].includes(a.category) ? null : a.category === 'OBC-NCL') }, income(2.5), notified] },
    { id: 'sc-top', name: 'Top Class Education for SC students', amount: 'Tuition, and ₹86,000 in the first year', guide: `${G}Top_Class_Education_Scheme_2018.pdf`, window: '1 June to 11 December 2026',
      rules: [oneOf('category', ['SC'], 'SC students'), income(8), firstYear, notified, noOther] },
    { id: 'st-top', name: 'National Scholarship for ST students', amount: 'Tuition, ₹3,000 a month, books and a computer grant', guide: `${G}tribalfellowshipguideline.pdf`, window: '1 June to 31 December 2026',
      rules: [oneOf('category', ['ST'], 'ST students'), income(6), notified, noOther] },
    { id: 'pwd-top', name: 'Top Class Education for students with disabilities', amount: 'Tuition up to ₹1.9 lakh a year, a monthly allowance and a laptop grant', guide: `${G}DEPDGuidelines_1.pdf`, window: '1 June to 31 December 2026',
      rules: [yes('disability', 'Disability of 40% or more'), income(8), notified] },
    { id: 'pwd-post', name: 'Post-Matric Scholarship for students with disabilities', amount: 'Tuition up to ₹1.4 lakh a year and a monthly allowance', guide: `${G}DEPDGuidelines_1.pdf`, window: '25 July to 31 December 2026',
      rules: [yes('disability', 'Disability of 40% or more'), income(2.5)] },
    { id: 'ishan', name: 'Ishan Uday, for the North East', amount: '₹8,000 a month for 10 months a year', guide: `${G}Guidelines_ISHAN%20UDAY_2324.pdf`, window: '16 September to 31 December 2026',
      rules: [oneOf('state', NORTH_EAST, 'Domicile and Class 12 in a North Eastern state'), income(4.5), firstYear, noOther] },
    { id: 'jk', name: 'PM-USP Special Scholarship for Jammu, Kashmir and Ladakh', amount: 'Fees up to ₹1.25 lakh a year for engineering, and a living allowance', guide: `${G}AICTE/PM_USPY(SSSJKL)SchemeSpecifications.pdf`, window: '22 October to 31 December 2026',
      rules: [oneOf('state', ['Jammu and Kashmir', 'Ladakh'], 'Domicile and Class 12 in Jammu and Kashmir or Ladakh'), income(8)] }
  ];

  // likely: every rule met. maybe: none failed, some unknown. no: at least one failed.
  function match(answers) {
    return schemes.map((scheme) => {
      const checks = scheme.rules.map((rule) => ({ text: rule.text, met: rule.test(answers) }));
      const result = checks.some((check) => check.met === false) ? 'no' : checks.every((check) => check.met) ? 'likely' : 'maybe';
      return { ...scheme, checks, result };
    });
  }

  if (typeof module !== 'undefined') { module.exports = { schemes, match }; return; }

  const form = document.getElementById('matcher');
  const list = document.getElementById('matches');
  const count = document.getElementById('matchCount');
  const LABEL = { likely: 'Likely, check', maybe: 'Possible', no: 'Does not fit' };
  const MARK = { true: '✓', false: '✗', null: '?' };
  const make = (tag, text, className) => Object.assign(document.createElement(tag), { textContent: text || '', className: className || '' });

  function draw() {
    const found = match(Object.fromEntries(new FormData(form)));
    const order = ['likely', 'maybe', 'no'];
    found.sort((a, b) => order.indexOf(a.result) - order.indexOf(b.result));
    list.replaceChildren(...found.map((scheme) => {
      const item = make('li', '', `card ${scheme.result}`);
      const rules = make('ul', '', 'checks');
      scheme.checks.forEach((check) => rules.append(make('li', `${MARK[check.met]} ${check.text}`)));
      const link = make('a', 'Official guidelines');
      Object.assign(link, { href: scheme.guide, target: '_blank', rel: 'noopener noreferrer' });
      item.append(make('span', LABEL[scheme.result], 'stamp'), make('h3', scheme.name), make('p', scheme.amount), rules, make('p', `Last window: ${scheme.window}`, 'note'), link);
      return item;
    }));
    const likely = found.filter((scheme) => scheme.result === 'likely').length;
    const maybe = found.filter((scheme) => scheme.result === 'maybe').length;
    count.textContent = `${likely} likely, ${maybe} possible, of ${found.length}`;
  }
  form.addEventListener('change', draw);
  form.addEventListener('reset', () => setTimeout(draw));
  draw();
})();
