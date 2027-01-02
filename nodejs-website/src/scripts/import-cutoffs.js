// Makes data/cutoffs.json from a CSV of JoSAA opening and closing ranks:
//   npm run import:cutoffs -- path/to/ranks.csv
// Columns: year, round, institute, academic program name, quota, seat type, gender, opening rank, closing rank.
// Every round of the newest year is kept, and the last round of the two years before it.
// It then checks the likely / borderline / unlikely bands on the newest year, using only the three years before it.
const fs = require('fs');
const { band, FILE } = require('../services/cutoffs');

function parseLine(line) {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => (quoted === undefined ? plain : quoted.replace(/""/g, '"')).trim());
}

function readRows(file) {
  const [head, ...lines] = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const names = parseLine(head);
  const at = (name) => { const i = names.indexOf(name); if (i < 0) throw new Error(`Column "${name}" is missing`); return i; };
  const columns = ['year', 'round', 'institute', 'academic program name', 'quota', 'seat type', 'gender', 'closing rank'].map(at);
  let skipped = 0;
  const rows = [];
  for (const line of lines) {
    const cells = parseLine(line);
    const [year, round, institute, program, quota, seat, gender, close] = columns.map((i) => cells[i]);
    // A rank ending in P is from the preparatory list and cannot be compared with the others
    // Architecture and planning have their own exam paper and rank list
    if (/architecture|planning/i.test(program)) continue;
    if (!institute || !quota || !seat || !gender || !/^\d+(\.0)?$/.test(close)) { skipped += 1; continue; }
    rows.push({ year: Number(year), round: Number(round), institute, program, quota, seat, female: /^female/i.test(gender) ? 1 : 0, close: Number(close) });
  }
  return { rows, skipped };
}

const keyOf = (row) => [row.institute, row.program, row.quota, row.seat, row.female].join('|').toLowerCase().replace(/[^a-z0-9|()]/g, '');

function finals(rows, year) {
  const ofYear = rows.filter((row) => row.year === year);
  const last = ofYear.reduce((max, row) => Math.max(max, row.round), 0);
  return new Map(ofYear.filter((row) => row.round === last).map((row) => [keyOf(row), row.close]));
}

function build(rows) {
  const years = [...new Set(rows.map((row) => row.year))].sort((a, b) => b - a).slice(0, 3);
  const newest = rows.filter((row) => row.year === years[0]);
  const rounds = newest.reduce((max, row) => Math.max(max, row.round), 0);
  const earlier = years.slice(1).map((year) => finals(rows, year));
  const lists = { institutes: [], programs: [], quotas: [], seats: [] };
  const index = (list, value) => { const i = list.indexOf(value); return i < 0 ? list.push(value) - 1 : i; };
  const merged = new Map();
  for (const row of newest) {
    const key = keyOf(row);
    if (!merged.has(key)) {
      merged.set(key, [index(lists.institutes, row.institute), index(lists.programs, row.program), index(lists.quotas, row.quota), index(lists.seats, row.seat), row.female, Array(rounds).fill(0), earlier.map((map) => map.get(key) || 0)]);
    }
    merged.get(key)[5][row.round - 1] = row.close;
  }
  return { years, rounds, ...lists, rows: [...merged.values()] };
}

// For each seat, try ranks around the newest closing rank range and see how often each band was really open.
function backtest(rows) {
  const years = [...new Set(rows.map((row) => row.year))].sort((a, b) => b - a);
  if (years.length < 4) return null;
  const actual = finals(rows, years[0]);
  const past = years.slice(1, 4).map((year) => finals(rows, year));
  const tally = { likely: [0, 0], borderline: [0, 0], unlikely: [0, 0] };
  for (const [key, close] of actual) {
    const closes = past.map((map) => map.get(key)).filter(Boolean);
    if (closes.length < 2) continue;
    const middle = closes.reduce((sum, value) => sum + value, 0) / closes.length;
    for (let factor = 0.5; factor <= 1.5; factor += 0.05) {
      const rank = Math.max(1, Math.round(middle * factor));
      const count = tally[band(rank, closes)];
      count[1] += 1;
      if (rank <= close) count[0] += 1;
    }
  }
  return { year: years[0], from: years.slice(1, 4), open: Object.fromEntries(Object.entries(tally).map(([name, [open, all]]) => [name, all ? Math.round(open / all * 100) : null])) };
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('Give the CSV file: npm run import:cutoffs -- ranks.csv'); process.exit(1); }
  const { rows, skipped } = readRows(file);
  const data = { ...build(rows), backtest: backtest(rows) };
  fs.writeFileSync(FILE, JSON.stringify(data));
  console.log(`${data.rows.length} seats from ${data.years.join(', ')} saved; ${skipped} rows skipped`);
  console.log('Check on', JSON.stringify(data.backtest));
}

module.exports = { parseLine, readRows, build, backtest };
