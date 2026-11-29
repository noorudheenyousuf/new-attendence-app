// Case-insensitive & security helpers for MongoDB queries, URLs, and string comparisons

const TRUSTED_REMOTE_IMAGE_HOSTS = new Set([
  'res.cloudinary.com',
  'images.unsplash.com',
  'lh3.googleusercontent.com',
  'www.gravatar.com'
]);

function escapeRegex(text) {
  return String(text || '').replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

function caseInsensitiveRegex(text) {
  return new RegExp(`^${escapeRegex(String(text || '').trim())}$`, 'i');
}

function isClassEqual(a, b) {
  if (a === b) return true;
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
}

function isTrustedRemoteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return TRUSTED_REMOTE_IMAGE_HOSTS.has(host) || host.endsWith('.cloudinary.com');
  } catch (_) {
    return false;
  }
}

function sanitizeImageUrl(rawUrl, fallback = '') {
  if (rawUrl === null || rawUrl === undefined) return fallback;
  const clean = String(rawUrl).trim();
  if (!clean) return fallback;
  // Block any attribute-breakout characters or control characters
  if (/[\r\n<>"'`\\]/.test(clean)) return fallback;
  if (clean === 'default_avatar.jpg' || clean === '/default_avatar.jpg') return clean;
  if (/^\/(uploads|icons)\/[a-zA-Z0-9/_\-.]+$/.test(clean) && !clean.includes('..')) {
    return clean;
  }
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
    return clean;
  }
  if (/^https:\/\/[^\s<>"'`\\]+$/i.test(clean)) {
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === 'https:') return parsed.toString();
    } catch (_) {
      return fallback;
    }
  }
  return fallback;
}

function sanitizeMongoObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      obj[i] = sanitizeMongoObject(obj[i]);
    }
    return obj;
  }
  for (const key of Object.keys(obj)) {
    if (
      key.startsWith('$') ||
      key.includes('.') ||
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype'
    ) {
      delete obj[key];
    } else {
      obj[key] = sanitizeMongoObject(obj[key]);
    }
  }
  return obj;
}

module.exports = {
  escapeRegex,
  caseInsensitiveRegex,
  isClassEqual,
  isTrustedRemoteImageUrl,
  sanitizeImageUrl,
  sanitizeMongoObject
};
