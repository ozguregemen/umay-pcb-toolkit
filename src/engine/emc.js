// EMC rules of thumb.
//
// Stitching vias: pitch ≤ λ/20 (λ/10 at most) at the highest frequency of
// interest, λ measured in the dielectric (M. K. Armstrong, "PCB design
// techniques for lowest-cost EMC compliance", IEE Electronics &
// Communication Engineering Journal 11(4), 1999; H. W. Ott,
// Electromagnetic Compatibility Engineering, Wiley 2009).
// Highest frequency from an edge: 0.35/tr (single pole, H. Johnson).
// Slot / aperture: half-wave resonance f = c/(2·L·√εeff); single-aperture
// shielding SE ≈ 20·log10(λ/(2L)) (Ott, ch. 6) — a rough upper estimate.
// LC low-pass (inductor or ferrite bead + capacitor): second-order transfer
// with source and load resistance; peaking and damping per Analog Devices
// AN-1368 "Ferrite Bead Demystified"; optimum parallel Rd–Cd damping per
// R. W. Erickson, D. Maksimović, Fundamentals of Power Electronics, §10.4.1.
// Radiated emission of a short cable (common-mode current) and of a small
// loop (differential-mode current), with the limits it is compared with:
// see the block at the end of this file.

export const C0 = 299792458; // m/s
const TAU = 2 * Math.PI;

/** Highest frequency of interest. mode 'tr' (0.35/tr), 'clk' (N-th harmonic) or 'f'. */
export function fMax({ mode, tr, fClk, harmonic, f }) {
  if (mode === 'tr') return 0.35 / tr;
  if (mode === 'clk') return fClk * harmonic;
  return f;
}

/** Wavelength in a dielectric of relative permittivity er. */
export const wavelength = (fHz, er = 1) => C0 / (fHz * Math.sqrt(er));

/** Stitching-via pitch for λ/divisor; count along an optional edge length (m). */
export function stitching({ fHz, er, divisor = 20, edgeM }) {
  const lambda = wavelength(fHz, er);
  const pitch = lambda / divisor;
  const r = { lambda, pitch, l10: lambda / 10, l20: lambda / 20 };
  if (edgeM > 0) r.count = Math.ceil(edgeM / pitch) + 1;
  return r;
}

/** Slot of length lengthM (m): resonance, rough shielding at fHz, longest slot for targetDb. */
export function slot({ lengthM, erEff = 1, fHz, targetDb }) {
  const fRes = C0 / (2 * lengthM * Math.sqrt(erEff));
  const lambda = wavelength(fHz, erEff);
  const r = { fRes, lambda, se: 20 * Math.log10(lambda / (2 * lengthM)), ratio: lengthM / lambda };
  if (targetDb > 0) r.lMax = lambda / (2 * 10 ** (targetDb / 20));
  return r;
}

// Complex helpers [re, im]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const div = ([a, b], [c, d]) => { const n = c * c + d * d; return [(a * c + b * d) / n, (b * c - a * d) / n]; };
const inv = (z) => div([1, 0], z);
const mag = (z) => Math.hypot(z[0], z[1]);

/**
 * |Vout/Vin| of the L-section low-pass: source resistance rs (with the
 * inductor DCR) → L → node with C, optional damping branch Rd + Cd, and an
 * optional load rl (NaN/0 = open). Normalised to the DC gain rl/(rs + rl).
 */
export function lcGain(f, { l, c, rs = 0, rl, rd, cd }) {
  const w = TAU * f;
  let y = [0, w * c];
  if (rd > 0 && cd > 0) y = add(y, inv([rd, -1 / (w * cd)]));
  const load = rl > 0;
  if (load) y = add(y, [1 / rl, 0]);
  const zsh = inv(y);
  const h = div(zsh, add([rs, w * l], zsh));
  const dc = load ? rl / (rs + rl) : 1;
  return mag(h) / dc;
}

/** Erickson §10.4.1: optimum Rd for a parallel Rd–Cd branch with n = Cd/C. */
export const optimumDamping = (z0, n) => ({
  rd: z0 * Math.sqrt(((2 + n) * (4 + 3 * n)) / (2 * n * n * (4 + n))),
  zPeak: (z0 * Math.sqrt(2 * (2 + n))) / n, // peak output impedance
});

/** Largest gain (normalised to DC) and its frequency, by a log sweep and refinement. */
function peak(p, f0) {
  let best = [f0, lcGain(f0, p)];
  const lo = Math.log10(f0 / 100);
  const hi = Math.log10(f0 * 100);
  const N = 400;
  let k0 = 0;
  for (let k = 0; k <= N; k++) {
    const f = 10 ** (lo + ((hi - lo) * k) / N);
    const g = lcGain(f, p);
    if (g > best[1]) { best = [f, g]; k0 = k; }
  }
  // Golden-section refinement around the best sample.
  let a = lo + ((hi - lo) * Math.max(0, k0 - 1)) / N;
  let b = lo + ((hi - lo) * Math.min(N, k0 + 1)) / N;
  const gr = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 60; i++) {
    const x1 = b - gr * (b - a);
    const x2 = a + gr * (b - a);
    if (lcGain(10 ** x1, p) > lcGain(10 ** x2, p)) b = x2; else a = x1;
  }
  const fp = 10 ** ((a + b) / 2);
  const gp = lcGain(fp, p);
  return gp > best[1] ? [fp, gp] : best;
}

/**
 * @param {object} p
 * @param {number} p.l, p.c   inductance (H), capacitance (F)
 * @param {number} [p.rs]     source resistance incl. inductor/bead DCR (Ω)
 * @param {number} [p.rl]     load resistance (Ω), empty = open
 * @param {number} [p.rd], [p.cd] damping branch across C
 * @param {number} [p.fx]     frequency to evaluate (Hz)
 */
export function lcFilter(p) {
  const { l, c } = p;
  const rs = p.rs > 0 ? p.rs : 0;
  const rl = p.rl > 0 ? p.rl : NaN;
  const f0 = 1 / (TAU * Math.sqrt(l * c));
  const z0 = Math.sqrt(l / c);
  // H(s) = 1 / (LC·s² + (L/RL + Rs·C)·s + 1 + Rs/RL)
  const g = rl > 0 ? 1 + rs / rl : 1;
  const b1 = (rl > 0 ? l / rl : 0) + rs * c;
  const q = b1 > 0 ? Math.sqrt(l * c * g) / b1 : Infinity;
  const base = { l, c, rs, rl };
  const damped = p.rd > 0 && p.cd > 0;
  const net = damped ? { ...base, rd: p.rd, cd: p.cd } : base;
  const r = {
    ok: true, f0, z0, q, damped,
    fRes: f0 * Math.sqrt(g), // resonance including the Rs/RL divider
    suggest: { cd: 4 * c, ...optimumDamping(z0, 4) },
  };
  // Bare network: analytic peak for a second-order low-pass.
  r.peakBare = Number.isFinite(q) ? (q > Math.SQRT1_2 ? q / Math.sqrt(1 - 1 / (4 * q * q)) : 1) : Infinity;
  if (damped) {
    const [fp, gp] = peak(net, f0);
    r.peak = Math.max(1, gp);
    r.peakF = fp;
  } else {
    r.peak = r.peakBare;
    r.peakF = Number.isFinite(q) && q > Math.SQRT1_2 ? r.fRes * Math.sqrt(1 - 1 / (2 * q * q)) : NaN;
  }
  r.peakDb = 20 * Math.log10(r.peak);
  if (p.fx > 0) {
    r.fx = p.fx;
    r.gainX = lcGain(p.fx, net);
    r.attDb = -20 * Math.log10(r.gainX);
    r.attBareDb = -20 * Math.log10(lcGain(p.fx, base));
  }
  r.net = net;
  r.base = base;
  r.warnings = [];
  if (r.peakDb > 6) r.warnings.push('em_peaking');
  return r;
}

// ---------------------------------------------------------------------------
// Radiated emission: estimate of the maximum field strength
// ---------------------------------------------------------------------------
//
// Far field of electrically short structures (C. R. Paul, Introduction to
// Electromagnetic Compatibility, 2nd ed., Wiley 2006: maximum emission of
// differential-mode and common-mode currents), in free space:
//
//   small loop, differential-mode current   E = 1.316e-14 · I · f² · A / d
//   short cable, common-mode current        E = 1.257e-6 · I_C · f · L / d
//
// E in V/m, I in A, f in Hz, A in m², L and d in m. I_C is the common-mode
// current PER CONDUCTOR of a two-wire cable: a current clamp around the whole
// cable reads I = 2·I_C. Above the reflecting ground plane of a test site the
// direct and the reflected wave can arrive in phase, which doubles the field:
// the worst case, and the one a height scan of the antenna looks for
// (H. W. Ott, Electromagnetic Compatibility Engineering, Wiley 2009, gives the
// same expressions with that factor included).
// Published check: I_C = 8 µA on a 1 m cable at 30 MHz gives 100 µV/m at 3 m,
// the FCC Class B limit (B. Adamczyk, In Compliance Magazine, 2020).
//
// Limits: FCC 47 CFR 15.109(a) (Class B, 3 m) and (b) (Class A, 10 m), in
// µV/m; at a band edge the tighter limit applies (15.109(c)). The CISPR 32 /
// EN 55032 values (10 m, in dBµV/m) are the widely published ones, taken from
// secondary sources and not from the standard itself. A limit is converted to
// another measurement distance with 20 dB per decade (field ∝ 1/d), the
// extrapolation factor of 47 CFR 15.31(f)(1), also used in 15.109(g)(2).

export const RAD_LOOP = 1.316e-14; // V/m per A·Hz²·m² at 1 m
export const RAD_CABLE = 1.257e-6; // V/m per A·Hz·m at 1 m, current per conductor

/**
 * Limits of radiated emission. `unit` is how the table states the value:
 * 'uV' = µV/m, 'dB' = dBµV/m. Bands are [from Hz, to Hz, value]; a band
 * includes its upper edge (the lower, tighter limit applies there), the first
 * band also its lower one; `to` = null: no upper end.
 */
export const RAD_LIMITS = {
  fccb: { distanceM: 3, unit: 'uV', bands: [[30e6, 88e6, 100], [88e6, 216e6, 150], [216e6, 960e6, 200], [960e6, null, 500]] },
  fcca: { distanceM: 10, unit: 'uV', bands: [[30e6, 88e6, 90], [88e6, 216e6, 150], [216e6, 960e6, 210], [960e6, null, 300]] },
  c32b: { distanceM: 10, unit: 'dB', bands: [[30e6, 230e6, 30], [230e6, 1e9, 37]] },
  c32a: { distanceM: 10, unit: 'dB', bands: [[30e6, 230e6, 40], [230e6, 1e9, 47]] },
};

/** Field strength in V/m → level in dBµV/m. */
export const dbMicrovolt = (vPerM) => 20 * Math.log10(vPerM * 1e6);

/**
 * The limit of table `id` at fHz, at the distance the table is written for:
 * { id, distanceM, unit, fromHz, toHz, uv (µV/m), db (dBµV/m) }, or null when
 * the table has no value at that frequency (or does not exist).
 */
export function radLimit(id, fHz) {
  const table = Object.hasOwn(RAD_LIMITS, id) ? RAD_LIMITS[id] : null;
  if (!table || !(fHz > 0)) return null;
  const band = table.bands.find(([from, to], i) => (i === 0 ? fHz >= from : fHz > from) && (to === null || fHz <= to));
  if (!band) return null;
  const [fromHz, toHz, value] = band;
  const inDb = table.unit === 'dB';
  return {
    id, distanceM: table.distanceM, unit: table.unit, fromHz, toHz,
    uv: inDb ? 10 ** (value / 20) : value,
    db: inDb ? value : 20 * Math.log10(value),
  };
}

const positive = (x) => typeof x === 'number' && Number.isFinite(x) && x > 0;

/**
 * Maximum radiated field of a short cable or a small loop, and its margin to a limit.
 *
 * @param {object} p
 * @param {'cable'|'loop'} [p.source]  anything but 'loop' is the cable
 * @param {number} p.fHz               frequency (Hz)
 * @param {number} p.currentA          cable: common-mode current read by a clamp around the whole
 *                                     cable (= 2·I_C); loop: the loop current (A)
 * @param {number} [p.lengthM]         cable length (m)
 * @param {number} [p.areaM2]          loop area (m²)
 * @param {number} p.distanceM         measurement distance (m)
 * @param {boolean} [p.reflection]     reflecting ground plane: the field doubles (default true)
 * @param {string} [p.limit]           key of RAD_LIMITS, or 'none'
 *
 * Returns { ok: false, errors } for input that cannot be calculated. Otherwise
 * the field (freeVm in free space, fieldVm with the reflection, levelDb in
 * dBµV/m), the wavelength with λ/4, λ/10 and the far-field boundary λ/(2π),
 * and `limit`: null without a table or outside its frequency range, else the
 * table value, the limit at distanceM, the margin (positive = below the
 * limit), pass, and the largest current (and loop area) that meets the limit.
 */
export function radiated(p) {
  const { fHz, currentA, lengthM, areaM2, distanceM } = p ?? {};
  const loop = p?.source === 'loop';
  const reflection = p?.reflection !== false;
  if (![fHz, currentA, loop ? areaM2 : lengthM, distanceM].every(positive)) return { ok: false, errors: ['em_rPositive'] };

  const factor = reflection ? 2 : 1;
  const icA = currentA / 2; // per conductor (cable only)
  const freeVm = loop
    ? (RAD_LOOP * currentA * fHz * fHz * areaM2) / distanceM
    : (RAD_CABLE * icA * fHz * lengthM) / distanceM;
  const fieldVm = factor * freeVm;
  const lambda = C0 / fHz;
  const r = {
    ok: true, source: loop ? 'loop' : 'cable', fHz, currentA, distanceM, reflection, factor,
    freeVm, fieldVm, freeDb: dbMicrovolt(freeVm), levelDb: dbMicrovolt(fieldVm),
    lambda, quarterM: lambda / 4, tenthM: lambda / 10, nearM: lambda / (2 * Math.PI),
  };
  if (loop) {
    r.areaM2 = areaM2;
    r.sideM = Math.sqrt(areaM2); // side of a square loop of that area
    r.short = r.sideM <= r.tenthM;
  } else {
    r.lengthM = lengthM;
    r.icA = icA;
    r.short = lengthM <= r.quarterM;
  }
  r.farField = distanceM >= r.nearM;

  // The limit at this frequency, converted to the measurement distance (field ∝ 1/d).
  const known = Object.hasOwn(RAD_LIMITS, p?.limit);
  const at = known ? radLimit(p.limit, fHz) : null;
  r.limitId = known ? p.limit : 'none';
  r.limit = null;
  if (at) {
    const limitVm = (at.uv * 1e-6 * at.distanceM) / distanceM;
    const ratio = limitVm / fieldVm;
    r.limit = {
      id: at.id, unit: at.unit, fromHz: at.fromHz, toHz: at.toHz,
      tableDistanceM: at.distanceM, tableUv: at.uv, tableDb: at.db,
      converted: distanceM !== at.distanceM,
      fieldVm: limitVm, levelDb: dbMicrovolt(limitVm),
      marginDb: 20 * Math.log10(ratio),
      pass: fieldVm <= limitVm,
      maxCurrentA: currentA * ratio,
    };
    if (loop) r.limit.maxAreaM2 = areaM2 * ratio;
    else r.limit.maxIcA = (currentA * ratio) / 2;
  }

  // Numbers that overflow or vanish are reported, not shown.
  const lim = r.limit;
  const sizes = [freeVm, fieldVm, lambda, r.tenthM, r.nearM, loop ? r.sideM : icA,
    ...(lim ? [lim.fieldVm, lim.maxCurrentA, loop ? lim.maxAreaM2 : lim.maxIcA] : [])];
  const levels = [r.freeDb, r.levelDb, ...(lim ? [lim.levelDb, lim.marginDb] : [])];
  if (!sizes.every(positive) || !levels.every(Number.isFinite)) return { ok: false, errors: ['em_rRange'] };

  r.warnings = [];
  if (r.limit && !r.limit.pass) r.warnings.push(loop ? 'em_rOverLoop' : 'em_rOverCable');
  if (!r.short) r.warnings.push(loop ? 'em_rLoopBig' : 'em_rLong');
  if (!r.farField) r.warnings.push('em_rNear');
  if (known && !at) r.warnings.push('em_rNoLimit');
  return r;
}
