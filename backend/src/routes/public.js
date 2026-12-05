const express = require('express');
const config = require('../config/env');
const { getDb } = require('../db/database');
const { optionalAuth } = require('../middleware/auth');
const { calculateSolarEstimate, LOCATION_FACTORS } = require('../utils/solarCalculator');
const { emitToAdmins } = require('../utils/sse');

const router = express.Router();

router.get('/health', (_req, res) => {
  try {
    const db = getDb();
    db.prepare('SELECT 1 AS ok').get();
    return res.json({
      status: 'ok',
      service: 'SolarConnect API',
      demoMode: config.enableDemoMode,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', error: err.message });
  }
});

router.get('/showcase', (_req, res) => {
  try {
    const db = getDb();
    const stats = db
      .prepare(
        `SELECT
          COUNT(*) AS totalApplications,
          SUM(CASE WHEN status = 'Installation Completed' THEN 1 ELSE 0 END) AS completedInstallations,
          COALESCE(SUM(CASE WHEN status IN ('Approved','Installation in Progress','Installation Completed') THEN capacity_kw ELSE 0 END), 0) AS activeCapacityKw,
          SUM(CASE WHEN is_demo = 1 THEN 1 ELSE 0 END) AS demoApplicationCount
         FROM applications`
      )
      .get();

    const testimonials = db
      .prepare(
        `SELECT id, customer_name, location, system_summary, rating, comment, is_demo, created_at
         FROM feedback
         WHERE is_approved = 1
         ORDER BY is_demo ASC, created_at DESC
         LIMIT 12`
      )
      .all();

    return res.json({
      demoMode: config.enableDemoMode,
      locations: Object.keys(LOCATION_FACTORS),
      stats,
      testimonials,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/calculate', (req, res) => {
  try {
    const result = calculateSolarEstimate(req.body || {});
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Invalid calculation inputs.' });
  }
});

router.get('/track', (req, res) => {
  try {
    const applicationUid = String(req.query.applicationUid || '').trim().toUpperCase();
    const verifier = String(req.query.contact || '').trim().toLowerCase();

    if (!applicationUid || !verifier) {
      return res.status(400).json({
        error: 'Both Application ID and registered Email or Mobile number are required to track status.',
      });
    }

    const db = getDb();
    const app = db
      .prepare('SELECT * FROM applications WHERE UPPER(application_uid) = ?')
      .get(applicationUid);

    if (!app) {
      return res.status(404).json({ error: 'No solar registration found with that Application ID.' });
    }

    const cleanVerifierDigits = verifier.replace(/\D/g, '');
    const emailMatches = app.email.toLowerCase() === verifier;
    const mobileMatches = cleanVerifierDigits.length >= 6 && app.mobile.endsWith(cleanVerifierDigits);

    if (!emailMatches && !mobileMatches) {
      return res.status(403).json({
        error: 'Contact details do not match this Application ID.',
      });
    }

    const timeline = db
      .prepare(
        `SELECT status, stage, remarks, created_at
         FROM application_timeline
         WHERE application_id = ?
         ORDER BY id ASC`
      )
      .all(app.id);

    const documents = db
      .prepare(
        `SELECT doc_type, verification_status, verification_note, updated_at
         FROM documents
         WHERE application_id = ?`
      )
      .all(app.id);

    const maskedName = app.full_name
      .split(' ')
      .map((part) => (part.length <= 2 ? part : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`))
      .join(' ');

    return res.json({
      application: {
        application_uid: app.application_uid,
        applicant_masked: maskedName,
        state: app.state,
        district: app.district,
        discom: app.discom,
        capacity_kw: app.capacity_kw,
        system_type: app.system_type,
        status: app.status,
        installation_stage: app.installation_stage,
        admin_remarks: app.admin_remarks,
        apply_subsidy_assist: Boolean(app.apply_subsidy_assist),
        is_demo: Boolean(app.is_demo),
        created_at: app.created_at,
        updated_at: app.updated_at,
      },
      timeline,
      documents,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/enquiries', (req, res) => {
  try {
    const { name, email, phone, cityState = '', subject = 'General Solar Enquiry', message } = req.body || {};
    if (!name || !email || !phone || !message) {
      return res.status(400).json({ error: 'Name, email, phone, and message are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone).replace(/\D/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
    }

    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO enquiries (name, email, phone, city_state, subject, message)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(name).trim(),
        cleanEmail,
        cleanPhone,
        String(cityState).trim(),
        String(subject).trim(),
        String(message).trim()
      );

    const created = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(result.lastInsertRowid);
    emitToAdmins('enquiry:new', created);

    return res.status(201).json({
      message: 'Thank you! Our solar engineering desk has received your enquiry and will contact you shortly.',
      enquiry: created,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/feedback', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT id, customer_name, location, system_summary, rating, comment, is_demo, created_at
         FROM feedback WHERE is_approved = 1
         ORDER BY is_demo ASC, created_at DESC`
      )
      .all();

    const avgRow = db
      .prepare('SELECT ROUND(AVG(rating), 1) AS avgRating, COUNT(*) AS totalCount FROM feedback WHERE is_approved = 1')
      .get();

    return res.json({ feedback: rows, summary: avgRow });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/feedback', optionalAuth, (req, res) => {
  try {
    const { customerName, location, systemSummary = '', rating, comment } = req.body || {};
    const finalName = customerName ? String(customerName).trim() : req.user?.full_name;
    const finalLocation = location
      ? String(location).trim()
      : req.user?.state
      ? `${req.user.district ? `${req.user.district}, ` : ''}${req.user.state}`
      : '';

    const numRating = Number(rating);
    if (!finalName || !finalLocation || !comment || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Name, location, rating (1-5), and review comment are required.' });
    }

    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO feedback (user_id, customer_name, location, system_summary, rating, comment, is_demo, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, 0, 1)`
      )
      .run(
        req.user ? req.user.id : null,
        finalName,
        finalLocation,
        String(systemSummary).trim(),
        numRating,
        String(comment).trim()
      );

    const created = db.prepare('SELECT * FROM feedback WHERE id = ?').get(result.lastInsertRowid);
    emitToAdmins('feedback:new', created);

    return res.status(201).json({ feedback: created });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
