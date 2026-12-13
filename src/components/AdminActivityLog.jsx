import { Lock } from 'lucide-react';

export default function AdminActivityLog() {
  return (
    <div className="bg-white dark:bg-[#141517] border border-slate-200/80 dark:border-white/10 rounded-2xl shadow-sm dark:shadow-2xl overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/70 dark:bg-[#18191c]/50">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-slate-900 dark:text-white font-extrabold text-base tracking-wider uppercase">
              AUDIT TRAIL
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/10 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black tracking-widest border border-amber-500/25 uppercase">
              <Lock size={10} />
              Coming Soon
            </span>
          </div>
          <p className="text-slate-500 dark:text-zinc-500 text-[11px] font-bold uppercase tracking-wider mt-1">
            Locked · Marketplace &amp; Audit Events
          </p>
        </div>
      </div>

      {/* Locked State Body */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-500 flex items-center justify-center">
          <Lock size={24} />
        </div>
        <p className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider">
          Audit Trail Locked
        </p>
        <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-xs leading-relaxed font-medium">
          Marketplace trade and escrow audit logs are locked and will unlock when B2B trading launches.
        </p>
      </div>
    </div>
  );
}
