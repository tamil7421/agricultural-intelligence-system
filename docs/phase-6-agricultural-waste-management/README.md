# Phase 6 — Agricultural Waste Management

## Overview
The **Agricultural Waste Management** module enables farmers to track, categorize, correct, process, recycle, compost, dispose, and archive agricultural waste in MongoDB within the **Web-Based Agricultural Intelligence System**.

## Implemented Features
- **Dashboard Overview & Live KPIs:** Total Waste Generated, Waste Recycled (kg & %), Compost Produced (kg), Other Utilization (kg), Waste Disposed (kg & %), and Waste Utilization Rate (%).
- **Waste Registration & Lifecycle (`Register → Categorize → Correct → Segregate → Process → Reuse/Recycle → Compost → Dispose → Archive`):**
  - Register waste with optional auto-generated `wasteCode` (`WST-YYYY-NNN`), category, source crop, recorded date, quantity/unit (`kg`, `Quintals`, `Tonnes`), notes, and optional `CropCycle` / `HarvestRecord` links.
  - Search by item name, waste code, or source crop; filter by category and status; sort by recorded date.
  - Edit & categorize waste records with mandatory reason when modifying generated quantity, and protection against reducing quantity below active processing allocations.
  - Safe archiving (`PATCH /api/waste/records/:id/archive`) preserving audit and processing history; permanent deletion (`DELETE`) is disabled (`405`).
- **Waste Processing & Allocation:**
  - Allocate available waste across `Composting`, `Recycling`, `Other Utilization`, and `Disposal`.
  - Optional `CompostBatch` linking (restricted to `Composting` allocations).
  - Safe cancellation (`PATCH /api/waste/processing/:id/cancel`) releasing allocated quantities back to the waste record.
- **Compost Batch Lifecycle:**
  - Create batches with auto-generated `batchCode` (`CMP-YYYY-NNN`), start date, and target maturation days.
  - Dynamic `inputWasteKg` derived from active linked `Composting` allocations.
  - Record actual `outputCompostKg` and `completedDate` upon completion to compute `conversionRatePct`.
  - Safe batch archiving.
- **Waste Issue & Correction:**
  - Report quantity discrepancies (`Under Review`) and resolve as `Corrected` or `Dismissed` with resolution notes and append-only `auditHistory`.
- **Visualizations & Bilingual UI:**
  - SVG Category Distribution Donut, Workflow Status counts, Utilization Summary bars, Monthly Waste Trend SVG, and verified Waste Insights (without fabricated `CO₂e` values).
  - Full **English (`en`)** and **Tamil (`ta`)** UI and Smart Report translations.
  - Loading, empty, error, and retry states across desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`).

## Architecture
- **Frontend (`frontend/src/components/AgriculturalWasteManagement.jsx` & `.css`):** Communicates with `/api/waste/*`, `/api/calendar/cycles`, and `/api/harvest/records` via `apiFetch` (`frontend/src/utils/apiFetch.js`) using JWT headers (`Authorization: Bearer <token>`, `x-auth-token`). Mounted in `frontend/src/App.jsx` under `activeTab === 'waste'` (`/agricultural-waste`).
- **Backend (`backend/routes/waste.js` & `backend/server.js`):** Express router mounted at `/api/waste` behind `verifyToken` and `checkRole(['Farmer'])`.
- **Database (`backend/models/`):** `WasteRecord`, `WasteProcessing`, and `CompostBatch` in MongoDB (`agricultural_intelligence_db`).
- **Integrations:** `backend/routes/report.js` + `frontend/src/Report.jsx`, `frontend/src/components/FarmerDashboard.jsx`, `frontend/src/components/HarvestPostHarvest.jsx`, and `CropCycle` references.

## Quick Setup & Navigation
1. Ensure MongoDB is running (`MONGO_URI` in `backend/.env`).
2. Start backend & frontend via `npm run dev` (from repository root) or `npm run dev:backend` and `npm run dev:frontend`.
3. Sign in as a **Farmer** and select **Agricultural Waste Management** in the sidebar (`/agricultural-waste`), or click **Manage Waste →** from the **Farmer Dashboard** waste summary card.
