import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileCheck, Search } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { APPLICATION_STATUSES } from '../utils/constants';
import StatusBadge from '../components/StatusBadge';

export default function TrackApplicationPage() {
  const [applicationUid, setApplicationUid] = useState('');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'Track Solar Application – SolarConnect';
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await apiRequest(
        `/public/track?applicationUid=${encodeURIComponent(applicationUid)}&contact=${encodeURIComponent(contact)}`
      );
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const progressSteps = APPLICATION_STATUSES.filter((s) => s !== 'Rejected');
  const currentIdx = result ? progressSteps.indexOf(result.application.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
          Real-Time Registration Lookup
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
          Track Your Solar Application Status
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter your SolarConnect Application ID and registered Email or Mobile number to view
          live verification, document status, and installation progress.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:grid-cols-12"
      >
        <input
          type="text"
          required
          placeholder="Application ID (e.g. SC-2026-104218)"
          value={applicationUid}
          onChange={(e) => setApplicationUid(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-solar-green focus:outline-none sm:col-span-5"
        />
        <input
          type="text"
          required
          placeholder="Registered Email or Mobile"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-solar-green focus:outline-none sm:col-span-4"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-solar-yellow hover:bg-navy-800 sm:col-span-3"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Searching...' : 'Track Now'}
        </button>
      </form>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold text-navy-900">
                  {result.application.application_uid}
                </span>
                {result.application.is_demo && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                    Demo Record
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Applicant: {result.application.applicant_masked} • {result.application.district},{' '}
                {result.application.state} • {result.application.capacity_kw} kW (
                {result.application.system_type})
              </p>
            </div>
            <StatusBadge status={result.application.status} />
          </div>

          {/* Step Progress */}
          {result.application.status !== 'Rejected' && (
            <div className="grid gap-2 sm:grid-cols-6">
              {progressSteps.map((step, i) => {
                const done = i <= currentIdx;
                return (
                  <div
                    key={step}
                    className={`rounded-xl border p-3 text-center ${
                      done
                        ? 'border-solar-green bg-emerald-50 text-solar-greenDark'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <CheckCircle2
                      className={`mx-auto h-4 w-4 ${done ? 'text-solar-green' : 'text-slate-300'}`}
                    />
                    <p className="mt-1.5 text-[11px] font-bold leading-tight">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-2xl bg-slate-50 p-4 text-sm">
            <p className="font-bold text-navy-900">
              Current Stage: {result.application.installation_stage}
            </p>
            {result.application.admin_remarks && (
              <p className="mt-1 text-xs text-slate-600">
                Engineering Note: {result.application.admin_remarks}
              </p>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                <Clock className="h-4 w-4 text-solar-green" /> Status Timeline
              </h3>
              <div className="mt-3 space-y-3">
                {result.timeline.map((item, idx) => (
                  <div key={idx} className="border-l-2 border-solar-green pl-3">
                    <p className="text-xs font-bold text-navy-900">
                      {item.status} {item.stage ? `• ${item.stage}` : ''}
                    </p>
                    {item.remarks && <p className="text-xs text-slate-600">{item.remarks}</p>}
                    <p className="text-[10px] text-slate-400">
                      {new Date(item.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                <FileCheck className="h-4 w-4 text-solar-amber" /> Document Verification
              </h3>
              <div className="mt-3 space-y-2">
                {result.documents.length === 0 ? (
                  <p className="text-xs text-slate-500">No documents listed.</p>
                ) : (
                  result.documents.map((d, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold uppercase text-slate-700">
                        {d.doc_type.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`font-bold ${
                          d.verification_status === 'Verified'
                            ? 'text-solar-green'
                            : d.verification_status === 'Rejected'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {d.verification_status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
