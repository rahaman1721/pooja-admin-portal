import { useState } from 'react';
import { Send, Bell, Users, CheckCircle } from 'lucide-react';
import { useToast } from '../context/toastContextValue';

export default function AdminNotifications() {
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('all'); // all, buyers, sellers
  const [sending, setSending] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title || !message) return;
    
    setSending(true);
    try {
      const { awsService } = await import('../services/awsService');
      const created = await awsService.createNotification({
        notificationId: `ADMIN-NOTIF-${Date.now()}`,
        userId: target || 'all',
        title: title,
        message: message,
        type: 'alert',
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      if (!created) {
        throw new Error('Notification save rejected by AWS AppSync');
      }
      
      addToast('success', `Push Notification sent to ${target === 'all' ? 'All Users' : target === 'buyers' ? 'All Buyers' : 'All Sellers'}`);
      setTitle('');
      setMessage('');
    } catch (err) {
      console.error('Notification send failed:', err);
      addToast('error', 'Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-8 space-y-8 bg-slate-50/30 dark:bg-transparent min-h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">Global Broadcast</h2>
          </div>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide">
            Send push notifications to all users on the platform.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <form onSubmit={handleSend} className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
            <div className="space-y-6">
              
              <div>
                <label className="block text-slate-700 dark:text-zinc-300 text-xs font-bold uppercase tracking-wider mb-2">Target Audience</label>
                <div className="flex gap-4">
                  {[
                    { id: 'all', label: 'All Users', icon: Users },
                    { id: 'buyers', label: 'Buyers Only', icon: Bell },
                    { id: 'sellers', label: 'Sellers Only', icon: Bell }
                  ].map(t => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTarget(t.id)}
                        className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                          target === t.id 
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                            : 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        <Icon size={16} /> {t.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-zinc-300 text-xs font-bold uppercase tracking-wider mb-2">Notification Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Market Prices have dropped!"
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-zinc-300 text-xs font-bold uppercase tracking-wider mb-2">Message Body</label>
                <textarea
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Enter the full message to broadcast..."
                  rows={4}
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-white/5 flex justify-end">
                <button
                  type="submit"
                  disabled={sending || !title || !message}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg shadow-indigo-600/20"
                >
                  {sending ? 'Broadcasting...' : <><Send size={16} /> Send Push Notification</>}
                </button>
              </div>

            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-2xl p-6">
            <h3 className="text-indigo-800 dark:text-indigo-400 font-bold mb-2 flex items-center gap-2">
              <CheckCircle size={18} /> Best Practices
            </h3>
            <ul className="text-indigo-700/80 dark:text-indigo-300/80 text-sm space-y-3 font-medium">
              <li>• Keep titles under 40 characters for mobile displays.</li>
              <li>• Use actionable language (e.g., "Check today's prices").</li>
              <li>• Avoid spamming users; limit global broadcasts to once per day.</li>
            </ul>
          </div>
          
          <div className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
             <h3 className="text-slate-800 dark:text-white font-bold mb-4 text-sm uppercase tracking-wider">Live Preview (Mobile)</h3>
             <div className="bg-slate-100 dark:bg-black rounded-2xl p-4 border-[4px] border-slate-300 dark:border-white/10 mx-auto w-64 h-32 relative overflow-hidden shadow-inner flex flex-col justify-center">
                {title ? (
                  <div className="bg-white/80 dark:bg-white/10 backdrop-blur-md rounded-xl p-3 shadow-lg border border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-4 h-4 bg-indigo-600 rounded-sm"></div>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400">Pooja Scans</span>
                      <span className="text-[9px] text-slate-400 ml-auto">now</span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{title}</p>
                    <p className="text-[10px] text-slate-600 dark:text-zinc-300 line-clamp-2 mt-0.5 leading-tight">{message || 'Message preview...'}</p>
                  </div>
                ) : (
                  <p className="text-center text-slate-400 dark:text-zinc-600 text-xs font-medium">Start typing to see preview</p>
                )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
