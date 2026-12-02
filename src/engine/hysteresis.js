// Comparator hysteresis and UVLO divider. SI units throughout (V, Ω, A).
//
// Every threshold is the input voltage at which the output changes state.
//
// Output stage. Push-pull: the output is a source of V_OH (high) or V_OL (low).
// Open-drain / open-collector: low is V_OL; high, the output transistor is off
// and the output node is pulled to V_pu through R_pu. The feedback network
// therefore sees
//     high:  V_hi = V_OH (push-pull) or V_pu (open-drain), behind R_f + R_pu
//     low:   V_OL behind R_f                              (R_pu = 0 for push-pull)
//
// inv — inverting comparator, signal on the − input. R1 from V_ref to the +
// node, R2 from the + node to ground, R_f from the output to the + node. The
// node is the conductance-weighted mean of its three sources (superposition):
//     V_H = (V_ref/R1 + V_hi/(R_f + R_pu)) / (1/R1 + 1/R2 + 1/(R_f + R_pu))     output high
//     V_L = (V_ref/R1 + V_OL/R_f)          / (1/R1 + 1/R2 + 1/R_f)              output low
//   Design for V_H, V_L and a chosen R2. Kirchhoff's current law at the node in
//   the two states, R1 eliminated, gives for R_f
//     R_f² − (R_f0 − R_pu)·R_f − k·R_pu·R2 = 0
//     D    = (V_ref − V_L)·(V_hi − V_H) + (V_L − V_OL)·(V_ref − V_H)
//     R_f0 = R2·D / (V_ref·(V_H − V_L))        the push-pull value (R_pu = 0)
//     k    = (V_ref − V_H)·(V_L − V_OL) / (V_ref·(V_H − V_L))
//   and then R1 = (V_ref − V_L) / (V_L/R2 + (V_L − V_OL)/R_f).
//
// noninv — non-inverting comparator: signal through R1 to the + node, the
// reference V_th on the − input, R_f from the output to the + node and an
// optional R2 from the + node to ground. The output changes when the node is
// at V_th:  (V_in − V_th)/R1 = V_th/R2 + (V_th − V_out)/R_fb
//     V_H = R1·[V_th·(1/R1 + 1/R2 + 1/R_f) − V_OL/R_f]                          output low, rising
//     V_L = R1·[V_th·(1/R1 + 1/R2 + 1/(R_f + R_pu)) − V_hi/(R_f + R_pu)]        output high, falling
//   Design without R2 ("reference free", TI SBOA313A) for a chosen R_f: with
//   x = R1/R_f and ρ = 1 + R_pu/R_f
//     (V_hi − V_OL)·x² + b·x − ρ·(V_H − V_L) = 0,   b = V_hi − V_H + ρ·(V_L − V_OL)
//     V_th = (V_H·R_f + V_OL·R1) / (R_f + R1)
//   Design with a given V_th ("reference fixed") for a chosen R1:
//     R_f² − (R_f0 − R_pu)·R_f − m·R_pu·R1 = 0
//     R_f0 = R1·(V_hi − V_OL)/(V_H − V_L),   m = (V_th − V_OL)/(V_H − V_L)
//     1/R2 = [(V_H − V_th)/R1 − (V_th − V_OL)/R_f] / V_th
//
// uvlo — divider from the supply onto an EN/UVLO pin (R1 from VIN, R2 to ground).
//   fixed: the pin has a rising and a falling threshold; no pin current is modelled.
//     V_start = V_EN,r·(1 + R1/R2)      V_stop = V_EN,f·(1 + R1/R2)
//   ihys: threshold V_EN, a current I_1 always sourced out of the pin and a
//   further I_HYS while the pin is above the threshold (TI TPS54360 family):
//     V_start = V_EN + R1·(V_EN/R2 − I_1)      V_stop = V_start − R1·I_HYS
//     R1 = (V_start − V_stop)/I_HYS            R2 = V_EN / ((V_start − V_EN)/R1 + I_1)
//
// Of the two roots of a quadratic the larger one is taken: it is the only
// positive one in the usual case and the one that goes over into the push-pull
// solution as R_pu goes to zero. The smaller one is used only when the larger
// one gives a resistor that is not positive (a reference below the low output
// level can do that in the non-inverting circuit).
//
// Worst case: every corner of the tolerances is calculated, with each resistor
// (R_pu included) at ±tolR on its own, the reference or pin threshold at ±tolV
// and, for a pin with a hysteresis current, I_1 and I_HYS each at ±tolI.
//
// Sources: TI TIDU020A (TIPD144), TI SNOA997A, TI SBOA313A, TI TPS54360
// datasheet (SLVSBB4), "Enable and Adjusting Undervoltage Lockout".

import { nearestStandard, SERIES } from './eseries.js';

export const MODES = ['inv', 'noninv', 'uvlo'];
export const SOLVES = ['design', 'analyze'];
export const OUTPUTS = ['pp', 'od'];
export const REFS = ['free', 'fixed'];
export const PINS = ['fixed', 'ihys'];
/** Standard values are taken from this series unless another one is asked for. */
export const DEFAULT_SERIES = 'E96';
/** Above this share of R_f the page points out how much the pull-up moves the thresholds (a hint, not a limit). */
export const RPU_SHARE = 0.1;
/** Above this feedback resistance leakage and stray capacitance are worth a look (Ω, a practical hint). */
export const RF_HIGH_OHM = 10e6;

const finite = (...xs) => xs.every((x) => typeof x === 'number' && Number.isFinite(x));
const pos = (...xs) => xs.every((x) => finite(x) && x > 0);
const nonneg = (...xs) => xs.every((x) => finite(x) && x >= 0);

/** Thresholds of the inverting circuit. */
export function invThresholds({ vref, r1, r2, rf, vHi, rPu = 0, vol = 0 }) {
  const g = 1 / r1 + 1 / r2;
  const gHi = 1 / (rf + rPu);
  const gLo = 1 / rf;
  return { vH: (vref / r1 + vHi * gHi) / (g + gHi), vL: (vref / r1 + vol * gLo) / (g + gLo) };
}

/** Thresholds of the non-inverting circuit; r2 is left out (null, undefined) when there is no resistor to ground. */
export function noninvThresholds({ vth, r1, r2, rf, vHi, rPu = 0, vol = 0 }) {
  const g = 1 / r1 + (pos(r2) ? 1 / r2 : 0);
  const gHi = 1 / (rf + rPu);
  const gLo = 1 / rf;
  return { vH: r1 * (vth * (g + gLo) - vol * gLo), vL: r1 * (vth * (g + gHi) - vHi * gHi) };
}

/** Start (rising) and stop (falling) voltage of a divider on an EN/UVLO pin. */
export function uvloThresholds({ pin, venR, venF, ven, i1 = 0, ihys = 0, r1, r2 }) {
  if (pin === 'ihys') {
    const net = ven / r2 - i1; // current R1 has to deliver at the threshold
    return { vH: ven + r1 * net, vL: ven + r1 * (net - ihys) };
  }
  const k = 1 + r1 / r2;
  return { vH: venR * k, vL: venF * k };
}

/** Thresholds of a network as the calculator describes it (see `net` in the result). */
export function thresholds(net) {
  if (net.mode === 'inv') return invThresholds(net);
  if (net.mode === 'noninv') return noninvThresholds(net);
  return uvloThresholds(net);
}

/**
 * Real roots of x² − h·x − c = 0, the larger first, each written so that no
 * two nearly equal numbers are subtracted; empty without a real root.
 */
function roots(h, c) {
  const disc = h * h + 4 * c;
  if (!(disc >= 0)) return [];
  const s = Math.sqrt(disc);
  if (h >= 0) return [(h + s) / 2, h + s > 0 ? (-2 * c) / (h + s) : 0];
  return [(2 * c) / (s - h), (h - s) / 2];
}

/**
 * The first candidate for R_f whose network has positive resistors, with
 * `root` = 1 for the larger root and −1 for the smaller one; without such a
 * candidate the first one, for the caller to refuse.
 */
function firstValid(candidates, solve, valid) {
  const all = candidates.map((rf, i) => ({ ...solve(rf), rf, root: i === 0 ? 1 : -1 }));
  return all.find(valid) ?? all[0] ?? { ...solve(NaN), rf: NaN, root: 1 };
}

/** Inverting circuit: R_f and R1 for the thresholds and a chosen R2. The caller checks that both are positive. */
export function invDesign({ vref, vH, vL, r2, vHi, rPu = 0, vol = 0 }) {
  const dV = vH - vL;
  const d = (vref - vL) * (vHi - vH) + (vL - vol) * (vref - vH);
  const rf0 = (r2 * d) / (vref * dV);
  const k = ((vref - vH) * (vL - vol)) / (vref * dV);
  const s = firstValid(
    rPu > 0 ? roots(rf0 - rPu, k * rPu * r2) : [rf0],
    (rf) => ({ r1: (vref - vL) / (vL / r2 + (vL - vol) / rf) }),
    (x) => pos(x.rf, x.r1),
  );
  return { d, rf0, k, ...s };
}

/** Non-inverting circuit without R2: R1 and the reference V_th for the thresholds and a chosen R_f. */
export function noninvDesignFree({ vH, vL, rf, vHi, rPu = 0, vol = 0 }) {
  const a = vHi - vol;
  const dV = vH - vL;
  const rho = 1 + rPu / rf;
  const b = vHi - vH + rho * (vL - vol);
  // a > 0 and ρ·ΔV > 0: one root is positive, the other negative.
  const x = rPu > 0 ? roots(-b / a, (rho * dV) / a)[0] : dV / a;
  const r1 = x * rf;
  return { rho, b, x, r1, vth: (vH * rf + vol * r1) / (rf + r1) };
}

/** Non-inverting circuit with a given reference: R_f and R2 for the thresholds and a chosen R1. */
export function noninvDesignFixed({ vth, vH, vL, r1, vHi, rPu = 0, vol = 0 }) {
  const dV = vH - vL;
  const rf0 = (r1 * (vHi - vol)) / dV;
  const m = (vth - vol) / dV;
  const s = firstValid(
    rPu > 0 ? roots(rf0 - rPu, m * rPu * r1) : [rf0],
    (rf) => {
      const g2 = ((vH - vth) / r1 - (vth - vol) / rf) / vth;
      return { g2, r2: 1 / g2 };
    },
    (x) => pos(x.rf, x.r2),
  );
  return { rf0, m, ...s };
}

const RES_KEYS = ['r1', 'r2', 'rf', 'rPu'];
const REF_KEYS = { inv: ['vref'], noninv: ['vth'], uvlo: ['venR', 'venF', 'ven'] };
/** The currents a pin of the `ihys` type sources; each has its own corner. */
const CUR_KEYS = ['i1', 'ihys'];

/**
 * The network with some of its values at a tolerance limit.
 * signs = { r1: ±1, r2: ±1, rf: ±1, rPu: ±1, ref: ±1, i1: ±1, ihys: ±1 }; a key left out stays nominal.
 * `ref` moves the reference: V_ref, V_th, or the pin thresholds (rising and falling together).
 * `i1` and `ihys` move the pin currents of the `ihys` type by tolI.
 */
export function cornerOf(net, signs, tolR, tolV, tolI = 0) {
  const c = { ...net };
  for (const k of RES_KEYS) if (signs[k]) c[k] = net[k] * (1 + signs[k] * tolR);
  if (signs.ref) for (const k of REF_KEYS[net.mode]) if (finite(net[k])) c[k] = net[k] * (1 + signs.ref * tolV);
  for (const k of CUR_KEYS) if (signs[k] && finite(net[k])) c[k] = net[k] * (1 + signs[k] * tolI);
  return c;
}

/**
 * Lowest and highest thresholds over all corners of the tolerances, with the corner that gives each.
 * The pin currents (tolI) have corners for a pin of the `ihys` type only; a current of zero has none.
 */
function worstCase(net, tolR, tolV, tolI) {
  const dims = [];
  if (tolR > 0) for (const k of RES_KEYS) if (pos(net[k])) dims.push(k);
  if (tolV > 0) dims.push('ref');
  if (tolI > 0) for (const k of CUR_KEYS) if (pos(net[k])) dims.push(k);
  if (!dims.length) return null;
  const at = (signs) => {
    const th = thresholds(cornerOf(net, signs, tolR, tolV, tolI));
    return { vH: th.vH, vL: th.vL, hys: th.vH - th.vL };
  };
  const range = () => ({ min: Infinity, max: -Infinity, atMin: null, atMax: null });
  const out = { vH: range(), vL: range(), hys: range() };
  for (let mask = 0; mask < 2 ** dims.length; mask++) {
    const signs = {};
    dims.forEach((k, i) => { signs[k] = Math.floor(mask / 2 ** i) % 2 ? 1 : -1; });
    const got = at(signs);
    for (const key of Object.keys(out)) {
      const o = out[key];
      if (got[key] < o.min) { o.min = got[key]; o.atMin = signs; }
      if (got[key] > o.max) { o.max = got[key]; o.atMax = signs; }
    }
  }
  // A value that does not depend on a part (the lower threshold on R_pu, say) leaves it out of its corner.
  const differs = (a, b) => Math.abs(a - b) > 1e-12 * Math.max(Math.abs(a), Math.abs(b));
  const relevant = (key, signs) => Object.fromEntries(Object.entries(signs)
    .filter(([k, s]) => differs(at({ ...signs, [k]: -s })[key], at(signs)[key])));
  for (const key of Object.keys(out)) {
    out[key].atMin = relevant(key, out[key].atMin);
    out[key].atMax = relevant(key, out[key].atMax);
  }
  return { tolR, tolV, tolI, corners: 2 ** dims.length, ...out };
}

/** Voltage on the pin at the highest input voltage (no clamp; the pin currents of the `ihys` type included). */
function pinVoltage(net, vinMax) {
  const g = 1 / net.r1 + 1 / net.r2;
  return net.pin === 'ihys' ? (vinMax / net.r1 + net.i1 + net.ihys) / g : vinMax / net.r1 / g;
}

/** True when every number in a (nested) result is finite; null marks "not applicable". */
function allFinite(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(allFinite);
  return true;
}

const EMPTY = {
  pin: null, vref: null, vth: null, venR: null, venF: null, ven: null, i1: null, ihys: null,
  r1: null, r2: null, rf: null, vHi: null, rPu: null, vol: null,
};

/** Output levels as the feedback network sees them, or an error key. */
function outputStage(p) {
  if (!OUTPUTS.includes(p.out)) return { error: 'hy_positive' };
  const od = p.out === 'od';
  const vHi = od ? p.vpu : p.voh;
  const rPu = od ? p.rpuOhm : 0;
  const vol = p.vol ?? 0;
  if (!pos(vHi) || !nonneg(vol, rPu)) return { error: 'hy_positive' };
  if (!(vHi > vol)) return { error: 'hy_levels' };
  return { vHi, rPu, vol };
}

function buildInv(p, st, design, std) {
  const { vref } = p;
  if (!pos(vref)) return { error: 'hy_positive' };
  const common = { ...EMPTY, mode: 'inv', vref, ...st };
  if (!design) {
    if (!pos(p.r1Ohm, p.r2Ohm, p.rfOhm)) return { error: 'hy_positive' };
    return { net: { ...common, r1: p.r1Ohm, r2: p.r2Ohm, rf: p.rfOhm } };
  }
  const { vH, vL } = p;
  const r2 = p.r2Ohm;
  if (!pos(vH, vL, r2)) return { error: 'hy_positive' };
  if (!(vH > vL)) return { error: 'hy_order' };
  // The node is a weighted mean of its sources: it cannot leave their range.
  if (vH >= Math.max(vref, st.vHi)) return { error: 'hy_vhHigh' };
  if (vL >= Math.max(vref, st.vol)) return { error: 'hy_vlHigh' };
  const d = invDesign({ vref, vH, vL, r2, ...st });
  if (!pos(d.rf, d.r1)) return { error: 'hy_noSolution' };
  return {
    exactNet: { ...common, r1: d.r1, r2, rf: d.rf },
    net: { ...common, r1: std(d.r1), r2, rf: std(d.rf) },
    target: { vH, vL },
    chosen: 'r2',
    aux: { d: d.d, rf0: d.rf0, k: d.k, root: d.root },
  };
}

function buildNoninv(p, st, design, std) {
  const ref = p.ref ?? 'free';
  if (!REFS.includes(ref)) return { error: 'hy_positive' };
  const common = { ...EMPTY, mode: 'noninv', ...st };
  if (!design) {
    if (!pos(p.vth, p.r1Ohm, p.rfOhm) || (ref === 'fixed' && !pos(p.r2Ohm))) return { error: 'hy_positive' };
    return { ref, net: { ...common, vth: p.vth, r1: p.r1Ohm, r2: ref === 'fixed' ? p.r2Ohm : null, rf: p.rfOhm } };
  }
  const { vH, vL } = p;
  if (!pos(vH, vL)) return { error: 'hy_positive' };
  if (!(vH > vL)) return { error: 'hy_order' };
  if (ref === 'free') {
    const rf = p.rfOhm;
    if (!pos(rf)) return { error: 'hy_positive' };
    const d = noninvDesignFree({ vH, vL, rf, ...st });
    if (!pos(d.r1, d.vth)) return { error: 'hy_noSolution' };
    return {
      ref,
      exactNet: { ...common, vth: d.vth, r1: d.r1, rf },
      net: { ...common, vth: d.vth, r1: std(d.r1), rf },
      target: { vH, vL },
      chosen: 'rf',
      aux: { rho: d.rho, b: d.b, x: d.x },
    };
  }
  const { vth } = p;
  const r1 = p.r1Ohm;
  if (!pos(vth, r1)) return { error: 'hy_positive' };
  // R2 and R_f can only add to the current R1 has to deliver: the rising threshold lies above the reference.
  if (vth > st.vol && vH <= vth) return { error: 'hy_vhLow' };
  const d = noninvDesignFixed({ vth, vH, vL, r1, ...st });
  if (!pos(d.rf)) return { error: 'hy_noSolution' };
  if (!(d.g2 > 0) || !pos(d.r2)) return { error: 'hy_r2Neg' };
  return {
    ref,
    exactNet: { ...common, vth, r1, r2: d.r2, rf: d.rf },
    net: { ...common, vth, r1, r2: std(d.r2), rf: std(d.rf) },
    target: { vH, vL },
    chosen: 'r1',
    aux: { rf0: d.rf0, m: d.m, root: d.root },
  };
}

function buildUvlo(p, design, std) {
  const pin = p.pin ?? 'fixed';
  if (!PINS.includes(pin)) return { error: 'hy_positive' };
  const common = { ...EMPTY, mode: 'uvlo', pin };
  if (pin === 'fixed') {
    const { venR, venF } = p;
    if (!pos(venR, venF)) return { error: 'hy_positive' };
    if (venF > venR) return { error: 'hy_enOrder' };
    const pinNet = { ...common, venR, venF };
    if (!design) {
      if (!pos(p.r1Ohm, p.r2Ohm)) return { error: 'hy_positive' };
      return { net: { ...pinNet, r1: p.r1Ohm, r2: p.r2Ohm } };
    }
    const { vStart } = p;
    const r2 = p.r2Ohm;
    if (!pos(vStart, r2)) return { error: 'hy_positive' };
    if (!(vStart > venR)) return { error: 'hy_startLow' };
    const r1 = r2 * (vStart / venR - 1);
    if (!pos(r1)) return { error: 'hy_range' };
    return {
      exactNet: { ...pinNet, r1, r2 },
      net: { ...pinNet, r1: std(r1), r2 },
      target: { vH: vStart, vL: null }, // the stop voltage follows from the pin, it cannot be chosen
      chosen: 'r2',
    };
  }
  const { ven } = p;
  const i1 = p.i1A ?? 0;
  const ihys = p.ihysA;
  if (!pos(ven, ihys) || !nonneg(i1)) return { error: 'hy_positive' };
  const pinNet = { ...common, ven, i1, ihys };
  if (!design) {
    if (!pos(p.r1Ohm, p.r2Ohm)) return { error: 'hy_positive' };
    return { net: { ...pinNet, r1: p.r1Ohm, r2: p.r2Ohm } };
  }
  const { vStart, vStop } = p;
  if (!pos(vStart, vStop)) return { error: 'hy_positive' };
  if (!(vStart > vStop)) return { error: 'hy_order' };
  const r1 = (vStart - vStop) / ihys;
  const g2 = ((vStart - ven) / r1 + i1) / ven;
  if (!pos(r1)) return { error: 'hy_range' };
  if (!(g2 > 0) || !pos(1 / g2)) return { error: 'hy_uvR2' };
  return {
    exactNet: { ...pinNet, r1, r2: 1 / g2 },
    net: { ...pinNet, r1: std(r1), r2: std(1 / g2) },
    target: { vH: vStart, vL: vStop },
    chosen: null,
  };
}

/**
 * The calculator.
 * @param {object} p
 * @param {'inv'|'noninv'|'uvlo'} p.mode
 * @param {'design'|'analyze'} p.solve    resistors for given thresholds, or thresholds of given resistors
 * @param {'pp'|'od'} [p.out]             output type (inv, noninv)
 * @param {number} [p.voh]                high level of a push-pull output (V)
 * @param {number} [p.vpu]                pull-up voltage of an open-drain output (V)
 * @param {number} [p.rpuOhm]             pull-up resistor of an open-drain output (Ω)
 * @param {number} [p.vol]                low output level (V), default 0
 * @param {number} [p.vref]               voltage R1 goes to (inv)
 * @param {number} [p.vth]                reference on the − input (noninv; calculated when ref = 'free' in design)
 * @param {'free'|'fixed'} [p.ref]        noninv: without R2 (reference calculated in design) or with R2 (reference given)
 * @param {number} [p.vH]                 wanted upper / rising threshold (V), design
 * @param {number} [p.vL]                 wanted lower / falling threshold (V), design
 * @param {number} [p.r1Ohm]
 * @param {number} [p.r2Ohm]
 * @param {number} [p.rfOhm]
 * @param {'fixed'|'ihys'} [p.pin]        uvlo: pin with its own thresholds, or with a hysteresis current
 * @param {number} [p.venR]               rising pin threshold (V), pin = 'fixed'
 * @param {number} [p.venF]               falling pin threshold (V), pin = 'fixed'
 * @param {number} [p.ven]                pin threshold (V), pin = 'ihys'
 * @param {number} [p.i1A]                current always sourced out of the pin (A), default 0
 * @param {number} [p.ihysA]              further current sourced while the pin is above its threshold (A)
 * @param {number} [p.vStart]             wanted start voltage (V), uvlo design
 * @param {number} [p.vStop]              wanted stop voltage (V), uvlo design with pin = 'ihys'
 * @param {number} [p.vinMax]             highest input voltage (V): the pin voltage there is reported
 * @param {number} [p.vPinMax]            absolute maximum of the pin (V): turns that into a check
 * @param {string} [p.series]             E-series of the standard values, default E96
 * @param {number} [p.tolR]               resistor tolerance as a fraction (0.01 = 1 %), every resistor on its own
 * @param {number} [p.tolV]               tolerance of the reference or pin threshold as a fraction
 * @param {number} [p.tolI]               tolerance of the pin currents as a fraction, I_1 and I_HYS each on its own (pin = 'ihys' only)
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 *   In design `exact` holds the calculated values and the result itself (net, vH, vL, …) is for the
 *   nearest standard values; the resistor the reader chose is used as typed.
 */
export function hysteresis(p) {
  const fail = (...errors) => ({ ok: false, errors });
  if (!p || !MODES.includes(p.mode) || !SOLVES.includes(p.solve)) return fail('hy_positive');
  const { mode } = p;
  const design = p.solve === 'design';
  const series = p.series ?? DEFAULT_SERIES;
  if (!SERIES.includes(series)) return fail('hy_positive');
  const tolR = p.tolR ?? 0;
  const tolV = p.tolV ?? 0;
  const tolIGiven = p.tolI ?? 0;
  if (!(nonneg(tolR, tolV, tolIGiven) && tolR < 1 && tolV < 1 && tolIGiven < 1)) return fail('hy_tol');
  // Only a pin with a hysteresis current has pin currents to move.
  const tolI = mode === 'uvlo' && p.pin === 'ihys' ? tolIGiven : 0;
  const std = (x) => nearestStandard(x, series).nearest;

  let st = null;
  let b;
  if (mode === 'uvlo') {
    b = buildUvlo(p, design, std);
  } else {
    st = outputStage(p);
    if (st.error) return fail(st.error);
    b = mode === 'inv' ? buildInv(p, st, design, std) : buildNoninv(p, st, design, std);
  }
  if (b.error) return fail(b.error);
  const { net } = b;
  if (!pos(net.r1) || (net.r2 !== null && !pos(net.r2)) || (net.rf !== null && !pos(net.rf))) return fail('hy_range');

  const th = thresholds(net);
  if (!finite(th.vH, th.vL)) return fail('hy_range');
  const hys = th.vH - th.vL;

  let exact = null;
  if (design) {
    const e = thresholds(b.exactNet);
    // The solution is put back into the equations it came from.
    const wantL = b.target.vL ?? e.vL;
    const close = (got, want) => Math.abs(got - want) <= 1e-9 * Math.abs(want);
    if (!finite(e.vH, e.vL) || !close(e.vH, b.target.vH) || !close(e.vL, wantL)) return fail('hy_noSolution');
    exact = { r1: b.exactNet.r1, r2: b.exactNet.r2, rf: b.exactNet.rf, vth: b.exactNet.vth, vH: e.vH, vL: e.vL };
  }

  const warnings = [];
  if (mode === 'uvlo') {
    // With these values the pull-up current alone holds the pin above its threshold.
    if (!(th.vH > 0)) return fail('hy_uvOn');
    if (!(hys > 0)) warnings.push('hy_uvNoHys');
    if (!(th.vL > 0)) warnings.push('hy_uvStop');
  } else {
    if (!(hys > 0)) warnings.push('hy_negHys');
    if (mode === 'noninv' && hys > 0 && !(th.vL > 0)) warnings.push('hy_latch');
    if (net.rPu > RPU_SHARE * net.rf) warnings.push('hy_rpuBig');
    if (net.rf > RF_HIGH_OHM) warnings.push('hy_rfHigh');
  }

  let pinAtMax = null;
  if (mode === 'uvlo' && p.vinMax !== undefined && p.vinMax !== null) {
    if (!pos(p.vinMax)) return fail('hy_positive');
    const limit = p.vPinMax === undefined || p.vPinMax === null ? null : p.vPinMax;
    if (limit !== null && !pos(limit)) return fail('hy_positive');
    const vPin = pinVoltage(net, p.vinMax);
    pinAtMax = { vinMax: p.vinMax, vPin, vPinMax: limit, ok: limit === null ? null : vPin <= limit };
    if (pinAtMax.ok === false) warnings.push('hy_pinOver');
  }

  const tol = worstCase(net, tolR, tolV, tolI);
  // A worst case that leaves the pin currents at their typical values says so: their spread is often the largest.
  if (tol && net.pin === 'ihys' && !(tolI > 0)) warnings.push('hy_tolINone');

  let vNoFb = null;
  let iDivA = null;
  if (mode === 'inv') {
    vNoFb = (net.vref * net.r2) / (net.r1 + net.r2);
    iDivA = net.vref / (net.r1 + net.r2);
  } else if (mode === 'noninv') {
    vNoFb = net.vth * (1 + (net.r2 === null ? 0 : net.r1 / net.r2));
  } else {
    iDivA = (th.vH - (net.pin === 'ihys' ? net.ven : net.venR)) / net.r1;
  }

  const r = {
    ok: true,
    mode,
    solve: p.solve,
    out: st ? p.out : null,
    ref: b.ref ?? null,
    pin: net.pin,
    series: design ? series : null,
    chosen: b.chosen ?? null,
    target: b.target ?? null,
    exact,
    aux: b.aux ?? null,
    net,
    vH: th.vH,
    vL: th.vL,
    hys,
    centre: (th.vH + th.vL) / 2,
    devH: exact ? th.vH - exact.vH : null,
    devL: exact ? th.vL - exact.vL : null,
    vNoFb,
    iDivA,
    rpuShare: st && net.rPu > 0 ? net.rPu / net.rf : null,
    tol,
    pinAtMax,
    warnings,
  };
  return allFinite(r) ? r : fail('hy_range');
}
