import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderOpen, BarChart2, Users, HeadphonesIcon, Settings, Search, CreditCard, LogOut, MessageSquare, Scale, BellRing, Star, Bot } from 'lucide-react';

export const mainNav = [
  { label: 'Dashboard',       icon: LayoutDashboard, path: '/admin/dashboard'      },
  { label: 'Scan Reports',    icon: FolderOpen,      path: '/admin/reports'        },
  { label: 'Trade Monitor',   icon: BarChart2,       path: '/admin/trade'          },
  { label: 'Disputes',        icon: Scale,           path: '/admin/disputes'       },
  { label: 'Quality Override',icon: Bot,             path: '/admin/quality'        },
  { label: 'Users',           icon: Users,           path: '/admin/directory'      },
  { label: 'Payments',        icon: CreditCard,      path: '/admin/payments'       },
  { label: 'Conversations',   icon: MessageSquare,   path: '/admin/conversations'  },
  { label: 'Reviews',         icon: Star,            path: '/admin/reviews'        },
];

export const helpNav = [
  { label: 'Broadcast',    icon: BellRing,       path: '/admin/broadcast' },
  { label: 'Support Desk', icon: HeadphonesIcon, path: '/admin/support'  },
  { label: 'Settings',     icon: Settings,       path: '/admin/settings' },
];

export default function AdminSidebar({ dark, active }) {
  const navigate = useNavigate();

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

  const NavItem = ({ icon: Icon, label, path }) => {
    const isActive = active === path;
    return (
      <button
        onClick={() => navigate(path)}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all ${isActive ? navActive : navText}`}
      >
        <Icon size={17} className={isActive ? (dark ? 'text-white' : 'text-indigo-700') : (dark ? 'text-zinc-400' : 'text-slate-700')} />
        {label}
      </button>
    );
  };

  return (
    <aside className={`w-56 flex-shrink-0 flex flex-col border-r transition-colors ${sidebarCls}`}>
      {/* Brand Header */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shadow-md ${logoBg}`}>
          P
        </div>
        <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">Pooja Admin</span>
      </div>

      {/* Search Console */}
      <div className="px-4 mb-4">
        <div className={`flex items-center gap-2 rounded-xl px-3.5 py-2 border ${dark ? 'bg-white/5 border-white/10' : 'bg-white border-[#EDEAE0] shadow-sm'}`}>
          <Search size={14} className={dark ? "text-zinc-400" : "text-slate-600"} />
          <input 
            placeholder="Search console..." 
            className={`bg-transparent text-xs outline-none w-full font-bold ${dark ? 'text-white placeholder-zinc-500' : 'text-slate-900 placeholder-slate-500'}`} 
          />
        </div>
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
}
