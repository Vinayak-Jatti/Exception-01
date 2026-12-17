export const SHIPMENT_STATUSES = Object.freeze([
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'DELAYED',
  'EXCEPTION',
]);

export const TERMINAL_STATUSES = Object.freeze(['DELIVERED']);

export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 50;
export const MAX_TIMELINE_EVENTS = 200;
export const AT_RISK_CHECK_INTERVAL_MS = 30_000;
