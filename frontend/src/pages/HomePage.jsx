import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  Leaf,
  MapPin,
  PhoneCall,
  Send,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  TrendingDown,
  Wrench,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { FAQ_ITEMS } from '../utils/constants';
import SolarCalculatorWidget from '../components/SolarCalculatorWidget';
import { useAuth } from '../context/AuthContext';

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Online Registration',
    desc: 'Submit your electricity consumer number, DISCOM, rooftop details, and bills in under 3 minutes to get a unique Application ID.',
    icon: FileCheck2,
  },
  {
    step: '02',
    title: 'Engineering & Verification',
    desc: 'Our certified engineers verify documents, inspect rooftop shade profile, and finalize 3D system sizing.',
    icon: BadgeCheck,
  },
  {
    step: '03',
    title: 'DISCOM & Subsidy Guidance',
    desc: 'We assist with net-metering feasibility paperwork and guide you on submitting your official subsidy application on pmsuryaghar.gov.in.',
    icon: Building2,
  },
  {
    step: '04',
    title: 'Certified Installation',
    desc: 'Weatherproof mounting, Tier-1 panels, DC/AC surge protection, and clean cabling installed in 2–4 days.',
    icon: Wrench,
  },
  {
    step: '05',
    title: 'Net Meter & Lifetime Care',
    desc: 'Bi-directional net meter commissioning, live tracking, and scheduled panel cleaning & inverter support.',
    icon: Zap,
  },
];

const SOLAR_BENEFITS = [
  {
    title: 'Slash Bills Up to 90%',
    desc: 'Generate your own clean daytime power and export surplus units via DISCOM net metering.',
    icon: TrendingDown,
  },
  {
    title: '25-Year Performance Warranty',
    desc: 'High-efficiency Mono-PERC & TOPCon modules engineered for extreme Indian summers and monsoons.',
    icon: Award,
  },
  {
    title: 'Eco-Friendly & Carbon Negative',
    desc: 'A 3 kW rooftop plant offsets ~3.6 tonnes of CO₂ annually—equivalent to planting 160+ trees.',
    icon: Leaf,
  },
  {
    title: 'Boost Property Value',
    desc: 'Solar-equipped residences and commercial buildings command higher resale appeal and energy resilience.',
    icon: Sun,
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [showcase, setShowcase] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  // Enquiry Form State
  const [enquiry, setEnquiry] = useState({
    name: '',
    email: '',
    phone: '',
    cityState: '',
    subject: 'New Rooftop Solar Consultation',
    message: '',
  });
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryNotice, setEnquiryNotice] = useState(null);

  // Feedback Form State
  const [reviewForm, setReviewForm] = useState({
    customerName: '',
    location: '',
    systemSummary: '',
    rating: 5,
    comment: '',
  });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState(null);

  const loadShowcase = async () => {
    try {
      const data = await apiRequest('/public/showcase');
      setShowcase(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadShowcase();
    document.title = 'SolarConnect – Power Your Future with Clean Solar Energy';
  }, []);

  useEffect(() => {
    if (user) {
      setReviewForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.full_name || '',
        location:
          prev.location ||
          (user.state ? `${user.district ? `${user.district}, ` : ''}${user.state}` : ''),
      }));
    }
  }, [user]);

  const submitEnquiry = async (e) => {
    e.preventDefault();
    setEnquiryBusy(true);
    setEnquiryNotice(null);
    try {
      const res = await apiRequest('/public/enquiries', {
        method: 'POST',
        body: JSON.stringify(enquiry),
      });
      setEnquiryNotice({ type: 'success', text: res.message });
      setEnquiry({
        name: '',
        email: '',
        phone: '',
        cityState: '',
        subject: 'New Rooftop Solar Consultation',
        message: '',
      });
    } catch (err) {
      setEnquiryNotice({ type: 'error', text: err.message });
    } finally {
      setEnquiryBusy(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewBusy(true);
    setReviewMsg(null);
    try {
      await apiRequest('/public/feedback', {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      setReviewMsg({ type: 'success', text: 'Thank you! Your review has been published.' });
      setReviewForm((prev) => ({ ...prev, systemSummary: '', comment: '', rating: 5 }));
      loadShowcase();
    } catch (err) {
      setReviewMsg({ type: 'error', text: err.message });
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="solar-gradient-bg relative overflow-hidden text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(250,204,21,0.16),transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="animate-fade-in-up lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5 text-solar-yellow" />
              End-to-End Solar Registration & Certified Installation
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.35rem]">
              Power Your Future with{' '}
              <span className="bg-gradient-to-r from-solar-yellow via-amber-300 to-emerald-300 bg-clip-text text-transparent">
                Clean Solar Energy
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Register your rooftop solar system online, get step-by-step PM Surya Ghar subsidy
              documentation assistance, track DISCOM & installation milestones in real time, and
              book certified maintenance services.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/register-solar"
                className="inline-flex items-center gap-2 rounded-xl bg-solar-yellow px-6 py-3.5 text-sm font-extrabold text-navy-900 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300"
              >
                Register Your Solar System
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
              >
                Explore Solar Services
              </Link>
            </div>

            <div className="mt-9 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <p className="font-display text-2xl font-extrabold text-solar-yellow">
                  {showcase?.stats?.totalApplications ?? '—'}
                </p>
                <p className="text-xs text-slate-300">
                  Registered Systems{showcase?.demoMode ? ' (Incl. Demo)' : ''}
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-emerald-300">
                  {showcase?.stats?.activeCapacityKw ?? '—'} kW
                </p>
                <p className="text-xs text-slate-300">Active & Approved Capacity</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-white">Up to ₹78k</p>
                <p className="text-xs text-slate-300">Eligible Residential Subsidy*</p>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
              <img
                src="/images/hero-solar-home.jpg"
                alt="Modern residential home with monocrystalline rooftop solar panels"
                className="h-[340px] w-full object-cover sm:h-[430px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-navy-900/85 p-4 backdrop-blur-md">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-solar-yellow">
                    Live Real-Time Tracking
                  </p>
                  <p className="text-sm font-bold text-white">
                    7-Stage Verification & Net-Meter Monitoring
                  </p>
                </div>
                <Link
                  to="/track"
                  className="rounded-lg bg-solar-green px-3.5 py-2 text-xs font-bold text-white hover:bg-solar-greenDark"
                >
                  Track Application
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROCESS EXPLANATION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
            How SolarConnect Works
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
            5 Transparent Steps from Registration to Clean Power
          </h2>
          <p className="mt-3 text-slate-600">
            Every stage is tracked in real time inside your Customer Dashboard with verified
            document checklists and instant notifications.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {PROCESS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="group relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-solar-green/50 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-solar-green transition group-hover:bg-solar-green group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-2xl font-extrabold text-slate-200 group-hover:text-solar-amber/60">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE CALCULATOR */}
      <section className="bg-slate-100/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
                Instant Financial Estimate
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-navy-900">
                Calculate Your Solar Savings & Payback
              </h2>
            </div>
            <Link
              to="/calculator"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-solar-green"
            >
              Open Full Calculator Page <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <SolarCalculatorWidget />
        </div>
      </section>

      {/* GOVERNMENT SUBSIDY SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-navy-900 p-8 text-white shadow-2xl lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-solar-yellow/15 px-3 py-1 text-xs font-bold text-solar-yellow">
              PM Surya Ghar: Muft Bijli Yojana Guidance
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
              Government Solar Subsidy Assistance
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Eligible residential households installing grid-connected rooftop solar can apply for
              central financial assistance on the National Portal:
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs text-slate-300">1 kW System</p>
                <p className="mt-1 font-display text-xl font-extrabold text-solar-yellow">
                  ₹30,000
                </p>
                <p className="text-[11px] text-emerald-300">Indicative CFA</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs text-slate-300">2 kW System</p>
                <p className="mt-1 font-display text-xl font-extrabold text-solar-yellow">
                  ₹60,000
                </p>
                <p className="text-[11px] text-emerald-300">Indicative CFA</p>
              </div>
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-4">
                <p className="text-xs text-emerald-100">3 kW & Above</p>
                <p className="mt-1 font-display text-xl font-extrabold text-solar-yellow">
                  ₹78,000
                </p>
                <p className="text-[11px] text-emerald-200">Capped Residential Max</p>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3.5 text-xs text-amber-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-solar-yellow" />
              <p>
                <strong>Clear Distinction:</strong> Registering on SolarConnect initiates our
                private engineering, documentation & DISCOM facilitation service. We are{' '}
                <strong>not affiliated with the Government of India</strong> and do not guarantee
                subsidy approval. Official subsidy applications must be completed on{' '}
                <a
                  href="https://pmsuryaghar.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline hover:text-white"
                >
                  https://pmsuryaghar.gov.in/
                </a>
                .
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/subsidy"
                className="inline-flex items-center gap-2 rounded-xl bg-solar-green px-5 py-3 text-sm font-bold text-white hover:bg-solar-greenDark"
              >
                View Eligibility & Checklist <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://pmsuryaghar.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
              >
                Official Govt Portal <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src="/images/rooftop-installation.jpg"
              alt="Solar engineers installing rooftop solar panels"
              className="h-80 w-full rounded-2xl object-cover shadow-lg lg:h-[380px]"
            />
          </div>
        </div>
      </section>

      {/* BENEFITS OF SWITCHING */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl shadow-xl">
                <img
                  src="/images/solar-neighborhood.jpg"
                  alt="Clean solar powered neighborhood"
                  className="h-80 w-full object-cover lg:h-[420px]"
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
                Why Go Solar Today
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
                Benefits of Switching to Clean Rooftop Solar
              </h2>
              <p className="mt-3 text-slate-600">
                Lock in predictable clean electricity for 25+ years and protect your home or
                business against rising utility tariffs.
              </p>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {SOLAR_BENEFITS.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div
                      key={b.title}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-solar-yellow">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-navy-900">
                        {b.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600">{b.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CUSTOMER TESTIMONIALS & FEEDBACK */}
      <section className="bg-slate-100/80 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
                Customer Voices
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-navy-900">
                Trusted by Solar Homeowners & Businesses
              </h2>
            </div>
            {showcase?.demoMode && (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                Sample Demo Reviews Marked Clearly
              </span>
            )}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {(showcase?.testimonials || []).slice(0, 6).map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-solar-amber">
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    {Boolean(t.is_demo) && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                        Sample Demo
                      </span>
                    )}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700">“{t.comment}”</p>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="font-display text-sm font-bold text-navy-900">{t.customer_name}</p>
                  <p className="text-xs text-slate-500">
                    {t.location}
                    {t.system_summary ? ` • ${t.system_summary}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Submit Feedback Box */}
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h3 className="font-display text-lg font-bold text-navy-900">
              Share Your SolarConnect Experience
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Customer reviews are stored live in our database and displayed above immediately.
            </p>
            <form onSubmit={submitReview} className="mt-4 grid gap-4 sm:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={reviewForm.customerName}
                onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="City, State"
                value={reviewForm.location}
                onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
              <input
                type="text"
                placeholder="System (e.g. 3 kW On-Grid)"
                value={reviewForm.systemSummary}
                onChange={(e) => setReviewForm({ ...reviewForm, systemSummary: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              />
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
              <textarea
                required
                rows={2}
                placeholder="Write your feedback about our registration, installation, or support..."
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-solar-green focus:outline-none sm:col-span-3"
              />
              <button
                type="submit"
                disabled={reviewBusy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-solar-yellow transition hover:bg-navy-800 disabled:opacity-60"
              >
                {reviewBusy ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
            {reviewMsg && (
              <p
                className={`mt-3 text-xs font-semibold ${
                  reviewMsg.type === 'success' ? 'text-solar-green' : 'text-rose-600'
                }`}
              >
                {reviewMsg.text}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
            Frequently Asked Questions
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-navy-900">
            Clear Answers Before You Go Solar
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-display text-sm font-bold text-navy-900 sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-solar-green' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CONTACT, ENQUIRY & GOOGLE MAPS */}
      <section id="contact" className="bg-navy-900 py-16 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-widest text-solar-yellow">
              Talk to Solar Engineers
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold">
              Contact & Site Survey Enquiry
            </h2>
            <p className="mt-3 text-sm text-slate-300">
              Have questions about roof feasibility, sanctioned load upgrades, or subsidy paperwork?
              Send an enquiry directly to our engineering team.
            </p>

            <form onSubmit={submitEnquiry} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  value={enquiry.name}
                  onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-solar-yellow focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number *"
                  value={enquiry.phone}
                  onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-solar-yellow focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={enquiry.email}
                  onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-solar-yellow focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="City & State"
                  value={enquiry.cityState}
                  onChange={(e) => setEnquiry({ ...enquiry, cityState: e.target.value })}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-solar-yellow focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Subject"
                value={enquiry.subject}
                onChange={(e) => setEnquiry({ ...enquiry, subject: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-solar-yellow focus:outline-none"
              />
              <textarea
                rows={3}
                required
                placeholder="Tell us about your monthly bill, rooftop size, or service need *"
                value={enquiry.message}
                onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-solar-yellow focus:outline-none"
              />

              <button
                type="submit"
                disabled={enquiryBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-solar-yellow px-6 py-3 text-sm font-extrabold text-navy-900 hover:bg-amber-300 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {enquiryBusy ? 'Sending Enquiry...' : 'Submit Enquiry'}
              </button>

              {enquiryNotice && (
                <div
                  className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold ${
                    enquiryNotice.type === 'success'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-rose-500/20 text-rose-200'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {enquiryNotice.text}
                </div>
              )}
            </form>
          </div>

          <div className="flex flex-col justify-between gap-5 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-navy-950 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-solar-yellow">
                  <MapPin className="h-4 w-4" /> SolarConnect Engineering HQ – Pune, India
                </span>
                <a
                  href="https://maps.google.com/?q=Koregaon+Park,Pune,Maharashtra"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-300 hover:underline"
                >
                  Open in Google Maps
                </a>
              </div>
              <iframe
                title="SolarConnect Headquarters Map"
                src="https://www.google.com/maps?q=Koregaon+Park,Pune,Maharashtra&output=embed"
                className="h-72 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <PhoneCall className="h-5 w-5 text-solar-green" />
                <p className="mt-2 text-sm font-bold">Direct Helpline</p>
                <p className="mt-1 text-xs text-slate-300">Mon–Sat, 9:00 AM – 7:00 PM IST</p>
                <p className="mt-2 text-sm font-bold text-solar-yellow">+91 98765 43210</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <Sun className="h-5 w-5 text-solar-yellow" />
                <p className="mt-2 text-sm font-bold">Pan-India Service Hubs</p>
                <p className="mt-1 text-xs text-slate-300">
                  Pune • Bengaluru • Ahmedabad • Jaipur • Delhi NCR • Chennai
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
