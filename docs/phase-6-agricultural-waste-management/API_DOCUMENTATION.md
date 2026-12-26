# Phase 6 — Backend API Documentation

All `/api/waste/*` endpoints are mounted in `backend/server.js` via `app.use('/api/waste', wasteRoutes)` and enforce `verifyToken` + `checkRole(['Farmer'])`. Ownership is always derived from `req.user._id`.

## Endpoint Inventory

| HTTP Method | Endpoint | Purpose | Auth | Role | Success Status |
|---|---|---|---|---|---|
| `GET` | `/api/waste/overview` | Aggregated waste KPIs, distributions, workflow counts, records, processing, compost, issues, trend, insights | JWT | Farmer | `200` |
| `GET` | `/api/waste/records` | List farmer waste records (optional `category`, `status` query filters) | JWT | Farmer | `200` |
| `GET` | `/api/waste/records/:id` | Get single waste record with allocated/available kg and linked processing records | JWT | Farmer | `200` |
| `POST` | `/api/waste/records` | Register a new waste record | JWT | Farmer | `201` |
| `PATCH` | `/api/waste/records/:id` | Update fields, categorization, status, or quantity (with reason) | JWT | Farmer | `200` |
| `PATCH` | `/api/waste/records/:id/archive` | Archive a waste record (blocked if active allocations remain) | JWT | Farmer | `200` |
| `DELETE` | `/api/waste/records/:id` | Disabled to preserve audit history | JWT | Farmer | `405` |
| `POST` | `/api/waste/records/:id/issues` | Report a quantity/data issue (`Under Review`) | JWT | Farmer | `201` |
| `PATCH` | `/api/waste/records/:id/issues/:issueCode` | Resolve an issue (`Corrected` or `Dismissed`) | JWT | Farmer | `200` |
| `GET` | `/api/waste/processing` | List processing allocations (populated waste & compost batch refs) | JWT | Farmer | `200` |
| `POST` | `/api/waste/processing` | Allocate available waste to Composting, Recycling, Other Utilization, or Disposal | JWT | Farmer | `201` |
| `PATCH` | `/api/waste/processing/:id/cancel` | Cancel an active allocation and release available quantity | JWT | Farmer | `200` |
| `GET` | `/api/waste/compost` | List compost batches with dynamic `inputWasteKg` and `conversionRatePct` | JWT | Farmer | `200` |
| `GET` | `/api/waste/compost/:id` | Get single compost batch with linked active allocations | JWT | Farmer | `200` |
| `POST` | `/api/waste/compost` | Create a compost batch | JWT | Farmer | `201` |
| `PATCH` | `/api/waste/compost/:id` | Update or complete a compost batch | JWT | Farmer | `200` |
| `PATCH` | `/api/waste/compost/:id/archive` | Archive a compost batch | JWT | Farmer | `200` |
| `GET` | `/api/report/farmer-analysis` | Smart Report multi-module analysis including `modules.wasteManagement` | JWT | Farmer / Admin | `200` |

---

## Request, Validation & Error Behavior

### Quantity & Unit Conversion
- Supported `displayUnit` values: `kg` (`× 1`), `Quintals` (`× 100`), `Tonnes` (`× 1000`).
- Canonical quantities are stored in `kg` (`generatedQuantityKg`, `quantityKg`, `outputCompostKg`), rounded to 2 decimal places (`round2`).

### Waste Records (`/api/waste/records`)
- **`POST /api/waste/records`:**
  - Required: `itemName`, `category` (`Crop Residue`, `Organic Waste`, `Processing Waste`, `Animal Waste`, `Other Waste`), `recordedDate` (`YYYY-MM-DD`), positive finite `generatedQuantity` (or `generatedQuantityKg`).
  - Optional: `wasteCode` (auto-generated `WST-YYYY-NNN` if omitted), `sourceCrop`, `cropCycleId`, `harvestRecordId`, `displayUnit`, `notes`.
  - Ownership checks: `cropCycleId` and `harvestRecordId` must belong to `req.user._id` (`404` otherwise). Duplicate `wasteCode` per farmer returns `409`.
- **`PATCH /api/waste/records/:id`:**
  - Rejects archived records (`409`). Rejects `status: 'Archived'` (`400`, must use `/archive`).
  - Rejects quantity reduction below active `allocatedKg` (`409`). Requires `reason` when `generatedQuantityKg` changes (`400`). Appends to `auditHistory`.
- **`PATCH /api/waste/records/:id/archive`:**
  - Rejects (`409`) if `activeCount > 0`. Sets `isArchived: true`, `archivedAt`, `status: 'Archived'`, and appends `Record Archived` to `auditHistory`.

### Waste Issues (`/api/waste/records/:id/issues`)
- **`POST /api/waste/records/:id/issues`:** Requires positive finite `reportedQtyKg` and `reason`. Rejects archived records (`409`). Generates `WIC-<last3>-<seq>`.
- **`PATCH /api/waste/records/:id/issues/:issueCode`:** Accepts `action: 'Corrected' | 'Dismissed'`, `correctedQtyKg` (required positive finite for `Corrected`, cannot be `< allocatedKg` -> `409`), and `resolvedNote`. Rejects already-resolved issues (`409`). Updates `auditHistory`.

### Processing Allocations (`/api/waste/processing`)
- **`POST /api/waste/processing`:**
  - Required: `wasteRecordId`, `processCategory` (`Composting`, `Recycling`, `Other Utilization`, `Disposal`), `method`, `processedDate` (`YYYY-MM-DD`), positive finite `quantity`/`quantityKg`.
  - `compostBatchId` is allowed **only** when `processCategory === 'Composting'` (`400` otherwise) and cannot target `Completed` or `Archived` batches (`409`).
  - Protected by `withWasteLock(wasteRecordId)` + post-write invariant check: returns `409` if `allocatedKg + quantityKg > generatedQuantityKg` or if waste record is archived.
- **`PATCH /api/waste/processing/:id/cancel`:**
  - Sets `status: 'Cancelled'` (`409` if already cancelled). Recalculates `WasteRecord.status` (`In Processing` if remaining `allocatedKg > 0`, else `Registered`).

### Compost Batches (`/api/waste/compost`)
- **`POST /api/waste/compost`:** Requires `batchName`, `startDate` (`YYYY-MM-DD`), `targetMaturationDays >= 1`, `outputCompostKg >= 0`. Auto-generates `batchCode` (`CMP-YYYY-NNN`) if omitted; duplicate returns `409`.
- **`PATCH /api/waste/compost/:id`:** Updates `batchName`, `startDate`, `targetMaturationDays`, `outputCompostKg`, `completedDate`, `notes`, `status` (`Composting`, `Maturation`, `Completed`). Model pre-validate requires valid `YYYY-MM-DD` `completedDate` when `status === 'Completed'`.
- **`PATCH /api/waste/compost/:id/archive`:** Rejects (`409`) if active linked processing allocations exist and `batch.status !== 'Completed'`.

### Smart Report Integration (`GET /api/report/farmer-analysis`)
- Query parameters: `period` (`all`, `today`, `7days`, `30days`, `custom`), `startDate`, `endDate`, `targetUserId`/`farmerId` (Admin only; Farmers targeting another user receive `403`).
- Returns `modules.wasteManagement` with `hasActivity`, `reportingPeriod`, `dateRange`, `totalWasteGeneratedKg`, `wasteRecycledKg`, `compostInputKg`, `compostProducedKg`, `otherUtilizationKg`, `wasteDisposedKg`, `wasteUtilizationRatePct`, `categoryDistribution`, `processingMethodDistribution`, `compostBatchSummary`, `issueSummary`, `archivedCount`, `archivedKg`, and `monthlyTrend`.
- Applies the same date-range bounds to `WasteRecord.recordedDate`, `WasteProcessing.processedDate`, and `CompostBatch.completedDate || startDate`.

### Standard Error Status Codes
- `400`: Invalid ObjectId, missing/invalid fields, invalid enum/date, non-positive quantity.
- `401`: Missing, invalid, or expired JWT.
- `403`: Non-Farmer role on `/api/waste/*` or Farmer targeting another farmer on `/api/report/farmer-analysis`.
- `404`: Record/batch/cycle/harvest not found or owned by another farmer.
- `405`: `DELETE /api/waste/records/:id`.
- `409`: Duplicate code, over-allocation, concurrent conflict, archive/edit blocked by active allocations, or archived record mutation.
- `500`: Unexpected server error.
