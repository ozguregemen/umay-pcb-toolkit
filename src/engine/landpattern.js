// IPC-7351 land pattern for a row of terminals on two opposite sides, or for a
// two-terminal chip: the copper lands from the component dimensions, the solder
// fillet goals and the tolerances. Lengths in mm.
//
//   L   overall length over the terminals (toe to toe), min and max
//   T   length of one terminal;  S  distance between the inner (heel) ends
//   W   terminal width, min and max
//   C_L = L_max − L_min,  C_W = W_max − W_min,  C_T = T_max − T_min
//   F   PCB fabrication tolerance,  P  placement tolerance
//
//   Z_max = L_min + 2·J_T + √(C_L² + F² + P²)   toe to toe over the two lands
//   G_min = S_max − 2·J_H − √(C_S² + F² + P²)   gap between the two lands
//   X_max = W_min + 2·J_S + √(C_W² + F² + P²)   land width
//   Y = (Z − G) / 2   land length        C = (Z + G) / 2   centre to centre
//
// S entered directly: S_max and C_S = S_max − S_min as entered.
// S derived from L and T (two independent terminals):
//   S_min = L_min − 2·T_max,   worst case S_max,wc = L_max − 2·T_min
//   C_S = √(C_L² + 2·C_T²)     (the statistical range of S)
//   'center': S_max = S_max,wc − ((S_max,wc − S_min) − C_S) / 2
//             the statistical range centred in the worst-case range. This is
//             what KiCad's footprint generator does, and it is the default:
//             with the 0603 and SOIC-8 examples it gives the lands of the
//             KiCad library (R_0603_1608Metric, SOIC-8_3.9x4.9mm_P1.27mm).
//   'ipc':    S_max = S_min + C_S
//             the statistical range starts at S_min: the lands reach the inner
//             end of the longest terminal (longer lands, smaller gap).
//
// Z, G and X are rounded to the nearest multiple of the family's round-off
// step; Y and C follow from the rounded values.
//
// The fillet goals J_T (toe), J_H (heel), J_S (side), the courtyard excess and
// the round-off steps below were taken from the data files of KiCad's footprint
// generator (ipc_definitions.yaml, ipc7351B_smd_two_terminal_chip.yaml); they
// have not been compared with the text of IPC-7351B itself. A negative goal is
// legitimate: the land ends inside the terminal.

/** Density levels: least (C), nominal (B), most (A) material. */
export const DENSITIES = ['least', 'nominal', 'most'];

const goal = (toeMm, heelMm, sideMm, courtyardMm) => ({ toeMm, heelMm, sideMm, courtyardMm });

/** Fillet goals and courtyard excess per family and density level, and the round-off step (mm). */
export const FAMILIES = {
  // Rectangular end-cap chip, 0603 (1608 metric) and larger.
  chip: { roundMm: 0.05, body: true,
    least: goal(0.15, 0, -0.05, 0.1), nominal: goal(0.35, 0, 0, 0.25), most: goal(0.55, 0, 0.05, 0.5) },
  // Chip smaller than 0603.
  chips: { roundMm: 0.02, body: true,
    least: goal(0.1, 0, -0.05, 0.1), nominal: goal(0.2, 0, 0, 0.15), most: goal(0.3, 0, 0.05, 0.2) },
  // Gull-wing leads, pitch above 0.625 mm.
  gull: { roundMm: 0.05, body: false,
    least: goal(0.15, 0.25, 0.01, 0.1), nominal: goal(0.35, 0.35, 0.03, 0.25), most: goal(0.55, 0.45, 0.05, 0.5) },
  // Gull-wing leads, pitch of 0.625 mm and below.
  gullf: { roundMm: 0.05, body: false,
    least: goal(0.15, 0.25, -0.04, 0.1), nominal: goal(0.35, 0.35, -0.02, 0.25), most: goal(0.55, 0.45, 0.01, 0.5) },
  // Flat no-lead (QFN/DFN) with a toe fillet.
  qfn: { roundMm: 0.05, body: false,
    least: goal(0.2, 0, -0.04, 0.1), nominal: goal(0.3, 0, -0.04, 0.25), most: goal(0.4, 0, -0.04, 0.5) },
};
/** Family keys the calculator accepts; with 'own' the fillet goals are entered by hand. */
export const FAMILY_KEYS = [...Object.keys(FAMILIES), 'own'];
/** Round-off step with fillet goals entered by hand (mm). */
export const OWN_ROUND_MM = 0.05;
/** Gull-wing leads: the fine-pitch goals apply at this pitch and below (mm). */
export const FINE_PITCH_MM = 0.625;
/** Process tolerances used by KiCad's library generator (mm). */
export const FAB_TOL_MM = 0.1;
export const PLACE_TOL_MM = 0.05;
/** Guideline for the smallest copper gap between two lands (mm); an input of the calculator. */
export const GAP_MIN_MM = 0.2;
export const S_FROM = ['t', 's'];
/** How S_max follows from L and T; the first one is the default. */
export const CONVENTIONS = ['center', 'ipc'];

const EPS = 1e-9; // a limit that is met exactly must not fail on rounding noise
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const pos = (x) => num(x) && x > 0;
const nonneg = (x) => num(x) && x >= 0;
const given = (x) => x !== undefined && x !== null && !(typeof x === 'number' && Number.isNaN(x));
/** Removes binary noise (1.7 − 1.5 = 0.19999999999999996) at the nanometre; never returns −0. */
const tidy = (x) => {
  const y = Math.round(x * 1e9) / 1e9;
  return y === 0 ? 0 : y;
};

/** Root of the sum of squares: how independent tolerances add. */
export const rss = (...xs) => Math.sqrt(xs.reduce((a, x) => a + x * x, 0));

/** Nearest multiple of `step` (a tie goes up); without a positive step the value is returned as it is. */
export function roundTo(x, step) {
  if (!pos(step) || !num(x)) return x;
  return tidy(Math.floor(x / step + 0.5 + EPS) * step);
}

/**
 * Fillet goals, courtyard excess and round-off step of a family and density level.
 * With family 'own' the goals are the ones handed in. Returns null for an unknown family or level.
 */
export function filletGoals(family, density, own = {}) {
  if (family === 'own') {
    return { toeMm: own.toeMm, heelMm: own.heelMm, sideMm: own.sideMm, courtyardMm: own.courtyardMm, roundMm: OWN_ROUND_MM, body: false };
  }
  if (!Object.keys(FAMILIES).includes(family) || !DENSITIES.includes(density)) return null;
  const f = FAMILIES[family];
  return { ...f[density], roundMm: f.roundMm, body: f.body };
}

/**
 * Distance S between the heel ends of two terminals, derived from L and T.
 * @returns {{sMinMm, sMaxWcMm, sTolMm, sMaxMm, cLMm, cTMm}} sTolMm is the statistical range √(C_L² + 2·C_T²).
 */
export function heelSpan({ lMinMm, lMaxMm, tMinMm, tMaxMm, convention = CONVENTIONS[0] }) {
  const cLMm = tidy(lMaxMm - lMinMm);
  const cTMm = tidy(tMaxMm - tMinMm);
  const sMinMm = tidy(lMinMm - 2 * tMaxMm);
  const sMaxWcMm = tidy(lMaxMm - 2 * tMinMm);
  const sTolMm = Math.sqrt(cLMm ** 2 + 2 * cTMm ** 2);
  const sMaxMm = convention === 'ipc'
    ? sMinMm + sTolMm
    : sMaxWcMm - ((sMaxWcMm - sMinMm) - sTolMm) / 2;
  return { sMinMm, sMaxWcMm, sTolMm, sMaxMm, cLMm, cTMm };
}

/** True when every number in a (nested) result is finite; null marks "not applicable". */
function allFinite(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(allFinite);
  return true;
}

/** 'ok' at or above the limit, 'small' below it, 'none' when nothing is left. */
const gapState = (gap, min) => (gap <= EPS ? 'none' : gap < min - EPS ? 'small' : 'ok');

/**
 * The calculator.
 * @param {object} p
 * @param {'chip'|'chips'|'gull'|'gullf'|'qfn'|'own'} p.family
 * @param {'least'|'nominal'|'most'} [p.density]   density level (not used with 'own')
 * @param {number} p.lMinMm, p.lMaxMm              overall length over the terminals
 * @param {'t'|'s'} [p.sBy]                        S from L and T (default) or entered directly
 * @param {number} [p.tMinMm], [p.tMaxMm]          length of one terminal (sBy 't')
 * @param {number} [p.sMinMm], [p.sMaxMm]          distance between the heel ends (sBy 's')
 * @param {number} p.wMinMm, p.wMaxMm              terminal width
 * @param {number} [p.pitchMm]                     pitch of a multi-pin part (optional)
 * @param {number} [p.fabTolMm], [p.placeTolMm]    F and P (defaults 0.1 and 0.05)
 * @param {'center'|'ipc'} [p.convention]          how S_max follows from L and T (default 'center')
 * @param {boolean} [p.round]                      round Z, G and X to the family's step (default true)
 * @param {number} [p.toeMm], [p.heelMm], [p.sideMm], [p.courtyardMm]  goals of the family 'own'
 * @param {number} [p.gapMinMm]                    smallest allowed gap between lands (default 0.2)
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 */
export function landPattern(p) {
  const fail = (...errors) => ({ ok: false, errors });
  if (!p || !FAMILY_KEYS.includes(p.family)) return fail('lp_missing');
  const own = p.family === 'own';
  const sBy = p.sBy ?? 't';
  const convention = p.convention ?? CONVENTIONS[0];
  if (!S_FROM.includes(sBy) || !CONVENTIONS.includes(convention)) return fail('lp_missing');
  if (!own && !DENSITIES.includes(p.density)) return fail('lp_missing');
  const fromT = sBy === 't';

  // Component dimensions and process values.
  const { lMinMm, lMaxMm, wMinMm, wMaxMm } = p;
  const fabTolMm = given(p.fabTolMm) ? p.fabTolMm : FAB_TOL_MM;
  const placeTolMm = given(p.placeTolMm) ? p.placeTolMm : PLACE_TOL_MM;
  const gapMinMm = given(p.gapMinMm) ? p.gapMinMm : GAP_MIN_MM;
  const pitchMm = given(p.pitchMm) ? p.pitchMm : null;
  const span = fromT ? [p.tMinMm, p.tMaxMm] : [p.sMinMm, p.sMaxMm];
  if (![lMinMm, lMaxMm, wMinMm, wMaxMm, ...span].every(pos)) return fail('lp_missing');
  if (!nonneg(fabTolMm) || !nonneg(placeTolMm) || !nonneg(gapMinMm)) return fail('lp_missing');
  if (pitchMm !== null && !pos(pitchMm)) return fail('lp_missing');
  const goals = filletGoals(p.family, p.density, p);
  if (own && !([goals.toeMm, goals.heelMm, goals.sideMm].every(num) && nonneg(goals.courtyardMm))) return fail('lp_own');
  if (lMaxMm < lMinMm || wMaxMm < wMinMm || span[1] < span[0]) return fail('lp_order');

  // Tolerance ranges and the distance between the heel ends.
  const cLMm = tidy(lMaxMm - lMinMm);
  const cWMm = tidy(wMaxMm - wMinMm);
  let cTMm = null;
  let sMinMm;
  let sMaxMm;
  let sMaxWcMm;
  let cSMm;
  if (fromT) {
    const s = heelSpan({ lMinMm, lMaxMm, tMinMm: p.tMinMm, tMaxMm: p.tMaxMm, convention });
    if (!(s.sMinMm > 0)) return fail('lp_tLong');
    ({ sMinMm, sMaxMm, sMaxWcMm, cTMm } = s);
    cSMm = s.sTolMm;
  } else {
    sMinMm = p.sMinMm;
    sMaxMm = p.sMaxMm;
    sMaxWcMm = p.sMaxMm;
    cSMm = tidy(sMaxMm - sMinMm);
    if (!(sMinMm < lMinMm && sMaxMm < lMaxMm)) return fail('lp_sLong');
  }

  // The three equations, then the round-off.
  const rssLMm = rss(cLMm, fabTolMm, placeTolMm);
  const rssSMm = rss(cSMm, fabTolMm, placeTolMm);
  const rssWMm = rss(cWMm, fabTolMm, placeTolMm);
  const zRawMm = lMinMm + 2 * goals.toeMm + rssLMm;
  const gRawMm = sMaxMm - 2 * goals.heelMm - rssSMm;
  const xRawMm = wMinMm + 2 * goals.sideMm + rssWMm;
  const rounded = p.round !== false;
  const { roundMm } = goals;
  const zMm = rounded ? roundTo(zRawMm, roundMm) : zRawMm;
  const gMm = rounded ? roundTo(gRawMm, roundMm) : gRawMm;
  const xMm = rounded ? roundTo(xRawMm, roundMm) : xRawMm;
  const yMm = tidy((zMm - gMm) / 2);
  const cMm = tidy((zMm + gMm) / 2);
  if (![zMm, xMm, yMm, cMm].every(num)) return fail('lp_range');
  // Overlapping lands (G ≤ 0) are still reported as a result that fails its check;
  // lands that would have to cross each other (C ≤ 0) or have no size are not a pattern.
  if (!(zMm > 0 && xMm > 0 && yMm > 0 && cMm > 0)) return fail('lp_noLand');

  // The fillet that actually results at the extreme parts.
  const fillets = {
    toeAtLMaxMm: tidy((zMm - lMaxMm) / 2),
    toeAtLMinMm: tidy((zMm - lMinMm) / 2),
    heelAtSMinMm: tidy((sMinMm - gMm) / 2),
    heelAtSMaxMm: tidy((sMaxWcMm - gMm) / 2),
    sideAtWMaxMm: tidy((xMm - wMaxMm) / 2),
    sideAtWMinMm: tidy((xMm - wMinMm) / 2),
  };

  // Courtyard rectangle of a chip: the larger of land pattern and body, plus the excess on every side.
  const courtyard = goals.body
    ? { lengthMm: tidy(Math.max(zMm, lMaxMm) + 2 * goals.courtyardMm), widthMm: tidy(Math.max(xMm, wMaxMm) + 2 * goals.courtyardMm) }
    : null;

  const warnings = [];
  const gapStatus = gapState(gMm, gapMinMm);
  const pitchGapMm = pitchMm === null ? null : tidy(pitchMm - xMm);
  const pitchStatus = pitchMm === null ? null : gapState(pitchGapMm, gapMinMm);
  if (pitchStatus === 'none') warnings.push('lp_pitchOverlap');
  else if (pitchStatus === 'small') warnings.push('lp_pitchGap');
  if (pitchMm !== null && ((p.family === 'gull' && pitchMm <= FINE_PITCH_MM + EPS) || (p.family === 'gullf' && pitchMm > FINE_PITCH_MM + EPS))) {
    warnings.push('lp_famPitch');
  }
  if (fillets.toeAtLMaxMm < -EPS) warnings.push('lp_toeNeg');
  if (fillets.sideAtWMaxMm < -EPS) warnings.push('lp_sideNeg');

  // Nominal component, for the drawing: S_nom = L_nom − 2·T_nom in both modes.
  const lNomMm = (lMinMm + lMaxMm) / 2;
  const sNomMm = (sMinMm + sMaxWcMm) / 2;

  const r = {
    ok: true,
    family: p.family,
    density: own ? null : p.density,
    sBy,
    convention: fromT ? convention : null,
    rounded,
    roundMm,
    goals: { toeMm: goals.toeMm, heelMm: goals.heelMm, sideMm: goals.sideMm, courtyardMm: goals.courtyardMm },
    hasBody: goals.body,
    lMinMm, lMaxMm, wMinMm, wMaxMm,
    tMinMm: fromT ? p.tMinMm : null,
    tMaxMm: fromT ? p.tMaxMm : null,
    cLMm, cWMm, cTMm, cSMm,
    sMinMm, sMaxMm, sMaxWcMm,
    fabTolMm, placeTolMm,
    rssLMm, rssSMm, rssWMm,
    zRawMm, gRawMm, xRawMm,
    zMm, gMm, xMm, yMm, cMm,
    yRawMm: (zRawMm - gRawMm) / 2,
    cRawMm: (zRawMm + gRawMm) / 2,
    fillets,
    courtyard,
    gapMinMm,
    gapStatus,
    gapOk: gapStatus === 'ok',
    pitchMm,
    pitchGapMm,
    pitchStatus,
    lNomMm,
    wNomMm: (wMinMm + wMaxMm) / 2,
    sNomMm,
    tNomMm: (lNomMm - sNomMm) / 2,
    warnings,
  };
  return allFinite(r) ? r : fail('lp_range');
}
