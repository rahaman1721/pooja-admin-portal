import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import '../index.css';
import { ThemeContext } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import ToastContainer from './common/ToastContainer';
import AwsIcon from './common/AwsIcon';
import AdminSidebar from './AdminSidebar';
import { mainNav, helpNav } from '../constants/adminNav';
import AdminHeader from './AdminHeader';

export default function AdminLayout() {
  const [dark, setDark] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const active = location.pathname;

  useEffect(() => {
    document.body.classList.add('admin-mode');
    return () => document.body.classList.remove('admin-mode');
  }, []);

  const currentSection = [...mainNav, ...helpNav].find(i => i.path === active)?.label || 'Dashboard';

  return (
    <ToastProvider>
      <div className={`flex h-screen w-full overflow-hidden ${dark ? 'dark' : ''}`} style={{ fontFamily: 'Inter, sans-serif' }}>
        <AdminSidebar
          dark={dark}
          active={active}
          mobileOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        
        <main className="flex-1 flex flex-col min-w-0 bg-[#F7F6F2] dark:bg-[#111111] transition-colors">
          <AdminHeader
            title={currentSection}
            dark={dark}
            setDark={setDark}
            onMenuClick={() => setMobileMenuOpen(v => !v)}
          />

          <div className="flex-1 overflow-auto flex flex-col">
            <div className="flex-1">
              <ThemeContext.Provider value={dark}>
                <Outlet />
              </ThemeContext.Provider>
            </div>
            <footer className="px-8 py-3 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-zinc-400 flex flex-wrap items-center justify-between gap-2">
              <span>
                &copy; 2026 Pooja Scan AI. All rights reserved. &bull; Owned by{' '}
                <strong className="text-slate-700 dark:text-zinc-200 font-semibold">Global Tubings Components</strong>
              </span>
              <span className="inline-flex flex-wrap items-center gap-1.5 leading-none">
                <span>
                  Developed by{' '}
                  <strong className="text-slate-700 dark:text-zinc-200 font-semibold">Obi Rahaman</strong>
                </span>
                <span aria-hidden="true">&bull;</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-zinc-200">
                  <span>Powered by</span>
                  <AwsIcon className="w-5 h-3.5 translate-y-[0.5px]" />
                  <span>AWS</span>
                </span>
              </span>
            </footer>
          </div>
        </main>
        <ToastContainer />
      </div>
    </ToastProvider>
  );
}
