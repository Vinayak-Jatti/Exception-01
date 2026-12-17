import { interpolatePosition } from '../../shared/utils/geo.js';
import {
  BASE_STEP_FRACTION,
  BREAKDOWN_TICKS,
  DELAY_SPEED_FACTOR,
  DELAY_TICKS,
  OUT_FOR_DELIVERY_AT,
  TRUCK_PHASES,
} from './simulation.constants.js';

/**
 * Pure truck state machine. Given a truck and the speed multiplier, returns the
 * next truck state plus the event to ingest (or null). No I/O happens here, so
 * the engine can commit the new state only after the event write succeeds.
 */

function withEvent(truck, status, position, notes) {
  return {
    truck: { ...truck, status, position, seq: truck.seq + 1 },
    event: { status, position, notes, seq: truck.seq },
  };
}

function locationLabel(truck, progress) {
  if (progress >= 1) return truck.destination.name;
  return `En route to ${truck.destination.name} (${Math.round(progress * 100)}%)`;
}

function planBreakdown(truck) {
  if (!truck.problemReported) {
    const next = { ...truck, problemReported: true, problemTicksLeft: BREAKDOWN_TICKS };
    return withEvent(next, 'EXCEPTION', truck.position, 'Truck breakdown reported, vehicle stopped');
  }
  if (truck.problemTicksLeft > 1) {
    return { truck: { ...truck, problemTicksLeft: truck.problemTicksLeft - 1 }, event: null };
  }
  const repaired = { ...truck, problem: null, problemReported: false, problemTicksLeft: 0 };
  return withEvent(repaired, 'IN_TRANSIT', truck.position, 'Repair complete, resuming route');
}

function nextDelayState(truck) {
  const ticksLeft = (truck.problemReported ? truck.problemTicksLeft : DELAY_TICKS) - 1;
  if (ticksLeft <= 0) {
    return { problem: null, problemReported: false, problemTicksLeft: 0 };
  }
  return { problemReported: true, problemTicksLeft: ticksLeft };
}

function planMovement(truck, speed) {
  const isDelayed = truck.problem === 'DELAY';
  const factor = isDelayed ? DELAY_SPEED_FACTOR : 1;
  const progress = Math.min(1, truck.progress + BASE_STEP_FRACTION * speed * factor);
  const position = interpolatePosition(truck.origin, truck.destination, progress);

  let status = progress >= OUT_FOR_DELIVERY_AT ? 'OUT_FOR_DELIVERY' : 'IN_TRANSIT';
  if (isDelayed && progress < 1) status = 'DELAYED';
  if (progress >= 1) status = 'DELIVERED';

  const phase = progress >= 1 ? TRUCK_PHASES.DELIVERED : TRUCK_PHASES.MOVING;
  const delayState = isDelayed ? nextDelayState(truck) : {};
  const next = { ...truck, ...delayState, progress, phase };
  const notes = isDelayed ? 'Traffic delay, reduced speed' : locationLabel(truck, progress);
  return withEvent(next, status, position, notes);
}

/**
 * @param {object} truck current truck state
 * @param {number} speed speed multiplier
 * @returns {{truck: object, event: object|null}}
 */
export function planTruckStep(truck, speed) {
  if (truck.phase === TRUCK_PHASES.CREATED) {
    return withEvent({ ...truck, phase: TRUCK_PHASES.PICKED_UP }, 'PICKED_UP', truck.origin, 'Picked up at warehouse');
  }
  if (truck.phase === TRUCK_PHASES.PICKED_UP) {
    return withEvent({ ...truck, phase: TRUCK_PHASES.MOVING }, 'IN_TRANSIT', truck.origin, 'Departed warehouse');
  }
  if (truck.phase !== TRUCK_PHASES.MOVING) return { truck, event: null };
  if (truck.problem === 'SILENT') return { truck, event: null };
  if (truck.problem === 'BREAKDOWN') return planBreakdown(truck);
  return planMovement(truck, speed);
}

/**
 * A truck can receive a problem only while moving and problem-free.
 * @param {object} truck
 * @returns {boolean}
 */
export function isEligibleForProblem(truck) {
  return truck.phase === TRUCK_PHASES.MOVING && !truck.problem;
}
