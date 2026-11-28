// Embedded (buried or printed) thin-film resistor: a rectangular element of a
// resistive layer between two copper terminations. L is the length between the
// terminations (the direction of the current), W the width. Lengths in mm.
//
//   Number of squares   N = L / W
//   Resistance          R = R_s·L / W = R_s·N        (R_s: sheet resistance, Ω per square)
//   Length for a target L = R_t·W / R_s
//   Worst case          R_max = R_s·(1 + p)·(L + d) / (W − d)
//                       R_min = R_s·(1 − p)·(L − d) / (W + d)
//   Statistical (RSS)   √(p² + (d/L)² + (d/W)²)
//   Power density       P / (L·W)                    (mW/mm²)
//   At a temperature    R(T) = R·(1 + TCR·ΔT·10⁻⁶)   (TCR in ppm/°C)
//
// p is the tolerance of the sheet resistance, d the dimensional tolerance (±)
// that applies to both L and W. A film of resistivity ρ and thickness t has
// R = ρ·L / (t·W); ρ/t belongs to the layer alone and is its sheet resistance,
// so a square of any size has the same resistance R_s.
//
// The formula is for a straight element with a uniform film and the current
// along L; the corners of a serpentine do not count as full squares.

/** Standard sheet resistivities (Ω/sq) of one common product family (OhmegaPly); other materials offer other values. */
export const STANDARD_SHEETS = [10, 25, 50, 100, 250];
/** Starting values of the tolerances; the real ones come from the material supplier and the fabricator. */
export const SHEET_TOL_PCT = 5;
export const DIM_TOL_MM = 0.025;
/** Below this length or width an element is hard to etch: ask the fabricator. */
export const MIN_FEATURE_MM = 0.1;
/** Outside this range of squares the terminations (few) or a serpentine (many) decide the resistance. */
export const SQUARES_MIN = 0.2;
export const SQUARES_MAX = 50;
export const SOLVES = ['r', 'l'];

const TOL = 1e-9; // a limit that is met exactly must not fail on rounding noise
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const pos = (x) => num(x) && x > 0;
const given = (x) => x !== undefined && x !== null && !(typeof x === 'number' && Number.isNaN(x));

/** Number of squares of an element: N = L / W. */
export const squares = (lengthMm, widthMm) => lengthMm / widthMm;

/** Resistance of a rectangular element: R = R_s·L / W. */
export const elementResistance = (sheetOhm, lengthMm, widthMm) => (sheetOhm * lengthMm) / widthMm;

/** Length that gives a target resistance at a width: L = R_t·W / R_s. */
export const lengthFor = (targetOhm, sheetOhm, widthMm) => (targetOhm * widthMm) / sheetOhm;

/**
 * Tolerance window of an element.
 * Percentages are of the nominal resistance; minPct is negative.
 * The contributions (sheetPct, lengthPct, widthPct) are the first-order shares p, d/L and d/W;
 * `dominant` lists the largest one (several when they are equal).
 * dimPct is the upward shift the dimensional tolerance causes alone.
 * With W ≤ d the upper limit does not exist (Infinity); with L ≤ d the lower limit is zero (minZero).
 * @param {object} p
 * @param {number} p.sheetOhm, p.lengthMm, p.widthMm
 * @param {number} [p.sheetTolPct]  tolerance of the sheet resistance, ± %
 * @param {number} [p.dimTolMm]     dimensional tolerance of L and of W, ± mm
 */
export function toleranceWindow({ sheetOhm, lengthMm, widthMm, sheetTolPct = SHEET_TOL_PCT, dimTolMm = DIM_TOL_MM }) {
  const nominal = elementResistance(sheetOhm, lengthMm, widthMm);
  const p = sheetTolPct / 100;
  const a = dimTolMm / lengthMm;
  const b = dimTolMm / widthMm;
  const open = widthMm - dimTolMm <= 0;
  const minZero = lengthMm - dimTolMm <= 0;
  const maxOhm = open ? Infinity : (sheetOhm * (1 + p) * (lengthMm + dimTolMm)) / (widthMm - dimTolMm);
  const minOhm = minZero ? 0 : (sheetOhm * (1 - p) * (lengthMm - dimTolMm)) / (widthMm + dimTolMm);
  const parts = { sheet: p, length: a, width: b };
  const top = Math.max(p, a, b);
  return {
    maxOhm,
    minOhm,
    maxPct: (maxOhm / nominal - 1) * 100,
    minPct: (minOhm / nominal - 1) * 100,
    rssPct: Math.sqrt(p ** 2 + a ** 2 + b ** 2) * 100,
    sheetPct: p * 100,
    lengthPct: a * 100,
    widthPct: b * 100,
    dimPct: open ? Infinity : ((1 + a) / (1 - b) - 1) * 100,
    dominant: top > 0 ? Object.keys(parts).filter((k) => parts[k] >= top * (1 - TOL)) : [],
    minZero,
  };
}

/** Power density of an element in mW/mm². */
export const powerDensity = (powerW, lengthMm, widthMm) => (powerW * 1000) / (lengthMm * widthMm);

/** Resistance after a temperature change: R(T) = R·(1 + TCR·ΔT·10⁻⁶), TCR in ppm/°C. */
export const atTemperature = (resistanceOhm, tcrPpm, deltaC) => resistanceOhm * (1 + tcrPpm * deltaC * 1e-6);

/** True when every number in a (nested) result is finite; null marks "not applicable". */
function allFinite(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(allFinite);
  return true;
}

/**
 * The calculator.
 * @param {object} p
 * @param {'r'|'l'} [p.solve]       'r': resistance from R_s, L and W (default); 'l': length for a target resistance
 * @param {number} p.sheetOhm       sheet resistance R_s (Ω/sq)
 * @param {number} [p.lengthMm]     length L between the terminations (solve 'r')
 * @param {number} p.widthMm        width W
 * @param {number} [p.targetOhm]    target resistance R_t (solve 'l')
 * @param {number} [p.sheetTolPct]  tolerance of the sheet resistance, ± % (default 5)
 * @param {number} [p.dimTolMm]     dimensional tolerance of L and W, ± mm (default 0.025)
 * @param {number} [p.powerW]       power dissipated in the element (optional)
 * @param {number} [p.limitMwMm2]   allowed power density, mW/mm² (optional; from the material supplier)
 * @param {number} [p.tcrPpm]       temperature coefficient of resistance, ppm/°C (optional)
 * @param {number} [p.deltaC]       temperature change, °C (optional; used with tcrPpm only)
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 */
export function embResistor(p) {
  const fail = (...errors) => ({ ok: false, errors });
  if (!p) return fail('eb_positive');
  const solve = p.solve ?? 'r';
  if (!SOLVES.includes(solve)) return fail('eb_positive');
  const sheetOhm = p.sheetOhm;
  const widthMm = p.widthMm;
  if (!pos(sheetOhm) || !pos(widthMm)) return fail('eb_positive');
  if (solve === 'l' ? !pos(p.targetOhm) : !pos(p.lengthMm)) return fail('eb_positive');

  const sheetTolPct = p.sheetTolPct ?? SHEET_TOL_PCT;
  const dimTolMm = p.dimTolMm ?? DIM_TOL_MM;
  if (!num(sheetTolPct) || sheetTolPct < 0 || sheetTolPct >= 100 || !num(dimTolMm) || dimTolMm < 0) return fail('eb_tol');
  // An element etched away completely is an open circuit: the worst case has no upper limit.
  if (widthMm - dimTolMm <= 0) return fail('eb_wTol');

  const powerGiven = given(p.powerW);
  const limitGiven = given(p.limitMwMm2);
  if ((powerGiven && !pos(p.powerW)) || (limitGiven && !pos(p.limitMwMm2))) return fail('eb_power');
  const tcrGiven = given(p.tcrPpm);
  const deltaGiven = given(p.deltaC);
  if ((tcrGiven && !num(p.tcrPpm)) || (deltaGiven && !num(p.deltaC))) return fail('eb_temp');

  const warnings = [];
  const lengthMm = solve === 'l' ? lengthFor(p.targetOhm, sheetOhm, widthMm) : p.lengthMm;
  // In mode 'l' the resistance is the target itself, not the target after a round trip through L.
  const resistanceOhm = solve === 'l' ? p.targetOhm : elementResistance(sheetOhm, lengthMm, widthMm);
  const n = squares(lengthMm, widthMm);
  const areaMm2 = lengthMm * widthMm;

  if (Math.min(lengthMm, widthMm) < MIN_FEATURE_MM * (1 - TOL)) warnings.push('eb_small');
  if (n < SQUARES_MIN * (1 - TOL)) warnings.push('eb_fewSq');
  if (n > SQUARES_MAX * (1 + TOL)) warnings.push('eb_manySq');

  const tol = toleranceWindow({ sheetOhm, lengthMm, widthMm, sheetTolPct, dimTolMm });
  if (tol.minZero) warnings.push('eb_minZero');
  if (tol.dimPct > tol.sheetPct * (1 + TOL)) warnings.push('eb_dimTol');

  // Power density, and the check against the allowed value when one is given.
  let power = null;
  if (powerGiven || limitGiven) {
    const powerW = powerGiven ? p.powerW : null;
    const limitMwMm2 = limitGiven ? p.limitMwMm2 : null;
    const densityMwMm2 = powerGiven ? powerDensity(powerW, lengthMm, widthMm) : null;
    const checked = powerGiven && limitGiven;
    power = {
      powerW,
      densityMwMm2,
      limitMwMm2,
      pass: checked ? densityMwMm2 <= limitMwMm2 * (1 + TOL) : null,
      minAreaMm2: checked ? (powerW * 1000) / limitMwMm2 : null,
      maxPowerW: limitGiven ? (limitMwMm2 * areaMm2) / 1000 : null,
    };
    if (power.pass === false) warnings.push('eb_density');
  }

  // Resistance after a temperature change: only when both TCR and ΔT are given.
  let temp = null;
  if (tcrGiven && deltaGiven) {
    const atT = atTemperature(resistanceOhm, p.tcrPpm, p.deltaC);
    if (!(atT > 0)) return fail('eb_range'); // the linear model has left its range
    temp = { tcrPpm: p.tcrPpm, deltaC: p.deltaC, resistanceOhm: atT, changePct: (atT / resistanceOhm - 1) * 100 };
  } else if (tcrGiven || deltaGiven) {
    warnings.push('eb_tempOne');
  }

  const r = {
    ok: true,
    solve,
    sheetOhm,
    lengthMm,
    widthMm,
    targetOhm: solve === 'l' ? p.targetOhm : null,
    squares: n,
    resistanceOhm,
    areaMm2,
    sheetTolPct,
    dimTolMm,
    tol,
    power,
    temp,
    warnings,
  };
  return allFinite(r) && lengthMm > 0 && n > 0 && resistanceOhm > 0 && areaMm2 > 0 && tol.maxOhm > 0 ? r : fail('eb_range');
}
