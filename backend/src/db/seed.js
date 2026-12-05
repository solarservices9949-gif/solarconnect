const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { getDb } = require('../db/database');
const { calculateSolarEstimate } = require('../utils/solarCalculator');

async function seedDatabase({ force = false } = {}) {
  const db = getDb();

  // Always ensure admin account exists when demo mode is enabled or if zero admins exist
  const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count;
  if (adminCount === 0 && config.enableDemoMode) {
    const adminHash = await bcrypt.hash(config.demoAdminPassword, 10);
    db.prepare(
      `INSERT INTO users (full_name, email, mobile, password_hash, role, address, state, district, pin_code, is_demo)
       VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, ?, 1)`
    ).run(
      'SolarConnect Operations Admin',
      config.demoAdminEmail.toLowerCase(),
      '9876500001',
      adminHash,
      'SolarConnect HQ, Koregaon Park',
      'Maharashtra',
      'Pune',
      '411001'
    );
  }

  if (!config.enableDemoMode) {
    return { seeded: false, reason: 'Demo mode disabled' };
  }

  const existingApps = db.prepare('SELECT COUNT(*) AS count FROM applications').get().count;
  if (existingApps > 0 && !force) {
    return { seeded: false, reason: 'Database already populated' };
  }

  const demoPassHash = await bcrypt.hash(config.demoCustomerPassword, 10);

  const demoUsers = [
    {
      full_name: 'Aarav Sharma',
      email: config.demoCustomerEmail.toLowerCase(),
      mobile: '9820112233',
      address: '42 Greenview Enclave, Baner',
      state: 'Maharashtra',
      district: 'Pune',
      pin_code: '411045',
    },
    {
      full_name: 'Priya Nair',
      email: 'priya.nair@example.com',
      mobile: '9845098765',
      address: '18 Indiranagar 2nd Stage',
      state: 'Karnataka',
      district: 'Bengaluru',
      pin_code: '560038',
    },
    {
      full_name: 'Rajeshwar Patel',
      email: 'rajesh.patel@example.com',
      mobile: '9898123456',
      address: '7 Surya Residency, Bopal',
      state: 'Gujarat',
      district: 'Ahmedabad',
      pin_code: '380058',
    },
  ];

  const userIds = [];
  for (const u of demoUsers) {
    let existing = db.prepare('SELECT id FROM users WHERE email = ?').get(u.email);
    if (!existing) {
      const res = db
        .prepare(
          `INSERT INTO users (full_name, email, mobile, password_hash, role, address, state, district, pin_code, is_demo)
           VALUES (?, ?, ?, ?, 'customer', ?, ?, ?, ?, 1)`
        )
        .run(u.full_name, u.email, u.mobile, demoPassHash, u.address, u.state, u.district, u.pin_code);
      userIds.push(Number(res.lastInsertRowid));
    } else {
      userIds.push(existing.id);
    }
  }

  const sampleApps = [
    {
      application_uid: 'SC-2026-104218',
      user_id: userIds[0],
      full_name: 'Aarav Sharma',
      mobile: '9820112233',
      email: config.demoCustomerEmail.toLowerCase(),
      residential_address: '42 Greenview Enclave, Baner',
      state: 'Maharashtra',
      district: 'Pune',
      pin_code: '411045',
      consumer_number: 'MSEDCL-441092831',
      discom: 'MSEDCL (Mahavitaran)',
      property_type: 'Residential Independent House',
      avg_monthly_bill: 4200,
      capacity_kw: 3,
      system_type: 'On-Grid',
      rooftop_availability: 'Own Clear RCC Rooftop',
      rooftop_area_sqft: 360,
      installation_status_input: 'Planning New Installation',
      preferred_install_date: '2026-12-20',
      status: 'Installation in Progress',
      installation_stage: 'Rooftop Mounting & Wiring Underway',
      admin_remarks: 'Site survey & MSEDCL feasibility verified. Mounting structure scheduled.',
      daysAgo: 12,
    },
    {
      application_uid: 'SC-2026-209344',
      user_id: userIds[1],
      full_name: 'Priya Nair',
      mobile: '9845098765',
      email: 'priya.nair@example.com',
      residential_address: '18 Indiranagar 2nd Stage',
      state: 'Karnataka',
      district: 'Bengaluru',
      pin_code: '560038',
      consumer_number: 'BESCOM-88120391',
      discom: 'BESCOM',
      property_type: 'Residential Independent House',
      avg_monthly_bill: 6800,
      capacity_kw: 5,
      system_type: 'Hybrid',
      rooftop_availability: 'Own Clear RCC Rooftop',
      rooftop_area_sqft: 550,
      installation_status_input: 'Site Survey Done',
      preferred_install_date: '2026-12-15',
      status: 'Installation Completed',
      installation_stage: 'Net Meter Commissioned & Live',
      admin_remarks: '5 kW Hybrid system commissioned cleanly. Net meter active.',
      daysAgo: 35,
    },
    {
      application_uid: 'SC-2026-318902',
      user_id: userIds[2],
      full_name: 'Rajeshwar Patel',
      mobile: '9898123456',
      email: 'rajesh.patel@example.com',
      residential_address: '7 Surya Residency, Bopal',
      state: 'Gujarat',
      district: 'Ahmedabad',
      pin_code: '380058',
      consumer_number: 'UGVCL-77219034',
      discom: 'UGVCL',
      property_type: 'Residential Independent House',
      avg_monthly_bill: 3100,
      capacity_kw: 2,
      system_type: 'On-Grid',
      rooftop_availability: 'Own Clear RCC Rooftop',
      rooftop_area_sqft: 240,
      installation_status_input: 'Planning New Installation',
      preferred_install_date: '2026-12-28',
      status: 'Under Verification',
      installation_stage: 'DISCOM & Document Verification',
      admin_remarks: 'Consumer number and roof photos under technical review.',
      daysAgo: 4,
    },
  ];

  for (const item of sampleApps) {
    const exists = db
      .prepare('SELECT id FROM applications WHERE application_uid = ?')
      .get(item.application_uid);
    if (exists) continue;

    const calc = calculateSolarEstimate({
      monthlyBill: item.avg_monthly_bill,
      capacityKw: item.capacity_kw,
      systemType: item.system_type,
      location: item.state,
      propertyType: item.property_type,
    });

    const insert = db
      .prepare(
        `INSERT INTO applications (
          application_uid, user_id, full_name, mobile, email, residential_address,
          state, district, pin_code, consumer_number, discom, property_type,
          avg_monthly_bill, capacity_kw, system_type, rooftop_availability,
          rooftop_area_sqft, installation_status_input, preferred_install_date,
          apply_subsidy_assist, notes, estimated_cost, estimated_subsidy, estimated_final_cost,
          status, installation_stage, admin_remarks, is_demo, created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 1,
          datetime('now', ?), datetime('now')
        )`
      )
      .run(
        item.application_uid,
        item.user_id,
        item.full_name,
        item.mobile,
        item.email,
        item.residential_address,
        item.state,
        item.district,
        item.pin_code,
        item.consumer_number,
        item.discom,
        item.property_type,
        item.avg_monthly_bill,
        item.capacity_kw,
        item.system_type,
        item.rooftop_availability,
        item.rooftop_area_sqft,
        item.installation_status_input,
        item.preferred_install_date,
        'Sample demo registration record for evaluation.',
        calc.estimatedCost,
        calc.estimatedSubsidy,
        calc.estimatedFinalCost,
        item.status,
        item.installation_stage,
        item.admin_remarks,
        `-${item.daysAgo} days`
      );

    const appId = Number(insert.lastInsertRowid);
    db.prepare(
      `INSERT INTO application_timeline (application_id, status, stage, remarks)
       VALUES (?, 'Submitted', 'Application Received', 'Registration submitted.')`
    ).run(appId);
    if (item.status !== 'Submitted') {
      db.prepare(
        `INSERT INTO application_timeline (application_id, status, stage, remarks)
         VALUES (?, ?, ?, ?)`
      ).run(appId, item.status, item.installation_stage, item.admin_remarks);
    }

    db.prepare(
      `INSERT INTO documents (application_id, user_id, doc_type, original_name, stored_name, mime_type, size_bytes, verification_status, verification_note)
       VALUES (?, ?, 'electricity_bill', 'sample-electricity-bill.pdf', 'demo-placeholder.pdf', 'application/pdf', 142800, ?, ?)`
    ).run(
      appId,
      item.user_id,
      item.status === 'Under Verification' ? 'Pending' : 'Verified',
      item.status === 'Under Verification' ? 'Queued for review' : 'Verified consumer number & sanctioned load'
    );
  }

  // Sample Demo Service Request
  const existingSrv = db.prepare('SELECT COUNT(*) AS count FROM service_requests').get().count;
  if (existingSrv === 0) {
    db.prepare(
      `INSERT INTO service_requests (
        ticket_uid, user_id, customer_name, mobile, email, service_type,
        system_capacity_kw, address, state, pin_code, preferred_date, preferred_slot,
        description, status, admin_notes, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', ?, 1)`
    ).run(
      'SRV-2026-4410',
      userIds[0],
      'Aarav Sharma',
      '9820112233',
      config.demoCustomerEmail.toLowerCase(),
      'System Inspection & Audit',
      3,
      '42 Greenview Enclave, Baner, Pune',
      'Maharashtra',
      '411045',
      '2026-12-18',
      '10:00 AM – 01:00 PM',
      'Pre-installation shadow analysis and earthing point inspection.',
      'Engineer assigned for site inspection.'
    );
  }

  // Sample Demo Notifications
  const existingNotif = db.prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ?').get(userIds[0]).count;
  if (existingNotif === 0) {
    db.prepare(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES (?, ?, ?, 'info', '/dashboard')`
    ).run(
      userIds[0],
      'Application SC-2026-104218: Installation in Progress',
      'Sample demo record: Mounting rails and inverter delivery scheduled with our Pune installation crew.'
    );
  }

  // Sample Demo Testimonials (clearly marked is_demo = 1)
  const existingFb = db.prepare('SELECT COUNT(*) AS count FROM feedback').get().count;
  if (existingFb === 0) {
    const demoReviews = [
      {
        user_id: userIds[1],
        customer_name: 'Priya Nair',
        location: 'Bengaluru, Karnataka',
        system_summary: '5 kW Hybrid Rooftop System',
        rating: 5,
        comment:
          'From BESCOM feasibility paperwork to inverter commissioning, SolarConnect handled everything transparently. My monthly bill dropped from ₹6,800 to minimal fixed charges.',
      },
      {
        user_id: userIds[0],
        customer_name: 'Aarav Sharma',
        location: 'Pune, Maharashtra',
        system_summary: '3 kW On-Grid Rooftop System',
        rating: 5,
        comment:
          'The subsidy checklist and live application tracker kept me informed at every stage. Clean wiring and neat elevated structure on our terrace.',
      },
      {
        user_id: userIds[2],
        customer_name: 'Rajeshwar Patel',
        location: 'Ahmedabad, Gujarat',
        system_summary: '2 kW On-Grid Rooftop System',
        rating: 4,
        comment:
          'Very accurate cost & payback calculator! The registration guidance helped us keep all DISCOM documents ready before applying on the national portal.',
      },
    ];
    for (const r of demoReviews) {
      db.prepare(
        `INSERT INTO feedback (user_id, customer_name, location, system_summary, rating, comment, is_demo, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, 1, 1)`
      ).run(r.user_id, r.customer_name, r.location, r.system_summary, r.rating, r.comment);
    }
  }

  return { seeded: true };
}

if (require.main === module) {
  seedDatabase({ force: true })
    .then((res) => {
      console.log('Seed completed:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
