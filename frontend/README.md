# Frontend — Web-Based Agricultural Intelligence System

React `19.2` and Vite `8.2` Single-Page Application (SPA) providing dedicated workspaces for Farmers and System Administrators.

## Architecture & Directory Structure

| Path | Responsibility |
|---|---|
| `src/App.jsx` | `BrowserRouter` routes, farmer tab workspace, and `AdminRoute` protection for `/admin` and `/admin/:tab` |
| `src/pages/` | Top-level pages including `AdminDashboard.jsx` (sidebar, lazy-loaded admin modules, global search) |
| `src/components/` | Farmer modules (Crop/Fertilizer Recommendation, Disease Detector, Calendar, Harvest, Waste, FarmerSettings) and Admin dashboards (`ReportsInsightsDashboard`, `SystemAdministration`, `SystemSettingsDashboard`, etc.) |
| `src/config/apiConfig.js` | Resolves `API_BASE_URL` from `import.meta.env.VITE_API_BASE_URL` (fallback `http://localhost:5000`) |
| `src/utils/apiFetch.js` | Authenticated HTTP fetch wrapper handling Bearer tokens and session checks |
| `public/` | Static agricultural banners, icons, and `favicon.svg` |
| `vercel.json` | SPA rewrite rule (`/(.*) -> /index.html`) prepared for Vercel deployment |

## Authentication & API Handling

- Requests target `${API_BASE_URL}/api/...` using `apiFetch` with `Authorization: Bearer <token>` stored in `localStorage`.
- Supports standard JWT login and Google OAuth (`@react-oauth/google` via `VITE_GOOGLE_CLIENT_ID`).
- Administrative routes (`/admin/:tab`) are gated by `AdminRoute` on the client and `protectAdmin` on the backend.

## Environment Variables

Configure in `frontend/.env` (or Vercel build environment):

- `VITE_API_BASE_URL` — Backend API base URL without trailing slash
- `VITE_GOOGLE_CLIENT_ID` — Google OAuth Web Client ID

## Commands

```bash
# Start Vite dev server (http://localhost:5173)
npm run dev

# Build production bundle (outputs to dist/)
npm run build

# Run ESLint
npm run lint
```
