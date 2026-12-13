import {
  handlePreflight,
  getPhonePeConfig,
  getPhonePeAccessToken,
  signPayload,
  sendNotConfigured,
} from '../_phonepeHelper.js';

function sanitizeOrderId(raw) {
  return String(raw || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '_')
    .slice(0, 63);
}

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
    const merchantTransactionId = sanitizeOrderId(body.merchantTransactionId || body.merchantOrderId);
    const merchantUserId = String(body.merchantUserId || 'usr_guest').trim().slice(0, 64);
    const mobileNumber = String(body.mobileNumber || '').replace(/\D/g, '').slice(-10);
    const requestedRedirect = String(body.redirectUrl || '').trim();
    const redirectUrl = /^https?:\/\//i.test(requestedRedirect)
      ? requestedRedirect
      : `https://pooja.globaltubingscomponents.com/payment-return?txnId=${encodeURIComponent(merchantTransactionId)}`;

    if (!merchantTransactionId || !Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ ok: false, error: 'Invalid transaction ID or amount (minimum ₹1).' });
    }

    // ── PhonePe Standard Checkout v2 (OAuth O-Bearer) ───────────────
    if (cfg.apiVersion === 'v2') {
      const token = await getPhonePeAccessToken(cfg);
      const v2Payload = {
        merchantOrderId: merchantTransactionId,
        amount: amountPaise,
        expireAfter: 1200,
        metaInfo: {
          udf1: merchantUserId,
          ...(mobileNumber.length === 10 ? { udf2: mobileNumber } : {}),
        },
        paymentFlow: {
          type: 'PG_CHECKOUT',
          message: 'Pooja Coconut Scan AI Order Payment',
          merchantUrls: {
            redirectUrl,
          },
        },
      };

      const ppRes = await fetch(`${cfg.pgV2BaseUrl}/checkout/v2/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${token}`,
        },
        body: JSON.stringify(v2Payload),
      });

      const data = await ppRes.json().catch(() => ({}));
      const checkoutUrl = data?.redirectUrl;

      if (!ppRes.ok || !checkoutUrl) {
        return res.status(ppRes.status >= 400 ? ppRes.status : 502).json({
          ok: false,
          error: data?.message || 'PhonePe v2 checkout initiation failed.',
          code: data?.code || 'PHONEPE_V2_INIT_ERROR',
        });
      }

      return res.status(200).json({
        ok: true,
        apiVersion: 'v2',
        merchantTransactionId,
        orderId: data.orderId || null,
        state: data.state || 'PENDING',
        redirectUrl: checkoutUrl,
      });
    }

    // ── Legacy PG v1 fallback (Salt Key) ─────────────────────────────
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
      apiVersion: 'v1',
      merchantTransactionId,
      redirectUrl: redirectInfoUrl,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Server error initiating PhonePe payment.' });
  }
}
