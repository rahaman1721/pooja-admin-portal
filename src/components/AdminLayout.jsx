import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ThemeContext } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import ToastContainer from './common/ToastContainer';
import AdminSidebar, { mainNav, helpNav } from './AdminSidebar';
import AdminHeader from './AdminHeader';

export default function AdminLayout() {
  const [dark, setDark] = useState(true);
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
        <AdminSidebar dark={dark} active={active} />
        
        <main className="flex-1 flex flex-col min-w-0 bg-[#F7F6F2] dark:bg-[#111111] transition-colors">
          <AdminHeader title={currentSection} dark={dark} setDark={setDark} />

          <div className="flex-1 overflow-auto">
            <ThemeContext.Provider value={dark}>
              <Outlet />
            </ThemeContext.Provider>
          </div>
        </main>
        <ToastContainer />
      </div>
    </ToastProvider>
  );
}
