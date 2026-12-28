import crypto from 'node:crypto';
import process from 'node:process';
import {
  handlePreflight,
  getPhonePeConfig,
  verifyV2WebhookAuth,
} from '../_phonepeHelper.js';

function timingSafeHexEqual(a, b) {
  const s1 = String(a || '').trim().toLowerCase();
  const s2 = String(b || '').trim().toLowerCase();
  if (!s1 || s1.length !== s2.length) return false;
  return crypto.timingSafeEqual(Buffer.from(s1, 'utf8'), Buffer.from(s2, 'utf8'));
}

async function persistWebhookAuditRecord({ event, orderId, merchantOrderId, state, amount }) {
  const appSyncUrl = (process.env.PROOF_APPSYNC_URL || '').trim();
  const accessKeyId = (process.env.PROOF_AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.PROOF_AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || '').trim();
  const sessionToken = (process.env.PROOF_AWS_SESSION_TOKEN || process.env.AWS_SESSION_TOKEN || '').trim();
  const region = (process.env.PROOF_AWS_REGION || process.env.AWS_REGION || 'ap-south-1').trim();

  if (!appSyncUrl || !accessKeyId || !secretAccessKey || !merchantOrderId) {
    return false;
  }

  try {
    const url = new URL(appSyncUrl);
    const nowIso = new Date().toISOString();
    const amzDate = nowIso.replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const cleanId = String(merchantOrderId).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64);
    const cleanState = String(state || 'UNKNOWN').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 24);

    const mutation = `
      mutation CreatePhonePeWebhookAudit($input: CreateNotificationInput!) {
        createNotification(input: $input) { id notificationId }
      }
    `;
    const variables = {
      input: {
        notificationId: `PPWH_${cleanId}_${cleanState}`,
        userId: 'admin',
        title: `PhonePe Webhook: ${String(event || cleanState)}`,
        message: `Order ${cleanId} (${orderId || 'n/a'}) state=${cleanState}, amountPaise=${Number(amount) || 0}`,
        type: 'payment',
        isRead: false,
        relatedTradeId: cleanId,
        createdAt: nowIso,
      },
    };
    const body = JSON.stringify({ query: mutation, variables });
    const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
    const hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();

    const headersToSign = {
      'content-type': 'application/json',
      host: url.host,
      'x-amz-date': amzDate,
    };
    if (sessionToken) headersToSign['x-amz-security-token'] = sessionToken;

    const sortedKeys = Object.keys(headersToSign).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersToSign[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');
    const credentialScope = `${dateStamp}/${region}/appsync/aws4_request`;
    const canonicalRequest = ['POST', url.pathname, '', canonicalHeaders, signedHeaders, sha256(body)].join('\n');
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');

    const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
    const kRegion = hmac(kDate, region);
    const kService = hmac(kRegion, 'appsync');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const resp = await fetch(appSyncUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-amz-date': amzDate,
        ...(sessionToken ? { 'x-amz-security-token': sessionToken } : {}),
        Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
      body,
    });
    return resp.ok;
  } catch {
    return false;
  }
}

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

    // ── PhonePe v2 Webhook (Fail closed if webhook credentials are unset) ──
    if (cfg.apiVersion === 'v2' && rawBody?.event && rawBody?.payload) {
      if (!cfg.webhookUsername || !cfg.webhookPassword) {
        return res.status(503).json({
          ok: false,
          error: 'PhonePe webhook authentication credentials are not configured.',
        });
      }

      const authOk = verifyV2WebhookAuth(
        req.headers?.authorization,
        cfg.webhookUsername,
        cfg.webhookPassword
      );
      if (!authOk) {
        return res.status(401).json({ ok: false, error: 'Invalid PhonePe webhook Authorization hash.' });
      }

      const payload = rawBody.payload || {};
      const persisted = await persistWebhookAuditRecord({
        event: rawBody.event,
        orderId: payload.orderId || null,
        merchantOrderId: payload.merchantOrderId || null,
        state: payload.state || null,
        amount: payload.amount || null,
      });
      return res.status(200).json({
        ok: true,
        apiVersion: 'v2',
        event: rawBody.event,
        orderId: payload.orderId || null,
        merchantOrderId: payload.merchantOrderId || null,
        state: payload.state || null,
        amount: payload.amount || null,
        persisted,
      });
    }

    // ── Legacy PG v1 Callback (response base64 + timing-safe X-VERIFY SHA256) ──
    if (cfg.saltKey) {
      const responseB64 = String(rawBody.response || '');
      const receivedVerify = String(req.headers?.['x-verify'] || '');

      const expectedHash = crypto
        .createHash('sha256')
        .update(`${responseB64}${cfg.saltKey}`)
        .digest('hex');
      const expectedVerify = `${expectedHash}###${cfg.saltIndex}`;

      if (!responseB64 || !timingSafeHexEqual(receivedVerify, expectedVerify)) {
        return res.status(401).json({ ok: false, error: 'Invalid PhonePe X-VERIFY checksum.' });
      }

      const decoded = JSON.parse(Buffer.from(responseB64, 'base64').toString('utf8'));
      const merchantTransactionId = decoded?.data?.merchantTransactionId || null;
      const persisted = await persistWebhookAuditRecord({
        event: decoded?.code || 'PG_V1_CALLBACK',
        orderId: decoded?.data?.transactionId || null,
        merchantOrderId: merchantTransactionId,
        state: decoded?.data?.state || decoded?.code || null,
        amount: decoded?.data?.amount || null,
      });
      return res.status(200).json({
        ok: true,
        apiVersion: 'v1',
        code: decoded?.code || null,
        merchantTransactionId,
        persisted,
      });
    }

    return res.status(400).json({ ok: false, error: 'Unrecognized PhonePe webhook payload.' });
  } catch {
    return res.status(500).json({ ok: false, error: 'Callback verification error.' });
  }
}
