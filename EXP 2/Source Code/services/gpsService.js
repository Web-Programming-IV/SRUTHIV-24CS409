const config = require('../config/env');

const EARTH_RADIUS_METERS = 6371000;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Calculates Haversine distance in meters between two lat/lng coordinates.
 */
function haversineMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Approximates minimum distance from point P to segment AB in meters using local equirectangular projection.
 */
function pointToSegmentDistanceMeters(pLat, pLng, aLat, aLng, bLat, bLng) {
  const refLat = toRad((aLat + bLat) / 2);
  const kx = EARTH_RADIUS_METERS * Math.cos(refLat);
  const ky = EARTH_RADIUS_METERS;

  const px = toRad(pLng - aLng) * kx;
  const py = toRad(pLat - aLat) * ky;
  const bx = toRad(bLng - aLng) * kx;
  const by = toRad(bLat - aLat) * ky;

  const lenSq = bx * bx + by * by;
  if (lenSq === 0) return Math.hypot(px, py);

  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  const projX = t * bx;
  const projY = t * by;
  return Math.hypot(px - projX, py - projY);
}

/**
 * Evaluates whether a GPS coordinate deviates from an assigned route.
 */
function evaluateRouteDeviation(lat, lng, route) {
  if (!route) {
    return { isDeviation: false, deviationDistanceMeters: 0 };
  }

  const points =
    Array.isArray(route.pathCoordinates) && route.pathCoordinates.length >= 2
      ? route.pathCoordinates
      : (route.stops || []).map((s) => [s.lat, s.lng]);

  if (points.length === 0) {
    return { isDeviation: false, deviationDistanceMeters: 0 };
  }

  let minDist = Infinity;
  if (points.length === 1) {
    minDist = haversineMeters(lat, lng, points[0][0], points[0][1]);
  } else {
    for (let i = 0; i < points.length - 1; i += 1) {
      const d = pointToSegmentDistanceMeters(
        lat,
        lng,
        points[i][0],
        points[i][1],
        points[i + 1][0],
        points[i + 1][1]
      );
      if (d < minDist) minDist = d;
    }
  }

  const rounded = Math.round(minDist);
  return {
    isDeviation: rounded > config.routeDeviationThresholdMeters,
    deviationDistanceMeters: rounded,
  };
}

module.exports = {
  haversineMeters,
  evaluateRouteDeviation,
};
