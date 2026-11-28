import { useState, useEffect } from 'react';
import { Users, Search, Shield, ShieldOff, Eye, RefreshCw, MapPin, Mail, Phone, UserCheck, UserX } from 'lucide-react';
import { awsService } from '../services/awsService';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const AVATAR_COLORS = ['bg-indigo-600','bg-purple-600','bg-emerald-600','bg-amber-500','bg-rose-600','bg-pink-600','bg-cyan-600','bg-orange-500'];
const ROLE_TABS = ['ALL','BUYER','SELLER','GUEST'];

export default function UserDirectory() {
  const dark = useTheme();
  const { addToast } = useToast();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery]     = useState('');
  const [roleTab, setRoleTab] = useState('ALL');
  const [blocking, setBlocking] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await awsService.fetchUsers();
      setUsers((data || []).map((u, i) => ({
        id: u.id || u.userId || `USR-${1001+i}`,
        name: u.name || u.email?.split('@')[0] || 'User',
        email: u.email || 'user@example.com',
        phone: u.phone || '+91 98765 43210',
        role: (u.role || 'BUYER').toUpperCase(),
        location: (u.location || 'Tamil Nadu, India'),
        joined: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—',
        lastActive: u.updatedAt ? new Date(u.updatedAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}) : 'Active',
        isBlocked: u.isBlocked || false,
        isVerified: u.isVerified !== false,
        avatar: (u.name||u.email||'U').slice(0,2).toUpperCase(),
        color: AVATAR_COLORS[i % AVATAR_COLORS.length],
      })));
    } catch(e) {
      console.warn(e);
      addToast('error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = users.filter(u => {
    const matchRole = roleTab === 'ALL' || u.role === roleTab;
    const q = query.toLowerCase();
    const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.location.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const stats = [
    { label: 'Total Users', value: users.length, color: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Buyers', value: users.filter(u=>u.role==='BUYER').length, color: 'text-blue-600 dark:text-blue-400' },
    { label: 'Sellers', value: users.filter(u=>u.role==='SELLER').length, color: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Blocked', value: users.filter(u=>u.isBlocked).length, color: 'text-red-600 dark:text-red-400' },
  ];

  const handleToggleBlock = async (user) => {
    setBlocking(user.id);
    try {
      if (user.isBlocked) {
        await awsService.unblockUser(user.id);
        addToast('success', `${user.name} unblocked.`);
      } else {
        await awsService.blockUser(user.id);
        addToast('success', `${user.name} blocked.`);
      }
      setUsers(prev => prev.map(u => u.id === user.id ? {...u, isBlocked: !u.isBlocked} : u));
    } catch(e) {
      addToast('error', 'Action failed. Try again.');
    } finally {
      setBlocking(null);
    }
  };

  const card = 'bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-5 shadow-sm hover:shadow-md dark:hover:border-white/10 transition-all flex flex-col gap-4';

  return (
    <div className="p-8 space-y-8 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter flex items-center gap-3">
            User Directory
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30">AWS Live</span>
          </h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-2 font-semibold">{loading ? 'Loading…' : `${users.length} registered participants`}</p>
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-600 dark:text-zinc-300 text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-5 shadow-sm">
            <p className="text-slate-400 dark:text-zinc-500 text-xs font-bold uppercase tracking-widest mb-2">{s.label}</p>
            <p className={`text-3xl font-black ${s.color}`}>{loading ? '—' : s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-slate-100 dark:bg-[#111] p-1 rounded-xl border border-slate-200 dark:border-white/5">
          {ROLE_TABS.map(t => (
            <button key={t} onClick={() => setRoleTab(t)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                roleTab===t ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white'
              }`}>{t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-1 max-w-xs bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2">
          <Search size={14} className="text-slate-400" />
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, location…"
            className="bg-transparent text-slate-900 dark:text-white text-xs outline-none w-full font-medium placeholder:text-slate-400 dark:placeholder:text-zinc-600" />
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <RefreshCw size={28} className="animate-spin text-indigo-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24 text-slate-400 dark:text-zinc-500 font-semibold">No users found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(user => (
            <div key={user.id} className={card + (user.isBlocked ? ' opacity-60 border-red-200 dark:border-red-500/20' : '')}>
              {/* Avatar + Name */}
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0 ${user.color}`}>
                  {user.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-slate-900 dark:text-white font-bold text-sm truncate">{user.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-widest border ${
                      user.role==='SELLER'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                        : 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20'
                    }`}>{user.role}</span>
                    {user.isBlocked && <span className="text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-widest bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20">BLOCKED</span>}
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                  <Mail size={11} className="flex-shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                  <Phone size={11} className="flex-shrink-0" />
                  <span>{user.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                  <MapPin size={11} className="flex-shrink-0" />
                  <span className="truncate">{user.location}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">Joined {user.joined}</p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleToggleBlock(user)}
                    disabled={blocking === user.id}
                    title={user.isBlocked ? 'Unblock user' : 'Block user'}
                    className={`p-1.5 rounded-lg transition-all text-xs ${
                      user.isBlocked
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100'
                        : 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100'
                    } disabled:opacity-50`}
                  >
                    {blocking === user.id ? <RefreshCw size={12} className="animate-spin" /> : user.isBlocked ? <ShieldOff size={12} /> : <Shield size={12} />}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
