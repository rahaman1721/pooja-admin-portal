# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.0.x` (main) | ✅ Active |

## Security Architecture & Baseline
**Pooja Coconut Scan AI Admin Portal** follows **OWASP ASVS** guidelines and **India's Digital Personal Data Protection (DPDP) Act, 2023**:
- **Authentication & RBAC**: Amazon Cognito session enforcement with server-side administrator verification.
- **Financial Integrity**: Razorpay escrow state transitions (`HELD_IN_ESCROW`, `DISPUTED_LOCKED`, `RELEASED_TO_FARMER`) strictly validated server-side.
- **Secret Hygiene**: Zero credentials or private keys stored in source control or client bundles.
- **Local Demo Mode**: Mock seed fallback data runs purely for offline preview without exposing production records.

## Reporting a Vulnerability
Please report security issues privately via email to **rahaman171920@gmail.com** rather than opening a public issue. Reports will be acknowledged within 48 hours.
