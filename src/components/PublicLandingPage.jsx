import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../index.css';
import PublicBackButton from './common/PublicBackButton';
import {
  ShieldCheck, CheckCircle2, Mail, Phone, MapPin,
  ArrowRight, RotateCcw, FileText, Lock, Layers,
} from 'lucide-react';

const PLANS = [
  {
    name: 'Demo Plan',
    price: '₹0',
    period: '25 Free Scans',
    highlight: false,
    desc: 'Starter AI inspection allowance for Guest, Buyer & Seller accounts.',
    features: [
      '25 free lifetime Demo coconut scans',
      'On-device photo, 360° video & tap-audio AI grading',
      'Digital quality report card, PDF share & history',
      'Top up ₹0.59 per 2 scans (4-day validity) after Demo quota',
    ],
  },
  {
    name: 'Gold Plan',
    price: '₹499',
    period: '/ 4 Months',
    highlight: true,
    desc: 'High-volume commercial tier for active farms, mandis & buyers.',
    features: [
      '4,000 AI coconut quality scans valid for 4 months',
      'Unused balance expires cleanly after 4 months',
      'Flexible ₹0.59 / 2-scan (4-day) recharge packs after quota',
      'Verified B2B trade badges & escrow marketplace access',
    ],
  },
  {
    name: 'Diamond Plan',
    price: '₹1,499',
    period: '/ 8 Months',
    highlight: false,
    desc: 'Built for mandi operators, bulk aggregators & enterprise traders.',
    features: [
      '15,000 AI coconut quality scans valid for 8 months',
      'Supports 2 active simultaneous devices & team workflows',
      'Unused balance expires cleanly after 8 months',
      'Flexible ₹0.59 / 2-scan (4-day) recharge packs anytime after quota',
    ],
  },
];

function PublicHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#111111]/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <PublicBackButton dark label="Back" />
          <Link to="/pricing" className="flex items-center gap-3 text-left">
          <img
            src="/iyer-logo.png"
            alt="Pooja Coconut Scan AI"
            width="40"
            height="40"
            className="w-10 h-10 rounded-full object-contain bg-white p-0.5 border border-white/20"
          />
          <div>
            <p className="text-base font-extrabold tracking-tight text-white leading-none">
              Pooja <span className="text-[#4ADE80]">Coconut Scan AI</span>
            </p>
            <p className="text-[11px] text-zinc-400 font-medium mt-1">
              Owned by Global Tubings Components
            </p>
          </div>
        </Link>
        </div>

        <nav className="flex flex-wrap items-center gap-4 text-xs font-semibold text-zinc-300">
          <Link to="/pricing" className="hover:text-white transition-colors">Plans &amp; Charges</Link>
          <Link to="/refund-policy" className="hover:text-white transition-colors">Refund Policy</Link>
          <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
          <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
          <Link to="/contact" className="hover:text-white transition-colors">Contact</Link>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C5CBD4] text-[#111111] font-extrabold hover:brightness-105 transition"
          >
            Admin Login <ArrowRight size={13} />
          </Link>
        </nav>
      </div>
    </header>
  );
}

function PublicFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#0c0c0c] text-zinc-400 text-xs">
      <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-zinc-200 font-semibold">
            &copy; 2026 Pooja Coconut Scan AI. All rights reserved. &bull; Owned by GLOBAL TUBINGS COMPONENTS
          </p>
          <p className="text-zinc-400">
            No 45, Padavattamman Industrial Estate, SIDCO, Ambattur, Tiruvallur, Chennai, Tamil Nadu - 600098
          </p>
          <p className="text-zinc-400">
            Phone:{' '}
            <a href="tel:+919498370926" className="text-[#7DB7E8] hover:underline">+91 9498370926</a>
            {' '}&bull; Email:{' '}
            <a href="mailto:globaltubingscomponents@gmail.com" className="text-[#7DB7E8] hover:underline">globaltubingscomponents@gmail.com</a>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-medium">
          <Link to="/pricing" className="hover:text-white">Pricing</Link>
          <Link to="/refund-policy" className="hover:text-white">Refund Policy</Link>
          <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-white">Terms of Service</Link>
          <Link to="/account-deletion" className="hover:text-white">Account Deletion</Link>
          <Link to="/admin/login" className="text-[#7DB7E8] hover:underline">Admin Console</Link>
        </div>
      </div>
    </footer>
  );
}

export function PublicLandingPage({ initialSection = '' }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (initialSection) {
        const el = document.getElementById(initialSection);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0 });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [initialSection]);

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F5F5] font-sans flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero / Business Overview */}
        <section className="max-w-6xl mx-auto px-5 py-12 md:py-16 grid md:grid-cols-12 gap-8 items-center border-b border-white/10">
          <div className="md:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1C1C1C] border border-white/15 text-[11px] font-semibold text-zinc-200">
              <ShieldCheck size={14} className="text-[#4ADE80]" />
              <span>B2B Agri-Tech Platform &bull; Global Tubings Components</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight text-white">
              AI Coconut Quality Grading &amp;{' '}
              <span className="text-[#4ADE80]">B2B Trade Platform</span>
            </h1>

            <p className="text-sm md:text-base text-zinc-300 leading-relaxed max-w-2xl">
              <strong>Pooja Coconut Scan AI</strong> is a B2B agricultural technology application owned and
              operated by <strong>Global Tubings Components</strong>. It combines on-device image, video, and
              acoustic tap-sound AI grading with structured mandi dispatch verification and transparent trade
              settlements across Tamil Nadu.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#pricing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#4ADE80] text-[#111111] text-xs font-extrabold uppercase tracking-wider hover:brightness-105 transition"
              >
                View Plans &amp; Charges <ArrowRight size={14} />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1C1C1C] border border-white/20 text-white text-xs font-bold uppercase tracking-wider hover:bg-[#292929] transition"
              >
                Business &amp; Contact Details
              </a>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center">
            <div className="bg-[#1C1C1C] border border-white/15 rounded-2xl p-6 w-full max-w-sm space-y-4">
              <img
                src="/login-scan-hero.webp"
                alt="Pooja Coconut Scan AI inspection"
                className="w-48 h-48 mx-auto object-contain"
              />
              <div className="border-t border-white/10 pt-4 space-y-2 text-xs text-zinc-300">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Scan Plans</span>
                  <span className="font-bold text-white">Demo ₹0 · Gold ₹499 · Diamond ₹1,499</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Scan Recharge Packs</span>
                  <span className="font-bold text-white">₹0.59 / 2 scans (4d)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">B2B Trade Facilitation Fee</span>
                  <span className="font-bold text-[#4ADE80]">2% + 18% GST on fee</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Inspection Window</span>
                  <span className="font-bold text-white">7 Calendar Days</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing & Platform Charges */}
        <section id="pricing" className="max-w-6xl mx-auto px-5 py-12 border-b border-white/10">
          <div className="max-w-2xl mb-8">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#4ADE80]">
              Transparent INR Pricing
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
              Subscription Plans &amp; Service Charges
            </h2>
            <p className="text-sm text-zinc-400 mt-2">
              All subscription fees and marketplace facilitation charges are billed transparently in Indian Rupees (INR)
              via authorized RBI-licensed payment gateways.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 border flex flex-col justify-between ${
                  plan.highlight
                    ? 'bg-[#292929] border-[#4ADE80]/60 shadow-lg'
                    : 'bg-[#1C1C1C] border-white/15'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-white">{plan.name}</h3>
                    {plan.highlight && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#4ADE80]/20 text-[#4ADE80] border border-[#4ADE80]/40">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-white">{plan.price}</span>
                    <span className="text-xs font-semibold text-zinc-400">{plan.period}</span>
                  </div>
                  <p className="text-xs text-zinc-300 mt-3 leading-relaxed">{plan.desc}</p>

                  <ul className="mt-5 space-y-2.5 text-xs text-zinc-200">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 size={15} className="text-[#4ADE80] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-zinc-400">
                  Activated inside the Pooja Coconut Scan AI mobile &amp; partner workspace.
                </div>
              </div>
            ))}
          </div>

          {/* Marketplace Transaction Fee Callout */}
          <div className="mt-8 rounded-2xl bg-[#1C1C1C] border border-white/15 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#4ADE80]">
                <Layers size={15} />
                <span>B2B Marketplace Trade &amp; Escrow Facilitation Fee</span>
              </div>
              <p className="text-sm font-bold text-white">
                2% Platform Facilitation Fee + 18% GST on the Platform Fee (per completed B2B trade)
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Order values are settled after the mandatory 7-day buyer delivery inspection window, supported by
                certified mandi weighbridge gross/tare receipts and dispute resolution.
              </p>
            </div>
            <Link
              to="/refund-policy"
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#292929] border border-white/15 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              <RotateCcw size={14} /> View Refund Policy
            </Link>
          </div>
        </section>

        {/* Refund & Compliance Summary + Business Contact */}
        <section id="contact" className="max-w-6xl mx-auto px-5 py-12 grid md:grid-cols-2 gap-8">
          <div className="bg-[#1C1C1C] border border-white/15 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <FileText size={18} className="text-[#4ADE80]" />
              <h2 className="text-lg font-extrabold text-white">About &amp; Registered Ownership</h2>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              <strong>Global Tubings Components</strong> is a registered micro-manufacturing and B2B enterprise based
              in Ambattur Industrial Estate, Chennai, Tamil Nadu, operating the digital platform{' '}
              <strong>Pooja Coconut Scan AI</strong>.
            </p>
            <div className="space-y-2.5 text-xs text-zinc-300 pt-2">
              <p className="flex items-start gap-2.5">
                <MapPin size={15} className="text-[#4ADE80] shrink-0 mt-0.5" />
                <span>
                  No 45, Padavattamman Industrial Estate, SIDCO, Ambattur, Tiruvallur / Chennai, Tamil Nadu - 600098
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail size={15} className="text-[#4ADE80] shrink-0" />
                <a href="mailto:globaltubingscomponents@gmail.com" className="text-[#7DB7E8] hover:underline">
                  globaltubingscomponents@gmail.com
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone size={15} className="text-[#4ADE80] shrink-0" />
                <a href="tel:+919498370926" className="text-white font-semibold hover:underline">
                  +91 9498370926
                </a>
              </p>
            </div>
          </div>

          <div className="bg-[#1C1C1C] border border-white/15 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Lock size={18} className="text-[#4ADE80]" />
              <h2 className="text-lg font-extrabold text-white">Cancellation, Refund &amp; Policies</h2>
            </div>
            <ul className="space-y-2 text-xs text-zinc-300 list-disc pl-4 leading-relaxed">
              <li>
                <strong>B2B Trade Refunds:</strong> If a verified quality/quantity dispute is approved within the 7-day
                inspection window, eligible refunds are processed back to the buyer&apos;s original UPI/bank account
                within <strong>5–7 business days</strong>.
              </li>
              <li>
                <strong>Scan Plans &amp; Recharges:</strong> Demo includes 25 free scans; Gold (₹499 / 4,000 scans for 4
                months), Diamond (₹1,499 / 15,000 scans for 8 months), and ₹0.59 / 2-scan recharge packs (4-day validity)
                are valid for their active window; technical billing issues are reviewed within 7 days.
              </li>
            </ul>
            <div className="pt-2 flex flex-wrap gap-3 text-xs font-bold">
              <Link to="/refund-policy" className="text-[#4ADE80] hover:underline">Full Refund Policy →</Link>
              <Link to="/terms" className="text-[#7DB7E8] hover:underline">Terms of Service →</Link>
              <Link to="/privacy" className="text-[#7DB7E8] hover:underline">Privacy Policy →</Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

export function PublicRefundPolicy() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-slate-200">
        <PublicBackButton />
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Refund &amp; Cancellation Policy</h1>
            <p className="text-xs text-slate-500">
              Pooja Coconut Scan AI (Owned by Global Tubings Components) &middot; Effective Date: October 15, 2026
            </p>
          </div>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">1. B2B Order &amp; Escrow Refunds</h2>
            <p>
              All B2B coconut lot orders include a <strong>7-calendar-day inspection holding window</strong> following
              delivery. If a buyer raises a supported dispute with photographic or weighbridge evidence within this
              window and our Arbitration Desk approves a refund, 100% of the eligible order value is refunded to the
              buyer&apos;s original payment method (UPI / bank account) within <strong>5–7 business days</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">2. Order Cancellations</h2>
            <p>
              Orders may be cancelled prior to seller lorry dispatch confirmation. Once goods are weighed at the mandi
              weighbridge and dispatched, cancellations are handled under the 7-day post-delivery dispute review flow.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">3. Scan Plans &amp; Recharges (Demo ₹0 · Gold ₹499 · Diamond ₹1,499 · Packs ₹0.59)</h2>
            <p>
              Demo provides 25 free scans. Gold (₹499 for 4,000 scans valid 4 months), Diamond (₹1,499 for 15,000 scans
              valid 8 months), and pay-per-scan recharge packs (₹0.59 per 2 scans, valid 4 days; PhonePe minimum checkout
              ₹1.18 for 4 scans) expire at the end of their stated validity period and are generally non-refundable once
              activated, except in cases of duplicate charges or verified technical unavailability reported within 7 days.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">4. Refund &amp; Billing Support</h2>
            <div className="bg-slate-100 p-4 rounded-xl text-xs space-y-1 text-slate-800">
              <p><strong>Merchant Entity:</strong> Global Tubings Components (Pooja Coconut Scan AI)</p>
              <p><strong>Email:</strong> globaltubingscomponents@gmail.com</p>
              <p><strong>Phone:</strong> +91 9498370926</p>
              <p><strong>Address:</strong> No 45, Padavattamman Industrial Estate, SIDCO, Ambattur, Tiruvallur / Chennai, Tamil Nadu - 600098</p>
            </div>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3 text-xs text-slate-500">
          <div className="flex gap-4">
            <Link to="/pricing" className="text-emerald-600 hover:underline font-medium">Plans &amp; Pricing</Link>
            <Link to="/privacy" className="text-emerald-600 hover:underline font-medium">Privacy Policy</Link>
            <Link to="/terms" className="text-emerald-600 hover:underline font-medium">Terms of Service</Link>
          </div>
          <Link to="/admin/login" className="text-slate-400 hover:text-slate-600">Admin Portal</Link>
        </div>
      </div>
    </div>
  );
}
