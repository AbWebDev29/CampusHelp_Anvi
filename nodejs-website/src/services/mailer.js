// Email over Brevo's HTTPS API: Render's free plan blocks the SMTP ports.
const configured = () => Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

async function sendMail({ to, subject, text }) {
  const response = await fetch(process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { name: 'CampusHelp', email: process.env.MAIL_FROM }, to: [{ email: to }], subject, textContent: text }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`Email service answered ${response.status}`);
}

module.exports = { configured, sendMail };
