# Dunder Mifflin Supply Chain Disaster — CP1 & CP2 Judge Walkthrough (`GO_THROUGH.md`)

**Event**: Branch Wars: Code Edition (Path 4)  
**Stack**: React 19 + Vite 6 + Tailwind CSS v4 + Leaflet · Node.js + Express + Socket.io + Zod + Argon2id + Nodemailer · MongoDB Atlas + Mongoose  
**Live Branches & Tags**: `main` (`cp1`, `cp2`, plus synced Auth/RBAC release) · `dev`

---

## 1. What We Built Across Checkpoints (Feature Progression)

| Milestone | Scope & Capability | Key Modules / Files |
| :--- | :--- | :--- |
| **CP1 — Real-Time Shipment Tracker** | Current-state `Shipment` + append-only `ShipmentEvent` log, out-of-order-safe status derivation (`occurredAt >= lastEventAt`), terminal `DELIVERED` `409` guard, idempotent `x-api-key` ingestion (`200` on duplicate `idempotencyKey`), periodic `updateMany` **At-Risk** silence monitor, live Socket.io updates, 20-shipment idempotent seed, CLI simulator, and 360px/768px/1280px responsive UI. | `server/src/features/shipments/*`, `server/src/scripts/{seed,simulator}.js`, `client/src/features/shipments/*` |
| **CP1 Extension — Live Karnataka Fleet Simulation** | In-memory multi-truck state machine (`planTruckStep`) operating purely through `features/shipments/index.js`, 4 Bengaluru hubs (`Whitefield`, `Peenya`, `Electronic City`, `Yelahanka`) to 8 Karnataka cities, max 8 concurrent trucks, live `DELAY` / `BREAKDOWN` / `SILENT` disruption injection, and interactive Leaflet map with status-colored rotating PNG truck sprites, dual route trails, and full `DD MMM YYYY, HH:mm:ss` timestamps. | `server/src/features/simulation/*`, `server/src/shared/utils/geo.js`, `client/src/features/simulation/*` |
| **Auth & RBAC Security Layer** | `argon2id` password hashing (min 10 chars), SHA-256 hashed 6-digit OTPs (10 min) & reset tokens (15 min) with `timingSafeEqual` and 5-attempt burn, 15-min lockout after 5 failures, `httpOnly` `SameSite=Lax` JWT cookies (15 min) with `tokenVersion` revocation, Socket.io cookie handshake auth, central `PERMISSIONS` RBAC map (`ADMIN`, `OPS_MANAGER`, `WAREHOUSE`, `VIEWER`), Nodemailer SMTP + Ethereal fallback (`shared/mail`), audit logs, and 6 responsive auth pages. | `server/src/features/auth/*`, `server/src/shared/mail/mail.service.js`, `client/src/features/auth/*` |
| **CP2 — Stockout & Restock Predictor** | `Product` + `InventoryItem` models and pure `predictInventoryMetrics` engine computing `daysOfCover`, `reorderPoint`, `incoming` supply (aggregating non-`DELIVERED`, non-At-Risk shipments from `features/shipments/index.js`), `CRITICAL` / `WATCH` / `OK` severity classification, and 14-day target `recommendedQty`; live-refreshing `/inventory` dashboard with delayed At-Risk shipment `DM-1021` triggering a real `CRITICAL` stock alert. | `server/src/features/inventory/*`, `client/src/features/inventory/*` |

---

## 2. What Makes Our Solution Special (Judge Differentiators)

1. **Zero-Rewrite Evolution Across Checkpoints (Strict Vertical Slices)**
   - Every capability lives in its own feature slice (`shipments`, `simulation`, `auth`, `inventory`), layered strictly as `routes -> controller -> service -> model`.
   - Features communicate **only** via public `index.js` exports or the in-process `eventBus` (`shared/events`), never reaching into another feature's Mongoose models (`simulation` calls `createShipment`/`ingestEvent`, and `inventory` calls `getIncomingQuantitiesByProduct`).
2. **True Real-Time Loop: From Disruption to Inventory Stockout**
   - When a shipment carrying `Kraft Packaging Tape (Pack)` (`DM-1021`, qty `120`) goes `DELAYED` + `At Risk`, `getIncomingQuantitiesByProduct()` **automatically excludes At-Risk and `DELIVERED` freight** so `/inventory` immediately drops `incoming` to `0`, surfaces `CRITICAL` (`1.6d` cover vs `5d` lead time), and recommends ordering `186` units—all without manual refresh thanks to Socket.io (`shipment:updated` / `shipment:created`).
3. **Production-Grade Data Integrity & Resilience**
   - **Idempotent Telemetry**: Duplicate carrier retries (`idempotencyKey`) return `200` with the original event and suppress duplicate Socket.io broadcasts; out-of-order late pings are archived in `ShipmentEvent` without overwriting newer `Shipment` status.
   - **Single-Source At-Risk Detection**: `evaluateAtRiskShipments()` updates `isAtRisk` atomically via MongoDB `updateMany` every 30s against `AT_RISK_THRESHOLD_MINUTES` and emits Socket.io diffs only for newly flagged shipments.
   - **Concurrency Bug Caught & Fixed**: Preserved mid-tick `POST /simulation/inject` disruptions when an async Atlas `ingestEvent` write is in flight.
4. **Defense-in-Depth Security (Beyond Typical Hackathon Demos)**
   - `helmet`, explicit loopback-aware CORS allowlist, `100kb` JSON body cap, recursive `$`/`.` operator-injection sanitization in `validate`, per-IP + per-email auth rate limiting, `argon2id`, hashed single-use OTPs/tokens, `tokenVersion` session invalidation on password reset, `x-api-key` `timingSafeEqual` for carrier ingestion, and server-side Vite `/sim-api` proxy header injection.
5. **High-Contrast Editorial UI + Domain-Tailored Karnataka Cartography**
   - Swiss editorial minimalism (`Inter` + `JetBrains Mono` `tabular-nums`, `#fafafa` canvas, `1px` hairlines), accessible `>= 44px` touch targets, `360px` stacked mobile cards / `768px`–`1280px` tables, `prefers-reduced-motion` support, and 2x Retina color-coded PNG truck sprites rotated to live highway compass bearings across Bengaluru & Karnataka.
6. **Direct SDG Alignment (`IMPACT.md`)**
   - **SDG 12 (Responsible Consumption)**: Prevents duplicate panic re-orders and paper waste via accurate `incoming`-aware reorder quantities.
   - **SDG 13 (Climate Action)**: Early silent-shipment detection reduces emergency split freight and idle emissions.
   - **SDG 9 (Resilient Infrastructure)**: Event-sourced append-only telemetry with idempotency and real-time RBAC visibility.

---

## 3. Feature Updates & Evolution Log

- **CP1 → Simulation Slice**: Upgraded from CLI-only event ticks to a live interactive Bengaluru/Karnataka dispatch map (`Karnataka Network` and `Bengaluru Hubs` camera presets), dual solid/dashed route vectors, status-colored PNG trucks, and full second-level timestamps (`DD MMM YYYY, HH:mm:ss`).
- **Simulation → Auth & RBAC**: Secured all `/api/v1/{shipments,simulation,inventory,users}` endpoints and Socket.io handshakes with `httpOnly` cookie JWTs and role permissions while preserving headless `x-api-key` carrier ingestion (`POST /api/v1/shipments/events`). Added pooled Gmail SMTP + zero-config Ethereal dev previews.
- **Auth → CP2 Inventory Predictor**: Connected CP1 real-time shipment states (`isAtRisk`, `status`, `product`, `quantity`) directly into CP2 stockout severity (`CRITICAL` / `WATCH` / `OK`) and restock sizing, protected under `inventory:read`.

---

## 4. 2-Minute Live Demo Script for Judges

1. **Auth & RBAC**: Sign in on `/login` (`ops@dundermifflin.com` / `OpsMgr@Dunder2026!` with `AUTH_DEMO_MODE=true`, or test full Gmail/Ethereal 2FA OTP signup). Show `VIEWER` read-only vs `OPS_MANAGER` controls.
2. **CP1 Ledger & Timeline (`/`)**: Filter by `Simulated` or `At Risk`, inspect live updates and timestamps, and open `/shipments/:id` for the 5-stage progress bar + append-only event timeline.
3. **Live Karnataka Map (`/simulation`)**: Click **Start**, switch between `Karnataka Network` and `Bengaluru Hubs`, watch color-coded PNG trucks move along routes, inject **Go silent** (`SILENT`), and watch the pulsing crimson **At Risk** beacon trigger live over Socket.io.
4. **CP2 Inventory Predictor (`/inventory`)**: Show `DM-KRF-TP` (`Kraft Packaging Tape`) flagged **`CRITICAL`** (`1.6d` cover, `incoming: 0` because delayed shipment `DM-1021` is `At Risk`, recommending `186` units).
5. **Verification Proof**: `npx vitest run` (**17/17 tests passed** across `shipments`, `simulation`, and `auth`), `npm run build` (**0 errors**), plus logs in [`TESTING.md`](./TESTING.md) and [`docs/test-logs/`](./docs/test-logs/).
