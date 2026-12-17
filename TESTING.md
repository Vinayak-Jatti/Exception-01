# Verification & Testing Log (`TESTING.md`)

## Checkpoint 1 & Live Fleet Simulation Verification (2026-12-17)

Raw unit/integration test output is archived at [`docs/test-logs/cp1.txt`](./docs/test-logs/cp1.txt).

### 1. Automated Test Suite (Vitest + Supertest)
- **Command**: `cd server && npx vitest run`
- **Result**: **PASS** (`2` test files, `12/12` tests passed)
  - `src/features/shipments/shipments.test.js` (5/5): `401` on missing `x-api-key`, `400`/`201` on `POST /api/v1/shipments`, `201` on new event + status derivation + Socket.io emit, `200` on duplicate `idempotencyKey`, out-of-order older `occurredAt` stored without regressing `Shipment.status`/`lastEventAt`, `409` on `DELIVERED` shipment.
  - `src/features/simulation/simulation.test.js` (7/7): `CREATED -> PICKED_UP -> IN_TRANSIT` lifecycle, linear coordinate interpolation scaled by speed multiplier, `OUT_FOR_DELIVERY -> DELIVERED` terminal arrival, `SILENT` freeze with zero event emission, `BREAKDOWN` (`EXCEPTION` + stationary ticks + recovery), `DELAY` (`DELAYED` + reduced speed), injection eligibility guard.

### 2. End-to-End Runtime Verification (Live Server + MongoDB Atlas + Socket.io + Vite Client)

| Check | Status | Observed Result |
| :--- | :--- | :--- |
| `npm run seed` (Idempotency) | **PASS** | 20 shipments (`DM-1001`–`DM-1020`) seeded; 2nd run: `upsertedShipments=0 upsertedEvents=0`. |
| `GET /health` | **PASS** | `HTTP 200` — `{ "status": "ok" }` with `x-request-id`. |
| `GET /ready` | **PASS** | `HTTP 200` — `{ "status": "ready", "db": "connected" }`. |
| Client SPA (`http://localhost:5173/`) | **PASS** | `HTTP 200` — Production build (`vite build`) also succeeded (`0` errors, lazy chunks for `ShipmentsPage`, `ShipmentDetailPage`, `MapPage`). |
| Vite `/sim-api/state` Proxy | **PASS** | `HTTP 200` — `x-api-key` injected server-side by Vite proxy; never exposed in browser bundle. |
| CLI Simulator + Live Socket.io | **PASS** | `node src/scripts/simulator.js --once` ingested `IN_TRANSIT` for `DM-1013` (`201`) and live WebSocket client received `shipment:event` + `shipment:updated` without refresh. |
| Duplicate `idempotencyKey` | **PASS** | 1st `POST /events` returned `201` (`duplicate: false`, 1 socket emit); 2nd identical `idempotencyKey` returned `200` (`duplicate: true`, `0` extra socket emits). |
| Terminal `DELIVERED` Guard | **PASS** | `POST /events` against a `DELIVERED` shipment returned `HTTP 409` (`CONFLICT`). |
| Simulation Truck Movement | **PASS** | `POST /api/v1/simulation/start` spawned `SIM-MXRAQ9RL3X` and advanced it across ticks along the warehouse-to-city vector (`progress=8.0%`, `lat=42.68543, lng=-71.56406`). |
| Simulation `SILENT` -> Live `At Risk` | **PASS** | `POST /api/v1/simulation/inject` (`{ "type": "SILENT" }`) stopped telemetry; periodic `evaluateAtRiskShipments()` flagged `isAtRisk: true` in MongoDB and emitted `shipment:updated` live over Socket.io. |
| Responsive Breakpoints (`360`/`768`/`1280px`) | **PASS (Build/CSS Audit)** | Verified mobile-first layout structure (`grid-cols-1` stacked cards `<768px` and `md:block` table `>=768px` on `/`; stacked `h-[340px]` map above `Active Fleet` list `<1024px` and `lg:grid-cols-12` split rail `>=1024px` on `/simulation`; `min-h-11` 44px touch targets). *(Note: automated Chrome DevTools screenshot capture skipped because Chrome remote debugging port was not enabled on host).* |

### 3. Bugs Caught & Fixed During Live Verification
- **Mid-Tick Problem Injection Race (`server/src/features/simulation/simulation.service.js`)**: When `POST /api/v1/simulation/inject` arrived during an in-flight `await ingestEvent(...)` network round-trip to MongoDB Atlas (~600–800ms), `commitStep` previously wrote back its pre-await `plan.truck` snapshot (`problem: null`), clearing the newly injected `SILENT` flag. Fixed minimally by preserving `latest.problem` if injected while `ingestEvent` was awaiting. Re-verified end-to-end (`10/10` live checks passed).
- **Non-JSON / SPA Fallback Null Dereference (`client/src/shared/lib/apiClient.js` & `client/vite.config.js`)**: When Vite missed a `vite.config.js` reload across a rapid branch switch, `/sim-api/state` fell back to Vite's `200 text/html` SPA `index.html`, causing `response.json().catch(() => null)` to return `null` and throw `can't access property "data", result is null`. Fixed by sending `Accept: application/json`, enforcing `{ data }` envelope validation in `apiRequest` (never returning `null`), adding `/sim-api` to `preview.proxy`, and adding defensive optional chaining across all data hooks. Re-verified live (`HTTP 200`, `Content-Type: application/json`).

---

## Auth & RBAC Verification (`member/vinayak-auth`, 2026-12-17)

Raw Vitest and live E2E verification output is archived at [`docs/test-logs/auth.txt`](./docs/test-logs/auth.txt).

### 1. Automated Auth & RBAC Suite (Vitest + Supertest)
- **Command**: `cd server && npx vitest run`
- **Result**: **PASS** (`3` test files, `17/17` tests passed)
  - `src/features/auth/auth.test.js` (5/5):
    - Signup stores Argon2id `passwordHash` and SHA-256 hashed OTP (never plaintext), verifies email, completes 2FA login OTP, sets `HttpOnly` session cookie, and returns `GET /api/v1/auth/me` without `passwordHash`.
    - Wrong OTP increments `attempts` and returns `401`; expired OTP is rejected with `401`.
    - 5 failed password attempts trigger 15-minute lockout (`ACCOUNT_LOCKED` audit entry) and generic identical error messages for unknown vs known emails; `/forgot-password` returns identical generic response.
    - Unauthenticated `GET /api/v1/shipments` returns `401`; `VIEWER` gets `200` on reads and `403` on writes/simulation control; `ADMIN` updates role via `PATCH /api/v1/users/:id/role`.
    - Password reset stores token hashed (SHA-256), increments `User.tokenVersion`, and immediately rejects prior session cookies with `401`.

### 2. Live Auth, Socket.io & Proxy E2E Checks (`AUTH_DEMO_MODE=true`)

| Check | Status | Observed Result |
| :--- | :--- | :--- |
| `npm run seed` (Demo Users) | **PASS** | Seeded 4 pre-verified demo users (`admin`, `ops`, `warehouse`, `viewer`) + 20 Karnataka shipments. |
| Unauthenticated `GET /api/v1/shipments` | **PASS** | `HTTP 401` (`UNAUTHORIZED`). |
| Unauthenticated Socket.io Handshake | **PASS** | Rejected with `connect_error=UNAUTHORIZED`. |
| Demo `VIEWER` Login Cookie | **PASS** | `HTTP 200` (`otpRequired=false`), sets `HttpOnly; SameSite=Lax` cookie. |
| Authenticated Socket.io Handshake | **PASS** | Connected cleanly (`connected=true`) using session cookie. |
| RBAC Read vs Write (`VIEWER`) | **PASS** | `GET /api/v1/shipments` -> `HTTP 200`; `POST /api/v1/shipments` -> `HTTP 403`. |
| Carrier `x-api-key` Ingestion | **PASS** | `POST /api/v1/shipments/events` succeeded (`HTTP 200`) without session cookie. |
| Vite `/sim-api/state` Proxy Cookie Auth | **PASS** | `401` without cookie -> `200` with session cookie forwarded through Vite proxy. |
| Client Production Build (`vite build`) | **PASS** | Built cleanly in `6.05s` with lazy-loaded auth pages (`Signup`, `VerifyEmail`, `Login`, `LoginOtp`, `ForgotPassword`, `ResetPassword`). |
