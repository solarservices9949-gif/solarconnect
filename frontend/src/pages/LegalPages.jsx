import React, { useEffect } from 'react';

export function PrivacyPolicyPage() {
  useEffect(() => {
    document.title = 'Privacy Policy – SolarConnect';
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="font-display text-3xl font-extrabold text-navy-900">Privacy Policy</h1>
        <p className="mt-2 text-xs text-slate-500">Effective Date: December 2026</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-display text-lg font-bold text-navy-900">
              1. Information We Collect
            </h2>
            <p className="mt-1">
              SolarConnect collects customer contact details (name, email, phone, address),
              electricity utility details (DISCOM, consumer number, monthly bill), solar system
              specifications, and verification documents (electricity bills, identity/address
              proofs, rooftop photos) solely to deliver solar registration, engineering assessment,
              and maintenance services.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-navy-900">
              2. Document Protection & Access Control
            </h2>
            <p className="mt-1">
              Uploaded customer documents are stored outside public web directories and served only
              through authenticated, role-verified endpoints accessible exclusively to the owning
              customer and authorized SolarConnect administrators.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-navy-900">
              3. Data Sharing & Government Portals
            </h2>
            <p className="mt-1">
              We never sell customer data to third-party marketers. Official subsidy applications
              on https://pmsuryaghar.gov.in/ are submitted separately by the customer on the
              government portal under its own privacy terms.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  useEffect(() => {
    document.title = 'Terms & Conditions – SolarConnect';
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="font-display text-3xl font-extrabold text-navy-900">Terms & Conditions</h1>
        <p className="mt-2 text-xs text-slate-500">Effective Date: December 2026</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-display text-lg font-bold text-navy-900">
              1. Independent Service Platform
            </h2>
            <p className="mt-1">
              SolarConnect operates as a private solar engineering, registration facilitation, and
              maintenance service provider. SolarConnect is not affiliated with the Government of
              India, MNRE, or state electricity boards (DISCOMs).
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-navy-900">
              2. Cost, Generation & Subsidy Estimates
            </h2>
            <p className="mt-1">
              Figures displayed in the Solar Cost Calculator and registration summary are indicative
              estimates. Final system pricing requires physical rooftop verification, and government
              subsidy approval or disbursement under PM Surya Ghar: Muft Bijli Yojana is strictly
              governed by official portal rules at https://pmsuryaghar.gov.in/.
            </p>
          </section>
          <section>
            <h2 className="font-display text-lg font-bold text-navy-900">
              3. Customer Responsibilities
            </h2>
            <p className="mt-1">
              Customers must provide accurate electricity connection numbers and authentic documents
              for DISCOM feasibility and safety compliance.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
