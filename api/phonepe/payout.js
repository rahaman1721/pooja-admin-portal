import process from 'node:process';
import {
  handlePreflight,
  getPhonePeConfig,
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
    const { accountNumber, ifsc, name, upiId, amountPaise, sellerId } = body;
    const hasBank = Boolean(accountNumber && ifsc && name);
    const hasUpi = Boolean(upiId && /^[^@\s]+@[^@\s]+$/.test(String(upiId)));
    const parsedPaise = Math.round(Number(amountPaise || 0));

    if ((!hasBank && !hasUpi) || !Number.isFinite(parsedPaise) || parsedPaise < 10000) {
      return res.status(400).json({
        ok: false,
        error: 'Valid bank account + IFSC (or UPI ID) and minimum ₹100 (10,000 paise) required.',
      });
    }

    const payoutEndpoint = (process.env.PHONEPE_PAYOUT_WEBHOOK_URL || '').trim();
    if (!payoutEndpoint || !/^https:\/\//i.test(payoutEndpoint)) {
      return res.status(501).json({
        ok: false,
        code: 'PAYOUT_NOT_IMPLEMENTED',
        error: 'Automated bank/UPI payout settlement is not yet active on this merchant account.',
      });
    }

    const payoutId = `PO-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const downstreamRes = await fetch(payoutEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.PAYOUT_WEBHOOK_SECRET
          ? { Authorization: `Bearer ${process.env.PAYOUT_WEBHOOK_SECRET}` }
          : {}),
      },
      body: JSON.stringify({
        payoutId,
        sellerId,
        accountNumber: accountNumber || null,
        ifsc: ifsc || null,
        name: name || null,
        upiId: upiId || null,
        amountPaise: parsedPaise,
        requestedBy: claims.sub,
      }),
    });

    const downstreamJson = await downstreamRes.json().catch(() => ({}));
    if (!downstreamRes.ok) {
      return res.status(downstreamRes.status >= 400 ? downstreamRes.status : 502).json({
        ok: false,
        error: downstreamJson?.error || 'Upstream payout settlement failed.',
      });
    }

    return res.status(200).json({
      ok: true,
      payoutId: downstreamJson?.payoutId || payoutId,
      sellerId,
      amountPaise: parsedPaise,
      status: downstreamJson?.status || 'INITIATED',
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'Seller payout server error.' });
  }
}
