<div align="center">

<img src="frontend/public/favicon.svg" alt="Web-Based Agricultural Intelligence System Emblem" width="64" height="64" />

# Web-Based Agricultural Intelligence System

**Intelligent Technology for Smarter Agriculture.**

An AI-powered full-stack agricultural intelligence platform for crop advisory, disease diagnostics, market price intelligence, farm resource planning, and centralized administrative governance.

[![React](https://img.shields.io/badge/React-19.2-15803d?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.2-166534?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522_LTS-14532d?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.2-1e293b?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9.9-15803d?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Status](https://img.shields.io/badge/Status-Active_Development-0f766e?style=flat-square)](#)

[Project Overview](#1-project-overview) • [Features](#4-key-features) • [Architecture](#9-system-architecture) • [Setup](#11-installation-and-setup) • [API Overview](#13-api-overview) • [Screenshots](#15-screenshots)

</div>

---

## 1. Project Overview

The **Web-Based Agricultural Intelligence System** is a full-stack web platform engineered with React, Vite, Node.js, Express, and MongoDB. It unifies farmer-facing decision support tools with an administrative operations suite to manage agricultural modules, platform health, user access, security telemetry, and system configuration.

---

## 2. Problem Statement

Agricultural decision-making is frequently fragmented across disconnected tools for soil and nutrient planning, plant disease identification, weather tracking, market pricing, and post-harvest management. At the same time, platform operators lack centralized telemetry to monitor service reliability, audit administrative actions, and control module availability safely.

---

## 3. Proposed Solution

This platform consolidates farmer workflows and administrative governance into a single role-based web application:

- **Farmer Workspace:** Provides crop and fertilizer recommendations, image-based disease diagnostics, crop calendar and harvest tracking, waste management, weather updates, government scheme discovery, market price insights, and an AI assistant.
- **Administrative Control Plane:** Provides real-time module access control, user and session governance, API telemetry analytics, automated incident monitoring, report generation, and persistent system configuration backed by MongoDB audit trails.

---

## 4. Key Features

- **Role-Based Access Control:** Separate Farmer and Admin experiences enforced by JWT authentication, server-side `UserSession` validation, and `AdminRoute` / `protectAdmin` guards.
- **Runtime Module Enforcement:** Administrators can activate, disable, or place individual farmer modules into maintenance mode dynamically via `SystemModule` records.
- **AI-Assisted Diagnostics & Advisory:** Integrates Google Gemini (`@google/genai`) and Kindwise Plant Identification (`PLANT_API_URL`) alongside structured agronomic rules.
- **Auditability & Telemetry:** Tracks API request buckets (`ApiMetricBucket`), security events (`SecurityEvent`), system incidents (`SystemIncident`), and administrative configuration diffs (`AdminAuditLog`).
- **Safe Data Exports:** Supports CSV, Excel (`ExcelJS`), and PDF (`html2pdf.js`) exports with CSV formula-injection neutralization.

---

## 5. Farmer Dashboard

| Module | Implemented Capabilities |
|---|---|
| **Crop Recommendation** | Soil, climate, and seasonal crop advisory with saved history (`CropRecommendation`) |
| **Fertilizer Recommendation** | Nutrient ratio guidance (`N`, `P`, `K`) and fertilizer planning (`FertilizerRecommendation`) |
| **Crop Disease Detector** | Multer image upload (`.jpg`, `.jpeg`, `.png`, `.webp`, up to 10 MB) with disease analysis (`Detection`) |
| **Crop Calendar & Planner** | Crop lifecycle tracking and scheduled farm activities (`CropCycle`, `FarmActivity`) |
| **Harvest & Post-Harvest** | Harvest batch recording and storage unit tracking (`HarvestRecord`, `StorageUnit`) |
| **Agricultural Waste Management** | Waste logging, processing workflows, and compost batch tracking (`WasteRecord`, `WasteProcessing`, `CompostBatch`) — see [Phase 6 Docs](docs/phase-6-agricultural-waste-management/README.md) |
| **Weather Updates** | Regional weather retrieval via Open-Meteo integration |
| **Government Schemes** | Searchable agricultural scheme catalog (`Scheme`) |
| **Market & Price Insights** | Commodity market records (`MarketPrice`) with scheduled daily synchronization (`MarketSyncLog`) |
| **Product Recommendation** | Agricultural input and product catalog (`Product`) |
| **AI Assistant** | Conversational agricultural assistant (`Chat`) |
| **Smart Farmer Report** | Consolidated farmer activity and advisory reporting |
| **Farmer Settings** | Profile, farm details, notification preferences, and password management |

---

## 6. Admin Dashboard

| Administrative Section | Implemented Capabilities |
|---|---|
| **Dashboard Overview** | Platform KPIs, module summary, recent incidents, and quick navigation |
| **User Management** | Farmer and administrator account inspection, role governance, and activity status |
| **Module Control** | Dynamic module lifecycle (`Active`, `Disabled`, `Maintenance`) with `ModuleAccessGuard` enforcement |
| **Usage & Analytics** | API request telemetry, success rates, latency metrics, and module usage distribution |
| **Issue Monitoring** | Automated alert rules (`SystemAlertRule`), incident tracking (`SystemIncident`), and resolution workflows |
| **Reports & Insights** | 7d / 30d / 90d reporting with module-wise summaries, user engagement, and CSV/XLSX/PDF exports |
| **System Administration** | Process runtime health, `AdminAuditLog` exploration, security event summaries, and active session counts |
| **System Settings** | Persistent MongoDB configuration (`SystemSetting`), validation whitelist, change confirmation, and audit diff logging |

---

## 7. AI and Intelligence Features

- **Generative AI Advisory & Chatbot:** Uses `@google/genai` when `GEMINI_API_KEY` is configured to augment crop advisory, fertilizer guidance, and conversational Q&A, with deterministic fallback logic.
- **Plant Disease Identification:** Uses external plant health API integration (`PLANT_API_URL` / `PLANT_API_KEY`) paired with Multer image ingestion and local taxonomy mapping.
- **Automated Incident Detection:** Evaluates API error rates, latency, and service health rules via `systemAlertService` to raise and correlate incidents.

---

## 8. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `19.2`, Vite `8.2`, React Router `7.18`, `@react-oauth/google`, `exceljs`, `html2pdf.js`, `file-saver` |
| **Backend** | Node.js (`>=22.0.0`), Express `5.2`, Mongoose `9.9`, Helmet `8.3`, CORS `2.8`, JSON Web Token `9.0`, `bcryptjs`, Multer `2.2` |
| **Database** | MongoDB (`agricultural_intelligence_db`, 34 collections; local MongoDB for dev, MongoDB Atlas supported via `USE_ATLAS_DB=true`) |
| **External APIs** | Google Identity Services, Google Gemini API (`@google/genai`), Kindwise Plant ID API, Open-Meteo API, Data.gov.in Market API |
| **Deployment Configs** | `frontend/vercel.json` (Vercel SPA rewrites), `GET /api/health` & `engines.node` (Render Web Service readiness) |

---

## 9. System Architecture

```mermaid
flowchart LR
    User["Farmer / Admin Browser"] -->|"HTTPS / SPA"| Frontend["React 19 + Vite Frontend"]
    Frontend -->|"REST + Bearer JWT"| Backend["Node.js + Express 5 API"]

    subgraph Security["Backend Middleware & Guards"]
        Helmet["Helmet + Strict CORS"]
        Auth["JWT + UserSession Guard"]
        ModuleGuard["ModuleAccessGuard"]
        RateLimit["IP Rate Limiter + Telemetry"]
    end

    Backend --- Security
    Backend -->|"Mongoose 9.9"| DB[("MongoDB\nagricultural_intelligence_db")]
    Backend -->|"Static /uploads"| Uploads[("Upload Storage\nUPLOAD_DIR")]
    Backend -->|"HTTPS"| External["Gemini AI / Kindwise / Open-Meteo / Google OAuth"]
```

---

## 10. Project Structure

Folder-level documentation: [Backend README](backend/README.md) • [Frontend README](frontend/README.md) • [Docs Index](docs/README.md) • [Scripts README](scripts/README.md)

```text
WEB-BASED-AGRICULTURAL-INTELLIGENCE-SYSTEM/
├── backend/
│   ├── config/
│   │   ├── dbConfig.js          # Local / Atlas DB selector (USE_ATLAS_DB) & URI masking
│   │   ├── jwtConfig.js         # Fail-closed JWT_SECRET startup guard
│   │   ├── proxyConfig.js       # Reverse proxy trust validation (TRUST_PROXY_HOPS)
│   │   ├── securityConfig.js    # Helmet & fail-closed HTTPS CORS allowlist
│   │   └── uploadConfig.js      # Configurable Multer/static UPLOAD_DIR resolver
│   ├── constants/               # Domain constants
│   ├── controllers/             # Route controllers
│   ├── data/                    # Reference datasets (daily snapshots gitignored)
│   ├── middleware/              # Auth, module enforcement, rate limiting, telemetry
│   ├── models/                  # Mongoose schemas (User, SystemSetting, SystemModule, etc.)
│   ├── routes/                  # Modular Express API routers
│   ├── scripts/                 # Maintenance, verification, and testAtlasConnection.js
│   ├── services/                # Alert correlation, session, security, and role services
│   ├── utils/                   # Activity logger, IP resolver, market sync scheduler
│   ├── crop.js                  # Crop recommendation routes
│   ├── detection.js             # Disease detection & Multer upload routes
│   ├── fertilizer.js            # Fertilizer recommendation routes
│   ├── package.json
│   └── server.js                # Express entry point & /api/health
├── frontend/
│   ├── public/                  # Static agricultural imagery & favicon.svg
│   ├── src/
│   │   ├── components/          # Farmer & Admin dashboard components
│   │   ├── config/apiConfig.js  # VITE_API_BASE_URL configuration
│   │   ├── pages/               # AdminDashboard, login/registration views
│   │   ├── utils/apiFetch.js    # Authenticated fetch wrapper
│   │   ├── App.jsx              # BrowserRouter & AdminRoute protection
│   │   └── main.jsx
│   ├── package.json
│   ├── vercel.json              # Vercel SPA rewrite fallback
│   └── vite.config.js
├── docs/
│   ├── phase-6-agricultural-waste-management/
│   └── screenshots/
│       ├── admin-dashboard.png
│       └── farmer-dashboard.png
├── scripts/
│   └── dev-runner.js            # Concurrent local development runner
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 11. Installation and Setup

### Prerequisites
- **Node.js** `>= 22.0.0` (LTS)
- **npm**
- **MongoDB** (local MongoDB Community Server for development, or MongoDB Atlas)
- **Git**

### Install Dependencies

```bash
git clone https://github.com/tamil7421/agricultural-intelligence-system.git
cd agricultural-intelligence-system

# Root dev runner
npm install

# Backend dependencies
npm install --prefix backend

# Frontend dependencies
npm install --prefix frontend
```

### Run Locally

```bash
npm run dev
```

| Service | Local URL |
|---|---|
| Frontend (Vite) | `http://localhost:5173` |
| Backend API (Express) | `http://localhost:5000` |
| Health Endpoint | `http://localhost:5000/api/health` |

---

## 12. Environment Configuration

Copy placeholders from [`.env.example`](.env.example) into `backend/.env` and `frontend/.env` (never commit `.env` files).

### Backend (`backend/.env` / Render)

| Variable | Description |
|---|---|
| `PORT` | Backend HTTP port (default `5000`) |
| `NODE_ENV` | `development` or `production` (enforces fail-closed security guards in production) |
| `USE_ATLAS_DB` | `false` (default, uses `MONGO_URI`) or `true` (requires `MONGODB_URI`) |
| `MONGO_URI` | Local MongoDB URI (`mongodb://127.0.0.1:27017/agricultural_intelligence_db`) |
| `MONGODB_URI` | MongoDB Atlas `mongodb+srv://...` connection string (used when `USE_ATLAS_DB=true`) |
| `JWT_SECRET` | High-entropy secret (`>= 32` characters required in production) |
| `CORS_ORIGINS` | Comma-separated `https://` allowed frontend origins in production |
| `TRUST_PROXY_HOPS` | Reverse proxy hop count (e.g., `1` behind Render load balancer) |
| `UPLOAD_DIR` | Optional persistent upload directory path (defaults to `<repo_root>/uploads`) |
| `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID |
| `GEMINI_API_KEY` | Google Gemini API key (optional AI enrichment) |
| `PLANT_API_URL` / `PLANT_API_KEY` | Kindwise plant disease identification API credentials |
| `DATA_GOV_IN_API_KEY` | Optional market price synchronization key |

### Frontend (`frontend/.env` / Vercel)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL without trailing slash (defaults to `http://localhost:5000`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Web Client ID |

---

## 13. API Overview

All application routes are mounted in [`backend/server.js`](backend/server.js):

- **System & Health:** `GET /api/health` (`200` connected / `503` disconnected), `GET /api/modules/status`
- **Authentication & Users:** `/api/users`
- **Agronomy & AI Modules:** `/api/crop`, `/api/fertilizer`, `/api/detection`, `/api/chatbot`, `/api/advisory`
- **Farm Operations:** `/api/calendar`, `/api/harvest`, `/api/waste`, `/api/report`
- **Information & Markets:** `/api/weather`, `/api/schemes`, `/api/market`, `/api/products`
- **Admin Control Plane (`protectAdmin`):** `/api/admin` (including `/system-settings`, `/system-settings/overview`, `/system-administration/overview`, `/reports-insights/overview`)

---

## 14. Security

- **Fail-Closed Startup Guards:** Production startup halts if `JWT_SECRET` is weak/missing or `CORS_ORIGINS` is unset, wildcard (`*`), or non-HTTPS.
- **Session & Role Enforcement:** Admin endpoints verify JWT signature, `tokenVersion`, active `UserSession` records, and `Admin` role.
- **Input & Settings Whitelisting:** `PUT /api/admin/system-settings` rejects unknown fields and invalid types with HTTP `400` and records before/after diffs in `AdminAuditLog`.
- **HTTP Hardening:** Helmet sets `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `COOP: same-origin-allow-popups`, and production HSTS (`180` days).
- **Safe Exports:** CSV exports neutralize formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).

---

## 15. Screenshots

<div align="center">

### Farmer Dashboard
<img src="docs/screenshots/farmer-dashboard.png" alt="Farmer Dashboard Preview" width="92%" />

*Centralized farmer workspace featuring module navigation, crop advisories, weather insights, and activity summaries.*

<br />

### Admin Dashboard
<img src="docs/screenshots/admin-dashboard.png" alt="Admin Dashboard Preview" width="92%" />

*Administrative control plane displaying platform KPIs, module status, system alerts, and operational governance.*

</div>

---

## 16. Future Enhancements

- Complete cloud deployment on Vercel (frontend), Render (backend), and MongoDB Atlas (database).
- Migrate uploaded disease-detection images to durable cloud object storage or a mounted Render Persistent Disk (`UPLOAD_DIR`).
- Add an automated backup and restore scheduler.
- Expand GIS/spatial farm visualization and automated multi-region weather alerts.

---

## 17. Contribution Guidelines

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Keep `.env` files, API keys, and `uploads/` excluded from commits.
3. Run backend syntax checks (`node --check backend/server.js`) and frontend build verification (`npm run build --prefix frontend`) before submitting a Pull Request.

---

## 18. License

No open-source license has been selected for this repository yet. All rights remain with the repository owner.
