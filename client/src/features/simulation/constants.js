export const STATUS_COLORS = Object.freeze({
  CREATED: '#64748b',
  PICKED_UP: '#4f46e5',
  IN_TRANSIT: '#2563eb',
  OUT_FOR_DELIVERY: '#0891b2',
  DELIVERED: '#059669',
  DELAYED: '#d97706',
  EXCEPTION: '#e11d48',
});

export const AT_RISK_COLOR = '#e11d48';
export const SPEED_OPTIONS = Object.freeze([0.5, 1, 2, 4, 8]);
export const PROBLEM_OPTIONS = Object.freeze([
  { value: 'DELAY', label: 'Traffic Delay' },
  { value: 'BREAKDOWN', label: 'Breakdown' },
  { value: 'SILENT', label: 'Go Silent (At Risk)' },
]);

export const MAP_VIEW_PRESETS = Object.freeze({
  KARNATAKA: { id: 'KARNATAKA', label: 'Karnataka Network', center: [14.05, 76.2], zoom: 7 },
  BENGALURU: { id: 'BENGALURU', label: 'Bengaluru Hubs', center: [12.985, 77.63], zoom: 11 },
});

export const MAP_CENTER = MAP_VIEW_PRESETS.KARNATAKA.center;
export const MAP_ZOOM = MAP_VIEW_PRESETS.KARNATAKA.zoom;
export const DELIVERED_LINGER_MS = 4000;
export const STATE_REFETCH_DEBOUNCE_MS = 400;
