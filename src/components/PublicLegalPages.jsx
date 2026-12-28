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
              <p className="text-xs text-slate-500">Pooja Coconut Scan AI · Effective Date: December 16, 2026</p>
            </div>
          </div>

          <div className="prose prose-slate max-w-none text-sm leading-relaxed space-y-6 text-slate-700">
            <div className="bg-emerald-50 border-l-4 border-emerald-600 p-4 rounded-r-xl">
              <p className="text-xs font-semibold text-emerald-900 m-0">
                Aligned with the Digital Personal Data Protection (DPDP) Act, 2023 (India), Google Play Developer Policies, and Apple App Review Guidelines.
              </p>
            </div>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">1. Introduction</h2>
              <p>
                Pooja Coconut Scan AI (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), operated by Global Tubings Components, provides an AI-powered coconut quality grading application (Photo, 360° Video, and Tap Audio inspection), downloadable PDF certificates, and scan plan access. B2B Marketplace trading and escrow features are currently marked Coming Soon and locked until a future release.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">2. Information We Collect</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Account &amp; Profile Information:</strong> Email address (verified via AWS Cognito Email OTP), full name, mandatory mobile number (bound 1:1 per account), role (Buyer, Seller, Both, or Guest), city/location tag, and optional business/GST details.</li>
                <li><strong>Inspection Media &amp; Reports:</strong> Coconut inspection photos, 6-second rotation videos, acoustic tap audio clips, AI grading scores, and PDF report exports uploaded to encrypted cloud storage via short-lived signed access links.</li>
                <li><strong>Scan Plan &amp; Payment References:</strong> PhonePe Business UPI transaction IDs and plan validity records for Recharge Packs, Gold, and Diamond plans (we never store UPI PINs, card numbers, or net-banking passwords).</li>
                <li><strong>Device Permissions:</strong> Camera (photo &amp; 360° video scan), Microphone (tap sound resonance scan), Location (farm/city coordinate labeling), and Filesystem/Share (PDF report saving).</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">3. Purpose of Data Processing &amp; Zero Data Sale</h2>
              <p>We process your data strictly to:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Execute on-device TensorFlow Lite &amp; acoustic AI quality grading (including No Coconut Detected 0% safeguards) and preserve audit history across sessions.</li>
                <li>Enforce account security and single-device session limits (1 active device for Demo/Gold; 2 concurrent devices for Diamond).</li>
                <li>Manage scan quota billing, invoices, and customer support tickets.</li>
                <li>Prevent unauthorized multi-account abuse and comply with applicable Indian tax and accounting rules. We never sell personal data to third parties or ad networks.</li>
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
            <h1 className="text-2xl font-extrabold text-slate-900">Terms of Service &amp; EULA</h1>
            <p className="text-xs text-slate-500">Pooja Coconut Scan AI · Effective Date: December 16, 2026</p>
          </div>
        </div>

        <div className="prose prose-slate max-w-none text-sm leading-relaxed space-y-6 text-slate-700">
          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">1. End User License &amp; Authorized Use</h2>
            <p>
              Global Tubings Components grants you a personal, revocable, non-transferable license to use the Pooja Coconut Scan AI mobile and web application solely for legitimate coconut quality inspection. You must be at least 18 years old and must not reverse-engineer AI models, manipulate camera/audio inputs, or abuse scan quota systems.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">2. AI Quality Inspection Scope</h2>
            <p>
              Quality scores, Grade A/B/C/REJECT labels, and 0% &quot;No Coconut Detected&quot; safeguards assist grading decisions using on-device computer vision and acoustic tap analysis. They are informational grading aids and do not serve as a statutory warranty on bulk agricultural lots.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">3. Scan Plans, Single-Device Limits &amp; Payments</h2>
            <p>
              Demo accounts receive 25 free scans (1 device). Paid packs (₹0.59 per 2 scans, 4-day validity, PhonePe minimum ₹1.18), Gold Plan (₹499 / 4,000 scans / 4 months, 1 active device), and Diamond Plan (₹1,499 / 15,000 scans / 8 months, 2 concurrent devices) are processed via PhonePe Business UPI. Logging into a new device beyond your plan limit automatically signs out prior sessions.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-900 mb-2">4. Upcoming Marketplace &amp; Escrow Notice</h2>
            <p>
              Marketplace listings, buyer-seller negotiation chat, and 7-day escrow settlement workflows remain locked under <em>Coming Soon</em> in the current release and will only take effect when Marketplace trading is explicitly unlocked and announced.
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
