const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { getDb } = require('../db/database');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { calculateSolarEstimate } = require('../utils/solarCalculator');
const { emitToUser, emitToAdmins } = require('../utils/sse');
const { streamApplicationReceiptPdf } = require('../utils/pdfReceipt');

const router = express.Router();

function generateApplicationUid(db) {
  const year = new Date().getFullYear();
  for (let i = 0; i < 10; i += 1) {
    const code = crypto.randomInt(100000, 999999);
    const uid = `SC-${year}-${code}`;
    const exists = db.prepare('SELECT id FROM applications WHERE application_uid = ?').get(uid);
    if (!exists) return uid;
  }
  return `SC-${year}-${Date.now().toString().slice(-6)}`;
}

const uploadFields = upload.fields([
  { name: 'electricityBill', maxCount: 2 },
  { name: 'identityProof', maxCount: 2 },
  { name: 'addressProof', maxCount: 2 },
  { name: 'rooftopPhoto', maxCount: 2 },
]);

function handleUploadMiddleware(req, res, next) {
  uploadFields(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }
    return next();
  });
}

// Create new Customer + Solar System Registration (supports logged-in user OR seamless signup during registration)
router.post('/', optionalAuth, handleUploadMiddleware, async (req, res) => {
  try {
    const body = req.body || {};
    const {
      fullName,
      mobile,
      email,
      password,
      residentialAddress,
      state,
      district,
      pinCode,
      consumerNumber,
      discom,
      propertyType,
      avgMonthlyBill,
      capacityKw,
      systemType,
      rooftopAvailability,
      rooftopAreaSqft,
      installationStatusInput,
      preferredInstallDate = '',
      applySubsidyAssist = 'true',
      notes = '',
    } = body;

    const requiredFields = [
      ['fullName', fullName],
      ['mobile', mobile],
      ['email', email],
      ['residentialAddress', residentialAddress],
      ['state', state],
      ['district', district],
      ['pinCode', pinCode],
      ['consumerNumber', consumerNumber],
      ['discom', discom],
      ['propertyType', propertyType],
      ['avgMonthlyBill', avgMonthlyBill],
      ['capacityKw', capacityKw],
      ['systemType', systemType],
      ['rooftopAvailability', rooftopAvailability],
      ['installationStatusInput', installationStatusInput],
    ];

    const missing = requiredFields.filter(([, val]) => val === undefined || val === null || String(val).trim() === '');
    if (missing.length > 0) {
      return res.status(400).json({
        error: `Missing required fields: ${missing.map(([k]) => k).join(', ')}`,
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanMobile = String(mobile).replace(/\D/g, '');
    const cleanPin = String(pinCode).replace(/\D/g, '');
    const numBill = Number(avgMonthlyBill);
    const numCapacity = Number(capacityKw);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanMobile.length < 10 || cleanMobile.length > 13) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (cleanPin.length !== 6) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit PIN code.' });
    }
    if (!['On-Grid', 'Off-Grid', 'Hybrid'].includes(systemType)) {
      return res.status(400).json({ error: 'System type must be On-Grid, Off-Grid, or Hybrid.' });
    }
    if (!Number.isFinite(numBill) || numBill <= 0) {
      return res.status(400).json({ error: 'Average monthly bill must be a positive number.' });
    }
    if (!Number.isFinite(numCapacity) || numCapacity <= 0) {
      return res.status(400).json({ error: 'Solar capacity (kW) must be a positive number.' });
    }

    const db = getDb();
    let user = req.user;
    let issuedToken = null;

    if (!user) {
      const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
      if (existingUser) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in first to link this solar registration to your dashboard.',
        });
      }
      if (!password || String(password).length < 6) {
        return res.status(400).json({
          error: 'Please set a password (minimum 6 characters) to create your SolarConnect customer account.',
        });
      }
      const passwordHash = await bcrypt.hash(String(password), 10);
      const userInsert = db
        .prepare(
          `INSERT INTO users (full_name, email, mobile, password_hash, role, address, state, district, pin_code, is_demo)
           VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?, 0)`
        )
        .run(
          String(fullName).trim(),
          cleanEmail,
          cleanMobile,
          passwordHash,
          String(residentialAddress).trim(),
          String(state).trim(),
          String(district).trim(),
          cleanPin
        );

      user = db
        .prepare(
          `SELECT id, full_name, email, mobile, role, address, state, district, pin_code, is_demo, created_at
           FROM users WHERE id = ?`
        )
        .get(userInsert.lastInsertRowid);

      issuedToken = jwt.sign(
        { sub: user.id, role: user.role, email: user.email },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn }
      );
    }

    const calc = calculateSolarEstimate({
      monthlyBill: numBill,
      capacityKw: numCapacity,
      systemType,
      location: state,
      propertyType,
    });

    const applicationUid = generateApplicationUid(db);
    const subsidyAssistInt = String(applySubsidyAssist) === 'true' || applySubsidyAssist === true ? 1 : 0;

    const appInsert = db
      .prepare(
        `INSERT INTO applications (
          application_uid, user_id, full_name, mobile, email, residential_address,
          state, district, pin_code, consumer_number, discom, property_type,
          avg_monthly_bill, capacity_kw, system_type, rooftop_availability,
          rooftop_area_sqft, installation_status_input, preferred_install_date,
          apply_subsidy_assist, notes, estimated_cost, estimated_subsidy, estimated_final_cost,
          status, installation_stage, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', 'Application Received', 0)`
      )
      .run(
        applicationUid,
        user.id,
        String(fullName).trim(),
        cleanMobile,
        cleanEmail,
        String(residentialAddress).trim(),
        String(state).trim(),
        String(district).trim(),
        cleanPin,
        String(consumerNumber).trim(),
        String(discom).trim(),
        String(propertyType).trim(),
        numBill,
        numCapacity,
        systemType,
        String(rooftopAvailability).trim(),
        rooftopAreaSqft ? Number(rooftopAreaSqft) : null,
        String(installationStatusInput).trim(),
        String(preferredInstallDate).trim(),
        subsidyAssistInt,
        String(notes).trim(),
        calc.estimatedCost,
        calc.estimatedSubsidy,
        calc.estimatedFinalCost
      );

    const applicationId = Number(appInsert.lastInsertRowid);

    db.prepare(
      `INSERT INTO application_timeline (application_id, status, stage, remarks, changed_by)
       VALUES (?, 'Submitted', 'Application Received', ?, ?)`
    ).run(
      applicationId,
      'Solar system registration submitted successfully. Initial document & feasibility review queued.',
      user.id
    );

    // Save uploaded files
    const fieldMap = {
      electricityBill: 'electricity_bill',
      identityProof: 'identity_proof',
      addressProof: 'address_proof',
      rooftopPhoto: 'rooftop_photo',
    };

    const files = req.files || {};
    const savedDocs = [];
    for (const [fieldKey, docType] of Object.entries(fieldMap)) {
      const list = files[fieldKey] || [];
      for (const file of list) {
        const docInsert = db
          .prepare(
            `INSERT INTO documents (application_id, user_id, doc_type, original_name, stored_name, mime_type, size_bytes, verification_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`
          )
          .run(
            applicationId,
            user.id,
            docType,
            file.originalname,
            file.filename,
            file.mimetype,
            file.size
          );
        savedDocs.push(db.prepare('SELECT * FROM documents WHERE id = ?').get(docInsert.lastInsertRowid));
      }
    }

    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES (?, ?, ?, 'success', '/dashboard')`
    ).run(
      user.id,
      `Application ${applicationUid} Submitted`,
      `Your ${numCapacity} kW ${systemType} solar registration has been received. Track live updates from your dashboard.`
    );

    const application = db.prepare('SELECT * FROM applications WHERE id = ?').get(applicationId);
    const timeline = db
      .prepare('SELECT * FROM application_timeline WHERE application_id = ? ORDER BY id ASC')
      .all(applicationId);

    emitToUser(user.id, 'application:created', { application });
    emitToAdmins('application:created', { application });

    return res.status(201).json({
      message: 'Solar system registration submitted successfully.',
      application,
      documents: savedDocs,
      timeline,
      token: issuedToken,
      user: issuedToken ? user : undefined,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to submit registration.' });
  }
});

// List logged-in customer's applications
router.get('/my', authenticate, (req, res) => {
  try {
    const db = getDb();
    const apps = db
      .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.user.id);

    const enriched = apps.map((app) => {
      const documents = db
        .prepare('SELECT * FROM documents WHERE application_id = ? ORDER BY created_at DESC')
        .all(app.id);
      const timeline = db
        .prepare('SELECT * FROM application_timeline WHERE application_id = ? ORDER BY id ASC')
        .all(app.id);
      return { ...app, documents, timeline };
    });

    return res.json({ applications: enriched });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Upload additional or replacement document for an application
router.post('/:id/documents', authenticate, upload.single('file'), (req, res) => {
  try {
    const db = getDb();
    const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    if (app.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a file to upload.' });
    }

    const docType = ['electricity_bill', 'identity_proof', 'address_proof', 'rooftop_photo', 'other'].includes(
      req.body?.docType
    )
      ? req.body.docType
      : 'other';

    const insert = db
      .prepare(
        `INSERT INTO documents (application_id, user_id, doc_type, original_name, stored_name, mime_type, size_bytes, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`
      )
      .run(
        app.id,
        req.user.id,
        docType,
        req.file.originalname,
        req.file.filename,
        req.file.mimetype,
        req.file.size
      );

    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(insert.lastInsertRowid);

    // If application was in 'Documents Required', move back to 'Under Verification'
    if (app.status === 'Documents Required') {
      db.prepare(
        `UPDATE applications SET status = 'Under Verification', updated_at = datetime('now') WHERE id = ?`
      ).run(app.id);
      db.prepare(
        `INSERT INTO application_timeline (application_id, status, stage, remarks, changed_by)
         VALUES (?, 'Under Verification', ?, 'Customer uploaded requested document(s).', ?)`
      ).run(app.id, app.installation_stage, req.user.id);
    }

    emitToAdmins('document:uploaded', { applicationId: app.id, applicationUid: app.application_uid, document: doc });
    emitToUser(app.user_id, 'document:uploaded', { applicationId: app.id, document: doc });

    return res.status(201).json({ document: doc });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Download protected document (only owning customer or admin)
router.get('/documents/:docId/download', authenticate, (req, res) => {
  try {
    const db = getDb();
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.docId);
    if (!doc) {
      return res.status(404).json({ error: 'Document not found.' });
    }
    if (doc.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You are not authorized to access this document.' });
    }

    const filePath = path.join(config.uploadDir, doc.stored_name);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        error: 'Document file is not stored on disk (this may be a sample demo record).',
      });
    }

    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.original_name)}"`);
    return fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Download registration PDF receipt
router.get('/:id/receipt', authenticate, (req, res) => {
  try {
    const db = getDb();
    const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    if (app.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied.' });
    }
    const docs = db.prepare('SELECT * FROM documents WHERE application_id = ?').all(app.id);
    return streamApplicationReceiptPdf(res, app, docs);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
