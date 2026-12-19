import {
  handlePreflight,
  getPhonePeConfig,
  getPhonePeAccessToken,
  signPath,
  sendNotConfigured,
} from '../../_phonepeHelper.js';
import { requireCognitoAuth } from '../../_authHelper.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const claims = await requireCognitoAuth(req, res);
  if (!claims) return;

  const cfg = getPhonePeConfig();
  if (!cfg.configured) return sendNotConfigured(res);

  try {
    const txnId = String(req.query?.merchantTransactionId || '').trim();
    if (!/^[A-Za-z0-9_-]{3,80}$/.test(txnId)) {
      return res.status(400).json({ ok: false, error: 'Invalid merchantTransactionId.' });
    }

    // ── PhonePe Standard Checkout v2 Status ──────────────────────────
    if (cfg.apiVersion === 'v2') {
      const token = await getPhonePeAccessToken(cfg);
      const endpoint = `/checkout/v2/order/${encodeURIComponent(txnId)}/status`;
      const ppRes = await fetch(`${cfg.pgV2BaseUrl}${endpoint}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `O-Bearer ${token}`,
        },
      });

      const data = await ppRes.json().catch(() => ({}));
      const rawState = String(data?.state || '').toUpperCase() || 'PENDING';
      const firstPayment = Array.isArray(data?.paymentDetails) ? data.paymentDetails[0] : null;
      const isCompleted = rawState === 'COMPLETED';
      const isFailed = rawState === 'FAILED' || rawState === 'EXPIRED';

      return res.status(ppRes.ok ? 200 : 502).json({
        ok: Boolean(ppRes.ok && isCompleted),
        apiVersion: 'v2',
        state: isCompleted ? 'COMPLETED' : isFailed ? 'FAILED' : 'PENDING',
        code: isCompleted ? 'PAYMENT_SUCCESS' : isFailed ? 'PAYMENT_ERROR' : 'PAYMENT_PENDING',
        orderId: data?.orderId || null,
        transactionId: firstPayment?.transactionId || data?.orderId || txnId,
        paymentMode: firstPayment?.paymentMode || null,
        amountPaise: data?.amount ?? firstPayment?.amount ?? null,
        message: ppRes.ok ? 'Status retrieved.' : (data?.code || 'Order lookup pending or unavailable.'),
      });
    }

    // ── Legacy PG v1 fallback ────────────────────────────────────────
    const endpoint = `/pg/v1/status/${encodeURIComponent(cfg.merchantId)}/${encodeURIComponent(txnId)}`;
    const xVerify = signPath(endpoint, cfg.saltKey, cfg.saltIndex);

    const ppRes = await fetch(`${cfg.baseUrl}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
        'X-MERCHANT-ID': cfg.merchantId,
      },
    });

    const data = await ppRes.json().catch(() => ({}));
    const state = data?.data?.state || (data?.success && data?.code === 'PAYMENT_SUCCESS' ? 'COMPLETED' : 'FAILED');

    return res.status(ppRes.ok ? 200 : 502).json({
      ok: Boolean(data?.success),
      apiVersion: 'v1',
      state,
      code: data?.code || null,
      transactionId: data?.data?.transactionId || txnId,
      amountPaise: data?.data?.amount || null,
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'PhonePe status check error.' });
  }
}
