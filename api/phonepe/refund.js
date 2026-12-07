import {
  handlePreflight,
  getPhonePeConfig,
  signPayload,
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
    const originalTransactionId = String(body.originalTransactionId || body.merchantTransactionId || '').trim();
    const amountPaise = Math.round(Number(body.amountPaise || 0));

    if (!originalTransactionId || !Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ ok: false, error: 'Invalid original transaction ID or refund amount.' });
    }

    const merchantTransactionId = `REF-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const payload = {
      merchantId: cfg.merchantId,
      merchantUserId: String(body.merchantUserId || 'usr_buyer'),
      originalTransactionId,
      merchantTransactionId,
      amount: amountPaise,
      callbackUrl: 'https://pooja.globaltubingscomponents.com/api/phonepe/callback',
    };

    const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
    const xVerify = signPayload(base64Payload, '/pg/v1/refund', cfg.saltKey, cfg.saltIndex);

    const ppRes = await fetch(`${cfg.baseUrl}/pg/v1/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
      },
      body: JSON.stringify({ request: base64Payload }),
    });

    const data = await ppRes.json().catch(() => ({}));
    if (!ppRes.ok || !data?.success) {
      return res.status(ppRes.status >= 400 ? ppRes.status : 502).json({
        ok: false,
        error: data?.message || 'PhonePe refund request failed.',
      });
    }

    return res.status(200).json({
      ok: true,
      refundId: data?.data?.merchantTransactionId || merchantTransactionId,
      status: data?.data?.state || 'PENDING',
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'PhonePe refund server error.' });
  }
}
