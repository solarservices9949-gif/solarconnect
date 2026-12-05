const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { getDb } = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobile,
      password,
      address = '',
      state = '',
      district = '',
      pinCode = '',
    } = req.body || {};

    if (!fullName || !email || !mobile || !password) {
      return res.status(400).json({ error: 'Full name, email, mobile, and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanMobile = String(mobile).replace(/\D/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanMobile.length < 10 || cleanMobile.length > 13) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const result = db
      .prepare(
        `INSERT INTO users (full_name, email, mobile, password_hash, role, address, state, district, pin_code, is_demo)
         VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?, 0)`
      )
      .run(
        String(fullName).trim(),
        cleanEmail,
        cleanMobile,
        passwordHash,
        String(address).trim(),
        String(state).trim(),
        String(district).trim(),
        String(pinCode).trim()
      );

    const user = db
      .prepare(
        `SELECT id, full_name, email, mobile, role, address, state, district, pin_code, is_demo, created_at
         FROM users WHERE id = ?`
      )
      .get(result.lastInsertRowid);

    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES (?, ?, ?, 'success', '/register-solar')`
    ).run(
      user.id,
      'Welcome to SolarConnect!',
      'Your customer account is ready. Register your rooftop solar system or calculate your estimated savings anytime.'
    );

    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const db = getDb();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(String(password), userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { password_hash: _ignored, ...user } = userRow;
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Login failed.' });
  }
});

router.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Administrator email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const db = getDb();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

    if (!userRow) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    const valid = await bcrypt.compare(String(password), userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    if (userRow.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied. This portal is restricted to authorized administrators only.',
      });
    }

    const { password_hash: _ignored, ...user } = userRow;
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Administrator login failed.' });
  }
});

router.get('/demo-accounts', (_req, res) => {
  if (!config.enableDemoMode) {
    return res.json({ enabled: false, accounts: [] });
  }
  return res.json({
    enabled: true,
    notice: 'Demo Mode is enabled for customer evaluation. Admin portal access requires authorized administrator credentials.',
    accounts: [
      {
        label: 'Demo Customer',
        role: 'customer',
        email: config.demoCustomerEmail,
        password: config.demoCustomerPassword,
      },
    ],
  });
});

router.get('/me', authenticate, (req, res) => {
  return res.json({ user: req.user });
});

router.patch('/me', authenticate, (req, res) => {
  try {
    const { fullName, mobile, address, state, district, pinCode } = req.body || {};
    const db = getDb();
    const current = req.user;

    const nextFullName = fullName ? String(fullName).trim() : current.full_name;
    const nextMobile = mobile ? String(mobile).replace(/\D/g, '') : current.mobile;
    if (nextMobile.length < 10 || nextMobile.length > 13) {
      return res.status(400).json({ error: 'Please provide a valid mobile number.' });
    }

    db.prepare(
      `UPDATE users
       SET full_name = ?, mobile = ?, address = ?, state = ?, district = ?, pin_code = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextFullName,
      nextMobile,
      address !== undefined ? String(address).trim() : current.address,
      state !== undefined ? String(state).trim() : current.state,
      district !== undefined ? String(district).trim() : current.district,
      pinCode !== undefined ? String(pinCode).trim() : current.pin_code,
      current.id
    );

    const updated = db
      .prepare(
        `SELECT id, full_name, email, mobile, role, address, state, district, pin_code, is_demo, created_at
         FROM users WHERE id = ?`
      )
      .get(current.id);

    return res.json({ user: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to update profile.' });
  }
});

module.exports = router;
