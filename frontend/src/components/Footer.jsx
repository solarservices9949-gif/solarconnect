import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Mail, MapPin, Phone, Sun } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-solar-yellow text-navy-900">
                <Sun className="h-5 w-5 stroke-[2.4]" />
              </div>
              <span className="font-display text-xl font-extrabold text-white">
                Solar<span className="text-solar-yellow">Connect</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              End-to-end solar system registration, engineering installation, DISCOM documentation
              guidance, and lifecycle maintenance services across India.
            </p>
            <p className="mt-4 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-relaxed text-amber-200/90">
              Disclaimer: SolarConnect is an independent private solar service platform and is not
              affiliated with the Government of India or MNRE. Official subsidy applications must
              be submitted at{' '}
              <a
                href="https://pmsuryaghar.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-white"
              >
                pmsuryaghar.gov.in
              </a>
              .
            </p>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/register-solar" className="hover:text-solar-yellow">
                  Register Solar System
                </Link>
              </li>
              <li>
                <Link to="/calculator" className="hover:text-solar-yellow">
                  Solar Cost & Subsidy Calculator
                </Link>
              </li>
              <li>
                <Link to="/subsidy" className="hover:text-solar-yellow">
                  PM Surya Ghar Subsidy Guide
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-solar-yellow">
                  Installation & Maintenance Services
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-solar-yellow">
                  Track Application Status
                </Link>
              </li>
            </ul>
          </div>

          {/* Governance & Support */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Resources & Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="https://pmsuryaghar.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white"
                >
                  Official National Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-solar-yellow">
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-solar-yellow">
                  Administrator Portal
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-solar-yellow">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-solar-yellow">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Contact Desk</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-solar-yellow" />
                <span>SolarConnect Engineering Hub, Koregaon Park, Pune, Maharashtra 411001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-solar-green" />
                <a href="tel:+919876543210" className="hover:text-white">
                  +91 98765 43210
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-solar-yellow" />
                <a href="mailto:support@solarconnect.in" className="hover:text-white">
                  support@solarconnect.in
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} SolarConnect Energy Services Pvt. Ltd. All rights reserved.</p>
          <p>Clean Energy Engineering • Net-Metering Guidance • Certified O&M</p>
        </div>
      </div>
    </footer>
  );
}
