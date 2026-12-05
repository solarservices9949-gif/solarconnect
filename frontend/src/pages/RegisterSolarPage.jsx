import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  FileUp,
  Lock,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';
import { apiRequest, downloadProtectedFile } from '../utils/api';
import {
  CAPACITY_OPTIONS,
  DISCOM_OPTIONS,
  INDIAN_STATES,
  INSTALLATION_READINESS_OPTIONS,
  PROPERTY_TYPES,
  ROOFTOP_OPTIONS,
  SYSTEM_TYPES,
  formatINR,
} from '../utils/constants';
import { useAuth } from '../context/AuthContext';

export default function RegisterSolarPage() {
  const { user, applySession, showToast } = useAuth();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    residentialAddress: '',
    state: searchParams.get('state') || 'Maharashtra',
    district: '',
    pinCode: '',
    consumerNumber: '',
    discom: DISCOM_OPTIONS[0],
    customDiscom: '',
    propertyType: PROPERTY_TYPES[0],
    avgMonthlyBill: searchParams.get('bill') || '4000',
    capacityKw: Number(searchParams.get('capacity')) || 3,
    systemType: searchParams.get('systemType') || 'On-Grid',
    rooftopAvailability: ROOFTOP_OPTIONS[0],
    rooftopAreaSqft: '320',
    installationStatusInput: INSTALLATION_READINESS_OPTIONS[0],
    preferredInstallDate: '',
    applySubsidyAssist: true,
    notes: '',
  });

  const [files, setFiles] = useState({
    electricityBill: null,
    identityProof: null,
    addressProof: null,
    rooftopPhoto: null,
  });

  const [estimate, setEstimate] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);

  useEffect(() => {
    document.title = 'Register Solar System – SolarConnect';
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.full_name || '',
        mobile: prev.mobile || user.mobile || '',
        email: prev.email || user.email || '',
        residentialAddress: prev.residentialAddress || user.address || '',
        state: user.state || prev.state,
        district: prev.district || user.district || '',
        pinCode: prev.pinCode || user.pin_code || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest('/public/calculate', {
          method: 'POST',
          body: JSON.stringify({
            monthlyBill: Number(form.avgMonthlyBill) || 3500,
            capacityKw: Number(form.capacityKw) || 3,
            systemType: form.systemType,
            location: form.state,
            propertyType: form.propertyType,
          }),
        });
        if (active) setEstimate(res);
      } catch {
        // ignore
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.avgMonthlyBill, form.capacityKw, form.systemType, form.state, form.propertyType]);

  const effectiveDiscom = useMemo(
    () => (form.discom === 'Other State DISCOM' ? form.customDiscom.trim() || 'Other DISCOM' : form.discom),
    [form.discom, form.customDiscom]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (form.mobile.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!user && form.password.length < 6) {
      setError('Please set a password of at least 6 characters to create your SolarConnect account.');
      return;
    }
    if (!files.electricityBill) {
      setError('Please upload your latest electricity bill (PDF, JPG, or PNG).');
      return;
    }
    if (!files.identityProof) {
      setError('Please upload your identity proof document.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries({
        fullName: form.fullName,
        mobile: form.mobile,
        email: form.email,
        residentialAddress: form.residentialAddress,
        state: form.state,
        district: form.district,
        pinCode: form.pinCode,
        consumerNumber: form.consumerNumber,
        discom: effectiveDiscom,
        propertyType: form.propertyType,
        avgMonthlyBill: form.avgMonthlyBill,
        capacityKw: form.capacityKw,
        systemType: form.systemType,
        rooftopAvailability: form.rooftopAvailability,
        rooftopAreaSqft: form.rooftopAreaSqft,
        installationStatusInput: form.installationStatusInput,
        preferredInstallDate: form.preferredInstallDate,
        applySubsidyAssist: String(form.applySubsidyAssist),
        notes: form.notes,
      }).forEach(([k, v]) => fd.append(k, v));

      if (!user) fd.append('password', form.password);
      if (files.electricityBill) fd.append('electricityBill', files.electricityBill);
      if (files.identityProof) fd.append('identityProof', files.identityProof);
      if (files.addressProof) fd.append('addressProof', files.addressProof);
      if (files.rooftopPhoto) fd.append('rooftopPhoto', files.rooftopPhoto);

      const data = await apiRequest('/applications', {
        method: 'POST',
        body: fd,
      });

      if (data.token && data.user) {
        await applySession(data.token, data.user);
      }
      setSubmittedResult(data);
      showToast('Registration Confirmed', `Application ID: ${data.application.application_uid}`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    const app = submittedResult.application;
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-xl">
          <div className="flex items-center gap-3 text-solar-green">
            <CheckCircle2 className="h-10 w-10" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">Registration Confirmed</p>
              <h1 className="font-display text-2xl font-extrabold text-navy-900">
                Application ID: {app.application_uid}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-600">
            Your solar system registration has been saved to your SolarConnect account and queued
            for verification. Track every stage live in your Customer Dashboard.
          </p>

          <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Customer Name</p>
              <p className="font-semibold text-navy-900">{app.full_name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">DISCOM & Consumer No.</p>
              <p className="font-semibold text-navy-900">
                {app.discom} • {app.consumer_number}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Registered System</p>
              <p className="font-semibold text-navy-900">
                {app.capacity_kw} kW ({app.system_type})
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Current Status</p>
              <p className="font-bold text-solar-green">{app.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Estimated Final Cost*</p>
              <p className="font-bold text-navy-900">{formatINR(app.estimated_final_cost)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Uploaded Documents</p>
              <p className="font-semibold text-navy-900">
                {submittedResult.documents?.length || 0} file(s) secured
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                downloadProtectedFile(
                  `/applications/${app.id}/receipt`,
                  `SolarConnect-Receipt-${app.application_uid}.pdf`
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-solar-yellow hover:bg-navy-800"
            >
              <Download className="h-4 w-4" />
              Download PDF Receipt
            </button>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-solar-green px-5 py-3 text-sm font-bold text-white hover:bg-solar-greenDark"
            >
              Go to Customer Dashboard
            </Link>
            <button
              type="button"
              onClick={() => setSubmittedResult(null)}
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Register Another System
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
          Customer & System Onboarding
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
          Register Your Solar System
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Complete the customer & rooftop solar registration below. You will receive a unique
          Application ID, downloadable PDF receipt, and real-time verification tracking.
        </p>

        {!user && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            <span>
              <strong>Customer Self-Registration:</strong> Fill in this form and set a password
              below to create your account and register your solar system in one step.
            </span>
            <Link to="/login" className="font-bold text-solar-green underline hover:text-solar-greenDark">
              Already have an account? Sign in
            </Link>
          </div>
        )}

        {user?.role === 'admin' && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            You are currently signed in as an Administrator (<strong>{user.email}</strong>). To
            submit a registration as a new customer, sign out first from the top-right button.
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-8 lg:col-span-8">
          {/* 1. Customer Details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-navy-900">
              1. Customer Profile & Location
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                  placeholder="e.g. Aarav Sharma"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                  placeholder="10-digit mobile number"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  readOnly={Boolean(user)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={`mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none ${
                    user ? 'bg-slate-100 text-slate-600' : ''
                  }`}
                  placeholder="name@example.com"
                />
              </div>
              {!user && (
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Create Dashboard Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                    placeholder="Min. 6 characters (for tracking login)"
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">
                  Residential / Installation Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.residentialAddress}
                  onChange={(e) => setForm({ ...form, residentialAddress: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                  placeholder="House/Plot No, Street, Locality"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">State *</label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">District *</label>
                <input
                  type="text"
                  required
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                  placeholder="e.g. Pune"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">PIN Code *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={form.pinCode}
                  onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                  placeholder="6-digit PIN"
                />
              </div>
            </div>
          </div>

          {/* 2. Electricity Connection & Property */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-navy-900">
              2. Electricity Connection & Property Details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Consumer Electricity Connection No. *
                </label>
                <input
                  type="text"
                  required
                  value={form.consumerNumber}
                  onChange={(e) => setForm({ ...form, consumerNumber: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                  placeholder="Printed on your electricity bill"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Electricity Distribution Company (DISCOM) *
                </label>
                <select
                  value={form.discom}
                  onChange={(e) => setForm({ ...form, discom: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                >
                  {DISCOM_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              {form.discom === 'Other State DISCOM' && (
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Specify Your DISCOM Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.customDiscom}
                    onChange={(e) => setForm({ ...form, customDiscom: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                    placeholder="Enter your electricity board / DISCOM name"
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-slate-700">Property Type *</label>
                <select
                  value={form.propertyType}
                  onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                >
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Average Monthly Electricity Bill (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={300}
                  value={form.avgMonthlyBill}
                  onChange={(e) => setForm({ ...form, avgMonthlyBill: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Solar System Selection */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-navy-900">
              3. Solar System Configuration
            </h2>

            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-700">
                Required Solar Capacity (kW) *
              </label>
              <div className="mt-2 grid grid-cols-5 gap-2.5">
                {CAPACITY_OPTIONS.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setForm({ ...form, capacityKw: kw })}
                    className={`rounded-xl border py-3 text-center transition ${
                      Number(form.capacityKw) === kw
                        ? 'border-solar-green bg-solar-green text-white shadow'
                        : 'border-slate-200 bg-slate-50 text-navy-900 hover:border-solar-green/50'
                    }`}
                  >
                    <span className="block font-display text-lg font-extrabold">{kw}</span>
                    <span className="text-[11px] font-medium">kW</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <label className="text-xs font-semibold text-slate-700">System Type *</label>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {SYSTEM_TYPES.map((st) => (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => setForm({ ...form, systemType: st.value })}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      form.systemType === st.value
                        ? 'border-navy-900 bg-navy-900 text-white shadow'
                        : 'border-slate-200 bg-slate-50 text-navy-900 hover:border-slate-300'
                    }`}
                  >
                    <p className="font-display text-sm font-bold">{st.title}</p>
                    <p
                      className={`mt-1 text-xs ${
                        form.systemType === st.value ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {st.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Rooftop Availability *
                </label>
                <select
                  value={form.rooftopAvailability}
                  onChange={(e) => setForm({ ...form, rooftopAvailability: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                >
                  {ROOFTOP_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Approx. Shadow-Free Roof Area (sq.ft)
                </label>
                <input
                  type="number"
                  min={60}
                  value={form.rooftopAreaSqft}
                  onChange={(e) => setForm({ ...form, rooftopAreaSqft: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Solar Panel Installation Status *
                </label>
                <select
                  value={form.installationStatusInput}
                  onChange={(e) => setForm({ ...form, installationStatusInput: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                >
                  {INSTALLATION_READINESS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Preferred Site Survey / Install Date
                </label>
                <input
                  type="date"
                  value={form.preferredInstallDate}
                  onChange={(e) => setForm({ ...form, preferredInstallDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                />
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
              <input
                type="checkbox"
                checked={form.applySubsidyAssist}
                onChange={(e) => setForm({ ...form, applySubsidyAssist: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-solar-green"
              />
              <span>
                <strong>Include PM Surya Ghar Subsidy Documentation Assistance:</strong> Guide me on
                preparing DISCOM feasibility & documents for applying on{' '}
                <span className="underline">pmsuryaghar.gov.in</span> (subject to eligibility;
                SolarConnect is not a government entity).
              </span>
            </label>

            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-700">
                Installation Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                placeholder="Any rooftop access instructions, elevated structure preference, or phase type (1-phase/3-phase)..."
              />
            </div>
          </div>

          {/* 4. Document Uploads */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900">
                4. Upload Verification Documents
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Lock className="h-3.5 w-3.5 text-solar-green" /> Encrypted & Access-Controlled
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Accepted formats: PDF, JPG, PNG, WEBP (max 8 MB each).
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                {
                  key: 'electricityBill',
                  label: 'Latest Electricity Bill *',
                  required: true,
                },
                {
                  key: 'identityProof',
                  label: 'Identity Proof (Aadhaar / PAN / Voter ID) *',
                  required: true,
                },
                {
                  key: 'addressProof',
                  label: 'Address / Ownership Proof (Optional)',
                  required: false,
                },
                {
                  key: 'rooftopPhoto',
                  label: 'Rooftop Photo (Optional)',
                  required: false,
                },
              ].map((doc) => (
                <label
                  key={doc.key}
                  className={`flex cursor-pointer flex-col justify-between rounded-xl border border-dashed p-4 transition ${
                    files[doc.key]
                      ? 'border-solar-green bg-emerald-50/60'
                      : 'border-slate-300 bg-slate-50 hover:border-solar-green hover:bg-emerald-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-bold text-navy-900">
                      <FileUp className="h-4 w-4 text-solar-green" />
                      {doc.label}
                    </span>
                    {files[doc.key] && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Selected
                      </span>
                    )}
                  </div>
                  <span className="mt-2 truncate text-xs text-slate-600">
                    {files[doc.key]
                      ? `${files[doc.key].name} (${(files[doc.key].size / 1024).toFixed(1)} KB)`
                      : 'Choose file (PDF, JPG, PNG)...'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) =>
                      setFiles((prev) => ({
                        ...prev,
                        [doc.key]: e.target.files?.[0] || null,
                      }))
                    }
                    className="sr-only"
                  />
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              <p>{error}</p>
              {error.toLowerCase().includes('already exists') && (
                <Link to="/login" className="mt-1 inline-block text-xs underline text-navy-900">
                  Sign in to your existing account →
                </Link>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-solar-green px-6 py-4 font-display text-base font-extrabold text-white shadow-lg shadow-green-900/15 transition hover:bg-solar-greenDark disabled:opacity-60"
          >
            <Sun className="h-5 w-5" />
            {submitting
              ? 'Submitting Solar Registration...'
              : 'Submit Solar System Registration & Generate ID'}
          </button>
        </form>

        {/* Live Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-2xl bg-navy-900 p-6 text-white shadow-xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-solar-yellow">
                <Zap className="h-4 w-4" /> Live System Estimate
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold">
                {form.capacityKw} kW {form.systemType}
              </p>
              <p className="text-xs text-slate-300">
                {form.state} • {form.propertyType}
              </p>

              {estimate && (
                <div className="mt-5 space-y-3 border-t border-white/15 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Est. System Cost</span>
                    <span className="font-bold">{formatINR(estimate.estimatedCost)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Est. Subsidy (If Eligible)</span>
                    <span className="font-bold">- {formatINR(estimate.estimatedSubsidy)}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/15 pt-3 text-base">
                    <span className="font-bold text-white">Est. Net Cost</span>
                    <span className="font-display font-extrabold text-solar-yellow">
                      {formatINR(estimate.estimatedFinalCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Est. Monthly Savings</span>
                    <span className="font-semibold text-emerald-300">
                      {formatINR(estimate.estimatedMonthlySavings)}/mo
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Est. Payback</span>
                    <span className="font-semibold">{estimate.paybackYears} Years</span>
                  </div>
                </div>
              )}

              <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                Figures are indicative estimates only. Final cost and subsidy eligibility depend on
                site survey, DISCOM rules, and official government approval.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <ShieldCheck className="h-5 w-5 text-solar-green" />
                What Happens Next?
              </div>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>• Instant Application ID (`SC-2026-XXXXXX`) & PDF receipt</li>
                <li>• Document verification by SolarConnect engineering desk</li>
                <li>• Real-time status updates across all 7 lifecycle stages</li>
                <li>• Dedicated guidance for official PM Surya Ghar portal</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
