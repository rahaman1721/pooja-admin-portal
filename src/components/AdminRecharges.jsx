import { useState, useEffect, useCallback } from 'react';
import {
  Zap, Search, Download, RefreshCw, Loader2, CheckCircle2, Clock, Sparkles, Crown, Layers,
} from 'lucide-react';
import { awsService } from '../services/awsService';
import { useToast } from '../context/toastContextValue';

function formatMoney(v) {
  const n = Number(v || 0);
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 !== 0 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

function getValidityStatus(record) {
  const now = Date.now();
  const expMs = record.expiresAt ? new Date(record.expiresAt).getTime() : 0;
  if (!expMs || !Number.isFinite(expMs)) {
    return { active: true, label: record.validDays ? `${record.validDays}d Valid` : 'Active' };
  }
  const diff = expMs - now;
  if (diff <= 0) {
    return { active: false, label: 'Expired' };
  }
  const days = Math.max(1, Math.ceil(diff / (24 * 60 * 60 * 1000)));
  return { active: true, label: `Active · ${days}d left` };
}

function normalizeCategory(raw) {
  const cat = String(raw.rechargeCategory || '').toLowerCase();
  const pType = String(raw.paymentType || raw.type || '').toLowerCase();
  const plan = String(raw.subscriptionPlan || raw.plan || '').toLowerCase();
  const desc = String(raw.description || '').toLowerCase();

  if (cat === 'diamond_plan' || plan === 'diamond' || desc.includes('diamond')) return 'diamond_plan';
  if (cat === 'gold_plan' || plan === 'gold' || desc.includes('gold plan')) return 'gold_plan';
  if (cat === 'scan_pack' || pType === 'scan_credit' || desc.includes('scan pack') || desc.includes('0.59')) {
    return 'scan_pack';
  }
  if (pType === 'subscription' || pType === 'buyer_subscription' || pType === 'seller_subscription') {
    return Number(raw.amount) >= 1000 ? 'diamond_plan' : 'gold_plan';
  }
  return null;
}

const CATEGORY_META = {
  scan_pack: {
    label: 'Scan Pack (₹0.59 / 2 scans)',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/20',
    icon: Zap,
  },
  gold_plan: {
    label: 'Gold Plan (₹499 · 4,000 / 4mo)',
    badgeClass: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/20',
    icon: Crown,
  },
  diamond_plan: {
    label: 'Diamond Plan (₹1,499 · 15,000 / 8mo)',
    badgeClass: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/20',
    icon: Sparkles,
  },
};

export default function AdminRecharges() {
  const { addToast } = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | scan_pack | gold_plan | diamond_plan
  const [search, setSearch] = useState('');

  const fetchRechargeRecords = useCallback(async () => {
    try {
      const [notifs, escrow, users] = await Promise.all([
        awsService.fetchNotifications().catch(() => []),
        awsService.fetchEscrowPayments().catch(() => []),
        awsService.fetchUsers().catch(() => []),
      ]);

      const map = new Map();

      // 1. Notifications from paymentService (contains all live recharge packs & Gold/Diamond purchases)
      for (const n of notifs || []) {
        const rawMsg = n.message || '';
        if (!rawMsg.trim().startsWith('{')) continue;
        try {
          const parsed = JSON.parse(rawMsg);
          const stLower = String(parsed.status || 'completed').toLowerCase();
          if (stLower === 'failed' || stLower === 'cancelled' || stLower === 'declined') continue;
          const category = normalizeCategory(parsed);
          if (!category) continue;
          const id = parsed.paymentId || n.notificationId || n.id;
          const scansAdded = Number(parsed.scansAdded || parsed.scanCount)
            || (category === 'diamond_plan' ? 15000 : category === 'gold_plan' ? 4000 : 2);
          const validDays = Number(parsed.validDays)
            || (category === 'diamond_plan' ? 240 : category === 'gold_plan' ? 120 : 4);
          map.set(id, {
            id,
            category,
            userId: parsed.buyerId || n.userId || '—',
            userName: parsed.userName || 'App User',
            userEmail: parsed.userEmail || '',
            packCount: Number(parsed.packCount || Math.max(1, Math.round(scansAdded / 2))),
            scansAdded,
            validDays,
            expiresAt: parsed.expiresAt || '',
            amount: Number(parsed.amount || 0),
            gatewayRef: parsed.gatewayRef || parsed.razorpayPaymentId || 'PhonePe UPI',
            status: parsed.status || 'completed',
            createdAt: n.createdAt || new Date().toISOString(),
          });
        } catch {
          // ignore non-JSON notification
        }
      }

      // 2. Escrow ledger subscription / scan_credit entries if present
      for (const p of escrow || []) {
        const category = normalizeCategory(p);
        if (!category) continue;
        const id = p.paymentId || p.id;
        if (map.has(id)) continue;
        const scansAdded = Number(p.scansAdded || p.scanCount)
          || (category === 'diamond_plan' ? 15000 : category === 'gold_plan' ? 4000 : 2);
        const validDays = Number(p.validDays)
          || (category === 'diamond_plan' ? 240 : category === 'gold_plan' ? 120 : 4);
        map.set(id, {
          id,
          category,
          userId: p.buyerId || p.sellerId || '—',
          userName: p.userName || p.buyerId || 'App User',
          userEmail: p.userEmail || '',
          packCount: Number(p.packCount || 1),
          scansAdded,
          validDays,
          expiresAt: p.expiresAt || '',
          amount: Number(p.amount || 0),
          gatewayRef: p.razorpayPaymentId || p.gatewayRef || 'PhonePe UPI',
          status: p.status || 'completed',
          createdAt: p.createdAt || new Date().toISOString(),
        });
      }

      // 3. Active plan records from AWS Users table (for cross-device sync)
      for (const u of users || []) {
        const plan = String(u.subscriptionPlan || '').toLowerCase();
        if (plan !== 'gold' && plan !== 'diamond') continue;
        const category = plan === 'diamond' ? 'diamond_plan' : 'gold_plan';
        const id = u.subscriptionGrantId || `USR-PLAN-${u.userId || u.id}-${plan}`;
        // Avoid duplicate if same user & paymentId/grantId already logged via Notifications
        const alreadyLogged = Array.from(map.values()).some(
          r => r.category === category && (r.id === id || (u.subscriptionPaymentId && r.gatewayRef === u.subscriptionPaymentId))
        );
        if (alreadyLogged) continue;

        map.set(id, {
          id,
          category,
          userId: u.userId || u.id || '—',
          userName: u.name || u.businessName || 'Registered User',
          userEmail: u.email || '',
          packCount: 1,
          scansAdded: Number(u.subscriptionScansTotal) || (category === 'diamond_plan' ? 15000 : 4000),
          validDays: category === 'diamond_plan' ? 240 : 120,
          expiresAt: u.subscriptionExpiresAt || '',
          amount: category === 'diamond_plan' ? 1499 : 499,
          gatewayRef: u.subscriptionPaymentId || 'PhonePe UPI',
          status: u.subscriptionStatus || 'active',
          createdAt: u.subscriptionStartAt || u.updatedAt || u.createdAt || new Date().toISOString(),
        });
      }

      return Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (err) {
      console.error('[AdminRecharges] Load failed:', err);
      addToast('error', 'Failed to load recharge history.');
      return [];
    }
  }, [addToast]);

  const loadRecharges = useCallback(async () => {
    setLoading(true);
    const sorted = await fetchRechargeRecords();
    setRecords(sorted);
    setLoading(false);
  }, [fetchRechargeRecords]);

  useEffect(() => {
    let active = true;
    fetchRechargeRecords().then(sorted => {
      if (!active) return;
      setRecords(sorted);
      setLoading(false);
    });
    return () => { active = false; };
  }, [fetchRechargeRecords]);

  const filtered = records.filter(r => {
    if (filter !== 'all' && r.category !== filter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(r.id).toLowerCase().includes(q) ||
      String(r.userName).toLowerCase().includes(q) ||
      String(r.userEmail).toLowerCase().includes(q) ||
      String(r.userId).toLowerCase().includes(q) ||
      String(r.gatewayRef).toLowerCase().includes(q)
    );
  });

  const totalRevenue = records.reduce((s, r) => s + Number(r.amount || 0), 0);
  const scanPackRecords = records.filter(r => r.category === 'scan_pack');
  const totalPacksCount = scanPackRecords.reduce((s, r) => s + Number(r.packCount || 1), 0);
  const activePlansCount = records.filter(
    r => (r.category === 'gold_plan' || r.category === 'diamond_plan') && getValidityStatus(r).active
  ).length;
  const totalScansIssued = records.reduce((s, r) => s + Number(r.scansAdded || 0), 0);

  const handleExportCsv = () => {
    const csv = [
      ['Recharge ID', 'User Name', 'User ID', 'Email', 'Category', 'Scans Credited', 'Valid Days', 'Expires At', 'Amount (INR)', 'Gateway Ref', 'Status', 'Date'],
      ...filtered.map(r => [
        r.id,
        r.userName,
        r.userId,
        r.userEmail || '—',
        CATEGORY_META[r.category]?.label || r.category,
        r.scansAdded,
        r.validDays,
        r.expiresAt ? new Date(r.expiresAt).toLocaleDateString('en-IN') : '—',
        r.amount,
        r.gatewayRef,
        getValidityStatus(r).label,
        r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN') : '',
      ]),
    ]
      .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pooja-recharges-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    addToast('success', 'Recharges CSV exported!');
  };

  return (
    <div className="p-8 space-y-8 bg-slate-50/30 dark:bg-transparent min-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">
            Recharged &amp; Plan Credits
          </h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide">
            Scan Packs (₹0.59 / 2 scans · 4d), Gold Plans (₹499 · 4,000 / 4mo) &amp; Diamond Plans (₹1,499 · 15,000 / 8mo)
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadRecharges}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-700 dark:text-zinc-300 text-xs font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-white/10 transition-all shadow-sm"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {[
          { label: 'Total Recharge Revenue', val: formatMoney(totalRevenue), sub: `${records.length} recharge transactions`, icon: Zap, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: '₹0.59 Scan Packs Sold', val: `${totalPacksCount.toLocaleString('en-IN')} Packs`, sub: `${(totalPacksCount * 2).toLocaleString('en-IN')} pack scans (4d valid)`, icon: Layers, color: 'text-indigo-600 dark:text-indigo-400' },
          { label: 'Active Gold / Diamond', val: activePlansCount, sub: '4-mo Gold & 8-mo Diamond plans', icon: Crown, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Total Scans Credited', val: totalScansIssued.toLocaleString('en-IN'), sub: 'All issued scan credits combined', icon: Sparkles, color: 'text-slate-900 dark:text-white' },
        ].map((card, i) => {
          const IconComp = card.icon;
          return (
            <div key={i} className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm dark:shadow-none">
              <div className="flex items-center justify-between mb-3">
                <p className="text-slate-500 dark:text-zinc-400 text-[10px] font-extrabold uppercase tracking-widest">{card.label}</p>
                <IconComp size={18} className="text-slate-400" />
              </div>
              <p className={`${card.color} text-3xl font-black tracking-tight leading-none mb-2`}>
                {loading ? <Loader2 size={24} className="animate-spin text-slate-400" /> : card.val}
              </p>
              <p className="text-slate-400 dark:text-zinc-500 text-[11px] font-medium leading-none">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl shadow-sm dark:shadow-none overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50 dark:bg-transparent">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: `All Recharged (${records.length})` },
              { id: 'scan_pack', label: `₹0.59 Scan Packs (${scanPackRecords.length})` },
              { id: 'gold_plan', label: 'Gold ₹499 (4,000 / 4mo)' },
              { id: 'diamond_plan', label: 'Diamond ₹1,499 (15,000 / 8mo)' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide transition-all whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-200/60 dark:hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={15} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search User, Email, Recharge ID..."
              className="pl-9 pr-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full md:w-64 font-medium"
            />
          </div>
        </div>

        {/* Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-extrabold">
                <th className="p-4">Recharge ID / Date</th>
                <th className="p-4">User Details</th>
                <th className="p-4">Recharge Category</th>
                <th className="p-4">Scans Credited</th>
                <th className="p-4">Amount Paid</th>
                <th className="p-4">PhonePe Ref</th>
                <th className="p-4 text-right">Validity Status</th>
              </tr>
            </thead>
            {loading ? (
              <tbody>
                {[1, 2, 3].map(i => (
                  <tr key={i} className="border-b border-slate-100 dark:border-white/5">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-3.5 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse w-24" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <p className="text-slate-400 dark:text-zinc-500 text-xs font-bold uppercase tracking-widest">
                      No recharges recorded yet.
                    </p>
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {filtered.map(r => {
                  const meta = CATEGORY_META[r.category] || CATEGORY_META.scan_pack;
                  const validity = getValidityStatus(r);
                  const CatIcon = meta.icon;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <p className="text-slate-900 dark:text-white font-bold text-xs font-mono">{r.id}</p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] mt-0.5 font-medium">
                          {r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-800 dark:text-zinc-200 text-xs font-bold">{r.userName}</p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] truncate max-w-[180px]">
                          {r.userEmail || r.userId}
                        </p>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${meta.badgeClass}`}>
                          <CatIcon size={12} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-900 dark:text-white font-black text-sm">
                          +{Number(r.scansAdded || 0).toLocaleString('en-IN')}
                        </p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-semibold">
                          {r.category === 'scan_pack' ? `${r.packCount} pack${r.packCount > 1 ? 's' : ''} · ${r.validDays}d` : `${r.validDays} days`}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-emerald-600 dark:text-emerald-400 font-black text-sm">
                          {formatMoney(r.amount)}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-500 dark:text-zinc-400 text-[11px] font-mono">
                          {r.gatewayRef || '—'}
                        </p>
                      </td>
                      <td className="p-4 text-right">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          validity.active
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-400/10'
                            : 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10'
                        }`}>
                          {validity.active ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                          {validity.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
