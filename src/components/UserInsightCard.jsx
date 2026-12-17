import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { awsService } from '../services/awsService';

export default function UserInsightCard() {
  const [mounted, setMounted]         = useState(false);
  const [activeUsers, setActiveUsers] = useState(0);
  const [loading, setLoading]         = useState(true);
  const navigate    = useNavigate();
  const dark        = useTheme();

  const maxUsers    = 100000;
  const totalSegs   = 36;

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const users = await awsService.fetchUsers();
        setActiveUsers(users ? users.length : 0);
      } catch (e) {
        console.warn('UserInsightCard live user count error:', e);
        setActiveUsers(0);
      } finally {
        setLoading(false);
        setTimeout(() => setMounted(true), 100);
      }
    };
    loadUsers();
  }, []);

  const countDisplay = activeUsers > 0 ? activeUsers : 0;
  const rawPct = (countDisplay / maxUsers) * 100;
  const pct = Math.min(100, rawPct);
  const pctLabel = countDisplay === 0
    ? '0%'
    : rawPct < 0.01
      ? '<0.01%'
      : rawPct < 1
        ? `${Number(rawPct.toFixed(2))}%`
        : `${Math.min(100, Math.round(rawPct))}%`;
  const filledSegs = countDisplay === 0 ? 0 : Math.max(1, Math.round((countDisplay / maxUsers) * totalSegs));

  return (
    <div className="relative rounded-3xl p-5 backdrop-blur-xl bg-white/80 dark:bg-[#16171a]/80 border border-slate-200/80 dark:border-white/10 shadow-[0_8px_32px_0_rgba(31,38,135,0.06)] flex-1 flex flex-col justify-between overflow-hidden">
      {/* Glass gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/60 via-transparent to-black/5 dark:from-white/5 dark:to-transparent pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <p className="text-slate-800 dark:text-zinc-300 text-xs font-black tracking-wider uppercase">Platform Health</p>
          <button
            onClick={() => navigate('/admin/directory')}
            className="text-xs text-indigo-700 dark:text-white bg-indigo-50 dark:bg-white/10 px-2.5 py-1 rounded-xl border border-indigo-200 dark:border-white/10 font-bold hover:bg-indigo-100 transition-colors"
          >
            View All
          </button>
        </div>
        <div className="flex items-baseline gap-2">
          <p className="text-slate-900 dark:text-white font-black text-3xl tracking-tight leading-none">
            {loading ? '—' : countDisplay}
          </p>
          <p className="text-slate-800 dark:text-zinc-300 font-extrabold text-sm">Active Users</p>
        </div>
        <p className="text-slate-600 dark:text-zinc-400 text-xs mt-2 font-bold">
          Platform capacity at {pctLabel} (of 100,000) — {pct > 80 ? 'High activity' : 'Healthy'}.
        </p>
      </div>

      <div className="relative z-10 mt-4 flex gap-[3px]">
        {Array.from({ length: totalSegs }).map((_, i) => {
          const filled = i < filledSegs && mounted;
          const bg = dark
            ? filled
              ? `rgba(255,255,255,${0.6 + (i / filledSegs) * 0.4})`
              : 'rgba(255,255,255,0.1)'
            : filled
              ? `rgba(67,56,202,${0.5 + (i / filledSegs) * 0.5})`
              : 'rgba(203,213,225,0.6)';
          return (
            <div 
              key={i} 
              className="flex-1 rounded-full transition-all duration-500 ease-out" 
              style={{ height: 16, background: bg, transitionDelay: `${i * 12}ms` }} 
            />
          );
        })}
      </div>
    </div>
  );
}
