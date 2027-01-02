// Matches a form's fields to profile details by their labels and fills the empty ones.
// It never touches passwords, files, hidden fields, consent boxes or the submit button.
(function (root) {
  'use strict';

  // First match wins, so the parent and school rules come before the plain ones.
  const RULES = [
    ...[1, 2, 3, 4, 5, 6, 7].map((n) => [`subject${n}`, new RegExp(`^subject ?${n}( name)?$`)]),
    ['fatherEmail', /father.*(e ?mail)/],
    ['motherEmail', /mother.*(e ?mail)/],
    ['fatherMobileNumber', /father.*(mobile|phone|contact)/],
    ['motherMobileNumber', /mother.*(mobile|phone|contact)/],
    ['fathersName', /^(?!.*(occupation|income|qualification|designation)).*father.*name|^father s?$/],
    ['mothersName', /^(?!.*(occupation|income|qualification|designation)).*mother.*name|^mother s?$/],
    [null, /father|mother|parent|guardian/],
    ['year12', /(12|xii|senior secondary|intermediate|hsc).*(year)|year.*(passing|pass).*(12|xii)/],
    ['year10', /(10|\bx\b|matric|ssc|secondary).*(year)|year.*(passing|pass).*(10|\bx\b)/],
    ['school12', /(12|xii|senior secondary|intermediate|hsc).*(school|college|institut)|(school|institut).*(12|xii)/],
    ['school10', /(10|\bx\b|matric|ssc).*(school|institut)|(school|institut).*(10|\bx\b)/],
    ['seniorSecondaryPercentage', /(12|xii|senior secondary|intermediate|hsc).*(percent|marks|%)/],
    ['secondaryPercentage', /(10|\bx\b|matric|ssc|\bsecondary).*(percent|marks|%)/],
    ['jeeMainPercentile', /jee.*percentile/],
    ['jeeMainRank', /jee.*rank/],
    ['boardOfEducation', /\bboard\b/],
    ['adharNumber', /aa?dh?a?ar/],
    ['emailId', /e ?mail/],
    ['mobileNumber', /mobile|phone|contact (no|number)/],
    ['dateOfBirth', /date of birth|\bdob\b|birth ?date|\bbday\b/],
    ['gender', /gender|\bsex\b/],
    ['category', /^(social |caste |reservation |student )?category( |$)|\bcaste\b/],
    ['pincode', /pin ?code|postal|zip/],
    ['state', /\bstate\b|address level1/],
    [null, /(exam|test|birth|prefer).*(city|town)|(city|town).*(prefer|of birth)/],
    ['city', /address level2|\bcity\b|\btown\b/],
    ['address', /address ?line ?1|^street( name)?$|house (and )?(street|no|number)/],
    ['area', /address ?line ?2|locality|^area( name)?$|colony/],
    ['fullAddress', /address/],
    ['age', /(^| )age( |$)/],
    [null, /user ?name|school|college|exam|bank|nominee|emergency/],
    ['name', /(^| )(full |student |candidate |applicant )?s? ?name( |$)|name of (the )?(student|candidate|applicant)/]
  ];

  const normalise = (text) => String(text || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();

  // Each description of the field is tried on its own, most trustworthy first.
  function keyFor(descriptions) {
    for (const description of descriptions.map(normalise).filter(Boolean)) {
      const rule = RULES.find(([, pattern]) => pattern.test(description));
      if (rule) return rule[0];
    }
    return null;
  }

  const FIELD = 'input:not([type=hidden]), select, textarea';

  // Many forms put the question in the previous table cell or element without linking it to the field.
  function nearby(element) {
    const cell = element.closest('td, th');
    const holder = cell || element.parentElement;
    if (!holder || (element.type !== 'radio' && holder.querySelectorAll(FIELD).length > 1)) return '';
    const before = (!cell && element.previousElementSibling) || holder.previousElementSibling;
    if (!before || before.matches(FIELD) || before.querySelector(FIELD)) return '';
    const text = before.textContent.trim();
    return text.length <= 80 ? text : '';
  }

  // A plain text box gets the date the way the form asks for it, or day first as is usual in India.
  function dateText(iso, hints) {
    const [year, month, day] = iso.split('-');
    const [, first, mark, second] = /\b(dd|mm|yyyy)([^a-z0-9]?)(dd|mm)\2(?:yyyy|dd)\b/i.exec(hints.filter(Boolean).join(' | ')) || [null, 'dd', '/', 'mm'];
    const parts = { dd: day, mm: month, yyyy: year };
    const order = [first.toLowerCase(), second.toLowerCase()];
    order.push(['dd', 'mm', 'yyyy'].find((part) => !order.includes(part)));
    return order.map((part) => parts[part]).join(mark);
  }

  const describe = (element) => [
    Array.from(element.labels || []).map((label) => label.textContent).join(' '),
    element.getAttribute('aria-label'),
    nearby(element),
    element.getAttribute('placeholder'),
    element.getAttribute('autocomplete'),
    element.getAttribute('name'),
    element.id
  ];

  const same = (a, b) => normalise(a) === normalise(b);

  function set(element, value) {
    if (element.tagName === 'SELECT') {
      const option = Array.from(element.options).find((item) => same(item.textContent, value) || same(item.value, value));
      if (!option || element.selectedIndex > 0) return false;
      element.value = option.value;
    } else if (element.type === 'radio') {
      const label = Array.from(element.labels || []).map((item) => item.textContent).join(' ');
      if (element.checked || !(same(label, value) || same(element.value, value))) return false;
      element.click(); // frameworks such as React listen for the click
    } else {
      if (element.value || element.disabled || element.readOnly) return false;
      if (element.maxLength > 0 && String(value).length > element.maxLength) return false;
      element.value = value;
      if (!element.value) return false; // the field refused the format
    }
    ['input', 'change'].forEach((type) => element.dispatchEvent(new Event(type, { bubbles: true })));
    element.style.outline = '3px solid #1b7f3b';
    return true;
  }

  function fill(profile, doc = root.document) {
    const details = { ...profile, fullAddress: [profile.address, profile.area, profile.city].filter(Boolean).join(', ') };
    let filled = 0;
    doc.querySelectorAll('input, select, textarea').forEach((element) => {
      if (['password', 'file', 'hidden', 'submit', 'button', 'checkbox', 'search'].includes(element.type) || !element.getClientRects().length) return;
      // A radio button's own label says "Female", so the question is in its name or its group's legend.
      const legend = element.type === 'radio' && element.closest('fieldset') && element.closest('fieldset').querySelector('legend');
      const hints = element.type === 'radio' ? [legend && legend.textContent, nearby(element), element.name] : describe(element);
      const key = keyFor(hints);
      if (!key || !details[key]) return;
      const value = key === 'dateOfBirth' && element.type === 'text' ? dateText(details[key], hints) : details[key];
      if (set(element, value)) filled += 1;
    });
    return filled;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { keyFor, dateText };
  else root.campusHelpFill = (profile) => fill(profile);
})(typeof window === 'undefined' ? globalThis : window);
