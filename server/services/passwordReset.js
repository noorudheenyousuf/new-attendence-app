const crypto = require('crypto');
const { getJwtSecret } = require('../config/jwt');

const createResetCode = () => String(crypto.randomInt(100000, 1000000));

const hashResetCode = code => crypto
  .createHmac('sha256', getJwtSecret())
  .update(`otp:${code}`)
  .digest('hex');

function resetCodeMatches(code, storedHash) {
  const given = Buffer.from(hashResetCode(code));
  const stored = Buffer.from(String(storedHash || ''));
  return given.length === stored.length && crypto.timingSafeEqual(given, stored);
}

function maskEmail(email) {
  const [name, domain] = String(email).split('@');
  return `${name.slice(0, name.length > 2 ? 2 : 1)}***@${domain}`;
}

// The code goes out through the school's own Gmail: a Google Apps Script web app (docs/gmail-reset.gs) sends it.
// Render's free plan blocks SMTP, so Gmail cannot be used directly. Returns true once Gmail has accepted the message.
async function emailResetCode({ to, code, appName }) {
  const url = (process.env.MAIL_SCRIPT_URL || '').trim();
  if (!url) {
    console.warn('[Password Reset] MAIL_SCRIPT_URL is not set, so no email was sent.');
    return false;
  }
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, code, appName }),
      signal: AbortSignal.timeout(25000)
    });
    const result = await response.json();
    if (result.ok) return true;
    console.error('[Password Reset] The mail script refused:', result.error);
  } catch (error) {
    console.error('[Password Reset] The mail script failed:', error.message);
  }
  return false;
}

module.exports = { createResetCode, hashResetCode, resetCodeMatches, maskEmail, emailResetCode };
