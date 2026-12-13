import crypto from 'node:crypto';
import {
  handlePreflight,
  getPhonePeConfig,
  verifyV2WebhookAuth,
} from '../_phonepeHelper.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.status(200).json({ ok: true, gateway: 'PhonePe Business Webhook', ready: true });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const cfg = getPhonePeConfig();
  if (!cfg.configured) {
    return res.status(503).json({ ok: false, error: 'PhonePe Merchant credentials not configured.' });
  }

  try {
    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

    // ── PhonePe v2 Webhook (event + payload, Authorization = SHA256(username:password)) ──
    if (cfg.apiVersion === 'v2' && rawBody?.event && rawBody?.payload) {
      if (cfg.webhookUsername && cfg.webhookPassword) {
        const authOk = verifyV2WebhookAuth(
          req.headers?.authorization,
          cfg.webhookUsername,
          cfg.webhookPassword
        );
        if (!authOk) {
          return res.status(401).json({ ok: false, error: 'Invalid PhonePe webhook Authorization hash.' });
        }
      }

      const payload = rawBody.payload || {};
      return res.status(200).json({
        ok: true,
        apiVersion: 'v2',
        event: rawBody.event,
        orderId: payload.orderId || null,
        merchantOrderId: payload.merchantOrderId || null,
        state: payload.state || null,
        amount: payload.amount || null,
      });
    }

    // ── Legacy PG v1 Callback (response base64 + X-VERIFY SHA256) ─────
    if (cfg.saltKey) {
      const responseB64 = String(rawBody.response || '');
      const receivedVerify = String(req.headers?.['x-verify'] || '');

      const expectedHash = crypto
        .createHash('sha256')
        .update(`${responseB64}${cfg.saltKey}`)
        .digest('hex');
      const expectedVerify = `${expectedHash}###${cfg.saltIndex}`;

      if (!responseB64 || receivedVerify !== expectedVerify) {
        return res.status(400).json({ ok: false, error: 'Invalid PhonePe X-VERIFY checksum.' });
      }

      const decoded = JSON.parse(Buffer.from(responseB64, 'base64').toString('utf8'));
      return res.status(200).json({
        ok: true,
        apiVersion: 'v1',
        code: decoded?.code || null,
        merchantTransactionId: decoded?.data?.merchantTransactionId || null,
      });
    }

    return res.status(400).json({ ok: false, error: 'Unrecognized PhonePe webhook payload.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Callback verification error.' });
  }
}
