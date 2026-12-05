import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const { user, adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Administrator Sign In – SolarConnect';
    if (user?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await adminLogin(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="bg-navy-900 p-7 text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-solar-yellow/20 px-3 py-1 text-xs font-bold text-solar-yellow">
            <ShieldCheck className="h-4 w-4" /> Authorized Personnel Only
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold">
            SolarConnect Admin Portal
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            Access to customer registrations, uploaded verification documents, and operations
            analytics is strictly restricted to authorized administrators.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-7">
          {user && user.role !== 'admin' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              You are currently signed in as customer <strong>{user.email}</strong>. Sign in with
              an authorized administrator account below to switch sessions.
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-700">Administrator Email *</label>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-navy-900 focus:outline-none"
              placeholder="admin@solarconnect.in"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Password *</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-navy-900 focus:outline-none"
              placeholder="Enter administrator password"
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-extrabold text-solar-yellow hover:bg-navy-800 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {busy ? 'Verifying Credentials...' : 'Sign In to Admin Portal'}
          </button>

          <p className="text-center text-xs text-slate-500">
            Are you a solar customer?{' '}
            <Link to="/login" className="font-bold text-solar-green hover:underline">
              Go to Customer Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
