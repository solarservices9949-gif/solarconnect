const PDFDocument = require('pdfkit');

function formatINR(amount) {
  return `INR ${Number(amount || 0).toLocaleString('en-IN')}`;
}

function streamApplicationReceiptPdf(res, application, documents = []) {
  const doc = new PDFDocument({ margin: 48, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="SolarConnect-Receipt-${application.application_uid}.pdf"`
  );

  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 98).fill('#0B192C');
  doc.fillColor('#FACC15').fontSize(22).font('Helvetica-Bold').text('SolarConnect', 48, 30);
  doc
    .fillColor('#DCFCE7')
    .fontSize(10)
    .font('Helvetica')
    .text('Solar System Registration & Installation Services Platform', 48, 58);

  doc
    .fillColor('#FFFFFF')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text(`Receipt ID: ${application.application_uid}`, 350, 34, { align: 'right', width: 195 });
  doc
    .fillColor('#CBD5E1')
    .fontSize(9)
    .font('Helvetica')
    .text(`Issued: ${new Date().toLocaleDateString('en-IN')}`, 350, 52, {
      align: 'right',
      width: 195,
    });
  doc
    .fillColor('#86EFAC')
    .fontSize(9)
    .font('Helvetica-Bold')
    .text(`Status: ${application.status}`, 350, 68, { align: 'right', width: 195 });

  doc.moveDown(3.2);
  let y = 122;

  // Section Helper
  const sectionTitle = (title) => {
    doc.fillColor('#0B192C').fontSize(12).font('Helvetica-Bold').text(title, 48, y);
    y += 18;
    doc.moveTo(48, y - 3).lineTo(547, y - 3).strokeColor('#E2E8F0').lineWidth(1).stroke();
    y += 6;
  };

  const row = (label, value) => {
    doc.fillColor('#475569').fontSize(9.5).font('Helvetica-Bold').text(label, 48, y, { width: 170 });
    doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica').text(String(value || '—'), 225, y, { width: 320 });
    y += 17;
  };

  sectionTitle('Customer & Electricity Connection Details');
  row('Applicant Full Name', application.full_name);
  row('Mobile / Email', `${application.mobile} | ${application.email}`);
  row(
    'Installation Address',
    `${application.residential_address}, ${application.district}, ${application.state} - ${application.pin_code}`
  );
  row('DISCOM / Consumer No.', `${application.discom} | ${application.consumer_number}`);
  row('Property Type', application.property_type);
  row('Avg. Monthly Electricity Bill', formatINR(application.avg_monthly_bill));

  y += 8;
  sectionTitle('Registered Solar System Specifications');
  row('Application ID', application.application_uid);
  row('Solar Capacity & Type', `${application.capacity_kw} kW (${application.system_type})`);
  row('Rooftop Availability', `${application.rooftop_availability}${application.rooftop_area_sqft ? ` (${application.rooftop_area_sqft} sq.ft)` : ''}`);
  row('Installation Readiness', application.installation_status_input);
  row('Current Stage', application.installation_stage);
  row('Submitted On', new Date(application.created_at).toLocaleString('en-IN'));

  y += 8;
  sectionTitle('Indicative Cost & Subsidy Summary');
  row('Estimated System Cost', formatINR(application.estimated_cost));
  row('Estimated Eligible Subsidy*', formatINR(application.estimated_subsidy));
  row('Estimated Net Payable*', formatINR(application.estimated_final_cost));

  y += 8;
  sectionTitle('Uploaded Documents Verification');
  if (!documents.length) {
    row('Documents', 'No documents uploaded yet.');
  } else {
    documents.forEach((d) => {
      row(d.doc_type.replace(/_/g, ' ').toUpperCase(), `${d.original_name} [${d.verification_status}]`);
    });
  }

  y += 16;
  doc
    .rect(48, y, 499, 64)
    .fillAndStroke('#F0FDF4', '#86EFAC');
  doc
    .fillColor('#14532D')
    .fontSize(8.5)
    .font('Helvetica-Bold')
    .text('IMPORTANT NOTICE & SUBSIDY DISCLAIMER', 58, y + 10);
  doc
    .fillColor('#166534')
    .fontSize(8)
    .font('Helvetica')
    .text(
      '*SolarConnect is an independent private solar registration & installation facilitation platform and is NOT affiliated with the Government of India or MNRE. Official government subsidies under PM Surya Ghar: Muft Bijli Yojana must be applied for at https://pmsuryaghar.gov.in/ and are subject to government eligibility and DISCOM approval.',
      58,
      y + 23,
      { width: 479 }
    );

  doc.end();
}

module.exports = { streamApplicationReceiptPdf };
