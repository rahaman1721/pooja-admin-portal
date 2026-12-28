import { useState, useEffect } from 'react';
import ScanReportsTable from './ScanReportsTable';
import AwsIcon from './common/AwsIcon';
import { awsService } from '../services/awsService';

export default function ScanReportsPage() {
  const [stats, setStats] = useState([
    { label: 'Total Reports',     value: '0' },
    { label: 'Avg Quality Score', value: '0%' },
    { label: 'Pending PDF',       value: '0' },
    { label: 'This Week',         value: '0' },
  ]);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const inspections = await awsService.fetchInspections();
        const all = inspections || [];

        const total = all.length;
        const scores = all.map(i => Number(i.qualityScore || i.score || i.aiGradeScore || 0)).filter(s => s > 0);
        const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

        const now = Date.now();
        const weekAgo = now - 7 * 86400000;
        const thisWeek = all.filter(i => i.createdAt && new Date(i.createdAt).getTime() >= weekAgo).length;

        setStats([
          { label: 'Total Reports',     value: total.toLocaleString('en-IN') },
          { label: 'Avg Quality Score', value: avg > 0 ? `${avg}%` : '0%' },
          { label: 'Pending PDF',       value: '0' },
          { label: 'This Week',         value: thisWeek.toLocaleString('en-IN') },
        ]);
      } catch (e) {
        console.warn('ScanReportsPage stats live error:', e);
        setStats([
          { label: 'Total Reports',     value: '0' },
          { label: 'Avg Quality Score', value: '0%' },
          { label: 'Pending PDF',       value: '0' },
          { label: 'This Week',         value: '0' },
        ]);
      }
    };
    loadStats();
  }, []);

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 min-h-full">
      <div className="border-b border-slate-200/80 dark:border-white/5 pb-6 md:pb-8">
        <h2 className="text-slate-900 dark:text-white font-black text-2xl md:text-3xl tracking-tighter leading-none flex items-center gap-3">
          Reports
          <span className="inline-flex items-center gap-2 text-[11px] leading-none tracking-wide px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30 whitespace-nowrap">
            <AwsIcon className="w-5 h-3.5 translate-y-[0.5px]" />
            <span>AWS Live</span>
          </span>
        </h2>
        <p className="text-slate-600 dark:text-zinc-400 text-sm mt-3 font-bold tracking-wide">AI Grading & Analysis History from AWS DynamoDB</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            className="backdrop-blur-xl bg-white/80 dark:bg-[#16171a]/80 border border-slate-200/80 dark:border-white/10 shadow-[0_8px_32px_0_rgba(31,38,135,0.06)] rounded-3xl p-6"
          >
            <p className="text-slate-600 dark:text-zinc-400 text-xs font-black uppercase tracking-widest">{label}</p>
            <p className="text-slate-900 dark:text-white text-3xl font-black tracking-tight mt-2">{value}</p>
          </div>
        ))}
      </div>

      <ScanReportsTable />
    </div>
  );
}
