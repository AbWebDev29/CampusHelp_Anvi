// Looks up each college's current B.Tech admission dates on its own official site, using Claude with web search.
const { MODEL, getClient, fallback } = require('./claude');

const FIELDS = ['route', 'applicationWindow', 'examWindow', 'status', 'cycle'];

const tool = {
  name: 'record_admission',
  description: 'Record the B.Tech admission details found on the official site. Call once.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      found: { type: 'boolean', description: 'false if the official pages did not show current details' },
      cycle: { type: 'string', description: 'Admission year, e.g. 2027' },
      route: { type: 'string' },
      applicationWindow: { type: 'string' },
      examWindow: { type: 'string' },
      status: { type: 'string' },
      sourceUrl: { type: 'string', description: 'The official page the details came from' }
    },
    required: ['found', 'cycle', 'route', 'applicationWindow', 'examWindow', 'status', 'sourceUrl']
  }
};

// The college's registrable domain, so that admissions and apply subdomains are searched too.
function officialDomain(url) {
  const parts = new URL(url).hostname.split('.');
  const keep = /^(ac|edu|co|org|gov|res)$/.test(parts[parts.length - 2]) ? 3 : 2;
  return parts.slice(-keep).join('.');
}

// Web pages are untrusted: accept only short plain text and a source on the college's own domain.
function validate(input, current, now) {
  if (!input || input.found !== true) return null;
  let source;
  try { source = new URL(input.sourceUrl); } catch { return null; }
  const domain = officialDomain(current.url);
  if (source.protocol !== 'https:' || !(source.hostname === domain || source.hostname.endsWith(`.${domain}`))) return null;
  const next = { ...current, url: source.href, checkedOn: now.toISOString() };
  for (const field of FIELDS) {
    const value = input[field];
    if (typeof value !== 'string' || !value.trim() || value.length > 220) return null;
    next[field] = value.trim();
  }
  if (!/^20\d\d/.test(next.cycle) || Number(next.cycle.slice(0, 4)) < Number(current.cycle.slice(0, 4))) return null;
  return next;
}

async function lookUp(current, now = new Date()) {
  const client = getClient();
  const messages = [{
    role: 'user',
    content: `Today is ${now.toISOString().slice(0, 10)}. Find the latest B.Tech admission details for ${current.college} on its official website: entrance route, application window, exam window, result or counselling status, and the admission year. Use only what the official pages say; never estimate a date. If a date is not announced, say "Not announced yet". Then call record_admission.`
  }];
  for (let turn = 0; turn < 4; turn += 1) {
    const response = await client.beta.messages.create({
      ...fallback,
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: 'low' },
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 4, allowed_domains: [officialDomain(current.url)] }, tool],
      messages
    });
    const call = response.content.find((block) => block.type === 'tool_use' && block.name === tool.name);
    if (call && response.stop_reason === 'tool_use') return validate(call.input, current, now);
    if (response.stop_reason !== 'pause_turn') return null;
    messages.push({ role: 'assistant', content: response.content });
  }
  return null;
}

module.exports = { lookUp, validate, officialDomain };
