import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Shipment, ShipmentEvent } from '../features/shipments/shipments.model.js';

const PRODUCTS = [
  'Dunder Copy Paper A4 (Case)',
  'Recycled 20lb Bond Paper',
  'Cardstock Ivory 110lb',
  'Legal Size Paper 8.5x14',
  'Glossy Brochure Stock',
];

const CARRIERS = ['Dunder Freight', 'Scranton Express', 'Keystone Logistics', 'Northeast Haul'];

const ROUTES = [
  { origin: 'Scranton, PA', destination: 'New York, NY', lat: 41.409, lng: -75.6624 },
  { origin: 'Scranton, PA', destination: 'Philadelphia, PA', lat: 39.9526, lng: -75.1652 },
  { origin: 'Scranton, PA', destination: 'Boston, MA', lat: 42.3601, lng: -71.0589 },
  { origin: 'Utica, NY', destination: 'Stamford, CT', lat: 41.0534, lng: -73.5387 },
  { origin: 'Nashua, NH', destination: 'Newark, NJ', lat: 40.7357, lng: -74.1724 },
  { origin: 'Buffalo, NY', destination: 'Albany, NY', lat: 42.6526, lng: -73.7562 },
  { origin: 'Akron, OH', destination: 'Pittsburgh, PA', lat: 40.4406, lng: -79.9959 },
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

    const eta = new Date(now + (i % 5 + 1) * 6 * 3600 * 1000);

    items.push({
      trackingNumber,
      origin: route.origin,
      destination: route.destination,
      carrier: CARRIERS[i % CARRIERS.length],
      status,
      lastEventAt,
      isAtRisk: false,
      product: PRODUCTS[i % PRODUCTS.length],
      quantity: 25 + (i * 10) % 200,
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

async function seed() {
  await connectDb();
  const records = buildSeedShipments();
  let upsertedShipments = 0;
  let upsertedEvents = 0;

  for (const item of records) {
    const { lat, lng, isSilent, ...shipmentFields } = item;

    const result = await Shipment.updateOne(
      { trackingNumber: item.trackingNumber },
      { $setOnInsert: shipmentFields },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      upsertedShipments += 1;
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
            ? 'Last known ping before telemetry gap'
            : `Initial seeded status: ${shipment.status}`,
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

  logger.info('Seed completed', {
    feature: 'scripts',
    totalRecords: records.length,
    upsertedShipments,
    upsertedEvents,
  });

  await disconnectDb();
}

seed().catch(async (err) => {
  logger.error('Seed failed', { feature: 'scripts', message: err.message });
  await disconnectDb();
  process.exit(1);
});
