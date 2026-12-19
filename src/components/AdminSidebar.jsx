import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authStorage from '../utils/authStorage';
import { Search, LogOut, X, Lock } from 'lucide-react';
import { mainNav, helpNav } from '../constants/adminNav';

export default function AdminSidebar({ dark, active, mobileOpen = false, onClose }) {
  const navigate = useNavigate();
  const [consoleQuery, setConsoleQuery] = useState('');

  const allNavItems = [...mainNav, ...helpNav];
  const normalizedQ = consoleQuery.trim().toLowerCase();
  const matchedNav = normalizedQ
    ? allNavItems.filter(item =>
        item.label.toLowerCase().includes(normalizedQ) ||
        item.path.toLowerCase().includes(normalizedQ)
      )
    : [];

  const goToPath = (path) => {
    navigate(path);
    setConsoleQuery('');
    onClose?.();
  };

  const sidebarCls = dark
    ? 'bg-[#121315] border-white/10 text-white'
    : 'bg-[#FAF9F6] border-[#EDEAE0] text-slate-900 shadow-sm';

  const navText = dark
    ? 'text-zinc-300 hover:text-white hover:bg-white/5 font-semibold'
    : 'text-slate-800 hover:text-slate-950 hover:bg-[#F0EEE6] font-bold';

  const navActive = dark
    ? 'bg-white/10 text-white font-bold'
    : 'bg-[#E8E4D8] text-slate-950 font-black border border-[#D5D0C0] shadow-sm';

  const logoBg = dark ? 'bg-white text-black' : 'bg-indigo-600 text-white';

  const NavItem = ({ icon: Icon, label, path, locked }) => {
    const isActive = active === path;
    return (
      <button
        type="button"
        onClick={() => goToPath(path)}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all ${isActive ? navActive : navText}`}
      >
        <Icon size={17} className={isActive ? (dark ? 'text-white' : 'text-indigo-700') : (dark ? 'text-zinc-400' : 'text-slate-700')} />
        <span className="flex-1 text-left truncate">{label}</span>
        {locked && (
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
            <Lock size={9} />
            Soon
          </span>
        )}
      </button>
    );
  };

  const renderInner = (isDrawer = false) => (
    <aside className={`w-60 lg:w-56 h-full flex-shrink-0 flex flex-col border-r transition-colors ${sidebarCls}`}>
      {/* Brand Header */}
      <div className="px-5 pt-6 pb-5 flex items-center justify-between gap-3">
        <button type="button" onClick={() => goToPath('/admin/dashboard')} className="flex items-center gap-3 text-left">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shadow-md ${logoBg}`}>
            P
          </div>
          <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">Pooja Admin</span>
        </button>
        {isDrawer && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Search Console */}
      <div className="px-4 mb-4 relative">
        <div className={`flex items-center gap-2 rounded-xl px-3.5 py-2 border ${dark ? 'bg-white/5 border-white/10' : 'bg-white border-[#EDEAE0] shadow-sm'}`}>
          <Search size={14} className={dark ? 'text-zinc-400' : 'text-slate-600'} />
          <input
            value={consoleQuery}
            onChange={e => setConsoleQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && matchedNav.length > 0) {
                goToPath(matchedNav[0].path);
              }
            }}
            placeholder="Search console..."
            className={`bg-transparent text-xs outline-none w-full font-bold ${dark ? 'text-white placeholder-zinc-500' : 'text-slate-900 placeholder-slate-500'}`}
          />
        </div>
        {normalizedQ && (
          <div className="absolute left-4 right-4 top-full mt-1.5 z-40 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1a1b1f] shadow-xl overflow-hidden">
            {matchedNav.length === 0 ? (
              <p className="px-3 py-2 text-[11px] text-slate-500 dark:text-zinc-400">No matching section</p>
            ) : (
              matchedNav.map(item => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => goToPath(item.path)}
                  className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-200 hover:bg-indigo-50 dark:hover:bg-indigo-600/30 hover:text-indigo-700 dark:hover:text-white transition-colors"
                >
                  {item.label}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="px-3 mb-4 flex-1 overflow-y-auto">
        <div className="mb-4">
          <p className={`text-[10px] font-black uppercase tracking-[0.18em] px-3.5 mb-2 ${dark ? 'text-zinc-400' : 'text-slate-900'}`}>
            Platform Control
          </p>
          <nav className="space-y-1">{mainNav.map(item => <NavItem key={item.path} {...item} />)}</nav>
        </div>

        <div className="mb-4">
          <p className={`text-[10px] font-black uppercase tracking-[0.18em] px-3.5 mb-2 mt-4 ${dark ? 'text-zinc-400' : 'text-slate-900'}`}>
            System Support
          </p>
          <nav className="space-y-1">{helpNav.map(item => <NavItem key={item.path} {...item} />)}</nav>
        </div>
      </div>

      {/* Footer Profile & Logout */}
      <div className={`mt-auto px-4 py-5 border-t ${dark ? 'border-white/5 bg-[#16171a]' : 'border-[#EDEAE0] bg-[#F5F4EE]'}`}>
        <button
          type="button"
          onClick={() => {
            if (typeof authStorage !== 'undefined' && authStorage.clearSession) {
              authStorage.clearSession();
            }
            localStorage.removeItem('ps_logged_in');
            localStorage.removeItem('ps_role');
            localStorage.removeItem('ps_user_name');
            localStorage.removeItem('ps_remember_admin');
            window.location.href = '/admin/login';
          }}
          className="w-full mb-4 py-2 px-3 flex items-center justify-center gap-2 text-rose-600 hover:bg-rose-500/10 rounded-xl transition-all text-[11px] font-black uppercase tracking-wider border border-rose-500/30"
        >
          <LogOut size={14} strokeWidth={2.5} />
          <span>LOG OUT</span>
        </button>

        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black ${dark ? 'bg-white/10 text-white' : 'bg-slate-300 text-slate-900'}`}>
            AD
          </div>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-black truncate text-slate-900 dark:text-white">Admin User</p>
            <p className={`text-[9px] font-extrabold uppercase tracking-wider ${dark ? 'text-zinc-400' : 'text-slate-700'}`}>Super Admin</p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex h-full">{renderInner(false)}</div>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <div className="relative z-10 h-full">{renderInner(true)}</div>
        </div>
      )}
    </>
  );
}
