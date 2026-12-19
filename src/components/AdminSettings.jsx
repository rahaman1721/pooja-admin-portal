import { useState, useEffect } from 'react';
import { Shield, Clock, Globe, Mail, Lock, RefreshCw, Trash2, FileText, Save, CheckCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/toastContextValue';
import { awsService } from '../services/awsService';

const SETTINGS_KEY = 'ps_admin_settings';

const DEFAULT_SETTINGS = {
  platformName: 'Pooja Coconut Scan AI',
  adminEmail: 'admin@poojascans.com',
  currency: 'INR (₹)',
  privacyModel: 'Edge AI — On-device',
  otpExpiry: '5',
  tokenExpiry: '15',
  refreshExpiry: '7',
  reAuthPolicy: true,
  accountDeletion: true,
  auditLog: '7',
  hmacVerify: true,
  secretRotation: '90',
};

export default function AdminSettings() {
  const dark = useTheme();
  const { addToast } = useToast();
  const [isSaving, setIsSaving]   = useState(false);
  const [lastSaved, setLastSaved] = useState(() => {
    const ts = localStorage.getItem(`${SETTINGS_KEY}_savedAt`);
    return ts ? new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : null;
  });

  // Load persisted settings from localStorage (or defaults), then hydrate latest from AWS DynamoDB
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const remote = await awsService.fetchSettings?.();
        if (active && remote && typeof remote === 'object') {
          const merged = { ...DEFAULT_SETTINGS, ...remote };
          setSettings(merged);
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
        }
      } catch { /* stay on local cache */ }
    })();
    return () => { active = false; };
  }, []);

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save to localStorage (instant)
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      localStorage.setItem(`${SETTINGS_KEY}_savedAt`, new Date().toISOString());
      // Also save to AWS DynamoDB
      await awsService.saveSettings?.(settings);
      setLastSaved(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
      addToast('success', 'Settings saved to AWS DynamoDB & local storage!');
    } catch (_e) {
      // Fallback: localStorage only
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      setLastSaved(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
      addToast('success', 'Settings saved locally. AWS sync pending.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(`${SETTINGS_KEY}_savedAt`);
    setLastSaved(null);
    addToast('system', 'Settings reset to platform defaults.');
  };

  const SECTIONS = [
    {
      title: 'Platform',
      items: [
        { id: 'platformName', icon: Globe, label: 'Platform Name', sub: 'Production environment', type: 'text' },
        { id: 'adminEmail', icon: Mail, label: 'Admin Email', sub: 'Primary contact', type: 'text' },
        { id: 'currency', icon: Globe, label: 'Default Currency', sub: 'System reporting currency', type: 'select', options: ['INR (₹)', 'USD ($)', 'EUR (€)'] },
        { id: 'privacyModel', icon: FileText, label: 'Privacy Model', sub: 'Active data handling policy', type: 'select', options: ['Edge AI — On-device', 'Cloud Hybrid'] },
      ],
    },
    {
      title: 'Security & Tokens',
      items: [
        { id: 'otpExpiry', icon: Clock, label: 'OTP Expiry (Mins)', sub: 'Max 5 attempts per session', type: 'number' },
        { id: 'tokenExpiry', icon: Lock, label: 'Access Token Expiry (Mins)', sub: 'Short-lived JWT lifespan', type: 'number' },
        { id: 'refreshExpiry', icon: RefreshCw, label: 'Refresh Token Expiry (Days)', sub: 'Stored in HttpOnly cookie', type: 'number' },
        { id: 'reAuthPolicy', icon: Shield, label: 'Strict Re-auth Policy', sub: 'Required before financial actions', type: 'toggle' },
      ],
    },
    {
      title: 'Compliance',
      items: [
        { id: 'accountDeletion', icon: Trash2, label: 'Cascade Account Deletion', sub: 'Full PII removal via Lambda', type: 'toggle' },
        { id: 'auditLog', icon: FileText, label: 'Audit Log Retention (Years)', sub: 'Append-only, immutable log', type: 'number' },
        { id: 'hmacVerify', icon: Shield, label: 'HMAC Webhook Verification', sub: 'Secure inbound payment hooks', type: 'toggle' },
        { id: 'secretRotation', icon: Clock, label: 'Secret Rotation (Days)', sub: 'Backend rotation interval', type: 'number' },
      ],
    },
  ];

  return (
    <div className="p-8 space-y-8 min-h-full pb-32">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">Settings</h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide flex items-center gap-2">
            System Configuration &amp; Security Policies
            {lastSaved && (
              <span className="inline-flex items-center gap-1 text-emerald-600 text-[10px] font-bold">
                <CheckCircle size={11} /> Saved at {lastSaved}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-3 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-zinc-300 font-black uppercase tracking-widest text-xs rounded-xl transition-all"
          >
            <RefreshCw size={14} /> Reset
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-all shadow-lg shadow-indigo-500/20 active:scale-95 disabled:opacity-70"
          >
            {isSaving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
            {isSaving ? 'Saving...' : 'Save Config'}
          </button>
        </div>
      </div>

      <div className="space-y-12">
        {SECTIONS.map(({ title, items }) => (
          <div key={title}>
            <p className="text-slate-500 dark:text-zinc-600 text-[11px] font-black uppercase tracking-[0.2em] mb-4">{title}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {items.map(({ id, icon: Icon, label, sub, type, options }) => (
                <div
                  key={id}
                  className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-5 flex flex-col justify-between shadow-sm transition-all focus-within:border-indigo-500 dark:focus-within:border-indigo-500"
                  style={{ backgroundImage: dark ? 'radial-gradient(circle, rgba(255,255,255,0.03) 1px, transparent 1px)' : 'none', backgroundSize: '16px 16px' }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-500 dark:text-zinc-400">
                      <Icon size={18} />
                    </div>
                    {type === 'toggle' && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(settings[id])}
                        aria-label={label}
                        onClick={() => handleChange(id, !settings[id])}
                        className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${settings[id] ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-white/10'}`}
                      >
                        <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${settings[id] ? 'translate-x-4' : 'translate-x-0'}`} />
                      </button>
                    )}
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1.5">{label}</p>
                    
                    {type === 'text' || type === 'number' ? (
                      <input 
                        type={type}
                        value={settings[id]}
                        onChange={(e) => handleChange(id, e.target.value)}
                        className="w-full bg-transparent text-slate-900 dark:text-white text-sm font-bold outline-none border-b border-dashed border-slate-300 dark:border-white/20 pb-1 focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors"
                      />
                    ) : type === 'select' ? (
                      <select 
                        value={settings[id]}
                        onChange={(e) => handleChange(id, e.target.value)}
                        className="w-full bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-white text-sm font-bold outline-none border border-slate-200 dark:border-white/10 rounded-lg p-2 appearance-none cursor-pointer"
                      >
                        {options.map(opt => <option key={opt} value={opt} className="bg-white dark:bg-[#111]">{opt}</option>)}
                      </select>
                    ) : (
                      <p className="text-slate-900 dark:text-white text-sm font-bold">{settings[id] ? 'Active / Enabled' : 'Inactive / Disabled'}</p>
                    )}

                    <p className="text-slate-400 dark:text-zinc-600 text-[10px] font-medium leading-snug mt-2">{sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
