import { randomUUID } from 'node:crypto';
import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Shipment } from '../features/shipments/shipments.model.js';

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
  { location: 'Nelamangala Toll Plaza, Bengaluru, KA', lat: 13.0993, lng: 77.3936 },
  { location: 'Ramanagara Highway Relay, KA', lat: 12.715, lng: 77.2813 },
  { location: 'Tumakuru NH-48 Hub, KA', lat: 13.3379, lng: 77.1173 },
  { location: 'Mandya Transit Terminal, KA', lat: 12.5218, lng: 76.8951 },
  { location: 'Chitradurga Freight Junction, KA', lat: 14.2251, lng: 76.398 },
];

async function fetchActiveShipments() {
  await connectDb();
  const docs = await Shipment.find({
    deletedAt: null,
    status: { $ne: 'DELIVERED' },
  })
    .select('trackingNumber status destination')
    .limit(20)
    .lean();

  return docs.filter((s) => !SILENT_TRACKING_NUMBERS.has(s.trackingNumber));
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
    await disconnectDb();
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
