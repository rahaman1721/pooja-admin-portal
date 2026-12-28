import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import initiateHandler from '../api/phonepe/initiate.js';
import refundHandler from '../api/phonepe/refund.js';
import payoutHandler from '../api/phonepe/payout.js';
import statusHandler from '../api/phonepe/status/[merchantTransactionId].js';
import callbackHandler from '../api/phonepe/callback.js';
import reportExternalHandler, { buildExternalTransactionPayload } from '../api/play-billing/report-external-transaction.js';
import { sanitizeRedirectUrl } from '../api/_phonepeHelper.js';
import { formatDisplayCity, isCoordinateString } from '../src/utils/locationFormat.js';
import { extractLivePayments, classifyPaymentBucket } from '../src/utils/paymentStats.js';

function createMockRes() {
  const state = { statusCode: 200, body: null, headers: {} };
  return {
    state,
    setHeader(k, v) { state.headers[k] = v; },
    status(code) {
      state.statusCode = code;
      return {
        json(payload) { state.body = payload; return payload; },
        end() { return undefined; },
      };
    },
  };
}

test('PhonePe serverless financial endpoints reject unauthenticated callers with 401', async () => {
  for (const [name, fn, method, extra] of [
    ['initiate', initiateHandler, 'POST', { body: { amountPaise: 1000, merchantTransactionId: 'TXN_1' } }],
    ['refund', refundHandler, 'POST', { body: { originalMerchantOrderId: 'TXN_1', amountPaise: 1000 } }],
    ['payout', payoutHandler, 'POST', { body: { amountPaise: 20000, upiId: 'test@upi' } }],
    ['status', statusHandler, 'GET', { query: { merchantTransactionId: 'TXN_1' } }],
  ]) {
    const res = createMockRes();
    await fn({ method, headers: {}, ...extra }, res);
    assert.equal(res.state.statusCode, 401, `${name} should reject missing Cognito Bearer JWT with 401`);
    assert.equal(res.state.body?.ok, false);
  }
});

test('PhonePe v2 webhook callback fails closed when webhook auth creds are unset', async () => {
  const prevId = process.env.PHONEPE_CLIENT_ID;
  const prevSec = process.env.PHONEPE_CLIENT_SECRET;
  const prevUser = process.env.PHONEPE_WEBHOOK_USERNAME;
  const prevPass = process.env.PHONEPE_WEBHOOK_PASSWORD;

  try {
    process.env.PHONEPE_CLIENT_ID = 'TEST_CLIENT';
    process.env.PHONEPE_CLIENT_SECRET = 'TEST_SECRET';
    delete process.env.PHONEPE_WEBHOOK_USERNAME;
    delete process.env.PHONEPE_WEBHOOK_PASSWORD;

    const res = createMockRes();
    await callbackHandler({
      method: 'POST',
      headers: {},
      body: { event: 'CHECKOUT_ORDER_COMPLETED', payload: { merchantOrderId: 'ORD_FAKE', state: 'COMPLETED' } },
    }, res);

    assert.equal(res.state.statusCode, 503);
    assert.equal(res.state.body?.ok, false);
  } finally {
    if (prevId === undefined) delete process.env.PHONEPE_CLIENT_ID; else process.env.PHONEPE_CLIENT_ID = prevId;
    if (prevSec === undefined) delete process.env.PHONEPE_CLIENT_SECRET; else process.env.PHONEPE_CLIENT_SECRET = prevSec;
    if (prevUser === undefined) delete process.env.PHONEPE_WEBHOOK_USERNAME; else process.env.PHONEPE_WEBHOOK_USERNAME = prevUser;
    if (prevPass === undefined) delete process.env.PHONEPE_WEBHOOK_PASSWORD; else process.env.PHONEPE_WEBHOOK_PASSWORD = prevPass;
  }
});

test('sanitizeRedirectUrl blocks open redirects while preserving allowlisted origins', () => {
  const fallback = 'https://pooja.globaltubingscomponents.com/payment-return?txnId=1';
  assert.equal(sanitizeRedirectUrl('https://evil.example.com/phish', fallback), fallback);
  assert.equal(sanitizeRedirectUrl('javascript:alert(1)', fallback), fallback);
  assert.equal(
    sanitizeRedirectUrl('https://pooja-scans-app.vercel.app/#/payment-success', fallback),
    'https://pooja-scans-app.vercel.app/#/payment-success'
  );
});

test('locationFormat converts raw coordinate strings into human-readable City, State labels', () => {
  assert.equal(isCoordinateString('9.913°N, 78.114°E'), true);
  assert.equal(formatDisplayCity('9.913°N, 78.114°E'), 'Madurai, Tamil Nadu');
  assert.equal(formatDisplayCity('Pollachi, Tamil Nadu'), 'Pollachi, Tamil Nadu');
});

test('PhonePe v2 webhook accepts valid SHA256 Authorization hash and reports persistence status', async () => {
  const prevId = process.env.PHONEPE_CLIENT_ID;
  const prevSec = process.env.PHONEPE_CLIENT_SECRET;
  const prevUser = process.env.PHONEPE_WEBHOOK_USERNAME;
  const prevPass = process.env.PHONEPE_WEBHOOK_PASSWORD;

  try {
    process.env.PHONEPE_CLIENT_ID = 'TEST_CLIENT';
    process.env.PHONEPE_CLIENT_SECRET = 'TEST_SECRET';
    process.env.PHONEPE_WEBHOOK_USERNAME = 'wh_user';
    process.env.PHONEPE_WEBHOOK_PASSWORD = 'wh_password';

    const validHash = crypto.createHash('sha256').update('wh_user:wh_password').digest('hex');
    const res = createMockRes();
    await callbackHandler({
      method: 'POST',
      headers: { authorization: `SHA256 ${validHash}` },
      body: {
        event: 'CHECKOUT_ORDER_COMPLETED',
        payload: { orderId: 'PP_ORD_1', merchantOrderId: 'TXN_TEST_1', state: 'COMPLETED', amount: 49900 },
      },
    }, res);

    assert.equal(res.state.statusCode, 200);
    assert.equal(res.state.body?.ok, true);
    assert.equal(res.state.body?.merchantOrderId, 'TXN_TEST_1');
    assert.equal(res.state.body?.persisted, false);
  } finally {
    if (prevId === undefined) delete process.env.PHONEPE_CLIENT_ID; else process.env.PHONEPE_CLIENT_ID = prevId;
    if (prevSec === undefined) delete process.env.PHONEPE_CLIENT_SECRET; else process.env.PHONEPE_CLIENT_SECRET = prevSec;
    if (prevUser === undefined) delete process.env.PHONEPE_WEBHOOK_USERNAME; else process.env.PHONEPE_WEBHOOK_USERNAME = prevUser;
    if (prevPass === undefined) delete process.env.PHONEPE_WEBHOOK_PASSWORD; else process.env.PHONEPE_WEBHOOK_PASSWORD = prevPass;
  }
});

test('extractLivePayments deduplicates notifications and escrow payments accurately', () => {
  const merged = extractLivePayments({
    notifications: [
      { id: 'n1', createdAt: '2026-12-19T10:00:00Z', message: JSON.stringify({ paymentId: 'PAY_1', amount: 499, paymentType: 'subscription', subscriptionPlan: 'gold' }) },
      { id: 'n2', createdAt: '2026-12-19T11:00:00Z', message: JSON.stringify({ paymentId: 'PAY_2', amount: 1.18, paymentType: 'scan_credit', rechargeCategory: 'scan_pack' }) },
    ],
    escrowPayments: [
      { id: 'PAY_1', paymentId: 'PAY_1', amount: 499, paymentType: 'subscription' },
      { id: 'ESC_3', amount: 1500, paymentType: 'escrow' },
    ],
  });
  assert.equal(merged.length, 3);
  assert.equal(classifyPaymentBucket(merged.find(p => p.id === 'PAY_1')), 'gold');
  assert.equal(classifyPaymentBucket(merged.find(p => p.id === 'PAY_2')), 'scan_pack');
  assert.equal(classifyPaymentBucket(merged.find(p => p.id === 'ESC_3')), 'escrow');
});

test('Play Billing external transaction report endpoint requires auth and formats micros accurately', async () => {
  const res = createMockRes();
  await reportExternalHandler({
    method: 'POST',
    headers: {},
    body: { merchantTransactionId: 'TXN_UCB_1', externalTransactionToken: 'tok_1', amountInr: 499 },
  }, res);
  assert.equal(res.state.statusCode, 401);

  const subPayload = buildExternalTransactionPayload({
    amountInr: 499,
    currency: 'INR',
    externalTransactionToken: 'ext_tok_sub',
    productType: 'subs',
    transactionTime: '2026-12-19T12:00:00Z',
  });
  assert.equal(subPayload.originalPreTaxAmount.priceMicros, '499000000');
  assert.equal(subPayload.originalPreTaxAmount.currency, 'INR');
  assert.equal(subPayload.recurringTransaction?.externalTransactionToken, 'ext_tok_sub');
  assert.equal(subPayload.oneTimeTransaction, undefined);

  const packPayload = buildExternalTransactionPayload({
    amountInr: 1.18,
    currency: 'INR',
    externalTransactionToken: 'ext_tok_pack',
    productType: 'inapp',
    transactionTime: '2026-12-19T12:00:00Z',
  });
  assert.equal(packPayload.originalPreTaxAmount.priceMicros, '1180000');
  assert.equal(packPayload.oneTimeTransaction?.externalTransactionToken, 'ext_tok_pack');
  assert.equal(packPayload.recurringTransaction, undefined);
});

test('extractLivePayments excludes failed, cancelled, and ₹0 demo entries from paid revenue stats', () => {
  const paid = extractLivePayments({
    notifications: [
      {
        id: 'n1',
        message: JSON.stringify({
          paymentId: 'TXN_PAID_1',
          paymentType: 'subscription',
          subscriptionPlan: 'diamond',
          amount: 1499,
          status: 'completed',
        }),
        createdAt: '2026-12-20T07:00:00Z',
      },
      {
        id: 'n2',
        message: JSON.stringify({
          paymentId: 'TXN_CANCEL_1',
          paymentType: 'subscription',
          subscriptionPlan: 'diamond',
          amount: 1499,
          status: 'cancelled',
          failureReason: 'Cancelled by user',
        }),
        createdAt: '2026-12-20T07:05:00Z',
      },
      {
        id: 'n3',
        message: JSON.stringify({
          paymentId: 'TXN_DEMO_0',
          paymentType: 'subscription',
          subscriptionPlan: 'demo',
          amount: 0,
          status: 'completed',
        }),
        createdAt: '2026-12-20T07:06:00Z',
      },
    ],
    escrowPayments: [
      { id: 'esc_fail', amount: 5000, status: 'failed' },
      { id: 'esc_ok', amount: 2500, status: 'held', createdAt: '2026-12-20T06:00:00Z' },
    ],
  });

  assert.equal(paid.length, 2);
  assert.deepEqual(
    paid.map((p) => p.id),
    ['TXN_PAID_1', 'esc_ok']
  );
  assert.equal(classifyPaymentBucket(paid[0]), 'diamond');
});
