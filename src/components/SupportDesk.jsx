import { useState, useEffect } from 'react';
import SupportTicketList from './SupportTicketList';
import SupportChatPanel from './SupportChatPanel';
import { useToast } from '../context/toastContextValue';
import { awsService } from '../services/awsService';
import AwsIcon from './common/AwsIcon';
import { RefreshCw } from 'lucide-react';

export default function SupportDesk() {
  const { addToast } = useToast();
  const [tickets, setTickets]     = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply]           = useState('');
  const [chats, setChats]           = useState({});
  const [loading, setLoading]       = useState(true);

  const fetchTicketsData = async () => {
    try {
      const liveTickets = await awsService.fetchSupportTickets();
      const localBugs   = JSON.parse(localStorage.getItem('ps_bug_reports') || '[]');

      let merged = [];

      if (liveTickets && liveTickets.length > 0) {
        const formatted = liveTickets.map((t, i) => {
          const st = String(t.status || 'open').toLowerCase();
          const msgs = t.messages
            ? (typeof t.messages === 'string' ? JSON.parse(t.messages) : t.messages)
            : [{ from: 'user', text: t.description || t.subject || 'Support needed', time: 'Recent' }];
          if (t.adminResponse && !t.messages) {
            msgs.push({ from: 'admin', text: t.adminResponse, time: t.updatedAt ? new Date(t.updatedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Admin' });
          }
          return {
            id:      t.id || `TKT-${600 + i}`,
            awsId:   t.id || null,
            user:    t.userName || t.userId || 'Unknown User',
            role:    t.userRole || 'User',
            subject: t.subject || t.issue || 'Support Request',
            status:  st === 'resolved' ? 'Resolved' : st === 'closed' ? 'Resolved' : st === 'in_progress' ? 'In Progress' : 'Open',
            rawStatus: st,
            time:    t.createdAt ? new Date(t.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Recent',
            unread:  t.unread || 0,
            chat:    msgs,
          };
        });
        merged = [...localBugs, ...formatted];
      } else {
        merged = [...localBugs];
      }

      setTickets(merged);
      setChats(Object.fromEntries(merged.map(t => [t.id, t.chat])));
      if (merged.length > 0) {
        setSelectedId(prev => (prev && merged.find(m => m.id === prev)) ? prev : merged[0].id);
      }
    } catch (e) {
      console.warn('SupportDesk live error:', e);
      const localBugs = JSON.parse(localStorage.getItem('ps_bug_reports') || '[]');
      setTickets(localBugs);
      setChats(Object.fromEntries(localBugs.map(t => [t.id, t.chat])));
      if (localBugs.length > 0) setSelectedId(localBugs[0].id);
    } finally {
      setLoading(false);
    }
  };

  const loadTickets = () => {
    setLoading(true);
    return fetchTicketsData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchTicketsData();
    })();
    const handleUpdate = () => loadTickets();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('ps:bug_reported', handleUpdate);
    return () => {
      active = false;
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('ps:bug_reported', handleUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected   = tickets.find(t => t.id === selectedId);
  const isResolved = String(selected?.status || '').toLowerCase() === 'resolved';

  const toggleStatus = async () => {
    if (!selectedId || !selected) return;
    const now       = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const newStatus = isResolved ? 'Open' : 'Resolved';
    const dbStatus  = isResolved ? 'open' : 'resolved';
    const sysMsg    = isResolved ? 'Ticket reopened by admin.' : 'Ticket marked as Resolved by admin.';

    if (selected.awsId) {
      try {
        await awsService.updateSupportTicketStatus(selected.awsId, dbStatus, undefined, undefined);
      } catch (err) {
        console.error('[SupportDesk] AWS status update failed:', err);
        addToast('error', 'Update Failed', 'Could not persist status change to AWS DynamoDB.');
        return;
      }
    }

    setTickets(prev => prev.map(t => t.id === selectedId ? { ...t, status: newStatus, rawStatus: dbStatus } : t));
    setChats(prev => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), { from: 'system', text: sysMsg, time: now }] }));
    addToast(newStatus === 'Resolved' ? 'success' : 'warning', 'Ticket Status Updated', sysMsg);
  };

  const sendReply = async () => {
    if (!reply.trim() || isResolved || !selectedId || !selected) return;
    const text = reply.trim();
    const now  = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    setReply('');
    if (selected.awsId) {
      try {
        await awsService.updateSupportTicketStatus(selected.awsId, 'in_progress', text, undefined);
      } catch (err) {
        console.error('[SupportDesk] AWS reply failed:', err);
        addToast('error', 'Reply Failed', 'Could not save response to AWS DynamoDB.');
        setReply(text);
        return;
      }
    }
    setChats(prev => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), { from: 'admin', text, time: now }] }));
    addToast('success', 'Reply Sent', 'Response saved to AWS Support Desk.');
  };

  return (
    <div className="flex flex-col h-full bg-transparent overflow-hidden">
      {/* Header with refresh */}
      <div className="flex items-center justify-between px-4 sm:px-8 pt-6 pb-4">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-2xl tracking-tighter flex items-center gap-3">
            Support Desk
            <span className="inline-flex items-center gap-2 text-[11px] leading-none tracking-wide px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30 whitespace-nowrap">
              <AwsIcon className="w-5 h-3.5 translate-y-[0.5px]" />
              <span>AWS Live</span>
            </span>
          </h2>
          <p className="text-slate-600 dark:text-zinc-400 text-sm mt-1 font-bold">
            {loading ? 'Syncing tickets from DynamoDB…' : `${tickets.length} live tickets loaded`}
          </p>
        </div>
        <button
          onClick={loadTickets}
          disabled={loading}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
          title="Refresh from DynamoDB"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row flex-1 gap-4 lg:gap-8 px-4 sm:px-8 pb-6 overflow-y-auto lg:overflow-hidden">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <RefreshCw size={24} className="animate-spin text-indigo-600 mx-auto mb-3" />
              <p className="text-slate-700 dark:text-zinc-400 text-sm font-bold">Loading live tickets from AWS DynamoDB…</p>
            </div>
          </div>
        ) : tickets.length > 0 ? (
          <>
            <SupportTicketList tickets={tickets} selectedId={selectedId} onSelectTicket={setSelectedId} />
            <SupportChatPanel
              selected={selected}
              chats={chats}
              isResolved={isResolved}
              toggleStatus={toggleStatus}
              reply={reply}
              setReply={setReply}
              sendReply={sendReply}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-white/70 dark:bg-[#16171a]/80 rounded-3xl border border-slate-200/80 dark:border-white/10 p-12">
            <div className="text-center">
              <p className="text-slate-800 dark:text-white text-lg font-extrabold uppercase tracking-wider mb-2">No Support Tickets Found</p>
              <p className="text-slate-600 dark:text-zinc-400 text-sm font-semibold max-w-sm mx-auto">
                No active support inquiries in AWS DynamoDB. Tickets submitted by mobile app users will appear here live.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
