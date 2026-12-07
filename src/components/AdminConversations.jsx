import { useState, useEffect, useCallback } from 'react';
import { getConversations } from '../utils/chatUtils';
import { fetchAllGlobalChatsFromAWS } from '../utils/awsSync';
import { MessageSquare, RefreshCw, Search } from 'lucide-react';

const GOLD = '#16A34A';

export default function AdminConversations() {
  const [convos, setConvos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const awsChats = await fetchAllGlobalChatsFromAWS();
      
      // If AWS has chats, use them as the source of truth for the Admin Panel
      if (awsChats && awsChats.length > 0) {
          setConvos(awsChats);
          setSelected(prev => prev || awsChats[0]);
          return;
      }
    } catch (e) {
      console.warn('AWS global chat sync warning:', e);
    }
    
    // Fallback to local if AWS fails (though Admin shouldn't really have local chats)
    const all = getConversations();
    setConvos(all);
    if (all.length > 0) setSelected(prev => prev || all[0]);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await load();
    })();
    const handleUpdate = () => {
      load(); // Fetch from AWS when an update occurs
    };
    window.addEventListener('ps:chatUpdate', handleUpdate);
    window.addEventListener('ps:awsChatUpdated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    
    // Set up a polling interval for the Admin to see chats live from AWS
    const interval = setInterval(() => {
      load();
    }, 5000); // Poll every 5 seconds

    return () => {
      active = false;
      window.removeEventListener('ps:chatUpdate', handleUpdate);
      window.removeEventListener('ps:awsChatUpdated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      clearInterval(interval);
    };
  }, [load]);

  const filtered = convos.filter(c =>
    (c.partnerName || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.buyerName || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.lastMessage || '').toLowerCase().includes(search.toLowerCase())
  );

  const selectedConvo = selected ? convos.find(c => c.id === selected.id) : null;
  const messages = selectedConvo?.messages || [];

  return (
    <div className="flex flex-col h-full bg-transparent overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-8 pt-6 pb-4">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-2xl tracking-tighter flex items-center gap-3">
            Trade Conversations
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-500/30">
              Live
            </span>
          </h2>
          <p className="text-slate-600 dark:text-zinc-400 text-sm mt-1 font-bold">
            {convos.length} conversation{convos.length !== 1 ? 's' : ''} between buyers &amp; sellers
          </p>
        </div>
        <button
          onClick={load}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
          title="Refresh"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 gap-6 px-8 pb-8 overflow-hidden">
        {convos.length === 0 ? (
          <div className="flex-1 flex items-center justify-center bg-white/70 dark:bg-[#16171a]/80 rounded-3xl border border-slate-200/80 dark:border-white/10 p-12">
            <div className="text-center">
              <MessageSquare size={40} className="text-slate-300 dark:text-zinc-600 mx-auto mb-4" />
              <p className="text-slate-800 dark:text-white text-lg font-extrabold uppercase tracking-wider mb-2">
                No Conversations Yet
              </p>
              <p className="text-slate-500 dark:text-zinc-400 text-sm font-semibold max-w-sm mx-auto">
                Buyer–seller trade conversations will appear here once users start chatting on the marketplace.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Left Panel — Conversation List */}
            <div className="w-72 flex-shrink-0 flex flex-col bg-white/70 dark:bg-[#16171a]/80 rounded-3xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
              {/* Search */}
              <div className="p-3 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 rounded-xl px-3 py-2">
                  <Search size={13} className="text-slate-400 flex-shrink-0" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search conversations..."
                    className="bg-transparent text-xs outline-none w-full text-slate-900 dark:text-white placeholder-slate-400 font-semibold"
                  />
                </div>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto">
                {filtered.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 dark:text-zinc-500 font-semibold mt-8">No matches found</p>
                ) : filtered.map(c => {
                  const isActive = selectedConvo?.id === c.id;
                  const unread = (c.sellerUnread || 0) + (c.buyerUnread || 0);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className={`w-full text-left px-4 py-3 border-b border-slate-100 dark:border-white/5 transition-all hover:bg-slate-50 dark:hover:bg-white/5 ${isActive ? 'bg-indigo-50 dark:bg-indigo-500/10' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Avatar */}
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-100 to-blue-100 dark:from-emerald-900/30 dark:to-blue-900/30 flex items-center justify-center text-base flex-shrink-0">
                          {c.partnerAvatar || '🥥'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start mb-0.5">
                            <p className={`text-xs font-black truncate ${isActive ? 'text-indigo-700 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>
                              {c.partnerName || c.buyerName || 'Unknown'}
                            </p>
                            <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-semibold flex-shrink-0 ml-1">
                              {c.time || ''}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold truncate">
                            {c.buyerName ? `Buyer: ${c.buyerName}` : ''}
                          </p>
                          <div className="flex justify-between items-center mt-0.5">
                            <p className="text-[10px] text-slate-400 dark:text-zinc-500 truncate flex-1">
                              {c.lastMessage || ''}
                            </p>
                            {unread > 0 && (
                              <span className="ml-2 text-[9px] font-black bg-red-500 text-white rounded-full px-1.5 py-0.5 flex-shrink-0">
                                {unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Panel — Chat View */}
            <div className="flex-1 flex flex-col bg-white/70 dark:bg-[#16171a]/80 rounded-3xl border border-slate-200/80 dark:border-white/10 overflow-hidden">
              {selectedConvo ? (
                <>
                  {/* Chat Header */}
                  <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-100 to-blue-100 dark:from-emerald-900/30 dark:to-blue-900/30 flex items-center justify-center text-base">
                      {selectedConvo.partnerAvatar || '🥥'}
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-white">
                        {selectedConvo.partnerName || 'Seller'}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold">
                        Buyer: {selectedConvo.buyerName || '—'} &bull; ID: {selectedConvo.id}
                      </p>
                    </div>
                    <span className="ml-auto text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-400">
                      {messages.length} message{messages.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                    {messages.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 font-semibold mt-10">No messages in this conversation.</p>
                    ) : messages.map((msg, i) => {
                      const isBuyer = msg.from === 'buyer' || msg.from === 'me';
                      const isSeller = msg.from === 'seller';
                      return (
                        <div key={msg.id || i} className={`flex ${isBuyer ? 'justify-end' : isSeller ? 'justify-start' : 'justify-center'}`}>
                          {msg.from === 'system' ? (
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold italic bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
                              {msg.text}
                            </span>
                          ) : (
                            <div className={`max-w-[72%] ${isBuyer ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                              <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 px-1">
                                {msg.senderName || (isBuyer ? 'Buyer' : 'Seller')} &bull; {msg.time || ''}
                              </span>
                              <div className={`px-3 py-2 rounded-2xl text-xs font-semibold ${
                                isBuyer
                                  ? 'bg-indigo-600 text-white rounded-br-sm'
                                  : 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white rounded-bl-sm'
                              }`}>
                                {msg.type === 'offer' ? (
                                  <div>
                                    <span className="text-[10px] font-black uppercase opacity-70 block mb-0.5">💰 Trade Offer</span>
                                    {msg.offerPrice && <span className="font-black">{msg.offerPrice}</span>}
                                    {msg.batchName && <span className="block opacity-75 text-[10px]">{msg.batchName}</span>}
                                  </div>
                                ) : msg.type === 'accepted' ? (
                                  <div>
                                    <span className="text-[10px] font-black uppercase opacity-70 block mb-0.5">✅ Accepted</span>
                                    {msg.offerPrice && <span className="font-black">{msg.offerPrice}</span>}
                                  </div>
                                ) : (
                                  msg.text
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Admin Read-Only Notice */}
                  <div className="px-6 py-3 border-t border-slate-200 dark:border-white/10">
                    <p className="text-[10px] text-center text-slate-400 dark:text-zinc-500 font-semibold">
                      👁 Admin view — read-only. Use Support Desk to send messages.
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-slate-400 dark:text-zinc-500 text-sm font-semibold">Select a conversation to view</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
