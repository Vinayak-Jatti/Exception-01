import L from 'leaflet';
import { AT_RISK_COLOR, STATUS_COLORS } from '../constants.js';

const iconCache = new Map();

/**
 * Builds (and caches) a divIcon for a truck. HTML is composed only from
 * internal constants, never from user/server strings, so it is XSS-safe.
 */
export function getTruckIcon(status, isAtRisk, isSelected) {
  const key = `${status}|${isAtRisk}|${isSelected}`;
  if (iconCache.has(key)) return iconCache.get(key);

  const color = isAtRisk ? AT_RISK_COLOR : STATUS_COLORS[status] ?? STATUS_COLORS.IN_TRANSIT;
  const classes = ['sim-truck', isAtRisk && 'sim-truck--risk', isSelected && 'sim-truck--selected']
    .filter(Boolean)
    .join(' ');

  const icon = L.divIcon({
    className: 'sim-marker',
    html: `<span class="${classes}" style="--truck-color:${color}"></span>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
  iconCache.set(key, icon);
  return icon;
}

export const warehouseIcon = L.divIcon({
  className: '',
  html: '<span class="sim-warehouse"></span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

export const cityIcon = L.divIcon({
  className: '',
  html: '<span class="sim-city"></span>',
  iconSize: [10, 10],
  iconAnchor: [5, 5],
});
