import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { DEMO_USERS, User, hashPassword } from '../features/auth/index.js';
import { Shipment, ShipmentEvent } from '../features/shipments/shipments.model.js';

const PRODUCTS = [
  'Dunder Copy Paper A4 (Case)',
  'Recycled 80GSM Bond Paper',
  'Cardstock Ivory 110lb',
  'Legal Size Paper 8.5x14',
  'Glossy Brochure Stock',
];

const CARRIERS = [
  'Namma Bengaluru Express',
  'Kaveri Freight Lines',
  'Deccan Supply Logistics',
  'Karnataka Roadways Cargo',
];

const ROUTES = [
  { origin: 'Whitefield Hub, Bengaluru, KA', destination: 'Mysuru, Karnataka', lat: 12.9698, lng: 77.75 },
  { origin: 'Peenya Logistics Hub, Bengaluru, KA', destination: 'Mangaluru, Karnataka', lat: 13.0285, lng: 77.5197 },
  { origin: 'Electronic City Depot, Bengaluru, KA', destination: 'Hubballi-Dharwad, Karnataka', lat: 12.8452, lng: 77.6602 },
  { origin: 'Yelahanka Freight Park, Bengaluru, KA', destination: 'Belagavi, Karnataka', lat: 13.1007, lng: 77.5963 },
  { origin: 'Peenya Logistics Hub, Bengaluru, KA', destination: 'Tumakuru, Karnataka', lat: 13.0285, lng: 77.5197 },
  { origin: 'Whitefield Hub, Bengaluru, KA', destination: 'Shivamogga, Karnataka', lat: 12.9698, lng: 77.75 },
  { origin: 'Yelahanka Freight Park, Bengaluru, KA', destination: 'Davanagere, Karnataka', lat: 13.1007, lng: 77.5963 },
];

const STATUS_CYCLE = [
  'IN_TRANSIT',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'CREATED',
  'DELAYED',
  'IN_TRANSIT',
];

function buildSeedShipments() {
  const now = Date.now();
  const silentOffsetMs = (env.AT_RISK_THRESHOLD_MINUTES + 10) * 60 * 1000;
  const items = [];

  for (let i = 1; i <= 20; i += 1) {
    const trackingNumber = `DM-${1000 + i}`;
    const route = ROUTES[i % ROUTES.length];
    const isSilent = i >= 19;
    const isDelivered = i === 18;

    let status = STATUS_CYCLE[i % STATUS_CYCLE.length];
    if (isDelivered) status = 'DELIVERED';
    if (isSilent) status = 'IN_TRANSIT';

    const lastEventAt = isSilent
      ? new Date(now - silentOffsetMs)
      : new Date(now - i * 45 * 1000);

    const eta = new Date(now + ((i % 5) + 1) * 6 * 3600 * 1000);

    items.push({
      trackingNumber,
      origin: route.origin,
      destination: route.destination,
      carrier: CARRIERS[i % CARRIERS.length],
      status,
      lastEventAt,
      isAtRisk: false,
      product: PRODUCTS[i % PRODUCTS.length],
      quantity: 25 + ((i * 10) % 200),
      eta,
      supplierId: null,
      deletedAt: null,
      lat: route.lat,
      lng: route.lng,
      isSilent,
    });
  }

  return items;
}

async function seedDemoUsers() {
  let seededUsers = 0;
  for (const spec of DEMO_USERS) {
    const rawPassword = env[spec.envKey] || spec.fallback;
    const passwordHash = await hashPassword(rawPassword);
    const res = await User.updateOne(
      { email: spec.email },
      {
        $set: {
          role: spec.role,
          emailVerified: true,
          isDemoUser: true,
          passwordHash,
          failedAttempts: 0,
          lockUntil: null,
        },
        $setOnInsert: {
          email: spec.email,
          tokenVersion: 0,
        },
      },
      { upsert: true }
    );
    if (res.upsertedCount > 0 || res.modifiedCount > 0) {
      seededUsers += 1;
    }
  }
  return seededUsers;
}

async function seed() {
  await connectDb();
  const seededUsers = await seedDemoUsers();
  const records = buildSeedShipments();
  let updatedShipments = 0;
  let upsertedEvents = 0;

  for (const item of records) {
    const { lat, lng, isSilent, ...shipmentFields } = item;

    const result = await Shipment.updateOne(
      { trackingNumber: item.trackingNumber },
      {
        $set: {
          origin: shipmentFields.origin,
          destination: shipmentFields.destination,
          carrier: shipmentFields.carrier,
        },
        $setOnInsert: {
          trackingNumber: shipmentFields.trackingNumber,
          status: shipmentFields.status,
          lastEventAt: shipmentFields.lastEventAt,
          isAtRisk: shipmentFields.isAtRisk,
          product: shipmentFields.product,
          quantity: shipmentFields.quantity,
          eta: shipmentFields.eta,
          supplierId: shipmentFields.supplierId,
          deletedAt: shipmentFields.deletedAt,
        },
      },
      { upsert: true }
    );
    if (result.upsertedCount > 0 || result.modifiedCount > 0) {
      updatedShipments += 1;
    }

    const shipment = await Shipment.findOne({ trackingNumber: item.trackingNumber })
      .select('_id trackingNumber origin status lastEventAt')
      .lean();

    const eventKey = `seed-${item.trackingNumber}-1`;
    const eventResult = await ShipmentEvent.updateOne(
      { idempotencyKey: eventKey },
      {
        $setOnInsert: {
          shipmentId: shipment._id,
          trackingNumber: shipment.trackingNumber,
          idempotencyKey: eventKey,
          status: shipment.status,
          location: shipment.origin,
          notes: isSilent
            ? 'Last known ping near Bengaluru ring corridor before telemetry gap'
            : `Initial seeded status at ${shipment.origin}: ${shipment.status}`,
          lat,
          lng,
          occurredAt: shipment.lastEventAt,
        },
      },
      { upsert: true }
    );

    if (eventResult.upsertedCount > 0) {
      upsertedEvents += 1;
    }
  }

  logger.info('Seed completed (Bengaluru / Karnataka)', {
    feature: 'scripts',
    totalRecords: records.length,
    updatedShipments,
    upsertedEvents,
    demoUsers: seededUsers,
  });

  await disconnectDb();
}

seed().catch(async (err) => {
  logger.error('Seed failed', { feature: 'scripts', message: err.message });
  await disconnectDb();
  process.exit(1);
});
