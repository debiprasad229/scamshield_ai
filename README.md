# ScamShield AI

> **Detect. Explain. Prevent.**

ScamShield AI is a full-stack, AI-powered digital scam detection and prevention platform built as a strict-TypeScript npm workspaces monorepo (`apps/web`, `apps/api`, `packages/shared`).

---

## Key Capabilities

- **4 Hybrid Scam Scanners** (deterministic heuristic engine + Google Gemini AI with automatic deterministic fallback):
  - **Message Scanner** (`POST /api/v1/messages/analyze`) — SMS, chat, and direct-message social-engineering detection.
  - **URL Scanner** (`POST /api/v1/urls/analyze`) — SSRF-hardened URL normalization, structural/domain risk rules, optional Google Safe Browsing checks, and Gemini URL analysis.
  - **Email Analyzer** (`POST /api/v1/emails/analyze`) — Sender, header/SPF/DKIM/DMARC, link, and body impersonation analysis.
  - **Screenshot Analyzer** (`POST /api/v1/images/analyze`) — Magic-byte validated image uploads, `tesseract.js` OCR extraction, and Gemini Vision analysis.
- **Firebase Authentication & MongoDB Atlas Persistence:**
  - Email/Password registration & login, Google Sign-In, and password reset via Firebase Web SDK.
  - Server-side ID token verification (`firebase-admin`) and atomic user provisioning in MongoDB Atlas.
  - Sanitized scan persistence, paginated Scan History (`GET/DELETE /api/v1/scans`), and user-specific Dashboard Statistics (`GET /api/v1/dashboard/stats`).
  - Guest access preserved for public awareness guides and all four scanners.
- **Prevention Center & Scam Reporting:**
  - Interactive educational playbooks across 7 scam categories (`GET /api/v1/awareness/guides`).
  - Authenticated personal incident logging (`POST/GET/DELETE /api/v1/reports`) with cryptographically random reference IDs, best-effort sensitive-pattern redaction, rate limiting, and strict user ownership isolation.

---

## Technology Stack

- **Monorepo:** npm workspaces (`apps/web`, `apps/api`, `packages/shared`)
- **Frontend (`apps/web`):** React 18, Vite 6, TypeScript, Tailwind CSS, shadcn/ui primitives, React Router, TanStack Query, Zustand, Framer Motion, Recharts, Lucide React, Firebase Web SDK
- **Backend (`apps/api`):** Node.js, Express 4, TypeScript, Zod, Mongoose, Helmet, CORS, Multer, Tesseract.js, `@google/genai`, `firebase-admin`
- **Shared (`packages/shared`):** TypeScript types, domain constants, and Zod validation schemas

---

## Project Structure

```text
scamshield-ai/
├── apps/
│   ├── api/                 # Express + TypeScript modular backend
│   └── web/                 # React + Vite + Tailwind CSS frontend
├── packages/
│   └── shared/              # Shared types, schemas, and constants (@scamshield/shared)
├── firebase.json            # Firebase Hosting config (SPA rewrites & headers)
├── .firebaserc              # Firebase project alias (scamshield-ai-6)
├── render.yaml              # Render Node.js web service blueprint
├── tsconfig.base.json       # Shared strict TypeScript config
└── package.json             # Workspace scripts & root dependencies
```

---

## Local Development Setup

### Prerequisites

- Node.js `>= 20.0.0`
- npm `>= 10.0.0`

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the example environment files and populate your credentials (never commit `.env` files):

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

**Backend (`apps/api/.env`):**
- Server: `NODE_ENV`, `PORT`, `API_PREFIX`, `CORS_ORIGIN`, `LOG_LEVEL`
- Database & Auth: `MONGODB_URI`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- Optional AI / Reputation: `GEMINI_API_KEY`, `SAFE_BROWSING_API_KEY`

**Frontend (`apps/web/.env`):**
- `VITE_API_BASE_URL` (leave empty in local dev to use Vite's `/api` proxy, or set to your deployed API origin)
- `VITE_APP_NAME`
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`

### 3. Run Locally

```bash
npm run dev
```

Or run services independently:

```bash
npm run dev:api   # Backend API on http://localhost:4000
npm run dev:web   # Frontend Web on http://localhost:5173
```

### 4. Verify & Build

```bash
npm run typecheck
npm run build
npm test
```

### 5. Deployment

- **Frontend (Firebase Hosting):** `npm run build:web` followed by `firebase deploy --only hosting`
- **Backend (Render):** Configured via `render.yaml` (`npm ci && npm run build -w @scamshield/shared && npm run build -w @scamshield/api` and `npm run start -w @scamshield/api`, health check `/api/v1/health`)
