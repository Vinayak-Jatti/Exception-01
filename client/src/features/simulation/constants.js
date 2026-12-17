export const STATUS_COLORS = Object.freeze({
  CREATED: '#a3a3a3',
  PICKED_UP: '#525252',
  IN_TRANSIT: '#0a0a0a',
  OUT_FOR_DELIVERY: '#2563eb',
  DELIVERED: '#059669',
  DELAYED: '#d97706',
  EXCEPTION: '#e11d48',
});

export const AT_RISK_COLOR = '#e11d48';
export const SPEED_OPTIONS = Object.freeze([0.5, 1, 2, 4, 8]);
export const PROBLEM_OPTIONS = Object.freeze([
  { value: 'DELAY', label: 'Delay' },
  { value: 'BREAKDOWN', label: 'Breakdown' },
  { value: 'SILENT', label: 'Go silent' },
]);

export const MAP_CENTER = Object.freeze([41.6, -76.2]);
export const MAP_ZOOM = 6;
export const DELIVERED_LINGER_MS = 4000;
export const STATE_REFETCH_DEBOUNCE_MS = 400;
