const Message = require('../models/message');
const limiter = require('../security/limiter');

const messages = limiter(5, 60 * 60 * 1000);
const LIMITS = { name: 100, email: 254, message: 2000 };

// Query operators arrive as objects, so anything that is not a string is dropped.
function cleanMessage(body) {
  const values = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    values[key] = typeof body?.[key] === 'string' ? body[key].trim() : '';
    if (!values[key]) return { error: 'Fill in your name, email and message.' };
    if (values[key].length > max) return { error: `Keep the ${key} under ${max} characters.` };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return { error: 'Enter a valid email address.' };
  return { values };
}

async function send(req, res) {
  const { values, error } = cleanMessage(req.body);
  if (error) return res.status(400).json({ error });
  if (messages.blocked(req.ip)) return res.status(429).json({ error: 'Too many messages from here. Try again in an hour.' });
  messages.hit(req.ip);
  try {
    await Message.create(values);
    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Saving a contact message failed:', err.message);
    return res.status(500).json({ error: 'Your message was not sent. Please try again later.' });
  }
}

module.exports = { send, cleanMessage };
