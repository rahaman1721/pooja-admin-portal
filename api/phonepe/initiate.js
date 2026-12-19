import {
  handlePreflight,
  getPhonePeConfig,
  getPhonePeAccessToken,
  signPayload,
  sendNotConfigured,
  sanitizeRedirectUrl,
} from '../_phonepeHelper.js';
import { requireCognitoAuth } from '../_authHelper.js';

const PLAN_PRICES_PAISE = {
  gold: 49900,
  diamond: 149900,
};
const PACK_PRICE_PAISE = 59; // ₹0.59 per 2-scan pack
const MIN_PACKS = 2;
const MAX_PACKS = 500;
const MAX_GENERIC_PAISE = 50000000; // ₹5,00,000 cap per order

function sanitizeOrderId(raw) {
  return String(raw || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '_')
    .slice(0, 63);
}

function resolveAuthoritativeAmountPaise(body) {
  const planId = String(body.planId || '').trim().toLowerCase();
  if (planId && PLAN_PRICES_PAISE[planId]) {
    return PLAN_PRICES_PAISE[planId];
  }
  if (body.packCount != null) {
    const packs = Math.floor(Number(body.packCount));
    if (!Number.isFinite(packs) || packs < MIN_PACKS || packs > MAX_PACKS) {
      return 0;
    }
    return packs * PACK_PRICE_PAISE;
  }
  const requested = Math.round(Number(body.amountPaise || 0));
  if (!Number.isFinite(requested) || requested < 100 || requested > MAX_GENERIC_PAISE) {
    return 0;
  }
  return requested;
}

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const claims = await requireCognitoAuth(req, res);
  if (!claims) return;

  const cfg = getPhonePeConfig();
  if (!cfg.configured) return sendNotConfigured(res);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const amountPaise = resolveAuthoritativeAmountPaise(body);
    const merchantTransactionId = sanitizeOrderId(body.merchantTransactionId || body.merchantOrderId);
    const merchantUserId = String(claims.sub || body.merchantUserId || 'usr_auth').trim().slice(0, 64);
    const mobileNumber = String(body.mobileNumber || '').replace(/\D/g, '').slice(-10);
    const fallbackRedirect = `https://pooja.globaltubingscomponents.com/payment-return?txnId=${encodeURIComponent(merchantTransactionId)}`;
    const redirectUrl = sanitizeRedirectUrl(body.redirectUrl, fallbackRedirect);

    if (!merchantTransactionId || !amountPaise) {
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
          paymentModeConfig: {
            version: 'V2',
            enabledPaymentModes: [
              { type: 'UPI', flows: ['INTENT', 'COLLECT', 'QR'] },
              { type: 'CARD' },
              { type: 'NET_BANKING' },
            ],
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
    const redirectInfo = data?.data?.instrumentResponse?.redirectInfo;
    const intentUrl = data?.data?.instrumentResponse?.intentUrl;

    if (!ppRes.ok || !data?.success) {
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
      redirectUrl: redirectInfo?.url || null,
      intentUrl: intentUrl || null,
    });
  } catch {
    return res.status(500).json({ ok: false, error: 'PhonePe initiation server error.' });
  }
}
