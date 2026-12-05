const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { emitToUser, emitToAdmins } = require('../utils/sse');

const router = express.Router();

router.use(authenticate, requireAdmin);

const VALID_STATUSES = [
  'Submitted',
  'Under Verification',
  'Documents Required',
  'Approved',
  'Installation in Progress',
  'Installation Completed',
  'Rejected',
];

const DEFAULT_STAGE_FOR_STATUS = {
  Submitted: 'Application Received',
  'Under Verification': 'DISCOM & Document Verification',
  'Documents Required': 'Awaiting Customer Document Re-upload',
  Approved: 'Engineering & Subsidy Readiness Approved',
  'Installation in Progress': 'Rooftop Mounting & Wiring Underway',
  'Installation Completed': 'Net Meter Commissioned & Live',
  Rejected: 'Application Closed',
};

function escapeCsv(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers, rows) {
  const headLine = headers.map((h) => escapeCsv(h.label)).join(',');
  const lines = rows.map((r) => headers.map((h) => escapeCsv(r[h.key])).join(','));
  return [headLine, ...lines].join('\r\n');
}

router.get('/overview', (_req, res) => {
  try {
    const db = getDb();
    const customerCount = db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'")
      .get().count;

    const appStats = db
      .prepare(
        `SELECT
          COUNT(*) AS totalApplications,
          SUM(CASE WHEN status IN ('Submitted', 'Under Verification', 'Documents Required') THEN 1 ELSE 0 END) AS pendingApplications,
          SUM(CASE WHEN status IN ('Approved', 'Installation in Progress', 'Installation Completed') THEN 1 ELSE 0 END) AS approvedRegistrations,
          SUM(CASE WHEN status = 'Installation Completed' THEN 1 ELSE 0 END) AS completedInstallations,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejectedApplications,
          COALESCE(SUM(CASE WHEN status = 'Installation Completed' THEN capacity_kw ELSE 0 END), 0) AS totalInstalledCapacityKw,
          COALESCE(SUM(capacity_kw), 0) AS totalRegisteredCapacityKw
         FROM applications`
      )
      .get();

    const pendingDocuments = db
      .prepare("SELECT COUNT(*) AS count FROM documents WHERE verification_status = 'Pending'")
      .get().count;

    const openServiceRequests = db
      .prepare("SELECT COUNT(*) AS count FROM service_requests WHERE status IN ('Requested', 'Scheduled', 'In Progress')")
      .get().count;

    const newEnquiries = db
      .prepare("SELECT COUNT(*) AS count FROM enquiries WHERE status = 'New'")
      .get().count;

    const statusRows = db
      .prepare('SELECT status, COUNT(*) AS count FROM applications GROUP BY status')
      .all();
    const statusMap = new Map(statusRows.map((r) => [r.status, r.count]));
    const statusBreakdown = VALID_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    }));

    const systemTypeBreakdown = db
      .prepare(
        `SELECT system_type AS systemType, COUNT(*) AS count, COALESCE(SUM(capacity_kw), 0) AS capacityKw
         FROM applications GROUP BY system_type`
      )
      .all();

    const monthlyTrend = db
      .prepare(
        `SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS applications, COALESCE(SUM(capacity_kw), 0) AS capacityKw
         FROM applications
         GROUP BY strftime('%Y-%m', created_at)
         ORDER BY month ASC
         LIMIT 12`
      )
      .all();

    return res.json({
      kpis: {
        totalCustomers: customerCount,
        totalApplications: appStats.totalApplications || 0,
        pendingApplications: appStats.pendingApplications || 0,
        approvedRegistrations: appStats.approvedRegistrations || 0,
        completedInstallations: appStats.completedInstallations || 0,
        rejectedApplications: appStats.rejectedApplications || 0,
        totalInstalledCapacityKw: Number(appStats.totalInstalledCapacityKw || 0),
        totalRegisteredCapacityKw: Number(appStats.totalRegisteredCapacityKw || 0),
        pendingDocuments,
        openServiceRequests,
        newEnquiries,
      },
      charts: {
        statusBreakdown,
        systemTypeBreakdown,
        monthlyTrend,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/customers', (req, res) => {
  try {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const state = String(req.query.state || '').trim();
    const demo = String(req.query.demo || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
    const offset = (page - 1) * limit;

    const where = ["u.role = 'customer'"];
    const params = [];

    if (q) {
      where.push('(LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR u.mobile LIKE ? OR LOWER(COALESCE(u.district, \'\')) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (state) {
      where.push('u.state = ?');
      params.push(state);
    }
    if (demo === 'real') where.push('u.is_demo = 0');
    if (demo === 'demo') where.push('u.is_demo = 1');

    const whereSql = `WHERE ${where.join(' AND ')}`;

    const total = db.prepare(`SELECT COUNT(*) AS count FROM users u ${whereSql}`).get(...params).count;

    const customers = db
      .prepare(
        `SELECT
          u.id, u.full_name, u.email, u.mobile, u.address, u.state, u.district, u.pin_code, u.is_demo, u.created_at,
          COUNT(a.id) AS application_count,
          COALESCE(SUM(a.capacity_kw), 0) AS total_capacity_kw
         FROM users u
         LEFT JOIN applications a ON a.user_id = u.id
         ${whereSql}
         GROUP BY u.id
         ORDER BY u.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    return res.json({
      customers,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/applications', (req, res) => {
  try {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const systemType = String(req.query.systemType || '').trim();
    const demo = String(req.query.demo || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
    const offset = (page - 1) * limit;

    const where = ['1=1'];
    const params = [];

    if (q) {
      where.push(
        '(LOWER(application_uid) LIKE ? OR LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR mobile LIKE ? OR LOWER(consumer_number) LIKE ? OR LOWER(discom) LIKE ? OR LOWER(state) LIKE ?)'
      );
      const like = `%${q}%`;
      params.push(like, like, like, like, like, like, like);
    }
    if (status) {
      where.push('status = ?');
      params.push(status);
    }
    if (systemType) {
      where.push('system_type = ?');
      params.push(systemType);
    }
    if (demo === 'real') where.push('is_demo = 0');
    if (demo === 'demo') where.push('is_demo = 1');

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const total = db.prepare(`SELECT COUNT(*) AS count FROM applications ${whereSql}`).get(...params).count;

    const apps = db
      .prepare(
        `SELECT * FROM applications
         ${whereSql}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    const enriched = apps.map((app) => {
      const documents = db
        .prepare('SELECT * FROM documents WHERE application_id = ? ORDER BY created_at DESC')
        .all(app.id);
      const timeline = db
        .prepare('SELECT * FROM application_timeline WHERE application_id = ? ORDER BY id ASC')
        .all(app.id);
      return { ...app, documents, timeline };
    });

    return res.json({
      applications: enriched,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/applications/:id', (req, res) => {
  try {
    const db = getDb();
    const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    const customer = db
      .prepare(
        `SELECT id, full_name, email, mobile, role, address, state, district, pin_code, is_demo, created_at
         FROM users WHERE id = ?`
      )
      .get(app.user_id);
    const documents = db
      .prepare('SELECT * FROM documents WHERE application_id = ? ORDER BY created_at DESC')
      .all(app.id);
    const timeline = db
      .prepare('SELECT * FROM application_timeline WHERE application_id = ? ORDER BY id ASC')
      .all(app.id);

    return res.json({
      application: { ...app, documents, timeline },
      customer,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/applications/:id/status', (req, res) => {
  try {
    const { status, installationStage, adminRemarks = '' } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid application status.' });
    }

    const db = getDb();
    const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const nextStage = installationStage
      ? String(installationStage).trim()
      : DEFAULT_STAGE_FOR_STATUS[status] || app.installation_stage;

    db.prepare(
      `UPDATE applications
       SET status = ?, installation_stage = ?, admin_remarks = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(status, nextStage, String(adminRemarks).trim(), app.id);

    db.prepare(
      `INSERT INTO application_timeline (application_id, status, stage, remarks, changed_by)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      app.id,
      status,
      nextStage,
      String(adminRemarks).trim() || `Status updated to ${status}`,
      req.user.id
    );

    const notifType = status === 'Approved' || status === 'Installation Completed'
      ? 'success'
      : status === 'Rejected' || status === 'Documents Required'
      ? 'warning'
      : 'info';

    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES (?, ?, ?, ?, '/dashboard')`
    ).run(
      app.user_id,
      `Application ${app.application_uid}: ${status}`,
      adminRemarks
        ? `Stage: ${nextStage}. Note: ${adminRemarks}`
        : `Your solar application status moved to "${status}" (${nextStage}).`,
      notifType
    );

    const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(app.id);
    const timeline = db
      .prepare('SELECT * FROM application_timeline WHERE application_id = ? ORDER BY id ASC')
      .all(app.id);

    emitToUser(app.user_id, 'application:updated', { application: updated, timeline });
    emitToAdmins('application:updated', { application: updated, timeline });

    return res.json({ application: updated, timeline });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/documents/:docId/verify', (req, res) => {
  try {
    const { verificationStatus, verificationNote = '' } = req.body || {};
    if (!['Pending', 'Verified', 'Rejected'].includes(verificationStatus)) {
      return res.status(400).json({ error: 'Invalid verification status.' });
    }

    const db = getDb();
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.docId);
    if (!doc) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    db.prepare(
      `UPDATE documents
       SET verification_status = ?, verification_note = ?, verified_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(verificationStatus, String(verificationNote).trim(), req.user.id, doc.id);

    const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(doc.application_id);
    const updatedDoc = db.prepare('SELECT * FROM documents WHERE id = ?').get(doc.id);

    if (app) {
      db.prepare(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES (?, ?, ?, ?, '/dashboard')`
      ).run(
        app.user_id,
        `Document ${verificationStatus}: ${doc.original_name}`,
        verificationNote
          ? `Document (${doc.doc_type.replace(/_/g, ' ')}) marked ${verificationStatus}. Note: ${verificationNote}`
          : `Your document (${doc.doc_type.replace(/_/g, ' ')}) was marked as ${verificationStatus}.`,
        verificationStatus === 'Verified' ? 'success' : 'warning'
      );

      emitToUser(app.user_id, 'document:verified', { applicationId: app.id, document: updatedDoc });
      emitToAdmins('document:verified', { applicationId: app.id, document: updatedDoc });
    }

    return res.json({ document: updatedDoc });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/service-requests', (req, res) => {
  try {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
    const offset = (page - 1) * limit;

    const where = ['1=1'];
    const params = [];
    if (q) {
      where.push('(LOWER(ticket_uid) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(service_type) LIKE ? OR mobile LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (status) {
      where.push('status = ?');
      params.push(status);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const total = db.prepare(`SELECT COUNT(*) AS count FROM service_requests ${whereSql}`).get(...params).count;
    const rows = db
      .prepare(`SELECT * FROM service_requests ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    return res.json({
      serviceRequests: rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/service-requests/:id', (req, res) => {
  try {
    const { status, adminNotes = '' } = req.body || {};
    if (!['Requested', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid service request status.' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT * FROM service_requests WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Service request not found.' });
    }

    db.prepare(
      `UPDATE service_requests
       SET status = ?, admin_notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(status, String(adminNotes).trim(), existing.id);

    const updated = db.prepare('SELECT * FROM service_requests WHERE id = ?').get(existing.id);

    if (existing.user_id) {
      db.prepare(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES (?, ?, ?, 'info', '/dashboard')`
      ).run(
        existing.user_id,
        `Service Ticket ${existing.ticket_uid}: ${status}`,
        adminNotes
          ? `${existing.service_type} updated to ${status}. Note: ${adminNotes}`
          : `Your ${existing.service_type} request is now ${status}.`
      );
      emitToUser(existing.user_id, 'service:updated', { serviceRequest: updated });
    }

    emitToAdmins('service:updated', { serviceRequest: updated });
    return res.json({ serviceRequest: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/enquiries', (_req, res) => {
  try {
    const db = getDb();
    const enquiries = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 100').all();
    return res.json({ enquiries });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.patch('/enquiries/:id', (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['New', 'Contacted', 'Resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid enquiry status.' });
    }
    const db = getDb();
    db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, req.params.id);
    const updated = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id);
    return res.json({ enquiry: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/export/customers.csv', (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.mobile, u.address, u.district, u.state, u.pin_code,
          CASE WHEN u.is_demo = 1 THEN 'Demo' ELSE 'Live' END AS record_type,
          COUNT(a.id) AS applications,
          COALESCE(SUM(a.capacity_kw), 0) AS total_kw,
          u.created_at
         FROM users u
         LEFT JOIN applications a ON a.user_id = u.id
         WHERE u.role = 'customer'
         GROUP BY u.id
         ORDER BY u.created_at DESC`
      )
      .all();

    const csv = toCsv(
      [
        { key: 'id', label: 'Customer ID' },
        { key: 'full_name', label: 'Full Name' },
        { key: 'email', label: 'Email' },
        { key: 'mobile', label: 'Mobile' },
        { key: 'address', label: 'Address' },
        { key: 'district', label: 'District' },
        { key: 'state', label: 'State' },
        { key: 'pin_code', label: 'PIN Code' },
        { key: 'applications', label: 'Applications' },
        { key: 'total_kw', label: 'Total kW' },
        { key: 'record_type', label: 'Record Type' },
        { key: 'created_at', label: 'Registered At' },
      ],
      rows
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="solarconnect-customers.csv"');
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get('/export/applications.csv', (req, res) => {
  try {
    const db = getDb();
    const status = String(req.query.status || '').trim();
    const where = status ? 'WHERE a.status = ?' : '';
    const rows = db
      .prepare(
        `SELECT a.application_uid, a.full_name, a.mobile, a.email, a.residential_address,
          a.district, a.state, a.pin_code, a.consumer_number, a.discom, a.property_type,
          a.avg_monthly_bill, a.capacity_kw, a.system_type, a.rooftop_availability,
          a.rooftop_area_sqft, a.installation_status_input, a.preferred_install_date,
          CASE WHEN a.apply_subsidy_assist = 1 THEN 'Yes' ELSE 'No' END AS subsidy_assist,
          a.notes, a.estimated_cost, a.estimated_subsidy, a.estimated_final_cost,
          a.status, a.installation_stage, a.admin_remarks,
          COALESCE(GROUP_CONCAT(d.doc_type || ': ' || d.original_name || ' [' || d.verification_status || ']', ' | '), '') AS uploaded_files,
          CASE WHEN a.is_demo = 1 THEN 'Demo' ELSE 'Live' END AS record_type,
          a.created_at, a.updated_at
         FROM applications a
         LEFT JOIN documents d ON d.application_id = a.id
         ${where}
         GROUP BY a.id
         ORDER BY a.created_at DESC`
      )
      .all(...(status ? [status] : []));

    const csv = toCsv(
      [
        { key: 'application_uid', label: 'Application ID' },
        { key: 'full_name', label: 'Customer Name' },
        { key: 'mobile', label: 'Mobile' },
        { key: 'email', label: 'Email' },
        { key: 'residential_address', label: 'Residential Address' },
        { key: 'district', label: 'District' },
        { key: 'state', label: 'State' },
        { key: 'pin_code', label: 'PIN Code' },
        { key: 'consumer_number', label: 'Consumer No' },
        { key: 'discom', label: 'DISCOM' },
        { key: 'property_type', label: 'Property Type' },
        { key: 'avg_monthly_bill', label: 'Monthly Bill (INR)' },
        { key: 'capacity_kw', label: 'Capacity (kW)' },
        { key: 'system_type', label: 'System Type' },
        { key: 'rooftop_availability', label: 'Rooftop Availability' },
        { key: 'rooftop_area_sqft', label: 'Roof Area (sq.ft)' },
        { key: 'installation_status_input', label: 'Installation Readiness' },
        { key: 'preferred_install_date', label: 'Preferred Install Date' },
        { key: 'subsidy_assist', label: 'Subsidy Assist Requested' },
        { key: 'notes', label: 'Customer Notes' },
        { key: 'estimated_cost', label: 'Est Cost (INR)' },
        { key: 'estimated_subsidy', label: 'Est Subsidy (INR)' },
        { key: 'estimated_final_cost', label: 'Est Final Cost (INR)' },
        { key: 'status', label: 'Status' },
        { key: 'installation_stage', label: 'Stage' },
        { key: 'admin_remarks', label: 'Admin Remarks' },
        { key: 'uploaded_files', label: 'Uploaded Files' },
        { key: 'record_type', label: 'Record Type' },
        { key: 'created_at', label: 'Created At' },
        { key: 'updated_at', label: 'Updated At' },
      ],
      rows
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="solarconnect-applications.csv"');
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
