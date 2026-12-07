import { useState, useEffect } from 'react';
import { useToast } from '../context/toastContextValue';
import { AlertCircle, FileText, Download, ShieldAlert, RefreshCw, Loader2, MessageSquare, Send, CheckCircle2, Clock, DollarSign, ShieldCheck, Gavel, UserCheck, UserX } from 'lucide-react';
import { awsService } from '../services/awsService';
import { getConversationById } from '../utils/chatUtils';

const STATUS_COLORS = {
  pending:               'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/10 dark:text-yellow-400 border-yellow-300 dark:border-yellow-500/20',
  accepted:              'bg-blue-100 text-blue-800 dark:bg-blue-500/10 dark:text-blue-400 border-blue-300 dark:border-blue-500/20',
  inspection_scheduled:  'bg-purple-100 text-purple-800 dark:bg-purple-500/10 dark:text-purple-400 border-purple-300 dark:border-purple-500/20',
  inspection_done:       'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-400 border-indigo-300 dark:border-indigo-500/20',
  payment_held:          'bg-orange-100 text-orange-800 dark:bg-orange-500/10 dark:text-orange-400 border-orange-300 dark:border-orange-500/20',
  payment_released:      'bg-teal-100 text-teal-800 dark:bg-teal-500/10 dark:text-teal-400 border-teal-300 dark:border-teal-500/20',
  completed:             'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-500/20',
  disputed:              'bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-400 border-red-300 dark:border-red-500/20',
  cancelled:             'bg-slate-200 text-slate-800 dark:bg-gray-500/10 dark:text-gray-400 border-slate-300 dark:border-gray-500/20',
};

const STATUS_LABEL = {
  pending: 'Pending', accepted: 'Accepted', inspection_scheduled: 'Inspection Scheduled',
  inspection_done: 'Inspection Done', payment_held: 'Payment Held',
  payment_released: 'Payment Released', completed: 'Completed',
  disputed: 'Disputed', cancelled: 'Cancelled',
};

export default function TradeMonitor() {
  const [trades, setTrades]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [resolving, setResolving]     = useState(false);
  const [selectedId, setSelectedId]   = useState(null);
  const [activeTab, setActiveTab]     = useState('chat'); // 'chat' or 'details'
  const [chatMessages, setChatMessages] = useState([]);
  const [adminInput, setAdminInput]   = useState('');
  const [sendingMsg, setSendingMsg]   = useState(false);
  const [disputeNote, setDisputeNote] = useState('');
  const { addToast } = useToast();

  const fetchTradesData = async () => {
    try {
      const data = await awsService.fetchTrades();
      if (data && data.length > 0) {
        setTrades(data);
        setSelectedId(prev => (prev && data.find(t => t.id === prev)) ? prev : data[0].id);
      } else {
        setTrades([]);
      }
    } catch (err) {
      console.warn('Live trades fetch error:', err);
      setTrades([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrades = () => {
    setLoading(true);
    return fetchTradesData();
  };

  const handleResolveDispute = async (tradeId, resolution) => {
    setResolving(true);
    try {
      await awsService.resolveDispute(tradeId, resolution, disputeNote);
      addToast('success', `Dispute resolved — ${resolution === 'refund_buyer' ? 'Buyer will be refunded' : 'Seller payment released'}`);
      setDisputeNote('');
      await fetchTrades();
    } catch (_e) {
      addToast('error', 'Failed to resolve dispute. Try again.');
    } finally {
      setResolving(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchTradesData();
    })();

    // AppSync GraphQL WebSocket Subscription (Zero-Polling)
    const sub = awsService.subscribeToTrades(
      (items) => {
        if (items && items.length > 0) {
          setTrades(items);
          setSelectedId(prev => (prev && items.some(t => t.id === prev)) ? prev : items[0].id);
        }
        setLoading(false);
      },
      (err) => {
        console.warn('[TradeMonitor] Real-time subscription notice:', err);
      }
    );

    return () => {
      if (sub && typeof sub.unsubscribe === 'function') {
        sub.unsubscribe();
      }
    };
  }, []);

  const selected = trades.find(t => t.id === selectedId) || trades[0];
  const chatId = selected?.conversationId || selected?.id ? `trade-${selected.id}` : null;

  const fetchLiveChatMessages = async (convoId) => {
    if (!convoId) return [];
    const convo = getConversationById(convoId);
    const awsMsgs = await awsService.fetchLiveChatsForTrade(convoId);
    let combined = convo && convo.messages ? [...convo.messages] : [];
    if (awsMsgs && awsMsgs.length > 0) {
      const ids = new Set(combined.map(m => m.id));
      awsMsgs.forEach(m => { if (!ids.has(m.id)) combined.push(m); });
    }
    return combined;
  };

  const loadLiveChat = async () => {
    if (!selected) return;
    if (!chatId) {
      setChatMessages([]);
      return;
    }
    setChatMessages(await fetchLiveChatMessages(chatId));
  };

  useEffect(() => {
    if (!selectedId) return;
    const activeTrade = trades.find(t => t.id === selectedId) || trades[0];
    const targetChatId = activeTrade?.conversationId || activeTrade?.id ? `trade-${activeTrade.id}` : null;
    let active = true;
    (async () => {
      if (!targetChatId) {
        if (active) setChatMessages([]);
        return;
      }
      const combined = await fetchLiveChatMessages(targetChatId);
      if (active) setChatMessages(combined);
    })();
    const handleUpdate = async () => {
      if (!targetChatId) return;
      const combined = await fetchLiveChatMessages(targetChatId);
      if (active) setChatMessages(combined);
    };
    window.addEventListener('ps:awsChatUpdated', handleUpdate);
    window.addEventListener('ps:chatUpdate', handleUpdate);
    return () => {
      active = false;
      window.removeEventListener('ps:awsChatUpdated', handleUpdate);
      window.removeEventListener('ps:chatUpdate', handleUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const handleSendAdminMsg = async () => {
    if (!adminInput.trim() || !selected) return;
    setSendingMsg(true);
    try {
      const convoId = chatId;
      if (!convoId) return;
      await awsService.sendAdminChatMessage(convoId, adminInput.trim());
      addToast('success', 'Admin moderation message broadcast live to trade chat!');
      setAdminInput('');
      await loadLiveChat();
    } catch {
      addToast('error', 'Failed to send admin message.');
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="text-indigo-600 animate-spin" />
          <p className="text-slate-700 dark:text-zinc-400 text-sm font-bold">Loading live trades & chat negotiations from AWS DynamoDB…</p>
        </div>
      </div>
    );
  }

  if (trades.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="text-center space-y-3 bg-white/70 dark:bg-[#16171a]/80 p-12 rounded-3xl border border-slate-200/80 dark:border-white/10 max-w-md shadow-sm">
          <p className="text-slate-900 dark:text-white text-lg font-black uppercase tracking-wider">No Trades Found</p>
          <p className="text-slate-600 dark:text-zinc-400 text-sm font-semibold">No active trades in AWS DynamoDB. Trades created in the mobile app will appear here in real time.</p>
          <button onClick={fetchTrades} className="mt-4 flex items-center gap-2 mx-auto px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-indigo-700 transition-colors">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full gap-8 p-8 bg-transparent">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none flex items-center gap-2">
              Trade Monitor
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30">AWS Live</span>
            </h2>
            <p className="text-slate-600 dark:text-zinc-400 text-xs mt-2 font-bold tracking-wide">
              {trades.length} live trades & negotiations loaded
            </p>
          </div>
          <button onClick={fetchTrades} className="p-2 rounded-xl bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 transition-all">
            <RefreshCw size={14} className="text-slate-600 dark:text-zinc-400" />
          </button>
        </div>

        <div className="space-y-2 overflow-auto max-h-[calc(100vh-220px)]">
          {trades.map(trade => (
            <button
              key={trade.id}
              onClick={() => setSelectedId(trade.id)}
              className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 outline-none ${
                selectedId === trade.id
                  ? 'border-indigo-600 dark:border-white/30 bg-white dark:bg-white/10 shadow-md transform scale-[1.02]'
                  : 'border-slate-200/80 dark:border-white/5 bg-white/70 dark:bg-[#1a1a1a] hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-900 dark:text-white text-sm font-extrabold tracking-tight">{trade.tradeId || trade.id?.slice(0,8)}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider border ${STATUS_COLORS[trade.status] || STATUS_COLORS.pending}`}>
                  {STATUS_LABEL[trade.status] || trade.status}
                </span>
              </div>
              <p className="text-slate-800 dark:text-zinc-300 text-xs font-bold truncate leading-tight mb-1">
                {trade.coconutVariety || 'Coconut Trade'}
              </p>
              <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100 dark:border-white/5 text-slate-500 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-wide">
                <span>{trade.sellerName || trade.sellerId?.slice(0,8)}</span>
                <span className="opacity-40">→</span>
                <span>{trade.buyerName || trade.buyerId?.slice(0,8)}</span>
              </div>
              {trade.totalAmount && (
                <p className="text-indigo-700 dark:text-indigo-400 text-xs font-black mt-1 flex items-center justify-between">
                  <span>₹{trade.totalAmount?.toLocaleString('en-IN')}</span>
                  <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded">Live Chat Active</span>
                </p>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Detail & Live Chat Panel */}
      {selected && (
        <div className="flex-1 bg-white/80 dark:bg-[#1a1a1a] border border-slate-200/80 dark:border-white/5 shadow-sm rounded-3xl flex flex-col overflow-hidden relative">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 dark:border-white/5 bg-white/50 dark:bg-[#1a1a1a] z-10 flex items-center justify-between">
            <div>
              <h3 className="text-slate-900 dark:text-white font-black text-xl tracking-tight">
                {selected.coconutVariety || 'Coconut Trade'} — {selected.tradeId || selected.id?.slice(0,8)}
              </h3>
              <p className="text-slate-600 dark:text-zinc-400 text-xs font-bold mt-1">
                {selected.sellerName || 'Seller'} <span className="mx-2 opacity-40">/</span>
                {selected.buyerName || 'Buyer'} <span className="mx-2 opacity-40">/</span>
                {selected.quantityKg ? `${selected.quantityKg} kg` : ''} <span className="mx-2 opacity-40">/</span>
                {selected.totalAmount ? `₹${selected.totalAmount?.toLocaleString('en-IN')}` : ''}
              </p>
            </div>
            
            {/* Tabs */}
            <div className="flex gap-2 bg-slate-100 dark:bg-white/5 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-all ${
                  activeTab === 'chat'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MessageSquare size={14} /> Live Chat & Negotiation
              </button>
              <button
                onClick={() => setActiveTab('details')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-all ${
                  activeTab === 'details'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText size={14} /> Trade Specifications
              </button>
            </div>
          </div>

        {/* Dispute Resolution Panel */}
        {selected?.status === 'disputed' && (
          <div className="mx-5 mt-5 p-4 rounded-xl border-2 border-red-500/30 bg-red-500/5 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <Gavel size={16} className="text-red-500" />
              <p className="text-red-600 dark:text-red-400 font-black text-sm uppercase tracking-wider">Dispute Resolution</p>
            </div>
            <textarea
              value={disputeNote}
              onChange={e => setDisputeNote(e.target.value)}
              placeholder="Admin resolution note (optional)…"
              rows={2}
              className="w-full bg-white dark:bg-white/5 border border-red-200 dark:border-red-500/20 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none resize-none font-medium"
            />
            <div className="flex gap-2">
              <button
                onClick={() => handleResolveDispute(selected.id, 'refund_buyer')}
                disabled={resolving}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                <UserCheck size={13} /> Rule for Buyer (Refund)
              </button>
              <button
                onClick={() => handleResolveDispute(selected.id, 'release_seller')}
                disabled={resolving}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-emerald-700 transition-all disabled:opacity-50"
              >
                <UserX size={13} /> Rule for Seller (Release)
              </button>
            </div>
          </div>
        )}

          {/* Tab 1: Live Chat & Negotiations */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50 dark:bg-zinc-950/40">
              {/* Live Info Banner */}
              <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-5 py-2.5 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 font-bold">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                  Live AWS Sync Active — Admin Monitoring Trade Chat & Price Negotiations
                </span>
                <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded font-black tracking-widest uppercase">
                  {chatMessages.length} Messages Synced
                </span>
              </div>

              {chatId ? (
                <>
                  {/* Chat Thread */}
                  <div className="flex-1 p-6 overflow-auto space-y-4">
                    {chatMessages.length === 0 ? (
                      <div className="text-center py-12 text-slate-500 dark:text-zinc-400 text-sm font-semibold">
                        No messages yet in this trade chat. Messages will stream here live from AWS AppSync.
                      </div>
                    ) : (
                      chatMessages.map((msg, idx) => (
                        <div
                          key={msg.id || idx}
                          className={`flex flex-col ${
                            msg.from === 'admin'
                              ? 'items-center'
                              : msg.from === 'buyer' || msg.from === 'me'
                              ? 'items-start'
                              : 'items-end'
                          }`}
                        >
                          <div
                            className={`max-w-md p-4 rounded-2xl border shadow-sm ${
                              msg.from === 'admin'
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200 text-center w-full max-w-lg'
                                : msg.type === 'offer' || msg.type === 'counter'
                                ? 'bg-indigo-600 text-white border-indigo-500'
                                : msg.type === 'accepted'
                                ? 'bg-emerald-600 text-white border-emerald-500'
                                : msg.from === 'buyer' || msg.from === 'me'
                                ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white border-slate-200 dark:border-white/10'
                                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-4 mb-1 text-[10px] font-black uppercase tracking-wider opacity-80">
                              <span>
                                {msg.from === 'admin'
                                  ? '👑 Admin Intervened'
                                  : msg.from === 'buyer' || msg.from === 'me'
                                  ? `👤 Buyer (${selected.buyerName || 'Buyer'})`
                                  : `🥥 Seller (${selected.sellerName || 'Seller'})`}
                              </span>
                              <span>{msg.time || 'Live'}</span>
                            </div>
                            <p className="text-sm font-bold leading-relaxed">{msg.text}</p>

                            {(msg.offerPrice || msg.counterPrice) && (
                              <div className="mt-2.5 pt-2 border-t border-white/20 flex items-center justify-between text-xs font-black">
                                <span>Negotiated Price:</span>
                                <span className="text-base font-extrabold">{msg.offerPrice || msg.counterPrice}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Admin Broadcast / Intervene Bar */}
                  <div className="p-4 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#1a1a1a] flex gap-3 items-center">
                    <input
                      type="text"
                      value={adminInput}
                      onChange={e => setAdminInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSendAdminMsg()}
                      placeholder="Post live Admin Moderation message or dispute note to this trade chat..."
                      className="flex-1 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-bold outline-none focus:border-indigo-600 transition-colors"
                    />
                    <button
                      onClick={handleSendAdminMsg}
                      disabled={sendingMsg || !adminInput.trim()}
                      className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-2 transition-all disabled:opacity-50 shadow-md"
                    >
                      {sendingMsg ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                      Broadcast Live
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-zinc-500 text-sm">
                  <p className="font-semibold">Chat Unavailable</p>
                  <p className="text-xs mt-1">No conversation ID for this trade.</p>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Trade Specifications */}
          {activeTab === 'details' && (
            <div className="flex-1 overflow-auto p-6 space-y-4 bg-slate-50/50 dark:bg-transparent">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Trade ID', value: selected.tradeId || selected.id },
                  { label: 'Buyer', value: selected.buyerName || selected.buyerId },
                  { label: 'Seller', value: selected.sellerName || selected.sellerId },
                  { label: 'Quantity', value: selected.quantityKg ? `${selected.quantityKg} kg` : '—' },
                  { label: 'Price/kg', value: selected.pricePerKg ? `₹${selected.pricePerKg}` : '—' },
                  { label: 'Total Amount', value: selected.totalAmount ? `₹${selected.totalAmount?.toLocaleString('en-IN')}` : '—' },
                  { label: 'Pickup Location', value: selected.pickupLocation || '—' },
                  { label: 'Delivery Location', value: selected.deliveryLocation || '—' },
                  { label: 'AI Quality Grade', value: selected.aiGradeScore ? `${selected.aiGradeScore}%` : '—' },
                  { label: 'Scheduled Date', value: selected.createdAt ? new Date(selected.createdAt).toLocaleDateString('en-IN') : '—' },
                  { label: 'Trade Status', value: STATUS_LABEL[selected.status] || selected.status },
                  { label: 'AWS Sync', value: 'Connected & Live' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white dark:bg-white/5 rounded-2xl border border-slate-200/80 dark:border-white/10 p-3.5 shadow-sm">
                    <p className="text-slate-500 dark:text-zinc-500 text-[9px] font-black uppercase tracking-widest mb-1">{label}</p>
                    <p className="text-slate-900 dark:text-white text-sm font-bold truncate">{value}</p>
                  </div>
                ))}
              </div>

              {selected.notes && (
                <div className="bg-white dark:bg-white/5 rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 shadow-sm">
                  <p className="text-slate-500 dark:text-zinc-500 text-[9px] font-black uppercase tracking-widest mb-1">Notes & History</p>
                  <p className="text-slate-800 dark:text-zinc-300 text-sm font-semibold">{selected.notes}</p>
                </div>
              )}
            </div>
          )}

          <div className="px-5 py-3 border-t border-slate-100 dark:border-white/5 text-center bg-white dark:bg-[#1a1a1a]">
            <p className="text-slate-500 dark:text-zinc-500 text-[10px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-2">
              <AlertCircle size={12} />
              Live data from AWS DynamoDB — Trade negotiations & chat monitored by Admin
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
