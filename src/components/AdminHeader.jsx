import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Bell, X, CheckCheck, Wifi, WifiOff, Menu } from 'lucide-react';
import { awsClient } from '../services/awsService';

const READ_NOTIFS_KEY = 'ps_read_notif_ids';

const getReadIds = () => {
  try {
    const raw = localStorage.getItem(READ_NOTIFS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const saveReadId = (id) => {
  try {
    const ids = getReadIds();
    if (!ids.includes(id)) {
      ids.push(id);
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(ids));
    }
  } catch (e) { console.error(e); }
};

const saveAllReadIds = (idsToSave) => {
  try {
    const existing = getReadIds();
    const merged = Array.from(new Set([...existing, ...idsToSave]));
    localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(merged));
  } catch (e) { console.error(e); }
};

// Format a raw AWS notification object into UI shape
const formatNotif = (n, i, readIds) => {
  const notifId = n.id || n.notificationId || `NOTIF-${100 + i}`;
  const isReadLocally = readIds.includes(notifId) || n.isRead === true;
  return {
    id: notifId,
    title: n.title || 'System Notification',
    body: n.message || n.body || 'Platform activity recorded.',
    time: n.createdAt
      ? new Date(n.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : 'Recent',
    unread: !isReadLocally,
  };
};

export default function AdminHeader({ title, dark, setDark, onMenuClick }) {
  const [showNotif, setShowNotif]   = useState(false);
  const [notifs, setNotifs]         = useState([]);
  const [connected, setConnected]   = useState(false); // real-time status
  const notifRef                    = useRef(null);
  const subRef                      = useRef(null);     // subscription handle

  /* ── AppSync Real-time Subscription ── */
  useEffect(() => {
    let cancelled = false;

    const subscribe = () => {
      try {
        // observeQuery streams the full list + real-time onCreate/onUpdate/onDelete deltas
        const sub = awsClient.models.Notification.observeQuery({
          // Sort newest first if the API supports it; otherwise we sort client-side
        }).subscribe({
          next: ({ items, isSynced }) => {
            if (cancelled) return;
            const readIds = getReadIds();
            const formatted = items
              .slice()                                           // avoid mutating original
              .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
              .slice(0, 50)                                     // cap at 50 notifications
              .map((n, i) => formatNotif(n, i, readIds));
            setNotifs(formatted);
            setConnected(isSynced);
          },
          error: (err) => {
            console.warn('AdminHeader: AppSync subscription error — falling back to poll', err);
            setConnected(false);
            startFallbackPoll();  // graceful degradation
          },
        });

        subRef.current = sub;
        setConnected(true);
      } catch (err) {
        console.warn('AdminHeader: observeQuery unavailable — using poll fallback', err);
        startFallbackPoll();
      }
    };

    /* ── Fallback: 30-second HTTP poll (used only if AppSync sub fails) ── */
    let pollInterval = null;
    const startFallbackPoll = async () => {
      const poll = async () => {
        try {
          const { data } = await awsClient.models.Notification.list();
          if (cancelled) return;
          const readIds = getReadIds();
          const formatted = (data || [])
            .slice()
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
            .slice(0, 50)
            .map((n, i) => formatNotif(n, i, readIds));
          setNotifs(formatted);
        } catch (e) {
          console.warn('AdminHeader: poll error', e);
        }
      };
      await poll();
      pollInterval = setInterval(poll, 30000); // 30s fallback
    };

    subscribe();

    return () => {
      cancelled = true;
      if (subRef.current) {
        try { subRef.current.unsubscribe(); } catch (err) { console.debug('Header subscription unsubscribe ignored:', err); }
        subRef.current = null;
      }
      if (pollInterval) clearInterval(pollInterval);
      setConnected(false);
    };
  }, []);

  /* ── Close dropdown on outside click ── */
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifs.filter(n => n.unread).length;

  const markAllRead = () => {
    saveAllReadIds(notifs.map(n => n.id));
    setNotifs(n => n.map(x => ({ ...x, unread: false })));
  };

  const markSingleRead = (id) => {
    saveReadId(id);
    setNotifs(prev => prev.map(x => x.id === id ? { ...x, unread: false } : x));
  };

  return (
    <header className="h-14 border-b border-slate-200 dark:border-white/5 flex items-center justify-between px-4 md:px-6 flex-shrink-0 bg-white dark:bg-[#111111] transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
          >
            <Menu size={18} />
          </button>
        )}
        <h2 className="text-slate-800 dark:text-white font-semibold text-base truncate">{title}</h2>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <div className="relative flex items-center bg-slate-100 dark:bg-white/5 rounded-full p-1 border border-slate-200 dark:border-white/10 shadow-inner">
          <div className={`absolute h-7 w-7 rounded-full transition-all duration-300 ease-out shadow-lg ${dark ? 'translate-x-0 bg-white/10 border border-white/5' : 'translate-x-7 bg-amber-400'}`} />
          <button
            onClick={() => setDark(true)}
            title="Dark mode"
            className={`relative z-10 p-1.5 rounded-full transition-all duration-300 ${dark ? 'text-white' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Moon size={15} strokeWidth={2.5} className={`transition-transform duration-500 ${dark ? 'rotate-0 scale-100' : '-rotate-45 scale-90 opacity-50'}`} />
          </button>
          <button
            onClick={() => setDark(false)}
            title="Light mode"
            className={`relative z-10 p-1.5 rounded-full transition-all duration-300 ${!dark ? 'text-white' : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300'}`}
          >
            <Sun size={15} strokeWidth={2.5} className={`transition-transform duration-1000 ${!dark ? 'rotate-180 scale-110' : 'rotate-0 scale-90 opacity-50'}`} />
          </button>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotif(v => !v)}
            className="relative p-2 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-[#16171a] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden text-white">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#1a1b1f]">
                <div className="flex items-center gap-2">
                  <p className="text-white font-bold text-sm">Notifications</p>
                  {/* Real-time badge */}
                  <span className={`flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded font-bold ${connected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-500/20 text-orange-400'}`}>
                    {connected
                      ? <><Wifi size={9} /> LIVE</>
                      : <><WifiOff size={9} /> POLL</>
                    }
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-indigo-400 hover:underline flex items-center gap-1 font-medium">
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  )}
                  <button onClick={() => setShowNotif(false)}>
                    <X size={14} className="text-zinc-400 hover:text-white" />
                  </button>
                </div>
              </div>

              {/* List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
                {notifs.length === 0 ? (
                  <div className="p-8 text-center text-zinc-400 text-xs font-medium">
                    No new notifications
                  </div>
                ) : (
                  notifs.map(n => (
                    <div
                      key={n.id}
                      onClick={() => markSingleRead(n.id)}
                      className={`px-4 py-3.5 hover:bg-white/[0.04] transition-colors cursor-pointer ${n.unread ? 'bg-white/[0.02]' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.unread ? 'bg-emerald-400' : 'bg-transparent'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-xs font-bold">{n.title}</p>
                          <p className="text-zinc-400 text-xs mt-0.5 leading-snug font-medium">{n.body}</p>
                          <p className="text-zinc-600 text-[10px] mt-1 font-semibold">{n.time}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
