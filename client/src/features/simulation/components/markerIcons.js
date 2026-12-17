import L from 'leaflet';
import { AT_RISK_COLOR, STATUS_COLORS } from '../constants.js';

const pngCache = new Map();
const iconCache = new Map();
const warehouseCache = new Map();

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function paintTruckChassis(ctx, bodyColor, isSelected) {
  const wheels = [
    [23, 21, 5, 11],
    [60, 21, 5, 11],
    [23, 55, 5, 12],
    [60, 55, 5, 12],
  ];
  ctx.fillStyle = '#171717';
  for (const [wx, wy, ww, wh] of wheels) {
    drawRoundedRect(ctx, wx, wy, ww, wh, 2);
    ctx.fill();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(10, 10, 10, 0.28)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = isSelected ? '#0a0a0a' : '#ffffff';
  drawRoundedRect(ctx, 25, 11, 38, 64, 9);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = bodyColor;
  drawRoundedRect(ctx, 28, 14, 32, 22, 6);
  ctx.fill();
  drawRoundedRect(ctx, 28, 37, 32, 35, 5);
  ctx.fill();
}

function paintTruckDetails(ctx) {
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, 31, 19, 26, 8, 3);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(31, 13, 6, 2.5);
  ctx.fillRect(51, 13, 6, 2.5);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.5;
  for (const y of [45, 54, 63]) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(56, y);
    ctx.stroke();
  }
}

function getTruckPngDataUrl(bodyColor, isSelected) {
  const key = `${bodyColor}|${isSelected}`;
  if (pngCache.has(key)) return pngCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 88;
  canvas.height = 88;
  const ctx = canvas.getContext('2d');
  paintTruckChassis(ctx, bodyColor, isSelected);
  paintTruckDetails(ctx);

  const url = canvas.toDataURL('image/png');
  pngCache.set(key, url);
  return url;
}

/**
 * Resolves the status-level color for a truck marker and route trail.
 */
export function resolveTruckColor(status, isAtRisk) {
  if (isAtRisk) return AT_RISK_COLOR;
  return STATUS_COLORS[status] ?? STATUS_COLORS.IN_TRANSIT;
}

/**
 * Returns a cached Leaflet divIcon embedding a 2x Retina color-coded PNG truck
 * sprite rotated to the truck's highway compass heading.
 */
export function getTruckIcon(status, isAtRisk, isSelected, heading = 0) {
  const color = resolveTruckColor(status, isAtRisk);
  const angle = Math.round((heading || 0) / 5) * 5;
  const key = `${color}|${isAtRisk}|${isSelected}|${angle}`;
  if (iconCache.has(key)) return iconCache.get(key);

  const pngUrl = getTruckPngDataUrl(color, isSelected);
  const pulse = isAtRisk || status === 'EXCEPTION';
  const wrapClass = ['sim-truck-wrap', pulse && 'sim-truck-wrap--risk', isSelected && 'sim-truck-wrap--selected']
    .filter(Boolean)
    .join(' ');

  const icon = L.divIcon({
    className: 'sim-marker',
    html: `<span class="${wrapClass}" style="--truck-color:${color}"><img class="sim-truck-png" src="${pngUrl}" alt="" style="transform:rotate(${angle}deg)" /></span>`,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });
  iconCache.set(key, icon);
  return icon;
}

const SAFE_LABEL_RE = /[^a-zA-Z0-9 -]/g;

export function getWarehouseIcon(shortName = 'Hub') {
  const safe = String(shortName).replace(SAFE_LABEL_RE, '').slice(0, 18);
  if (warehouseCache.has(safe)) return warehouseCache.get(safe);

  const icon = L.divIcon({
    className: '',
    html: `<span class="sim-warehouse-wrap"><span class="sim-warehouse">WH</span><span class="sim-warehouse-tag">${safe}</span></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
  warehouseCache.set(safe, icon);
  return icon;
}

export const cityIcon = L.divIcon({
  className: '',
  html: '<span class="sim-city"></span>',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});
