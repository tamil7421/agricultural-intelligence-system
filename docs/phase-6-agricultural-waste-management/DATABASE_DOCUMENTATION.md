# Phase 6 — MongoDB Database Documentation

Phase 6 introduces three MongoDB models in `backend/models/` without modifying any existing Phases 1–5 schemas.

## Models Overview

### 1. `WasteRecord` (`backend/models/WasteRecord.js`)
- **Ownership & Identification:** `userId` (ObjectId ref `User`, required, indexed), `wasteCode` (String, required, uppercase, max 40), `itemName` (String, required, max 120).
- **Classification & Links:** `category` (`Crop Residue`, `Organic Waste`, `Processing Waste`, `Animal Waste`, `Other Waste`), `sourceCrop` (String, max 100), `cropCycleId` (ObjectId ref `CropCycle`, default `null`), `harvestRecordId` (ObjectId ref `HarvestRecord`, default `null`).
- **Quantities & Status:** `recordedDate` (`YYYY-MM-DD`), `generatedQuantityKg` (Number `>= 0.1`, finite positive), `displayUnit` (`kg`, `Quintals`, `Tonnes`), `status` (`Registered`, `Categorized`, `In Processing`, `Utilized`, `Disposed`, `Archived`), `notes` (max 500), `isArchived` (Boolean), `archivedAt` (Date).
- **Embedded Subdocuments:**
  - `issues[]`: `issueCode`, `reportedQtyKg`, `correctedQtyKg`, `reason`, `status` (`Under Review`, `Corrected`, `Dismissed`), `reportedAt`, `resolvedAt`, `resolvedNote`.
  - `auditHistory[]`: `action`, `previousQtyKg`, `newQtyKg`, `reason`, `changedAt`.
- **Indexes:**
  - `{ userId: 1, wasteCode: 1 }` (`unique: true`)
  - `{ userId: 1, recordedDate: -1 }`
  - `{ userId: 1, category: 1, status: 1 }`

### 2. `WasteProcessing` (`backend/models/WasteProcessing.js`)
- **Fields:** `userId` (ObjectId ref `User`, required, indexed), `wasteRecordId` (ObjectId ref `WasteRecord`, required), `compostBatchId` (ObjectId ref `CompostBatch`, default `null`), `processCategory` (`Composting`, `Recycling`, `Other Utilization`, `Disposal`), `method` (String, max 100), `quantityKg` (Number `>= 0.1`, finite positive), `processedDate` (`YYYY-MM-DD`), `status` (`Active`, `Cancelled`), `notes` (max 500).
- **Validation Hook:** `compostBatchId` is permitted only when `processCategory === 'Composting'`.
- **Indexes:**
  - `{ userId: 1, wasteRecordId: 1, status: 1 }`
  - `{ userId: 1, processCategory: 1, processedDate: -1 }`
  - `{ userId: 1, compostBatchId: 1, status: 1 }`

### 3. `CompostBatch` (`backend/models/CompostBatch.js`)
- **Fields:** `userId` (ObjectId ref `User`, required, indexed), `batchCode` (String, required, uppercase, max 40), `batchName` (String, required, max 120), `startDate` (`YYYY-MM-DD`), `targetMaturationDays` (Number `>= 1`), `outputCompostKg` (Number `>= 0`), `status` (`Composting`, `Maturation`, `Completed`, `Archived`), `completedDate` (`YYYY-MM-DD` or `null`), `notes` (max 500).
- **Validation Hook:** `status === 'Completed'` requires a valid `YYYY-MM-DD` `completedDate`.
- **Note:** `inputWasteKg` is not stored on the document; it is dynamically aggregated from `Active` `WasteProcessing` records linked to the batch.
- **Indexes:**
  - `{ userId: 1, batchCode: 1 }` (`unique: true`)
  - `{ userId: 1, status: 1 }`

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ WasteRecord : owns
    User ||--o{ WasteProcessing : owns
    User ||--o{ CompostBatch : owns
    CropCycle ||--o{ WasteRecord : "optional cropCycleId"
    HarvestRecord ||--o{ WasteRecord : "optional harvestRecordId"
    WasteRecord ||--o{ WasteProcessing : "allocated via wasteRecordId"
    CompostBatch ||--o{ WasteProcessing : "optional compostBatchId (Composting)"
```
