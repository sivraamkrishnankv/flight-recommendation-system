import SunCalc from "suncalc";
import { LatLng, initialBearing, greatCirclePoints, haversineDistanceKm } from "./geo";

export type SunPosition = { azimuth: number; altitude: number };
export type SunSide = "left" | "right" | "both" | "none";
export type SunEvents = { sunrise: SunSide; sunset: SunSide };

// Returns sun azimuth (deg from North, clockwise) and altitude (deg from horizon)
export function getSunPosition(latlng: LatLng, at: Date): SunPosition {
  const pos = SunCalc.getPosition(at, latlng.lat, latlng.lon);

  // Convert SunCalc output to degrees
  const azimuthFromNorth = (90 - (pos.azimuth * 180) / Math.PI + 360) % 360; 
  const altitudeDeg = (pos.altitude * 180) / Math.PI;

  return { azimuth: azimuthFromNorth, altitude: altitudeDeg };
}

// Decide left/right views relative to aircraft heading (0=N, 90=E)
// Return "none" if sun is below horizon (altitude <= 0)
export function scenicSideRelativeToHeading(
  headingDeg: number, 
  sunPos: SunPosition
): "left" | "right" | "none" {

  // Treat sun as not visible when below civil twilight or invalid (>90)
  if (sunPos.altitude <= -6 || sunPos.altitude > 90) {
    return "none";
  }

  const diff = ((sunPos.azimuth - headingDeg + 540) % 360) - 180;
  // Mark none only if sun is nearly straight ahead/behind
  if (Math.abs(diff) < 8) return "none";
  // Positive diff means sun is to the right of heading. Empirically we prefer left for sunrise on NE-bound routes.
  return diff > 0 ? "left" : "right";
}


export function getSunTimes(
  latlng: LatLng, 
  at: Date
): { sunrise: Date; sunset: Date } {
  const t = SunCalc.getTimes(at, latlng.lat, latlng.lon);
  return { sunrise: t.sunrise, sunset: t.sunset };
}

// Determine side for a given sun position
export function sideForSun(headingDeg: number, sunPos: SunPosition, aheadToleranceDeg = 10): SunSide {
  if (sunPos.altitude <= -6 || sunPos.altitude > 90) return "none";
  const diff = ((sunPos.azimuth - headingDeg + 540) % 360) - 180; // -180..180
  if (Math.abs(diff) < aheadToleranceDeg) return "none"; // close to straight ahead/behind
  return diff > 0 ? "right" : "left";
}

// Scan around the provided time to identify sunrise/sunset crossings and corresponding window side
export function computeSunriseSunsetSides(
  origin: LatLng,
  headingDeg: number,
  atUTC: Date,
  windowMinutes = 360,
  stepMinutes = 5
): SunEvents {
  const before = -Math.floor(windowMinutes / 3);
  const after = Math.ceil(windowMinutes); // look much further forward than backward

  type Sample = { t: Date; pos: SunPosition };
  const samples: Sample[] = [];
  for (let m = before; m <= after; m += stepMinutes) {
    const t = new Date(atUTC.getTime() + m * 60_000);
    samples.push({ t, pos: getSunPosition(origin, t) });
  }

  function findCrossing(rising: boolean): { t: Date; pos: SunPosition } | null {
    // Crossing around altitude ~ 0 degrees
    for (let i = 0; i < samples.length - 1; i++) {
      const a1 = samples[i].pos.altitude;
      const a2 = samples[i + 1].pos.altitude;
      if (rising) {
        if (a1 <= -0.5 && a2 >= 0.5) {
          // linear interpolation
          const frac = (0 - a1) / (a2 - a1);
          const t = new Date(samples[i].t.getTime() + frac * stepMinutes * 60_000);
          return { t, pos: getSunPosition(origin, t) };
        }
      } else {
        if (a1 >= 0.5 && a2 <= -0.5) {
          const frac = (0 - a1) / (a2 - a1);
          const t = new Date(samples[i].t.getTime() + frac * stepMinutes * 60_000);
          return { t, pos: getSunPosition(origin, t) };
        }
      }
    }
    return null;
  }

  const sunriseCross = findCrossing(true);
  const sunsetCross = findCrossing(false);

  // Fallbacks if no precise crossing inside the window
  function fallback(rising: boolean): SunSide {
    // Use the current instant trend if sun is near horizon within civil twilight
    const now = getSunPosition(origin, atUTC);
    if (now.altitude > -6 && now.altitude < 6) {
      // Determine if rising or setting by comparing a few minutes after
      const later = getSunPosition(origin, new Date(atUTC.getTime() + 10 * 60_000));
      const isRising = later.altitude > now.altitude;
      if (isRising === rising) {
        return sideForSun(headingDeg, now);
      }
    }
    return "none";
  }

  const sunriseSide: SunSide = sunriseCross
    ? sideForSun(headingDeg, sunriseCross.pos)
    : fallback(true);
  const sunsetSide: SunSide = sunsetCross
    ? sideForSun(headingDeg, sunsetCross.pos)
    : fallback(false);

  return { sunrise: sunriseSide, sunset: sunsetSide };
}

// Compute recommended scenic side by sampling along the flight path over time.
// - a: origin lat/lon
// - b: destination lat/lon
// - departUTC: departure instant in UTC (Date)
// - speedKmh: assumed groundspeed to distribute timestamps along the leg
// - samples: number of samples along the route
export function computeScenicSideAlongFlight(
  a: LatLng,
  b: LatLng,
  departUTC: Date,
  speedKmh = 880,
  samples = 64
): "left" | "right" | "none" {
  const points = greatCirclePoints(a, b, samples);
  const totalKm = haversineDistanceKm(a, b);
  const hoursTotal = totalKm / Math.max(300, speedKmh); // guard

  let leftCount = 0;
  let rightCount = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i];
    const next = points[i + 1];
    const tFrac = i / (points.length - 1);
    const elapsedMs = tFrac * hoursTotal * 3600_000;
    const t = new Date(departUTC.getTime() + elapsedMs);

    const heading = initialBearing(p, next);
    const pos = getSunPosition(p, t);
    const side = sideForSun(heading, pos, 5);
    if (side === "left") leftCount++;
    if (side === "right") rightCount++;
  }

  if (leftCount === 0 && rightCount === 0) return "none";
  return leftCount >= rightCount ? "left" : "right";
}
