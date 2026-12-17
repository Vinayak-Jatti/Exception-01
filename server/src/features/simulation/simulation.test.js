import { describe, expect, it } from 'vitest';
import {
  BASE_STEP_FRACTION,
  BREAKDOWN_TICKS,
  DELAY_SPEED_FACTOR,
  TRUCK_PHASES,
} from './simulation.constants.js';
import { isEligibleForProblem, planTruckStep } from './simulation.engine.js';

function makeTruck(overrides = {}) {
  return {
    shipmentId: 'abc',
    trackingNumber: 'SIM-TEST',
    origin: { name: 'Scranton Warehouse, PA', lat: 41, lng: -75 },
    destination: { name: 'New York, NY', lat: 40, lng: -74 },
    position: { lat: 41, lng: -75 },
    progress: 0,
    phase: TRUCK_PHASES.MOVING,
    status: 'IN_TRANSIT',
    problem: null,
    problemReported: false,
    problemTicksLeft: 0,
    seq: 3,
    ...overrides,
  };
}

describe('simulation engine (pure state machine)', () => {
  it('walks CREATED -> PICKED_UP -> IN_TRANSIT with an event each step', () => {
    const created = makeTruck({ phase: TRUCK_PHASES.CREATED, status: 'CREATED', seq: 1 });
    const pickedUp = planTruckStep(created, 1);
    expect(pickedUp.event.status).toBe('PICKED_UP');
    expect(pickedUp.event.seq).toBe(1);
    expect(pickedUp.truck.seq).toBe(2);

    const departed = planTruckStep(pickedUp.truck, 1);
    expect(departed.event.status).toBe('IN_TRANSIT');
    expect(departed.truck.phase).toBe(TRUCK_PHASES.MOVING);
  });

  it('moves the truck along the line, scaled by speed', () => {
    const { truck, event } = planTruckStep(makeTruck(), 2);
    expect(truck.progress).toBeCloseTo(BASE_STEP_FRACTION * 2);
    expect(event.position.lat).toBeLessThan(41);
    expect(event.position.lng).toBeGreaterThan(-75);
  });

  it('goes OUT_FOR_DELIVERY near the end and DELIVERED at the destination', () => {
    const near = planTruckStep(makeTruck({ progress: 0.88 }), 1);
    expect(near.event.status).toBe('OUT_FOR_DELIVERY');

    const done = planTruckStep(makeTruck({ progress: 0.99 }), 1);
    expect(done.event.status).toBe('DELIVERED');
    expect(done.truck.phase).toBe(TRUCK_PHASES.DELIVERED);
    expect(done.event.position).toEqual({ lat: 40, lng: -74 });
  });

  it('SILENT freezes the truck and emits no event', () => {
    const truck = makeTruck({ problem: 'SILENT', progress: 0.5 });
    const result = planTruckStep(truck, 1);
    expect(result.event).toBeNull();
    expect(result.truck.progress).toBe(0.5);
  });

  it('BREAKDOWN reports EXCEPTION once, stays put, then resumes', () => {
    let result = planTruckStep(makeTruck({ problem: 'BREAKDOWN', progress: 0.4 }), 1);
    expect(result.event.status).toBe('EXCEPTION');

    for (let i = 0; i < BREAKDOWN_TICKS - 1; i += 1) {
      result = planTruckStep(result.truck, 1);
      expect(result.event).toBeNull();
      expect(result.truck.progress).toBe(0.4);
    }

    result = planTruckStep(result.truck, 1);
    expect(result.event.status).toBe('IN_TRANSIT');
    expect(result.truck.problem).toBeNull();
  });

  it('DELAY slows movement and reports DELAYED', () => {
    const { truck, event } = planTruckStep(makeTruck({ problem: 'DELAY' }), 1);
    expect(event.status).toBe('DELAYED');
    expect(truck.progress).toBeCloseTo(BASE_STEP_FRACTION * DELAY_SPEED_FACTOR);
  });

  it('only moving, problem-free trucks are eligible for injection', () => {
    expect(isEligibleForProblem(makeTruck())).toBe(true);
    expect(isEligibleForProblem(makeTruck({ problem: 'DELAY' }))).toBe(false);
    expect(isEligibleForProblem(makeTruck({ phase: TRUCK_PHASES.CREATED }))).toBe(false);
  });
});
