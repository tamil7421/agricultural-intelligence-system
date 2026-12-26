# Phase 6 — System Integration and Security

## Cross-Module Integrations

### 1. Farmer Dashboard (`frontend/src/components/FarmerDashboard.jsx`)
- Fetches live summary data from `GET /api/waste/overview` via `apiFetch`.
- Displays a compact **Agricultural Waste Management** card with:
  - Total Waste Generated (`kg`)
  - Waste Utilization Rate (`%` or `N/A`)
  - Waste Recycled (`kg`)
  - Compost Produced (`kg`)
  - Pending Waste Issues (count)
  - **Manage Waste →** navigation button opening `/agricultural-waste`.
- Enables the **Waste Report** tile in **Quick Reports** to navigate to Smart Report.
- Existing Farmer Dashboard cards, widgets, and the `progressStats` Farm Progress formula remain unchanged.

### 2. Smart Report (`backend/routes/report.js` & `frontend/src/Report.jsx`)
- `GET /api/report/farmer-analysis` returns a backward-compatible `modules.wasteManagement` section.
- Applies the active `period` (`all`, `today`, `7days`, `30days`, `custom`) and `startDate`/`endDate` filter consistently across `WasteRecord`, `WasteProcessing`, and `CompostBatch`.
- Renders the **Agricultural Waste Management Report** section in `Report.jsx` (EN & TA) with all 7 KPIs, category distribution, processing-method distribution, compost batch summary, issue summary, archived counts, monthly trend, and empty-state notice.

### 3. Crop Calendar (`CropCycle` Linkage)
- `WasteRecord.cropCycleId` optionally references a farmer-owned `CropCycle`.
- The Waste Record Details modal displays the linked `CropCycle` (`cropName (sowingDate • status)`) or `Not Linked`.
- Does not create/modify crop cycles or alter crop-stage calculations.

### 4. Harvest Management (`HarvestRecord` Linkage & `HarvestPostHarvest.jsx`)
- `WasteRecord.harvestRecordId` optionally references a farmer-owned `HarvestRecord`.
- The Waste Record Details modal displays the linked `HarvestRecord` (`batchCode • cropName (harvestDate)`) or `Not Linked`.
- `HarvestPostHarvest.jsx` fetches active waste records read-only and displays **Related Agricultural Waste** inside the Harvest Record Details modal without modifying harvest quantities, storage capacities, or loss calculations.
- Automatic waste record creation from harvest records is not implemented.

---

## Security & Data Integrity Controls

- **Authentication:** Every `/api/waste/*` and `/api/report/farmer-analysis` endpoint requires a valid JWT verified by `verifyToken`. Missing, invalid, or expired tokens return `401`.
- **Role Authorization:** `router.use(verifyToken, checkRole(['Farmer']))` in `backend/routes/waste.js` rejects non-Farmer roles (including `Admin`) with `403`.
- **Ownership Isolation:** Ownership is always derived from `req.user._id` (never from `req.body.userId`). Cross-farmer `WasteRecord`, `WasteProcessing`, `CompostBatch`, `CropCycle`, and `HarvestRecord` references return `404`.
- **Concurrency & Allocation Safeguards:**
  - `withWasteLock(wasteRecordId, fn)` serializes mutations per `WasteRecord` inside a single Node.js process, backed by a post-write invariant check (`allocatedKg <= generatedQuantityKg`) that deletes the over-allocated document and returns `409` if breached.
  - **Limitation:** `withWasteLock` is process-local (in-memory `Map`). Multi-process/cluster deployments require a distributed lock or MongoDB multi-document transactions on a replica set.
- **Immutability & History Preservation:**
  - `DELETE /api/waste/records/:id` returns `405`.
  - Archiving is blocked (`409`) while active processing allocations exist; `auditHistory` and `issues` are preserved across edits and archiving.
