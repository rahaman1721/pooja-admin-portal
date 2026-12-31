import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import payoutHandler from '../api/phonepe/payout.js';
import statusHandler from '../api/phonepe/status/[merchantTransactionId].js';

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

describe('Payout & Status Endpoint Method Guards', () => {
  it('enforces POST on payout and GET on status before auth processing', async () => {
    const payoutRes = createMockRes();
    await payoutHandler({ method: 'GET', headers: {} }, payoutRes);
    assert.equal(payoutRes.state.statusCode, 405);

    const statusRes = createMockRes();
    await statusHandler({ method: 'DELETE', headers: {}, query: {} }, statusRes);
    assert.equal(statusRes.state.statusCode, 405);
  });
});
