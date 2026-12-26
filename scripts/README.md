# Scripts — Web-Based Agricultural Intelligence System

Local development orchestration and ad-hoc database inspection utilities in `scripts/`.

## Development Runner Scripts

| Script | Purpose |
|---|---|
| `dev-runner.js` | Root development orchestrator invoked by `npm run dev`; launches backend (`5000`) and frontend (`5173`) processes |
| `filter-backend.js` | Helper used to format backend console output and poll local backend readiness |
| `filter-frontend.js` | Helper used to format Vite frontend dev server output |

```bash
# Start both backend and frontend from the repository root
npm run dev
```

## Ad-Hoc Local Inspection Utilities

> **Note:** The scripts below are local development/inspection helpers and are **not** part of the production runtime.

| Script | Purpose |
|---|---|
| `deep_mongo_search.js` | Local read-only inspection script for searching collections across MongoDB databases |
| `search_farmers_db.js` | Local read-only inspection script for searching records inside `agricultural_intelligence_db` |
