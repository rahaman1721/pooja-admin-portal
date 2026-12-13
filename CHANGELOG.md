# Changelog — Pooja Admin Portal

## [1.1.0] — Dec 2026
- Added **AdminRecharges** (`src/components/AdminRecharges.jsx`) and `/admin/recharges` navigation tab for Gold (`₹499`), Diamond (`₹1,499`), and `₹0.59` scan pack telemetry.
- Added **MarketplaceLockedView** (`src/components/MarketplaceLockedView.jsx`) gating pre-launch Trade Monitor, Disputes, Conversations, Reviews, and Activity Log sections.
- Integrated **PhonePe Business PG v2** serverless OAuth checkout, order status polling, refund handler, `PublicPaymentReturn`, and SHA-256 webhook verification.
- Updated `ScanReportsTable.jsx` inspection playback & non-coconut `0%` verdict rendering and `UserDirectory.jsx` scan GPS coordinate fallback.
- Normalized AppSync Notification schema enums (`awsService.js`) and added `adminNotifFilter.js` header alert filtering.
- Audited and removed all legacy hardcoded demo credential bypasses (`AdminLogin.jsx`, `server/index.js`, `AdminSettings.jsx`, `README.md`).
