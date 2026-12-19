/**
 * PhonePe Business & UPI Escrow Payment Service — Pooja Admin Console
 * Handles fee calculation, refunds, and seller bank payouts via AWS Lambda (VITE_API_BASE_URL).
 * All PhonePe Salt Key / Salt Index / Client Secret signing stays strictly server-side in AWS Lambda.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://pooja.globaltubingscomponents.com/api').replace(/\/$/, '');

export function isPhonePeGatewayConfigured() {
  return Boolean(import.meta.env.VITE_API_BASE_URL);
}

async function getIdToken() {
  try {
    const { fetchAuthSession } = await import('aws-amplify/auth');
    const session = await fetchAuthSession();
    return session?.tokens?.idToken?.toString() || null;
  } catch {
    return null;
  }
}

export function calculateFees(amountRupees) {
  const platformFee = Math.round(amountRupees * 0.02 * 100) / 100;
  const gstOnFee = Math.round(platformFee * 0.18 * 100) / 100;
  const netSellerAmount = Math.round((amountRupees - platformFee - gstOnFee) * 100) / 100;
  return { platformFee, gstOnFee, netSellerAmount };
}

/**
 * Initiate a PhonePe / UPI Refund via AWS Lambda backend
 * POST /phonepe/refund -> { merchantTransactionId, amountPaise }
 */
export async function initiatePhonePeRefund(paymentId, amount) {
  if (!paymentId) {
    throw new Error('No valid PhonePe / Gateway transaction ID found for this payment.');
  }
  if (!API_BASE) {
    throw new Error('PhonePe Business API (VITE_API_BASE_URL) is pending KYC activation. Refund backend is not connected yet.');
  }

  const token = await getIdToken();
  const res = await fetch(`${API_BASE.replace(/\/$/, '')}/phonepe/refund`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ merchantTransactionId: paymentId, paymentId, amountPaise: Math.round(amount) }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.message || `PhonePe Refund failed (${res.status})`);
  }

  return res.json();
}

/**
 * Trigger Seller Bank Payout via AWS Lambda backend (PhonePe / IMPS Payout)
 * POST /phonepe/payout -> { accountNumber, ifsc, name, amountPaise, sellerId }
 */
export async function createSellerPayout({ accountNumber, ifsc, name, upiId, amount, amountPaise, sellerId }) {
  if (!API_BASE) {
    throw new Error('PhonePe Business API (VITE_API_BASE_URL) is pending KYC activation. Payout backend is not connected yet.');
  }

  const resolvedPaise = Number.isFinite(Number(amountPaise))
    ? Math.round(Number(amountPaise))
    : Math.round(Number(amount || 0));
  const token = await getIdToken();
  const res = await fetch(`${API_BASE.replace(/\/$/, '')}/phonepe/payout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ accountNumber, ifsc, name, upiId, amountPaise: resolvedPaise, sellerId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.message || `Seller payout failed (${res.status})`);
  }

  return res.json();
}
