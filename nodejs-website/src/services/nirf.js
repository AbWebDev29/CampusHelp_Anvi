// Reads NIRF's public Engineering ranking page. It gives rank and score only: the per-college
// PDFs (students, placements, salary) refuse automated requests, so those are updated by hand.
const rankingUrl = (year) => `https://www.nirfindia.org/Rankings/${year}/EngineeringRanking.html`;

function parseRanking(html) {
  const found = {};
  // Each college is one row: id, name (with a nested score table), city, state, score, rank.
  const rows = html.split(/<tr><td>(?=IR-E-)/).slice(1);
  for (const row of rows) {
    const id = row.match(/^(IR-E-[A-Z]-\d+)</);
    const tail = row.match(/<\/div><\/td><td>[^<]*<\/td><td>[^<]*<\/td><td>(\d+(?:\.\d+)?)<\/td><td>(\d+)<\/td><\/tr>/);
    if (id && tail) found[id[1]] = { score: Number(tail[1]), rank: tail[2] };
  }
  return found;
}

// Newest published year, looking no further back than the year the built-in figures come from.
async function fetchLatestRanking({ now = new Date(), oldest = 2025, fetchFn = fetch } = {}) {
  for (let year = now.getFullYear(); year >= oldest; year -= 1) {
    const response = await fetchFn(rankingUrl(year), {
      headers: { 'user-agent': 'CampusHelp college data updater' },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) continue;
    const colleges = parseRanking(await response.text());
    // A partial parse means the page layout changed: keep the old figures.
    if (Object.keys(colleges).length >= 80) return { year, url: rankingUrl(year), colleges };
  }
  throw new Error('No readable NIRF Engineering ranking page');
}

module.exports = { parseRanking, fetchLatestRanking };
