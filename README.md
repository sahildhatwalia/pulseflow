# PulseFlow

> **Real-time Emergency Department & Casualty Queue Prediction System** — AI-assisted triage decision support, dynamic ESI 1–5 wait-time forecasting, atomic exam bay management, and multilingual elder-friendly lobby displays for Indian & global healthcare teams.

---

## Architecture Overview

PulseFlow is structured as a single-repository Express + Vite React 19 application:

- **Frontend (`client/src/`)**: React 19 + Vite 8 + Tailwind CSS v4 + React Router v7 (`lazy`-loaded routes) + Recharts + Motion (`prefers-reduced-motion` aware) + Socket.io Client.
  - **Design System (`client/src/components/ui/`)**: Semantic ESI 1–5 tokens (`1` Red, `2` Orange, `3` Amber, `4` Green, `5` Blue), `Inter` + `JetBrains Mono` (`tabular-nums`), light/dark theme (`ThemeProvider`), and 15+ accessible UI primitives.
  - **Indian Hospital & Elder Accessibility (`client/src/context/LanguageContext.jsx`)**: Live translation switcher (`English`, `हिन्दी`, `मराठी`, `தமிழ்`, `বাংলা`), **Senior Citizen Mode (60+)** typography boost, **108 / 112** emergency callouts, ABHA ID optional intake, and Web Speech API (`speechSynthesis`) voice readout.
- **Backend (`server/src/`)**: Node.js + Express 4 + Socket.io 4 + Mongoose 9 + `bcryptjs` + `jsonwebtoken` + `zod` + `helmet` + `cors` + `express-rate-limit` + `groq-sdk`.
  - **Database Layer (`server/src/db-mongo.js` & `server/src/db.js`)**: Indexed Mongoose models with atomic conditional/transactional exam bay locks to prevent double-booking, plus automatic fallback to an in-memory hospital store when MongoDB is unavailable.
  - **AI & Wait-Time Engine (`server/src/ai.js`, `server/src/predictionEngine.js`)**: Zero-PHI Groq LLM triage suggestions validated by Zod (with 8s timeout, single retry, and deterministic clinical rule-based fallback) paired with dynamic ESI + physician velocity + bed saturation wait-time recalculation.

---

## Screenshots

| Screen | Placeholder |
|---|---|
| Command Dashboard | `![Dashboard Screenshot](./docs/screenshots/dashboard.png)` |
| Live Queue (Table & Kanban) | `![Live Queue Screenshot](./docs/screenshots/live-queue.png)` |
| Intake & AI Triage Assistant | `![AI Triage Screenshot](./docs/screenshots/intake-triage.png)` |
| Public Multilingual Lobby Board | `![Public Lobby Screenshot](./docs/screenshots/lobby-display.png)` |

---

## Setup & Local Development

### Prerequisites
- **Node.js** `v18+`
- **Groq API Key** (`GROQ_API_KEY`)
- **MongoDB** (optional; falls back cleanly to in-memory storage if local MongoDB is not running or `USE_MEMORY_DB=true`)

### Installation & Startup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in required secrets (`JWT_SECRET` and `GROQ_API_KEY` — the server fails fast on startup if either is missing):
   ```bash
   cp .env.example .env
   ```

3. **Seed database (idempotent)**
   ```bash
   npm run seed
   ```

4. **Start development server (Express API + Vite HMR + Socket.io)**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

### Production Build & Start
```bash
npm run build
NODE_ENV=production npm run start
```

### Linting, Formatting & Tests
```bash
npm run lint     # ESLint across client & server
npm run format   # Prettier formatting
npm run test     # Vitest unit & React Testing Library tests
```

---

## Demo Credentials

All pre-seeded accounts use `bcryptjs`-hashed passwords. Demo password for every seeded account: **`Password@123`**

| Role | Email | Permissions |
|---|---|---|
| **Administrator** | `admin@pulseflow.health` | Full command, priority overrides, department settings, audit logs, database reset |
| **Clinical Supervisor** | `supervisor@pulseflow.health` | Department oversight, overrides, audit logs, clinical queue |
| **Physician (MD)** | `doctor@pulseflow.health` | Live queue, vitals, AI triage, exam bay placement, discharge |
| **Charge Nurse** | `nurse@pulseflow.health` | Intake, AI triage, priority overrides, exam bay assignment |
| **Receptionist** | `reception@pulseflow.health` | Patient check-in, bay status updates, analytics |
| **Urgent Care Staff** | `staff@pulseflow.health` | Clinical queue & triage workflow (`dept-uc`) |
| **Patient** | `patient@pulseflow.health` | Patient Care Portal (`/portal`), personal token tracking, self check-in |

Public unauthenticated lobby & token tracker: **`/patient`**

---

## API Reference

### Public Endpoints (Zero PHI)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/public/wait-times` | Department wait times, open bay counts, surge levels |
| `GET` | `/api/public/track/:token` | De-identified status, care stage, and predicted wait for a token |
| `POST` | `/api/auth/login` | Email + bcrypt password authentication returning JWT |
| `POST` | `/api/auth/register` | Validated onboarding registration returning JWT |

### Authenticated Endpoints (`Authorization: Bearer <token>`)
| Method | Endpoint | Allowed Roles | Description |
|---|---|---|---|
| `GET` | `/api/auth/me` | Any authenticated | Current decoded user claims |
| `POST` | `/api/auth/refresh` | Any authenticated | Re-issue fresh 8h JWT |
| `GET` | `/api/departments` | Any authenticated | List clinical units |
| `PATCH` | `/api/departments/:id` | Admin, Supervisor | Update staffing counts or EMS diversion status |
| `GET` | `/api/queue` | Any authenticated | Staff receives masked DTO; Patient receives sanitized public DTO |
| `POST` | `/api/queue/checkin` | Any authenticated | Register patient intake & recalculate queue waits |
| `PATCH` | `/api/queue/:id/status` | Staff roles | Advance status, discharge, or atomically assign exam bay |
| `POST` | `/api/queue/:id/override-priority` | Admin, Supervisor, Nurse | Manual ESI/score override with mandatory clinical rationale |
| `POST` | `/api/patients/:id/reveal-phi` | Staff roles | Logged PHI access returning protected patient fields |
| `POST` | `/api/triage/predict` | Clinical roles | Zero-PHI Groq AI ESI prediction with Zod schema & clinical fallback |
| `GET` | `/api/rooms` | Any authenticated | List exam bays |
| `PATCH` | `/api/rooms/:id` | Staff roles | Transition bay state (`vacant`, `cleaning`, `blocked`, `occupied`) |
| `GET` | `/api/analytics` | Staff roles | Live aggregated KPIs, surge buckets, and ESI distribution (`?range=today|7d|30d|custom`) |
| `GET` | `/api/audit-logs` | Admin, Supervisor | Tamper-hashed audit trail (overrides, PHI reveals, logins, intakes) |
| `POST` | `/api/simulate-arrival` | Clinical roles | Simulate inbound 108 EMS or urgent walk-in patient |
| `POST` | `/api/reset-data` | Administrator | Re-seed initial hospital dataset |

### Socket.io Events (JWT Authenticated Handshake)
- **Room scoping**: Connections join `facility:<facilityId>`.
- **Server → Client**: `queue:sync`, `queue:updated`, `patient:created`, `room:assigned`, `override:applied`, `patient:called`.
