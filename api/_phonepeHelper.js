import crypto from 'node:crypto';
import process from 'node:process';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/pooja\.globaltubingscomponents\.com$/i,
  /^https:\/\/pooja-scans-app\.vercel\.app$/i,
  /^https:\/\/pooja-admin-portal(?:-[a-z0-9-]+)?\.vercel\.app$/i,
  /^https?:\/\/localhost(?::\d+)?$/i,
  /^https?:\/\/127\.0\.0\.1(?::\d+)?$/i,
  /^capacitor:\/\/localhost$/i,
  /^ionic:\/\/localhost$/i,
];

const ALLOWED_REDIRECT_HOST_PATTERNS = [
  /^pooja\.globaltubingscomponents\.com$/i,
  /^pooja-scans-app\.vercel\.app$/i,
  /^pooja-admin-portal(?:-[a-z0-9-]+)?\.vercel\.app$/i,
  /^localhost$/i,
  /^127\.0\.0\.1$/i,
];

export function sanitizeRedirectUrl(requestedUrl, fallbackUrl) {
  const raw = String(requestedUrl || '').trim();
  if (!raw) return fallbackUrl;
  try {
    const parsed = new URL(raw);
    const isHttp = parsed.protocol === 'https:' || (parsed.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/i.test(parsed.hostname));
    if (isHttp && ALLOWED_REDIRECT_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) {
      return parsed.toString();
    }
  } catch {
    // ignore malformed URL
  }
  return fallbackUrl;
}

let cachedOAuthToken = {
  key: '',
  token: '',
  expiresAtMs: 0,
};

export function applyCors(req, res) {
  const origin = req.headers?.origin || '';
  if (ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://pooja.globaltubingscomponents.com');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
}

export function handlePreflight(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export function getPhonePeConfig() {
  // v2 Standard Checkout OAuth credentials (SU... Client ID + Client Secret / API Key)
  const clientId = (process.env.PHONEPE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.PHONEPE_CLIENT_SECRET || '').trim();
  const clientVersion = (process.env.PHONEPE_CLIENT_VERSION || '1').trim();

  // Optional Webhook Basic Auth (SHA256(username:password))
  const webhookUsername = (process.env.PHONEPE_WEBHOOK_USERNAME || '').trim();
  const webhookPassword = (process.env.PHONEPE_WEBHOOK_PASSWORD || '').trim();

  // Legacy v1 Salt credentials (supported as fallback if v2 creds absent)
  const merchantId = (process.env.PHONEPE_MERCHANT_ID || '').trim();
  const saltKey = (process.env.PHONEPE_SALT_KEY || '').trim();
  const saltIndex = (process.env.PHONEPE_SALT_INDEX || '1').trim();

  const rawEnv = (process.env.PHONEPE_ENV || 'production').trim().toLowerCase();
  const isSandbox = rawEnv === 'sandbox' || rawEnv === 'uat';

  const hasV2 = Boolean(clientId && clientSecret);
  const hasV1 = Boolean(merchantId && saltKey);

  return {
    configured: hasV2 || hasV1,
    apiVersion: hasV2 ? 'v2' : hasV1 ? 'v1' : 'unconfigured',
    isSandbox,
    env: isSandbox ? 'sandbox' : 'production',
    // v2 URLs
    oauthUrl: isSandbox
      ? 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token'
      : 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
    pgV2BaseUrl: isSandbox
      ? 'https://api-preprod.phonepe.com/apis/pg-sandbox'
      : 'https://api.phonepe.com/apis/pg',
    // v1 URLs
    baseUrl: isSandbox
      ? 'https://api-preprod.phonepe.com/apis/pg-sandbox'
      : 'https://api.phonepe.com/apis/hermes',
    clientId,
    clientSecret,
    clientVersion,
    webhookUsername,
    webhookPassword,
    merchantId,
    saltKey,
    saltIndex,
  };
}

export async function getPhonePeAccessToken(cfg) {
  const cacheKey = `${cfg.env}:${cfg.clientId}:${cfg.clientVersion}`;
  const now = Date.now();
  if (
    cachedOAuthToken.key === cacheKey &&
    cachedOAuthToken.token &&
    cachedOAuthToken.expiresAtMs - 60000 > now
  ) {
    return cachedOAuthToken.token;
  }

  const form = new URLSearchParams({
    client_id: cfg.clientId,
    client_version: cfg.clientVersion || '1',
    client_secret: cfg.clientSecret,
    grant_type: 'client_credentials',
  });

  const tokenRes = await fetch(cfg.oauthUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData?.access_token) {
    throw new Error(
      tokenData?.message ||
        tokenData?.error_description ||
        `PhonePe OAuth token error (${tokenRes.status})`
    );
  }

  const expiresAtSec = Number(tokenData.expires_at || 0);
  const expiresAtMs =
    expiresAtSec > 1e9 ? expiresAtSec * 1000 : now + 15 * 60 * 1000;

  cachedOAuthToken = {
    key: cacheKey,
    token: tokenData.access_token,
    expiresAtMs,
  };

  return tokenData.access_token;
}

export function verifyV2WebhookAuth(authHeader, username, password) {
  if (!username || !password) return false;
  const expectedHex = crypto
    .createHash('sha256')
    .update(`${username}:${password}`)
    .digest('hex')
    .toLowerCase();

  const receivedRaw = String(authHeader || '').trim().toLowerCase();
  const receivedHex = receivedRaw.replace(/^bearer\s+|^sha256\s+/, '').trim();
  if (!receivedHex || receivedHex.length !== expectedHex.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(receivedHex, 'utf8'),
    Buffer.from(expectedHex, 'utf8')
  );
}

export function signPayload(base64Payload, endpointPath, saltKey, saltIndex) {
  const hash = crypto
    .createHash('sha256')
    .update(`${base64Payload}${endpointPath}${saltKey}`)
    .digest('hex');
  return `${hash}###${saltIndex}`;
}

export function signPath(endpointPath, saltKey, saltIndex) {
  const hash = crypto
    .createHash('sha256')
    .update(`${endpointPath}${saltKey}`)
    .digest('hex');
  return `${hash}###${saltIndex}`;
}

export function sendNotConfigured(res) {
  return res.status(503).json({
    ok: false,
    state: 'KYC_PENDING',
    error:
      'PhonePe Business API credentials not configured. Set PHONEPE_CLIENT_ID and PHONEPE_CLIENT_SECRET (v2) in Vercel environment variables.',
  });
}
