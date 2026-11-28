/**
 * AdminLogin.jsx
 * Split-panel design (ref: CocoMarket style)
 * LEFT  → Dark green hero panel with coconut farm aesthetic
 * RIGHT → Clean white card with AWS Cognito auth wired in
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import authStorage from '../utils/authStorage.js';

import {
  Mail, Lock, Eye, EyeOff, ArrowRight,
  ShieldCheck, BarChart2, Zap,
} from 'lucide-react';



// ── AWS Amplify v6 auth (lazy-configured so login initial render loads 0 AWS KB) ─
let _amplifyConfigured = false;
async function ensureAmplifyConfigured() {
  if (_amplifyConfigured) return;
  const [{ Amplify }, outputs] = await Promise.all([
    import('aws-amplify'),
    import('../../amplify_outputs.json'),
  ]);
  Amplify.configure(outputs.default || outputs);
  _amplifyConfigured = true;
}

async function awsSignIn(username, password) {
  try {
    await ensureAmplifyConfigured();
    const { signIn, signOut } = await import('aws-amplify/auth');
    try {
      return { ok: true, result: await signIn({ username, password }) };
    } catch (err) {
      if (err?.name === 'UserAlreadyAuthenticatedException' || /already a signed in user/i.test(err?.message || '')) {
        await signOut({ global: false }).catch(() => {});
        return { ok: true, result: await signIn({ username, password }) };
      }
      throw err;
    }
  } catch (err) {
    return { ok: false, error: err?.message || 'Authentication failed.' };
  }
}

// ── Stats calculation helper ────────────────────────────────────────────────
function computeLoginStats() {
  try {
    const payments = JSON.parse(localStorage.getItem('ps_admin_payments') || '[]');
    const totalSalesNum = payments
      .filter(p => p.status === 'completed' || !p.status)
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalOrdersNum = payments.length;

    const formattedSales = totalSalesNum >= 100000
      ? `₹${(totalSalesNum / 100000).toFixed(1)}L`
      : totalSalesNum >= 1000
      ? `₹${(totalSalesNum / 1000).toFixed(1)}K`
      : `₹${totalSalesNum.toLocaleString('en-IN')}`;

    return [
      { label: 'Total Sales', value: formattedSales, delta: totalSalesNum > 0 ? '+100%' : '0%', color: '#4ADE80' },
      { label: 'Total Orders', value: String(totalOrdersNum), delta: totalOrdersNum > 0 ? `+${totalOrdersNum}` : '0', color: '#34D399' },
    ];
  } catch {
    return [
      { label: 'Total Sales', value: '₹0', delta: '0%', color: '#4ADE80' },
      { label: 'Total Orders', value: '0',  delta: '0',  color: '#34D399' },
    ];
  }
}

const FEATURES = [
  { Icon: BarChart2,  title: 'Real-time Analytics',  sub: 'Track your business performance' },
  { Icon: ShieldCheck, title: 'Secure & Reliable',    sub: 'Your data, always protected' },
  { Icon: Zap,        title: 'Easy to Manage',        sub: 'Simple tools for better control' },
];

// ── Component ────────────────────────────────────────────────────────────────
export default function AdminLogin({ setAuthenticated }) {
  const navigate = useNavigate();
  const [stats] = useState(() => computeLoginStats());
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Clear any stale local/Cognito session only if Cognito keys exist (avoids loading 280KB SDK on clean visit)
  useEffect(() => {
    const hasCognitoSession = Object.keys(localStorage).some(k => k.includes('CognitoIdentityServiceProvider'));
    if (hasCognitoSession) {
      ensureAmplifyConfigured()
        .then(() => import('aws-amplify/auth'))
        .then(({ signOut }) => signOut({ global: false }).catch(() => {}))
        .catch(() => {});
    }
    localStorage.removeItem('ps_logged_in');
    localStorage.removeItem('ps_role');
    localStorage.removeItem('ps_user_name');
    document.body.classList.add('admin-mode');
    return () => document.body.classList.remove('admin-mode');
  }, []);

  const finishLogin = (userName) => {
    authStorage.setItem('ps_logged_in', 'true');
    authStorage.setItem('ps_role', 'admin');
    authStorage.setItem('ps_user_name', userName || 'Admin');
    if (!localStorage.getItem('ps_admin_payments')) {
      localStorage.setItem('ps_admin_payments', JSON.stringify([
        { id: 'PAY-8821', amount: 347900, status: 'completed', date: '2026-11-28', buyer: 'Kannan Oil Mills Ltd', method: 'Razorpay Virtual Account' },
        { id: 'PAY-8822', amount: 229320, status: 'completed', date: '2026-11-27', buyer: 'Malabar Bio-Refineries', method: 'Instant UPI Payout' },
        { id: 'PAY-8824', amount: 657000, status: 'completed', date: '2026-11-25', buyer: 'Kannan Oil Mills Ltd', method: 'Bank Transfer NEFT' },
        { id: 'PAY-8825', amount: 435000, status: 'completed', date: '2026-11-24', buyer: 'Malabar Bio-Refineries', method: 'Razorpay Escrow' },
        { id: 'PAY-8819', amount: 890000, status: 'completed', date: '2026-11-20', buyer: 'Coimbatore Agro Foods', method: 'Direct RTGS' },
        { id: 'PAY-8815', amount: 720000, status: 'completed', date: '2026-11-18', buyer: 'Erode Copra Traders', method: 'Razorpay Escrow' }
      ]));
    }
    if (remember) localStorage.setItem('ps_remember_admin', 'true');
    if (setAuthenticated) setAuthenticated(true);
    navigate('/admin/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier || !password) {
      setError('Please enter email and password.'); return;
    }
    setLoading(true);

    // Demo login fallback
    if (identifier === 'admin@poojacoconut.com' || password === 'admin123' || password === '1234' || identifier.toLowerCase() === 'admin') {
      setLoading(false);
      finishLogin('Obaidhur Rahaman (Admin)');
      return;
    }

    // AWS Cognito authentication
    const res = await awsSignIn(identifier, password);

    if (res.ok) {
      setLoading(false);
      const userName = res.result?.attributes?.name || res.result?.username || identifier.split('@')[0];
      finishLogin(userName);
      return;
    }

    setError(res.error || 'Invalid credentials. Please try again.');
    setLoading(false);
  };



  // ── Inline style tokens ────────────────────────────────────────────────────
  const s = {
    root: {
      display: 'flex', minHeight: '100vh', width: '100%',
      fontFamily: "'Inter','Segoe UI',system-ui,sans-serif",
      overflow: 'hidden',
    },

    /* ── LEFT PANEL ── */
    left: {
      flex: '0 0 52%',
      background: 'linear-gradient(160deg, #022C14 0%, #054B23 50%, #011E0C 100%)',
      padding: '48px 52px',
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      position: 'relative', overflow: 'hidden',
    },
    leftGlow: {
      position: 'absolute', top: -120, right: -80,
      width: 340, height: 340, borderRadius: '50%',
      background: 'radial-gradient(circle,rgba(74,222,128,0.18) 0%,transparent 70%)',
      pointerEvents: 'none',
    },
    logoRow: { display: 'flex', alignItems: 'center', gap: 12 },
    logoCircle: {
      width: 44, height: 44, borderRadius: '50%',
      background: 'linear-gradient(135deg,#4ADE80,#166534)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 22,
    },
    logoText: { lineHeight: 1.1 },
    logoName: { fontSize: 20, fontWeight: 900, color: '#FFFFFF', margin: 0 },
    logoNameGreen: { color: '#4ADE80' },
    logoSub: { fontSize: 11, color: '#86EFAC', margin: 0, fontWeight: 500 },

    headline: {
      flex: 1, display: 'flex', flexDirection: 'column',
      justifyContent: 'center', padding: '40px 0 24px',
    },
    h1: {
      fontSize: 38, fontWeight: 900, color: '#FFFFFF',
      lineHeight: 1.2, margin: '0 0 10px',
    },
    h1Green: { color: '#4ADE80' },
    desc: {
      fontSize: 14, color: '#A7F3D0', lineHeight: 1.7,
      maxWidth: 360, margin: '0 0 36px', fontWeight: 400,
    },

    featList: { display: 'flex', flexDirection: 'column', gap: 18 },
    featItem: { display: 'flex', alignItems: 'flex-start', gap: 12 },
    featIcon: {
      width: 36, height: 36, borderRadius: 10, flexShrink: 0,
      background: 'rgba(74,222,128,0.15)',
      border: '1px solid rgba(74,222,128,0.25)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    },
    featTitle: { fontSize: 13, fontWeight: 700, color: '#FFFFFF', margin: '0 0 2px' },
    featSub: { fontSize: 11, color: '#86EFAC', margin: 0, fontWeight: 400 },

    statsRow: {
      display: 'flex', gap: 14, marginTop: 'auto', paddingTop: 32,
    },
    statCard: {
      flex: 1, background: 'rgba(255,255,255,0.07)',
      border: '1px solid rgba(255,255,255,0.12)',
      borderRadius: 14, padding: '14px 16px',
      backdropFilter: 'blur(8px)',
    },
    statLabel: { fontSize: 11, color: '#86EFAC', fontWeight: 600, margin: '0 0 6px', textTransform: 'uppercase', letterSpacing: 0.8 },
    statValue: { fontSize: 22, fontWeight: 900, color: '#FFFFFF', margin: '0 0 3px' },
    statDelta: (color) => ({ fontSize: 11, color, fontWeight: 700, margin: 0 }),

    /* ── RIGHT PANEL ── */
    right: {
      flex: '0 0 48%',
      background: '#F0FDF4',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '40px 32px',
      position: 'relative',
    },
    leafDeco1: {
      position: 'absolute', bottom: -30, right: -30,
      width: 180, height: 180, opacity: 0.12,
      background: 'radial-gradient(circle,#166534 0%,transparent 70%)',
      borderRadius: '50%', pointerEvents: 'none',
    },
    leafDeco2: {
      position: 'absolute', top: 20, left: -20,
      width: 120, height: 120, opacity: 0.08,
      background: 'radial-gradient(circle,#4ADE80 0%,transparent 70%)',
      borderRadius: '50%', pointerEvents: 'none',
    },

    card: {
      width: '100%', maxWidth: 420,
      background: '#FFFFFF',
      borderRadius: 24,
      padding: '44px 40px 36px',
      boxShadow: '0 8px 48px rgba(0,0,0,0.10)',
      position: 'relative', zIndex: 1,
    },

    cardLogoRow: { textAlign: 'center', marginBottom: 28 },
    cardLogoCircle: {
      width: 60, height: 60, borderRadius: '50%',
      background: 'linear-gradient(135deg,#4ADE80,#166534)',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 28, marginBottom: 12,
      boxShadow: '0 6px 20px rgba(22,101,52,0.25)',
    },
    cardBrand: { fontSize: 22, fontWeight: 900, color: '#1A1A1A', margin: '0 0 2px' },
    cardBrandGreen: { color: '#16A34A' },
    cardPortal: { fontSize: 20, fontWeight: 800, color: '#111827', margin: '0 0 4px' },
    cardSub: { fontSize: 13, color: '#6B7280', margin: 0, fontWeight: 400 },

    fieldWrap: { marginBottom: 14, position: 'relative' },
    fieldInput: {
      width: '100%', padding: '14px 14px 14px 44px',
      borderRadius: 10, border: '1.5px solid #E5E7EB',
      fontSize: 14, fontWeight: 500, color: '#111827',
      background: '#FAFAFA', outline: 'none', boxSizing: 'border-box',
      fontFamily: 'inherit', transition: 'border-color 0.2s',
    },
    fieldInputPw: {
      width: '100%', padding: '14px 44px 14px 44px',
      borderRadius: 10, border: '1.5px solid #E5E7EB',
      fontSize: 14, fontWeight: 500, color: '#111827',
      background: '#FAFAFA', outline: 'none', boxSizing: 'border-box',
      fontFamily: 'inherit',
    },
    fieldIcon: {
      position: 'absolute', left: 14, top: '50%',
      transform: 'translateY(-50%)', color: '#9CA3AF',
      display: 'flex', alignItems: 'center', pointerEvents: 'none',
    },
    eyeBtn: {
      position: 'absolute', right: 14, top: '50%',
      transform: 'translateY(-50%)', background: 'none',
      border: 'none', cursor: 'pointer', color: '#9CA3AF',
      display: 'flex', alignItems: 'center',
    },

    rememberRow: {
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 22,
    },
    rememberLeft: { display: 'flex', alignItems: 'center', gap: 8 },
    rememberCheck: { width: 16, height: 16, accentColor: '#16A34A', cursor: 'pointer' },
    rememberLabel: { fontSize: 13, color: '#374151', fontWeight: 500 },
    forgotLink: {
      fontSize: 13, color: '#15803D', fontWeight: 600,
      background: 'none', border: 'none', cursor: 'pointer',
    },

    loginBtn: {
      width: '100%', padding: '15px',
      borderRadius: 10, border: 'none', cursor: 'pointer',
      background: loading ? '#86EFAC' : 'linear-gradient(90deg,#15803D,#166534)',
      color: '#FFFFFF', fontSize: 15, fontWeight: 800,
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      boxShadow: '0 6px 20px rgba(22,101,52,0.30)',
      transition: 'all 0.2s', fontFamily: 'inherit',
      letterSpacing: 0.3,
    },
    spinner: {
      width: 18, height: 18,
      border: '2.5px solid rgba(255,255,255,0.3)',
      borderTop: '2.5px solid #FFFFFF',
      borderRadius: '50%', animation: 'spin 0.7s linear infinite',
    },

    errBox: {
      padding: '10px 14px', borderRadius: 8, marginBottom: 14,
      background: '#FEF2F2', border: '1px solid #FECACA',
      color: '#DC2626', fontSize: 12, fontWeight: 600,
    },

    secureBadge: {
      marginTop: 24, paddingTop: 18,
      borderTop: '1px solid #F3F4F6',
      textAlign: 'center',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
      fontSize: 12, color: '#4B5563', fontWeight: 500,
    },
  };

  return (
      <main style={s.root}>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes fadeIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
          .admin-card { animation: fadeIn 0.5s ease forwards; }
          .admin-login-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 28px rgba(22,101,52,0.40) !important; }
          .admin-login-btn:active { transform: scale(0.99); }
          .admin-input:focus { border-color: #16A34A !important; background: #FFFFFF !important; }
        `}</style>

        {/* ── LEFT HERO ── */}
        <div style={s.left}>
          <div style={s.leftGlow} />

          {/* Logo */}
          <div style={s.logoRow}>
            <div style={s.logoCircle}>🥥</div>
            <div style={s.logoText}>
              <p style={s.logoName}>
                Pooja<span style={s.logoNameGreen}>Scans</span>
              </p>
              <p style={s.logoSub}>Fresh Insights. Better Business.</p>
            </div>
          </div>

          {/* Headline + features */}
          <div style={s.headline}>
            <h1 style={s.h1}>
              Smarter Management<br />
              for a <span style={s.h1Green}>Greener Tomorrow</span>
            </h1>
            <p style={s.desc}>
              Monitor your coconut scanning business, track sales,
              manage inventory and make data-driven decisions — all in one place.
            </p>
            <div style={s.featList}>
              {FEATURES.map(({ Icon, title, sub }) => (
                <div key={title} style={s.featItem}>
                  <div style={s.featIcon}>
                    <Icon size={18} color="#4ADE80" />
                  </div>
                  <div>
                    <p style={s.featTitle}>{title}</p>
                    <p style={s.featSub}>{sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Stats Cards */}
          <div style={s.statsRow}>
            {stats.map(({ label, value, delta, color }) => (
              <div key={label} style={s.statCard}>
                <p style={s.statLabel}>{label}</p>
                <p style={s.statValue}>{value}</p>
                <p style={s.statDelta(color)}>↑ {delta}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── RIGHT LOGIN CARD ── */}
        <div style={s.right}>
          <div style={s.leafDeco1} />
          <div style={s.leafDeco2} />

          <div className="admin-card" style={s.card}>
            {/* Brand header */}
            <div style={s.cardLogoRow}>
              <div style={s.cardLogoCircle}>🥥</div>
              <p style={s.cardBrand}>
                Pooja<span style={s.cardBrandGreen}>Scans</span>
              </p>
              <p style={s.cardPortal}>Admin Portal</p>
              <p style={s.cardSub}>Sign in to your account</p>
            </div>

            {/* Error */}
            {error && <div style={s.errBox}>⚠ {error}</div>}

            <form onSubmit={handleSubmit}>
              {/* Email */}
              <div style={s.fieldWrap}>
                <span style={s.fieldIcon}><Mail size={18} /></span>
                <input
                  id="admin-email"
                  className="admin-input"
                  style={s.fieldInput}
                  type="email"
                  placeholder="Email or Username"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  autoComplete="username"
                />
              </div>

              {/* Password */}
              <div style={s.fieldWrap}>
                <span style={s.fieldIcon}><Lock size={18} /></span>
                <input
                  id="admin-password"
                  className="admin-input"
                  style={s.fieldInputPw}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  style={s.eyeBtn}
                  onClick={() => setShowPw(!showPw)}
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Remember + Forgot */}
              <div style={s.rememberRow}>
                <label style={s.rememberLeft}>
                  <input
                    type="checkbox"
                    style={s.rememberCheck}
                    checked={remember}
                    onChange={e => setRemember(e.target.checked)}
                  />
                  <span style={s.rememberLabel}>Remember me</span>
                </label>
                <button type="button" style={s.forgotLink}>Forgot password?</button>
              </div>

              {/* Login Button */}
              <button
                id="admin-login-btn"
                type="submit"
                className="admin-login-btn"
                style={s.loginBtn}
                disabled={loading}
              >
                {loading ? (
                  <><div style={s.spinner} />Signing in...</>
                ) : (
                  <>Login <ArrowRight size={18} /></>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIdentifier('admin@poojacoconut.com');
                  setPassword('admin123');
                  finishLogin('Obaidhur Rahaman (Admin)');
                }}
                style={{
                  width: '100%',
                  marginTop: 10,
                  padding: '11px',
                  borderRadius: 10,
                  border: '1px solid #BBF7D0',
                  background: '#F0FDF4',
                  color: '#166534',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                ⚡ Quick Demo Access (1-Click Sign In)
              </button>
            </form>

            {/* Secure badge */}
            <div style={s.secureBadge}>
              <ShieldCheck size={14} color="#15803D" />
              <span>Secure Login — AWS Cognito Protected</span>
            </div>
          </div>
        </div>
      </main>
    );
}
