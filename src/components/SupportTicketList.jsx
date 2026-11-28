import { Bug } from 'lucide-react';

const STATUS_COLORS = {
  Open:     'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-400',
  Resolved: 'bg-[#F0FDF4]  text-green-700  dark:bg-[#F0FDF4]0/10  dark:text-green-400',
};

export default function SupportTicketList({ tickets, selectedId, onSelectTicket }) {
  return (
    <div className="w-80 flex-shrink-0 flex flex-col space-y-4">
      <div className="border-b border-slate-100 dark:border-white/5 pb-6">
        <h2 className="text-slate-900 dark:text-white font-black text-2xl tracking-tight leading-none">Support Desk</h2>
        <p className="text-slate-500 dark:text-zinc-500 text-sm mt-3 font-medium">Manage platform inquiries, disputes, and technical tickets.</p>
      </div>
      <div className="flex-1 overflow-y-auto pr-1 space-y-3 custom-scrollbar">
        {tickets.map(ticket => (
          <button
            key={ticket.id}
            onClick={() => onSelectTicket(ticket.id)}
            className={`w-full text-left p-5 rounded-2xl border transition-all duration-200 ${
              selectedId === ticket.id
                ? 'border-indigo-500/30 ring-1 ring-indigo-500/20 bg-white dark:bg-white/10 shadow-lg shadow-indigo-500/5'
                : 'border-slate-200 dark:border-white/5 bg-white dark:bg-[#1a1a1a] hover:bg-slate-50 dark:hover:bg-white/5 shadow-sm dark:shadow-none'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-900 dark:text-white text-sm font-bold tracking-tight flex items-center gap-1.5">
                {ticket.isBug && <Bug size={14} className="text-red-500" />}
                {ticket.user}
              </span>
              {ticket.unread > 0 && (
                <span className="bg-indigo-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{ticket.unread}</span>
              )}
            </div>
            <p className="text-slate-600 dark:text-zinc-400 text-xs font-medium truncate mb-3 leading-snug">{ticket.subject}</p>
            <div className="flex items-center justify-between">
              <span className={`text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-widest ${STATUS_COLORS[ticket.status]}`}>{ticket.status}</span>
              <span className="text-slate-400 dark:text-zinc-500 text-[10px] font-medium">{ticket.time}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}


