// JoSAA closing ranks: search, and likely / borderline / unlikely against the last three years.
// data/cutoffs.json is made by scripts/import-cutoffs.js and is not in git: JoSAA asks for permission before
// its material is republished. Without the file the page points to JoSAA's own tool.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '../data/cutoffs.json');
const CATEGORIES = { General: 'OPEN', EWS: 'EWS', 'OBC-NCL': 'OBC-NCL', SC: 'SC', ST: 'ST' };
const MARGIN = 0.1; // how far outside the yearly range still counts as borderline
// Union territories whose home-state institute we have not confirmed: both pools are shown.
const UNSURE = ['Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Ladakh', 'Lakshadweep'];
const SPECIAL = { GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh', AP: 'Andhra Pradesh' };
const QUOTA_NAMES = { AI: 'All India', HS: 'Home state', OS: 'Other state', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh', AP: 'Andhra Pradesh' };

// The state of each institute that has a home-state pool. Order matters: the first match wins.
const HOME = [
  [/silchar|assam/i, 'Assam'], [/patna/i, 'Bihar'], [/deoghar|mesra|jamshedpur/i, 'Jharkhand'], [/jalandhar/i, 'Punjab'], [/malda|durgapur|shibpur/i, 'West Bengal'],
  [/bhubaneswar|rourkela/i, 'Odisha'], [/kashmir|srinagar/i, 'Jammu and Kashmir'], [/jaipur/i, 'Rajasthan'], [/bhopal/i, 'Madhya Pradesh'], [/allahabad/i, 'Uttar Pradesh'],
  [/agartala/i, 'Tripura'], [/arunachal/i, 'Arunachal Pradesh'], [/calicut/i, 'Kerala'], [/technology,? delhi/i, 'Delhi'], [/technology goa/i, 'Goa'], [/hamirpur/i, 'Himachal Pradesh'],
  [/surathkal/i, 'Karnataka'], [/meghalaya/i, 'Meghalaya'], [/nagaland/i, 'Nagaland'], [/puducherry/i, 'Puducherry'], [/raipur/i, 'Chhattisgarh'], [/sikkim/i, 'Sikkim'],
  [/andhra pradesh/i, 'Andhra Pradesh'], [/kurukshetra/i, 'Haryana'], [/manipur/i, 'Manipur'], [/mizoram/i, 'Mizoram'], [/tiruchirappalli/i, 'Tamil Nadu'],
  [/uttarakhand/i, 'Uttarakhand'], [/warangal/i, 'Telangana'], [/surat$/i, 'Gujarat'], [/nagpur/i, 'Maharashtra'], [/punjab engineering college/i, 'Chandigarh']
];
const homeOf = (institute) => (HOME.find(([pattern]) => pattern.test(institute)) || [])[1];

let loaded;
function load() {
  if (loaded === undefined) {
    try {
      loaded = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') console.error('data/cutoffs.json could not be read:', err.message);
      loaded = null;
    }
  }
  return loaded;
}

// Can this student use the pool? Without a known state, every pool is listed with its name.
function poolOpen(quota, institute, state) {
  if (quota === 'AI' || !state) return true;
  if (SPECIAL[quota]) return SPECIAL[quota] === state;
  const home = homeOf(institute);
  if (!home || UNSURE.includes(state)) return true;
  return (home === state) === (quota === 'HS');
}

// closes: final closing ranks of past years. Likely: better than every year with a margin. Unlikely: worse than every year with a margin.
function band(rank, closes) {
  const known = closes.filter(Boolean);
  if (!known.length) return 'borderline';
  if (rank <= Math.min(...known) * (1 - MARGIN)) return known.length > 1 ? 'likely' : 'borderline';
  return rank <= Math.max(...known) * (1 + MARGIN) ? 'borderline' : 'unlikely';
}

const ORDER = { borderline: 0, likely: 1, unlikely: 2 };

// query: { system: 'iit' | 'nit', category, pwd, female, state, text, round, rank }
function search(data, query, limit = 100) {
  const seat = `${CATEGORIES[query.category] || 'OPEN'}${query.pwd ? ' (PwD)' : ''}`;
  const words = (query.text || '').toLowerCase().split(/\s+/).filter(Boolean);
  const round = Math.min(Math.max(Number(query.round) || data.rounds, 1), data.rounds);
  const rank = Number(query.rank) || 0;
  const found = [];
  for (const [i, p, q, s, female, closes, earlier] of data.rows) {
    const institute = data.institutes[i];
    const iit = institute.startsWith('Indian Institute of Technology');
    if (iit !== (query.system === 'iit') || data.seats[s] !== seat) continue;
    if (female && !query.female) continue;
    if (!closes[round - 1] || !poolOpen(data.quotas[q], institute, query.state)) continue;
    const program = data.programs[p];
    if (words.length && !words.every((word) => `${institute} ${program}`.toLowerCase().includes(word))) continue;
    found.push({
      institute, program, quota: QUOTA_NAMES[data.quotas[q]] || data.quotas[q], pool: female ? 'Female-only' : 'Gender-neutral',
      close: closes[round - 1], final: closes[data.rounds - 1], earlier,
      band: rank ? band(rank, [closes[data.rounds - 1], ...earlier]) : null
    });
  }
  found.sort((a, b) => (rank ? ORDER[a.band] - ORDER[b.band] : 0) || a.close - b.close);
  const counts = { likely: 0, borderline: 0, unlikely: 0 };
  if (rank) found.forEach((row) => { counts[row.band] += 1; });
  // With a rank, show some of each useful group instead of one long list of the first
  const rows = rank ? ['borderline', 'likely'].flatMap((name) => found.filter((row) => row.band === name).slice(0, limit / 2)) : found.slice(0, limit);
  return { rows, total: found.length, counts, round, rank };
}

module.exports = { load, search, band, poolOpen, homeOf, CATEGORIES, QUOTA_NAMES, MARGIN, FILE };
