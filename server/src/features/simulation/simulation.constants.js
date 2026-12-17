export const WAREHOUSES = Object.freeze([
  { id: 'WH-SCR', name: 'Scranton Warehouse, PA', lat: 41.4089, lng: -75.6624 },
  { id: 'WH-UTI', name: 'Utica Warehouse, NY', lat: 43.1009, lng: -75.2327 },
  { id: 'WH-NSH', name: 'Nashua Warehouse, NH', lat: 42.7654, lng: -71.4676 },
  { id: 'WH-AKR', name: 'Akron Warehouse, OH', lat: 41.0814, lng: -81.519 },
]);

export const DESTINATION_CITIES = Object.freeze([
  { id: 'NYC', name: 'New York, NY', lat: 40.7128, lng: -74.006 },
  { id: 'PHL', name: 'Philadelphia, PA', lat: 39.9526, lng: -75.1652 },
  { id: 'BOS', name: 'Boston, MA', lat: 42.3601, lng: -71.0589 },
  { id: 'PIT', name: 'Pittsburgh, PA', lat: 40.4406, lng: -79.9959 },
  { id: 'BUF', name: 'Buffalo, NY', lat: 42.8864, lng: -78.8784 },
  { id: 'BAL', name: 'Baltimore, MD', lat: 39.2904, lng: -76.6122 },
  { id: 'HFD', name: 'Hartford, CT', lat: 41.7658, lng: -72.6734 },
  { id: 'CLE', name: 'Cleveland, OH', lat: 41.4993, lng: -81.6944 },
]);

export const PROBLEM_TYPES = Object.freeze(['DELAY', 'BREAKDOWN', 'SILENT']);

export const TRUCK_PHASES = Object.freeze({
  CREATED: 'CREATED',
  PICKED_UP: 'PICKED_UP',
  MOVING: 'MOVING',
  DELIVERED: 'DELIVERED',
});

export const SIM_TRACKING_PREFIX = 'SIM-';
export const MAX_CONCURRENT_TRUCKS = 8;

export const SPEED_MIN = 0.5;
export const SPEED_MAX = 8;
export const DEFAULT_SPEED = 1;

/** Fraction of the route covered per tick at 1x speed (25 ticks per trip). */
export const BASE_STEP_FRACTION = 0.04;
export const OUT_FOR_DELIVERY_AT = 0.9;

export const DELAY_SPEED_FACTOR = 0.3;
export const DELAY_TICKS = 10;
export const BREAKDOWN_TICKS = 8;

export const ARRIVAL_CHANCE_PER_TICK = 0.3;
export const RANDOM_PROBLEM_CHANCE_PER_TICK = 0.05;

export const SIM_CARRIERS = Object.freeze(['Dunder Freight', 'Scranton Express', 'Keystone Logistics']);
export const SIM_PRODUCTS = Object.freeze([
  'Dunder Copy Paper A4 (Case)',
  'Recycled 20lb Bond Paper',
  'Cardstock Ivory 110lb',
  'Legal Size Paper 8.5x14',
]);
