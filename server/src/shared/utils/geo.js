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
