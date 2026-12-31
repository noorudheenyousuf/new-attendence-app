const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret, AUTH_COOKIE_NAME, parseCookies } = require('../config/jwt');

function extractAuthToken(req) {
  const cookies = parseCookies(req.headers && req.headers.cookie);
  const cookieToken = cookies[AUTH_COOKIE_NAME];
  const authHeader = req.headers && req.headers.authorization;
  let bearerToken = null;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const candidate = authHeader.slice(7).trim();
    if (candidate && candidate !== 'null' && candidate !== 'undefined') {
      bearerToken = candidate;
    }
  }
  return bearerToken || cookieToken || null;
}

const authMiddleware = async (req, res, next) => {
  try {
    const token = extractAuthToken(req);

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (user.passwordChangedAt && decoded.iat) {
      const changedAtSec = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
      if (decoded.iat < changedAtSec - 1) {
        return res.status(401).json({ success: false, message: 'Session expired due to password change. Please sign in again.' });
      }
    }

    user.passwordChangedAt = undefined;
    req.user = user;
    req.sessionExpires = decoded.exp;
    next();
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError', 'CastError'].includes(error.name)) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    console.error('[Auth Error]', error);
    return res.status(503).json({ success: false, message: 'Service temporarily unavailable. Please try again.' });
  }
};

module.exports = authMiddleware;
