const crypto = require('crypto');
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { emitToAdmins, emitToUser } = require('../utils/sse');

const router = express.Router();

const SERVICE_CATALOG = [
  {
    id: 'new-installation',
    name: 'New Solar Panel Installation',
    category: 'Installation',
    turnaround: '7–14 Days',
    startingPrice: '₹52,000 / kW (Est.)',
    summary: 'End-to-end rooftop engineering, Tier-1 mono-PERC / TOPCon modules, GI elevated or flush mounting, DC/AC protection, and commissioning.',
  },
  {
    id: 'registration-assistance',
    name: 'Solar System Registration Assistance',
    category: 'Documentation',
    turnaround: '2–5 Days',
    startingPrice: 'Included / ₹1,499 Standalone',
    summary: 'Complete DISCOM net-metering paperwork, technical feasibility documentation, and guidance for PM Surya Ghar portal submission.',
  },
  {
    id: 'panel-maintenance',
    name: 'Solar Panel Maintenance',
    category: 'Maintenance',
    turnaround: '24–48 Hours',
    startingPrice: '₹1,299 / Visit',
    summary: 'Preventive electrical health check, MC4 connector tightening, earthing resistance testing, and string voltage diagnostics.',
  },
  {
    id: 'panel-cleaning',
    name: 'Solar Panel Cleaning',
    category: 'Care & Yield',
    turnaround: 'Same / Next Day',
    startingPrice: '₹499 – ₹1,499',
    summary: 'De-mineralized soft-brush cleaning to remove dust, bird droppings, and soot — restoring up to 18% lost generation output.',
  },
  {
    id: 'inverter-repair',
    name: 'Inverter Repair',
    category: 'Diagnostics',
    turnaround: '24–72 Hours',
    startingPrice: '₹999 Inspection',
    summary: 'Fault code troubleshooting, MPPT & grid-sync diagnostics, surge arrestor replacement, and OEM warranty coordination.',
  },
  {
    id: 'system-inspection',
    name: 'System Inspection & Audit',
    category: 'Audit',
    turnaround: '48 Hours',
    startingPrice: '₹1,199',
    summary: 'Comprehensive structural, thermal hotspot, shade profile, and generation performance audit with actionable engineering report.',
  },
  {
    id: 'capacity-upgrade',
    name: 'Solar Capacity Upgrades',
    category: 'Expansion',
    turnaround: '5–10 Days',
    startingPrice: 'Custom Quote',
    summary: 'Add extra solar modules, upgrade to hybrid battery backup, or revise sanctioned load & DISCOM net-metering capacity.',
  },
];

function generateTicketUid(db) {
  const year = new Date().getFullYear();
  for (let i = 0; i < 10; i += 1) {
    const num = crypto.randomInt(1000, 9999);
    const uid = `SRV-${year}-${num}`;
    const existing = db.prepare('SELECT id FROM service_requests WHERE ticket_uid = ?').get(uid);
    if (!existing) return uid;
  }
  return `SRV-${year}-${Date.now().toString().slice(-4)}`;
}

router.get('/catalog', (_req, res) => {
  return res.json({ services: SERVICE_CATALOG });
});

router.get('/my', authenticate, (req, res) => {
  try {
    const db = getDb();
    const requests = db
      .prepare('SELECT * FROM service_requests WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.user.id);
    return res.json({ serviceRequests: requests });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/', optionalAuth, (req, res) => {
  try {
    const {
      applicationId = null,
      customerName,
      mobile,
      email,
      serviceType,
      systemCapacityKw = null,
      address,
      state = '',
      pinCode = '',
      preferredDate,
      preferredSlot = '10:00 AM – 01:00 PM',
      description = '',
    } = req.body || {};

    const finalName = customerName ? String(customerName).trim() : req.user?.full_name;
    const finalMobile = mobile ? String(mobile).replace(/\D/g, '') : req.user?.mobile;
    const finalEmail = email ? String(email).trim().toLowerCase() : req.user?.email;

    if (!finalName || !finalMobile || !finalEmail || !serviceType || !address || !preferredDate) {
      return res.status(400).json({
        error: 'Customer name, mobile, email, service type, address, and preferred date are required.',
      });
    }

    const db = getDb();
    const ticketUid = generateTicketUid(db);
    const result = db
      .prepare(
        `INSERT INTO service_requests (
          ticket_uid, user_id, application_id, customer_name, mobile, email,
          service_type, system_capacity_kw, address, state, pin_code,
          preferred_date, preferred_slot, description, status, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Requested', 0)`
      )
      .run(
        ticketUid,
        req.user ? req.user.id : null,
        applicationId ? Number(applicationId) : null,
        finalName,
        finalMobile,
        finalEmail,
        String(serviceType).trim(),
        systemCapacityKw ? Number(systemCapacityKw) : null,
        String(address).trim(),
        String(state).trim(),
        String(pinCode).trim(),
        String(preferredDate).trim(),
        String(preferredSlot).trim(),
        String(description).trim()
      );

    const created = db
      .prepare('SELECT * FROM service_requests WHERE id = ?')
      .get(result.lastInsertRowid);

    if (req.user) {
      db.prepare(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES (?, ?, ?, 'info', '/dashboard')`
      ).run(
        req.user.id,
        `Service Appointment ${ticketUid} Booked`,
        `Your request for ${serviceType} on ${preferredDate} (${preferredSlot}) is scheduled for dispatch review.`
      );
      emitToUser(req.user.id, 'service:created', { serviceRequest: created });
    }

    emitToAdmins('service:created', { serviceRequest: created });

    return res.status(201).json({
      message: `Service appointment ${ticketUid} booked successfully.`,
      serviceRequest: created,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
