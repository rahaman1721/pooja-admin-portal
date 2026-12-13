# PhonePe Business PG v2 Architecture

## Overview
All PhonePe PG v2 OAuth token retrieval, order creation, payment verification, and refunds execute strictly on Vercel Serverless routes under `api/phonepe/`.

## Endpoints
- `GET /api/phonepe/health` — Verifies serverless environment readiness without exposing secrets.
- `POST /api/phonepe/initiate` — Generates OAuth token via `_phonepeHelper.js` and initiates PG v2 Standard Checkout (`/checkout/v2/pay`).
- `GET /api/phonepe/status/[merchantTransactionId]` — Confirms final `COMPLETED` / `FAILED` order state server-side.
- `POST /api/phonepe/refund` — Executes authorized server-side refund transactions (`/payments/v2/refund`).
- `POST /api/phonepe/callback` — Verifies incoming `Authorization: SHA256(username:password)` headers before accepting webhook payloads.

## Security Boundaries
- `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`, and `PHONEPE_WEBHOOK_*` remain strictly server-side environment variables.
- Client redirects terminate on `/payment-return` (`PublicPaymentReturn.jsx`) for safe WebView / APK handoff.
