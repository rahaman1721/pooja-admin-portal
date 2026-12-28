import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, Moon, Bell, X, CheckCheck, Wifi, WifiOff, Menu } from 'lucide-react';
import { awsClient, awsService } from '../services/awsService';
import { fetchAllGlobalChatsFromAWS } from '../utils/awsSync';
import { isImportantAdminNotification, resolveNotificationRoute } from '../utils/adminNotifFilter';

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
  const rawMessage = n.message || n.body || '';
  let title = n.title || 'System Notification';
  let body = rawMessage || 'Platform activity recorded.';
  let category = n.category || n.type || 'alert';

  if (
    String(n.type || '').toLowerCase() === 'payment_recorded' ||
    (typeof rawMessage === 'string' && rawMessage.trim().startsWith('{'))
  ) {
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed && (parsed.amount !== undefined || parsed.paymentType || parsed.paymentId)) {
        const pType = String(parsed.paymentType || '').toLowerCase();
        const amtStr = `₹${Number(parsed.amount || 0).toLocaleString('en-IN')}`;
        const who = parsed.userName || parsed.userId || '';
        const desc = parsed.description || '';

        if (pType === 'subscription') {
          category = 'Subscription';
          if (!n.title || title === 'Payment Recorded') title = 'Subscription Payment';
        } else if (pType === 'scan_credit') {
          category = 'Scan Recharge';
          if (!n.title || title === 'Payment Recorded') title = 'Scan Pack Recharge (₹0.59 / 2 scans)';
        } else if (pType === 'refund' || String(parsed.status || '').toLowerCase() === 'refunded') {
          category = 'Refund';
          if (!n.title || title === 'Payment Recorded') title = 'Refund Initiated';
        } else {
          category = 'Payment';
          if (!n.title) title = 'Payment Recorded';
        }

        const parts = [amtStr];
        if (desc) parts.push(desc);
        if (who) parts.push(`by ${who}`);
        body = parts.join(' — ');
      }
    } catch {
      // keep raw message when payload is not valid JSON
    }
  }

  const route = n.route || resolveNotificationRoute({ ...n, title, body, category });
  return {
    id: notifId,
    title,
    body,
    category,
    route,
    createdMs: new Date(n.createdAt || 0).getTime(),
    time: n.createdAt
      ? new Date(n.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : 'Recent',
    unread: !isReadLocally,
  };
};

export default function AdminHeader({ title, dark, setDark, onMenuClick }) {
  const navigate = useNavigate();
  const [showNotif, setShowNotif]   = useState(false);
  const [notifs, setNotifs]         = useState([]);
  const [connected, setConnected]   = useState(false); // real-time status
  const notifRef                    = useRef(null);
  const subRef                      = useRef(null);     // subscription handle

  /* ── Merge important Notification records + Support Tickets + Disputes + Chats (excluding routine scans) ── */
  useEffect(() => {
    let cancelled = false;
    let extraItems = [];

    const buildMergedList = (notifItems = []) => {
      const readIds = getReadIds();
      const filteredAws = (notifItems || []).filter(isImportantAdminNotification);
      const combined = [...filteredAws, ...extraItems]
        .slice()
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 50)
        .map((n, i) => formatNotif(n, i, readIds));
      return combined;
    };

    const loadExtraOperationalAlerts = async () => {
      try {
        const [tickets, payments, trades, convos] = await Promise.all([
          awsService.fetchSupportTickets().catch(() => []),
          awsService.fetchEscrowPayments().catch(() => []),
          awsService.fetchTrades().catch(() => []),
          fetchAllGlobalChatsFromAWS().catch(() => []),
        ]);
        if (cancelled) return;

        const alerts = [];
        (tickets || [])
          .filter((t) => ['open', 'in_progress', 'Open', 'In Progress'].includes(String(t.status || 'open')))
          .slice(0, 10)
          .forEach((t) => {
            alerts.push({
              id: `SUPPORT-${t.id || t.ticketId}`,
              title: `Support Ticket: ${t.subject || 'User Request'}`,
              body: `${t.userName || t.userId || 'User'} (${t.status || 'Open'})`,
              category: 'Support Desk',
              route: '/admin/support',
              createdAt: t.updatedAt || t.createdAt,
            });
          });

        (payments || [])
          .slice(0, 15)
          .forEach((p) => {
            const status = String(p.status || '').toLowerCase();
            const pType = String(p.paymentType || '').toLowerCase();
            if (pType === 'scan_credit' || pType === 'subscription' || pType === 'buyer_subscription' || pType === 'seller_subscription') {
              return;
            }
            const amt = `₹${Number(p.amount || 0).toLocaleString('en-IN')}`;
            const label = p.description || p.paymentId || p.id;
            let title = 'Payment Recorded';
            let category = 'Payment';
            if (status === 'disputed') {
              title = 'Payment Dispute Alert';
              category = 'Dispute';
            } else if (status === 'refunded' || pType === 'refund') {
              title = 'Payment Refunded';
              category = 'Refund';
            } else if (status === 'held') {
              title = 'Escrow Payment Held';
            } else if (status === 'released') {
              title = 'Escrow Payout Released';
            }
            alerts.push({
              id: `PAY-${p.id || p.paymentId}-${p.status || 'recorded'}`,
              title,
              body: `${amt} (${label})`,
              category,
              route: '/admin/payments',
              createdAt: p.refundedAt || p.releasedAt || p.heldAt || p.createdAt,
            });
          });

        (trades || [])
          .filter((tr) => String(tr.status || '').toLowerCase() === 'disputed')
          .slice(0, 10)
          .forEach((tr) => {
            alerts.push({
              id: `TRD-DISPUTE-${tr.id || tr.tradeId}`,
              title: `Trade Dispute: ${tr.coconutVariety || 'Order'}`,
              body: `${tr.buyerName || 'Buyer'} vs ${tr.sellerName || 'Seller'}`,
              category: 'Support Desk',
              route: '/admin/support',
              createdAt: tr.updatedAt || tr.createdAt,
            });
          });

        (convos || [])
          .filter((c) => c?.lastMessage)
          .slice(0, 8)
          .forEach((c) => {
            alerts.push({
              id: `CONVO-${c.id}-${c.lastTs || ''}`,
              title: `Conversation: ${c.partnerName || c.buyerName || 'Trade Chat'}`,
              body: String(c.lastMessage || '').slice(0, 90),
              category: 'Support Desk',
              route: '/admin/support',
              createdAt: c.lastTs ? new Date(c.lastTs).toISOString() : new Date().toISOString(),
            });
          });

        extraItems = alerts;
      } catch {
        // Ignore transient fetch issues for supplemental alerts
      }
    };

    const subscribe = async () => {
      await loadExtraOperationalAlerts();
      try {
        // observeQuery streams the full list + real-time onCreate/onUpdate/onDelete deltas
        const sub = awsClient.models.Notification.observeQuery({}).subscribe({
          next: ({ items, isSynced }) => {
            if (cancelled) return;
            setNotifs(buildMergedList(items));
            setConnected(isSynced);
          },
          error: (err) => {
            console.warn('AdminHeader: AppSync subscription error — falling back to poll', err);
            setConnected(false);
            startFallbackPoll();
          },
        });

        subRef.current = sub;
        setConnected(true);
      } catch (err) {
        console.warn('AdminHeader: observeQuery unavailable — using poll fallback', err);
        startFallbackPoll();
      }
    };

    /* ── Refresh supplemental Support/Dispute/Chat + fallback notification poll every 30s ── */
    let pollInterval = null;
    const poll = async () => {
      try {
        await loadExtraOperationalAlerts();
        const { data } = await awsClient.models.Notification.list();
        if (cancelled) return;
        setNotifs(buildMergedList(data || []));
      } catch (e) {
        console.warn('AdminHeader: poll error', e);
      }
    };
    const startFallbackPoll = async () => {
      await poll();
    };
    pollInterval = setInterval(poll, 30000);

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

  const markSingleRead = (n) => {
    const id = typeof n === 'string' ? n : n.id;
    saveReadId(id);
    setNotifs(prev => prev.map(x => x.id === id ? { ...x, unread: false } : x));
    if (n?.route) {
      setShowNotif(false);
      navigate(n.route);
    }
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
        <div className="relative overflow-visible" ref={notifRef}>
          <button
            onClick={() => setShowNotif(v => !v)}
            aria-label="Toggle notifications"
            className="relative overflow-visible p-2 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white dark:bg-[#16171a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden text-slate-900 dark:text-white">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-[#1a1b1f]">
                <div className="flex items-center gap-2">
                  <p className="text-slate-900 dark:text-white font-bold text-sm">Notifications</p>
                  {/* Real-time badge */}
                  <span className={`flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded font-bold ${connected ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-orange-500/20 text-orange-600 dark:text-orange-400'}`}>
                    {connected
                      ? <><Wifi size={9} /> LIVE</>
                      : <><WifiOff size={9} /> POLL</>
                    }
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium">
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  )}
                  <button onClick={() => setShowNotif(false)} aria-label="Close notifications">
                    <X size={14} className="text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white" />
                  </button>
                </div>
              </div>

              {/* List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                {notifs.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 dark:text-zinc-400 text-xs font-medium">
                    No new notifications
                  </div>
                ) : (
                  notifs.map(n => (
                    <div
                      key={n.id}
                      onClick={() => markSingleRead(n)}
                      className={`px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer ${n.unread ? 'bg-slate-50/70 dark:bg-white/[0.02]' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.unread ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-transparent'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-slate-900 dark:text-white text-xs font-bold truncate">{n.title}</p>
                            {n.category && (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 flex-shrink-0">
                                {n.category}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 dark:text-zinc-400 text-xs mt-0.5 leading-snug font-medium">{n.body}</p>
                          <p className="text-slate-400 dark:text-zinc-600 text-[10px] mt-1 font-semibold">{n.time}</p>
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
