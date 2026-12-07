import crypto from 'node:crypto';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/pooja\.globaltubingscomponents\.com$/i,
  /^https:\/\/pooja-admin.*\.vercel\.app$/i,
  /^https?:\/\/localhost(:\d+)?$/i,
  /^capacitor:\/\/localhost$/i,
  /^ionic:\/\/localhost$/i,
];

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
  const merchantId = (process.env.PHONEPE_MERCHANT_ID || '').trim();
  const saltKey = (process.env.PHONEPE_SALT_KEY || '').trim();
  const saltIndex = (process.env.PHONEPE_SALT_INDEX || '1').trim();
  const env = (process.env.PHONEPE_ENV || 'production').trim().toLowerCase();
  const baseUrl =
    env === 'sandbox' || env === 'uat'
      ? 'https://api-preprod.phonepe.com/apis/pg-sandbox'
      : 'https://api.phonepe.com/apis/hermes';

  return {
    configured: Boolean(merchantId && saltKey),
    merchantId,
    saltKey,
    saltIndex,
    baseUrl,
  };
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
    error: 'PhonePe Business API credentials are pending KYC approval. Set PHONEPE_MERCHANT_ID and PHONEPE_SALT_KEY in Vercel environment variables.',
  });
}
