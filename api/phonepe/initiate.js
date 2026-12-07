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
    const amountPaise = Math.round(Number(body.amountPaise || 0));
    const merchantTransactionId = String(body.merchantTransactionId || '').trim();
    const merchantUserId = String(body.merchantUserId || 'usr_guest').trim();
    const mobileNumber = String(body.mobileNumber || '').replace(/\D/g, '').slice(-10);
    const redirectUrl = String(body.redirectUrl || 'https://pooja.globaltubingscomponents.com/#/payment-success').trim();

    if (!merchantTransactionId || !Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ ok: false, error: 'Invalid transaction ID or amount (minimum ₹1).' });
    }

    const payload = {
      merchantId: cfg.merchantId,
      merchantTransactionId,
      merchantUserId,
      amount: amountPaise,
      redirectUrl,
      redirectMode: 'REDIRECT',
      callbackUrl: 'https://pooja.globaltubingscomponents.com/api/phonepe/callback',
      ...(mobileNumber.length === 10 ? { mobileNumber } : {}),
      paymentInstrument: { type: 'PAY_PAGE' },
    };

    const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
    const xVerify = signPayload(base64Payload, '/pg/v1/pay', cfg.saltKey, cfg.saltIndex);

    const ppRes = await fetch(`${cfg.baseUrl}/pg/v1/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
      },
      body: JSON.stringify({ request: base64Payload }),
    });

    const data = await ppRes.json().catch(() => ({}));
    const redirectInfoUrl = data?.data?.instrumentResponse?.redirectInfo?.url;

    if (!ppRes.ok || !data?.success || !redirectInfoUrl) {
      return res.status(ppRes.status >= 400 ? ppRes.status : 502).json({
        ok: false,
        error: data?.message || 'PhonePe payment initiation failed.',
        code: data?.code || 'PHONEPE_INIT_ERROR',
      });
    }

    return res.status(200).json({
      ok: true,
      merchantTransactionId,
      redirectUrl: redirectInfoUrl,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Server error initiating PhonePe payment.' });
  }
}
