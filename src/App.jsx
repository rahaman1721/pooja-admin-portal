import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, lazy, Suspense } from 'react';
import AdminLogin from './components/AdminLogin';

const AdminLayout          = lazy(() => import('./components/AdminLayout'));
const AdminDashboard       = lazy(() => import('./components/AdminDashboard'));
const ScanReportsPage      = lazy(() => import('./components/ScanReportsPage'));
const TradeMonitor         = lazy(() => import('./components/TradeMonitor'));
const Disputes             = lazy(() => import('./components/Disputes'));
const UserDirectory        = lazy(() => import('./components/UserDirectory'));
const AdminSettings        = lazy(() => import('./components/AdminSettings'));
const AdminPayments        = lazy(() => import('./components/AdminPayments'));
const AdminConversations   = lazy(() => import('./components/AdminConversations'));
const AdminQualityOverride = lazy(() => import('./components/AdminQualityOverride'));
const AdminReviews         = lazy(() => import('./components/AdminReviews'));
const AdminNotifications   = lazy(() => import('./components/AdminNotifications'));
const SupportDesk          = lazy(() => import('./components/SupportDesk'));
const PublicPrivacyPolicy  = lazy(() => import('./components/PublicLegalPages').then(m => ({ default: m.PublicPrivacyPolicy })));
const PublicTermsOfService = lazy(() => import('./components/PublicLegalPages').then(m => ({ default: m.PublicTermsOfService })));
const PublicAccountDeletion = lazy(() => import('./components/PublicLegalPages').then(m => ({ default: m.PublicAccountDeletion })));

function PageLoader() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F6F2', color: '#166534', fontWeight: 700, fontSize: 14 }}>
      Loading Pooja Admin...
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState(() => localStorage.getItem('ps_logged_in') === 'true');


  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Legal & Google Play Compliance Routes */}
          <Route path="/privacy" element={<PublicPrivacyPolicy />} />
          <Route path="/terms" element={<PublicTermsOfService />} />
          <Route path="/account-deletion" element={<PublicAccountDeletion />} />

          <Route path="/admin/login" element={<AdminLogin setAuthenticated={setAuth} />} />
          
          <Route element={auth ? <AdminLayout /> : <Navigate to="/admin/login" replace />}>
            <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/reports"   element={<ScanReportsPage />} />
            <Route path="/admin/trade"     element={<TradeMonitor />} />
            <Route path="/admin/disputes"  element={<Disputes />} />
            <Route path="/admin/quality"   element={<AdminQualityOverride />} />
            <Route path="/admin/directory" element={<UserDirectory />} />
            <Route path="/admin/payments"  element={<AdminPayments />} />
            <Route path="/admin/conversations" element={<AdminConversations />} />
            <Route path="/admin/reviews"    element={<AdminReviews />} />
            <Route path="/admin/broadcast"  element={<AdminNotifications />} />
            <Route path="/admin/support"   element={<SupportDesk />} />
            <Route path="/admin/settings"  element={<AdminSettings />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}


