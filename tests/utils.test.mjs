import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { numToWords } from '../src/utils/currency.js';
import { generateBatchId, generateOrderId, generateUserId } from '../src/utils/idGenerator.js';
import { isImportantAdminNotification, resolveNotificationRoute } from '../src/utils/adminNotifFilter.js';
import { formatDisplayCity, isCoordinateString, parseCoordinatePair } from '../src/utils/locationFormat.js';
import { classifyPaymentBucket, extractLivePayments } from '../src/utils/paymentStats.js';

describe('currency & ID utilities', () => {
  it('converts INR figures to English words', () => {
    assert.equal(numToWords(0), 'Zero');
    assert.equal(numToWords(1250.5), 'Rupees One Thousand Two Hundred and Fifty and Fifty Paise Only');
    assert.equal(numToWords(-40), 'Minus Rupees Forty Only');
  });

  it('generates prefixed unique IDs', () => {
    assert.match(generateUserId(), /^USR-[0-9A-F]{8}$/);
    assert.match(generateOrderId(), /^ORD-[0-9A-F]{8}$/);
    assert.match(generateBatchId(), /^BTC-[0-9A-F]{8}$/);
  });
});

describe('admin notification filter & routing', () => {
  it('filters routine inspection logs but keeps dispute alerts', () => {
    assert.equal(isImportantAdminNotification({ type: 'inspection', title: 'New Coconut Scan' }), false);
    assert.equal(isImportantAdminNotification({ type: 'dispute', title: 'Escrow escalation' }), true);
    assert.equal(resolveNotificationRoute({ title: 'Escrow escalation' }), '/admin/disputes');
    assert.equal(resolveNotificationRoute({ title: 'Support ticket raised' }), '/admin/support');
  });
});

describe('location coordinate parser', () => {
  it('parses decimal and DMS coordinates to known regional cities', () => {
    assert.equal(isCoordinateString('9.9252, 78.1198'), true);
    assert.deepEqual(parseCoordinatePair('9.9252, 78.1198'), [9.9252, 78.1198]);
    assert.equal(formatDisplayCity('9.9252, 78.1198'), 'Madurai, Tamil Nadu');
    assert.equal(formatDisplayCity('Pollachi, Tamil Nadu'), 'Pollachi, Tamil Nadu');
  });
});

describe('live payment ledger deduplication & bucketing', () => {
  it('skips failed/zero entries and classifies buckets accurately', () => {
    const ledger = extractLivePayments({
      notifications: [
        { notificationId: 'n1', createdAt: '2026-12-20T10:00:00Z', message: JSON.stringify({ paymentId: 'p1', amount: 499, paymentType: 'subscription', subscriptionPlan: 'gold', status: 'completed' }) },
        { notificationId: 'n2', createdAt: '2026-12-20T11:00:00Z', message: JSON.stringify({ paymentId: 'p2', amount: 1499, status: 'failed' }) },
      ],
      escrowPayments: [
        { paymentId: 'p1', amount: 499, status: 'completed' },
        { paymentId: 'p3', amount: 0.59, paymentType: 'scan_credit', rechargeCategory: 'scan_pack', createdAt: '2026-12-20T12:00:00Z' },
      ],
    });
    assert.equal(ledger.length, 2);
    assert.equal(ledger[0].id, 'p3');
    assert.equal(classifyPaymentBucket(ledger[0]), 'scan_pack');
    assert.equal(classifyPaymentBucket(ledger[1]), 'gold');
  });
});
