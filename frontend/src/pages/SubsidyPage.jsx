import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { SUBSIDY_CHECKLIST } from '../utils/constants';
import { apiRequest } from '../utils/api';
import StatusBadge from '../components/StatusBadge';

export default function SubsidyPage() {
  const [checked, setChecked] = useState({});
  const [trackUid, setTrackUid] = useState('');
  const [trackContact, setTrackContact] = useState('');
  const [trackData, setTrackData] = useState(null);
  const [trackErr, setTrackErr] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    document.title = 'PM Surya Ghar Subsidy Assistance – SolarConnect';
  }, []);

  const toggleItem = (id) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = Object.values(checked).filter(Boolean).length;

  const handleTrack = async (e) => {
    e.preventDefault();
    setTracking(true);
    setTrackErr('');
    setTrackData(null);
    try {
      const data = await apiRequest(
        `/public/track?applicationUid=${encodeURIComponent(trackUid)}&contact=${encodeURIComponent(trackContact)}`
      );
      setTrackData(data);
    } catch (err) {
      setTrackErr(err.message);
    } finally {
      setTracking(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Official Portal Disclaimer */}
      <div className="rounded-3xl bg-navy-900 p-8 text-white shadow-xl sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-solar-yellow/20 px-3.5 py-1 text-xs font-bold text-solar-yellow">
            Government Solar Subsidy Guidance
          </span>
          <a
            href="https://pmsuryaghar.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-solar-yellow px-4 py-2 text-xs font-extrabold text-navy-900 hover:bg-amber-300"
          >
            Visit Official Govt Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
          PM Surya Ghar: Muft Bijli Yojana – Assistance & Checklist
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Learn how central financial assistance works for residential rooftop solar systems, verify
          your document readiness, and understand how SolarConnect assists you alongside your
          official National Portal application.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-solar-yellow" />
          <div>
            <strong>Important Platform Distinction:</strong> SolarConnect is a private solar
            engineering and registration facilitation platform. We are{' '}
            <strong>NOT affiliated with the Government of India, MNRE, or any DISCOM</strong>, and
            we <strong>do not guarantee subsidy approval or disbursement</strong>. Registering on
            SolarConnect initiates our service & documentation assistance; official government
            subsidy applications must be filed directly on{' '}
            <a
              href="https://pmsuryaghar.gov.in/"
              target="_blank"
              rel="noreferrer"
              className="font-bold underline hover:text-white"
            >
              https://pmsuryaghar.gov.in/
            </a>
            .
          </div>
        </div>
      </div>

      {/* Subsidy Structure & Eligibility */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-navy-900">
              Indicative Central Subsidy Structure (Residential On-Grid)
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Solar Capacity</th>
                    <th className="py-2.5 pr-4">Indicative Subsidy Formula</th>
                    <th className="py-2.5">Max Indicative CFA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="py-3 pr-4 font-bold text-navy-900">1 kW</td>
                    <td className="py-3 pr-4">₹30,000 / kW</td>
                    <td className="py-3 font-bold text-solar-green">₹30,000</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-navy-900">2 kW</td>
                    <td className="py-3 pr-4">₹30,000 / kW</td>
                    <td className="py-3 font-bold text-solar-green">₹60,000</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-navy-900">3 kW & Above</td>
                    <td className="py-3 pr-4">₹60,000 + ₹18,000 for 3rd kW (capped)</td>
                    <td className="py-3 font-bold text-solar-green">₹78,000</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-bold text-navy-900">RWA / Housing Society</td>
                    <td className="py-3 pr-4">Common facilities up to 500 kW</td>
                    <td className="py-3 font-bold text-solar-green">₹18,000 / kW</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-navy-900">
              Subsidy Eligibility Criteria
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-solar-green" />
                Applicant must be an Indian citizen owning a house with a valid residential
                electricity connection from a state/local DISCOM.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-solar-green" />
                The rooftop solar system must be grid-connected (On-Grid / eligible grid-interactive)
                and use ALMM-approved DCR solar modules installed by a registered vendor.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-solar-green" />
                The household must not have previously availed any central rooftop solar subsidy on
                the same electricity connection.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-solar-green" />
                Commercial, industrial, and pure Off-Grid systems do not qualify for PM Surya Ghar
                residential household subsidy.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-navy-900">
              Step-by-Step Subsidy Application Guidance
            </h2>
            <ol className="mt-4 space-y-3 text-sm text-slate-700">
              <li>
                <strong>1. Prepare & Verify with SolarConnect:</strong> Register your system on
                SolarConnect so our team validates your consumer number, sanctioned load, and
                documents.
              </li>
              <li>
                <strong>2. Register on National Portal:</strong> Visit{' '}
                <a
                  href="https://pmsuryaghar.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-solar-green underline"
                >
                  pmsuryaghar.gov.in
                </a>
                , select your State & DISCOM, and submit your Consumer Number and mobile OTP.
              </li>
              <li>
                <strong>3. DISCOM Feasibility & Installation:</strong> Once DISCOM feasibility is
                granted, proceed with DCR panel installation and upload installation details.
              </li>
              <li>
                <strong>4. Net Meter & Commissioning Certificate:</strong> After DISCOM inspection
                and net-meter installation, upload bank details & cancelled cheque on the National
                Portal for direct DBT subsidy review.
              </li>
            </ol>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/register-solar"
                className="inline-flex items-center gap-2 rounded-xl bg-solar-green px-5 py-2.5 text-sm font-bold text-white hover:bg-solar-greenDark"
              >
                Start Registration on SolarConnect <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/calculator"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-navy-900 hover:bg-slate-50"
              >
                Estimate Your Subsidy
              </Link>
            </div>
          </div>
        </div>

        {/* Checklist & Quick Tracker */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-solar-green" />
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Required Document Checklist
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-solar-green">
                {completedCount}/{SUBSIDY_CHECKLIST.length} Ready
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Tick off items as you gather them before applying.
            </p>
            <div className="mt-4 space-y-3">
              {SUBSIDY_CHECKLIST.map((item) => (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                    checked[item.id]
                      ? 'border-solar-green bg-emerald-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checked[item.id])}
                    onChange={() => toggleItem(item.id)}
                    className="mt-1 h-4 w-4 accent-solar-green"
                  />
                  <div>
                    <p className="text-sm font-bold text-navy-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{item.detail}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-navy-900" />
              <h2 className="font-display text-lg font-bold text-navy-900">
                Track Subsidy Readiness Status
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Check your SolarConnect registration & documentation readiness in real time.
            </p>
            <form onSubmit={handleTrack} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Application ID (e.g. SC-2026-104218)"
                value={trackUid}
                onChange={(e) => setTrackUid(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Registered Email or Mobile"
                value={trackContact}
                onChange={(e) => setTrackContact(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
              <button
                type="submit"
                disabled={tracking}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-solar-yellow hover:bg-navy-800"
              >
                <Search className="h-4 w-4" />
                {tracking ? 'Checking...' : 'Check Status'}
              </button>
            </form>

            {trackErr && <p className="mt-3 text-xs font-semibold text-rose-600">{trackErr}</p>}

            {trackData && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-navy-900">
                    {trackData.application.application_uid}
                  </span>
                  <StatusBadge status={trackData.application.status} />
                </div>
                <p className="mt-2 text-slate-700">
                  <strong>Stage:</strong> {trackData.application.installation_stage}
                </p>
                <p className="mt-1 text-slate-700">
                  <strong>Subsidy Assist:</strong>{' '}
                  {trackData.application.apply_subsidy_assist ? 'Enabled' : 'Not Requested'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
