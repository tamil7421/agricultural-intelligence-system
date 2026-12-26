# Phase 6 — Business Logic and KPI Documentation

## Waste Lifecycle
`Register → Categorize → Correct → Segregate → Process → Reuse / Recycle → Compost → Dispose → Archive`

## Unit Conversion Rules
- All canonical quantities are stored and aggregated in **kilograms (`kg`)**, rounded to 2 decimal places (`round2`).
- Input conversion factors:
  - `kg`: `× 1`
  - `Quintals`: `× 100`
  - `Tonnes`: `× 1000`

## Quantity & KPI Formulas

1. **Available Waste (per WasteRecord):**
   $$\text{Available Waste (kg)} = \max(0, \text{Generated Quantity (kg)} - \sum \text{Active Processing Allocations (kg)})$$

2. **Total Waste Generated:**
   $$\text{Total Waste Generated (kg)} = \sum \text{generatedQuantityKg (non-archived records)}$$

3. **Waste Recycled:**
   $$\text{Waste Recycled (kg)} = \sum \text{quantityKg (Active Recycling allocations on active records)}$$

4. **Compost Input:**
   $$\text{Compost Input (kg)} = \sum \text{quantityKg (Active Composting allocations on active records)}$$

5. **Compost Produced:**
   $$\text{Compost Produced (kg)} = \sum \text{outputCompostKg (non-archived CompostBatch records)}$$

6. **Other Utilization:**
   $$\text{Other Utilization (kg)} = \sum \text{quantityKg (Active Other Utilization allocations on active records)}$$

7. **Waste Disposed:**
   $$\text{Waste Disposed (kg)} = \sum \text{quantityKg (Active Disposal allocations on active records)}$$

8. **Waste Utilization Rate (%):**
   $$\text{Waste Utilization Rate (\%)} = \frac{\text{Waste Recycled} + \text{Compost Input} + \text{Other Utilization}}{\text{Total Waste Generated}} \times 100$$
   - When `Total Waste Generated === 0`, the backend returns `null` (rendered as `N/A` in the UI).

9. **Compost Conversion Rate (%):**
   $$\text{Conversion Rate (\%)} = \frac{\text{outputCompostKg}}{\text{inputWasteKg}} \times 100$$
   - When `inputWasteKg === 0`, the backend returns `null` (rendered as `N/A` without division errors).

## Integrity Rules
- **Cancelled Allocation Exclusion:** `status: 'Cancelled'` allocations are excluded from active totals, KPIs, and compost input.
- **Disposal Exclusion:** `Disposal` allocations are tracked separately and excluded from `Waste Utilization Rate`.
- **Compost Input vs. Output Distinction:** Actual `outputCompostKg` is never added to `compostInputKg` or `Waste Utilization Rate`, and is never auto-calculated or fabricated.
- **Archived Records:** Excluded from active KPI totals in `/api/waste/overview` and `/api/report/farmer-analysis`, while preserved in MongoDB and reported separately (`archivedCount`, `archivedKg`) in Smart Report.
- **No Double Counting:** Each `WasteProcessing` document belongs to one `wasteRecordId` and one `processCategory`, and total active allocations per record cannot exceed `generatedQuantityKg`.
- **Environmental Impact (`CO₂e`):** Unsupported; not calculated or displayed because verified emission factors are not implemented.
