import {
  handlePreflight,
  getPhonePeConfig,
  sendNotConfigured,
} from '../_phonepeHelper.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const cfg = getPhonePeConfig();
  if (!cfg.configured) return sendNotConfigured(res);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { accountNumber, ifsc, name, amountPaise, sellerId } = body;
    if (!accountNumber || !ifsc || !name || !Number.isFinite(Number(amountPaise)) || Number(amountPaise) < 10000) {
      return res.status(400).json({ ok: false, error: 'Valid bank account, IFSC, beneficiary name, and minimum ₹100 required.' });
    }

    const payoutEndpoint = (process.env.PHONEPE_PAYOUT_WEBHOOK_URL || '').trim();
    if (!payoutEndpoint) {
      return res.status(503).json({
        ok: false,
        error: 'PhonePe Payout settlement endpoint (PHONEPE_PAYOUT_WEBHOOK_URL) not yet activated for this merchant account.',
      });
    }

    const payoutId = `PO-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    return res.status(200).json({ ok: true, payoutId, sellerId, amountPaise: Number(amountPaise) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Seller payout server error.' });
  }
}
