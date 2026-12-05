import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  Lock,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { apiRequest, downloadProtectedFile, fetchProtectedBlobUrl } from '../utils/api';
import { APPLICATION_STATUSES, formatINR } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = ['#16A34A', '#F59E0B', '#0B192C'];

export default function AdminDashboard() {
  const { user, loading, liveTick, showToast } = useAuth();

  const [tab, setTab] = useState('applications');
  const [overview, setOverview] = useState(null);

  // Applications filters
  const [apps, setApps] = useState([]);
  const [appPagination, setAppPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [appFilters, setAppFilters] = useState({ q: '', status: '', systemType: '', demo: '' });
  const [selectedApp, setSelectedApp] = useState(null);
  const [selectedCustomerProfile, setSelectedCustomerProfile] = useState(null);
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [docPreview, setDocPreview] = useState(null);
  const [statusUpdateForm, setStatusUpdateForm] = useState({
    status: 'Under Verification',
    installationStage: '',
    adminRemarks: '',
  });

  // Customers filters
  const [customers, setCustomers] = useState([]);
  const [custPagination, setCustPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [custQ, setCustQ] = useState('');

  // Service Requests
  const [services, setServices] = useState([]);
  const [srvFilter, setSrvFilter] = useState({ q: '', status: '' });

  // Enquiries
  const [enquiries, setEnquiries] = useState([]);

  const fetchOverview = useCallback(async () => {
    const data = await apiRequest('/admin/overview');
    setOverview(data);
  }, []);

  const fetchApplications = useCallback(
    async (page = 1) => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '8',
        q: appFilters.q,
        status: appFilters.status,
        systemType: appFilters.systemType,
        demo: appFilters.demo,
      });
      const data = await apiRequest(`/admin/applications?${params.toString()}`);
      setApps(data.applications || []);
      setAppPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    },
    [appFilters]
  );

  const fetchCustomers = useCallback(
    async (page = 1) => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        q: custQ,
      });
      const data = await apiRequest(`/admin/customers?${params.toString()}`);
      setCustomers(data.customers || []);
      setCustPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    },
    [custQ]
  );

  const fetchServices = useCallback(async () => {
    const params = new URLSearchParams({
      q: srvFilter.q,
      status: srvFilter.status,
    });
    const data = await apiRequest(`/admin/service-requests?${params.toString()}`);
    setServices(data.serviceRequests || []);
  }, [srvFilter]);

  const fetchEnquiries = useCallback(async () => {
    const data = await apiRequest('/admin/enquiries');
    setEnquiries(data.enquiries || []);
  }, []);

  useEffect(() => {
    document.title = 'Admin Operations Panel – SolarConnect';
    if (user?.role === 'admin') {
      fetchOverview();
      fetchApplications(appPagination.page);
      fetchCustomers(custPagination.page);
      fetchServices();
      fetchEnquiries();
    }
  }, [
    user,
    liveTick,
    fetchOverview,
    fetchApplications,
    fetchCustomers,
    fetchServices,
    fetchEnquiries,
  ]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        Verifying administrator privileges...
      </div>
    );
  }

  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-900">
            403 – Administrator Access Only
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This portal is restricted exclusively to authorized SolarConnect administrators. Your
            current account (<strong>{user.email}</strong>) has customer access.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl bg-solar-green px-5 py-2.5 text-sm font-bold text-white hover:bg-solar-greenDark"
            >
              Go to Customer Dashboard
            </Link>
            <Link
              to="/admin/login"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-navy-900 hover:bg-slate-50"
            >
              Admin Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const closeDossierModal = () => {
    if (docPreview?.url) URL.revokeObjectURL(docPreview.url);
    setDocPreview(null);
    setSelectedApp(null);
    setSelectedCustomerProfile(null);
  };

  const openManageModal = async (app) => {
    if (docPreview?.url) URL.revokeObjectURL(docPreview.url);
    setDocPreview(null);
    setSelectedApp(app);
    setSelectedCustomerProfile(null);
    setStatusUpdateForm({
      status: app.status,
      installationStage: app.installation_stage || '',
      adminRemarks: app.admin_remarks || '',
    });
    setLoadingDossier(true);
    try {
      const full = await apiRequest(`/admin/applications/${app.id}`);
      if (full?.application) setSelectedApp(full.application);
      if (full?.customer) setSelectedCustomerProfile(full.customer);
    } catch {
      // keep list item data if detail fetch fails
    } finally {
      setLoadingDossier(false);
    }
  };

  const handlePreviewDocument = async (doc) => {
    try {
      if (docPreview?.url) URL.revokeObjectURL(docPreview.url);
      const { url, mimeType } = await fetchProtectedBlobUrl(
        `/applications/documents/${doc.id}/download`
      );
      setDocPreview({
        id: doc.id,
        name: doc.original_name,
        mimeType: doc.mime_type || mimeType,
        url,
      });
    } catch (err) {
      showToast('Preview Unavailable', err.message, 'warning');
    }
  };

  const handleExportSingleJson = (app) => {
    const payload = {
      exportedAt: new Date().toISOString(),
      application: app,
      customerAccount: selectedCustomerProfile,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${app.application_uid}-full-registration.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleUpdateApplicationStatus = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    try {
      await apiRequest(`/admin/applications/${selectedApp.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(statusUpdateForm),
      });
      showToast(
        'Application Updated',
        `${selectedApp.application_uid} → ${statusUpdateForm.status}`,
        'success'
      );
      closeDossierModal();
      fetchOverview();
      fetchApplications(appPagination.page);
    } catch (err) {
      showToast('Update Failed', err.message, 'warning');
    }
  };

  const handleVerifyDocument = async (docId, verificationStatus) => {
    const note =
      verificationStatus === 'Rejected'
        ? window.prompt('Reason for rejecting document (sent to customer):', 'Document unclear, please re-upload.')
        : 'Verified by SolarConnect Admin';
    if (verificationStatus === 'Rejected' && note === null) return;

    try {
      await apiRequest(`/admin/documents/${docId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus, verificationNote: note || '' }),
      });
      showToast('Document Updated', `Marked as ${verificationStatus}`, 'success');
      fetchOverview();
      await fetchApplications(appPagination.page);
      if (selectedApp) {
        const refreshed = await apiRequest(`/admin/applications/${selectedApp.id}`);
        if (refreshed?.application) setSelectedApp(refreshed.application);
      }
    } catch (err) {
      showToast('Verification Failed', err.message, 'warning');
    }
  };

  const handleUpdateServiceStatus = async (srvId, status) => {
    try {
      await apiRequest(`/admin/service-requests/${srvId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          adminNotes: `Status set to ${status} by operations team.`,
        }),
      });
      showToast('Service Ticket Updated', `Marked ${status}`, 'success');
      fetchServices();
      fetchOverview();
    } catch (err) {
      showToast('Update Error', err.message, 'warning');
    }
  };

  const handleUpdateEnquiryStatus = async (id, status) => {
    try {
      await apiRequest(`/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      fetchEnquiries();
      fetchOverview();
    } catch (err) {
      showToast('Error', err.message, 'warning');
    }
  };

  const kpis = overview?.kpis;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-navy-900 p-6 text-white shadow-xl sm:p-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-solar-yellow/20 px-3 py-0.5 text-xs font-bold text-solar-yellow">
            <ShieldCheck className="h-3.5 w-3.5" /> Authorized Administrator Panel
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
            SolarConnect Operations & Verification Hub
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Manage solar registrations, verify documents, dispatch service technicians, and export
            reports in real time.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadProtectedFile('/admin/export/customers.csv', 'solarconnect-customers.csv')
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <FileSpreadsheet className="h-4 w-4 text-solar-yellow" /> Export Customers CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadProtectedFile(
                `/admin/export/applications.csv${appFilters.status ? `?status=${encodeURIComponent(appFilters.status)}` : ''}`,
                'solarconnect-applications.csv'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-solar-yellow px-4 py-2.5 text-xs font-extrabold text-navy-900 hover:bg-amber-300"
          >
            <Download className="h-4 w-4" /> Export Applications CSV
          </button>
        </div>
      </div>

      {/* 6 Primary KPI Cards */}
      {kpis && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">Total Customers</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
              {kpis.totalCustomers}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">Total Applications</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
              {kpis.totalApplications}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-amber-800">Pending Review</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-amber-700">
              {kpis.pendingApplications}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-emerald-800">Approved & Active</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-solar-green">
              {kpis.approvedRegistrations}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold text-slate-500">Completed Installs</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">
              {kpis.completedInstallations}
            </p>
          </div>
          <div className="rounded-2xl border border-navy-900 bg-navy-900 p-4 text-white shadow-sm">
            <p className="text-[11px] font-semibold text-slate-300">Installed Capacity</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-solar-yellow">
              {kpis.totalInstalledCapacityKw} kW
            </p>
            <p className="text-[10px] text-slate-300">
              ({kpis.totalRegisteredCapacityKw} kW registered)
            </p>
          </div>
        </div>
      )}

      {/* Charts */}
      {overview?.charts && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
            <h2 className="font-display text-sm font-bold text-navy-900">
              Applications by Lifecycle Status
            </h2>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.charts.statusBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} interval={0} angle={-12} height={45} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Applications" fill="#16A34A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
            <h2 className="font-display text-sm font-bold text-navy-900">
              System Architecture Mix
            </h2>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={overview.charts.systemTypeBreakdown}
                    dataKey="count"
                    nameKey="systemType"
                    cx="50%"
                    cy="50%"
                    outerRadius={72}
                    label={({ systemType, count }) => `${systemType}: ${count}`}
                  >
                    {overview.charts.systemTypeBreakdown.map((entry, idx) => (
                      <Cell key={entry.systemType} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'applications', label: `Applications (${appPagination.total})` },
          { id: 'customers', label: `Customers (${custPagination.total})` },
          { id: 'services', label: `Service Requests (${services.length})` },
          { id: 'enquiries', label: `Enquiries (${enquiries.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === t.id
                ? 'bg-navy-900 text-solar-yellow'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* APPLICATIONS TAB */}
      {tab === 'applications' && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search ID, name, DISCOM..."
                value={appFilters.q}
                onChange={(e) => setAppFilters({ ...appFilters, q: e.target.value })}
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-solar-green focus:outline-none"
              />
            </div>
            <select
              value={appFilters.status}
              onChange={(e) => setAppFilters({ ...appFilters, status: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={appFilters.systemType}
              onChange={(e) => setAppFilters({ ...appFilters, systemType: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All System Types</option>
              <option value="On-Grid">On-Grid</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Off-Grid">Off-Grid</option>
            </select>
            <select
              value={appFilters.demo}
              onChange={(e) => setAppFilters({ ...appFilters, demo: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Records (Live + Demo)</option>
              <option value="real">Live Customer Records Only</option>
              <option value="demo">Demo Sample Records Only</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Application ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">System</th>
                  <th className="px-4 py-3">DISCOM / Location</th>
                  <th className="px-4 py-3">Docs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-navy-900">
                      <div>{app.application_uid}</div>
                      {Boolean(app.is_demo) && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                          Demo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-navy-900">{app.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {app.mobile} • {app.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-solar-green">{app.capacity_kw} kW</span>{' '}
                      <span className="text-xs text-slate-600">{app.system_type}</span>
                      <div className="text-[11px] text-slate-400">
                        Est. {formatINR(app.estimated_final_cost)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div className="font-medium text-navy-900">{app.discom}</div>
                      <div>
                        {app.district}, {app.state}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {app.documents?.length || 0} file(s)
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openManageModal(app)}
                        className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-solar-yellow hover:bg-navy-800"
                      >
                        Inspect All Data & Files
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {appPagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {appPagination.page} of {appPagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={appPagination.page <= 1}
                  onClick={() => fetchApplications(appPagination.page - 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={appPagination.page >= appPagination.totalPages}
                  onClick={() => fetchApplications(appPagination.page + 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <Users className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search customers by name, email, mobile, or district..."
              value={custQ}
              onChange={(e) => setCustQ(e.target.value)}
              className="w-full text-sm focus:outline-none"
            />
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Applications</th>
                  <th className="px-4 py-3">Total Capacity</th>
                  <th className="px-4 py-3">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-bold text-navy-900">{c.full_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{c.email}</div>
                      <div>{c.mobile}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.district ? `${c.district}, ` : ''}
                      {c.state || '—'} {c.pin_code || ''}
                    </td>
                    <td className="px-4 py-3 font-semibold">{c.application_count}</td>
                    <td className="px-4 py-3 font-bold text-solar-green">{c.total_capacity_kw} kW</td>
                    <td className="px-4 py-3 text-xs">
                      {c.is_demo ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                          Demo
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                          Live
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SERVICE REQUESTS TAB */}
      {tab === 'services' && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Search service ticket ID, customer, service type..."
              value={srvFilter.q}
              onChange={(e) => setSrvFilter({ ...srvFilter, q: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={srvFilter.status}
              onChange={(e) => setSrvFilter({ ...srvFilter, status: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Service Statuses</option>
              <option value="Requested">Requested</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-bold text-navy-900">
                      <Wrench className="mr-1.5 inline h-4 w-4 text-solar-green" />
                      {srv.ticket_uid} – {srv.service_type}
                    </p>
                    <p className="text-xs text-slate-500">
                      {srv.customer_name} • {srv.mobile} • {srv.preferred_date} ({srv.preferred_slot})
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-navy-900">
                    {srv.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600">{srv.address}</p>
                {srv.description && (
                  <p className="mt-1 text-xs italic text-slate-500">“{srv.description}”</p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleUpdateServiceStatus(srv.id, st)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        srv.status === st
                          ? 'border-solar-green bg-solar-green text-white'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ENQUIRIES TAB */}
      {tab === 'enquiries' && (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {enquiries.map((enq) => (
            <div key={enq.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="font-display text-base font-bold text-navy-900">{enq.name}</p>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  {enq.status}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {enq.phone} • {enq.email} {enq.city_state ? `• ${enq.city_state}` : ''}
              </p>
              <p className="mt-2 text-xs font-bold text-navy-900">{enq.subject}</p>
              <p className="mt-1 text-xs text-slate-600">{enq.message}</p>
              <div className="mt-3 flex gap-2">
                {['New', 'Contacted', 'Resolved'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateEnquiryStatus(enq.id, st)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                      enq.status === st
                        ? 'border-navy-900 bg-navy-900 text-solar-yellow'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FULL CUSTOMER REGISTRATION DOSSIER & UPDATE MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-extrabold text-navy-900">
                    Registration Dossier: {selectedApp.application_uid}
                  </h2>
                  <StatusBadge status={selectedApp.status} />
                  {Boolean(selectedApp.is_demo) && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                      Demo Record
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Submitted: {new Date(selectedApp.created_at).toLocaleString('en-IN')} • Last
                  Updated: {new Date(selectedApp.updated_at).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadProtectedFile(
                      `/applications/${selectedApp.id}/receipt`,
                      `SolarConnect-Receipt-${selectedApp.application_uid}.pdf`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-solar-yellow hover:bg-navy-800"
                >
                  <FileText className="h-3.5 w-3.5" /> PDF Receipt
                </button>
                <button
                  type="button"
                  onClick={() => handleExportSingleJson(selectedApp)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-navy-900 hover:bg-slate-50"
                >
                  <FileJson className="h-3.5 w-3.5 text-solar-green" /> Export JSON
                </button>
                <button
                  type="button"
                  onClick={closeDossierModal}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>

            {loadingDossier && (
              <p className="mt-3 text-xs font-semibold text-slate-500">
                Loading full registration dossier...
              </p>
            )}

            {/* Complete Customer-Submitted Registration Data */}
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-navy-900">
                  1. Customer & Address Details
                </h3>
                <dl className="mt-3 space-y-1.5">
                  <div>
                    <dt className="text-slate-500">Full Name</dt>
                    <dd className="font-bold text-navy-900">{selectedApp.full_name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Mobile / Email</dt>
                    <dd className="font-semibold text-slate-800">
                      {selectedApp.mobile} • {selectedApp.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Residential / Install Address</dt>
                    <dd className="font-medium text-slate-800">
                      {selectedApp.residential_address}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">District / State / PIN</dt>
                    <dd className="font-semibold text-slate-800">
                      {selectedApp.district}, {selectedApp.state} – {selectedApp.pin_code}
                    </dd>
                  </div>
                  {selectedCustomerProfile && (
                    <div>
                      <dt className="text-slate-500">Customer Account ID</dt>
                      <dd className="font-medium text-slate-700">
                        User #{selectedCustomerProfile.id} (Joined{' '}
                        {new Date(selectedCustomerProfile.created_at).toLocaleDateString('en-IN')})
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-navy-900">
                  2. Electricity & Property Details
                </h3>
                <dl className="mt-3 space-y-1.5">
                  <div>
                    <dt className="text-slate-500">Consumer Connection No.</dt>
                    <dd className="font-bold text-navy-900">{selectedApp.consumer_number}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">DISCOM</dt>
                    <dd className="font-semibold text-slate-800">{selectedApp.discom}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Property Type</dt>
                    <dd className="font-medium text-slate-800">{selectedApp.property_type}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Avg. Monthly Electricity Bill</dt>
                    <dd className="font-bold text-solar-green">
                      {formatINR(selectedApp.avg_monthly_bill)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Subsidy Documentation Assist</dt>
                    <dd className="font-semibold text-slate-800">
                      {selectedApp.apply_subsidy_assist ? 'Requested (Yes)' : 'Not Requested (No)'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-navy-900">
                  3. Solar System & Financials
                </h3>
                <dl className="mt-3 space-y-1.5">
                  <div>
                    <dt className="text-slate-500">Capacity & Architecture</dt>
                    <dd className="font-bold text-navy-900">
                      {selectedApp.capacity_kw} kW ({selectedApp.system_type})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Rooftop Availability & Area</dt>
                    <dd className="font-medium text-slate-800">
                      {selectedApp.rooftop_availability}
                      {selectedApp.rooftop_area_sqft
                        ? ` (${selectedApp.rooftop_area_sqft} sq.ft)`
                        : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Installation Readiness & Preferred Date</dt>
                    <dd className="font-medium text-slate-800">
                      {selectedApp.installation_status_input}
                      {selectedApp.preferred_install_date
                        ? ` • Target: ${selectedApp.preferred_install_date}`
                        : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Est. Cost / Subsidy / Net</dt>
                    <dd className="font-bold text-navy-900">
                      {formatINR(selectedApp.estimated_cost)} −{' '}
                      <span className="text-solar-green">
                        {formatINR(selectedApp.estimated_subsidy)}
                      </span>{' '}
                      = {formatINR(selectedApp.estimated_final_cost)}
                    </dd>
                  </div>
                  {selectedApp.notes && (
                    <div>
                      <dt className="text-slate-500">Customer Notes</dt>
                      <dd className="rounded bg-white p-1.5 italic text-slate-700">
                        “{selectedApp.notes}”
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Documents Review & Inline File Preview */}
            <div className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                4. All Uploaded Customer Files ({selectedApp.documents?.length || 0})
              </h3>
              <div className="mt-2.5 space-y-2">
                {(selectedApp.documents || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No documents attached.</p>
                ) : (
                  selectedApp.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-navy-900">{doc.original_name}</p>
                        <p className="text-[11px] text-slate-500">
                          <span className="font-semibold uppercase">
                            {doc.doc_type.replace(/_/g, ' ')}
                          </span>{' '}
                          • {doc.mime_type} • {(Number(doc.size_bytes || 0) / 1024).toFixed(1)} KB •
                          Status:{' '}
                          <span
                            className={`font-bold ${
                              doc.verification_status === 'Verified'
                                ? 'text-solar-green'
                                : doc.verification_status === 'Rejected'
                                ? 'text-rose-600'
                                : 'text-amber-600'
                            }`}
                          >
                            {doc.verification_status}
                          </span>
                          {doc.verification_note ? ` (${doc.verification_note})` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {doc.stored_name !== 'demo-placeholder.pdf' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePreviewDocument(doc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 font-semibold text-sky-900 hover:bg-sky-100"
                            >
                              <Eye className="h-3.5 w-3.5" /> Preview
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadProtectedFile(
                                  `/applications/documents/${doc.id}/download`,
                                  doc.original_name
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-navy-900 hover:bg-slate-50"
                            >
                              <Download className="h-3.5 w-3.5" /> Download
                            </button>
                          </>
                        ) : (
                          <span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500">
                            Sample Demo Placeholder
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleVerifyDocument(doc.id, 'Verified')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyDocument(doc.id, 'Rejected')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-700"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {docPreview && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-300 bg-slate-950">
                  <div className="flex items-center justify-between bg-navy-900 px-4 py-2 text-xs text-white">
                    <span className="font-bold">Secure Preview: {docPreview.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(docPreview.url);
                        setDocPreview(null);
                      }}
                      className="rounded bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25"
                    >
                      Close Preview
                    </button>
                  </div>
                  {docPreview.mimeType.startsWith('image/') ? (
                    <img
                      src={docPreview.url}
                      alt={docPreview.name}
                      className="mx-auto max-h-96 object-contain p-4"
                    />
                  ) : (
                    <iframe
                      title={docPreview.name}
                      src={docPreview.url}
                      className="h-96 w-full bg-white"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Timeline History */}
            {(selectedApp.timeline || []).length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
                  <Clock className="h-3.5 w-3.5 text-solar-amber" /> Application Status History
                </h3>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {selectedApp.timeline.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
                    >
                      <p className="font-bold text-navy-900">
                        {ev.status} {ev.stage ? `• ${ev.stage}` : ''}
                      </p>
                      {ev.remarks && <p className="mt-0.5 text-slate-600">{ev.remarks}</p>}
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {new Date(ev.created_at).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Status Update Form */}
            <form onSubmit={handleUpdateApplicationStatus} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Application Status
                  </label>
                  <select
                    value={statusUpdateForm.status}
                    onChange={(e) =>
                      setStatusUpdateForm({ ...statusUpdateForm, status: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold"
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Installation Stage Label
                  </label>
                  <input
                    type="text"
                    value={statusUpdateForm.installationStage}
                    onChange={(e) =>
                      setStatusUpdateForm({
                        ...statusUpdateForm,
                        installationStage: e.target.value,
                      })
                    }
                    placeholder="Auto-filled if left blank"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Admin Remarks (Visible to Customer & Sent in Live Alert)
                </label>
                <textarea
                  rows={2}
                  value={statusUpdateForm.adminRemarks}
                  onChange={(e) =>
                    setStatusUpdateForm({ ...statusUpdateForm, adminRemarks: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  placeholder="Enter verification note, schedule update, or rejection reason..."
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setStatusUpdateForm((prev) => ({
                      ...prev,
                      status: 'Approved',
                      installationStage: 'Engineering & Subsidy Readiness Approved',
                    }))
                  }
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  Quick Select: Approved
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-solar-green px-6 py-2.5 text-sm font-extrabold text-white hover:bg-solar-greenDark"
                >
                  Save & Notify Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
