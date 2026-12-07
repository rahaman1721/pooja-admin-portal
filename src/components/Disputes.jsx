import { useState, useEffect } from 'react';
import {
  Scale, CheckCircle, Ban, Loader, SendHorizonal,
  IndianRupee, Building2, CreditCard, X, AlertTriangle, CheckCheck,
} from 'lucide-react';
import { awsService } from '../services/awsService';
import { createSellerPayout, initiatePhonePeRefund, calculateFees } from '../services/phonepeService';
import { useToast } from '../context/toastContextValue';

/* ── Payout Confirmation Modal ───────────────────────────────────────────── */
function PayoutModal({ dispute, onConfirm, onCancel, loading }) {
  const tradeAmount = dispute?.tradeAmount || null;
  const { platformFee, gstOnFee, netSellerAmount } = tradeAmount !== null ? calculateFees(tradeAmount) : { platformFee: 0, gstOnFee: 0, netSellerAmount: 0 };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-emerald-50 dark:bg-emerald-500/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-500/10 flex items-center justify-center">
              <SendHorizonal size={16} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-slate-900 dark:text-white font-bold text-sm">Confirm Seller Payout</p>
              <p className="text-slate-500 dark:text-zinc-500 text-xs">via PhonePe / IMPS Payout</p>
            </div>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Breakdown */}
        <div className="px-6 py-5 space-y-4">
          <div className="bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl p-4 space-y-2.5">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500 dark:text-zinc-400 font-medium">Trade Amount</span>
              <span className="text-slate-900 dark:text-white font-bold">{tradeAmount !== null ? `₹${tradeAmount.toLocaleString('en-IN')}` : '—'}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 dark:text-zinc-500">Platform Fee (2%)</span>
              <span className="text-red-500">{tradeAmount !== null ? `− ₹${platformFee.toFixed(2)}` : '—'}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 dark:text-zinc-500">GST on Fee (18%)</span>
              <span className="text-red-500">{tradeAmount !== null ? `− ₹${gstOnFee.toFixed(2)}` : '—'}</span>
            </div>
            <div className="h-px bg-slate-200 dark:bg-white/10" />
            <div className="flex justify-between">
              <span className="text-slate-700 dark:text-zinc-200 font-bold text-sm">Net Seller Payout</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-black text-base">
                {tradeAmount !== null ? `₹${netSellerAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '—'}
              </span>
            </div>
          </div>

          {/* Bank details placeholder */}
          <div className="flex items-center gap-3 p-3 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 rounded-xl">
            <Building2 size={16} className="text-indigo-500 flex-shrink-0" />
            <div>
              <p className="text-indigo-800 dark:text-indigo-300 text-xs font-bold">Bank Transfer (IMPS/NEFT)</p>
              <p className="text-indigo-600 dark:text-indigo-400 text-[11px] mt-0.5">Seller's registered bank account • 1–2 business days</p>
            </div>
          </div>

          <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-400/20 rounded-xl">
            <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-amber-700 dark:text-amber-300 text-[11px] leading-relaxed font-medium">
              This action is irreversible. Funds will be transferred via PhonePe Bank Payout after KYC is active.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-zinc-300 rounded-xl text-sm font-bold transition-all"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
          >
            {loading ? <Loader size={15} className="animate-spin" /> : <CheckCheck size={15} />}
            {loading ? 'Processing...' : 'Confirm Payout'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Refund Confirmation Modal ───────────────────────────────────────────── */
function RefundModal({ dispute, onConfirm, onCancel, loading }) {
  const refundAmount = dispute?.tradeAmount || null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-red-50 dark:bg-red-500/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center">
              <IndianRupee size={16} className="text-red-500" />
            </div>
            <div>
              <p className="text-slate-900 dark:text-white font-bold text-sm">Confirm Buyer Refund</p>
              <p className="text-slate-500 dark:text-zinc-500 text-xs">via PhonePe Refunds API</p>
            </div>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl p-4 text-center">
            <p className="text-slate-500 dark:text-zinc-500 text-xs mb-1 font-medium">Refund Amount</p>
            <p className="text-red-600 dark:text-red-400 font-black text-2xl">{refundAmount !== null ? `₹${refundAmount.toLocaleString('en-IN')}` : '—'}</p>
            <p className="text-slate-400 dark:text-zinc-600 text-xs mt-1">Full trade value returned to buyer</p>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl">
            <CreditCard size={15} className="text-slate-400 flex-shrink-0" />
            <p className="text-slate-600 dark:text-zinc-400 text-xs font-medium">Refunded to original payment method • 5–7 business days</p>
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-zinc-300 rounded-xl text-sm font-bold transition-all"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-600/20"
          >
            {loading ? <Loader size={15} className="animate-spin" /> : <Ban size={15} />}
            {loading ? 'Processing...' : 'Issue Refund'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Disputes Component ─────────────────────────────────────────────── */
export default function Disputes() {
  const { addToast } = useToast();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  // Modal state
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDisputesData = async () => {
    try {
      // Fetch support tickets that are linked to a trade (disputes)
      const tickets = await awsService.fetchSupportTickets();
      const disputeTickets = tickets.filter(t => t.relatedTradeId);

      // Fetch real trade amounts from AppSync for each dispute
      let trades = [];
      try {
        trades = await awsService.fetchTrades();
      } catch (tradeErr) {
        console.warn('[Disputes] Could not fetch trades for enrichment:', tradeErr);
      }

      const tradeMap = {};
      trades.forEach(t => { tradeMap[t.tradeId || t.id] = t; });

      // Enrich: use real totalAmount from the Trade record; fall back to ticket.amount
      const enriched = disputeTickets.map(t => {
        const trade = tradeMap[t.relatedTradeId];
        return {
          ...t,
          tradeAmount: trade?.totalAmount ?? t.amount ?? null,
          razorpayPaymentId: trade?.razorpayPaymentId ?? t.razorpayPaymentId ?? null,
          sellerBankAccount: trade?.sellerBankAccount ?? t.sellerBankAccount ?? null,
          sellerIfsc: trade?.sellerIfsc ?? t.sellerIfsc ?? null,
        };
      });

      setDisputes(enriched);
      if (enriched.length > 0) setSelectedId(enriched[0].ticketId || enriched[0].id);
    } catch (err) {
      console.error('Failed to load disputes', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchDisputesData();
    })();
    return () => { active = false; };
  }, []);


  const selected = disputes.find(d => d.ticketId === selectedId || d.id === selectedId);
  const isResolved = selected && (selected.status === 'resolved' || selected.status === 'closed');

  /* ── Pay Seller flow ── */
  const handlePaySeller = async () => {
    setActionLoading(true);
    try {
      const accountNumber = selected.sellerBankAccount;
      const ifsc = selected.sellerIfsc;
      if (!accountNumber || !ifsc) {
        throw new Error('Seller banking information is missing. Dispute cannot be resolved without valid banking details.');
      }

      const payout = await createSellerPayout({
        accountNumber,
        ifsc,
        name:          selected.sellerName         || 'Seller',
        amount:        (selected.tradeAmount - selected.tradeAmount * 0.0236) * 100, // paise after fees
        sellerId:      selected.sellerId           || selected.userId,
      });

      await awsService.recordPayout(
        selected.sellerId || selected.userId,
        selected.tradeAmount,
        payout.payoutId,
      );
      await awsService.updateSupportTicketStatus(
        selected.id,
        'resolved',
        `Seller paid ₹${selected.tradeAmount?.toLocaleString('en-IN')} via PhonePe Payout. Payout ID: ${payout.payoutId}`,
        0,
      );

      setDisputes(prev => prev.map(d =>
        (d.id === selectedId || d.ticketId === selectedId)
          ? { ...d, status: 'resolved', adminResponse: `Seller payout initiated. ID: ${payout.payoutId}` }
          : d,
      ));
      addToast('success', `Seller payout of ₹${selected.tradeAmount?.toLocaleString('en-IN')} initiated via PhonePe Payout.`);
    } catch (err) {
      console.error('Payout failed', err);
      addToast('error', err?.message || 'Payout failed. Please try again.');
    }
    setActionLoading(false);
    setShowPayoutModal(false);
  };

  /* ── Refund Buyer flow ── */
  const handleRefundBuyer = async () => {
    setActionLoading(true);
    try {
      const gatewayPaymentId = selected.gatewayRef || selected.razorpayPaymentId;
      if (!gatewayPaymentId) {
        throw new Error('No PhonePe / gateway payment ID found on this dispute. Ensure payment was captured before initiating refund.');
      }
      if (!selected.tradeAmount) {
        throw new Error('Trade amount is missing. Cannot calculate refund without a valid trade record.');
      }
      const refund = await initiatePhonePeRefund(
        gatewayPaymentId,
        selected.tradeAmount * 100, // paise
      );

      await awsService.markEscrowRefunded(selected.id, refund.refundId);
      await awsService.updateSupportTicketStatus(
        selected.id,
        'resolved',
        `Buyer refunded ₹${selected.tradeAmount?.toLocaleString('en-IN')}. Refund ID: ${refund.refundId}`,
        selected.tradeAmount || null,
      );

      setDisputes(prev => prev.map(d =>
        (d.id === selectedId || d.ticketId === selectedId)
          ? { ...d, status: 'resolved', adminResponse: `Buyer refund initiated. ID: ${refund.refundId}` }
          : d,
      ));
      addToast('success', `Refund of ₹${selected.tradeAmount?.toLocaleString('en-IN')} initiated for buyer.`);
    } catch (err) {
      console.error('Refund failed', err);
      addToast('error', 'Refund failed. Please try again.');
    }
    setActionLoading(false);
    setShowRefundModal(false);
  };

  if (loading) {
    return <div className="p-6 flex justify-center items-center h-full"><Loader className="animate-spin text-indigo-500" /></div>;
  }

  if (disputes.length === 0) {
    return <div className="p-6 text-slate-500">No active disputes found.</div>;
  }

  return (
    <>
      {/* ── Payout Modal ── */}
      {showPayoutModal && (
        <PayoutModal
          dispute={selected}
          onConfirm={handlePaySeller}
          onCancel={() => setShowPayoutModal(false)}
          loading={actionLoading}
        />
      )}

      {/* ── Refund Modal ── */}
      {showRefundModal && (
        <RefundModal
          dispute={selected}
          onConfirm={handleRefundBuyer}
          onCancel={() => setShowRefundModal(false)}
          loading={actionLoading}
        />
      )}

      <div className="flex h-full gap-4 p-6">
        {/* Dispute List */}
        <div className="w-80 flex-shrink-0 space-y-2 flex flex-col h-full">
          <div className="mb-4">
            <h2 className="text-slate-900 dark:text-white font-bold text-lg flex items-center gap-2">
              <Scale size={18} className="text-indigo-500" /> Dispute Center
            </h2>
            <p className="text-slate-500 dark:text-zinc-500 text-sm mt-0.5">Resolve escrow conflicts with one-tap payouts.</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {disputes.map(dispute => {
              const dispId = dispute.ticketId || dispute.id;
              return (
                <button
                  key={dispId}
                  onClick={() => setSelectedId(dispId)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selectedId === dispId
                      ? 'border-indigo-300 dark:border-white/20 bg-indigo-50 dark:bg-white/10 shadow-sm'
                      : 'border-slate-200 dark:border-white/5 bg-white dark:bg-[#1a1a1a] hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-slate-800 dark:text-white text-sm font-bold font-mono">{dispute.relatedTradeId}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      dispute.status === 'open'
                        ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                        : (dispute.status === 'resolved' || dispute.status === 'closed')
                        ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                        : 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'
                    }`}>
                      {dispute.status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-zinc-300 text-xs font-semibold mb-1">{dispute.subject}</p>
                  <p className="text-slate-500 dark:text-zinc-500 text-xs truncate">{dispute.userName || dispute.userId}</p>
                  {dispute.tradeAmount && (
                    <p className="text-indigo-600 dark:text-indigo-400 text-xs font-bold mt-1.5">
                      ₹{dispute.tradeAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Resolution Panel */}
        {selected && (
          <div className="flex-1 bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 shadow-sm rounded-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-transparent">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-1">{selected.relatedTradeId}</h3>
                  <p className="text-slate-500 dark:text-zinc-400 text-sm">{selected.subject}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 dark:text-zinc-500 text-xs mb-1">Dispute Filed</p>
                  <p className="text-slate-700 dark:text-zinc-300 text-sm font-medium">{new Date(selected.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between p-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl">
                <div className="flex-1 text-center">
                  <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1">Reporter</p>
                  <p className="text-slate-800 dark:text-white font-semibold text-sm">{selected.userName || selected.userId}</p>
                </div>
                {selected.tradeAmount && (
                  <div className="flex-1 text-center border-l border-slate-100 dark:border-white/10">
                    <p className="text-slate-400 dark:text-zinc-500 text-[10px] font-bold uppercase tracking-wider mb-1">Trade Value</p>
                    <p className="text-indigo-600 dark:text-indigo-400 font-black text-sm">₹{selected.tradeAmount.toLocaleString('en-IN')}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Evidence */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-6">
                <h4 className="text-slate-800 dark:text-white font-semibold text-sm mb-2">Claim Description</h4>
                <p className="text-slate-600 dark:text-zinc-400 text-sm leading-relaxed p-4 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
                  "{selected.description}"
                </p>
              </div>
              {selected.evidenceUrls && selected.evidenceUrls.length > 0 && (
                <>
                  <h4 className="text-slate-800 dark:text-white font-semibold text-sm mb-4">Photographic Evidence</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-64">
                    {selected.evidenceUrls.map((url, i) => (
                      <div key={i} className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 group">
                        <img src={url} alt={`Evidence ${i}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Admin Ruling Footer */}
            <div className="p-6 border-t border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-black/20">
              <p className="text-slate-500 dark:text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-4 text-center">Admin Ruling Decision</p>

              {isResolved ? (
                <div className="flex flex-col items-center justify-center py-2">
                  <CheckCircle size={24} className="text-green-500 mb-2" />
                  <p className="text-slate-800 dark:text-white font-bold">Dispute Closed</p>
                  <p className="text-slate-500 dark:text-zinc-400 text-sm mt-1 text-center">
                    {selected.adminResponse}
                  </p>
                </div>
              ) : (
                <div className="flex gap-4">
                  {/* Refund Buyer */}
                  <button
                    onClick={() => setShowRefundModal(true)}
                    className="flex-1 bg-white dark:bg-[#1a1a1a] border-2 border-red-200 dark:border-red-500/20 hover:border-red-400 dark:hover:border-red-500 text-red-600 dark:text-red-400 py-3 rounded-xl font-bold flex flex-col items-center justify-center gap-1 transition-all"
                  >
                    <span className="flex items-center gap-2"><Ban size={16} /> Refund Buyer</span>
                    <span className="text-[10px] font-normal opacity-70">PhonePe Refund API</span>
                  </button>

                  {/* Pay Seller */}
                  <button
                    onClick={() => setShowPayoutModal(true)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold flex flex-col items-center justify-center gap-1 transition-all shadow-md shadow-emerald-600/20"
                  >
                    <span className="flex items-center gap-2"><SendHorizonal size={16} /> Pay Seller</span>
                    <span className="text-[10px] font-normal text-emerald-200">PhonePe Payout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
