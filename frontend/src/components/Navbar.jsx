import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/register-solar', label: 'Register Solar' },
  { to: '/services', label: 'Services' },
  { to: '/subsidy', label: 'Subsidy Guide' },
  { to: '/calculator', label: 'Calculator' },
  { to: '/track', label: 'Track Status' },
];

export default function Navbar() {
  const { user, logout, notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-navy-800/40 bg-navy-900/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-solar-yellow to-solar-amber text-navy-900 shadow-md transition-transform group-hover:scale-105">
            <Sun className="h-6 w-6 stroke-[2.4]" />
          </div>
          <div>
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              Solar<span className="text-solar-yellow">Connect</span>
            </span>
            <p className="hidden text-[10px] font-medium uppercase tracking-wider text-emerald-300 sm:block">
              Registration & Installation
            </p>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/10 text-solar-yellow'
                    : 'text-slate-200 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-lg border border-white/15 bg-white/5 p-2 text-slate-200 hover:bg-white/10 hover:text-white"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-solar-yellow px-1 text-[10px] font-bold text-navy-900">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                      <span className="text-sm font-bold text-navy-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-solar-green hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                              n.is_read ? 'opacity-75' : 'bg-emerald-50/40'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-navy-900">{n.title}</p>
                              {!n.is_read && (
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-solar-green" />
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {user.role === 'admin' ? (
                <Link
                  to="/admin"
                  className="hidden items-center gap-1.5 rounded-lg bg-solar-yellow px-3.5 py-2 text-sm font-bold text-navy-900 transition hover:bg-amber-300 sm:inline-flex"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Panel
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className="hidden items-center gap-1.5 rounded-lg bg-solar-green px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-solar-greenDark sm:inline-flex"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="hidden items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 sm:inline-flex"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-lg border border-white/20 px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/10"
              >
                Sign In
              </Link>
              <Link
                to="/register-solar"
                className="rounded-lg bg-solar-yellow px-4 py-2 text-sm font-bold text-navy-900 shadow hover:bg-amber-300"
              >
                Register Solar
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-200 hover:bg-white/10 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-navy-950 px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-white/10 text-solar-yellow' : 'text-slate-200 hover:bg-white/5'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
              {user ? (
                <>
                  <Link
                    to={user.role === 'admin' ? '/admin' : '/dashboard'}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-solar-green px-4 py-2.5 text-center text-sm font-bold text-white"
                  >
                    {user.role === 'admin' ? 'Open Admin Panel' : 'Open Customer Dashboard'}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg border border-white/20 px-4 py-2 text-sm font-medium text-slate-200"
                  >
                    Sign Out ({user.full_name})
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-white/20 px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Sign In / Create Account
                  </Link>
                  <Link
                    to="/register-solar"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-solar-yellow px-4 py-2.5 text-center text-sm font-bold text-navy-900"
                  >
                    Register Your Solar System
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
