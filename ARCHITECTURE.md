# Architecture Overview — pooja-admin-portal

> **Project:** 🥥 Pooja Coconut Scan AI — Enterprise Admin & B2B Trading Portal  
> **Classification:** AgriTech Edge AI Mobile & Enterprise Cloud Platform  
> **Last Verified:** 2026-12-21

## 1. System Structure
- **Repository Footprints:** `124` tracked files across top-level directories:
- `.github/`
- `api/`
- `assets/`
- `docs/`
- `public/`
- `screenshots/`
- `scripts/`
- `server/`
- `src/`
- **Detected Stack & Libraries:** @aws-amplify/ui-react, @aws-sdk/client-cognito-identity-provider, @eslint/js, @types/react, @types/react-dom, @vercel/analytics, @vitejs/plugin-react, autoprefixer, aws-amplify, clsx, cors, eslint
- **Automation & CI:** `.github/workflows/ci.yml`

## 2. Logical Data & Control Flow

```mermaid
flowchart LR
    User["User / Reviewer Client"] --> Surface["Presentation / Entry Layer (pooja-admin-portal)"]
    Surface --> Core["Core Processing / Static Assets / Domain Rules"]
    Core --> Storage["Persistence / Output Layer"]
```

## 3. Architectural Boundaries & Design Principles
- **Separation of Concerns:** UI views, domain logic, configuration templates, and security documentation live in distinct directories with zero mixed secret material.
- **Configuration Hygiene:** Runtime credentials (where applicable) are excluded via `.gitignore` and injected solely through server/build environment variables—never bundled into tracked source files.
- **Verification Discipline:** Repository changes follow branch-based PR review and automated status checks before landing on `main`.
