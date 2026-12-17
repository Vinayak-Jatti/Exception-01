# Impact & SDG Alignment — Dunder Mifflin Supply Chain Disaster

## Problem
Supply chain disruptions, silent transit stalls, and fragmented shipment telemetry cause delayed deliveries, emergency re-shipments, wasted fuel, and spoiled or over-ordered paper inventory. Operations teams lack real-time visibility into which shipments have gone dark ("At Risk") before a customer escalation occurs.

## Users
- **Warehouse & Logistics Coordinators**: Monitor live shipment statuses, spot stalled ("At Risk") deliveries early, and inspect event timelines.
- **Supply Chain / Operations Managers**: Track regional bottlenecks, supplier/warehouse risk, and SLA adherence across active shipments.
- **Dispatch & Receiving Teams**: Ingest and verify transit checkpoints in real time.

## SDG Alignment
- **SDG 12 — Responsible Consumption and Production**: Early detection of stalled or delayed shipments prevents duplicate panic orders, overstocking, and paper/packaging waste.
- **SDG 13 — Climate Action**: Identifying "At Risk" routes and transit bottlenecks early enables consolidation and proactive rerouting, reducing unnecessary emergency freight and idle emissions.
- **SDG 9 — Industry, Innovation, and Infrastructure**: Builds resilient, event-driven logistics visibility (append-only event log, idempotent ingestion, real-time WebSocket updates) on modular infrastructure.

## Metric
- **Time-to-Detect (TTD) At-Risk Shipments**: Minutes from last telemetry event to automated "At Risk" flagging and live dashboard surfacing (target: immediate upon threshold breach without manual refresh).
- **Event Ingestion Reliability**: 0% duplicate state transitions under retried event payloads via idempotency keys.

## Demo Flow
1. Seed 20 realistic shipments across varied statuses via the idempotent seed script.
2. Open the responsive dashboard (verified at 360px, 768px, and 1280px) showing live shipment list and "At Risk" indicators.
3. Run the simulator script to post new shipment events to the ingestion endpoint.
4. Observe the dashboard and shipment detail event timeline update live via Socket.io without a page refresh, including automatic "At Risk" flagging when a shipment exceeds the silence threshold.
