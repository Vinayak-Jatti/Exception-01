# Checkpoint 1 Context (`context-c1.md`)

## 1. Goal
Build Dunder Mifflin's real-time shipment tracking platform with paginated shipment ledger, event timeline, idempotent carrier event ingestion, live Socket.io updates, automated "At Risk" silence detection, and an interactive multi-truck Leaflet fleet simulation—verified end-to-end down to 360px width without AI dependencies.

## 2. Approach & Key Design Decisions
- **Feature-Based Vertical Slices**: All domain code lives inside `server/src/features/<feature>` and `client/src/features/<feature>` with strict `routes -> controller -> service -> model` layering. Cross-feature calls go exclusively through `index.js` (e.g., `simulation` calls `createShipment` and `ingestEvent` from `features/shipments/index.js`, never touching Mongoose models).
- **Current State + Append-Only Event Log**: `Shipment` stores current operational state; `ShipmentEvent` is immutable and append-only. Out-of-order events (`occurredAt < shipment.lastEventAt`) are persisted for audit history without regressing `Shipment.status` or `lastEventAt`. `DELIVERED` is terminal (`409 Conflict` on subsequent events).
- **Idempotent Ingestion**: Unique `idempotencyKey` index on `ShipmentEvent` (plus `11000` race handling) returns `200` with the original event on retries and suppresses duplicate Socket.io broadcasts.
- **At-Risk Detection**: Stored `Shipment.isAtRisk` boolean updated every `30s` by `evaluateAtRiskShipments()` (`Shipment.updateMany` where `status !== 'DELIVERED'`, `isAtRisk === false`, `lastEventAt < now - AT_RISK_THRESHOLD_MINUTES`), emitting `shipment:updated` only for newly flagged records. *Rejected alternatives*: per-shipment `setTimeout` timers (lost on process restart) and BullMQ/Redis job queues (unjustified external infra for CP1).
- **Event-Driven Simulation**: Pure `planTruckStep` engine ticks every `SIM_TICK_MS` (`2000ms` default), moving up to 8 trucks across 4 warehouses and 8 cities and supporting `DELAY`, `BREAKDOWN`, and `SILENT` fault injection. Client `MapPage` subscribes to `shipment:*` Socket.io events (zero polling) and proxies control calls via `/sim-api` so `INGEST_API_KEY` never enters the browser bundle.

## 3. What We Built
- **Server Core & Shared**: `server/src/app.js`, `server/src/server.js`, `server/src/config/{env,db,logger,constants}.js`, `server/src/shared/errors/AppError.js`, `server/src/shared/middleware/{requestId,validate,rateLimit,auth,errorHandler}.js`, `server/src/shared/realtime/socket.js`, `server/src/shared/events/eventBus.js`, `server/src/shared/utils/{response,sanitize,geo}.js`.
- **Shipments Feature (`server/src/features/shipments/`)**: `shipments.{constants,model,schema,service,controller,routes,test}.js`, `index.js`.
- **Simulation Feature (`server/src/features/simulation/`)**: `simulation.{constants,engine,schema,service,controller,routes,test}.js`, `index.js`.
- **Endpoints**:
  - `GET /`, `GET /health`, `GET /ready`
  - `GET /api/v1/shipments`, `POST /api/v1/shipments`, `GET /api/v1/shipments/:id`, `POST /api/v1/shipments/events` (`x-api-key`)
  - `GET /api/v1/simulation/state`, `POST /api/v1/simulation/{start,pause,speed,inject}` (`x-api-key`)
- **Socket.io Events**: `shipment:created`, `shipment:updated`, `shipment:event`.
- **Scripts (`server/src/scripts/`)**: `seed.js` (20 idempotent `DM-1001..1020` shipments including silent `DM-1019/1020`), `simulator.js` (`--once` or 4s loop).
- **Client UI (`client/src/`)**: `app/{App,AppRouter,Layout}.jsx`, `shared/lib/{apiClient,socketClient}.js`, `shared/hooks/useDebounce.js`, `shared/ui/{Badge,Card,Skeleton,EmptyState,ErrorState}.jsx`, `features/shipments/pages/{ShipmentsPage,ShipmentDetailPage}.jsx`, `features/simulation/pages/MapPage.jsx`.

## 4. How It Works (Data Flow)
```text
[CLI Simulator / Simulation Engine]
   │ POST /api/v1/shipments/events (x-api-key + idempotencyKey)
   ▼
[Middleware: requestId -> rateLimit -> requireApiKey -> validate(Zod + $-sanitize)]
   ▼
[shipments.service.ingestEvent]
   ├─ Dedupe check on ShipmentEvent.idempotencyKey (200 if duplicate)
   ├─ Guard terminal DELIVERED (409) & append ShipmentEvent in MongoDB
   ├─ Update Shipment.{status, lastEventAt, isAtRisk=false} if occurredAt >= lastEventAt
   └─ Emit Socket.io ('shipment:event', 'shipment:updated') + eventBus ('shipment:event_ingested')
   ▼
[React Client: useShipments / useShipmentDetail / useSimulationState]
   └─ Live patch of Ledger table/cards, Detail timeline, and Leaflet truck markers (no refresh)
```

## 5. Configuration (Environment Variables)
- `NODE_ENV` (`development`), `PORT` (`5000`), `LOG_LEVEL` (`info`)
- `MONGODB_URI` (required, MongoDB Atlas connection string)
- `CORS_ORIGIN` (`http://localhost:5173`, comma-separated allowlist)
- `AT_RISK_THRESHOLD_MINUTES` (`15`, integer >= 1)
- `INGEST_API_KEY` (required, >= 8 chars, checked via `crypto.timingSafeEqual`)
- `SIM_TICK_MS` (`2000`, 500–60000ms)
- `VITE_API_BASE_URL` (`http://localhost:5000/api/v1`), `VITE_SOCKET_URL` (`http://localhost:5000`)

## 6. Quality & Security Done
- **Security**: `helmet`, explicit CORS allowlist, `100kb` JSON body limit, recursive `$`/`.` operator-injection sanitizer, Zod strict schemas, `express-rate-limit` (`60 req/min` on write/control routes), timing-safe `x-api-key` auth, server-side Vite proxy for `/sim-api`, generic 500 client errors.
- **Data & Indexes**: Compound indexes `{ status: 1, lastEventAt: -1 }`, `{ isAtRisk: 1 }`, `{ deletedAt: 1, lastEventAt: -1 }`, `{ shipmentId: 1, occurredAt: -1 }`, unique `{ idempotencyKey: 1 }`; bounded pagination (`max 50`); prefix-only escaped regex search on `trackingNumber`; soft-delete `deletedAt`.
- **Observability & Tests**: `x-request-id` tracing, structured JSON logs (pretty in dev), `/health` + `/ready`, graceful `SIGTERM`/`SIGINT` shutdown, 12 passing Vitest + Supertest tests (`shipments.test.js`, `simulation.test.js`).

## 7. How to Run & Demo
1. `cd server && npm install && npm run seed && npm run dev`
2. `cd client && npm install && npm run dev`
3. Open `http://localhost:5173` (Ledger) and `http://localhost:5173/simulation` (Live Map).
4. Click **Start** on Live Map (or run `cd server && npm run simulate`), select a moving truck, inject **Go silent**, and watch it transition to **At Risk** live.

## 8. Known Gaps & Limitations
- Single-process Socket.io emitter and in-memory active simulation truck map (horizontal scaling requires Redis adapter + persisted truck state).
- No user session authentication/RBAC yet (write ingestion and simulation controls use API-key auth).
- Production static deployment requires a reverse proxy rule equivalent to Vite's `/sim-api` header injection so `INGEST_API_KEY` stays server-side.

## 9. Next Steps for CP2+
- **Placeholders Ready**: `server/src/features/{suppliers,products,warehouses,inventory,alerts}/index.js`.
- **Reserved Schema Fields**: `Shipment.{product, quantity, eta, supplierId}` and `ShipmentEvent.{lat, lng}` are already stored and validated.
- **Event Bus Hook**: `eventBus` already emits `shipment:event_ingested` for decoupled CP2 `alerts` and `inventory` listeners without circular feature imports.
