// "Anvi", the college and application assistant.
const { MODEL, getClient, fallback } = require('./claude');

const MAX_TURNS = 12;
const MAX_CHARS = 2000;

const SYSTEM = `You are Anvi, the assistant on CampusHelp, a website where Indian students save their details once, compare engineering colleges, copy their details into application forms and track which colleges they applied to.

Answer questions about colleges, entrance exams, admissions and applications, in plain, short answers. Use the college data below first. Use web search when the question needs something newer or not listed, and prefer official college and exam websites. Never invent a date, cutoff, fee or figure: say you do not know and point to the official site. Dates marked with no "checkedOn" were typed in by hand and may be out of date. Politely decline unrelated topics.

How the site works: "Student profile" saves details; "Workspace" has a Copy button beside each detail and each section; "Apply" on a college shows the details beside that college's site; a CampusHelp extension for Chrome or Edge, downloaded from the Workspace, can fill forms; official links open in split view beside the page; "Compare colleges" compares up to four; "Applications" records each college's application ID.

Never ask for Aadhaar numbers, phone numbers, email addresses, passwords or application IDs, and tell the student not to share them. You cannot see their profile.`;

// Numbers and addresses that identify a person are removed before anything leaves the server.
function redact(text) {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, '[email removed]')
    .replace(/(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g, '[ID number removed]')
    .replace(/(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, '[phone number removed]');
}

// Returns clean alternating turns ending with the student's question, or null.
function cleanHistory(history) {
  if (!Array.isArray(history)) return null;
  const turns = history.slice(-MAX_TURNS);
  while (turns.length && turns[0] && turns[0].role !== 'user') turns.shift();
  const valid = turns.every((turn, i) => turn && turn.role === (i % 2 ? 'assistant' : 'user')
    && typeof turn.content === 'string' && turn.content.trim()
    && (turn.role === 'assistant' || turn.content.length <= MAX_CHARS));
  if (!valid || !turns.length || turns[turns.length - 1].role !== 'user') return null;
  return turns.map((turn) => ({ role: turn.role, content: redact(turn.content.slice(0, 6000)) }));
}

function collegeContext(colleges, admissions) {
  const rows = colleges.map((c) => ({ name: c.name, location: c.location, nirfRank: c.rank, rankYear: c.rankYear, students: c.students, placed2023_24: c.placements, medianSalaryInr: c.salary, website: c.site }));
  return `Colleges (rank from NIRF Engineering; student, placement and salary figures from NIRF 2025):\n${JSON.stringify(rows)}\n\nB.Tech admissions:\n${JSON.stringify(admissions)}`;
}

async function ask({ history, colleges, admissions, appliedTo = [], now = new Date() }) {
  const client = getClient();
  const messages = history.map((turn) => ({ ...turn }));
  const sources = new Map();
  const note = `Today is ${now.toISOString().slice(0, 10)}. Colleges this student has marked as applied: ${appliedTo.join(', ') || 'none'}.`;
  for (let turn = 0; turn < 3; turn += 1) {
    const response = await client.beta.messages.create({
      ...fallback,
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: [
        { type: 'text', text: `${SYSTEM}\n\n${collegeContext(colleges, admissions)}`, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: note }
      ],
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3 }],
      messages
    });
    for (const block of response.content) {
      for (const citation of (block.type === 'text' && block.citations) || []) {
        if (/^https?:\/\//.test(citation.url || '')) sources.set(citation.url, citation.title || citation.url);
      }
    }
    if (response.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: response.content });
      continue;
    }
    const answer = response.content.filter((block) => block.type === 'text').map((block) => block.text).join('').trim();
    if (response.stop_reason === 'refusal' || !answer) break;
    return { answer, sources: [...sources].slice(0, 5).map(([url, title]) => ({ url, title })) };
  }
  return { answer: 'I could not answer that one. Please try asking it another way.', sources: [] };
}

module.exports = { ask, cleanHistory, redact };
