# Architecture & Product Decisions

## Initial
- **Kept**: Feature-based vertical-slice folder structure (`server/src/features/*`, `client/src/features/*`) with strict layering (`routes -> controller -> service -> model`) and `index.js` public boundaries.
- **Modified**: None (initial setup).
- **Reverted**: None.
- **Tradeoff**: Slightly more upfront directory boilerplate for clean isolation across 4 evolving checkpoints and parallel team branches (`member/<name>`).
- **Commit**: `b84d602` (`chore(server): add core config, shared middleware, socket, and app`).

## CP1
- **Kept**:
  - `Shipment` (current state) + append-only `ShipmentEvent` models with compound indexes (`{ status, lastEventAt }`, `{ isAtRisk }`, `{ shipmentId, occurredAt }`, unique `{ idempotencyKey }`).
  - Stored `isAtRisk` single source of truth updated via periodic `updateMany` (`30s` interval against `AT_RISK_THRESHOLD_MINUTES`), emitting `shipment:updated` over Socket.io only for shipments whose flag changed.
  - Idempotent ingestion (`200` with original event on duplicate `idempotencyKey`, `409` on `DELIVERED`, out-of-order older `occurredAt` stored without overwriting newer `status`/`lastEventAt`) protected by timing-safe `x-api-key` + rate limiting.
  - `features/simulation` slice (pure `planTruckStep` state machine + control API + event-driven Bengaluru/Karnataka Leaflet `MapPage` with color-coded PNG truck sprites and zero client polling), composing exclusively through `features/shipments/index.js`.
- **Modified**:
  - Adopted Swiss editorial minimalism (`#fafafa` canvas, `1px` `#e5e5e5` hairlines, `Inter` + `JetBrains Mono` tabular typography) and shifted map/seed routes to Bengaluru & Karnataka.
- **Reverted**: None.
- **Tradeoff**: Simulation truck coordinates live in server memory while events persist in MongoDB; restarting the server resets active simulated trucks' in-memory loop while preserving all created `Shipment` and `ShipmentEvent` records in Atlas.
- **Commit**: `1e52222` (`CP1: real-time shipment tracker`) / `653ad2d` (`feat(simulation): switch map to Bengaluru/Karnataka...`).

## Auth & RBAC Slice (`features/auth` + `shared/mail`)
- **Kept**:
  - **Why Argon2id (`argon2.argon2id`)**: Winner of the Password Hashing Competition; combines Argon2i's data-independent memory access (resisting side-channel timing attacks) with Argon2d's data-dependent memory hardness (defeating GPU/ASIC cracking far better than PBKDF2 or plain bcrypt), with automatic cryptographic per-password salting.
  - **Why SHA-256 Hashed OTPs & Reset Tokens (`crypto.timingSafeEqual`)**: Verification OTPs (10 min TTL) and password-reset tokens (15 min TTL) are bearer secrets; storing only their SHA-256 digest ensures a read-only DB leak or backup exposure cannot be used to hijack accounts or bypass 2FA, while `timingSafeEqual` + 5-attempt burn prevents timing and brute-force attacks.
  - **Why `httpOnly` `SameSite=Lax` Cookie JWT + `tokenVersion`**: Storing short-lived (15 min) JWTs in `httpOnly` cookies prevents XSS token theft (unlike `localStorage`), `SameSite=Lax` mitigates cross-site CSRF on state-changing routes, and checking `User.tokenVersion` against the JWT `tv` claim gives immediate server-side session revocation on password reset without maintaining a separate session store. Same-site cookies also authenticate Socket.io WebSocket handshakes and Vite `/sim-api` proxy requests seamlessly.
  - **Central RBAC Permission Map**: Declarative `permission -> roles` table in `auth.constants.js` enforced on every protected `/api/v1/*` route (`requireAuth` + `requirePermission`) and mirrored in the React UI (`useAuth().can(...)`).
- **Modified**:
  - `shipments` and `simulation` routes moved under `requireAuth` + `requirePermission(...)`, while `POST /api/v1/shipments/events` kept `requireApiKey` for headless carrier/simulator ingestion.
- **Reverted**: None.
- **Tradeoff**: `requireAuth` performs one lightweight indexed `_id` projection on `User` (`email role emailVerified tokenVersion`) per request (~1–2ms) in exchange for instant `tokenVersion` revocation after password reset and immediate role-change enforcement (`PATCH /api/v1/users/:id/role`).
- **Commit**: `f9427fc` / `b5524a0` (branch `member/vinayak-auth`).

## CP2
- **Kept**:
- **Modified**:
- **Reverted**:
- **Tradeoff**:
- **Commit**:

## CP3
- **Kept**:
- **Modified**:
- **Reverted**:
- **Tradeoff**:
- **Commit**:

## CP4
- **Kept**:
- **Modified**:
- **Reverted**:
- **Tradeoff**:
- **Commit**:
