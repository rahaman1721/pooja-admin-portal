# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.1.x` (main) | ✅ Active |

## Security Architecture & Baseline
**Pooja Coconut Scan AI Admin Portal** follows **OWASP ASVS** guidelines and **India's Digital Personal Data Protection (DPDP) Act, 2023**:
- **Authentication & RBAC**: Amazon Cognito session enforcement (`userPool`) with strict zero-hardcoded-credentials posture; demo preview relies strictly on explicit UI demo mode rather than embedded passwords.
- **PhonePe PG v2 Signing**: OAuth `O-Bearer` checkout, status queries, refunds, and webhook signature verification (`SHA256(username:password)`) execute exclusively inside serverless functions under `api/phonepe/*`.
- **Escrow Integrity**: Trade and escrow state transitions (`held`, `released`, `refunded`, `cancelled`) are validated against AppSync schema enums.
- **CSP & Security Headers**: `vercel.json` enforces HSTS, `X-Frame-Options`, `X-Content-Type-Options`, and allowlisted AWS/PhonePe/OSM directives.
- **Secret Hygiene**: Zero credentials or private keys stored in source control or client bundles.

## Reporting a Vulnerability
Please report security issues privately via email to **rahaman171920@gmail.com** rather than opening a public issue. Reports will be acknowledged within 48 hours.
