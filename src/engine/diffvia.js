// Differential via: two via barrels driven as a pair through a stack of planes.
// Lengths in mm.
//
// The magnetic field of the pair is that of a twin-rod line (the planes do not
// shield it); the electric field ends on the edges of the plane openings
// (antipads), as in a coaxial line whose shield is the stack of planes.
//
//   d    drill diameter (the outer diameter of the barrel, not the finished hole)
//   s    via pitch, centre to centre
//   W′,b the two dimensions of the plane opening that belongs to one via:
//        b along the line joining the vias, W′ across it
//
//   In-plane Dk          Dk_xy  = Dk_z·(1 + a/100)           (a: anisotropy in %)
//   Average Dk           Dk_avg = (Dk_xy + Dk_z) / 2
//   Twin-rod term        K = cosh⁻¹(s / d)
//   Coaxial term         G = ln((W′ + b) / (2·d))            (round opening A: ln(A / d))
//   Odd-mode inductance  L′ = 5.08 nH/in · K                 (= 0.2 nH/mm · K)
//   Odd-mode capacitance C′ = 1.41 pF/in · Dk_avg / G
//   Odd-mode impedance   Z_via  = √(L′/C′) = (60 / √Dk_avg)·√(K·G)
//   Differential         Z_diff = 2·Z_via
//   Effective Dk         Dk_eff = Dk_avg·K / G               (so that Z_via = (60 / √Dk_eff)·K)
//   Twin rods, no planes Z_twin = (120 / √Dk_avg)·K          (the upper limit)
//   Delay per length     t′ = √Dk_eff / c                    (c = 299.792458 mm/ns)
//   Stub resonance       f0 = c / (4·ℓ·√Dk_eff)              (quarter wave)
//   Stub rule of thumb   ℓ ≤ 7.62 mm per Gbit/s of bit rate  (300 mil)
//   Opening for a target A = d·exp(((Z_t/2)·√Dk_avg / 60)² / K)
//
// Opening shapes
//   round   each via has its own round opening of diameter A: W′ = b = A
//   oval    each via has its own oval (or rectangular) opening b × W′
//   shared  one oval opening surrounds both vias: W′ is its dimension across the
//           pair, and each via sees half of its total length: b = B / 2
//
// Sources: L. Simonovich, E. Bogatin, Y. Cao, "Differential Via Modeling
// Methodology", IEEE Trans. CPMT, 2011; L. Simonovich, "The Poor Man's PCB Via
// Modeling Methodology", 2011; the elliptic coaxial line after M. A. R. Gunston.
//
// The capacitance model needs many closely spaced planes along the barrel; with
// few planes the real impedance lies between Z_diff and Z_twin. Pads and the
// ground return vias next to the pair are not modelled.

/** Speed of light in mm/ns. */
export const C_MM_PER_NS = 299.792458;
export const MM_PER_INCH = 25.4;
/** The constants of the source, per inch (μ0/2π and 2π·ε0, rounded). */
export const L_NH_PER_INCH = 5.08;
export const C_PF_PER_INCH = 1.41;
/** In-plane Dk of a glass-reinforced laminate over the datasheet value: 15–20 %; the source uses 18 %. */
export const ANISOTROPY_PCT = 18;
export const TARGET_OHM = 100;
export const TARGET_TOL_PCT = 10;
/**
 * Opening ratio max(W′, b) / min(W′, b): about 1 % against a field solver up to RATIO_CLOSE,
 * compared up to RATIO_MAX. The largest opening the authors compared, 53 × 80 mil, is
 * 1.509 : 1 and is called "1.5 : 1" in the source, so the limit sits just above it.
 */
export const RATIO_CLOSE = 1.2;
export const RATIO_MAX = 1.51;
/** Rule of thumb of the source: stub length below 300 mil per Gbit/s. */
export const STUB_MM_PER_GBPS = 7.62;
export const SHAPES = ['round', 'oval', 'shared'];

const TOL = 1e-9; // a limit that is met exactly must not fail on rounding noise
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const pos = (x) => num(x) && x > 0;
const given = (x) => x !== undefined && x !== null && !(typeof x === 'number' && Number.isNaN(x));

/** In-plane and average dielectric constant from the datasheet value and the anisotropy in %. */
export function averageDk(dkZ, anisotropyPct = ANISOTROPY_PCT) {
  const dkXy = dkZ * (1 + anisotropyPct / 100);
  return { dkXy, dkAvg: (dkXy + dkZ) / 2 };
}

/** Twin-rod term K = cosh⁻¹(s / d). */
export const twinRodTerm = (pitchMm, drillMm) => Math.acosh(pitchMm / drillMm);

/** Coaxial term G = ln((W′ + b) / (2·d)); for a round opening W′ = b = A. */
export const coaxTerm = (acrossMm, alongMm, drillMm) => Math.log((acrossMm + alongMm) / (2 * drillMm));

/** Odd-mode (per via) impedance Z_via = (60 / √Dk_avg)·√(K·G). */
export const viaImpedance = (dkAvg, k, g) => (60 / Math.sqrt(dkAvg)) * Math.sqrt(k * g);

/** Effective dielectric constant Dk_eff = Dk_avg·K / G. */
export const effectiveDk = (dkAvg, k, g) => (dkAvg * k) / g;

/** Differential impedance of the two barrels with no plane near them: Z_twin = (120 / √Dk_avg)·K. */
export const twinRodImpedance = (dkAvg, k) => (120 / Math.sqrt(dkAvg)) * k;

/** Delay per length in ps/mm: t′ = √Dk_eff / c. */
export const delayPsPerMm = (dkEff) => (1000 * Math.sqrt(dkEff)) / C_MM_PER_NS;

/** Quarter-wave resonance of a stub in GHz: f0 = c / (4·ℓ·√Dk_eff). */
export const stubResonanceGHz = (lengthMm, dkEff) => C_MM_PER_NS / (4 * lengthMm * Math.sqrt(dkEff));

/** Longest stub by the rule of thumb: 7.62 mm per Gbit/s. */
export const stubRuleMm = (bitRateGbps) => STUB_MM_PER_GBPS / bitRateGbps;

/** Diameter of the round opening that gives a target differential impedance: A = d·exp(((Z_t/2)·√Dk_avg / 60)² / K). */
export const roundOpeningFor = (targetOhm, drillMm, k, dkAvg) => drillMm * Math.exp((((targetOhm / 2) * Math.sqrt(dkAvg)) / 60) ** 2 / k);

/** True when every number in a (nested) result is finite; null marks "not applicable". */
function allFinite(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(allFinite);
  return true;
}

/**
 * The calculator.
 * @param {object} p
 * @param {'round'|'oval'|'shared'} [p.shape]  shape of the plane opening (default 'round')
 * @param {number} p.drillMm          drill diameter d (outer diameter of the barrel)
 * @param {number} p.pitchMm          via pitch s, centre to centre
 * @param {number} [p.openingMm]      round: diameter A of the opening of one via
 * @param {number} [p.alongMm]        oval: b, the opening of one via along the line joining the vias;
 *                                    shared: B, the TOTAL length of the common opening along the pair (b = B / 2)
 * @param {number} [p.acrossMm]       oval and shared: W′, the opening across the pair
 * @param {number} p.dkZ              dielectric constant from the datasheet (field normal to the board), ≥ 1
 * @param {number} [p.anisotropyPct]  in-plane Dk above Dk_z, % (default 18; 0 = homogeneous material)
 * @param {number} [p.targetOhm]      target differential impedance (default 100)
 * @param {number} [p.tolPct]         tolerance of the target, ± % (default 10)
 * @param {number} [p.stubMm]         stub length (optional)
 * @param {number} [p.bitRateGbps]    bit rate in Gbit/s (optional)
 * @param {number} [p.lengthMm]       length of the through part of the via (optional)
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 */
export function diffVia(p) {
  const fail = (...errors) => ({ ok: false, errors });
  if (!p) return fail('dfv_positive');
  const shape = p.shape ?? 'round';
  if (!SHAPES.includes(shape)) return fail('dfv_positive');
  const drillMm = p.drillMm;
  const pitchMm = p.pitchMm;
  if (!pos(drillMm) || !pos(pitchMm)) return fail('dfv_positive');

  // The opening as one via sees it: b along the pair, W′ across it.
  let openingMm = null;
  let totalAlongMm = null;
  let bMm;
  let wMm;
  if (shape === 'round') {
    if (!pos(p.openingMm)) return fail('dfv_positive');
    openingMm = p.openingMm;
    bMm = openingMm;
    wMm = openingMm;
  } else {
    if (!pos(p.alongMm) || !pos(p.acrossMm)) return fail('dfv_positive');
    wMm = p.acrossMm;
    if (shape === 'shared') {
      totalAlongMm = p.alongMm;
      bMm = totalAlongMm / 2; // each via sees half of the common opening
    } else {
      bMm = p.alongMm;
    }
  }

  const dkZ = p.dkZ;
  const anisotropyPct = p.anisotropyPct ?? ANISOTROPY_PCT;
  if (!num(dkZ) || dkZ < 1 || !num(anisotropyPct) || anisotropyPct < 0) return fail('dfv_dk');
  const targetOhm = p.targetOhm ?? TARGET_OHM;
  const tolPct = p.tolPct ?? TARGET_TOL_PCT;
  if (!pos(targetOhm) || !num(tolPct) || tolPct < 0 || tolPct >= 100) return fail('dfv_target');
  const stubGiven = given(p.stubMm);
  const rateGiven = given(p.bitRateGbps);
  const lengthGiven = given(p.lengthMm);
  if ((stubGiven && !pos(p.stubMm)) || (rateGiven && !pos(p.bitRateGbps)) || (lengthGiven && !pos(p.lengthMm))) return fail('dfv_optional');

  // Geometry that cannot be built: barrels that touch, a plane that touches a barrel,
  // a common opening that does not hold both barrels.
  const wrong = [];
  if (!(pitchMm > drillMm)) wrong.push('dfv_touch');
  if (shape === 'shared') {
    if (!(wMm > drillMm)) wrong.push('dfv_opening');
    if (!(totalAlongMm > pitchMm + drillMm)) wrong.push('dfv_shared');
  } else if (!(wMm > drillMm) || !(bMm > drillMm)) {
    wrong.push('dfv_opening');
  }
  if (wrong.length) return fail(...wrong);

  const warnings = [];
  const { dkXy, dkAvg } = averageDk(dkZ, anisotropyPct);
  const twinTerm = twinRodTerm(pitchMm, drillMm);
  const coax = coaxTerm(wMm, bMm, drillMm);
  const zViaOhm = viaImpedance(dkAvg, twinTerm, coax);
  const zDiffOhm = 2 * zViaOhm;
  const dkEff = effectiveDk(dkAvg, twinTerm, coax);
  const zTwinOhm = twinRodImpedance(dkAvg, twinTerm);
  // Per length, with the rounded constants of the source; √(L′/C′) differs from the
  // 60-based impedance by about 0.04 % for that reason only.
  const lNhMm = (L_NH_PER_INCH / MM_PER_INCH) * twinTerm;
  const cPfMm = ((C_PF_PER_INCH / MM_PER_INCH) * dkAvg) / coax;
  const zLcOhm = Math.sqrt((1000 * lNhMm) / cPfMm);
  const delayPsMm = delayPsPerMm(dkEff);

  // Target: Z_t ± tolerance. Its verdict comes first among the warnings.
  const minOhm = targetOhm * (1 - tolPct / 100);
  const maxOhm = targetOhm * (1 + tolPct / 100);
  const status = zDiffOhm < minOhm * (1 - TOL) ? 'low' : zDiffOhm > maxOhm * (1 + TOL) ? 'high' : 'ok';
  if (status === 'low') warnings.push('dfv_low');
  if (status === 'high') warnings.push('dfv_high');
  const target = { ohm: targetOhm, tolPct, minOhm, maxOhm, deviationPct: (zDiffOhm / targetOhm - 1) * 100, status, pass: status === 'ok' };

  // Separate openings that reach each other are one opening in fact.
  if (shape !== 'shared' && bMm >= pitchMm * (1 - TOL)) warnings.push('dfv_overlap');
  // The formula was compared with a field solver for openings up to 1.5 : 1.
  const ratio = Math.max(wMm, bMm) / Math.min(wMm, bMm);
  const ratioBand = ratio <= RATIO_CLOSE * (1 + TOL) ? 'close' : ratio <= RATIO_MAX * (1 + TOL) ? 'info' : 'out';
  if (ratioBand === 'out') warnings.push('dfv_ratio');
  // With G ≥ K the model gives more than the pair would have with no plane at all.
  const aboveTwin = coax >= twinTerm;
  if (aboveTwin) warnings.push('dfv_overTwin');

  // The round opening that would give the target, and whether two of them fit inside the pitch.
  const need = roundOpeningFor(targetOhm, drillMm, twinTerm, dkAvg);
  const fits = Number.isFinite(need) && need < pitchMm * (1 - TOL);
  const fit = { openingMm: Number.isFinite(need) ? need : null, fits, gapMm: fits ? pitchMm - need : null };

  // Stub resonance, Nyquist frequency and the rule of thumb: each as far as its inputs are given.
  let stub = null;
  if (stubGiven || rateGiven) {
    const lengthMm = stubGiven ? p.stubMm : null;
    const bitRateGbps = rateGiven ? p.bitRateGbps : null;
    const f0GHz = stubGiven ? stubResonanceGHz(lengthMm, dkEff) : null;
    const nyquistGHz = rateGiven ? bitRateGbps / 2 : null;
    const ruleMm = rateGiven ? stubRuleMm(bitRateGbps) : null;
    const checked = stubGiven && rateGiven;
    stub = {
      lengthMm,
      f0GHz,
      bitRateGbps,
      nyquistGHz,
      f0OverNyquist: checked ? f0GHz / nyquistGHz : null,
      ruleMm,
      pass: checked ? lengthMm <= ruleMm * (1 + TOL) : null,
    };
    if (stub.pass === false) warnings.push('dfv_stubLong');
  }
  const through = lengthGiven ? { lengthMm: p.lengthMm, delayPs: p.lengthMm * delayPsMm } : null;

  const r = {
    ok: true,
    shape,
    drillMm,
    pitchMm,
    openingMm,
    totalAlongMm,
    bMm,
    wMm,
    ratio,
    ratioBand,
    dkZ,
    anisotropyPct,
    dkXy,
    dkAvg,
    twinTerm,
    coaxTerm: coax,
    zViaOhm,
    zDiffOhm,
    dkEff,
    zTwinOhm,
    aboveTwin,
    lNhMm,
    cPfMm,
    zLcOhm,
    delayPsMm,
    target,
    fit,
    stub,
    through,
    warnings,
  };
  return allFinite(r) && twinTerm > 0 && coax > 0 && zViaOhm > 0 && dkEff > 0 && zLcOhm > 0 && delayPsMm > 0 ? r : fail('dfv_range');
}
