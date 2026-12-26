# Backend — Web-Based Agricultural Intelligence System

Node.js (`>=22.0.0`), Express `5.2`, and Mongoose `9.9` REST API server powering farmer advisory modules, administrative governance, telemetry, and MongoDB persistence.

## Architecture & Directory Structure

| Path | Responsibility |
|---|---|
| `server.js` | Express entry point, security middleware (`helmet`, `cors`), `/api/health`, `/api/modules/status`, route mounting, graceful shutdown |
| `config/` | Fail-closed configuration guards (`dbConfig.js`, `jwtConfig.js`, `securityConfig.js`, `proxyConfig.js`, `uploadConfig.js`) |
| `routes/` | Express routers for auth, admin, weather, market, schemes, chatbot, products, reports, advisory, calendar, harvest, waste |
| `models/` | Mongoose schemas (`User`, `SystemSetting`, `SystemModule`, `AdminAuditLog`, `SecurityEvent`, `SystemIncident`, `Detection`, etc.) |
| `middleware/` | JWT/session auth (`authMiddleware.js`), runtime module gating (`moduleEnforcement.js`), rate limiting, telemetry |
| `services/` | Session validation, role governance, security events, alert correlation, chatbot knowledge |
| `utils/` | Activity logger, IP resolver, module registry seeding, market sync scheduler |
| `scripts/` | Verification and maintenance utilities (`testAtlasConnection.js`, seeding scripts) |
| `crop.js`, `fertilizer.js`, `detection.js` | Agronomic recommendation and Multer plant disease detection routers |

## Key Technical Details

- **Health Check:** `GET /api/health` returns `200` (`{ success: true, status: "ok", database: "connected" }`) when Mongoose `readyState === 1`, or `503` when disconnected.
- **Authentication & Authorization:** Protected endpoints validate JWTs via `getJwtSecret()`, `tokenVersion`, and active `UserSession` records; admin routes enforce `protectAdmin`.
- **Database Configuration (`dbConfig.js`):** Defaults to `USE_ATLAS_DB=false` using local `MONGO_URI`. When `USE_ATLAS_DB=true`, requires `MONGODB_URI` for MongoDB Atlas (`agricultural_intelligence_db`).
- **Uploads (`uploadConfig.js`):** `detection.js` (Multer, `10 MB` limit, `.jpg`/`.jpeg`/`.png`/`.webp`) and `server.js` (`express.static('/uploads')`) share `getUploadDir()` (`UPLOAD_DIR` or `<repo_root>/uploads`).

## Commands

```bash
# Start backend server
npm start

# Syntax verification
node --check server.js

# Read-only MongoDB Atlas connectivity test (requires MONGODB_URI in backend/.env)
node scripts/testAtlasConnection.js
```
