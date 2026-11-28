/**
 * Razorpay Payment Service for Pooja Scans AI
 * Handles UPI, Card, NetBanking via Razorpay Checkout
 *
 * Refunds & Payouts: Routed through AWS Lambda (api.poojascans.com)
 * which calls Razorpay server-side with your secret key.
 *
 * Setup:
 *  - Add VITE_RAZORPAY_KEY_ID to .env
 *  - Add VITE_API_BASE_URL to .env  (e.g. https://api.poojascans.com)
 */

const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_Td3tHvpqcLug8C';
const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

// ── Auth helper ────────────────────────────────────────────────────────────────
async function getIdToken() {
  try {
    const { fetchAuthSession } = await import('aws-amplify/auth');
    const session = await fetchAuthSession();
    return session?.tokens?.idToken?.toString() || null;
  } catch {
    return null;
  }
}

// ── Script loader ──────────────────────────────────────────────────────────────
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Open Razorpay Checkout for Escrow Payment
 */
export async function openRazorpayCheckout({
  amount, tradeId, buyerName, buyerEmail, buyerPhone, description, onSuccess, onFailure,
}) {
  const loaded = await loadRazorpayScript();
  if (!loaded) { onFailure?.('Razorpay SDK load failed. Check your internet connection.'); return; }

  const options = {
    key: RAZORPAY_KEY_ID,
    amount: Math.round(amount * 100),
    currency: 'INR',
    name: 'Pooja Scans AI',
    description: description || `Escrow Payment for Trade ${tradeId}`,
    image: './logo192.png',
    receipt: `receipt_${tradeId}`,
    notes: { tradeId, platform: 'Pooja Scans AI' },
    prefill: { name: buyerName || '', email: buyerEmail || '', contact: buyerPhone || '' },
    theme: { color: '#16A34A' },
    modal: { ondismiss: () => onFailure?.('Payment cancelled by user.') },
    handler: function (response) {
      onSuccess?.({
        razorpayPaymentId: response.razorpay_payment_id,
        razorpayOrderId: response.razorpay_order_id,
        razorpaySignature: response.razorpay_signature,
      });
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on('payment.failed', (response) => onFailure?.(response.error?.description || 'Payment failed'));
  rzp.open();
}

/**
 * Format amount from paise to INR display
 */
export function formatINR(amountInPaise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amountInPaise / 100);
}

/**
 * Calculate platform fee (2%) and GST (18% on fee)
 */
export function calculateFees(totalAmount) {
  const platformFee = totalAmount * 0.02;
  const gstOnFee = platformFee * 0.18;
  const netSellerAmount = totalAmount - platformFee - gstOnFee;
  return {
    platformFee: Math.round(platformFee * 100) / 100,
    gstOnFee: Math.round(gstOnFee * 100) / 100,
    netSellerAmount: Math.round(netSellerAmount * 100) / 100,
  };
}

/**
 * Initiate a Razorpay Refund via AWS Lambda backend
 * POST /api/razorpay/refund  →  { paymentId, amount }
 * Lambda calls Razorpay Refunds API server-side with secret key.
 *
 * @param {string} paymentId - Razorpay payment_id
 * @param {number} amount    - Amount in paise
 * @returns {Promise<{refundId: string, status: string}>}
 */
export async function initiateRefund(paymentId, amount) {
  if (!paymentId || paymentId.startsWith('pay_mock_')) {
    throw new Error('No valid Razorpay payment ID found. Refund cannot be processed without a real payment.');
  }

  const token = await getIdToken();
  const res = await fetch(`${API_BASE}/api/razorpay/refund`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ paymentId, amount }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Refund API error: ${res.status}`);
  }

  const data = await res.json();
  console.log('[Razorpay] Refund initiated:', data.refundId);
  return { refundId: data.refundId, paymentId, amount, status: data.status, createdAt: data.createdAt };
}

/**
 * Open Razorpay Checkout for Seller Premium Subscription
 */
export async function openSellerPremiumCheckout({ amount, sellerName, sellerEmail, sellerPhone, onSuccess, onFailure }) {
  return openRazorpayCheckout({
    amount,
    tradeId: `PREMIUM-${Date.now()}`,
    buyerName: sellerName,
    buyerEmail: sellerEmail,
    buyerPhone: sellerPhone,
    description: 'Pooja Scans AI — Seller Premium Subscription (₹999/month)',
    onSuccess,
    onFailure,
  });
}

/**
 * Create a Seller Bank Payout via AWS Lambda backend
 * POST /api/razorpay/payout  →  { accountNumber, ifsc, name, amount, sellerId }
 * Lambda calls Razorpay Payouts API server-side with X-Razorpay-Account header.
 *
 * @param {Object} params
 * @returns {Promise<{payoutId: string, status: string}>}
 */
export async function createSellerPayout({ accountNumber, ifsc, name, amount, sellerId }) {
  const token = await getIdToken();
  const res = await fetch(`${API_BASE}/api/razorpay/payout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ accountNumber, ifsc, name, amount, sellerId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Payout API error: ${res.status}`);
  }

  const data = await res.json();
  console.log(`[Razorpay] Payout of ₹${amount / 100} to ${name} initiated: ${data.payoutId}`);
  return {
    payoutId: data.payoutId,
    sellerId,
    amount,
    status: data.status,
    estimatedArrival: data.estimatedArrival || '1-2 business days',
    createdAt: data.createdAt,
  };
}
