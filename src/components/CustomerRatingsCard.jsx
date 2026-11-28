import { useState, useEffect } from 'react';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { awsService } from '../services/awsService';

export default function CustomerRatingsCard() {
  const dark = useTheme();
  const stroke = dark ? '#ffffff' : '#4338ca';
  const fillId = dark ? 'ratGradDark' : 'ratGradLight';

  const [chartData, setChartData]   = useState([]);
  const [avgScore, setAvgScore]     = useState(0);
  const [gradeLabel, setGradeLabel] = useState('No scans yet');
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    const loadScores = async () => {
      try {
        const inspections = await awsService.fetchInspections();
        if (inspections && inspections.length > 0) {
          const scores = inspections
            .map(i => Number(i.qualityScore || i.score || i.aiGradeScore || 0))
            .filter(s => s > 0);

          if (scores.length > 0) {
            const recent = scores.slice(-7).map(v => ({ v }));
            const avg = Math.round(scores.reduce((s, v) => s + v, 0) / scores.length);

            setChartData(recent);
            setAvgScore(avg);
            setGradeLabel(avg >= 90 ? 'excellent grade' : avg >= 75 ? 'good grade' : 'average grade');
          }
        }
      } catch (e) {
        console.warn('CustomerRatingsCard live error:', e);
      } finally {
        setLoading(false);
      }
    };
    loadScores();
  }, []);

  return (
    <div className="relative rounded-3xl p-5 backdrop-blur-xl bg-white/80 dark:bg-[#16171a]/80 border border-slate-200/80 dark:border-white/10 shadow-[0_8px_32px_0_rgba(31,38,135,0.06)] flex-1 flex flex-col justify-between overflow-hidden">
      {/* Glass gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/60 via-transparent to-black/5 dark:from-white/5 dark:to-transparent pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between mb-1">
        <p className="text-slate-800 dark:text-zinc-300 text-xs font-black tracking-wider uppercase">Scan Quality Rating</p>
        {!loading && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-extrabold border border-emerald-500/30">Live</span>
        )}
      </div>

      <div className="relative z-10 h-20">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="ratGradDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ffffff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ffffff" stopOpacity={0}   />
                </linearGradient>
                <linearGradient id="ratGradLight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#4338ca" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4338ca" stopOpacity={0}   />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={stroke}
                strokeWidth={2.5}
                fill={`url(#${fillId})`}
                dot={false}
                isAnimationActive={true}
                animationDuration={1200}
                animationEasing="ease-out"
              />
              <Tooltip
                cursor={false}
                contentStyle={{
                  background: dark ? '#111' : '#fff',
                  border: dark ? '1px solid #333' : '1px solid #cbd5e1',
                  borderRadius: 12,
                  color: dark ? '#fff' : '#0f172a',
                  fontSize: 13,
                  fontWeight: 700,
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                }}
                itemStyle={{ color: dark ? '#fff' : '#0f172a' }}
                labelStyle={{ display: 'none' }}
                formatter={(v) => [`${v}% Quality`, '']}
                separator=""
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-600 dark:text-zinc-400 text-xs font-bold">
            {loading ? 'Loading rating chart…' : 'No quality ratings recorded'}
          </div>
        )}
      </div>

      <div className="relative z-10 mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
        <p className="text-slate-700 dark:text-zinc-400 text-xs font-extrabold uppercase tracking-wider">Average Quality Score</p>
        <div className="flex items-center gap-1.5 mt-1">
          <span className="text-amber-500 text-sm">★</span>
          <span className="text-slate-900 dark:text-white text-base font-black">
            {loading ? '—' : (avgScore > 0 ? `${avgScore}%` : '0%')}
          </span>
          <span className="text-slate-600 dark:text-zinc-400 text-xs font-bold">({gradeLabel})</span>
        </div>
      </div>
    </div>
  );
}
