import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const BASE_URL = `http://localhost:${env.PORT}/api/v1/shipments`;
const INTERVAL_MS = 4000;
const REQUEST_TIMEOUT_MS = 5000;

const SILENT_TRACKING_NUMBERS = new Set(['DM-1019', 'DM-1020']);

const NEXT_STATUS = Object.freeze({
  CREATED: 'PICKED_UP',
  PICKED_UP: 'IN_TRANSIT',
  IN_TRANSIT: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
  DELAYED: 'IN_TRANSIT',
  EXCEPTION: 'DELAYED',
});

const HUBS = [
  { location: 'Allentown Hub, PA', lat: 40.6084, lng: -75.4902 },
  { location: 'Newark Distribution Center, NJ', lat: 40.7357, lng: -74.1724 },
  { location: 'Hartford Relay, CT', lat: 41.7658, lng: -72.6734 },
  { location: 'Philadelphia Terminal, PA', lat: 39.9526, lng: -75.1652 },
  { location: 'Albany Depot, NY', lat: 42.6526, lng: -73.7562 },
];

async function fetchActiveShipments() {
  const res = await fetch(`${BASE_URL}?limit=20`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch shipments: HTTP ${res.status}`);
  }

  const body = await res.json();
  return (body.data || []).filter(
    (s) => s.status !== 'DELIVERED' && !SILENT_TRACKING_NUMBERS.has(s.trackingNumber)
  );
}

async function postEvent(shipment) {
  const nextStatus = NEXT_STATUS[shipment.status] ?? 'IN_TRANSIT';
  const hub = HUBS[Math.floor(Math.random() * HUBS.length)];

  const payload = {
    trackingNumber: shipment.trackingNumber,
    status: nextStatus,
    location: nextStatus === 'DELIVERED' ? shipment.destination : hub.location,
    notes: `Simulated transition ${shipment.status} -> ${nextStatus}`,
    idempotencyKey: `sim-${shipment.trackingNumber}-${randomUUID()}`,
    lat: hub.lat,
    lng: hub.lng,
  };

  const res = await fetch(`${BASE_URL}/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.INGEST_API_KEY,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(`Ingest failed (${res.status}): ${body?.error?.message || 'Unknown error'}`);
  }

  logger.info('Simulated event ingested', {
    feature: 'simulator',
    trackingNumber: shipment.trackingNumber,
    status: nextStatus,
    location: payload.location,
  });
}

async function tick() {
  const candidates = await fetchActiveShipments();
  if (candidates.length === 0) {
    logger.info('No active non-silent shipments remaining to simulate', { feature: 'simulator' });
    return false;
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  await postEvent(chosen);
  return true;
}

const isOnce = process.argv.includes('--once');

async function main() {
  if (isOnce) {
    await tick();
    return;
  }

  logger.info('Simulator started', {
    feature: 'simulator',
    intervalMs: INTERVAL_MS,
    silentShipments: Array.from(SILENT_TRACKING_NUMBERS),
  });

  await tick();
  setInterval(() => {
    tick().catch((err) => {
      logger.warn('Simulator tick failed', { feature: 'simulator', message: err.message });
    });
  }, INTERVAL_MS);
}

main().catch((err) => {
  logger.error('Simulator fatal error', { feature: 'simulator', message: err.message });
  process.exit(1);
});
