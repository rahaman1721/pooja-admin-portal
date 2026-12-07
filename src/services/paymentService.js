/**
 * paymentService.js
 * Central PhonePe Business / UPI payment recording service for Pooja Scans AI.
 *
 * ALL PhonePe payments (trades, subscriptions, refunds) must call
 * recordPaymentToAdmin() on success so the admin panel can see them.
 *
 * Storage:
 *   ps_admin_payments        — unified list (all types)
 *   ps_admin_subscriptions   — subscription-only
 *   ps_admin_trade_payments  — trade/lot-only
 *   ps_admin_refunds         — refunds-only
 *
 * Events dispatched:
 *   ps:paymentRecorded  — fired after every successful record
 */

function appendToStorage(key, record) {
    try {
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.unshift(record); // newest first
        localStorage.setItem(key, JSON.stringify(existing.slice(0, 500)));
    } catch (err) {
        console.warn('Payment storage write warning:', err);
    }
}

/**
 * Record a completed PhonePe / UPI payment to all admin stores.
 *
 * @param {Object} p
 * @param {'trade'|'subscription'|'refund'} p.type
 * @param {number} p.amount           — Amount in INR
 * @param {string} p.userId           — Payer's user ID
 * @param {string} p.userName         — Payer's display name
 * @param {string} [p.userEmail]
 * @param {string} [p.razorpayPaymentId]
 * @param {string} [p.razorpayOrderId]
 * @param {string} [p.description]
 * @param {Object} [p.meta]           — Extra type-specific fields
 * @returns {Object} saved record
 */
export function recordPaymentToAdmin({
    type,
    amount,
    userId,
    userName,
    userEmail,
    razorpayPaymentId,
    razorpayOrderId,
    description,
    meta = {},
}) {
    const platformFee = Math.round(amount * 0.02 * 100) / 100;
    const netSellerAmount = Math.round((amount - platformFee) * 100) / 100;

    const record = {
        id: `PAY-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        type,                   // 'trade' | 'subscription' | 'refund'
        amount: Number(amount),
        platformFee,
        netSellerAmount,
        userId,
        userName,
        userEmail: userEmail || '',
        razorpayPaymentId: razorpayPaymentId || null,
        razorpayOrderId: razorpayOrderId || null,
        description: description || '',
        status: 'completed',
        createdAt: new Date().toISOString(),
        ...meta,
    };

    // Unified list — admin "All" tab
    appendToStorage('ps_admin_payments', record);

    // Type-specific stores
    if (type === 'subscription') {
        appendToStorage('ps_admin_subscriptions', record);
    } else if (type === 'trade') {
        appendToStorage('ps_admin_trade_payments', record);
    } else if (type === 'refund') {
        appendToStorage('ps_admin_refunds', record);
    }

    // Let admin panel & any listener refresh
    window.dispatchEvent(new CustomEvent('ps:paymentRecorded', { detail: record }));

    return record;
}

/**
 * Record a refund/return to admin stores.
 */
export function recordRefundToAdmin({
    originalPaymentId,
    refundId,
    amount,
    userId,
    userName,
    reason,
}) {
    return recordPaymentToAdmin({
        type: 'refund',
        amount: Number(amount),
        userId,
        userName,
        description: reason || 'Buyer refund request',
        meta: {
            originalPaymentId,
            razorpayRefundId: refundId,
            status: 'refund_initiated',
        },
    });
}

/**
 * Load all admin payments from localStorage.
 * @param {'all'|'trade'|'subscription'|'refund'} [type]
 */
export function loadAdminPayments(type = 'all') {
    try {
        const all = JSON.parse(localStorage.getItem('ps_admin_payments') || '[]');
        if (type === 'all') return all;
        return all.filter(p => p.type === type);
    } catch {
        return [];
    }
}

export function loadAdminSubscriptions() {
    return loadAdminPayments('subscription');
}
