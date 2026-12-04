const crypto = require('crypto');

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(48).toString('hex');
const AUTH_COOKIE_NAME = 'registerly_sid';
const JWT_MAX_AGE_SEC = 7 * 24 * 60 * 60; // 7 days

let warnedMissingSecret = false;

function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (secret && secret !== 'your_super_secret_jwt_key_here') {
    if (secret.length < 32 && !warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn(
        '[SECURITY WARNING] JWT_SECRET is shorter than 32 characters. ' +
        'Consider rotating to a 64-character random hex secret in .env.'
      );
    }
    return secret;
  }

  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      '[SECURITY WARNING] JWT_SECRET is not set in environment variables. ' +
      'Using an ephemeral per-boot random secret. Set a strong JWT_SECRET in .env so sessions persist across restarts!'
    );
  }
  return EPHEMERAL_DEV_SECRET;
}

function parseCookies(cookieHeader) {
  const out = Object.create(null);
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch (_) {
      out[key] = rawVal;
    }
  }
  return out;
}

function isSecureRequest(req) {
  if (process.env.NODE_ENV === 'production') return true;
  if (req && req.secure) return true;
  const proto = req && req.headers && req.headers['x-forwarded-proto'];
  return typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https';
}

function setAuthCookie(res, req, token) {
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${JWT_MAX_AGE_SEC}`
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAuthCookie(res, req) {
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

module.exports = {
  getJwtSecret,
  AUTH_COOKIE_NAME,
  JWT_MAX_AGE_SEC,
  parseCookies,
  setAuthCookie,
  clearAuthCookie
};
