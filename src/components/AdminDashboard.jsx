import StatCard from './StatCard';
import TotalRevenueCard from './TotalRevenueCard';
import CustomerRatingsCard from './CustomerRatingsCard';
import ImpressionsCard from './ImpressionsCard';
import UserInsightCard from './UserInsightCard';
import UsersTable from './UsersTable';
import AdminActivityLog from './AdminActivityLog';
import { useState, useEffect } from 'react';
import { awsService } from '../services/awsService';
import AwsIcon from './common/AwsIcon';
import { RefreshCw, MapPin } from 'lucide-react';
import GoogleMap from './common/GoogleMap';
import { syncWeeklySalesSummary } from '../utils/weeklySalesStats';
import { extractLivePayments } from '../utils/paymentStats';

const PERIODS = ['24 hours', '7 Days', '30 Days', '12 months'];
const PERIOD_DAYS = { '24 hours': 1, '7 Days': 7, '30 Days': 30, '12 months': 365 };

function formatINR(val) {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
  if (val >= 100000)   return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000)     return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val.toLocaleString('en-IN')}`;
}

export default function AdminDashboard() {
  const [period, setPeriod]           = useState('24 hours');
  const [payments, setPayments]       = useState([]);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [mapStatus, setMapStatus]     = useState('loading');
  const [nowTs]                       = useState(() => Date.now());

  const fetchLiveData = async () => {
    try {
      const [tradeData, inspectionData, escrowData, notifData] = await Promise.all([
        awsService.fetchTrades(),
        awsService.fetchInspections(),
        awsService.fetchEscrowPayments().catch(() => []),
        awsService.fetchNotifications().catch(() => []),
      ]);
      const livePayments = extractLivePayments({
        escrowPayments: escrowData || [],
        notifications: notifData || [],
      });
      setPayments(livePayments);
      setInspections(inspectionData || []);
      syncWeeklySalesSummary({
        trades: tradeData || [],
        payments: escrowData || [],
      });
    } catch (e) {
      console.warn('Dashboard error fetching live AWS data:', e);
      setPayments([]);
      setInspections([]);
    } finally {
      setLoading(false);
    }
  };

  const loadLiveData = () => {
    setLoading(true);
    return fetchLiveData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchLiveData();
    })();
    return () => { active = false; };
  }, []);

  const computeStats = () => {
    const days = PERIOD_DAYS[period];
    const cutoff = new Date(nowTs - days * 24 * 60 * 60 * 1000);

    const filteredPayments = payments.filter(p => p.createdAt ? new Date(p.createdAt) >= cutoff : true);
    const filteredInspections = inspections.filter(i => i.createdAt ? new Date(i.createdAt) >= cutoff : true);

    const totalPayVal = Math.round(filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) * 100) / 100;
    const totalScan   = filteredInspections.length;
    const avgPayVal   = filteredPayments.length > 0 ? Math.round((totalPayVal / filteredPayments.length) * 100) / 100 : 0;

    const periodLabel = { '24 hours': "Today's", '7 Days': '7-Day', '30 Days': 'Monthly', '12 months': 'Annual' }[period];
    const scanLabel   = { '24 hours': "Today's Scans", '7 Days': 'Weekly Scans', '30 Days': 'Monthly Scans', '12 months': 'Annual Scans' }[period];

    return [
      {
        label: `${periodLabel} Payments Total`,
        value: formatINR(totalPayVal),
        up: totalPayVal > 0,
        pct: `${filteredPayments.length} DynamoDB payments`,
      },
      {
        label: scanLabel,
        value: totalScan.toLocaleString('en-IN'),
        up: totalScan > 0,
        pct: `${filteredInspections.length} DynamoDB scans`,
      },
      {
        label: 'Avg. Payment Value',
        value: formatINR(avgPayVal),
        up: avgPayVal > 0,
        pct: 'Per payment avg',
      },
    ];
  };

  const stats = computeStats();

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 bg-slate-50/30 dark:bg-transparent min-h-full">
      {/* Header & Filter section */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-2xl md:text-3xl tracking-tighter leading-none flex items-center gap-3">
            Dashboard
            <span className="inline-flex items-center gap-2 text-[11px] leading-none tracking-wide px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30 whitespace-nowrap">
              <AwsIcon className="w-5 h-3.5 translate-y-[0.5px]" />
              <span>AWS Live</span>
            </span>
          </h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide">
            {loading ? 'Syncing with DynamoDB…' : `${payments.length} payments & ${inspections.length} scans loaded from AWS DynamoDB`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={loadLiveData}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-indigo-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
            title="Refresh from DynamoDB"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <div className="flex flex-wrap gap-1.5 bg-white dark:bg-[#18191c] p-1.5 rounded-xl border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none">
            {PERIODS.map(label => (
              <button
                key={label}
                onClick={() => setPeriod(label)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                  period === label
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map(({ label, value, up, pct }) => (
          <StatCard key={label} label={label} value={value} badge={
            <span className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-lg font-black uppercase tracking-widest border ${
              up 
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30' 
              : 'bg-slate-200 text-slate-900 border-slate-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
            }`}>
              {up ? '▲' : '•'} {pct}
            </span>
          } />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <TotalRevenueCard />
        <div className="flex flex-col gap-6">
          <CustomerRatingsCard />
          <UserInsightCard />
        </div>
        <ImpressionsCard />
      </div>

      {/* Google Maps Live Admin Location Card */}
      <div className="bg-white dark:bg-[#18191c] p-6 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <MapPin size={18} />
            </div>
            <div>
              <h3 className="text-slate-900 dark:text-white font-bold text-base">Admin Live Location Map</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Shows your current browser/device GPS location when permitted</p>
            </div>
          </div>
          <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
            mapStatus === 'ready'
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
              : mapStatus === 'loading'
              ? 'bg-slate-500/10 text-slate-500 dark:text-zinc-400 border-slate-500/20'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
          }`}>
            {mapStatus === 'ready'
              ? 'Live Location Active'
              : mapStatus === 'loading'
              ? 'Locating...'
              : 'Location Unavailable'}
          </span>
        </div>
        <GoogleMap
          requireLiveLocation={true}
          zoom={14}
          title="Admin Live Location"
          height="280px"
          onStatusChange={setMapStatus}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch pt-4">
        <div className="xl:col-span-2 h-full">
          <UsersTable />
        </div>
        <div className="xl:col-span-1 h-full min-h-[400px]">
          <AdminActivityLog />
        </div>
      </div>
    </div>
  );
}
