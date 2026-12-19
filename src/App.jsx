import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect, lazy, Suspense, Component } from 'react';
import { Analytics } from '@vercel/analytics/react';
import AdminLogin from './components/AdminLogin';

const RELOAD_STORAGE_KEY = 'ps_admin_chunk_reload_ts';

function lazyWithRetry(factory) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try { sessionStorage.removeItem(RELOAD_STORAGE_KEY); } catch { /* ignore */ }
      return mod;
    } catch (err) {
      const last = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0');
      const now = Date.now();
      if (now - last > 10000) {
        try { sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now)); } catch { /* ignore */ }
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    }
  });
}

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected view error' };
  }
  componentDidCatch(error) {
    console.error('[PoojaAdmin RouteErrorBoundary]', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#111111] text-white p-6">
          <div className="max-w-md w-full bg-[#1a1b1f] border border-white/10 rounded-3xl p-8 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black text-lg">
              P
            </div>
            <h2 className="text-xl font-black tracking-tight">Console Update Ready</h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {this.state.message || 'A newer admin version was deployed or a view failed to load.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Reload Page
              </button>
              <a
                href="/admin/dashboard"
                className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Dashboard
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AdminLayout           = lazyWithRetry(() => import('./components/AdminLayout'));
const AdminDashboard        = lazyWithRetry(() => import('./components/AdminDashboard'));
const ScanReportsPage       = lazyWithRetry(() => import('./components/ScanReportsPage'));
const MarketplaceLockedView = lazyWithRetry(() => import('./components/MarketplaceLockedView'));
const UserDirectory         = lazyWithRetry(() => import('./components/UserDirectory'));
const AdminSettings         = lazyWithRetry(() => import('./components/AdminSettings'));
const AdminPayments         = lazyWithRetry(() => import('./components/AdminPayments'));
const AdminRecharges        = lazyWithRetry(() => import('./components/AdminRecharges'));
const AdminQualityOverride  = lazyWithRetry(() => import('./components/AdminQualityOverride'));
const AdminNotifications    = lazyWithRetry(() => import('./components/AdminNotifications'));
const SupportDesk           = lazyWithRetry(() => import('./components/SupportDesk'));
const PublicPrivacyPolicy   = lazyWithRetry(() => import('./components/PublicLegalPages').then(m => ({ default: m.PublicPrivacyPolicy })));
const PublicTermsOfService  = lazyWithRetry(() => import('./components/PublicLegalPages').then(m => ({ default: m.PublicTermsOfService })));
const PublicAccountDeletion = lazyWithRetry(() => import('./components/PublicLegalPages').then(m => ({ default: m.PublicAccountDeletion })));
const PublicLandingPage     = lazyWithRetry(() => import('./components/PublicLandingPage').then(m => ({ default: m.PublicLandingPage })));
const PublicRefundPolicy    = lazyWithRetry(() => import('./components/PublicLandingPage').then(m => ({ default: m.PublicRefundPolicy })));
const PublicPaymentReturn   = lazyWithRetry(() => import('./components/PublicPaymentReturn'));

function PageLoader() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111111', color: '#E5E7EB', fontWeight: 700, fontSize: 14 }}>
      Loading Pooja Admin...
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState(false);
  const [authChecking, setAuthChecking] = useState(() => localStorage.getItem('ps_logged_in') === 'true');

  useEffect(() => {
    let active = true;
    async function verifyAdminSession() {
      const flagged = localStorage.getItem('ps_logged_in') === 'true';
      if (!flagged) {
        if (active) {
          setAuth(false);
          setAuthChecking(false);
        }
        return;
      }
      try {
        const [{ Amplify }, outputs, { fetchAuthSession }] = await Promise.all([
          import('aws-amplify'),
          import('../amplify_outputs.json'),
          import('aws-amplify/auth'),
        ]);
        Amplify.configure(outputs.default || outputs);
        const session = await fetchAuthSession();
        const payload = session?.tokens?.idToken?.payload || session?.tokens?.accessToken?.payload || {};
        const groups = Array.isArray(payload['cognito:groups'])
          ? payload['cognito:groups'].map((g) => String(g).toLowerCase())
          : [];
        const isAdmin = groups.includes('admin');
        if (!isAdmin) {
          localStorage.removeItem('ps_logged_in');
          localStorage.removeItem('ps_role');
        }
        if (active) {
          setAuth(isAdmin);
          setAuthChecking(false);
        }
      } catch {
        localStorage.removeItem('ps_logged_in');
        if (active) {
          setAuth(false);
          setAuthChecking(false);
        }
      }
    }
    verifyAdminSession();
    return () => { active = false; };
  }, []);

  if (authChecking) {
    return <PageLoader />;
  }

  return (
    <BrowserRouter>
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Pricing & Compliance Routes */}
            <Route path="/pricing" element={<PublicLandingPage initialSection="pricing" />} />
            <Route path="/contact" element={<PublicLandingPage initialSection="contact" />} />
            <Route path="/refund-policy" element={<PublicRefundPolicy />} />
            <Route path="/privacy" element={<PublicPrivacyPolicy />} />
            <Route path="/terms" element={<PublicTermsOfService />} />
            <Route path="/account-deletion" element={<PublicAccountDeletion />} />
            <Route path="/payment-return" element={<PublicPaymentReturn />} />

            <Route path="/admin/login" element={<AdminLogin setAuthenticated={setAuth} />} />
            
            <Route element={auth ? <AdminLayout /> : <Navigate to="/admin/login" replace />}>
              <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/reports"   element={<ScanReportsPage />} />
              <Route path="/admin/trade"     element={<MarketplaceLockedView title="Trade Monitor — Coming Soon" description="Live B2B trade tracking and escrow management are locked while the Marketplace is closed." />} />
              <Route path="/admin/disputes"  element={<MarketplaceLockedView title="Disputes — Coming Soon" description="Escrow dispute resolution is locked while B2B Marketplace trading is closed." />} />
              <Route path="/admin/quality"   element={<AdminQualityOverride />} />
              <Route path="/admin/directory" element={<UserDirectory />} />
              <Route path="/admin/payments"  element={<AdminPayments />} />
              <Route path="/admin/recharges" element={<AdminRecharges />} />
              <Route path="/admin/conversations" element={<MarketplaceLockedView title="Trade Conversations — Coming Soon" description="Buyer–seller negotiation monitoring is locked until the B2B Marketplace opens." />} />
              <Route path="/admin/reviews"    element={<MarketplaceLockedView title="Marketplace Reviews — Coming Soon" description="Buyer & seller trade reviews are locked while B2B Marketplace trading is closed." />} />
              <Route path="/admin/broadcast"  element={<AdminNotifications />} />
              <Route path="/admin/support"   element={<SupportDesk />} />
              <Route path="/admin/settings"  element={<AdminSettings />} />
            </Route>
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      <Analytics />
    </BrowserRouter>
  );
}
