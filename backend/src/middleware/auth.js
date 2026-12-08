const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'medicare_super_secret_jwt_key_change_in_production';

/**
 * Verifies Bearer JWT token and attaches active user + role profile IDs to req.user.
 * Returns 401 when missing/invalid/inactive; never trusts client-supplied role.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Please provide a Bearer token.',
        status: 401,
        timestamp: new Date().toISOString(),
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        message: 'Invalid or expired token. Please sign in again.',
        status: 401,
        timestamp: new Date().toISOString(),
      });
    }

    const userRes = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active,
              d.id AS doctor_id, d.is_available AS doctor_available,
              p.id AS patient_id
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({
        message: 'User account no longer exists.',
        status: 401,
        timestamp: new Date().toISOString(),
      });
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      return res.status(401).json({
        message: 'Account has been deactivated. Contact hospital administration.',
        status: 401,
        timestamp: new Date().toISOString(),
      });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Role-based access control middleware factory.
 * Returns 403 when authenticated user's role is not in allowedRoles.
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required.',
        status: 401,
        timestamp: new Date().toISOString(),
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
        status: 403,
        timestamp: new Date().toISOString(),
      });
    }

    next();
  };
}

/**
 * Optional auth middleware for public endpoints that behave slightly differently when authenticated.
 */
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  return authenticate(req, res, next);
}

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
  JWT_SECRET,
};
