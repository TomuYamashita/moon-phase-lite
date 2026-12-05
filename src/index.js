// moon-phase-lite: Moon phases, moon age and new/full moon times from a few
// main terms of the standard lunar and solar theories (Meeus, "Astronomical
// Algorithms", ch. 25 and 47, truncated). No dependencies.
//
// Accuracy: phase times agree with NASA GSFC "Phases of the Moon" to within a
// few minutes for 2026-2027 (see test/). It is meant for calendars, apps and
// teaching, not for precise ephemerides.

const RAD = Math.PI / 180;
const wrap = (d) => ((d % 360) + 360) % 360;
const wrap180 = (d) => wrap(d + 180) - 180;

/** Mean synodic month in days (new moon to new moon). */
export const SYNODIC_MONTH = 29.530588;
// TT - UT, about 69 s in the 2020s. Small enough to keep fixed for this purpose.
const DELTA_T = 69 / 86400;

/** Date -> Julian Day (UT). */
export const julian = (date) => date.getTime() / 86400000 + 2440587.5;
/** Julian Day (UT) -> Date. */
export const fromJulian = (jd) => new Date((jd - 2440587.5) * 86400000);
const toJd = (t) => (t instanceof Date ? julian(t) : t);

/** Apparent ecliptic longitude of the Sun in degrees (low precision). */
export function sunLongitude(jd) {
  const T = (jd + DELTA_T - 2451545) / 36525;
  const M = (357.52911 + 35999.05029 * T) * RAD;
  return wrap(280.46646 + 36000.76983 * T + (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M));
}

/** Geocentric ecliptic longitude/latitude (degrees) and distance (km) of the Moon. */
export function moonPosition(jd) {
  const T = (jd + DELTA_T - 2451545) / 36525;
  const L = 218.3164477 + 481267.88123421 * T;
  const D = (297.8501921 + 445267.1114034 * T) * RAD; // mean elongation
  const M = (357.5291092 + 35999.0502909 * T) * RAD; // Sun's mean anomaly
  const m = (134.9633964 + 477198.8675055 * T) * RAD; // Moon's mean anomaly
  const F = (93.272095 + 483202.0175233 * T) * RAD; // argument of latitude
  const s = Math.sin, c = Math.cos;
  const lon = L + 1e-6 * (6288774 * s(m) + 1274027 * s(2 * D - m) + 658314 * s(2 * D) + 213618 * s(2 * m) - 185116 * s(M) - 114332 * s(2 * F)
    + 58793 * s(2 * D - 2 * m) + 57066 * s(2 * D - M - m) + 53322 * s(2 * D + m) + 45758 * s(2 * D - M) - 40923 * s(M - m) - 34720 * s(D)
    - 30383 * s(M + m) + 15327 * s(2 * D - 2 * F));
  const lat = 1e-6 * (5128122 * s(F) + 280602 * s(m + F) + 277693 * s(m - F) + 173237 * s(2 * D - F));
  const dist = 385000.56 + 1e-3 * (-20905355 * c(m) - 3699111 * c(2 * D - m) - 2955968 * c(2 * D) - 569925 * c(2 * m));
  return { lon: wrap(lon), lat, dist };
}

/** Angle from the Sun to the Moon along the ecliptic, 0-360 (0 = new, 90 = first quarter, 180 = full, 270 = last quarter). */
export const elongation = (t) => { const jd = toJd(t); return wrap(moonPosition(jd).lon - sunLongitude(jd)); };

/**
 * Time (Julian Day) when the elongation reaches `target` (0, 90, 180, 270 or any angle).
 * dir = 1 finds the next one after `t`, dir = -1 the previous one.
 * Newton iteration on the elongation (the Moon gains about 12.19 degrees a day on the Sun).
 */
export function phaseTime(t, target, dir = 1) {
  const jd = toJd(t);
  const ahead = wrap((target - elongation(jd)) * dir);
  let x = jd + (dir * ahead) / 360 * SYNODIC_MONTH;
  for (let i = 0; i < 12; i++) {
    const d = wrap180(elongation(x) - target);
    x -= d / 12.19;
    if (Math.abs(d) < 1e-5) break;
  }
  if ((x - jd) * dir < -0.01) return phaseTime(jd + dir * 2, target, dir);
  return x;
}

const NAMES = { 0: 'new', 90: 'firstQuarter', 180: 'full', 270: 'lastQuarter' };

/** New moons, quarters and full moons in [from, to), sorted by time. */
export function phasesBetween(from, to) {
  const j0 = toJd(from), j1 = toJd(to), out = [];
  for (const phase of [0, 90, 180, 270]) {
    let x = phaseTime(j0 - 0.001, phase);
    while (x < j1) { if (x >= j0) out.push({ jd: x, date: fromJulian(x), phase, name: NAMES[phase] }); x = phaseTime(x + 1, phase); }
  }
  return out.sort((a, b) => a.jd - b.jd);
}

/** Everything about the Moon at a moment. `t` is a Date or a Julian Day. */
export function moonInfo(t) {
  const jd = toJd(t), p = moonPosition(jd), el = elongation(jd);
  // Phase angle ~ 180 - elongation, so the lit fraction is (1 - cos E) / 2 (latitude included).
  const lit = (1 - Math.cos(p.lat * RAD) * Math.cos(el * RAD)) / 2;
  const prevNew = phaseTime(jd + 0.011, 0, -1);
  return { elongation: el, illumination: lit, age: Math.max(0, jd - prevNew), distanceKm: p.dist, waxing: el < 180 };
}

/**
 * Rough local solar time (0-24 h) when the Moon is highest in the sky, from the elongation alone:
 * full moon ~ midnight, first quarter ~ 18 h. Ignores declination and location.
 */
export const moonTransitHour = (el) => (12 + wrap(el) / 15) % 24;
