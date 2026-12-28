import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { awsService } from '../services/awsService';
import { RefreshCw } from 'lucide-react';
import { extractLivePayments, classifyPaymentBucket } from '../utils/paymentStats';



function formatINR(val) {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
  if (val >= 100000)   return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000)     return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val.toLocaleString('en-IN')}`;
}

export default function TotalRevenueCard() {
  const [mounted, setMounted]       = useState(false);
  const [loading, setLoading]       = useState(true);
  const [totalVol, setTotalVol]     = useState(0);
  const [lastVol, setLastVol]       = useState(0);
  const [progress, setProgress]     = useState(0);
  const [rechargeStats, setRechargeStats] = useState({ count: 0, amount: 0 });
  const [categories, setCategories] = useState([
    { label: 'Scan Packs', val: 0 },
    { label: 'Gold Plans', val: 0 },
    { label: 'Diamond',    val: 0 },
    { label: 'Escrow',     val: 0 },
  ]);
  const navigate = useNavigate();

  const fetchRevenueData = async () => {
    try {
      const [payments, notifs] = await Promise.all([
        awsService.fetchEscrowPayments().catch(() => []),
        awsService.fetchNotifications().catch(() => []),
      ]);

      const allPayments = extractLivePayments({
        escrowPayments: payments || [],
        notifications: notifs || [],
      });

      const rechargeOnly = allPayments.filter((p) => {
        const b = classifyPaymentBucket(p);
        return b === 'scan_pack' || b === 'gold' || b === 'diamond';
      });
      const rAmount = rechargeOnly.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      setRechargeStats({ count: rechargeOnly.length, amount: Math.round(rAmount * 100) / 100 });

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const thisMonthPays = allPayments.filter(p => p.createdAt && new Date(p.createdAt) >= startOfMonth);
      const lastMonthPays = allPayments.filter(p => {
        const d = p.createdAt ? new Date(p.createdAt) : null;
        return d && d >= startOfLastMonth && d < startOfMonth;
      });

      const thisMTD = Math.round(thisMonthPays.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
      const lastMTD = Math.round(lastMonthPays.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;

      const thisMonthRechargeVal = thisMonthPays
        .filter((p) => classifyPaymentBucket(p) !== 'escrow')
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const pct = thisMTD > 0 ? Math.min(100, Math.round((thisMonthRechargeVal / thisMTD) * 100)) : 0;

      const bucketMap = { scan_pack: 0, gold: 0, diamond: 0, escrow: 0 };
      for (const p of allPayments) {
        bucketMap[classifyPaymentBucket(p)] += 1;
      }

      setTotalVol(thisMTD);
      setLastVol(lastMTD);
      setProgress(pct);
      setCategories([
        { label: 'Scan Packs', val: bucketMap.scan_pack },
        { label: 'Gold Plans', val: bucketMap.gold },
        { label: 'Diamond',    val: bucketMap.diamond },
        { label: 'Escrow',     val: bucketMap.escrow },
      ]);
    } catch (e) {
      console.warn('TotalRevenueCard error fetching live data:', e);
      setTotalVol(0);
      setLastVol(0);
      setProgress(0);
    } finally {
      setLoading(false);
      setTimeout(() => setMounted(true), 150);
    }
  };

  const loadLiveData = () => {
    setLoading(true);
    return fetchRevenueData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchRevenueData();
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="relative rounded-3xl p-6 backdrop-blur-xl bg-white/70 dark:bg-[#16171a]/80 border border-white/60 dark:border-white/10 shadow-[0_8px_32px_0_rgba(31,38,135,0.06)] flex flex-col justify-between overflow-hidden">
      {/* Glass reflection overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-black/5 dark:from-white/5 dark:to-transparent pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <p className="text-slate-500 dark:text-zinc-400 text-xs font-extrabold tracking-wider uppercase">Total Payment Volume</p>
          <button
            onClick={loadLiveData}
            disabled={loading}
            className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-white bg-slate-100/60 dark:bg-white/5 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
        <div className="flex items-baseline gap-2">
          <p className="text-slate-900 dark:text-white text-3xl font-black tracking-tight leading-none">
            {loading ? '—' : formatINR(totalVol)}
          </p>
          <p className="text-slate-500 dark:text-zinc-500 text-xs font-bold uppercase tracking-wider">MTD</p>
        </div>
        <p className="text-slate-400 dark:text-zinc-500 text-xs mt-2 leading-none font-medium">
          {loading ? 'Loading...' : lastVol > 0 ? `vs ${formatINR(lastVol)} last month` : 'No payments last month'}
        </p>
      </div>

      <div className="relative z-10 mt-6 mb-2">
        <div className="flex justify-between items-center mb-1.5">
          <p className="text-slate-500 dark:text-zinc-400 text-xs font-semibold">Recharges &amp; plans share</p>
          <p className="text-indigo-600 dark:text-indigo-400 text-xs font-extrabold">{progress}%</p>
        </div>
        <div className="w-full h-2 bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden p-0.5 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000 ease-out shadow-sm"
            style={{ width: mounted ? `${progress}%` : '0%' }}
          />
        </div>
      </div>

      <div className="relative z-10 mt-4 pt-4 border-t border-slate-200/60 dark:border-white/5">
        <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-extrabold tracking-widest uppercase mb-2.5">Top Categories (Live Payments)</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {categories.map(({ label, val }) => (
            <div key={label} className="text-center p-2 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/80 dark:border-white/5 shadow-sm">
              <p className="text-slate-900 dark:text-white text-sm font-black">{val || 0}</p>
              <p className="text-slate-500 dark:text-zinc-500 text-[10px] font-bold mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex flex-wrap gap-2 mt-6 pt-2">
        <button
          onClick={() => navigate('/admin/reports')}
          className="flex-1 min-w-[95px] py-2.5 px-2 bg-indigo-600 text-white text-xs font-bold rounded-2xl border border-indigo-500 shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-all active:scale-[0.98]"
        >
          Scan Reports
        </button>
        <button
          onClick={() => navigate('/admin/payments')}
          className="flex-1 min-w-[95px] py-2.5 px-2 bg-white/80 dark:bg-white/10 text-slate-800 dark:text-white text-xs font-bold rounded-2xl border border-slate-200 dark:border-white/10 hover:bg-white transition-all active:scale-[0.98]"
        >
          Payments &amp; Escrow
        </button>
        <button
          onClick={() => navigate('/admin/recharges')}
          className="flex-1 min-w-[115px] py-2.5 px-2 bg-[#FFF6F0] dark:bg-orange-500/15 text-[#F76B35] dark:text-orange-300 text-xs font-extrabold rounded-2xl border border-orange-200 dark:border-orange-500/30 hover:bg-orange-100 transition-all active:scale-[0.98]"
        >
          Recharges &amp; Plans ({rechargeStats.count} · {formatINR(rechargeStats.amount)})
        </button>
      </div>
    </div>
  );
}
