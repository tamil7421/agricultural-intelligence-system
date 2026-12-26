# Phase 6 — Deployment, Startup, and Limitations

## Verified Startup & Build Instructions

### Prerequisites
- Node.js (verified on `v25.8.1`)
- MongoDB running locally or accessible via `MONGO_URI`

### Required Environment Variables (`backend/.env`)
*(Values intentionally omitted; configure per environment)*
- `PORT` (defaults to `5000`)
- `MONGO_URI`
- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`
- `GEMINI_API_KEY`
- `PLANT_API_URL`
- `PLANT_API_KEY`

### Commands (Verified in `package.json`, `backend/package.json`, `frontend/package.json`)
- **Start Both Backend & Frontend (Root):**
  - `npm run dev` (runs `node scripts/dev-runner.js`) or `npm run dev:concurrent`
- **Start Backend Only:**
  - `npm run dev:backend` (or `npm start --prefix backend`)
- **Start Frontend Dev Server Only:**
  - `npm run dev:frontend` (or `npm run dev --prefix frontend`)
- **Frontend Production Build:**
  - `npm run build:frontend` (or `npm run build --prefix frontend`)

---

## Known Limitations & Future Recommendations

### A. Required Before Multi-Process / Clustered Production Deployment
1. **Process-Local Allocation Lock (`withWasteLock`):**
   - `backend/routes/waste.js` uses an in-memory `Map` (`wasteLockQueues`) that protects concurrency only within a single Node.js process.
   - Multi-process/cluster deployments require MongoDB replica-set transactions or a distributed lock (e.g., Redis).

### B. Recommended Future Improvements
1. **Frontend Bundle Code Splitting:**
   - The production JS bundle is ~`3.66 MB` (`904.54 kB` gzip). Introducing `React.lazy()` + `Suspense` for heavy modules (`Report.jsx` with `html2pdf.js`/`exceljs`, `AdminDashboard`, `CropCalendarPlanner`, `HarvestPostHarvest`, `AgriculturalWasteManagement`) will reduce initial load size.
2. **Pre-existing ESLint Cleanup:**
   - Clean up the 32 pre-existing lint issues in `frontend/src/App.jsx` (including unused `ModuleComingSoon`) and 10 pre-existing lint issues in `frontend/src/Report.jsx` (lines 1–100).

### C. Optional Enhancements
1. **Automatic Waste Suggestion from Harvest Records:**
   - Provide an optional prompt/workflow to prefill a waste record from a completed harvest record without altering harvest loss or storage calculations.
2. **Verified `CO₂e` Environmental Impact:**
   - Add `CO₂e` savings metrics only if backed by verified, crop- and pathway-specific emission factors.
