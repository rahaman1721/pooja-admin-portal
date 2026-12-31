import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { signPath, signPayload, verifyV2WebhookAuth } from '../api/_phonepeHelper.js';

describe('PhonePe Webhook SHA-256 Auth & v1 Checksum Signers', () => {
  it('verifies timing-safe SHA-256 Basic/Bearer auth headers and rejects mismatched hashes', () => {
    const expected = crypto.createHash('sha256').update('adm:s3cr3t').digest('hex');
    assert.equal(verifyV2WebhookAuth(`Bearer ${expected}`, 'adm', 's3cr3t'), true);
    assert.equal(verifyV2WebhookAuth(`SHA256 ${expected.toUpperCase()}`, 'adm', 's3cr3t'), true);
    assert.equal(verifyV2WebhookAuth('Bearer deadbeef', 'adm', 's3cr3t'), false);
    assert.equal(verifyV2WebhookAuth(expected, '', 's3cr3t'), false);
  });

  it('produces deterministic SHA-256###saltIndex signatures for payload and path', () => {
    const sigPayload = signPayload('e30=', '/pg/v1/pay', 'salt-1', '1');
    assert.match(sigPayload, /^[0-9a-f]{64}###1$/);

    const sigPath = signPath('/pg/v1/status/M1/ORD1', 'salt-1', '2');
    assert.match(sigPath, /^[0-9a-f]{64}###2$/);
  });
});
