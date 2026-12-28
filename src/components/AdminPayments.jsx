import { useState, useEffect, useRef } from 'react';
import { Search, Download, CheckCircle2, Clock, RefreshCw, Loader2, RotateCcw, CreditCard, ShieldCheck, SendHorizontal, Zap, AlertCircle } from 'lucide-react';
import { useToast } from '../context/toastContextValue';
import { awsService } from '../services/awsService';
import { calculateFees, initiatePhonePeRefund, createSellerPayout, isPhonePeGatewayConfigured } from '../services/phonepeService';
import { syncWeeklySalesSummary } from '../utils/weeklySalesStats';
const ESCROW_HOLD_DAYS = 7;
const ESCROW_HOLD_MS = ESCROW_HOLD_DAYS * 24 * 60 * 60 * 1000;

function getEscrowHoldStatus(payment) {
  if (payment.status !== 'held') {
    return { isHeld: false, status: payment.status };
  }
  const startTimestamp = payment.heldAt || payment.createdAt || payment.updatedAt;
  if (!startTimestamp) {
    return {
      isHeld: true,
      daysRemaining: 0,
      hoursRemaining: 0,
      isMatured: true,
      progressPercent: 100,
      elapsedDays: ESCROW_HOLD_DAYS,
    };
  }
  const startTime = new Date(startTimestamp).getTime();
  const elapsedMs = Math.max(0, Date.now() - startTime);
  const remainingMs = ESCROW_HOLD_MS - elapsedMs;

  if (remainingMs <= 0) {
    return {
      isHeld: true,
      daysRemaining: 0,
      hoursRemaining: 0,
      isMatured: true,
      progressPercent: 100,
      maturedDate: new Date(startTime + ESCROW_HOLD_MS),
      elapsedDays: ESCROW_HOLD_DAYS,
    };
  }

  const daysRemaining = Math.floor(remainingMs / (24 * 3600 * 1000));
  const hoursRemaining = Math.floor((remainingMs % (24 * 3600 * 1000)) / (3600 * 1000));
  const elapsedDays = Math.floor(elapsedMs / (24 * 3600 * 1000));
  const progressPercent = Math.min(99, Math.max(1, Math.round((elapsedMs / ESCROW_HOLD_MS) * 100)));

  return {
    isHeld: true,
    daysRemaining,
    hoursRemaining,
    isMatured: false,
    progressPercent,
    releaseEligibleDate: new Date(startTime + ESCROW_HOLD_MS),
    elapsedDays,
  };
}

export default function AdminPayments() {
  const { addToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [, setFetchError] = useState(false);
  const [search, setSearch]     = useState('');
  const [activeTab, setActiveTab] = useState('all'); // all, escrow, subscriptions, refunds, payouts
  const tradesRef = useRef([]);

  const loadPaymentData = async () => {
    try {
      // Primary: real EscrowPayments + Trades + Scan/Subscription Recharge Notifications from AWS
      const [escrowData, tradeData, notifData] = await Promise.all([
        awsService.fetchEscrowPayments(),
        awsService.fetchTrades().catch(() => []),
        awsService.fetchNotifications().catch(() => []),
      ]);
      const escrow = Array.isArray(escrowData) ? escrowData : [];
      tradesRef.current = Array.isArray(tradeData) ? tradeData : [];

      // Parse live PhonePe recharge & plan checkout notifications (₹0.59 packs, Gold ₹499, Diamond ₹1,499, failed/cancelled attempts)
      const rechargeNotifs = [];
      for (const n of notifData || []) {
        const rawMsg = n.message || '';
        if (!rawMsg.trim().startsWith('{')) continue;
        try {
          const parsed = JSON.parse(rawMsg);
          const pType = String(parsed.paymentType || '').toLowerCase();
          const st = String(parsed.status || 'completed').toLowerCase();
          const isFailedEntry = st === 'failed' || st === 'cancelled' || st === 'declined' || Boolean(parsed.failureReason);
          if (pType !== 'scan_credit' && pType !== 'subscription' && pType !== 'trade' && !parsed.rechargeCategory && !isFailedEntry) continue;
          const id = parsed.paymentId || n.notificationId || n.id;
          rechargeNotifs.push({
            id,
            paymentId: id,
            tradeId: parsed.subscriptionPlan ? `PLAN-${String(parsed.subscriptionPlan).toUpperCase()}` : parsed.scansAdded ? `PACK-${parsed.scansAdded}SC` : (parsed.tradeId || 'UPI-ORDER'),
            type: pType || (parsed.subscriptionPlan ? 'subscription' : 'scan_credit'),
            status: st,
            failureReason: parsed.failureReason || '',
            amount: Number(parsed.amount || 0),
            platformFee: 0,
            netSellerAmount: isFailedEntry ? 0 : Number(parsed.amount || 0),
            buyerId: parsed.buyerId || n.userId || '—',
            sellerId: parsed.description || (parsed.subscriptionPlan ? `${parsed.subscriptionPlan} plan` : 'Scan Pack'),
            userRole: parsed.userRole || 'user',
            userName: parsed.userName || parsed.userEmail || 'App User',
            subscriptionPlan: parsed.subscriptionPlan || '',
            razorpayPaymentId: parsed.gatewayRef || parsed.razorpayPaymentId || 'PhonePe UPI',
            createdAt: n.createdAt,
          });
        } catch { /* ignore non-JSON notification */ }
      }

      // Secondary: pull UserProfiles to surface paid subscription payments if not already in Notification ledger
      // Exclude free 'demo' / ₹0 placeholder rows so Admin ledger stays clean and real
      let subRecords = [];
      try {
        const users = await awsService.fetchUsers();
        subRecords = (users || [])
          .filter(u => {
            const plan = String(u.subscriptionPlan || '').toLowerCase();
            return (plan === 'gold' || plan === 'diamond' || plan === 'platinum' || plan === 'enterprise' || Number(u.subscriptionAmount || 0) > 0);
          })
          .map(u => {
            const plan = String(u.subscriptionPlan || '').toLowerCase();
            const amt = Number(u.subscriptionAmount) || (plan === 'diamond' ? 1499 : plan === 'gold' ? 499 : 0);
            return {
              id:              u.subscriptionGrantId || `sub_${u.id}`,
              paymentId:       u.subscriptionPaymentId || u.subscriptionGrantId || `sub_${u.id}`,
              tradeId:         plan ? `PLAN-${plan.toUpperCase()}` : null,
              type:            'subscription',
              status:          u.subscriptionStatus || 'subscribed',
              amount:          amt,
              platformFee:     0,
              netSellerAmount: amt,
              buyerId:         u.role === 'buyer' || u.role === 'both' ? (u.name || u.userId || u.id) : null,
              sellerId:        u.role === 'seller' ? (u.name || u.userId || u.id) : null,
              userRole:        u.role || 'user',
              userName:        u.name || u.email || u.id,
              subscriptionPlan: u.subscriptionPlan || 'Premium',
              razorpayPaymentId: u.subscriptionPaymentId || u.razorpayPaymentId || null,
              createdAt:       u.subscriptionStartAt || u.subscriptionStartDate || u.createdAt,
            };
          });
      } catch (subErr) {
        console.warn('[AdminPayments] Could not load subscription users:', subErr);
      }

      // Merge: escrow + recharge notifications + subscriptions (deduplicate by id/paymentId)
      const merged = [...escrow];
      for (const r of [...rechargeNotifs, ...subRecords]) {
        if (!merged.find(e => e.id === r.id || (r.razorpayPaymentId && e.razorpayPaymentId === r.razorpayPaymentId))) {
          merged.push(r);
        }
      }
      setPayments(merged);
      setFetchError(false);
      syncWeeklySalesSummary({ trades: tradesRef.current, payments: merged });
    } catch (e) {
      console.error('AdminPayments fetch error:', e);
      setPayments([]);
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = () => {
    setLoading(true);
    setFetchError(false);
    return loadPaymentData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadPaymentData();
    })();

    // AppSync GraphQL WebSocket Subscription (Zero-Polling for Escrow updates)
    const sub = awsService.subscribeToEscrowPayments(
      (escrowItems) => {
        if (escrowItems && escrowItems.length > 0) {
          setPayments(prev => {
            // Retain recharge & subscription records while updating live escrow records
            const nonEscrow = prev.filter(p => p.type === 'subscription' || p.type === 'scan_credit');
            const merged = [...escrowItems, ...nonEscrow];
            syncWeeklySalesSummary({ trades: tradesRef.current, payments: merged });
            return merged;
          });
        }
        setLoading(false);
      },
      (err) => {
        console.warn('[AdminPayments] Real-time escrow subscription notice:', err);
      }
    );

    return () => {
      if (sub && typeof sub.unsubscribe === 'function') {
        sub.unsubscribe();
      }
    };
  }, []);

  const isFailureStatus = (st) => {
    const s = String(st || '').toLowerCase();
    return s === 'failed' || s === 'cancelled' || s === 'declined' || s === 'payment_error';
  };
  const failedPayments = payments.filter(p => isFailureStatus(p.status));
  const successfulPayments = payments.filter(p => !isFailureStatus(p.status));

  // Summary stats (exclude failed/cancelled checkout attempts from revenue volume & platform fees)
  const totalVolume    = successfulPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const totalEscrow    = successfulPayments.filter(p => p.status === 'held').reduce((s, p) => s + (p.amount || 0), 0);
  const maturedEscrow  = successfulPayments.filter(p => p.status === 'held' && getEscrowHoldStatus(p).isMatured);
  const maturedEscrowTotal = maturedEscrow.reduce((s, p) => s + (p.amount || 0), 0);
  const platformFees   = successfulPayments.reduce((s, p) => s + (p.platformFee || calculateFees(p.amount || 0).platformFee), 0);

  const handleRelease = async (payment) => {
    const hold = getEscrowHoldStatus(payment);
    if (!hold.isMatured) {
      const confirmEarly = window.confirm(
        `⚠️ 7-Day Holding Window Active!\n\nThis coconut lot escrow has ${hold.daysRemaining} days and ${hold.hoursRemaining} hours remaining in the buyer's 7-day inspection window.\n\nReleasing now bypasses the 7-day holding protection. Are you sure you want to release ₹${(payment.netSellerAmount || calculateFees(payment.amount || 0).netSellerAmount).toLocaleString('en-IN')} to the seller?`
      );
      if (!confirmEarly) return;
    }

    try {
      await awsService.updateEscrowStatus(payment.id, 'released');
      setPayments(prev => prev.map(p => p.id === payment.id ? { ...p, status: 'released' } : p));
      addToast('success', `Payment ₹${payment.amount?.toLocaleString('en-IN')} released to seller via PhonePe Escrow!`);
    } catch (err) {
      console.error('[AdminPayments] Release failed:', err);
      addToast('error', `Failed to release payment ₹${payment.amount?.toLocaleString('en-IN')}. Please try again.`);
    }
  };

  const handleRefund = async (payment) => {
    if (!window.confirm(`Refund ₹${payment.amount?.toLocaleString('en-IN')} via PhonePe UPI to buyer? This cannot be undone.`)) return;
    try {
      const result = await initiatePhonePeRefund(payment.gatewayRef || payment.razorpayPaymentId || payment.paymentId, (payment.amount || 0) * 100);
      await awsService.markEscrowRefunded(payment.id, result.refundId);
      setPayments(prev => prev.map(p => p.id === payment.id ? { ...p, status: 'refunded', refundId: result.refundId } : p));
      addToast('success', `Refund of ₹${payment.amount?.toLocaleString('en-IN')} initiated! Refund ID: ${result.refundId}`);
    } catch (err) {
      console.error('[AdminPayments] Refund failed:', err);
      addToast('error', err?.message || `Refund of ₹${payment.amount?.toLocaleString('en-IN')} failed. Please try again.`);
    }
  };

  const handleTriggerPayout = async (payment) => {
    try {
      let accountNumber = payment?.bankAccount || payment?.accountNumber;
      let ifsc = payment?.ifsc || payment?.bankIfsc;
      if ((!accountNumber || !ifsc) && payment?.sellerId) {
        const users = await awsService.fetchUsers().catch(() => []);
        const seller = (users || []).find(u => u.userId === payment.sellerId || u.id === payment.sellerId);
        accountNumber = accountNumber || seller?.bankAccount;
        ifsc = ifsc || seller?.ifscCode;
      }
      if (!accountNumber || !ifsc) {
        addToast('error', 'Seller bank account / IFSC missing in profile. Ask seller to complete UPI/Bank Setup.');
        return;
      }

      const payoutPaise = Math.round(Number(payment.netSellerAmount || payment.amount || 0) * 100);
      const res = await createSellerPayout({
        accountNumber,
        ifsc,
        name: payment.sellerId,
        amountPaise: payoutPaise,
        sellerId: payment.sellerId,
      });
      await awsService.recordPayout(payment.sellerId, Number(payment.netSellerAmount || payment.amount || 0), res.payoutId);
      setPayments(prev => prev.map(p => p.id === payment.id ? { ...p, status: 'payout_sent', payoutId: res.payoutId } : p));
      addToast('success', `Bank Payout initiated via PhonePe / IMPS! Payout ID: ${res.payoutId}`);
    } catch (err) {
      addToast('error', err?.message || 'Payout trigger failed.');
    }
  };

  const escapeCsvCell = (val) => {
    const raw = String(val ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };

  const handleExport = () => {
    const csv = [
      ['Payment ID', 'Trade ID', 'Type', 'Buyer', 'Seller', 'Amount', 'Platform Fee', 'Net Seller', 'Gateway Ref', 'Status', 'Date'],
      ...payments.map(p => [
        p.paymentId || p.id,
        p.tradeId || '—',
        p.type || 'escrow',
        p.buyerId || '—',
        p.sellerId || '—',
        p.amount || 0,
        p.platformFee || calculateFees(p.amount || 0).platformFee,
        p.netSellerAmount || calculateFees(p.amount || 0).netSellerAmount,
        p.gatewayRef || p.razorpayPaymentId || '—',
        p.status || 'initiated',
        p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '',
      ])
    ].map(r => r.map(escapeCsvCell).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `pooja-scans-escrow-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addToast('success', 'Payments & Escrow CSV exported!');
  };

  const filtered = payments.filter(p => {
    const matchSearch = !search ||
      (p.paymentId || p.id)?.toLowerCase().includes(search.toLowerCase()) ||
      p.tradeId?.toLowerCase().includes(search.toLowerCase()) ||
      p.buyerId?.toLowerCase().includes(search.toLowerCase()) ||
      p.sellerId?.toLowerCase().includes(search.toLowerCase());

    if (!matchSearch) return false;

    if (activeTab === 'escrow') return !isFailureStatus(p.status) && (p.type === 'escrow' || p.status === 'held');
    if (activeTab === 'matured') return p.status === 'held' && getEscrowHoldStatus(p).isMatured;
    if (activeTab === 'recharged')
      return !isFailureStatus(p.status) && (p.type === 'scan_credit' || p.type === 'subscription' || p.status === 'subscribed' ||
             p.type === 'buyer_subscription' || p.type === 'seller_subscription');
    if (activeTab === 'subscriptions')
      // Both seller premium AND buyer plan subscriptions (completed only)
      return !isFailureStatus(p.status) && (p.type === 'subscription' || p.status === 'subscribed' ||
             p.type === 'buyer_subscription' || p.type === 'seller_subscription');
    if (activeTab === 'failed') return isFailureStatus(p.status);
    if (activeTab === 'refunds') return p.type === 'refund' || p.status === 'disputed' || p.status === 'refunded';
    if (activeTab === 'payouts') return p.type === 'payout' || p.status === 'released' || p.status === 'payout_sent';
    return true;
  });

  const STATUS_BADGE = {
    initiated:   'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-400/10',
    completed:   'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15',
    held:        'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-400/10',
    released:    'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-400/10',
    subscribed:  'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-400/10',
    refunded:    'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-400/10',
    disputed:    'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-400/10',
    failed:      'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30',
    cancelled:   'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30',
    declined:    'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30',
    payout_sent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-400/10',
  };

  return (
    <div className="p-8 space-y-8 bg-slate-50/30 dark:bg-transparent min-h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">Payments &amp; Escrow Hub</h2>
            <span className={`px-2.5 py-1 font-bold text-[10px] uppercase tracking-wider rounded-lg border ${
              isPhonePeGatewayConfigured()
                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
            }`}>
              {isPhonePeGatewayConfigured() ? 'PhonePe UPI Active' : 'PhonePe KYC Pending'}
            </span>
          </div>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide">
            Buying Lots, Escrow, Subscriptions, Buyer Refunds & Seller Payouts — {payments.length} ledger entries
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchPayments}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl text-slate-700 dark:text-zinc-300 text-xs font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-white/10 transition-all shadow-sm"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Ledger
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {[
          { label: 'Total Volume Handled', val: `₹${totalVolume.toLocaleString('en-IN')}`, sub: 'Across buying, escrow & subs', icon: CreditCard },
          { label: 'Secured in 7-Day Escrow', val: `₹${totalEscrow.toLocaleString('en-IN')}`, sub: `${payments.filter(p => p.status === 'held').length} trades in holding window`, icon: ShieldCheck },
          { label: 'Matured Escrow (7+ Days)', val: `₹${maturedEscrowTotal.toLocaleString('en-IN')}`, sub: `${maturedEscrow.length} lots ready for release`, isEmerald: true, icon: CheckCircle2 },
          { label: 'Platform Revenue (2%)', val: `₹${platformFees.toLocaleString('en-IN')}`, sub: 'Pooja Scans AI net earnings', isIndigo: true, icon: Zap },
        ].map((c, i) => {
          const IconComp = c.icon;
          return (
            <div
              key={i}
              className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm dark:shadow-none relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-slate-500 dark:text-zinc-400 text-[10px] font-extrabold uppercase tracking-widest">{c.label}</p>
                <IconComp size={18} className={c.isEmerald ? 'text-emerald-500' : c.isIndigo ? 'text-indigo-500' : 'text-slate-400'} />
              </div>
              <p className={`${c.isEmerald ? 'text-emerald-600 dark:text-emerald-400' : c.isIndigo ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'} text-3xl font-black tracking-tight leading-none mb-2`}>
                {loading ? <Loader2 size={24} className="animate-spin text-slate-400" /> : c.val}
              </p>
              <p className="text-slate-400 dark:text-zinc-500 text-[11px] font-medium leading-none">{c.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/5 rounded-2xl shadow-sm dark:shadow-none overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50 dark:bg-transparent">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'All Transactions' },
              { id: 'escrow', label: 'Escrow & Buying Lots' },
              { id: 'matured', label: `Eligible for Release (7+ Days)${maturedEscrow.length > 0 ? ` (${maturedEscrow.length})` : ''}` },
              { id: 'subscriptions', label: 'Subscriptions' },
              { id: 'recharged', label: 'Recharged' },
              { id: 'failed', label: `Failed / Cancelled${failedPayments.length > 0 ? ` (${failedPayments.length})` : ''}` },
              { id: 'refunds', label: 'Refunds & Disputes' },
              { id: 'payouts', label: 'Seller Bank Payouts' },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold tracking-wide transition-all whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-200/60 dark:hover:bg-white/5'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" size={15} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Payment / Trade / User ID..."
              className="pl-9 pr-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full md:w-64 font-medium"
            />
          </div>
        </div>

        {/* Ledger Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5 text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-extrabold">
                <th className="p-4">Payment ID / Date</th>
                <th className="p-4">Trade / Type</th>
                <th className="p-4">Buyer / Seller</th>
                <th className="p-4">Amount</th>
                <th className="p-4">2% Platform Fee</th>
                <th className="p-4">Net Seller</th>
                <th className="p-4">Gateway Ref</th>
                <th className="p-4 text-right">Status &amp; Actions</th>
              </tr>
            </thead>
            {loading ? (
              <tbody>
                {[1, 2, 3, 4].map(i => (
                  <tr key={i} className="border-b border-slate-100 dark:border-white/5">
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-3.5 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" style={{ width: `${40 + Math.random() * 40}%` }} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <p className="text-slate-400 dark:text-zinc-500 text-xs font-bold uppercase tracking-widest">No matching transactions found.</p>
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {filtered.map((p, i) => {
                  const fees = calculateFees(p.amount || 0);
                  const hold = getEscrowHoldStatus(p);
                  return (
                    <tr key={i} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <p className="text-slate-900 dark:text-white font-bold text-xs font-mono">{p.paymentId || p.id}</p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] mt-0.5 font-medium">
                          {p.createdAt ? new Date(p.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-800 dark:text-zinc-200 text-xs font-bold">{p.tradeId || '—'}</p>
                        <span className="inline-block mt-0.5 text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                          {p.type || 'Escrow Trade'}
                        </span>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-700 dark:text-zinc-300 text-xs font-medium truncate max-w-[140px]">{p.buyerId || 'Buyer'}</p>
                        <p className="text-slate-400 dark:text-zinc-500 text-[10px] truncate max-w-[140px]">➔ {p.sellerId || 'Seller'}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-900 dark:text-white font-black text-sm">₹{(p.amount || 0).toLocaleString('en-IN')}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-amber-600 dark:text-amber-400 text-xs font-bold">
                          ₹{(p.platformFee || fees.platformFee).toLocaleString('en-IN')}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                          ₹{(p.netSellerAmount || fees.netSellerAmount).toLocaleString('en-IN')}
                        </p>
                      </td>
                      <td className="p-4">
                        <p className="text-slate-500 dark:text-zinc-400 text-[11px] font-mono">
                          {p.razorpayPaymentId ? p.razorpayPaymentId : '—'}
                        </p>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          {p.status === 'held' ? (
                            hold.isMatured ? (
                              <div className="flex flex-col items-end gap-0.5">
                                <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-400/15 border border-emerald-300 dark:border-emerald-500/30 shadow-sm animate-pulse">
                                  <ShieldCheck size={11} className="text-emerald-600 dark:text-emerald-400" />
                                  7-DAY HOLD COMPLETE
                                </span>
                                <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
                                  Ready for Release
                                </span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-end gap-1">
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/20">
                                  <Clock size={11} />
                                  {hold.daysRemaining}d {hold.hoursRemaining}h in 7d Hold
                                </span>
                                <div className="w-24 bg-slate-200 dark:bg-white/10 rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${hold.progressPercent}%` }} />
                                </div>
                                <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-semibold">
                                  Day {hold.elapsedDays + 1} of 7 • Grievance Window
                                </span>
                              </div>
                            )
                          ) : (
                            <div className="flex flex-col items-end gap-1">
                              <span className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${STATUS_BADGE[String(p.status || '').toLowerCase()] || STATUS_BADGE.initiated}`}>
                                {isFailureStatus(p.status) ? <AlertCircle size={11} /> : <CheckCircle2 size={11} />}
                                {String(p.status || 'initiated').toUpperCase()}
                              </span>
                              {p.failureReason && (
                                <span className="text-[10px] font-semibold text-rose-500 max-w-[180px] truncate" title={p.failureReason}>
                                  {p.failureReason}
                                </span>
                              )}
                            </div>
                          )}

                          {p.status === 'held' && (
                            <button
                              onClick={() => handleRelease(p)}
                              className={`text-[10px] px-2.5 py-1 text-white rounded-lg font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1 ${
                                hold.isMatured
                                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                                  : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                              }`}
                            >
                              <CheckCircle2 size={11} />
                              {hold.isMatured
                                ? `Release ₹${(p.netSellerAmount || fees.netSellerAmount).toLocaleString('en-IN')}`
                                : `Early Release (${hold.daysRemaining}d left)`}
                            </button>
                          )}

                          {p.status === 'released' && (
                            <div className="flex flex-col gap-1.5 items-end">
                              <button
                                onClick={() => handleTriggerPayout(p)}
                                className="text-[10px] px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1"
                              >
                                <SendHorizontal size={10} /> Send Bank Payout
                              </button>
                              <button
                                onClick={() => {
                                  import('../utils/invoiceGenerator').then(({ generateGSTInvoice }) => {
                                    generateGSTInvoice(p);
                                    addToast('success', 'GST Invoice downloaded successfully!');
                                  });
                                }}
                                className="text-[9px] px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1"
                              >
                                <Download size={10} /> GST Invoice
                              </button>
                            </div>
                          )}

                          {(p.status === 'disputed' || p.status === 'held') && (
                            <button
                              onClick={() => handleRefund(p)}
                              className="text-[10px] px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1"
                            >
                              <RotateCcw size={10} /> PhonePe Refund
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
