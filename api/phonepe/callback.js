import crypto from 'node:crypto';
import { handlePreflight, getPhonePeConfig } from '../_phonepeHelper.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const cfg = getPhonePeConfig();
  if (!cfg.configured) {
    return res.status(503).json({ ok: false, error: 'PhonePe Merchant credentials not configured.' });
  }

  try {
    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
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
      code: decoded?.code || null,
      merchantTransactionId: decoded?.data?.merchantTransactionId || null,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Callback verification error.' });
  }
}
