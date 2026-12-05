import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, ShieldCheck, Wrench } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { INDIAN_STATES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

export default function ServicesPage() {
  const { user, showToast } = useAuth();
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({
    customerName: '',
    mobile: '',
    email: '',
    serviceType: 'New Solar Panel Installation',
    systemCapacityKw: '3',
    address: '',
    state: 'Maharashtra',
    pinCode: '',
    preferredDate: '',
    preferredSlot: '10:00 AM – 01:00 PM',
    description: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    document.title = 'Solar Installation & Maintenance Services – SolarConnect';
    apiRequest('/services/catalog')
      .then((d) => setServices(d.services || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.full_name || '',
        mobile: prev.mobile || user.mobile || '',
        email: prev.email || user.email || '',
        address: prev.address || user.address || '',
        state: user.state || prev.state,
        pinCode: prev.pinCode || user.pin_code || '',
      }));
    }
  }, [user]);

  const selectService = (name) => {
    setForm((prev) => ({ ...prev, serviceType: name }));
    const el = document.getElementById('book-service-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);
    setBusy(true);
    try {
      const res = await apiRequest('/services', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setConfirmation(res);
      showToast('Appointment Booked', res.serviceRequest.ticket_uid, 'success');
      setForm((prev) => ({ ...prev, description: '', preferredDate: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
          Certified Engineering & O&M
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
          Solar Installation, Registration & Maintenance Services
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Select any solar service below and schedule a certified engineer visit at your preferred
          date and time slot.
        </p>
      </div>

      {/* 7 Service Cards */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-solar-green/50 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-solar-green">
                  {srv.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> {srv.turnaround}
                </span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-navy-900">{srv.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{srv.summary}</p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <div>
                <p className="text-[11px] text-slate-400">Starting Estimate</p>
                <p className="text-sm font-extrabold text-navy-900">{srv.startingPrice}</p>
              </div>
              <button
                type="button"
                onClick={() => selectService(srv.name)}
                className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-solar-yellow transition hover:bg-navy-800"
              >
                Book Service
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Booking Form */}
      <div
        id="book-service-form"
        className="mt-12 grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <Wrench className="h-3.5 w-3.5" /> Schedule Service Appointment
          </div>
          <h2 className="mt-3 font-display text-2xl font-extrabold text-navy-900">
            Book a Certified Solar Technician
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every service booking generates a real-time ticket ID (`SRV-2026-XXXX`) tracked inside
            your Customer Dashboard and managed by our dispatch team.
          </p>

          <img
            src="/images/rooftop-installation.jpg"
            alt="Solar maintenance and installation engineers"
            className="mt-6 h-56 w-full rounded-2xl object-cover"
          />

          <div className="mt-5 flex items-center gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
            <ShieldCheck className="h-5 w-5 shrink-0 text-solar-green" />
            <span>
              Safety-certified technicians equipped with thermal cameras, IV-curve testers, and
              soft-water cleaning kits.
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Service Option *</label>
              <select
                value={form.serviceType}
                onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                System Capacity (kW)
              </label>
              <input
                type="number"
                min={1}
                step="0.5"
                value={form.systemCapacityKw}
                onChange={(e) => setForm({ ...form, systemCapacityKw: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Customer Name *</label>
              <input
                type="text"
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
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
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">State</label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">Service Address *</label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                placeholder="Complete rooftop / site address"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Preferred Date *</label>
              <input
                type="date"
                required
                value={form.preferredDate}
                onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Preferred Time Slot</label>
              <select
                value={form.preferredSlot}
                onChange={(e) => setForm({ ...form, preferredSlot: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              >
                <option>09:00 AM – 12:00 PM</option>
                <option>10:00 AM – 01:00 PM</option>
                <option>02:00 PM – 05:00 PM</option>
                <option>04:00 PM – 06:30 PM</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Issue / Requirement Notes
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              placeholder="Describe inverter error code, cleaning access, capacity expansion goals, etc."
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}

          {confirmation && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-solar-green" />
              <div>
                <p className="font-bold">
                  {confirmation.message} (Ticket: {confirmation.serviceRequest.ticket_uid})
                </p>
                <p className="mt-0.5">
                  Scheduled request for {confirmation.serviceRequest.preferred_date} (
                  {confirmation.serviceRequest.preferred_slot}).
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-solar-green px-6 py-3.5 text-sm font-extrabold text-white hover:bg-solar-greenDark disabled:opacity-60"
          >
            <Calendar className="h-4 w-4" />
            {busy ? 'Booking Appointment...' : 'Confirm Service Appointment'}
          </button>
        </form>
      </div>
    </div>
  );
}
