<div align="center">
  <img src="assets/animated-banner.svg" width="100%" alt="Pooja Coconut Scan AI — Admin Portal" />
</div>

# 🥥 Pooja Coconut Scan AI — Enterprise Admin & B2B Trading Portal

[![Production Build](https://img.shields.io/badge/Build-Passing-brightgreen.svg?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![React 19](https://img.shields.io/badge/Frontend-React%2019%20%7C%20TailwindCSS-61DAFB.svg?style=for-the-badge&logo=react)](https://react.dev/)
[![Backend](https://img.shields.io/badge/Backend-Express%20REST%20%2B%20PhonePe%20Serverless-339933.svg?style=for-the-badge&logo=nodedotjs)](https://nodejs.org/)
[![Cloud](https://img.shields.io/badge/Cloud-AWS%20Amplify%20Gen%202%20%7C%20Cognito-FF9900.svg?style=for-the-badge&logo=amazon-aws)](https://aws.amazon.com/)
[![Compliance](https://img.shields.io/badge/Compliance-DPDP%20Act%202023%20%7C%20OWASP%20ASVS-blue.svg?style=for-the-badge&logo=shield)](https://owasp.org/)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg?style=for-the-badge)](#license)

> **Production Agritech & PhonePe PG v2 Operations Console (17 Dec 2026 Release)**  
> Pooja Coconut Scan AI Admin Portal provides an enterprise-grade command center for managing AI-driven coconut defect grading, searchable `SCN-...` & modality failure (`Photo` / `Video` / `Sound Fail`) inspection filters, visual jsPDF audit reports with 7-day validity disclaimers, signed S3 Photo/Video/Audio playback, **100,000-user capacity telemetry**, PhonePe Business PG v2 `/admin/recharges` tracking, and crash-safe route recovery.

---

## 📸 Production Screenshots Gallery

### 1. Secure Authentication & Admin Gate
*Cognito JWT integration with biometric session controls, RBAC authorization, and quick demo mode.*
![Admin Login Screen](screenshots/01_admin_login.png)

---

### 2. Executive Operations Dashboard
*Real-time scanning velocity, batch quality distribution, regional heatmaps, and gross turnover.*
![Executive Dashboard](screenshots/02_executive_dashboard.png)

---

### 3. AI Computer Vision Scan Reports
*Per-batch deep learning inspection: moisture %, oil content index, shell integrity, and fungal defect quantification.*
![Scan Reports](screenshots/03_scan_reports.png)

---

### 4. B2B Trade Monitor & Logistics
*Copra batch trading desk, logistics tracking from Pollachi/Kangayam, and smart contract delivery confirmations.*
![Trade Monitor](screenshots/04_trade_monitor.png)

---

### 5. Dispute Resolution & Arbitration Desk
*Photographic evidence review, moisture meter calibration audits, and automated refund/penalty adjustments.*
![Disputes Resolution](screenshots/05_disputes_resolution.png)

---

### 6. AI Quality Override & Agricultural Auditing
*Human-in-the-loop expert override interface for edge cases, moisture discrepancy re-evaluations, and training feedback loops.*
![Quality Override](screenshots/06_quality_override.png)

---

### 7. Verified Farmer & Mill Buyer Directory
*Geo-mapped directory across Tamil Nadu, Kerala, and Karnataka with live KYC verification status and trust scores.*
![User Directory](screenshots/07_user_directory.png)

---

### 8. Escrow Payments & Instant Payouts
*PhonePe Business UPI & escrow management, automated farmer payouts upon delivery acceptance, and platform fee splits.*
![Admin Payments](screenshots/08_admin_payments.png)

---

### 9. Broadcast & Real-Time Agritech Alerts
*Multi-channel push notifications (FCM & SMS) broadcast to farmers regarding mandi rate updates and monsoon warnings.*
![Broadcast Notifications](screenshots/09_broadcast_notifications.png)

---

### 10. Platform Configuration & Security Posture
*OWASP hardened security parameters, session expiration policies, AWS Amplify endpoint management, and role hierarchies.*
![Admin Settings](screenshots/10_admin_settings.png)

---

### 11. Regulatory Compliance & Privacy Architecture
*DPDP Act 2023 certified privacy portal, data principal rights management, and audited transparency logs.*
![Compliance & Privacy](screenshots/11_compliance_privacy.png)

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend Client (React 19 + Tailwind CSS)"]
        UI["Admin Web Portal"]
        AuthContext["Cognito & Local Session Provider"]
        DataSync["AWS Amplify Gen2 Client + REST Client"]
    end

    subgraph APILayer["Backend API Gateway (Express & Vercel Serverless)"]
        HealthAPI["/api/health & /api/phonepe/health"]
        AuthAPI["/api/auth"]
        ScansAPI["/api/scans (SCN-... & Modality Filters)"]
        RechargesAPI["/api/phonepe/initiate, status, refund, payout, callback"]
        StatsAPI["/api/dashboard/stats"]
    end

    subgraph AWSCloud["AWS Enterprise Cloud Infrastructure"]
        Cognito["Amazon Cognito User Pools (RBAC)"]
        AppSync["AWS AppSync (GraphQL Engine)"]
        DynamoDB["Amazon DynamoDB (Users, Inspections, Notifications)"]
        S3["Amazon S3 (Signed 30-Day Photo/Video/Audio Media)"]
    end

    subgraph Payments["Fintech & Payment Services"]
        PhonePe["PhonePe Business PG v2 (O-Bearer OAuth)"]
        UPI["UPI Checkout, Refunds & Recharged Ledger"]
    end

    UI --> AuthContext
    UI --> DataSync
    DataSync -->|REST API| APILayer
    DataSync -->|GraphQL / S3| AWSCloud
    APILayer --> DynamoDB
    RechargesAPI --> Payments
```

---

## ⚡ Key Capabilities

### 🔍 AI Coconut Quality Inspection & Visual PDF Reports
- **Multimodal Vision & Audio Grading**: Reviews Photo, 6s 360° Video, and 10s Acoustic Tap Resonance telemetry with non-coconut zeroing (`NO_COCONUT_DETECTED` = `0%`) and signed S3 media playback.
- **Modality Failure & Report Filtering**: Searchable `SCN-...` report IDs and modality filters (`Photo Fail`, `Video Fail`, `Sound Fail`) in `ScanReportsTable.jsx`.
- **Visual jsPDF Export & 7-Day Validity**: Generates branded audit PDFs (`PDFGenerator.js` + `jspdf-autotable`) featuring a calibrated `80% / MED` speedometer gauge, embedded capture thumbnail, failed-modality summary, and a **7-day validity disclaimer** advising re-scan after 7 days.

### 💼 User Directory, 100K Capacity Health & Recharges Hub
- **6-Role Directory & Scale Telemetry**: Live KPI segmentation for `Total Users`, `Buyers`, `Sellers`, `Both`, `Guests`, and `Blocked` accounts, paired with **100,000-user platform capacity tracking** (`UserInsightCard.jsx`) and embedded location maps.
- **PhonePe Business PG v2 Recharges**: Tracks Gold (`₹499`), Diamond (`₹1,499`), and cumulative `₹0.59` scan pack settlements under `/admin/recharges` alongside `jsPDF` invoice receipts.
- **Marketplace Status**: B2B trading screens (**Trade Monitor**, **Disputes**, **Conversations**, **Reviews**, and dashboard **Audit Trail**) are intentionally locked under **`Coming Soon`** until post-launch marketplace unlock.

### 🛡️ Compliance & Enterprise Security
- **India DPDP Act 2023 Compliant**: Built-in consent tracking, purpose specification, and right-to-erasure workflows.
- **OWASP ASVS Standard**: Enforced HTTP security headers, parameterized DB queries, JWT session limits, and role validation.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### 1. Clone & Install
```bash
git clone https://github.com/rahaman1721/pooja-admin-portal.git
cd pooja-admin-portal

# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

### 2. Configure Environment
Create a `.env` file in the root directory (refer to `.env.example`):
```env
PORT=5000
VITE_API_URL=http://localhost:5000/api
VITE_ENABLE_DEMO_MODE=true
```

### 3. Run Locally

**Start the Backend API Server:**
```bash
npm run server
# Runs on http://localhost:5000
```

**Start the Frontend Client:**
```bash
npm run dev
# Runs on http://localhost:5173
```

**Accessing Demo Mode:**
Click the **`⚡ Quick Demo Access (1-Click Sign In)`** button on the login screen to launch the read-only preview dashboard, or sign in with provisioned **Amazon Cognito** administrator credentials. No hardcoded passwords are stored or required.

---

## 📡 REST API Reference

The backend provides high-performance JSON endpoints for admin management and integrations:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health status and uptime |
| `POST` | `/api/auth/login` | Admin credential verification & JWT generation |
| `GET` | `/api/dashboard/stats` | Aggregated gross volume, active disputes, and scan volume |
| `GET` | `/api/scans` | Paginated list of recent AI quality scans |
| `POST` | `/api/quality/override` | Submit human inspection override for coconut lot |
| `GET` | `/api/trade` | List active, pending, and completed B2B trades |
| `POST` | `/api/trade/:id/escrow` | Update escrow fund status (`RELEASED`, `HELD`, `REFUNDED`) |
| `GET` | `/api/disputes` | Retrieve disputed trade cases with evidence |
| `POST` | `/api/disputes/:id/resolve`| Issue formal dispute arbitration decision |
| `GET` | `/api/users` | Directory of buyers, sellers, both, and guests |
| `GET` | `/api/phonepe/health` | Serverless PhonePe PG v2 health & config check |
| `POST` | `/api/phonepe/initiate` | Serverless PhonePe PG v2 OAuth checkout initiation |
| `GET` | `/api/phonepe/status/:id` | Serverless order payment verification & state sync |
| `POST` | `/api/phonepe/refund` | Serverless PhonePe PG v2 refund orchestration |
| `POST` | `/api/phonepe/payout` | Authorized payout settlement endpoint |
| `POST` | `/api/phonepe/callback` | SHA-256 authenticated PhonePe payment webhook handler |

---

## 🛠️ Tech Stack

- **Frontend Core**: [React 19](https://react.dev/), [Vite](https://vitejs.dev/), [React Router v7](https://reactrouter.com/)
- **UI & Styling**: [Tailwind CSS](https://tailwindcss.com/), [Lucide React Icons](https://lucide.dev/)
- **PDF & Reporting**: [jsPDF](https://github.com/parallax/jsPDF), [jspdf-autotable](https://github.com/simonbengtsson/jsPDF-AutoTable)
- **Data Visualization**: [Recharts](https://recharts.org/)
- **Backend API**: [Node.js](https://nodejs.org/), [Express](https://expressjs.com/), [Vercel Serverless Functions](https://vercel.com/docs/functions)
- **Cloud & Auth**: [AWS Amplify Gen 2](https://aws.amazon.com/amplify/), [Amazon Cognito](https://aws.amazon.com/cognito/), [Amazon DynamoDB](https://aws.amazon.com/dynamodb/), [Amazon S3](https://aws.amazon.com/s3/)
- **Payments**: [PhonePe Business PG v2 OAuth](https://developer.phonepe.com/) (`/api/phonepe/*`)

---

## 📄 License

Proprietary — All rights reserved by **Pooja Coconut Scan AI** & **Obaidhur Rahaman**. Unauthorized copying, distribution, or reverse engineering is strictly prohibited.

---

## 👨‍💻 Author, Engineering Scope & Hiring Availability

**Obaidhur Rahaman** — **Full-Stack Developer · Cloud & Fintech Architect (React 19 · AWS · PhonePe PG v2)**  
**Education:** B.E. ECE (Anna University Regional Campus Madurai) · Diploma CSE · Webflow & UI/UX Certified  
**Languages:** Tamil · English · Hindi  

- **Project Verified Impact (`pooja-admin-portal`):** 100,000-user capacity health telemetry, multimodal S3 Photo/Video/Audio inspection playback, SCN-... & Photo/Video/Sound Fail filters, visual jsPDF 7-day audit reports, Cognito RBAC, PhonePe PG v2 serverless OAuth/webhooks & India DPDP Act 2023 compliance.
- **Career Transition — Immediate Joining (Currently Working):** Seeking a stronger **career growth opportunity** and ready for an **immediate / fast-track transition** across full-time, hybrid, on-site, or remote roles:
  - **Priority 1 (India):** **Chennai · Madurai · Coimbatore · Tamil Nadu · Bengaluru**
  - **Priority 2 (APAC):** **Singapore** *(Open to relocation / remote)*
  - **Priority 3 (GCC):** **Dubai (UAE) · Abu Dhabi · Saudi Arabia (Riyadh / Jeddah / KSA)**

<div align="center">

[![Career Switch](https://img.shields.io/badge/Career_Switch-Immediate_Transition-10B981?style=for-the-badge&logo=checkmarx&logoColor=white)](mailto:rahaman171920@gmail.com)
[![Portfolio](https://img.shields.io/badge/Portfolio-rahaman1721.framer.website-6366F1?style=for-the-badge&logo=framer&logoColor=white)](https://rahaman1721.framer.website)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-obaidhur--rahaman--1721z-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/obaidhur-rahaman-1721z)
[![Email](https://img.shields.io/badge/Email-rahaman171920@gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:rahaman171920@gmail.com)

<br/>

[![GitHub Profile](https://img.shields.io/badge/Explore_All_Repositories-github.com%2Frahaman1721-0F172A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/rahaman1721)

</div>

### 🔍 ATS Search Tags & Hiring Hashtags
#FullStackDeveloper #React19 #NodeJS #AWSAmplify #DynamoDB #Cognito #PhonePeUPI #FinTech #AgriTech #AppSec #ChennaiJobs #MaduraiJobs #SingaporeTech #DubaiJobs #SaudiArabiaJobs #ImmediateJoiner

<div align="center">
  <sub>Designed, Engineered & Security-Verified by Obaidhur Rahaman © 2026</sub>
</div>
