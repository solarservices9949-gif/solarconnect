import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileUp,
  Plus,
  Save,
  Sun,
  User,
  Wrench,
} from 'lucide-react';
import { apiRequest, downloadProtectedFile } from '../utils/api';
import { APPLICATION_STATUSES, INDIAN_STATES, formatINR } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function CustomerDashboard() {
  const {
    user,
    loading,
    liveTick,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    refreshProfile,
    showToast,
  } = useAuth();

  const [tab, setTab] = useState('applications');
  const [applications, setApplications] = useState([]);
  const [serviceRequests, setServiceRequests] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [uploadingAppId, setUploadingAppId] = useState(null);

  // Profile edit state
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    mobile: '',
    address: '',
    state: 'Maharashtra',
    district: '',
    pinCode: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  // Quick service booking
  const [svcForm, setSvcForm] = useState({
    serviceType: 'Solar Panel Maintenance',
    systemCapacityKw: '3',
    preferredDate: '',
    preferredSlot: '10:00 AM – 01:00 PM',
    description: '',
  });
  const [svcBusy, setSvcBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [appsData, srvData] = await Promise.all([
        apiRequest('/applications/my'),
        apiRequest('/services/my'),
      ]);
      setApplications(appsData.applications || []);
      setServiceRequests(srvData.serviceRequests || []);
    } catch {
      // ignore
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Customer Dashboard – SolarConnect';
    if (user) {
      loadData();
      setProfileForm({
        fullName: user.full_name || '',
        mobile: user.mobile || '',
        address: user.address || '',
        state: user.state || 'Maharashtra',
        district: user.district || '',
        pinCode: user.pin_code || '',
      });
    }
  }, [user, liveTick, loadData]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        Loading your SolarConnect dashboard...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleUploadDoc = async (appId, docType, file) => {
    if (!file) return;
    setUploadingAppId(appId);
    try {
      const fd = new FormData();
      fd.append('docType', docType);
      fd.append('file', file);
      await apiRequest(`/applications/${appId}/documents`, {
        method: 'POST',
        body: fd,
      });
      showToast('Document Uploaded', `${file.name} uploaded for verification.`, 'success');
      await loadData();
    } catch (err) {
      showToast('Upload Failed', err.message, 'warning');
    } finally {
      setUploadingAppId(null);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      await refreshProfile();
      showToast('Profile Updated', 'Your customer profile has been saved.', 'success');
    } catch (err) {
      showToast('Update Error', err.message, 'warning');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleBookService = async (e) => {
    e.preventDefault();
    setSvcBusy(true);
    try {
      const res = await apiRequest('/services', {
        method: 'POST',
        body: JSON.stringify({
          ...svcForm,
          customerName: user.full_name,
          mobile: user.mobile,
          email: user.email,
          address: user.address || applications[0]?.residential_address || 'Registered Address',
          state: user.state || applications[0]?.state || '',
          pinCode: user.pin_code || applications[0]?.pin_code || '',
        }),
      });
      showToast('Service Booked', `Ticket ${res.serviceRequest.ticket_uid} created.`, 'success');
      setSvcForm((prev) => ({ ...prev, preferredDate: '', description: '' }));
      await loadData();
    } catch (err) {
      showToast('Booking Error', err.message, 'warning');
    } finally {
      setSvcBusy(false);
    }
  };

  const totalCapacity = applications.reduce((sum, a) => sum + Number(a.capacity_kw || 0), 0);
  const progressSteps = APPLICATION_STATUSES.filter((s) => s !== 'Rejected');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-navy-900 p-6 text-white shadow-xl sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-bold text-emerald-300">
              Customer Portal • Live Sync Active
            </span>
            {Boolean(user.is_demo) && (
              <span className="rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-bold text-solar-yellow">
                Demo Mode Account
              </span>
            )}
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
            Welcome, {user.full_name}
          </h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            {user.email} • {user.mobile}
            {user.state ? ` • ${user.district ? `${user.district}, ` : ''}${user.state}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/register-solar"
            className="inline-flex items-center gap-2 rounded-xl bg-solar-yellow px-4 py-2.5 text-xs font-extrabold text-navy-900 hover:bg-amber-300 sm:text-sm"
          >
            <Plus className="h-4 w-4" /> Register New Solar System
          </Link>
          <a
            href="https://pmsuryaghar.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10 sm:text-sm"
          >
            Official Subsidy Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Registered Systems</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
            {applications.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Solar Capacity</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-solar-green">
            {totalCapacity} kW
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Service Requests</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
            {serviceRequests.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Unread Alerts</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-solar-amber">
            {unreadCount}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'applications', label: 'My Solar Applications', icon: Sun },
          { id: 'services', label: 'Service Requests', icon: Wrench },
          { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
          { id: 'profile', label: 'My Profile', icon: User },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-navy-900 text-solar-yellow'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: APPLICATIONS */}
      {tab === 'applications' && (
        <div className="mt-6 space-y-6">
          {fetching ? (
            <p className="text-sm text-slate-500">Loading applications...</p>
          ) : applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Sun className="mx-auto h-10 w-10 text-solar-amber" />
              <h2 className="mt-3 font-display text-lg font-bold text-navy-900">
                No Solar Systems Registered Yet
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Start your rooftop solar registration to get an Application ID and track progress.
              </p>
              <Link
                to="/register-solar"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-solar-green px-5 py-2.5 text-sm font-bold text-white hover:bg-solar-greenDark"
              >
                <Plus className="h-4 w-4" /> Register Solar System
              </Link>
            </div>
          ) : (
            applications.map((app) => {
              const currentIdx = progressSteps.indexOf(app.status);
              return (
                <div
                  key={app.id}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-xl font-extrabold text-navy-900">
                          {app.application_uid}
                        </h2>
                        <StatusBadge status={app.status} />
                        {Boolean(app.is_demo) && (
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                            Sample Demo Record
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {app.capacity_kw} kW {app.system_type} • {app.discom} (Consumer:{' '}
                        {app.consumer_number}) • {app.district}, {app.state}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        downloadProtectedFile(
                          `/applications/${app.id}/receipt`,
                          `SolarConnect-Receipt-${app.application_uid}.pdf`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-solar-yellow hover:bg-navy-800"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF Receipt
                    </button>
                  </div>

                  {/* Cost Summary */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Installation Stage</p>
                      <p className="text-xs font-bold text-navy-900">{app.installation_stage}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Est. System Cost</p>
                      <p className="text-xs font-bold text-navy-900">
                        {formatINR(app.estimated_cost)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 p-3">
                      <p className="text-[11px] text-emerald-700">Est. Subsidy (If Eligible)</p>
                      <p className="text-xs font-bold text-solar-green">
                        {formatINR(app.estimated_subsidy)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Est. Net Payable</p>
                      <p className="text-xs font-bold text-navy-900">
                        {formatINR(app.estimated_final_cost)}
                      </p>
                    </div>
                  </div>

                  {/* Progress Tracker */}
                  {app.status !== 'Rejected' && (
                    <div className="mt-5 grid gap-2 sm:grid-cols-6">
                      {progressSteps.map((step, i) => {
                        const done = i <= currentIdx;
                        return (
                          <div
                            key={step}
                            className={`rounded-xl border p-2.5 text-center ${
                              done
                                ? 'border-solar-green bg-emerald-50 text-solar-greenDark'
                                : 'border-slate-200 bg-slate-50 text-slate-400'
                            }`}
                          >
                            <CheckCircle2
                              className={`mx-auto h-4 w-4 ${
                                done ? 'text-solar-green' : 'text-slate-300'
                              }`}
                            />
                            <p className="mt-1 text-[10px] font-bold leading-tight">{step}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {app.admin_remarks && (
                    <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-900">
                      <strong>Engineering Desk Note:</strong> {app.admin_remarks}
                    </div>
                  )}

                  {/* Documents & Timeline */}
                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
                          <FileCheck2 className="h-4 w-4 text-solar-green" /> Documents Verification
                        </h3>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-navy-900 hover:bg-slate-200">
                          <FileUp className="h-3.5 w-3.5 text-solar-green" />
                          {uploadingAppId === app.id ? 'Uploading...' : 'Upload Document'}
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUploadDoc(app.id, 'other', f);
                            }}
                          />
                        </label>
                      </div>
                      <div className="mt-3 space-y-2">
                        {(app.documents || []).map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="truncate font-semibold text-navy-900">
                                {doc.original_name}
                              </p>
                              <p className="text-[11px] uppercase text-slate-400">
                                {doc.doc_type.replace(/_/g, ' ')}
                                {doc.verification_note ? ` • ${doc.verification_note}` : ''}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  doc.verification_status === 'Verified'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : doc.verification_status === 'Rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {doc.verification_status}
                              </span>
                              {doc.stored_name !== 'demo-placeholder.pdf' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadProtectedFile(
                                      `/applications/documents/${doc.id}/download`,
                                      doc.original_name
                                    )
                                  }
                                  className="text-navy-900 hover:text-solar-green"
                                  title="Download"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
                        <Clock className="h-4 w-4 text-solar-amber" /> Live Status History
                      </h3>
                      <div className="mt-3 max-h-44 space-y-2.5 overflow-y-auto pr-1">
                        {(app.timeline || []).map((item) => (
                          <div key={item.id} className="border-l-2 border-solar-green pl-3">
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
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: SERVICE REQUESTS */}
      {tab === 'services' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Your Service Tickets & Appointments
            </h2>
            {serviceRequests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No service requests submitted yet.
              </div>
            ) : (
              serviceRequests.map((srv) => (
                <div
                  key={srv.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-navy-900">
                      {srv.ticket_uid} • {srv.service_type}
                    </span>
                    <span className="rounded-full bg-sky-50 px-3 py-0.5 text-xs font-bold text-sky-800">
                      {srv.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Scheduled Date: {srv.preferred_date} ({srv.preferred_slot})
                  </p>
                  {srv.description && (
                    <p className="mt-2 text-xs text-slate-700">{srv.description}</p>
                  )}
                  {srv.admin_notes && (
                    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      <strong>Technician Update:</strong> {srv.admin_notes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleBookService}
            className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-navy-900">
              Submit Quick Service Request
            </h2>
            <div>
              <label className="text-xs font-semibold text-slate-700">Service Type</label>
              <select
                value={svcForm.serviceType}
                onChange={(e) => setSvcForm({ ...svcForm, serviceType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
              >
                <option>New Solar Panel Installation</option>
                <option>Solar System Registration Assistance</option>
                <option>Solar Panel Maintenance</option>
                <option>Solar Panel Cleaning</option>
                <option>Inverter Repair</option>
                <option>System Inspection & Audit</option>
                <option>Solar Capacity Upgrades</option>
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700">Preferred Date *</label>
                <input
                  type="date"
                  required
                  value={svcForm.preferredDate}
                  onChange={(e) => setSvcForm({ ...svcForm, preferredDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Time Slot</label>
                <select
                  value={svcForm.preferredSlot}
                  onChange={(e) => setSvcForm({ ...svcForm, preferredSlot: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option>09:00 AM – 12:00 PM</option>
                  <option>10:00 AM – 01:00 PM</option>
                  <option>02:00 PM – 05:00 PM</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Details</label>
              <textarea
                rows={3}
                value={svcForm.description}
                onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="Describe your maintenance or inspection requirement..."
              />
            </div>
            <button
              type="submit"
              disabled={svcBusy}
              className="w-full rounded-xl bg-solar-green py-2.5 text-sm font-bold text-white hover:bg-solar-greenDark"
            >
              {svcBusy ? 'Submitting...' : 'Book Appointment'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-navy-900">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-xs font-bold text-solar-green hover:underline"
              >
                Mark All Read
              </button>
            )}
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 py-3.5 ${
                    n.is_read ? 'opacity-70' : ''
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-navy-900">{n.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {new Date(n.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="shrink-0 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PROFILE */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="font-display text-lg font-bold text-navy-900">Customer Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Mobile Number</label>
              <input
                type="tel"
                required
                value={profileForm.mobile}
                onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">Residential Address</label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">State</label>
              <select
                value={profileForm.state}
                onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">District</label>
              <input
                type="text"
                value={profileForm.district}
                onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">PIN Code</label>
              <input
                type="text"
                maxLength={6}
                value={profileForm.pinCode}
                onChange={(e) => setProfileForm({ ...profileForm, pinCode: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={profileSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-solar-yellow hover:bg-navy-800"
          >
            <Save className="h-4 w-4" />
            {profileSaving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      )}
    </div>
  );
}
