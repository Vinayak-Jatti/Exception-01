export const WAREHOUSES = Object.freeze([
  { id: 'WH-BLR-WF', name: 'Whitefield Hub, Bengaluru, KA', shortName: 'Whitefield', lat: 12.9698, lng: 77.75 },
  { id: 'WH-BLR-PN', name: 'Peenya Logistics Hub, Bengaluru, KA', shortName: 'Peenya', lat: 13.0285, lng: 77.5197 },
  { id: 'WH-BLR-EC', name: 'Electronic City Depot, Bengaluru, KA', shortName: 'Electronic City', lat: 12.8452, lng: 77.6602 },
  { id: 'WH-BLR-YH', name: 'Yelahanka Freight Park, Bengaluru, KA', shortName: 'Yelahanka', lat: 13.1007, lng: 77.5963 },
]);

export const DESTINATION_CITIES = Object.freeze([
  { id: 'MYS', name: 'Mysuru, Karnataka', lat: 12.2958, lng: 76.6394 },
  { id: 'MNG', name: 'Mangaluru, Karnataka', lat: 12.9141, lng: 74.856 },
  { id: 'HUB', name: 'Hubballi-Dharwad, Karnataka', lat: 15.3647, lng: 75.124 },
  { id: 'BLG', name: 'Belagavi, Karnataka', lat: 15.8497, lng: 74.4977 },
  { id: 'TUM', name: 'Tumakuru, Karnataka', lat: 13.3379, lng: 77.1173 },
  { id: 'SHM', name: 'Shivamogga, Karnataka', lat: 13.9299, lng: 75.5681 },
  { id: 'DVG', name: 'Davanagere, Karnataka', lat: 14.4644, lng: 75.9218 },
  { id: 'HSN', name: 'Hassan, Karnataka', lat: 13.0068, lng: 76.0996 },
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

export const SIM_CARRIERS = Object.freeze([
  'Namma Bengaluru Express',
  'Kaveri Freight Lines',
  'Deccan Supply Logistics',
]);

export const SIM_PRODUCTS = Object.freeze([
  'Dunder Copy Paper A4 (Case)',
  'Recycled 80GSM Bond Paper',
  'Cardstock Ivory 110lb',
  'Thermal Invoice Rolls (Box)',
]);
