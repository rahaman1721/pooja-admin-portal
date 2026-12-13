import React, { useEffect } from 'react';
import '../index.css';
import { Trash2, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicBackButton from './common/PublicBackButton';

export function PublicPrivacyPolicy() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-slate-200">
        <PublicBackButton />
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            🌴
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy</h1>
            <p className="text-xs text-slate-500">Pooja Coconut Scan AI · Effective Date: October 15, 2026</p>
          </div>
        </div>

        <div className="prose prose-slate max-w-none text-sm leading-relaxed space-y-6 text-slate-700">
          <div className="bg-emerald-50 border-l-4 border-emerald-600 p-4 rounded-r-xl">
            <p className="text-xs font-semibold text-emerald-900 m-0">
              Compliant with the Digital Personal Data Protection (DPDP) Act, 2023 (India) and Google Play Store Developer Policies.
            </p>
          </div>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">1. Introduction</h2>
            <p>
              Pooja Coconut Scan AI ("we", "us", or "our") provides an AI-powered agricultural grading, marketplace, and 7-day escrow trading platform for mature coconut farmers, aggregators, and wholesale buyers. We are committed to safeguarding your personal data and respecting your privacy rights.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Profile Information:</strong> Full name, phone number, role (Farmer, Trader, Buyer), grove location, and company details.</li>
              <li><strong>Inspection Media:</strong> Photos, acoustic resonance audio tap recordings, and crack detection video frames captured during coconut grading.</li>
              <li><strong>Trade & Logistics Data:</strong> Mandi weighbridge gross/tare receipts, vehicle numbers, driver contacts, and order quantities.</li>
              <li><strong>Financial Information:</strong> Bank account numbers and IFSC codes provided exclusively for automated escrow payout disbursements via authorized RBI-licensed gateways.</li>
              <li><strong>Device & Permissions:</strong> Camera (batch scanning), Microphone (audio tap resonance), Location (farm/mandi coordinate tagging), and Push Notifications.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">3. Purpose of Data Processing</h2>
            <p>We process your data strictly to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Execute on-device AI quality grading for mature coconuts.</li>
              <li>Enforce the mandatory 7-day escrow settlement holding period and arbitrate disputes.</li>
              <li>Coordinate lorry dispatch verification with certified mandi weighbridge slips.</li>
              <li>Prevent marketplace fraud and comply with statutory tax and accounting standards.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">3B. Scan Categories, Validity &amp; Recharge Terms</h2>
            <p>
              <strong>Demo:</strong> 25 free scans lifetime. <strong>Gold Plan:</strong> ₹499 for 4,000 scans valid 4 months (120 days).{' '}
              <strong>Diamond Plan:</strong> ₹1,499 for 15,000 scans valid 8 months (240 days).{' '}
              <strong>Scan Recharge Packs:</strong> ₹0.59 per 2 scans valid 4 days (PhonePe minimum checkout ₹1.18 for 4 scans). Unused plan or pack balances expire automatically after their validity period.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">4. Data Retention & Account Deletion Rights</h2>
            <p>
              Under Section 12 of the DPDP Act 2023, you have the right to request access, correction, or complete erasure of your personal data. You may delete your account directly inside the Mobile App under <strong>Profile &gt; Security &gt; Delete My Account</strong>, or submit a request via our <Link to="/account-deletion" className="text-emerald-600 font-semibold underline">Account & Data Deletion Portal</Link>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">5. Merchant Details &amp; Grievance Redressal Officer</h2>
            <div className="bg-slate-100 p-4 rounded-xl text-xs space-y-1 text-slate-800">
              <p><strong>Merchant Entity:</strong> GLOBAL TUBINGS COMPONENTS (Pooja Coconut Scan AI)</p>
              <p><strong>Postal Address:</strong> No 45, Padavattamman Industrial Estate, SIDCO, Ambattur, Tiruvallur, Chennai, Tamil Nadu - 600098</p>
              <p><strong>Phone:</strong> +91 9498370926</p>
              <p><strong>Email:</strong> globaltubingscomponents@gmail.com</p>
              <p><strong>Grievance Officer:</strong> Compliance &amp; Data Protection Cell</p>
            </div>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap gap-4">
            <Link to="/pricing" className="text-emerald-600 hover:underline font-medium">Plans &amp; Pricing</Link>
            <Link to="/terms" className="text-emerald-600 hover:underline font-medium">Terms of Service</Link>
            <Link to="/refund-policy" className="text-emerald-600 hover:underline font-medium">Refund Policy</Link>
          </div>
          <Link to="/admin/login" className="text-slate-400 hover:text-slate-600">Admin Portal</Link>
        </div>
      </div>
    </div>
  );
}

export function PublicTermsOfService() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-slate-200">
        <PublicBackButton />
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            📜
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Terms of Service</h1>
            <p className="text-xs text-slate-500">Pooja Coconut Scan AI · Effective Date: October 15, 2026</p>
          </div>
        </div>

        <div className="prose prose-slate max-w-none text-sm leading-relaxed space-y-6 text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">1. 7-Day Escrow Holding Period</h2>
            <p>
              All marketplace trades require order funds to be locked in escrow. Funds are held for a mandatory <strong>7-calendar-day holding window</strong> starting upon delivery, during which the buyer has the right to verify coconut weight, count, and internal quality against the AI inspection certificate.
            </p>
            <p className="mt-2">
              If no dispute is lodged before the expiration of the 7-day period, funds mature automatically and are disbursed to the seller's registered bank account less the standard platform facilitation fee.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">2. Mandi Weighbridge Verification</h2>
            <p>
              To protect sellers against fraudulent shortage claims, all dispatching sellers must upload a certified Mandi Weighbridge Gross & Tare weight receipt and truck registration photo in the Dispatch Portal prior to shipment departure.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">3. Dispute Resolution & Arbitration</h2>
            <p>
              In the event of a dispute, escrow funds are instantly frozen. The Pooja Scans Quality Arbitration Desk reviews AI inspection records, weighbridge slips, and buyer photo proof to determine fair settlement or refund within 48 business hours.
            </p>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap gap-4">
            <Link to="/pricing" className="text-emerald-600 hover:underline font-medium">Plans &amp; Pricing</Link>
            <Link to="/privacy" className="text-emerald-600 hover:underline font-medium">Privacy Policy</Link>
            <Link to="/refund-policy" className="text-emerald-600 hover:underline font-medium">Refund Policy</Link>
          </div>
          <Link to="/admin/login" className="text-slate-400 hover:text-slate-600">Admin Portal</Link>
        </div>
      </div>
    </div>
  );
}

export function PublicAccountDeletion() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-2xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-slate-200">
        <PublicBackButton />
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Delete Account & Personal Data</h1>
            <p className="text-xs text-slate-500">Google Play Store & DPDP Act Data Erasure Portal</p>
          </div>
        </div>

        <div className="text-sm text-slate-700 space-y-4 leading-relaxed">
          <p>
            In accordance with Google Play Store policies and India's Digital Personal Data Protection Act, 2023, users can permanently delete their account and associated personal data.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <h3 className="font-bold text-slate-900">What data will be deleted:</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>Your user profile, name, phone number, and grove coordinates.</li>
              <li>Saved banking details and UPI identifiers.</li>
              <li>Unlinked inspection scans and chat conversation threads.</li>
            </ul>
            <p className="text-amber-700 font-semibold pt-1">
              Note: Statutory tax invoices and settled escrow records may be retained for the minimum period required by Indian law.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="font-bold text-slate-900 mb-2">How to Request Deletion:</h3>
            <p className="text-xs mb-3">
              <strong>Option A (Fastest — In-App):</strong> Open the Pooja Scans Mobile App &gt; go to <strong>Profile</strong> &gt; tap <strong>Delete My Account</strong> &gt; confirm with your registered phone number.
            </p>
            <p className="text-xs mb-4">
              <strong>Option B (Web Request):</strong> Send an email from your registered email/phone to our compliance desk with the subject <em>"Account Deletion Request"</em>:
            </p>
            <a
              href="mailto:Globaltubingscomponents@gmail.com?subject=Account%20Deletion%20Request%20-%20Pooja%20Coconut%20Scan%20AI"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              <Mail className="w-4 h-4" /> Email Globaltubingscomponents@gmail.com
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <Link to="/privacy" className="text-emerald-600 hover:underline font-medium">Back to Privacy Policy</Link>
          <Link to="/admin/login" className="text-slate-400 hover:text-slate-600">Admin Portal</Link>
        </div>
      </div>
    </div>
  );
}
