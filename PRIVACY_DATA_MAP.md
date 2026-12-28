# Privacy & Data Map — pooja-admin-portal

> **Applicable Standard:** Privacy-by-Design & India DPDP Act 2023 (where personal data is processed)  
> **Last Verified:** 2026-12-21

## 1. Data Inventory
| Data Category | Description in `pooja-admin-portal` | Storage / Retention |
|---|---|---|
| **Collected Data** | User profile (email, phone, role: buyer/seller/both/admin), scan inspection metadata, geo-city labels, S3 media proofs, and PhonePe PG v2 transaction references. | Scoped strictly to functional purpose; minimized by default. |
| **Third-Party Processors** | AWS (Cognito, AppSync GraphQL, DynamoDB, S3, Lambda), PhonePe Business PG v2, Google Play / Apple IAP (mobile), Vercel (admin hosting). | Documented & limited to explicit runtime needs. |
| **Repository Logs / Secrets** | No production customer PII, passwords, or private keys committed to Git. | Zero PII retention in version control. |

## 2. Data Protection Controls
- **Data Minimization:** Only fields required for the repository's documented functionality are referenced.
- **No Sensitive Leakage:** Demo/test fixtures avoid real user emails, credentials, or production dumps.
- **Access & Deletion:** Where persistent accounts exist (`pooja-admin-portal`, `pooja-coconut-scan-ai`), self-service deletion (`/account-deletion`), privacy notices, and role-scoped authorization (`owner` / `admin`) govern data lifecycle.
