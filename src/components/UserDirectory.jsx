import { useState, useEffect } from 'react';
import { Search, Shield, ShieldOff, Eye, RefreshCw, MapPin, Mail, Phone } from 'lucide-react';
import { awsService } from '../services/awsService';
import { useToast } from '../context/toastContextValue';
import UserDetailModal from './UserDetailModal';
import AwsIcon from './common/AwsIcon';
import { formatDisplayCity, isCoordinateString, resolveCityNameAsync } from '../utils/locationFormat';

const AVATAR_COLORS = ['bg-indigo-600','bg-purple-600','bg-emerald-600','bg-amber-500','bg-rose-600','bg-pink-600','bg-cyan-600','bg-orange-500'];
const ROLE_TABS = ['ALL','BUYER','SELLER','BOTH','GUEST'];

function parseCoordsFromLocation(loc) {
  if (!loc) return null;
  const degMatch = String(loc).match(/([0-9.]+)\s*°\s*([NS])\s*,\s*([0-9.]+)\s*°\s*([EW])/i);
  if (degMatch) {
    const lat = parseFloat(degMatch[1]) * (degMatch[2].toUpperCase() === 'S' ? -1 : 1);
    const lng = parseFloat(degMatch[3]) * (degMatch[4].toUpperCase() === 'W' ? -1 : 1);
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
  }
  const numMatch = String(loc).match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (numMatch) {
    return [parseFloat(numMatch[1]), parseFloat(numMatch[2])];
  }
  return null;
}

export default function UserDirectory() {
  const { addToast } = useToast();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery]     = useState('');
  const [roleTab, setRoleTab] = useState('ALL');
  const [blocking, setBlocking] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsersData = async () => {
    try {
      const [data, inspections] = await Promise.all([
        awsService.fetchUsers(),
        awsService.fetchInspections().catch(() => []),
      ]);
      const seenUserIds = new Set();
      const seenEmails = new Set();
      const mapped = [];
      (data || []).forEach((u, i) => {
        const uid = u.userId || u.id || `USR-${1001 + i}`;
        const rawRole = String(u.role || '').toLowerCase();
        const isGuestUser =
          rawRole === 'guest' ||
          String(u.email || '').endsWith('@poojascans.guest') ||
          String(uid).startsWith('GST-') ||
          String(uid).startsWith('GUEST-');
        const emailKey = !isGuestUser && u.email ? String(u.email).trim().toLowerCase() : null;
        if (seenUserIds.has(uid) || (emailKey && seenEmails.has(emailKey))) return;
        seenUserIds.add(uid);
        if (emailKey) seenEmails.add(emailKey);
        const userScans = (inspections || []).filter(
          (ins) => ins.sellerId === uid || ins.buyerId === uid || ins.inspectorId === uid || ins.sellerId === u.id
        );
        const avgScore = userScans.length > 0
          ? Math.round(userScans.reduce((acc, s) => acc + (Number(s.aiGradeScore ?? s.qualityScore) || 0), 0) / userScans.length)
          : null;
        const isPlaceholderLoc = (val) => !val || /^(location pending|gps pending|tamil nadu, india|pollachi, tamil nadu)$/i.test(String(val).trim());
        const scanLoc = userScans
          .map((ins) => {
            try { return JSON.parse(ins.inspectorNotes || '{}')?.location; } catch { return ''; }
          })
          .find((loc) => !isPlaceholderLoc(loc));
        const rawLoc = !isPlaceholderLoc(u.location) ? u.location : (scanLoc || u.location || 'Location Pending');
        const parsedCoords = (u.lat && u.lng) ? [u.lat, u.lng] : parseCoordsFromLocation(rawLoc);
        mapped.push({
          id: u.id || uid,
          userId: uid,
          name: u.name || u.email?.split('@')[0] || (isGuestUser ? `Guest (${uid})` : 'User'),
          email: u.email || '—',
          phone: u.phone || (isGuestUser ? 'Guest Device' : '—'),
          role: isGuestUser ? 'GUEST' : (rawRole || 'buyer').toUpperCase(),
          title: isGuestUser ? 'Guest' : (rawRole === 'both' ? 'Buyer & Seller' : rawRole === 'seller' ? 'Seller' : 'Buyer'),
          businessName: u.businessName || '',
          gstNumber: u.gstNumber || '',
          location: formatDisplayCity(rawLoc),
          rawLocation: rawLoc,
          coords: parsedCoords,
          totalScans: userScans.length,
          totalBatches: u.totalTrades || 0,
          avgScore,
          scans: userScans.slice(0, 8),
          signupDate: u.createdAt ? new Date(u.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—',
          joined: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
          lastActive: u.updatedAt ? new Date(u.updatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Active',
          isBlocked: u.isBlocked || (u.isActive === false),
          isVerified: !isGuestUser && u.isVerified !== false,
          avatar: (u.name || u.email || 'U').slice(0, 2).toUpperCase(),
          color: AVATAR_COLORS[mapped.length % AVATAR_COLORS.length],
          colorIndex: mapped.length,
        });
      });
      setUsers(mapped);
      mapped.filter((m) => isCoordinateString(m.rawLocation)).slice(0, 12).forEach(async (item) => {
        const cityLabel = await resolveCityNameAsync(item.rawLocation);
        if (cityLabel && !isCoordinateString(cityLabel)) {
          setUsers((prev) => prev.map((u) => (u.id === item.id ? { ...u, location: cityLabel } : u)));
        }
      });
    } catch(e) {
      console.warn(e);
      addToast('error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const load = () => {
    setLoading(true);
    return fetchUsersData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchUsersData();
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    { label: 'Both', value: users.filter(u=>u.role==='BOTH').length, color: 'text-purple-600 dark:text-purple-400' },
    { label: 'Guests', value: users.filter(u=>u.role==='GUEST').length, color: 'text-orange-600 dark:text-orange-400' },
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
    } catch (_e) {
      addToast('error', 'Action failed. Try again.');
    } finally {
      setBlocking(null);
    }
  };

  const card = 'bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-5 shadow-sm hover:shadow-md dark:hover:border-white/10 transition-all flex flex-col gap-4';

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter flex items-center gap-3">
            User Directory
            <span className="inline-flex items-center gap-2 text-[11px] leading-none tracking-wide px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30 whitespace-nowrap">
              <AwsIcon className="w-5 h-3.5 translate-y-[0.5px]" />
              <span>AWS Live</span>
            </span>
          </h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-2 font-semibold">{loading ? 'Loading…' : `${users.length} registered participants`}</p>
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-600 dark:text-zinc-300 text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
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
            <div
              key={user.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedUser(user)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedUser(user); } }}
              className={`${card} cursor-pointer hover:border-orange-500/40 ${user.isBlocked ? 'opacity-60 border-red-200 dark:border-red-500/20' : ''}`}
            >
              {/* Avatar + Name */}
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0 ${user.color}`}>
                  {user.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-slate-900 dark:text-white font-bold text-sm truncate">{user.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-widest border ${
                      user.role==='BOTH'
                        ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-500/20'
                        : user.role==='SELLER'
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                        : user.role==='GUEST'
                        ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-500/20'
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
                  <MapPin size={11} className="flex-shrink-0 text-orange-500" />
                  <span className="truncate">{user.location}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">Joined {user.joined}</p>
                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setSelectedUser(user)}
                    title="View profile & location"
                    className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-zinc-300 hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-500/15 dark:hover:text-orange-300 text-[10px] font-bold flex items-center gap-1 transition-all"
                  >
                    <Eye size={11} /> Details
                  </button>
                  <button
                    type="button"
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

      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          colorIndex={selectedUser.colorIndex || 0}
          isBlocked={selectedUser.isBlocked}
          onClose={() => setSelectedUser(null)}
          onToggleBlock={async () => {
            await handleToggleBlock(selectedUser);
            setSelectedUser(prev => prev ? { ...prev, isBlocked: !prev.isBlocked } : null);
          }}
          onUserDeleted={(uid) => {
            setUsers(prev => prev.filter(u => u.id !== uid));
            setSelectedUser(null);
          }}
        />
      )}
    </div>
  );
}
