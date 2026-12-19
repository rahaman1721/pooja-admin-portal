import { RotateCcw, CheckCircle, Send } from 'lucide-react';

export default function SupportChatPanel({
  selected, chats, isResolved, toggleStatus, reply, setReply, sendReply
}) {
  if (!selected) return null;

  return (
    <div className="flex-1 bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 shadow-xl shadow-slate-200/50 dark:shadow-none rounded-[2rem] flex flex-col overflow-hidden relative">
      <div className="px-8 py-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-white dark:bg-[#1a1a1a] z-10 shadow-sm">
        <div>
          <p className="text-slate-900 dark:text-white font-bold text-lg tracking-tight leading-none">{selected.subject}</p>
          <div className="flex items-center gap-2 mt-2">
            {selected.isBug && <span className="text-[9px] bg-red-500/10 text-red-500 px-2 py-0.5 rounded uppercase font-black tracking-widest border border-red-500/20">Bug Report</span>}
            <span className="text-slate-400 dark:text-zinc-500 text-[10px] font-bold uppercase tracking-widest">{selected.id}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-zinc-700"></span>
            <span className="text-slate-500 dark:text-zinc-400 text-[10px] font-medium uppercase tracking-widest">{selected.user} · {selected.role}</span>
          </div>
        </div>
        <button
          onClick={toggleStatus}
          className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${
            isResolved
              ? 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
              : 'bg-emerald-50 dark:bg-emerald-500/10 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20 hover:bg-green-100 dark:hover:bg-emerald-500/25'
          }`}
        >
          {isResolved
            ? <><RotateCcw size={14} /> Reopen</>
            : <><CheckCircle size={14} /> Resolve</>
          }
        </button>
      </div>

      <div className="flex-1 overflow-auto p-8 space-y-6 bg-slate-50/50 dark:bg-transparent">
        {chats[selected.id]?.map((msg, i) => {
          if (msg.from === 'system') {
            return (
              <div key={i} className="flex justify-center py-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-600 bg-slate-100 dark:bg-white/5 px-4 py-1.5 rounded-full border border-slate-200/50 dark:border-white/5">
                  {msg.text} · {msg.time}
                </span>
              </div>
            );
          }
          const isAdmin = msg.from === 'admin';
          return (
            <div key={i} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] px-5 py-4 rounded-2xl shadow-sm border ${
                isAdmin
                  ? 'bg-indigo-600 text-white border-indigo-500 rounded-tr-none shadow-indigo-600/10'
                  : 'bg-white text-slate-800 border-slate-200 dark:bg-zinc-800/80 dark:text-zinc-100 dark:border-white/5 rounded-tl-none shadow-slate-200/10'
              }`}>
                <p className="text-sm font-normal leading-relaxed">{msg.text}</p>
                <p className={`text-[10px] font-medium mt-2 ${isAdmin ? 'text-indigo-200' : 'text-slate-400 dark:text-zinc-500'} ${isAdmin ? 'text-right' : 'text-left'}`}>
                  {msg.time}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`p-6 border-t border-slate-100 dark:border-white/5 bg-white dark:bg-[#1a1a1a] transition-all duration-300 ${isResolved ? 'opacity-50 grayscale' : ''}`}>
        <div className="flex gap-3 relative">
          <input
            value={reply}
            onChange={e => setReply(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendReply()}
            placeholder={isResolved ? 'This ticket is currently resolved' : 'Write your response...'}
            disabled={isResolved}
            className="flex-1 bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-white text-sm font-medium placeholder-slate-400 dark:placeholder-zinc-600 rounded-2xl px-5 py-4 outline-none border border-slate-200 dark:border-white/10 focus:border-indigo-400 focus:bg-white dark:focus:bg-white/10 transition-all"
          />
          <button
            onClick={sendReply}
            disabled={isResolved || !reply.trim()}
            className="px-6 py-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-white/5 disabled:text-slate-500 transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20"
          >
            <Send size={16} />
            Reply
          </button>
        </div>
      </div>
    </div>
  );
}


