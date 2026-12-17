/**
 * Pure geometry helpers. No I/O, no business logic.
 */

/**
 * Linear interpolation between two lat/lng points.
 * @param {{lat:number,lng:number}} from
 * @param {{lat:number,lng:number}} to
 * @param {number} fraction 0..1 (clamped)
 * @returns {{lat:number,lng:number}}
 */
export function interpolatePosition(from, to, fraction) {
  const t = Math.min(1, Math.max(0, fraction));
  return {
    lat: Number((from.lat + (to.lat - from.lat) * t).toFixed(5)),
    lng: Number((from.lng + (to.lng - from.lng) * t).toFixed(5)),
  };
}

/**
 * Compass bearing in degrees (0 = North, 90 = East) from `from` to `to`.
 * @param {{lat:number,lng:number}} from
 * @param {{lat:number,lng:number}} to
 * @returns {number}
 */
export function calculateBearing(from, to) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}
