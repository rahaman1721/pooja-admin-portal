import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classifyPaymentBucket, extractLivePayments } from '../src/utils/paymentStats.js';

describe('Pooja Admin Payment Ledger Edge Cases', () => {
  it('classifies subscriptionPlan, rechargeCategory, and paymentType cleanly with escrow fallback', () => {
    assert.equal(classifyPaymentBucket({ subscriptionPlan: 'annual diamond pro' }), 'diamond');
    assert.equal(classifyPaymentBucket({ rechargeCategory: 'gold_tier' }), 'gold');
    assert.equal(classifyPaymentBucket({ paymentType: 'scan_credit' }), 'scan_pack');
    assert.equal(classifyPaymentBucket({ paymentType: 'mandi_batch', rechargeCategory: 'batch' }), 'escrow');
  });

  it('skips malformed notification messages and zero/negative amounts while sorting newest-first', () => {
    const result = extractLivePayments({
      escrowPayments: [
        { id: 'esc-1', amount: 4500, status: 'paid', createdAt: '2026-12-20T10:00:00.000Z' },
        { id: 'esc-zero', amount: 0, status: 'paid', createdAt: '2026-12-21T10:00:00.000Z' },
      ],
      notifications: [
        { id: 'n-bad', message: '{malformed-json', createdAt: '2026-12-25T10:00:00.000Z' },
        {
          id: 'n-good',
          message: JSON.stringify({ amount: 999, planName: 'Gold Merchant', paymentType: 'subscription', paymentId: 'pay-999' }),
          createdAt: '2026-12-29T08:00:00.000Z',
        },
      ],
    });

    assert.equal(result.length, 2);
    assert.equal(result[0]?.id, 'pay-999');
    assert.equal(result[1]?.id, 'esc-1');
  });
});
