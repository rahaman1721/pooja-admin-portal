import { useState, useEffect } from 'react';
import { Shield, CreditCard, Ban, Settings, RefreshCw, Bell, Download } from 'lucide-react';
import { awsService } from '../services/awsService';

function guessType(msg = '') {
  const m = msg.toLowerCase();
  if (m.includes('block') || m.includes('ban') || m.includes('restrict')) return 'ban';
  if (m.includes('pay') || m.includes('payout') || m.includes('escrow') || m.includes('₹')) return 'finance';
  if (m.includes('dispute') || m.includes('resolv') || m.includes('security')) return 'shield';
  return 'config';
}

const ICON_MAP = { shield: Shield, finance: CreditCard, ban: Ban, config: Settings, notification: Bell };

export default function AdminActivityLog() {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchActivityLogs = async () => {
    try {
      const notifications = await awsService.fetchNotifications?.() || [];

      if (notifications && notifications.length > 0) {
        const formatted = notifications
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          .slice(0, 5)
          .map((n, i) => ({
            id:     n.id || `LOG-${9000 + i}`,
            action: n.title || n.type || 'System Event',
            detail: n.message || n.body || n.detail || 'Platform activity recorded.',
            time:   n.createdAt
              ? new Date(n.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
              : 'Recent',
            type: guessType(n.message || n.title || ''),
            by:   (n.triggeredBy || n.adminId || 'SYSTEM AUTO').toUpperCase(),
          }));
        setLogs(formatted);
      } else {
        const [trades, payments] = await Promise.all([
          awsService.fetchTrades(),
          awsService.fetchEscrowPayments(),
        ]);

        const recentActivity = [
          ...trades.slice(0, 3).map(t => ({
            id:     `TRD-${t.id?.slice(-4) || Math.random()}`,
            action: `Trade ${t.status || 'Created'}`,
            detail: `Trade #${t.id?.slice(-6) || '₹?'} — ₹${Number(t.totalAmount || 0).toLocaleString('en-IN')} — ${t.coconutVariety || 'Coconut'}`,
            time:   t.createdAt ? new Date(t.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Recent',
            type:   'finance',
            by:     'SYSTEM AUTO',
          })),
          ...payments.filter(p => p.status === 'released').slice(0, 2).map(p => ({
            id:     `PAY-${p.id?.slice(-4) || Math.random()}`,
            action: 'Escrow Released',
            detail: `Payment of ₹${Number(p.amount || 0).toLocaleString('en-IN')} released from escrow.`,
            time:   p.releasedAt ? new Date(p.releasedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Recent',
            type:   'shield',
            by:     'ADMIN USER',
          })),
        ];

        setLogs(recentActivity);
      }
    } catch (e) {
      console.warn('ActivityLog live error:', e);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const loadLiveLogs = () => {
    setLoading(true);
    return fetchActivityLogs();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchActivityLogs();
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-white dark:bg-[#141517] border border-slate-200/80 dark:border-white/10 rounded-2xl shadow-sm dark:shadow-2xl overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/70 dark:bg-[#18191c]/50">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-slate-900 dark:text-white font-extrabold text-base tracking-wider uppercase">
              AUDIT TRAIL
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold tracking-widest border border-emerald-500/20 dark:border-emerald-500/30">
              AWS LIVE
            </span>
          </div>
          <p className="text-slate-500 dark:text-zinc-500 text-[11px] font-bold uppercase tracking-wider mt-1">
            {loading ? 'Syncing…' : `${logs.length} RECENT EVENTS`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const csv = ['Action,Detail,Time,Actor', ...logs.map(l => `"${l.action}","${l.detail}","${l.time}","${l.by}"`)].join('\n');
              const a = document.createElement('a');
              a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
              a.download = `audit-log-${new Date().toISOString().slice(0,10)}.csv`;
              a.click();
            }}
            disabled={loading || logs.length === 0}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all disabled:opacity-30"
            title="Export CSV"
          >
            <Download size={13} />
          </button>
          <button
            onClick={loadLiveLogs}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all"
            title="Refresh logs"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Audit Log Content */}
      <div className="p-6 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={20} className="animate-spin text-emerald-500" />
          </div>
        ) : logs.length > 0 ? (
          <div className="relative ml-2 space-y-6">
            {logs.map((log, i) => {
              const Icon = ICON_MAP[log.type] || Settings;
              const isShield = log.type === 'shield';

              return (
                <div key={log.id || i} className="relative flex gap-4 items-start group">
                  {/* Icon Box */}
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 z-10 border ${
                    isShield 
                      ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/30' 
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                  }`}>
                    <Icon size={16} />
                  </div>

                  {/* Connecting line */}
                  {i < logs.length - 1 && (
                    <div className="absolute left-[17px] top-9 w-[1px] h-full bg-slate-200 dark:bg-white/10" />
                  )}

                  <div className="flex-1 pt-0.5">
                    <div className="flex items-baseline gap-2 mb-1">
                      <h4 className="text-slate-900 dark:text-white font-extrabold text-sm tracking-wide">{log.action}</h4>
                      <span className="text-slate-400 dark:text-zinc-500 text-[11px] font-semibold">{log.time}</span>
                    </div>

                    <p className="text-slate-600 dark:text-zinc-400 text-xs font-normal leading-relaxed mb-2.5">
                      {log.detail}
                    </p>

                    <div className="inline-block px-2.5 py-1 bg-slate-100 dark:bg-[#1b1c20] border border-slate-200 dark:border-white/10 rounded-md text-[10px] font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-widest">
                      ACTOR: {log.by}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 dark:text-zinc-500 text-xs font-semibold uppercase tracking-wider">
            No recent events recorded in AWS DynamoDB.
          </div>
        )}
      </div>
    </div>
  );
}
