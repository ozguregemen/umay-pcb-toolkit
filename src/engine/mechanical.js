// Mechanical parts on a board: the clearance hole of a mounting screw, the room
// its head, washer or nut takes, and the drill that makes a given diameter.
// Lengths in mm unless the name says inch (…In).
//
//   Metric screw   D   = clearance hole of ISO 273 (fine / medium / coarse series), read from the table
//                  c   = D − d              diametral clearance (d = nominal screw diameter)
//                  j   = (D − d) / 2        radial play
//                  d_s = seating diameter: head or washer (table), or 2·s/√3 for a hexagon nut
//                        (the circle through the corners of a hexagon of width s across the flats)
//                  d_k = d_s + 2·k          keep-out circle with the margin k
//                  b   = (d_s − D) / 2      bearing ring: how far the seat reaches over the hole
//   Inch screw     d   = 0.060 in + 0.013 in · N   (numbered sizes #0 … #12); 1/4 in = 0.250 in
//                  P   = 25.4 mm / TPI      pitch of the UNC and UNF series
//                  D   = d + c              hole for a diametral clearance c that the reader enters
//   Drills         metric: multiples of a step (0.05 or 0.1 mm)
//                  fractional inch: multiples of 1/64 in
//                  number and letter gauge: a table (#80 … #1, then A … Z), not a formula
//
// Sources: ISO 273 (clearance holes), ISO 4762, DIN 7985, DIN 125 / ISO 7089 and
// ISO 4032 (head, washer and nut dimensions), ISO 262 (coarse pitches), the
// Unified Thread Standard (inch sizes), the number and letter gauge drill table.

export const MM_PER_IN = 25.4;

/** Clearance hole series of ISO 273. */
export const FITS = ['fine', 'medium', 'coarse'];
/** What sits on the board around the hole. */
export const HEADS = ['cap', 'pan', 'washer', 'nut', 'none'];
/** Below this bearing ring the seat barely covers the hole (mm). */
export const RING_MIN_MM = 0.5;
/** Metric drill steps a fabricator commonly stocks (mm); the first is the default. */
export const METRIC_STEPS_MM = [0.05, 0.1];
export const METRIC_STEP_MM = METRIC_STEPS_MM[0];
/** Smallest metric step the drill search accepts (mm). */
export const STEP_MIN_MM = 0.001;
/** Largest diameter, margin or clearance the calculator accepts (mm). */
export const DIAMETER_MAX_MM = 1000;
/** Rows of neighbouring drills listed below and above a diameter. */
export const NEIGHBOURS = 4;

const screw = (size, dMm, pitchMm, fine, medium, coarse, capMm, panMm, washerMm, nutSMm, nutEMinMm) => ({
  size, dMm, pitchMm, holeMm: { fine, medium, coarse }, capMm, panMm, washerMm, nutSMm, nutEMinMm,
});

/**
 * Metric screws M1.6 … M10 (mm): nominal diameter d, coarse pitch (ISO 262),
 * clearance hole fine / medium / coarse (ISO 273), socket cap head diameter
 * dk max (ISO 4762), pan head diameter dk (DIN 7985), plain washer outside
 * diameter (DIN 125 / ISO 7089), hexagon nut width across flats s and width
 * across corners e min (ISO 4032).
 */
export const METRIC_SCREWS = [
  screw('M1.6', 1.6, 0.35, 1.7, 1.8, 2.0, 3.0, 3.2, 4, 3.2, 3.41),
  screw('M2', 2, 0.4, 2.2, 2.4, 2.6, 3.8, 4, 5, 4, 4.32),
  screw('M2.5', 2.5, 0.45, 2.7, 2.9, 3.1, 4.5, 5, 6, 5, 5.45),
  screw('M3', 3, 0.5, 3.2, 3.4, 3.6, 5.5, 6, 7, 5.5, 6.01),
  screw('M4', 4, 0.7, 4.3, 4.5, 4.8, 7, 8, 9, 7, 7.66),
  screw('M5', 5, 0.8, 5.3, 5.5, 5.8, 8.5, 10, 10, 8, 8.79),
  screw('M6', 6, 1, 6.4, 6.6, 7.0, 10, 12, 12, 10, 11.05),
  screw('M8', 8, 1.25, 8.4, 9.0, 10.0, 13, 16, 16, 13, 14.38),
  screw('M10', 10, 1.5, 10.5, 11.0, 12.0, 16, 20, 20, 16, 17.77),
];

/** Major diameter of a numbered inch screw (Unified Thread Standard): 0.060 in + 0.013 in · number. */
export function numberedMajorIn(number) {
  return Math.round((0.06 + 0.013 * number) * 1e6) / 1e6;
}

const numbered = (number, unc, unf) => ({ key: `n${number}`, name: `#${number}`, number, majorIn: numberedMajorIn(number), unc, unf });

/**
 * Inch screws #0 … #12 and 1/4 in: major diameter (in) and threads per inch of
 * the coarse (UNC) and fine (UNF) series. #0 has no coarse series (unc: null).
 */
export const INCH_SCREWS = [
  numbered(0, null, 80), numbered(1, 64, 72), numbered(2, 56, 64), numbered(3, 48, 56), numbered(4, 40, 48), numbered(5, 40, 44),
  numbered(6, 32, 40), numbered(8, 32, 36), numbered(10, 24, 32), numbered(12, 24, 28),
  { key: 'q14', name: '1/4', number: null, majorIn: 0.25, unc: 20, unf: 28 },
];

// Number drills #80 … #1 and letter drills A … Z, diameter in inches.
const NUMBER_IN = [
  0.0135, 0.0145, 0.016, 0.018, 0.020, 0.021, 0.0225, 0.024, 0.025, 0.026, // 80 … 71
  0.028, 0.0292, 0.031, 0.032, 0.033, 0.035, 0.036, 0.037, 0.038, 0.039, // 70 … 61
  0.040, 0.041, 0.042, 0.043, 0.0465, 0.052, 0.055, 0.0595, 0.0635, 0.067, // 60 … 51
  0.070, 0.073, 0.076, 0.0785, 0.081, 0.082, 0.086, 0.089, 0.0935, 0.096, // 50 … 41
  0.098, 0.0995, 0.1015, 0.104, 0.1065, 0.110, 0.111, 0.113, 0.116, 0.120, // 40 … 31
  0.1285, 0.136, 0.1405, 0.144, 0.147, 0.1495, 0.152, 0.154, 0.157, 0.159, // 30 … 21
  0.161, 0.166, 0.1695, 0.173, 0.177, 0.180, 0.182, 0.185, 0.189, 0.191, // 20 … 11
  0.1935, 0.196, 0.199, 0.201, 0.204, 0.2055, 0.209, 0.213, 0.221, 0.228, // 10 … 1
];
const LETTER_IN = [
  0.234, 0.238, 0.242, 0.246, 0.250, 0.257, 0.261, 0.266, 0.272, 0.277, 0.281, 0.290, 0.295, // A … M
  0.302, 0.316, 0.323, 0.332, 0.339, 0.348, 0.358, 0.368, 0.377, 0.386, 0.397, 0.404, 0.413, // N … Z
];

/** The number and letter gauge drills, smallest first: { name: '#80' … '#1', 'A' … 'Z', kind, inch, mm }. */
export const GAUGE_DRILLS = [
  ...NUMBER_IN.map((inch, i) => ({ name: `#${80 - i}`, kind: 'number', inch, mm: inch * MM_PER_IN })),
  ...LETTER_IN.map((inch, i) => ({ name: String.fromCharCode(65 + i), kind: 'letter', inch, mm: inch * MM_PER_IN })),
];

const SYSTEMS = ['metric', 'frac', 'gauge'];
const TOL = 1e-9; // two sizes this close (relative) are the same size: 3.2 mm is the 3.20 mm drill
const finite = (x) => typeof x === 'number' && Number.isFinite(x);
const same = (a, b) => Math.abs(a - b) <= TOL * Math.max(Math.abs(a), Math.abs(b));
const fail = (...errors) => ({ ok: false, errors });

/** Floor and ceiling of x; a value within rounding noise of a whole number is that number. */
function around(x) {
  const k = Math.round(x);
  return same(x, k) ? [k, k] : [Math.floor(x), Math.ceil(x)];
}

/** True when every number in a (nested) result is finite; null marks "there is none". */
function allFinite(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(allFinite);
  return true;
}

export const metricScrew = (size) => METRIC_SCREWS.find((s) => s.size === size);
export const inchScrew = (key) => INCH_SCREWS.find((s) => s.key === key);

/** Diameter of the circle through the corners of a hexagon of width s across the flats: 2·s/√3. */
export const hexCornersMm = (acrossFlatsMm) => (2 * acrossFlatsMm) / Math.sqrt(3);

/** True when the seat reaches less than RING_MIN_MM over the hole; exactly on the limit is enough. */
export const ringTooSmall = (ringMm) => ringMm < RING_MIN_MM - TOL;

// ---------------------------------------------------------------------------
// Drills
// ---------------------------------------------------------------------------

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** A count of 64ths of an inch as a reduced fraction: 8 → "1/8", 9 → "9/64", 72 → "1 1/8", 64 → "1". */
export function fractionName(n64) {
  const whole = Math.floor(n64 / 64);
  const rest = n64 - whole * 64;
  if (!rest) return String(whole);
  const g = gcd(rest, 64);
  const frac = `${rest / g}/${64 / g}`;
  return whole ? `${whole} ${frac}` : frac;
}

/** One drill against the wanted diameter: an exact match has the difference 0. */
function drill(system, name, mm, inch, wantedMm, extra) {
  const exact = same(mm, wantedMm);
  return { system, name, mm, inch, diffMm: exact ? 0 : mm - wantedMm, exact, ...extra };
}
const metricDrill = (count, stepMm, wantedMm) => {
  const mm = Math.round(count * stepMm * 1e9) / 1e9;
  return drill('metric', null, mm, mm / MM_PER_IN, wantedMm, { count });
};
const fracDrill = (count, wantedMm) => drill('frac', fractionName(count), (count * MM_PER_IN) / 64, count / 64, wantedMm, { count });
const gaugeDrill = (g, wantedMm) => drill('gauge', g.name, g.mm, g.inch, wantedMm, { kind: g.kind });

/** The drill nearest to the wanted diameter; of two equally near ones the larger. */
function nearestOf(list) {
  let best = null;
  for (const c of list) {
    if (!best) { best = c; continue; }
    const a = Math.abs(c.diffMm);
    const b = Math.abs(best.diffMm);
    if (same(a, b)) {
      if (c.diffMm > 0 && best.diffMm < 0) best = c;
    } else if (a < b) best = c;
  }
  return best;
}

/**
 * In each drill system the largest drill at or below a diameter and the
 * smallest at or above it. An exact match is both (the same object).
 * Each drill is { system: 'metric'|'frac'|'gauge', name, mm, inch, diffMm, exact }:
 * name is null for a metric drill, '1/8' for a fractional one, '#30' or 'A' for the gauge.
 * A side without a drill is null (below the first step, below #80, above Z).
 * No validation: diameterMm and stepMm must be positive numbers.
 */
export function drillsFor(diameterMm, stepMm = METRIC_STEP_MM) {
  const diameterIn = diameterMm / MM_PER_IN;
  const pair = (lo, hi, make) => {
    const below = lo >= 1 ? make(lo) : null;
    return { below, above: hi === lo && below ? below : make(Math.max(hi, 1)) };
  };
  const [kLo, kHi] = around(diameterMm / stepMm);
  const [nLo, nHi] = around(diameterIn * 64);
  let gLo = null;
  let gHi = null;
  for (const g of GAUGE_DRILLS) {
    const eq = same(g.mm, diameterMm);
    if (eq || g.mm < diameterMm) gLo = g;
    if (!gHi && (eq || g.mm > diameterMm)) gHi = g;
  }
  const gBelow = gLo ? gaugeDrill(gLo, diameterMm) : null;
  const metric = { ratio: diameterMm / stepMm, ...pair(kLo, kHi, (k) => metricDrill(k, stepMm, diameterMm)) };
  const frac = { ratio: diameterIn * 64, ...pair(nLo, nHi, (n) => fracDrill(n, diameterMm)) };
  const gauge = { below: gBelow, above: gHi === gLo ? gBelow : gHi ? gaugeDrill(gHi, diameterMm) : null };
  const candidates = [...new Set([metric.below, metric.above, frac.below, frac.above, gauge.below, gauge.above].filter(Boolean))];
  return {
    diameterMm,
    diameterIn,
    stepMm,
    metric,
    frac,
    gauge,
    candidates,
    nearest: nearestOf(candidates),
    nearestAbove: nearestOf(candidates.filter((c) => c.diffMm >= 0)),
    nearestBelow: nearestOf(candidates.filter((c) => c.diffMm <= 0)),
    // The nearest drill that is not an exact match (for when the exact size is not stocked).
    nearestOther: nearestOf(candidates.filter((c) => !c.exact)),
  };
}

/**
 * The drills of all three systems around a diameter, merged and sorted by size:
 * { below: [row …], exact: row | null, above: [row …] }, at most `count` rows on
 * each side, smallest first. A row is { mm, inch, diffMm, exact, drills: [drill …] };
 * drills of the same size share a row (6.35 mm = 1/4 in = E).
 */
export function drillNeighbours(diameterMm, stepMm = METRIC_STEP_MM, count = NEIGHBOURS) {
  const [kLo, kHi] = around(diameterMm / stepMm);
  const [nLo, nHi] = around((diameterMm / MM_PER_IN) * 64);
  const all = [];
  for (let k = Math.max(1, kLo - count); k <= kHi + count; k++) all.push(metricDrill(k, stepMm, diameterMm));
  for (let n = Math.max(1, nLo - count); n <= nHi + count; n++) all.push(fracDrill(n, diameterMm));
  for (const g of GAUGE_DRILLS) all.push(gaugeDrill(g, diameterMm));
  all.sort((a, b) => a.mm - b.mm);
  const list = [];
  for (const c of all) {
    const last = list[list.length - 1];
    if (last && same(last.mm, c.mm)) last.drills.push(c);
    else list.push({ mm: c.mm, inch: c.inch, diffMm: c.diffMm, exact: c.exact, drills: [c] });
  }
  for (const row of list) row.drills.sort((a, b) => SYSTEMS.indexOf(a.system) - SYSTEMS.indexOf(b.system));
  return {
    below: list.filter((row) => !row.exact && row.diffMm < 0).slice(-count),
    exact: list.find((row) => row.exact) ?? null,
    above: list.filter((row) => !row.exact && row.diffMm > 0).slice(0, count),
  };
}

const stepOk = (stepMm) => finite(stepMm) && stepMm >= STEP_MIN_MM;

/**
 * Mode "drill": the drills around a diameter in the three systems.
 * @param {object} p
 * @param {number} p.diameterMm   wanted diameter (mm), greater than zero
 * @param {number} [p.stepMm]     metric drill step (mm), default 0.05
 * @returns {{ok: false, errors: string[]} | object} drillsFor() plus the neighbour rows; errors are message keys.
 */
export function drillFinder(p) {
  const { diameterMm, stepMm = METRIC_STEP_MM } = p ?? {};
  if (!(finite(diameterMm) && diameterMm > 0)) return fail('mc_positive');
  if (!stepOk(stepMm)) return fail('mc_step');
  if (diameterMm > DIAMETER_MAX_MM || stepMm > DIAMETER_MAX_MM) return fail('mc_range');
  const r = {
    ok: true,
    mode: 'drill',
    ...drillsFor(diameterMm, stepMm),
    neighbours: drillNeighbours(diameterMm, stepMm),
    warnings: [],
  };
  return allFinite(r) ? r : fail('mc_range');
}

// ---------------------------------------------------------------------------
// Screws
// ---------------------------------------------------------------------------

/** Seating diameter of what sits on the board; a nut seats on the circle through its corners. */
function seatOf(row, head) {
  if (head === 'nut') {
    return { head, dMm: hexCornersMm(row.nutSMm), fromTable: false, acrossFlatsMm: row.nutSMm, acrossCornersMinMm: row.nutEMinMm };
  }
  const dMm = { cap: row.capMm, pan: row.panMm, washer: row.washerMm }[head];
  return { head, dMm, fromTable: true, acrossFlatsMm: null, acrossCornersMinMm: null };
}

/**
 * Mode "screw": mounting hole for a metric screw.
 * @param {object} p
 * @param {string} p.size                       'M1.6' … 'M10'
 * @param {'fine'|'medium'|'coarse'} [p.fit]    clearance hole series of ISO 273 (default medium)
 * @param {'cap'|'pan'|'washer'|'nut'|'none'} [p.head]  what sits on the board (default washer)
 * @param {number} [p.marginMm]                 keep-out margin around the seat (mm, zero or more); not used with head "none"
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 */
export function mountingHole(p) {
  const { size, fit = 'medium', head = 'washer', marginMm = 0 } = p ?? {};
  const row = metricScrew(size);
  if (!row || !FITS.includes(fit) || !HEADS.includes(head)) return fail('mc_option');
  const holeMm = row.holeMm[fit];
  const warnings = [];
  let seat = null;
  let margin = null;
  let keepoutMm = null;
  let ringMm = null;
  if (head !== 'none') {
    if (!(finite(marginMm) && marginMm >= 0)) return fail('mc_nonneg');
    if (marginMm > DIAMETER_MAX_MM) return fail('mc_range');
    seat = seatOf(row, head);
    margin = marginMm;
    keepoutMm = seat.dMm + 2 * marginMm;
    ringMm = (seat.dMm - holeMm) / 2;
    if (ringTooSmall(ringMm)) warnings.push('mc_ringLow');
  }
  if (fit === 'coarse') warnings.push('mc_coarse');
  const r = {
    ok: true,
    mode: 'screw',
    size: row.size,
    dMm: row.dMm,
    pitchMm: row.pitchMm,
    fit,
    head,
    holeMm,
    holesMm: { ...row.holeMm },
    clearanceMm: holeMm - row.dMm,
    playMm: (holeMm - row.dMm) / 2,
    seat,
    marginMm: margin,
    keepoutMm,
    ringMm,
    ringMinMm: RING_MIN_MM,
    // The hole is a metric size; the inch drills at or above it are read from here.
    drills: drillsFor(holeMm, METRIC_STEP_MM),
    warnings,
  };
  return allFinite(r) ? r : fail('mc_range');
}

/**
 * Mode "inch": clearance hole for an inch (UNC / UNF) screw.
 * @param {object} p
 * @param {string} p.size            'n0' … 'n12' (#0 … #12) or 'q14' (1/4 in)
 * @param {number} [p.clearanceMm]   wanted diametral clearance (mm, zero or more)
 * @param {number} [p.stepMm]        metric drill step (mm), default 0.05
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 */
export function inchHole(p) {
  const { size, clearanceMm = 0, stepMm = METRIC_STEP_MM } = p ?? {};
  const row = inchScrew(size);
  if (!row) return fail('mc_option');
  if (!(finite(clearanceMm) && clearanceMm >= 0)) return fail('mc_nonneg');
  if (!stepOk(stepMm)) return fail('mc_step');
  if (clearanceMm > DIAMETER_MAX_MM || stepMm > DIAMETER_MAX_MM) return fail('mc_range');
  const majorMm = row.majorIn * MM_PER_IN;
  const holeMm = majorMm + clearanceMm;
  const r = {
    ok: true,
    mode: 'inch',
    size: row.key,
    name: row.name,
    number: row.number,
    majorIn: row.majorIn,
    majorMm,
    unc: row.unc,
    unf: row.unf,
    pitchUncMm: row.unc ? MM_PER_IN / row.unc : null,
    pitchUnfMm: MM_PER_IN / row.unf,
    clearanceMm,
    holeMm,
    holeIn: holeMm / MM_PER_IN,
    drills: drillsFor(holeMm, stepMm),
    warnings: [],
  };
  return allFinite(r) ? r : fail('mc_range');
}
