import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { ConflictError, NotFoundError } from '../../shared/errors/AppError.js';
import { emitRealtimeEvent } from '../../shared/realtime/socket.js';
import { calculateBearing } from '../../shared/utils/geo.js';
import { createShipment, ingestEvent } from '../shipments/index.js';
import {
  ARRIVAL_CHANCE_PER_TICK,
  DEFAULT_SPEED,
  DESTINATION_CITIES,
  MAX_CONCURRENT_TRUCKS,
  PROBLEM_TYPES,
  RANDOM_PROBLEM_CHANCE_PER_TICK,
  SIM_CARRIERS,
  SIM_PRODUCTS,
  SIM_TRACKING_PREFIX,
  TRUCK_PHASES,
  WAREHOUSES,
} from './simulation.constants.js';
import { isEligibleForProblem, planTruckStep } from './simulation.engine.js';

const LOG_META = { feature: 'simulation' };

const state = {
  running: false,
  speed: DEFAULT_SPEED,
  randomProblems: false,
  tickMs: env.SIM_TICK_MS ?? 2000,
  tickCount: 0,
  lastTickAt: null,
  ticking: false,
  timer: null,
  trucks: new Map(),
};

const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];

function buildTrackingNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0');
  return `${SIM_TRACKING_PREFIX}${stamp}${suffix}`;
}

async function spawnTruck() {
  const warehouse = pickRandom(WAREHOUSES);
  const destination = pickRandom(DESTINATION_CITIES);
  const carrier = pickRandom(SIM_CARRIERS);
  const product = pickRandom(SIM_PRODUCTS);
  const quantity = 20 + Math.floor(Math.random() * 180);

  const { shipment } = await createShipment({
    trackingNumber: buildTrackingNumber(),
    origin: warehouse.name,
    destination: destination.name,
    carrier,
    product,
    quantity,
    eta: new Date(Date.now() + 6 * 3600 * 1000),
  });

  const truck = {
    shipmentId: String(shipment._id),
    trackingNumber: shipment.trackingNumber,
    origin: warehouse,
    destination,
    carrier,
    product,
    quantity,
    heading: calculateBearing(warehouse, destination),
    position: { lat: warehouse.lat, lng: warehouse.lng },
    progress: 0,
    phase: TRUCK_PHASES.CREATED,
    status: 'CREATED',
    lastEventAt: shipment.lastEventAt ?? new Date(),
    lastLocation: warehouse.name,
    problem: null,
    problemReported: false,
    problemTicksLeft: 0,
    seq: 1,
  };
  state.trucks.set(truck.shipmentId, truck);
  logger.info('Simulated order arrived', { ...LOG_META, trackingNumber: truck.trackingNumber });
}

function mergeInjectedProblem(beforeTruck, plannedTruck) {
  const latest = state.trucks.get(beforeTruck.shipmentId);
  if (!beforeTruck.problem && latest?.problem) {
    return {
      ...plannedTruck,
      problem: latest.problem,
      problemReported: latest.problemReported,
      problemTicksLeft: latest.problemTicksLeft,
    };
  }
  return plannedTruck;
}

async function commitStep(truck) {
  const plan = planTruckStep(truck, state.speed);
  let telemetryPatch = {};
  if (plan.event) {
    const location = plan.event.status === 'DELIVERED' ? truck.destination.name : plan.event.notes;
    const ingested = await ingestEvent({
      trackingNumber: truck.trackingNumber,
      status: plan.event.status,
      location,
      notes: plan.event.notes,
      idempotencyKey: `sim-${truck.shipmentId}-${plan.event.seq}`,
      lat: plan.event.position.lat,
      lng: plan.event.position.lng,
    });
    telemetryPatch = {
      lastEventAt: ingested.event?.occurredAt ?? new Date(),
      lastLocation: location,
    };
  }
  if (plan.truck.phase === TRUCK_PHASES.DELIVERED) {
    state.trucks.delete(truck.shipmentId);
    return;
  }
  const merged = mergeInjectedProblem(truck, { ...plan.truck, ...telemetryPatch });
  state.trucks.set(truck.shipmentId, merged);
}

async function stepTruck(truck) {
  try {
    await commitStep(truck);
  } catch (err) {
    if (err instanceof ConflictError || err instanceof NotFoundError) {
      state.trucks.delete(truck.shipmentId);
    }
    logger.warn('Simulation step failed', {
      ...LOG_META,
      trackingNumber: truck.trackingNumber,
      message: err.message,
    });
  }
}

function maybeTriggerRandomProblem() {
  if (!state.randomProblems || Math.random() >= RANDOM_PROBLEM_CHANCE_PER_TICK) return;
  const candidates = [...state.trucks.values()].filter(isEligibleForProblem);
  if (candidates.length === 0) return;
  applyProblem(pickRandom(candidates), pickRandom(PROBLEM_TYPES));
}

async function maybeSpawn() {
  if (state.trucks.size >= MAX_CONCURRENT_TRUCKS) return;
  const forceFirst = state.trucks.size === 0;
  if (!forceFirst && Math.random() >= ARRIVAL_CHANCE_PER_TICK) return;
  await spawnTruck();
}

function broadcastSimulationState() {
  emitRealtimeEvent('simulation:tick', getSimulationState());
}

async function runTick() {
  if (state.ticking || !state.running) return;
  state.ticking = true;
  state.tickCount += 1;
  state.lastTickAt = new Date().toISOString();
  try {
    const existingIds = [...state.trucks.keys()];
    await maybeSpawn().catch((err) => {
      logger.warn('Simulated order arrival failed', { ...LOG_META, message: err.message });
    });
    maybeTriggerRandomProblem();
    const current = existingIds.map((id) => state.trucks.get(id)).filter(Boolean);
    await Promise.allSettled(current.map(stepTruck));
    broadcastSimulationState();
  } catch (err) {
    logger.error('Simulation tick failed', { ...LOG_META, message: err.message });
  } finally {
    state.ticking = false;
  }
}

function applyProblem(truck, type) {
  const updated = { ...truck, problem: type, problemReported: false, problemTicksLeft: 0 };
  state.trucks.set(truck.shipmentId, updated);
  logger.info('Simulation problem injected', { ...LOG_META, type, trackingNumber: truck.trackingNumber });
  return updated;
}

function serializeTruck(truck) {
  const { seq, problemReported, ...publicFields } = truck;
  return publicFields;
}

/** @returns {object} public, serializable simulation state */
export function getSimulationState() {
  return {
    running: state.running,
    speed: state.speed,
    randomProblems: state.randomProblems,
    tickMs: state.tickMs,
    tickCount: state.tickCount,
    lastTickAt: state.lastTickAt,
    maxTrucks: MAX_CONCURRENT_TRUCKS,
    trackingPrefix: SIM_TRACKING_PREFIX,
    warehouses: WAREHOUSES,
    cities: DESTINATION_CITIES,
    trucks: [...state.trucks.values()].map(serializeTruck),
  };
}

/** Starts (or resumes) the engine. Idempotent. */
export function startSimulation({ randomProblems } = {}) {
  if (typeof randomProblems === 'boolean') state.randomProblems = randomProblems;
  if (!state.running) {
    state.running = true;
    state.timer = setInterval(runTick, state.tickMs);
    state.timer.unref();
    runTick();
    logger.info('Simulation started', { ...LOG_META, tickMs: state.tickMs, speed: state.speed });
  }
  const snapshot = getSimulationState();
  emitRealtimeEvent('simulation:tick', snapshot);
  return snapshot;
}

/** Pauses the engine; trucks keep their in-memory state. Idempotent. */
export function pauseSimulation() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
  state.running = false;
  logger.info('Simulation paused', LOG_META);
  const snapshot = getSimulationState();
  emitRealtimeEvent('simulation:tick', snapshot);
  return snapshot;
}

export function setSimulationSpeed(multiplier) {
  state.speed = multiplier;
  const snapshot = getSimulationState();
  emitRealtimeEvent('simulation:tick', snapshot);
  return snapshot;
}

/**
 * Injects a problem into a specific truck, or a random eligible one.
 */
export function injectProblem({ type, shipmentId }) {
  if (shipmentId) {
    const truck = state.trucks.get(shipmentId);
    if (!truck) throw new NotFoundError('Simulated truck not found');
    if (!isEligibleForProblem(truck)) throw new ConflictError('Truck is not moving or already has a problem');
    const injected = serializeTruck(applyProblem(truck, type));
    const snapshot = getSimulationState();
    emitRealtimeEvent('simulation:tick', snapshot);
    return { truck: injected, state: snapshot };
  }
  const candidates = [...state.trucks.values()].filter(isEligibleForProblem);
  if (candidates.length === 0) throw new ConflictError('No moving truck available for this problem');
  const injected = serializeTruck(applyProblem(pickRandom(candidates), type));
  const snapshot = getSimulationState();
  emitRealtimeEvent('simulation:tick', snapshot);
  return { truck: injected, state: snapshot };
}

/** Used by graceful shutdown. */
export function stopSimulation() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
  state.running = false;
}
