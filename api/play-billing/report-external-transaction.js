import crypto from 'node:crypto';
import process from 'node:process';
import { handlePreflight } from '../_phonepeHelper.js';
import { requireCognitoAuth } from '../_authHelper.js';

const DEFAULT_PACKAGE_NAME = 'com.poojascans.app';
const PLAY_SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

function toBase64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function createServiceAccountJwt({ clientEmail, privateKey, nowSec = Math.floor(Date.now() / 1000) }) {
  const header = toBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = toBase64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: PLAY_SCOPE,
      aud: TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${claimSet}`;
  const normalizedKey = String(privateKey || '').replace(/\\n/g, '\n');
  const signature = crypto.sign('RSA-SHA256', Buffer.from(signingInput, 'utf8'), normalizedKey);
  return `${signingInput}.${toBase64Url(signature)}`;
}

async function fetchGooglePlayAccessToken(clientEmail, privateKey) {
  const assertion = createServiceAccountJwt({ clientEmail, privateKey });
  const form = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const tokenRes = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || `Google OAuth HTTP ${tokenRes.status}`);
  }
  return data.access_token;
}

export function buildExternalTransactionPayload({
  amountInr,
  currency = 'INR',
  externalTransactionToken,
  productType = 'inapp',
  transactionTime = new Date().toISOString(),
  regionCode = 'IN',
}) {
  const parsedAmount = Number(amountInr);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    throw new Error('Invalid amountInr for Google Play external transaction report.');
  }
  if (!externalTransactionToken || typeof externalTransactionToken !== 'string') {
    throw new Error('externalTransactionToken is required.');
  }

  const priceMicros = String(Math.round(parsedAmount * 1_000_000));
  const payload = {
    originalPreTaxAmount: {
      currency: String(currency || 'INR').toUpperCase(),
      priceMicros,
    },
    originalTaxAmount: {
      currency: String(currency || 'INR').toUpperCase(),
      priceMicros: '0',
    },
    transactionTime,
    userTaxAddress: {
      regionCode: String(regionCode || 'IN').toUpperCase().slice(0, 2),
    },
  };

  if (productType === 'subs') {
    payload.recurringTransaction = {
      externalTransactionToken,
      externalSubscription: {
        subscriptionType: 'RECURRING',
      },
    };
  } else {
    payload.oneTimeTransaction = {
      externalTransactionToken,
    };
  }

  return payload;
}

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const claims = await requireCognitoAuth(req, res);
  if (!claims) return;

  const clientEmail = (process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_PLAY_PRIVATE_KEY || '').trim();
  const packageName = (process.env.GOOGLE_PLAY_PACKAGE_NAME || DEFAULT_PACKAGE_NAME).trim();

  if (!clientEmail || !privateKey) {
    return res.status(503).json({
      ok: false,
      error: 'Google Play Service Account credentials are not configured on server.',
      code: 'PLAY_API_UNCONFIGURED',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const externalTransactionId = String(body.merchantTransactionId || body.externalTransactionId || '')
      .trim()
      .replace(/[^A-Za-z0-9_.-]/g, '')
      .slice(0, 64);

    if (!externalTransactionId) {
      return res.status(400).json({ ok: false, error: 'merchantTransactionId is required.' });
    }

    const gpPayload = buildExternalTransactionPayload({
      amountInr: body.amountInr,
      currency: body.currency || 'INR',
      externalTransactionToken: body.externalTransactionToken,
      productType: body.productType === 'subs' ? 'subs' : 'inapp',
      transactionTime: body.transactionTime || new Date().toISOString(),
      regionCode: body.regionCode || 'IN',
    });

    const accessToken = await fetchGooglePlayAccessToken(clientEmail, privateKey);
    const apiUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
      packageName
    )}/externaltransactions?externalTransactionId=${encodeURIComponent(externalTransactionId)}`;

    const gpRes = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(gpPayload),
    });

    const gpData = await gpRes.json().catch(() => ({}));
    if (gpRes.status === 409) {
      return res.status(200).json({
        ok: true,
        idempotent: true,
        externalTransactionId,
        packageName,
      });
    }

    if (!gpRes.ok) {
      return res.status(gpRes.status >= 400 ? gpRes.status : 502).json({
        ok: false,
        error: gpData?.error?.message || `Google Play externaltransactions failed (${gpRes.status}).`,
        code: 'GOOGLE_PLAY_REPORT_FAILED',
      });
    }

    return res.status(200).json({
      ok: true,
      externalTransactionId: gpData?.externalTransactionId || externalTransactionId,
      transactionState: gpData?.transactionState || 'TRANSACTION_REPORTED',
      packageName,
    });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err?.message || 'Invalid Google Play external transaction request.',
    });
  }
}
