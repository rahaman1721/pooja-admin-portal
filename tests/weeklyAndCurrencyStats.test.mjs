import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatCompactINR, getRollingWeeks, getWeekKey } from '../src/utils/weeklySalesStats.js';
import { resetLabel } from '../src/utils/scanLimits.js';
import refundHandler from '../api/phonepe/refund.js';

function createMockRes() {
  const state = { statusCode: 200, body: null };
  return {
    state,
    setHeader() {},
    status(code) {
      state.statusCode = code;
      return {
        json(payload) {
          state.body = payload;
          return payload;
        },
        end() {},
      };
    },
  };
}

describe('Weekly Sales Aggregator & Scan Cadence Labels', () => {
  it('formats INR metrics in K, L, and Cr buckets cleanly', () => {
    assert.equal(formatCompactINR(12500000), '₹1.3Cr');
    assert.equal(formatCompactINR(250000), '₹2.5L');
    assert.equal(formatCompactINR(4500), '₹4.5K');
    assert.equal(formatCompactINR(750), '₹750');
  });

  it('computes Monday-anchored weekly keys and 6 rolling weeks', () => {
    assert.equal(getWeekKey('2026-12-31T10:00:00Z'), '2026-12-28');
    const weeks = getRollingWeeks(6, new Date('2026-12-31T10:00:00Z'));
    assert.equal(weeks.length, 6);
    assert.equal(weeks[5]?.key, '2026-12-28');
  });

  it('returns truthful quota cadence labels per role', () => {
    assert.equal(resetLabel('guest'), 'lifetime');
    assert.equal(resetLabel('buyer'), 'monthly');
    assert.equal(resetLabel('admin'), 'unlimited');
  });

  it('rejects GET on PhonePe refund endpoint cleanly with 405', async () => {
    const res = createMockRes();
    await refundHandler({ method: 'GET', headers: {} }, res);
    assert.equal(res.state.statusCode, 405);
    assert.equal(res.state.body?.ok, false);
  });
});
