export const STATUS_COLORS = {
  Negotiating: 'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-400 border-yellow-200/50 dark:border-yellow-500/20',
  Agreed:      'bg-[#F0FDF4]  text-green-700  dark:bg-[#F0FDF4]0/10  dark:text-green-400  border-green-200/50  dark:border-green-500/20',
  Disputed:    'bg-red-50    text-red-700    dark:bg-red-500/10    dark:text-red-400    border-red-200/50    dark:border-red-500/20',
};

export default function TradeLogList({ trades, selectedId, onSelectTrade }) {
  return (
    <div className="w-80 flex-shrink-0 space-y-4">
      <div>
        <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">Trade Monitor</h2>
        <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide">Marketplace Surveillance</p>
      </div>
      <div className="space-y-2">
        {trades.map(trade => (
          <button
            key={trade.id}
            onClick={() => onSelectTrade(trade.id)}
            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 outline-none ${
              selectedId === trade.id
                ? 'border-indigo-500 dark:border-white/30 bg-white dark:bg-white/10 shadow-md transform scale-[1.02]'
                : 'border-slate-200 dark:border-white/5 bg-white dark:bg-[#1a1a1a] hover:border-slate-300 dark:hover:border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-900 dark:text-white text-sm font-bold tracking-tight">{trade.id}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${STATUS_COLORS[trade.status]}`}>{trade.status}</span>
            </div>
            <p className="text-slate-600 dark:text-zinc-300 text-xs font-semibold truncate leading-tight mb-1">{trade.listing}</p>
            <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-50 dark:border-white/5 text-slate-400 dark:text-zinc-500 text-[10px] font-medium uppercase tracking-wide">
              <span>{trade.seller}</span>
              <span className="opacity-30">→</span>
              <span>{trade.buyer}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}


