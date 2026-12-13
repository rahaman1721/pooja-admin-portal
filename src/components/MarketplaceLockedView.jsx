import { Lock, ArrowLeft, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function MarketplaceLockedView({
  title = 'Marketplace Module',
  description = 'Live B2B coconut trading, escrow disputes, trade conversations, and marketplace reviews will unlock once the B2B Marketplace launches.',
}) {
  const navigate = useNavigate();

  return (
    <div className="p-6 md:p-10 min-h-full flex items-center justify-center bg-slate-50/30 dark:bg-transparent">
      <div className="max-w-lg w-full bg-white dark:bg-[#18191c] border border-slate-200 dark:border-white/10 rounded-3xl p-8 md:p-10 text-center shadow-sm dark:shadow-2xl space-y-6">
        <div className="relative w-20 h-20 mx-auto flex items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500">
          <Lock size={34} strokeWidth={2.2} />
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-black uppercase tracking-widest">
          <Sparkles size={13} />
          Coming Soon · Marketplace Locked
        </div>

        <div className="space-y-2.5">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
            {description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1 text-left">
          {[
            'B2B Trade Monitor',
            'Escrow Disputes',
            'Buyer–Seller Chats',
            'Trade Reviews & Audit',
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-zinc-300"
            >
              <Lock size={12} className="text-amber-500 flex-shrink-0" />
              <span className="truncate">{item}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/dashboard')}
          className="w-full py-3 px-5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-md transition-colors"
        >
          <ArrowLeft size={15} />
          Back to Admin Dashboard
        </button>
      </div>
    </div>
  );
}
