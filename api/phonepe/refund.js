import {
  handlePreflight,
  getPhonePeConfig,
  getPhonePeAccessToken,
  signPayload,
  sendNotConfigured,
} from '../_phonepeHelper.js';
import { requireCognitoAuth } from '../_authHelper.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const claims = await requireCognitoAuth(req, res, { requireAdmin: true });
  if (!claims) return;

  const cfg = getPhonePeConfig();
  if (!cfg.configured) return sendNotConfigured(res);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const originalTransactionId = String(
      body.originalMerchantOrderId || body.originalTransactionId || body.merchantTransactionId || body.paymentId || ''
    ).trim();
    const amountPaise = Math.round(Number(body.amountPaise || 0));

    if (!originalTransactionId || !Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ ok: false, error: 'Invalid original transaction ID or refund amount (minimum ₹1).' });
    }

    const merchantRefundId = `REF-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    // ── PhonePe Standard Checkout v2 Refund ──────────────────────────
    if (cfg.apiVersion === 'v2') {
      const token = await getPhonePeAccessToken(cfg);
      const v2Payload = {
        merchantRefundId,
        originalMerchantOrderId: originalTransactionId,
        amount: amountPaise,
      };

      const ppRes = await fetch(`${cfg.pgV2BaseUrl}/payments/v2/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${token}`,
        },
        body: JSON.stringify(v2Payload),
      });

      const data = await ppRes.json().catch(() => ({}));
      if (!ppRes.ok || !data?.refundId) {
        return res.status(ppRes.status >= 400 ? ppRes.status : 502).json({
          ok: false,
          error: data?.message || 'PhonePe v2 refund request failed.',
          code: data?.code || 'PHONEPE_V2_REFUND_ERROR',
        });
      }

      return res.status(200).json({
        ok: true,
        apiVersion: 'v2',
        refundId: data.refundId || merchantRefundId,
        merchantRefundId,
        status: data.state || 'PENDING',
        amountPaise: data.amount ?? amountPaise,
      });
    }

    // ── Legacy PG v1 fallback ────────────────────────────────────────
    const payload = {
      merchantId: cfg.merchantId,
      merchantUserId: String(claims.sub || body.merchantUserId || 'usr_admin'),
      originalTransactionId,
      merchantTransactionId: merchantRefundId,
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
      apiVersion: 'v1',
      refundId: data?.data?.merchantTransactionId || merchantRefundId,
      status: data?.data?.state || 'PENDING',
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'PhonePe refund server error.' });
  }
}
