import { useState, useEffect } from 'react';
import { BarChart, Bar, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { awsService } from '../services/awsService';

const PERIODS = ['5D', '2W', '1M', '6M', '1Y'];
const PERIOD_DAYS = { '5D': 5, '2W': 14, '1M': 30, '6M': 180, '1Y': 365 };

function buildChartData(items, period) {
  const days = PERIOD_DAYS[period];
  const now = Date.now();

  if (period === '5D' || period === '2W') {
    const buckets = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      const key = d.toISOString().split('T')[0];
      buckets[key] = 0;
    }
    items.forEach(t => {
      if (!t.createdAt) return;
      const key = new Date(t.createdAt).toISOString().split('T')[0];
      if (buckets[key] !== undefined) buckets[key]++;
    });
    return Object.values(buckets).map(v => ({ v }));
  }

  if (period === '1M') {
    const weeks = [0, 0, 0, 0];
    items.forEach(t => {
      if (!t.createdAt) return;
      const diffDays = Math.floor((now - new Date(t.createdAt)) / 86400000);
      if (diffDays < 7)       weeks[3]++;
      else if (diffDays < 14) weeks[2]++;
      else if (diffDays < 21) weeks[1]++;
      else if (diffDays < 30) weeks[0]++;
    });
    return weeks.map(v => ({ v }));
  }

  if (period === '6M') {
    const months = [0, 0, 0, 0, 0, 0];
    items.forEach(t => {
      if (!t.createdAt) return;
      const d = new Date(t.createdAt);
      const monthsAgo = (new Date().getFullYear() - d.getFullYear()) * 12 +
                        (new Date().getMonth() - d.getMonth());
      if (monthsAgo >= 0 && monthsAgo < 6) months[5 - monthsAgo]++;
    });
    return months.map(v => ({ v }));
  }

  if (period === '1Y') {
    const months = Array(12).fill(0);
    items.forEach(t => {
      if (!t.createdAt) return;
      const d = new Date(t.createdAt);
      const monthsAgo = (new Date().getFullYear() - d.getFullYear()) * 12 +
                        (new Date().getMonth() - d.getMonth());
      if (monthsAgo >= 0 && monthsAgo < 12) months[11 - monthsAgo]++;
    });
    return months.map(v => ({ v }));
  }

  return [];
}

export default function ImpressionsCard() {
  const [period, setPeriod]   = useState('5D');
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nowTs] = useState(() => Date.now());
  const navigate = useNavigate();
  const dark     = useTheme();

  const barColor   = dark ? '#ffffff' : '#6366f1';
  const barOpacity = dark ? [0.9, 0.05] : [1, 0.15];

  useEffect(() => {
    const loadLiveData = async () => {
      try {
        const [trades, inspections] = await Promise.all([
          awsService.fetchTrades(),
          awsService.fetchInspections(),
        ]);
        setAllItems([...(trades || []), ...(inspections || [])]);
      } catch (e) {
        console.warn('ImpressionsCard live error:', e);
        setAllItems([]);
      } finally {
        setLoading(false);
      }
    };
    loadLiveData();
  }, []);

  const filteredItems = allItems.filter(t => {
    if (!t.createdAt) return true;
    return nowTs - new Date(t.createdAt) <= PERIOD_DAYS[period] * 86400000;
  });

  const data = buildChartData(filteredItems, period);
  const totalScans = filteredItems.length;

  return (
    <div className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-transparent shadow-sm dark:shadow-none rounded-2xl p-4">
      <div className="flex items-center justify-between mb-4">
        <p className="text-slate-500 dark:text-zinc-400 text-sm font-semibold tracking-wide uppercase flex items-center gap-2">
          Scan Activity
          {!loading && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">Live</span>}
        </p>
        <button
          onClick={() => navigate('/admin/reports')}
          className="text-xs text-indigo-600 dark:text-zinc-300 font-medium bg-indigo-50 dark:bg-white/5 px-2.5 py-1 rounded-md border border-transparent dark:border-white/10 hover:bg-indigo-100 dark:hover:bg-white/10 transition-colors"
        >
          See All
        </button>
      </div>

      <div className="flex items-center gap-3.5 mb-5">
        <div className="w-11 h-11 bg-indigo-100 dark:bg-white/5 rounded-xl flex items-center justify-center border border-indigo-200 dark:border-white/10 shrink-0 shadow-sm dark:shadow-none">
          <span className="text-indigo-700 dark:text-white text-lg font-bold">P</span>
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-bold tracking-widest uppercase mb-1 leading-none">Pooja Scans AI</p>
          <p className="text-slate-900 dark:text-white text-3xl font-black leading-none tracking-tight">
            {loading ? '—' : totalScans.toLocaleString('en-IN')}
          </p>
          <p className="text-slate-400 dark:text-zinc-500 text-xs mt-1.5 leading-none">Total scans & trades this period</p>
        </div>
      </div>

      <div className="flex gap-1 mb-3 bg-slate-100 dark:bg-black rounded-lg p-1">
        {PERIODS.map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`flex-1 px-2 py-1 rounded-md text-xs font-semibold transition-colors ${
              period === p
                ? 'bg-white dark:bg-[#1a1a1a] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="h-36">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barCategoryGap="25%">
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={barColor} stopOpacity={barOpacity[0]} />
                  <stop offset="95%" stopColor={barColor} stopOpacity={barOpacity[1]} />
                </linearGradient>
              </defs>
              <Bar
                dataKey="v"
                fill="url(#barGrad)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={true}
                animationDuration={1200}
                animationEasing="ease-out"
              />
              <Tooltip
                cursor={false}
                contentStyle={{
                  background: dark ? '#111' : '#fff',
                  border: dark ? '1px solid #333' : '1px solid #e2e8f0',
                  borderRadius: 12,
                  color: dark ? '#fff' : '#0f172a',
                  fontSize: 13,
                  fontWeight: 600,
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                }}
                itemStyle={{ color: dark ? '#fff' : '#0f172a' }}
                labelStyle={{ display: 'none' }}
                formatter={(v) => [`${v} Scans/Trades`, '']}
                separator=""
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-zinc-500 text-xs font-semibold">
            {loading ? 'Loading activity chart…' : 'No activity recorded'}
          </div>
        )}
      </div>
    </div>
  );
}
