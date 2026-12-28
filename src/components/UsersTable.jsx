import { useState, useEffect } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import UserDetailModal from './UserDetailModal';
import { awsService } from '../services/awsService';
import { useToast } from '../context/toastContextValue';
import AwsIcon from './common/AwsIcon';
import { formatDisplayCity, isCoordinateString, resolveCityNameAsync } from '../utils/locationFormat';

const AVATAR_COLORS = ['bg-indigo-600', 'bg-purple-600', 'bg-emerald-600', 'bg-amber-500', 'bg-rose-600', 'bg-pink-600'];

const REGION_COORDS = {
  'chennai': [13.0827, 80.2707],
  'pollachi': [10.6609, 77.0048],
  'coimbatore': [11.0168, 76.9558],
  'erode': [11.3410, 77.7172],
  'tirupur': [11.1085, 77.3411],
  'tiruppur': [11.1085, 77.3411],
  'nagercoil': [8.1833, 77.4119],
  'kanyakumari': [8.0883, 77.5385],
  'thanjavur': [10.7870, 79.1378],
  'papanasam': [10.9278, 79.2690],
  'madurai': [9.9252, 78.1198],
  'salem': [11.6643, 78.1460],
  'trichy': [10.7905, 78.7047],
  'tiruchirappalli': [10.7905, 78.7047],
  'tiptur': [13.2625, 76.4786],
  'bengaluru': [12.9716, 77.5946],
  'bangalore': [12.9716, 77.5946],
  'kochi': [9.9312, 76.2673],
};

function getCoordsForLocation(locStr) {
  if (!locStr) return null;
  const raw = String(locStr);
  const degMatch = raw.match(/([0-9.]+)\s*°\s*([NS])\s*,\s*([0-9.]+)\s*°\s*([EW])/i);
  if (degMatch) {
    const lat = parseFloat(degMatch[1]) * (degMatch[2].toUpperCase() === 'S' ? -1 : 1);
    const lng = parseFloat(degMatch[3]) * (degMatch[4].toUpperCase() === 'W' ? -1 : 1);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  const numMatch = raw.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (numMatch) {
    return [parseFloat(numMatch[1]), parseFloat(numMatch[2])];
  }
  const lower = raw.toLowerCase();
  for (const [region, coords] of Object.entries(REGION_COORDS)) {
    if (lower.includes(region)) return coords;
  }
  // Leave unknown cities as null so UserDetailModal geocodes exact location via Nominatim
  return null;
}

export default function UsersTable() {
  const { addToast }            = useToast();
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [query, setQuery]       = useState('');
  const [selected, setSelected] = useState([]);
  const [viewUser, setViewUser] = useState(null);
  const [viewIdx, setViewIdx]   = useState(null);
  const [blockedIds, setBlockedIds] = useState([]);

  const fetchLiveUsersData = async () => {
    try {
      const awsUsers = await awsService.fetchUsers();
      if (awsUsers && awsUsers.length > 0) {
        const blocked = [];
        const formatted = awsUsers.map((u, i) => {
          const userCoords = (u.lat && u.lng) ? [u.lat, u.lng] : getCoordsForLocation(u.location);
          const isGuestUser = (u.userId && u.userId.startsWith('GST-')) || (u.id && u.id.startsWith('GST-')) || (u.role === 'guest');
          const pk = u.id || u.userId || 'N/A';
          if (u.isActive === false || u.isBlocked) blocked.push(pk);

          return {
            id: pk,
            userId: u.userId || u.id || 'N/A',
            name: u.name || u.email?.split('@')[0] || (isGuestUser ? 'Guest Scanner' : 'Unknown'),
            tier: String(u.subscriptionPlan || '').toLowerCase() === 'diamond' ? 'Diamond' : String(u.subscriptionPlan || '').toLowerCase() === 'gold' ? 'Gold' : 'Demo',
            email: u.email || '',
            phone: u.phone || '',
            location: u.location ? formatDisplayCity(u.location).toUpperCase() : 'LOCATION PENDING',
            rawLocation: u.location || '',
            title: isGuestUser ? 'GUEST' : (u.role || 'USER').toUpperCase(),
            isGuest: isGuestUser,
            coords: userCoords,
            lat: userCoords?.[0] ?? null,
            lng: userCoords?.[1] ?? null,
            joined: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : '—',
            avatar: (u.name || u.email || (isGuestUser ? 'GS' : 'U')).substring(0, 2).toUpperCase(),
            color: isGuestUser ? 'bg-amber-600' : AVATAR_COLORS[i % AVATAR_COLORS.length],
            signupDate: u.createdAt || '—',
            totalScans: u.totalTrades || 0,
            totalBatches: u.totalTrades || 0,
            lastActive: u.updatedAt ? new Date(u.updatedAt).toLocaleTimeString() : '—',
            notes: []
          };
        });
        setUsers(formatted);
        setBlockedIds(blocked);
        // Resolve any coordinate-formatted locations to live Nominatim city names asynchronously
        formatted.filter((f) => isCoordinateString(f.rawLocation)).slice(0, 10).forEach(async (item) => {
          const cityLabel = await resolveCityNameAsync(item.rawLocation);
          if (cityLabel && !isCoordinateString(cityLabel)) {
            setUsers((prev) => prev.map((u) => (u.id === item.id ? { ...u, location: cityLabel.toUpperCase() } : u)));
          }
        });
      } else {
        setUsers([]);
        setBlockedIds([]);
      }
    } catch (e) {
      console.warn('Live users fetch error:', e);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadLiveUsers = () => {
    setLoading(true);
    return fetchLiveUsersData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchLiveUsersData();
    })();
    return () => { active = false; };
  }, []);

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(query.toLowerCase()) ||
    u.location.toLowerCase().includes(query.toLowerCase()) ||
    (u.userId || u.id).toLowerCase().includes(query.toLowerCase()) ||
    u.email.toLowerCase().includes(query.toLowerCase())
  );

  const toggleSelect = (id) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const toggleSelectAll = () => {
    if (selected.length === filtered.length) setSelected([]);
    else setSelected(filtered.map(u => u.id));
  };

  const toggleBlock = async (id) => {
    const currentlyBlocked = blockedIds.includes(id);
    try {
      if (currentlyBlocked) {
        await awsService.unblockUser(id);
        setBlockedIds(prev => prev.filter(x => x !== id));
        addToast('success', 'Participant unblocked in AWS DynamoDB.');
      } else {
        await awsService.blockUser(id);
        setBlockedIds(prev => [...prev, id]);
        addToast('warning', 'Participant blocked in AWS DynamoDB.');
      }
    } catch (err) {
      console.error('[UsersTable] Block toggle failed:', err);
      addToast('error', 'Failed to update participant status in AWS.');
    }
  };

  const handleBulkBlock = async (blockTarget) => {
    if (!selected.length) return;
    try {
      await Promise.all(selected.map(id => blockTarget ? awsService.blockUser(id) : awsService.unblockUser(id)));
      setBlockedIds(prev => blockTarget
        ? Array.from(new Set([...prev, ...selected]))
        : prev.filter(id => !selected.includes(id))
      );
      addToast('success', `${blockTarget ? 'Blocked' : 'Unblocked'} ${selected.length} participant(s).`);
      setSelected([]);
    } catch (err) {
      console.error('[UsersTable] Bulk block failed:', err);
      addToast('error', 'Bulk update failed.');
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-[#141517] border border-slate-200/80 dark:border-white/10 rounded-2xl overflow-hidden shadow-sm dark:shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-[#18191c]/50">
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-slate-900 dark:text-white font-extrabold text-base tracking-wider uppercase">
                PARTICIPANT DIRECTORY
              </h3>
              <span className="inline-flex items-center gap-2 text-[10px] leading-none px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold tracking-wider border border-emerald-500/20 dark:border-emerald-500/30 whitespace-nowrap">
                <AwsIcon className="w-5 h-3.5 translate-y-[0.5px]" />
                <span>AWS LIVE SYNC</span>
              </span>
            </div>
            <p className="text-slate-500 dark:text-zinc-500 text-[11px] mt-1 font-semibold tracking-wider uppercase">
              REAL-TIME STATUS MONITOR (DYNAMODB CONNECTED)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selected.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleBulkBlock(true)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase tracking-wider"
                >
                  Block ({selected.length})
                </button>
                <button
                  onClick={() => handleBulkBlock(false)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider"
                >
                  Unblock
                </button>
              </div>
            )}
            <button 
              onClick={loadLiveUsers} 
              disabled={loading}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
              title="Refresh from AWS DynamoDB"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <div className="flex items-center gap-2.5 bg-white dark:bg-[#1b1c20] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2 w-full sm:w-72 focus-within:border-indigo-500/50 dark:focus-within:border-emerald-500/50 transition-all">
              <Search size={14} className="text-slate-400 dark:text-zinc-500 flex-shrink-0" />
              <input 
                value={query} 
                onChange={e => setQuery(e.target.value)} 
                placeholder="Search name, region, ID..."
                className="bg-transparent text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-zinc-600 outline-none w-full font-medium" 
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="max-h-[390px] overflow-x-auto overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#18191c]/95 backdrop-blur-sm">
              <tr className="border-b border-slate-100 dark:border-white/5">
                <th className="px-6 py-3.5 w-10">
                  <input 
                    type="checkbox" 
                    checked={selected.length > 0 && selected.length === filtered.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 dark:border-zinc-700 text-indigo-600 dark:text-emerald-500 focus:ring-0 accent-indigo-600 dark:accent-emerald-500 cursor-pointer" 
                  />
                </th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">ID</th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">PARTICIPANT</th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">EMAIL / PHONE</th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">REGION</th>
                <th className="px-4 py-3.5 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">PLATFORM ROLE</th>
                <th className="px-6 py-3.5 text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">JOIN DATE</th>
              </tr>
            </thead>
            {loading ? (
              <tbody>
                {[1,2,3,4,5].map(i => (
                  <tr key={i} className="border-b border-slate-100 dark:border-white/5">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-6 py-5">
                        <div className="h-3 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" style={{ width: `${40 + Math.random() * 40}%` }} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <p className="text-slate-400 dark:text-zinc-500 text-sm font-bold uppercase tracking-widest">No matching participants found.</p>
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filtered.map((user, idx) => {
                const isBlocked = blockedIds.includes(user.id);
                return (
                  <tr 
                    key={user.id} 
                    onClick={() => { setViewUser(user); setViewIdx(idx); }}
                    className={`hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer group ${isBlocked ? 'opacity-50 bg-red-50 dark:bg-red-900/10' : ''}`}
                  >
                    <td className="px-6 py-4" onClick={e => e.stopPropagation()}>
                      <input 
                        type="checkbox" 
                        checked={selected.includes(user.id)} 
                        onChange={() => toggleSelect(user.id)} 
                        className="rounded border-slate-300 dark:border-zinc-700 text-indigo-600 dark:text-emerald-500 focus:ring-0 accent-indigo-600 dark:accent-emerald-500 cursor-pointer" 
                      />
                    </td>
                    <td className="px-4 py-4 font-mono text-xs font-semibold text-slate-500 dark:text-zinc-500 uppercase tracking-tight">{user.userId || user.id}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-extrabold shadow-sm flex-shrink-0 ${user.color || 'bg-indigo-600'}`}>
                          {user.avatar}
                        </div>
                        <div>
                          <p className="text-slate-900 dark:text-white font-bold text-sm tracking-wide flex items-center gap-1.5">
                            {user.name}
                            {user.tier === 'Gold' && <span className="text-amber-500 text-xs">⭐</span>}
                            {user.tier === 'Diamond' && <span className="text-cyan-500 text-xs">💎</span>}
                          </p>
                          {isBlocked && <p className="text-red-500 text-[9px] font-bold uppercase tracking-widest mt-0.5">Blocked Participant</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-slate-700 dark:text-zinc-300 text-xs font-medium">{user.email}</p>
                      <p className="text-slate-400 dark:text-zinc-500 text-[11px] font-medium mt-0.5 tracking-wide">{user.phone}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-600 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">{user.location}</td>
                    <td className="px-4 py-4">
                      {user.title === 'SELLER' ? (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                          SELLER
                        </span>
                      ) : user.title === 'BOTH' ? (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20">
                          BOTH
                        </span>
                      ) : user.isGuest || user.title === 'GUEST' ? (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
                          GUEST
                        </span>
                      ) : (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20">
                          BUYER
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-400 dark:text-zinc-500 text-xs font-medium uppercase tracking-wider whitespace-nowrap">{user.joined}</td>
                  </tr>
                );
              })}
              </tbody>
            )}
          </table>
        </div>
        {!loading && filtered.length > 0 && (
          <div className="px-6 py-2.5 border-t border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-[#18191c]/50 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-zinc-500">
            <span>{filtered.length} participant{filtered.length === 1 ? '' : 's'}</span>
            {filtered.length > 5 && <span>Scroll inside table to view more</span>}
          </div>
        )}
      </div>

      {viewUser && (
        <UserDetailModal 
          user={viewUser} 
          colorIndex={viewIdx} 
          onClose={() => setViewUser(null)}
          isBlocked={blockedIds.includes(viewUser.id)} 
          onToggleBlock={() => toggleBlock(viewUser.id)}
          onUserDeleted={(deletedId) => {
            setUsers(prev => prev.filter(u => u.id !== deletedId));
            setViewUser(null);
          }}
        />
      )}
    </>
  );
}
