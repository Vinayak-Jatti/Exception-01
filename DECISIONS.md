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
  - Stored `isAtRisk` single source of truth updated via periodic `updateMany` (`30s` interval against `AT_RISK_THRESHOLD_MINUTES`), emitting `shipment:updated` over Socket.io only for shipments whose flag changed (rejected in-memory per-shipment `setTimeout` timers that vanish on restart, and rejected Redis/BullMQ queues as unnecessary CP1 infrastructure).
  - Idempotent ingestion (`200` with original event on duplicate `idempotencyKey`, `409` on `DELIVERED`, out-of-order older `occurredAt` stored without overwriting newer `status`/`lastEventAt`) protected by timing-safe `x-api-key` + rate limiting.
  - `features/simulation` slice (pure `planTruckStep` state machine + control API + event-driven Leaflet `MapPage` with zero client polling and Vite dev proxy keeping `INGEST_API_KEY` out of the browser bundle), composing exclusively through `features/shipments/index.js`.
- **Modified**:
  - Replaced dark glassmorphic UI experiment with high-contrast Swiss editorial minimalism (`#fafafa` canvas, `1px` `#e5e5e5` hairlines, `Inter` + `JetBrains Mono` tabular typography, desaturated cartography) for superior readability and responsiveness at 360px/768px/1280px.
- **Reverted**: None (`git revert` not required; UI theme iterated cleanly in forward commits).
- **Tradeoff**: Simulation truck coordinates live in server memory while events persist in MongoDB; restarting the server resets active simulated trucks' in-memory loop while preserving all created `Shipment` and `ShipmentEvent` records in Atlas.
- **Commit**: `CP1: real-time shipment tracker`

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
