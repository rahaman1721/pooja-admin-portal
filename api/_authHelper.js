import crypto from 'node:crypto';
import process from 'node:process';

const COGNITO_REGION = (process.env.COGNITO_REGION || 'ap-south-1').trim();
const COGNITO_USER_POOL_ID = (process.env.COGNITO_USER_POOL_ID || 'ap-south-1_Mq5fooYvN').trim();
const COGNITO_ISSUER = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`;
const JWKS_URL = `${COGNITO_ISSUER}/.well-known/jwks.json`;

let jwksCache = { keys: new Map(), expiresAtMs: 0 };

function base64UrlDecodeToBuffer(str) {
  const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

async function fetchJwks(force = false) {
  const now = Date.now();
  if (!force && jwksCache.keys.size > 0 && jwksCache.expiresAtMs > now) {
    return jwksCache.keys;
  }
  const res = await fetch(JWKS_URL, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Failed to fetch Cognito JWKS (${res.status})`);
  }
  const data = await res.json();
  const map = new Map();
  for (const jwk of data?.keys || []) {
    if (jwk?.kid) map.set(jwk.kid, jwk);
  }
  jwksCache = { keys: map, expiresAtMs: now + 60 * 60 * 1000 };
  return map;
}

export async function verifyCognitoJwt(bearerOrToken) {
  const rawToken = String(bearerOrToken || '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  if (!rawToken) {
    throw new Error('Missing Authorization Bearer token.');
  }

  const parts = rawToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT.');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(base64UrlDecodeToBuffer(headerB64).toString('utf8'));
  const payload = JSON.parse(base64UrlDecodeToBuffer(payloadB64).toString('utf8'));

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported JWT algorithm.');
  }
  if (payload.iss !== COGNITO_ISSUER) {
    throw new Error('Invalid token issuer.');
  }
  if (payload.token_use !== 'id' && payload.token_use !== 'access') {
    throw new Error('Invalid token use.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(payload.exp) || payload.exp <= nowSec - 30) {
    throw new Error('Expired session token.');
  }

  let keys = await fetchJwks(false);
  let jwk = keys.get(header.kid);
  if (!jwk) {
    keys = await fetchJwks(true);
    jwk = keys.get(header.kid);
  }
  if (!jwk) {
    throw new Error('Unknown signing key.');
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signature = base64UrlDecodeToBuffer(sigB64);

  const valid = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);
  if (!valid) {
    throw new Error('Invalid token signature.');
  }

  const groupsRaw = payload['cognito:groups'];
  const groups = Array.isArray(groupsRaw) ? groupsRaw.map((g) => String(g).toLowerCase()) : [];

  return {
    sub: payload.sub,
    email: payload.email || null,
    username: payload['cognito:username'] || payload.username || null,
    groups,
    isAdmin: groups.includes('admin'),
    payload,
  };
}

/**
 * Enforces a verified AWS Cognito JWT on serverless API routes.
 * When requireAdmin is true, also enforces cognito:groups includes 'admin'.
 */
export async function requireCognitoAuth(req, res, { requireAdmin = false } = {}) {
  try {
    const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
    const claims = await verifyCognitoJwt(authHeader);
    if (requireAdmin && !claims.isAdmin) {
      res.status(403).json({
        ok: false,
        error: 'Forbidden: admin group membership required.',
        code: 'FORBIDDEN_ADMIN_ONLY',
      });
      return null;
    }
    return claims;
  } catch (err) {
    res.status(401).json({
      ok: false,
      error: err?.message || 'Unauthorized: valid Cognito Bearer token required.',
      code: 'UNAUTHORIZED',
    });
    return null;
  }
}
