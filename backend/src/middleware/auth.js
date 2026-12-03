const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { createHttpError } = require('../utils/validators');

/**
 * Verify JWT Bearer token and attach user payload to req.user.
 */
function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(createHttpError(401, 'Authentication token is required'));
  }

  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };
    return next();
  } catch {
    return next(createHttpError(401, 'Invalid or expired authentication token'));
  }
}

module.exports = { requireAuth };
