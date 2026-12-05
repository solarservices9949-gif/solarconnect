import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck, Sun, UserPlus } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ initialMode = 'login' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    state: 'Maharashtra',
    district: '',
  });
  const [demoInfo, setDemoInfo] = useState({ enabled: false, accounts: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Sign In or Register – SolarConnect';
    apiRequest('/auth/demo-accounts')
      .then((d) => setDemoInfo(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const signedUser =
        mode === 'login'
          ? await login(form.email, form.password)
          : await register(form);
      navigate(signedUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickDemoLogin = async (account) => {
    setError('');
    setBusy(true);
    try {
      const signedUser = await login(account.email, account.password);
      navigate(signedUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="grid gap-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl lg:grid-cols-12">
        {/* Left Banner */}
        <div className="solar-gradient-bg flex flex-col justify-between p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-solar-yellow">
              <Sun className="h-6 w-6" />
              <span className="font-display text-lg font-extrabold">SolarConnect Portal</span>
            </div>
            <h1 className="mt-4 font-display text-2xl font-extrabold">
              {mode === 'login'
                ? 'Welcome Back to Your Solar Hub'
                : 'Create Your Customer Account'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Access your live solar application status, download PDF receipts, manage verified
              documents, and schedule maintenance visits.
            </p>
          </div>

          {demoInfo.enabled && demoInfo.accounts?.length > 0 && (
            <div className="mt-8 rounded-2xl border border-amber-400/30 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-solar-yellow">
                <ShieldCheck className="h-4 w-4" /> Demo Mode Credentials
              </div>
              <p className="mt-1 text-[11px] text-slate-200">
                Use this clearly labelled sample customer account to evaluate the Customer Dashboard:
              </p>
              <div className="mt-3 space-y-2">
                {demoInfo.accounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={busy}
                    onClick={() => quickDemoLogin(acc)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-navy-900/80 px-3 py-2 text-left text-xs transition hover:border-solar-yellow"
                  >
                    <div>
                      <p className="font-bold text-white">{acc.label}</p>
                      <p className="text-[11px] text-slate-300">{acc.email}</p>
                    </div>
                    <span className="rounded-md bg-solar-yellow px-2 py-1 text-[10px] font-extrabold text-navy-900">
                      Sign In
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Form */}
        <div className="p-8 lg:col-span-7">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                mode === 'login' ? 'bg-white text-navy-900 shadow' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-bold transition ${
                mode === 'register' ? 'bg-white text-navy-900 shadow' : 'text-slate-600'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                      placeholder="10-digit mobile"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">District / City</label>
                    <input
                      type="text"
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                      placeholder="e.g. Pune"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
                placeholder="Minimum 6 characters"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-solar-green px-5 py-3 text-sm font-extrabold text-white hover:bg-solar-greenDark disabled:opacity-60"
            >
              {mode === 'login' ? (
                <>
                  <KeyRound className="h-4 w-4" />
                  {busy ? 'Signing In...' : 'Sign In to Dashboard'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {busy ? 'Creating Account...' : 'Create Customer Account'}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
