import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { ConflictError, NotFoundError } from '../../shared/errors/AppError.js';
import { eventBus } from '../../shared/events/eventBus.js';
import { emitRealtimeEvent } from '../../shared/realtime/socket.js';
import {
  AT_RISK_CHECK_INTERVAL_MS,
  MAX_TIMELINE_EVENTS,
  TERMINAL_STATUSES,
} from './shipments.constants.js';
import { Shipment, ShipmentEvent } from './shipments.model.js';

let atRiskTimer = null;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SHIPMENT_LIST_PROJECTION =
  'trackingNumber origin destination carrier status lastEventAt isAtRisk product quantity eta supplierId createdAt updatedAt';

export async function listShipments({ page, limit, status, atRisk, search }) {
  const filter = { deletedAt: null };

  if (status) {
    filter.status = status;
  }

  if (atRisk === 'true') {
    filter.isAtRisk = true;
  } else if (atRisk === 'false') {
    filter.isAtRisk = false;
  }

  if (search) {
    const prefix = escapeRegex(search.trim().toUpperCase());
    filter.trackingNumber = new RegExp(`^${prefix}`);
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Shipment.find(filter)
      .select(SHIPMENT_LIST_PROJECTION)
      .sort({ isAtRisk: -1, lastEventAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Shipment.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getShipmentById(id) {
  const shipment = await Shipment.findOne({ _id: id, deletedAt: null })
    .select(SHIPMENT_LIST_PROJECTION)
    .lean();

  if (!shipment) {
    throw new NotFoundError('Shipment not found');
  }

  const events = await ShipmentEvent.find({ shipmentId: shipment._id })
    .sort({ occurredAt: -1, createdAt: -1 })
    .limit(MAX_TIMELINE_EVENTS)
    .lean();

  return { shipment, events };
}

export async function createShipment(payload) {
  const trackingNumber = payload.trackingNumber.trim().toUpperCase();

  const existing = await Shipment.findOne({ trackingNumber }).select('_id').lean();
  if (existing) {
    throw new ConflictError(`Shipment with trackingNumber ${trackingNumber} already exists`);
  }

  const now = new Date();
  const shipment = await Shipment.create({
    trackingNumber,
    origin: payload.origin,
    destination: payload.destination,
    carrier: payload.carrier,
    status: 'CREATED',
    lastEventAt: now,
    isAtRisk: false,
    product: payload.product ?? null,
    quantity: payload.quantity ?? null,
    eta: payload.eta ?? null,
    supplierId: payload.supplierId ?? null,
  });

  const initialEvent = await ShipmentEvent.create({
    shipmentId: shipment._id,
    trackingNumber,
    idempotencyKey: `init-${trackingNumber}-${now.getTime()}`,
    status: 'CREATED',
    location: payload.origin,
    notes: 'Shipment created',
    occurredAt: now,
  });

  const shipmentObj = shipment.toObject();
  emitRealtimeEvent('shipment:created', shipmentObj);

  return { shipment: shipmentObj, initialEvent: initialEvent.toObject() };
}

export async function ingestEvent(payload) {
  const trackingNumber = payload.trackingNumber.trim().toUpperCase();

  const existingEvent = await ShipmentEvent.findOne({
    idempotencyKey: payload.idempotencyKey,
  }).lean();

  if (existingEvent) {
    const existingShipment = await Shipment.findOne({
      _id: existingEvent.shipmentId,
      deletedAt: null,
    })
      .select(SHIPMENT_LIST_PROJECTION)
      .lean();

    return {
      shipment: existingShipment,
      event: existingEvent,
      duplicate: true,
      ignoredForState: false,
    };
  }

  const shipment = await Shipment.findOne({ trackingNumber, deletedAt: null });
  if (!shipment) {
    throw new NotFoundError(`Shipment ${trackingNumber} not found`);
  }

  if (TERMINAL_STATUSES.includes(shipment.status)) {
    throw new ConflictError(`Shipment ${trackingNumber} is already DELIVERED`);
  }

  const occurredAt = payload.occurredAt ? new Date(payload.occurredAt) : new Date();

  let createdEvent;
  try {
    createdEvent = await ShipmentEvent.create({
      shipmentId: shipment._id,
      trackingNumber,
      idempotencyKey: payload.idempotencyKey,
      status: payload.status,
      location: payload.location,
      notes: payload.notes ?? '',
      lat: payload.lat ?? null,
      lng: payload.lng ?? null,
      occurredAt,
    });
  } catch (err) {
    if (err.code === 11000) {
      const racedEvent = await ShipmentEvent.findOne({
        idempotencyKey: payload.idempotencyKey,
      }).lean();
      return {
        shipment: shipment.toObject(),
        event: racedEvent,
        duplicate: true,
        ignoredForState: false,
      };
    }
    throw err;
  }

  const shouldUpdateState = occurredAt >= shipment.lastEventAt;
  if (shouldUpdateState) {
    shipment.status = payload.status;
    shipment.lastEventAt = occurredAt;
    shipment.isAtRisk = false;
    await shipment.save();
  }

  const eventObj = createdEvent.toObject();
  const shipmentObj = shipment.toObject();

  emitRealtimeEvent('shipment:event', {
    shipmentId: String(shipment._id),
    trackingNumber: shipment.trackingNumber,
    event: eventObj,
  });

  if (shouldUpdateState) {
    emitRealtimeEvent('shipment:updated', shipmentObj);
  }

  eventBus.emit('shipment:event_ingested', {
    shipment: shipmentObj,
    event: eventObj,
    ignoredForState: !shouldUpdateState,
  });

  return {
    shipment: shipmentObj,
    event: eventObj,
    duplicate: false,
    ignoredForState: !shouldUpdateState,
  };
}

export async function evaluateAtRiskShipments() {
  const cutoff = new Date(Date.now() - env.AT_RISK_THRESHOLD_MINUTES * 60 * 1000);

  const staleShipments = await Shipment.find({
    deletedAt: null,
    status: { $ne: 'DELIVERED' },
    isAtRisk: false,
    lastEventAt: { $lt: cutoff },
  })
    .select(SHIPMENT_LIST_PROJECTION)
    .lean();

  if (staleShipments.length === 0) {
    return 0;
  }

  const ids = staleShipments.map((s) => s._id);
  await Shipment.updateMany(
    { _id: { $in: ids }, isAtRisk: false },
    { $set: { isAtRisk: true } }
  );

  for (const shipment of staleShipments) {
    emitRealtimeEvent('shipment:updated', {
      ...shipment,
      isAtRisk: true,
    });
  }

  logger.info('Flagged silent shipments as At Risk', {
    feature: 'shipments',
    count: staleShipments.length,
    thresholdMinutes: env.AT_RISK_THRESHOLD_MINUTES,
  });

  return staleShipments.length;
}

export function startAtRiskMonitor(intervalMs = AT_RISK_CHECK_INTERVAL_MS) {
  if (atRiskTimer) {
    return;
  }

  evaluateAtRiskShipments().catch((err) => {
    logger.error('Initial At-Risk check failed', {
      feature: 'shipments',
      message: err.message,
    });
  });

  atRiskTimer = setInterval(() => {
    evaluateAtRiskShipments().catch((err) => {
      logger.error('Periodic At-Risk check failed', {
        feature: 'shipments',
        message: err.message,
      });
    });
  }, intervalMs);

  atRiskTimer.unref();
}

export function stopAtRiskMonitor() {
  if (atRiskTimer) {
    clearInterval(atRiskTimer);
    atRiskTimer = null;
  }
}

export async function getIncomingQuantitiesByProduct() {
  const rows = await Shipment.aggregate([
    {
      $match: {
        deletedAt: null,
        status: { $ne: 'DELIVERED' },
        isAtRisk: false,
        product: { $ne: null },
        quantity: { $gt: 0 },
      },
    },
    {
      $group: {
        _id: '$product',
        incoming: { $sum: '$quantity' },
      },
    },
  ]);

  const map = new Map();
  for (const row of rows) {
    if (row._id) {
      map.set(row._id, row.incoming);
    }
  }
  return map;
}
