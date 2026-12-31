const Anthropic = require('@anthropic-ai/sdk');

const MODEL = process.env.ANVI_MODEL || 'claude-opus-5-6';
let client = null;

// null when no key is set, so the site still runs without the AI features.
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client = client || new Anthropic();
  return client;
}

// Server-side fallback: a request declined by a safety classifier is retried on another model.
const fallback = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };

module.exports = { MODEL, getClient, fallback };
