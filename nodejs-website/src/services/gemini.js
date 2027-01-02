// Google's Gemini API, used by the Anvi chatbot because it has a free tier.
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const configured = () => Boolean(process.env.GEMINI_API_KEY);

// Turns are { role: 'user' | 'assistant', content }. Returns the reply text, '' if there is none.
async function generate(system, turns) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: turns.map((turn) => ({ role: turn.role === 'assistant' ? 'model' : 'user', parts: [{ text: turn.content }] }))
    }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw Object.assign(new Error(`Gemini answered ${response.status}`), { status: response.status });
  const reply = await response.json();
  const parts = reply.candidates?.[0]?.content?.parts || [];
  return parts.filter((part) => !part.thought).map((part) => part.text || '').join('').trim();
}

module.exports = { MODEL, configured, generate };
