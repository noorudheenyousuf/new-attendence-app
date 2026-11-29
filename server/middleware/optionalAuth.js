const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret, AUTH_COOKIE_NAME, parseCookies } = require('../config/jwt');

const optionalAuth = async (req, res, next) => {
  try {
    const cookies = parseCookies(req.headers && req.headers.cookie);
    let token = cookies[AUTH_COOKIE_NAME] || null;
    const authHeader = req.headers && req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const candidate = authHeader.slice(7).trim();
      if (candidate && candidate !== 'null' && candidate !== 'undefined') {
        token = candidate;
      }
    }

    if (token) {
      const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
      const user = await User.findById(decoded.id).select('+passwordChangedAt');
      if (user) {
        const changedAtSec = user.passwordChangedAt
          ? Math.floor(new Date(user.passwordChangedAt).getTime() / 1000)
          : 0;
        if (!changedAtSec || !decoded.iat || decoded.iat >= changedAtSec - 1) {
          user.passwordChangedAt = undefined;
          req.user = user;
        }
      }
    }
  } catch (_) {
    // Silently continue without authenticated user
  }
  next();
};

module.exports = optionalAuth;
