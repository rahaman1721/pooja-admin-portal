import {
  handlePreflight,
  getPhonePeConfig,
  signPath,
  sendNotConfigured,
} from '../../_phonepeHelper.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const cfg = getPhonePeConfig();
  if (!cfg.configured) return sendNotConfigured(res);

  try {
    const txnId = String(req.query?.merchantTransactionId || '').trim();
    if (!txnId) {
      return res.status(400).json({ ok: false, error: 'Missing merchantTransactionId.' });
    }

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
      state,
      code: data?.code || null,
      transactionId: data?.data?.transactionId || txnId,
      amountPaise: data?.data?.amount || null,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'PhonePe status check error.' });
  }
}
