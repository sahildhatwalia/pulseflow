# PulseFlow

> **Real-time Emergency Department & Casualty Queue Prediction System** — AI-assisted triage decision support, dynamic ESI 1–5 wait-time forecasting, atomic exam bay management, and multilingual elder-friendly lobby displays for Indian & global healthcare teams.

---

## Architecture Overview

PulseFlow is structured as a single-repository Express + Vite React 19 application:

- **Frontend (`client/src/`)**: React 19 + Vite 8 + Tailwind CSS v4 + React Router v7 (`lazy`-loaded routes) + Recharts (staff analytics) + Socket.io Client.
  - **Design System (`client/src/components/ui/`, `client/src/index.css`)**: CSS-variable light/dark themes (`#0f6b6b` / `#4fb8b0` primary, `#f7fbfa` / `#0e1b1d` canvas, flat `1px` bordered `16px` cards, `10px` controls, `999px` pills, `3px` accent focus ring), `Atkinson Hyperlegible` (`17px` base typography), `en-IN` 12-hour `am/pm` time formatting, centralized copy (`client/src/i18n/en.js`), and accessible UI primitives (`Button`, `Input`, `Select`, `Card`, `LevelPill`, `Meter`, `StatBox`, `Chip`, `BarChart`, `ThemeToggle`, `Header`, `Footer`).
  - **Public Patient Experience**: Unauthenticated Home / Check Token (`/`), Live Department Waits (`/departments` via `/public` Socket.io updates), and Plan Your Visit (`/plan-visit` hourly wait bar chart & best-arrival tip).
- **Backend (`server/src/`)**: Node.js + Express 4 + Socket.io 4 + Mongoose 9 + `bcryptjs` + `jsonwebtoken` + `zod` + `helmet` + `cors` + `express-rate-limit` + `groq-sdk`.
  - **Database Layer (`server/src/db-mongo.js` & `server/src/db.js`)**: Indexed Mongoose models with atomic conditional/transactional exam bay locks to prevent double-booking, plus automatic fallback to an in-memory hospital store when MongoDB is unavailable.
  - **AI & Wait-Time Engine (`server/src/ai.js`, `server/src/predictionEngine.js`)**: Zero-PHI Groq LLM triage suggestions validated by Zod (with 8s timeout, single retry, and deterministic clinical rule-based fallback) paired with dynamic ESI + physician velocity + bed saturation wait-time recalculation.

---

## Screenshots

| Screen | Placeholder |
|---|---|
| Public Home / Check Token (`/`) | `![Check Token Screenshot](./docs/screenshots/public-home.png)` |
| Live Department Waits (`/departments`) | `![Department Waits Screenshot](./docs/screenshots/department-waits.png)` |
| Plan Your Visit (`/plan-visit`) | `![Plan Visit Screenshot](./docs/screenshots/plan-visit.png)` |
| Staff Command Dashboard (`/dashboard`) | `![Dashboard Screenshot](./docs/screenshots/dashboard.png)` |
| Live Queue & Intake (`/queue`, `/intake`) | `![Live Queue Screenshot](./docs/screenshots/live-queue.png)` |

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

Entry page: **`/`** (and `/login`) · Public unauthenticated pages: **`/check-token`** (Check token), **`/departments`** (Department waits), **`/plan-visit`** (Plan your visit), and **`/patient`** (alias)

---

## API Reference

### Public Endpoints (Zero PHI)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/public/queue/:token` | Sanitized queue status, department, `nowServing`, `patientsAhead`, `estimatedWaitMinutes`, and `room` |
| `GET` | `/api/public/departments` | Live department wait times, `nowServing`, waiting count, `roomLocation`, and `crowdLevel` |
| `GET` | `/api/public/predict?dept=OPD` | Aggregated hourly wait predictions (`8 am – 8 pm`), quietest hour highlight, and visit tip |
| `GET` | `/api/public/samples` | Active non-PHI sample token chips for quick token lookup |
| `GET` | `/api/public/wait-times` | Backward-compatible alias for `/api/public/departments` |
| `GET` | `/api/public/track/:token` | Backward-compatible alias for `/api/public/queue/:token` |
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

### Socket.io Events
- **Staff Namespace (`/`, JWT Authenticated Handshake)**: Connections join `facility:<facilityId>` and receive `queue:sync`, `queue:updated`, `patient:created`, `room:assigned`, `override:applied`, `patient:called`.
- **Public Lobby Namespace (`/public`, Zero PHI)**: Unauthenticated visitors receive `departments:updated` whenever department queues or wait times recalculate.
