// AES-256-GCM for Aadhaar numbers and uploaded documents. Losing DATA_KEY means losing that data.
const crypto = require('crypto');

const PREFIX = Buffer.from('enc1');
const hasKey = () => Boolean(process.env.DATA_KEY);
const key = () => crypto.createHash('sha256').update(process.env.DATA_KEY).digest();

function encryptBuffer(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([PREFIX, iv, cipher.getAuthTag(), body]);
}

function decryptBuffer(stored) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), stored.subarray(4, 16));
  decipher.setAuthTag(stored.subarray(16, 32));
  return Buffer.concat([decipher.update(stored.subarray(32)), decipher.final()]);
}

const encrypt = (text) => `enc1:${encryptBuffer(Buffer.from(text, 'utf8')).toString('base64')}`;

// Values saved before encryption was added are returned as they are; unreadable ones as ''.
function decrypt(value) {
  if (!value || !value.startsWith('enc1:')) return value || '';
  try {
    return decryptBuffer(Buffer.from(value.slice(5), 'base64')).toString('utf8');
  } catch {
    console.error('A stored value could not be decrypted: check DATA_KEY');
    return '';
  }
}

const maskAadhaar = (number) => (number ? `XXXX XXXX ${number.slice(-4)}` : '');

module.exports = { hasKey, encrypt, decrypt, encryptBuffer, decryptBuffer, maskAadhaar };
