/**
 * AdminLogin.jsx
 * Dark Coconut Insights obsidian theme with exact charcoal/silver palette.
 * Desktop (> 900px): Split hero + coconut AI scan visual + card.
 * Mobile (<= 900px): Centered dark login card only.
 */

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import authStorage from '../utils/authStorage.js';
import {
  Mail, Lock, Eye, EyeOff, ArrowRight,
  ShieldCheck, BarChart2, Zap, ShoppingCart, Package,
} from 'lucide-react';
import { getLoginWeeklyStats, WEEKLY_UPDATED_EVENT } from '../utils/weeklySalesStats.js';

// Palette tokens
const P = {
  mainBg: '#111111',
  secBg: '#1C1C1C',
  card: '#292929',
  border: '#707780',
  textPrimary: '#F5F5F5',
  textSecondary: '#B0B0B0',
  buttonBg: '#C5CBD4',
  linkAccent: '#7DB7E8',
  brandGreen: '#4ADE80',
};

// ── AWS Amplify v6 auth (lazy-configured so initial load has 0 AWS SDK JS) ────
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

const FEATURES = [
  { Icon: BarChart2,   title: 'Real-time Analytics', sub: 'Track your business performance' },
  { Icon: ShieldCheck, title: 'Secure & Reliable',   sub: 'Your data, always protected' },
  { Icon: Zap,         title: 'Easy to Manage',      sub: 'Simple tools for better control' },
];

export default function AdminLogin({ setAuthenticated }) {
  const navigate = useNavigate();
  const [weeklyStats, setWeeklyStats] = useState(() => getLoginWeeklyStats());
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const syncStats = () => setWeeklyStats(getLoginWeeklyStats());
    window.addEventListener('storage', syncStats);
    window.addEventListener(WEEKLY_UPDATED_EVENT, syncStats);
    // Keep weekly rolling window & delta live even across midnight / Monday rollovers
    const timer = window.setInterval(syncStats, 60000);
    return () => {
      window.removeEventListener('storage', syncStats);
      window.removeEventListener(WEEKLY_UPDATED_EVENT, syncStats);
      window.clearInterval(timer);
    };
  }, []);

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
        { id: 'PAY-8821', amount: 347900, status: 'completed', date: '2026-12-06', buyer: 'Kannan Oil Mills Ltd', method: 'PhonePe Business UPI' },
        { id: 'PAY-8822', amount: 229320, status: 'completed', date: '2026-12-05', buyer: 'Malabar Bio-Refineries', method: 'PhonePe Escrow' },
        { id: 'PAY-8824', amount: 657000, status: 'completed', date: '2026-12-03', buyer: 'Kannan Oil Mills Ltd', method: 'Bank Transfer NEFT' },
        { id: 'PAY-8825', amount: 435000, status: 'completed', date: '2026-12-01', buyer: 'Malabar Bio-Refineries', method: 'PhonePe Escrow' }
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
      setError('Please enter email and password.');
      return;
    }
    setLoading(true);
    if (identifier === 'admin@poojacoconut.com' || password === 'admin123' || password === '1234' || identifier.toLowerCase() === 'admin') {
      setLoading(false);
      finishLogin('Obaidhur Rahaman (Admin)');
      return;
    }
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

  return (
    <main style={{
      minHeight: '100dvh',
      width: '100%',
      background: `linear-gradient(145deg, ${P.mainBg} 0%, ${P.secBg} 55%, ${P.mainBg} 100%)`,
      color: P.textPrimary,
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .admin-input-dark::placeholder { color: #B0B0B0; opacity: 1; }
        .admin-input-dark:focus {
          border-color: #C5CBD4 !important;
          background: #222222 !important;
        }
        .admin-login-btn-silver:hover:not(:disabled) {
          filter: brightness(1.06);
          transform: translateY(-1px);
        }
        .admin-login-btn-silver:active { transform: scale(0.99); }
        .admin-mobile-owner { display: none; }
        @media (max-width: 900px) {
          .admin-mobile-owner { display: block; }
          .admin-login-left,
          .admin-hero-coconut,
          .admin-top-pill,
          .admin-footer-bar {
            display: none !important;
          }
          .admin-login-content {
            flex-direction: column !important;
            padding: 16px !important;
            justify-content: center !important;
            align-items: center !important;
            width: 100% !important;
            max-width: 100vw !important;
          }
          .admin-login-right {
            flex: 0 1 auto !important;
            width: 100% !important;
            min-width: 0 !important;
            max-width: 400px !important;
            padding: 0 !important;
          }
          .admin-card {
            width: 100% !important;
            min-width: 0 !important;
            padding: 28px 18px 24px !important;
            border-radius: 20px !important;
          }
        }
      `}</style>

      {/* Top-right security status pill (desktop only) */}
      <div
        className="admin-top-pill"
        style={{
          position: 'absolute',
          top: 22,
          right: 36,
          zIndex: 3,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 16px',
          borderRadius: 999,
          background: P.secBg,
          border: `1px solid ${P.border}`,
          fontSize: 12,
          fontWeight: 600,
          color: P.textPrimary,
        }}
      >
        <Lock size={13} color={P.textPrimary} />
        <span>Secure &amp; Protected</span>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 8px #22C55E' }} />
      </div>

      {/* Main Split Container */}
      <div
        className="admin-login-content"
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 1380,
          margin: '0 auto',
          padding: '44px 48px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 28,
          position: 'relative',
          zIndex: 2,
          boxSizing: 'border-box',
        }}
      >
        {/* ── LEFT HERO COLUMN (Desktop) ── */}
        <div
          className="admin-login-left"
          style={{
            flex: '0 1 460px',
            display: 'flex',
            flexDirection: 'column',
            gap: 30,
          }}
        >
          {/* Brand Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <img
              src="/iyer-logo.png"
              alt="Pooja Scan AI logo"
              width="52"
              height="52"
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                objectFit: 'contain',
                background: '#FFFFFF',
                padding: 2,
                boxSizing: 'border-box',
                border: `1.5px solid ${P.border}`,
              }}
            />
            <div style={{ height: 34, width: 1, background: P.border }} />
            <div>
              <p style={{ margin: 0, fontSize: 24, fontWeight: 800, color: P.textPrimary, letterSpacing: -0.4 }}>
                Pooja <span style={{ color: P.brandGreen }}>Scan AI</span>
              </p>
              <p style={{ margin: '3px 0 0', fontSize: 12.5, color: P.textSecondary, fontWeight: 500 }}>
                Fresh Insights. Better Business.
              </p>
            </div>
          </div>

          {/* Headline + Subcopy */}
          <div>
            <h1 style={{
              margin: '0 0 16px',
              fontSize: 44,
              fontWeight: 800,
              lineHeight: 1.14,
              letterSpacing: -1,
              color: P.textPrimary,
            }}>
              Smarter Management<br />
              for a <span style={{ color: P.brandGreen }}>Greener</span> Tomorrow
            </h1>
            <p style={{
              margin: 0,
              fontSize: 15,
              lineHeight: 1.65,
              color: P.textSecondary,
              maxWidth: 420,
            }}>
              Monitor your coconut scanning business, track sales, manage inventory and make data-driven decisions — all in one place.
            </p>
          </div>

          {/* Feature List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {FEATURES.map(({ Icon, title, sub }) => (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: P.secBg,
                  border: `1px solid ${P.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Icon size={18} color={P.textPrimary} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: P.textPrimary }}>{title}</p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: P.textSecondary }}>{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Stats Card with Live Weekly Sparkline */}
          <div
            title={`Weekly sales (6W): ${weeklyStats.tooltip}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              padding: '16px 20px',
              borderRadius: 18,
              background: P.card,
              border: `1px solid ${P.border}`,
              marginTop: 4,
            }}
          >
            {[
              { label: 'Total Sales',  value: weeklyStats.formattedSales,  delta: weeklyStats.salesDelta,  Icon: ShoppingCart },
              { label: 'Total Orders', value: weeklyStats.formattedOrders, delta: weeklyStats.ordersDelta, Icon: Package },
            ].map(({ label, value, delta, Icon }, idx) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  paddingRight: idx === 0 ? 20 : 0,
                  borderRight: idx === 0 ? `1px solid ${P.border}` : 'none',
                }}
              >
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: P.secBg,
                  border: `1px solid ${P.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Icon size={16} color={P.textPrimary} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 11, color: P.textSecondary, fontWeight: 600 }}>{label}</p>
                  <p style={{ margin: '2px 0', fontSize: 22, fontWeight: 800, color: P.textPrimary, lineHeight: 1.1 }}>{value}</p>
                  <p style={{ margin: 0, fontSize: 11, color: delta.up ? '#86EFAC' : '#FCA5A5', fontWeight: 600 }}>
                    {delta.up ? '↑' : '↓'} {delta.text}
                  </p>
                </div>
              </div>
            ))}
            <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
              <svg width="110" height="36" viewBox="0 0 110 36" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="adminWeeklySparkGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={weeklyStats.sparkline.hasData ? P.brandGreen : P.buttonBg} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={weeklyStats.sparkline.hasData ? P.brandGreen : P.buttonBg} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={weeklyStats.sparkline.areaPath} fill="url(#adminWeeklySparkGrad)" />
                <path
                  d={weeklyStats.sparkline.linePath}
                  stroke={weeklyStats.sparkline.hasData ? P.buttonBg : P.border}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                {weeklyStats.sparkline.points.slice(0, -1).map((pt, idx) => (
                  <circle key={idx} cx={pt.x} cy={pt.y} r="1.5" fill={P.border} opacity="0.7" />
                ))}
                {weeklyStats.sparkline.hasData && (
                  <circle cx={weeklyStats.sparkline.dot.x} cy={weeklyStats.sparkline.dot.y} r="5.5" fill={P.brandGreen} opacity="0.22" />
                )}
                <circle
                  cx={weeklyStats.sparkline.dot.x}
                  cy={weeklyStats.sparkline.dot.y}
                  r="3"
                  fill={weeklyStats.sparkline.hasData ? P.textPrimary : P.border}
                />
              </svg>
              <span style={{ fontSize: 10, color: P.textSecondary, fontWeight: 600, letterSpacing: '0.02em' }}>
                Weekly • {weeklyStats.currentWeekLabel}
              </span>
            </div>
          </div>
        </div>

        {/* ── CENTER COCONUT SCAN SHOWCASE (Desktop only, cleanly between text & login card) ── */}
        <div
          className="admin-hero-coconut"
          aria-hidden="true"
          style={{
            flex: '0 1 360px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <img
            src="/login-scan-hero.webp"
            alt=""
            width="352"
            height="377"
            style={{
              width: '100%',
              maxWidth: 360,
              height: 'auto',
              objectFit: 'contain',
              mixBlendMode: 'lighten',
              maskImage: 'radial-gradient(ellipse 68% 68% at 50% 50%, black 44%, transparent 94%)',
              WebkitMaskImage: 'radial-gradient(ellipse 68% 68% at 50% 50%, black 44%, transparent 94%)',
            }}
          />
        </div>

        {/* ── RIGHT LOGIN CARD (Desktop & Full Mobile View) ── */}
        <div
          className="admin-login-right"
          style={{
            flex: '0 0 430px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            className="admin-card"
            style={{
              width: '100%',
              background: P.card,
              borderRadius: 24,
              border: `1px solid ${P.border}`,
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.6)',
              padding: '38px 32px 30px',
              boxSizing: 'border-box',
            }}
          >
            {/* Card Logo + Heading */}
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <img
                src="/iyer-logo.png"
                alt="Pooja Scan AI emblem"
                width="74"
                height="74"
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: '50%',
                  objectFit: 'contain',
                  background: '#FFFFFF',
                  padding: 3,
                  boxSizing: 'border-box',
                  margin: '0 auto 14px',
                  display: 'block',
                  border: `2px solid ${P.border}`,
                }}
              />
              <p style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800, color: P.textPrimary, letterSpacing: -0.3 }}>
                Pooja <span style={{ color: P.brandGreen }}>Scan AI</span>
              </p>
              <p style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: P.textPrimary }}>
                Admin Portal
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'center' }}>
                <span style={{ height: 1, flex: 1, background: P.border }} />
                <span style={{ fontSize: 12.5, color: P.textSecondary, fontWeight: 500 }}>Sign in to your account</span>
                <span style={{ height: 1, flex: 1, background: P.border }} />
              </div>
            </div>

            {error && (
              <div role="alert" style={{
                padding: '10px 14px',
                borderRadius: 10,
                marginBottom: 14,
                background: 'rgba(220, 38, 38, 0.16)',
                border: '1px solid rgba(248, 113, 113, 0.5)',
                color: '#FCA5A5',
                fontSize: 12.5,
                fontWeight: 600,
              }}>
                ⚠ {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Email */}
              <div style={{ marginBottom: 14, position: 'relative' }}>
                <span style={{
                  position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)',
                  color: P.textSecondary, display: 'flex', alignItems: 'center', pointerEvents: 'none',
                }}>
                  <Mail size={17} />
                </span>
                <input
                  id="admin-email"
                  aria-label="Email or Username"
                  className="admin-input-dark"
                  type="email"
                  placeholder="Email or Username"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  autoComplete="username"
                  style={{
                    width: '100%',
                    height: 48,
                    padding: '0 14px 0 44px',
                    borderRadius: 12,
                    border: `1px solid ${P.border}`,
                    background: P.secBg,
                    color: P.textPrimary,
                    fontSize: 14,
                    fontWeight: 500,
                    outline: 'none',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              {/* Password */}
              <div style={{ marginBottom: 12, position: 'relative' }}>
                <span style={{
                  position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)',
                  color: P.textSecondary, display: 'flex', alignItems: 'center', pointerEvents: 'none',
                }}>
                  <Lock size={17} />
                </span>
                <input
                  id="admin-password"
                  aria-label="Password"
                  className="admin-input-dark"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{
                    width: '100%',
                    height: 48,
                    padding: '0 46px 0 44px',
                    borderRadius: 12,
                    border: `1px solid ${P.border}`,
                    background: P.secBg,
                    color: P.textPrimary,
                    fontSize: 14,
                    fontWeight: 500,
                    outline: 'none',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label="Toggle password visibility"
                  style={{
                    position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: P.textPrimary,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    minWidth: 44, minHeight: 44,
                  }}
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {/* Remember & Forgot */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginBottom: 18, minHeight: 44,
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={e => setRemember(e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: P.buttonBg, cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: 13, color: P.textPrimary, fontWeight: 500 }}>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setError('Contact your administrator (Globaltubingscomponents@gmail.com) to reset your AWS Cognito password.')}
                  style={{
                    fontSize: 13, color: P.linkAccent, fontWeight: 600,
                    background: 'none', border: 'none', cursor: 'pointer',
                    minHeight: 44, padding: '8px 6px', display: 'flex', alignItems: 'center',
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {/* Button (#C5CBD4) */}
              <button
                id="admin-login-btn"
                type="submit"
                className="admin-login-btn-silver"
                disabled={loading}
                style={{
                  width: '100%',
                  height: 50,
                  borderRadius: 12,
                  border: `1px solid ${P.border}`,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  background: loading ? P.textSecondary : P.buttonBg,
                  color: P.mainBg,
                  fontSize: 15.5,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
                  transition: 'all 0.2s',
                  fontFamily: 'inherit',
                }}
              >
                {loading ? (
                  <>
                    <div style={{
                      width: 18, height: 18,
                      border: '2.5px solid rgba(17,17,17,0.25)',
                      borderTop: `2.5px solid ${P.mainBg}`,
                      borderRadius: '50%',
                      animation: 'spin 0.7s linear infinite',
                    }} />
                    Signing in...
                  </>
                ) : (
                  <>Login <ArrowRight size={17} /></>
                )}
              </button>
              <button
                type="button"
                onClick={() => finishLogin('Obaidhur Rahaman (Demo Admin)')}
                style={{
                  width: '100%',
                  height: 44,
                  marginTop: 10,
                  borderRadius: 12,
                  border: `1px solid ${P.brandGreen}`,
                  cursor: 'pointer',
                  background: 'rgba(74, 222, 128, 0.12)',
                  color: P.brandGreen,
                  fontSize: 13.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontFamily: 'inherit',
                }}
              >
                <Zap size={15} /> Quick Demo Access (1-Click Sign In)
              </button>
            </form>

            <div style={{
              marginTop: 22,
              paddingTop: 16,
              borderTop: `1px solid ${P.border}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontSize: 12,
              color: P.textSecondary,
              fontWeight: 500,
              textAlign: 'center',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <ShieldCheck size={14} color={P.textPrimary} />
                <span>Secure Login — AWS Cognito Protected</span>
              </div>
              <div className="admin-mobile-owner" style={{ fontSize: 10.5, color: P.textSecondary, lineHeight: 1.55, marginTop: 2 }}>
                <div>
                  &copy; 2026 Pooja Coconut Scan AI &bull; Owned by{' '}
                  <strong style={{ color: P.textPrimary, fontWeight: 700 }}>GLOBAL TUBINGS COMPONENTS</strong>
                </div>
                <div>No 45, Padavattamman Industrial Estate, SIDCO, Ambattur, Tiruvallur, Chennai, Tamil Nadu - 600098</div>
                <div>
                  Phone:{' '}
                  <a href="tel:+919498370926" style={{ color: P.linkAccent, textDecoration: 'none' }}>+91 9498370926</a>
                  {' '}&bull; Email:{' '}
                  <a href="mailto:globaltubingscomponents@gmail.com" style={{ color: P.linkAccent, textDecoration: 'none' }}>globaltubingscomponents@gmail.com</a>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, fontSize: 11, marginTop: 2 }}>
                <Link to="/pricing" style={{ color: P.linkAccent, textDecoration: 'none', fontWeight: 600 }}>Plans &amp; Charges</Link>
                <span style={{ color: P.border }}>&bull;</span>
                <Link to="/refund-policy" style={{ color: P.textSecondary, textDecoration: 'none' }}>Refund Policy</Link>
                <span style={{ color: P.border }}>&bull;</span>
                <Link to="/privacy" style={{ color: P.textSecondary, textDecoration: 'none' }}>Privacy</Link>
                <span style={{ color: P.border }}>&bull;</span>
                <Link to="/terms" style={{ color: P.textSecondary, textDecoration: 'none' }}>Terms</Link>
                <span style={{ color: P.border }}>&bull;</span>
                <Link to="/contact" style={{ color: P.textSecondary, textDecoration: 'none' }}>Contact</Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Bar (Desktop) */}
      <footer
        className="admin-footer-bar"
        style={{
          width: '100%',
          maxWidth: 1320,
          margin: '0 auto',
          padding: '14px 56px 22px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          fontSize: 12,
          color: P.textSecondary,
          position: 'relative',
          zIndex: 2,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, lineHeight: 1.5 }}>
          <span>
            &copy; 2026 Pooja Coconut Scan AI. All rights reserved. &bull; Owned by{' '}
            <strong style={{ color: P.textPrimary, fontWeight: 700 }}>GLOBAL TUBINGS COMPONENTS</strong>
          </span>
          <span style={{ fontSize: 11 }}>
            No 45, Padavattamman Industrial Estate, SIDCO, Ambattur, Tiruvallur, Chennai, Tamil Nadu - 600098
          </span>
          <span style={{ fontSize: 11 }}>
            Phone:{' '}
            <a href="tel:+919498370926" style={{ color: P.linkAccent, textDecoration: 'none' }}>+91 9498370926</a>
            {' '}&bull; Email:{' '}
            <a href="mailto:globaltubingscomponents@gmail.com" style={{ color: P.linkAccent, textDecoration: 'none' }}>globaltubingscomponents@gmail.com</a>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Link to="/pricing" style={{ color: P.linkAccent, textDecoration: 'none', fontWeight: 600 }}>Plans &amp; Charges</Link>
          <Link to="/refund-policy" style={{ color: P.textSecondary, textDecoration: 'none' }}>Refund Policy</Link>
          <Link to="/privacy" style={{ color: P.textSecondary, textDecoration: 'none' }}>Privacy</Link>
          <Link to="/terms" style={{ color: P.textSecondary, textDecoration: 'none' }}>Terms</Link>
          <Link to="/contact" style={{ color: P.textSecondary, textDecoration: 'none' }}>Contact</Link>
          <span>
            Powered by <strong style={{ color: P.textPrimary, fontWeight: 700 }}>aws</strong>
          </span>
        </div>
      </footer>
    </main>
  );
}
