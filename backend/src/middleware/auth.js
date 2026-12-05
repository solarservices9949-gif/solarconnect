const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { getDb } = require('../db/database');

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.query && typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return null;
}

function loadUserById(userId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, full_name, email, mobile, role, address, state, district, pin_code, is_demo, created_at
       FROM users WHERE id = ?`
    )
    .get(userId);
}

function authenticate(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = loadUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = loadUserById(payload.sub);
    if (user) req.user = user;
  } catch {
    // ignore invalid optional token
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  return next();
}

module.exports = {
  authenticate,
  optionalAuth,
  requireAdmin,
};
