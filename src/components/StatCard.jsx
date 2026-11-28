export default function StatCard({ label, value, badge, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`relative rounded-3xl p-6 overflow-hidden transition-all duration-300 backdrop-blur-xl bg-white/70 dark:bg-[#16171a]/80 border border-white/60 dark:border-white/10 shadow-[0_8px_32px_0_rgba(31,38,135,0.06)] hover:shadow-[0_12px_40px_0_rgba(31,38,135,0.12)] hover:-translate-y-0.5 ${onClick ? 'cursor-pointer' : ''}`}
    >
      {/* Subtle glass reflection gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/50 via-transparent to-black/5 dark:from-white/5 dark:to-transparent pointer-events-none" />
      
      <div className="relative z-10 flex items-start justify-between">
        <p className="text-slate-800 dark:text-zinc-300 text-xs font-black tracking-wider uppercase">{label}</p>
        {badge && <div>{badge}</div>}
      </div>
      <p className="relative z-10 text-slate-900 dark:text-white text-3xl font-black mt-3 tracking-tight leading-none">{value}</p>
    </div>
  );
}
