/**
 * paymentStats.js — Merges live AWS DynamoDB payment notifications and EscrowPayment
 * records into a single deduplicated chronological payment ledger (zero mock data).
 */
export function extractLivePayments({ escrowPayments = [], notifications = [] } = {}) {
  const byId = new Map();

  for (const n of notifications || []) {
    const rawMsg = String(n?.message || '').trim();
    if (!rawMsg.startsWith('{')) continue;
    try {
      const parsed = JSON.parse(rawMsg);
      const pType = String(parsed.paymentType || parsed.type || '').toLowerCase();
      if (
        pType === 'scan_credit' ||
        pType === 'subscription' ||
        parsed.rechargeCategory ||
        parsed.planName ||
        parsed.razorpayPaymentId
      ) {
        const st = String(parsed.status || 'completed').toLowerCase();
        if (st === 'failed' || st === 'cancelled' || st === 'declined' || st === 'payment_error') continue;
        const amt = Math.max(0, Number(parsed.amount || 0));
        if (amt <= 0) continue;
        const id = String(parsed.paymentId || parsed.razorpayPaymentId || n.notificationId || n.id || '').trim();
        if (!id || byId.has(id)) continue;
        byId.set(id, {
          id,
          amount: amt,
          paymentType: pType || (parsed.subscriptionPlan ? 'subscription' : 'scan_credit'),
          subscriptionPlan: String(parsed.subscriptionPlan || parsed.planName || '').toLowerCase(),
          rechargeCategory: String(parsed.rechargeCategory || '').toLowerCase(),
          createdAt: parsed.createdAt || n.createdAt || null,
          source: 'notification',
        });
      }
    } catch {
      // Ignore non-JSON system notifications
    }
  }

  for (const p of escrowPayments || []) {
    const st = String(p?.status || '').toLowerCase();
    if (st === 'failed' || st === 'cancelled' || st === 'declined') continue;
    const id = String(p?.paymentId || p?.id || '').trim();
    if (!id || byId.has(id)) continue;
    const amt = Math.max(0, Number(p?.amount || 0));
    if (amt <= 0) continue;
    const pType = String(p?.paymentType || '').toLowerCase();
    byId.set(id, {
      id,
      amount: amt,
      paymentType: pType || 'escrow',
      subscriptionPlan: String(p?.subscriptionPlan || '').toLowerCase(),
      rechargeCategory: String(p?.rechargeCategory || '').toLowerCase(),
      createdAt: p?.createdAt || p?.paidAt || null,
      source: 'escrow',
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

export function classifyPaymentBucket(payment) {
  const cat = String(payment?.rechargeCategory || '').toLowerCase();
  const plan = String(payment?.subscriptionPlan || '').toLowerCase();
  const pType = String(payment?.paymentType || '').toLowerCase();

  if (plan.includes('diamond') || cat.includes('diamond')) return 'diamond';
  if (plan.includes('gold') || cat.includes('gold') || pType === 'subscription') return 'gold';
  if (pType === 'scan_credit' || cat.includes('scan_pack')) return 'scan_pack';
  return 'escrow';
}
