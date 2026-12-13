/**
 * Filters out routine mobile scan logs ("inspection", "Guest Scan Report", "AI Scan Report Saved")
 * so the Admin bell & audit feed highlight actionable business events:
 * Payments, Disputes, Support Desk tickets, Trade Conversations, Refunds, and System/Block alerts.
 */
export function isImportantAdminNotification(n) {
  if (!n) return false;
  const type = String(n.type || '').toLowerCase();
  const notifId = String(n.notificationId || n.id || '').toLowerCase();
  const title = String(n.title || '').toLowerCase();
  const msg = String(n.message || n.body || '').toLowerCase();

  if (
    type === 'scan_credit' ||
    type === 'recharge' ||
    notifId.startsWith('payment-pay-') && (msg.includes('scan_credit') || msg.includes('scan_pack') || msg.includes('gold_plan') || msg.includes('diamond_plan') || title.includes('recharge'))
  ) {
    return false;
  }

  if (
    (type === 'payment_recorded' || type === 'payment') &&
    (msg.includes('"paymenttype":"scan_credit"') ||
     msg.includes('"paymenttype":"subscription"') ||
     msg.includes('"rechargecategory"') ||
     title.includes('recharge') ||
     title.includes('subscription'))
  ) {
    return false;
  }

  if (
    type === 'payment_recorded' ||
    type === 'payment'
  ) {
    return true;
  }

  if (type === 'inspection') return false;
  if (notifId.startsWith('scan-')) return false;
  if (title.includes('scan report') || title.includes('new coconut scan')) return false;
  if (msg.includes('ai scan report') && !msg.includes('override') && !msg.includes('dispute')) {
    return false;
  }
  return true;
}

export function resolveNotificationRoute(n) {
  const text = `${n?.category || ''} ${n?.type || ''} ${n?.title || ''} ${n?.body || n?.message || ''}`.toLowerCase();
  if (text.includes('dispute') || text.includes('escalation')) return '/admin/disputes';
  if (text.includes('support') || text.includes('ticket') || text.includes('bug')) return '/admin/support';
  if (text.includes('conversation') || text.includes('chat') || text.includes('message')) return '/admin/conversations';
  if (
    text.includes('scan_credit') ||
    text.includes('scan_pack') ||
    text.includes('scan pack') ||
    text.includes('recharge') ||
    text.includes('gold plan') ||
    text.includes('diamond plan')
  ) {
    return '/admin/recharges';
  }
  if (
    text.includes('pay') ||
    text.includes('refund') ||
    text.includes('escrow') ||
    text.includes('subscription') ||
    text.includes('payout') ||
    text.includes('₹')
  ) {
    return '/admin/payments';
  }
  if (text.includes('override')) return '/admin/quality';
  if (text.includes('block') || text.includes('user')) return '/admin/directory';
  if (text.includes('trade') || text.includes('batch')) return '/admin/trade';
  return null;
}
