// Comparator hysteresis and UVLO divider (src/engine/hysteresis.js, src/pages/hysteresis.js).
// Expected values are the worked examples of the documents the page cites,
// worked out again by hand in the comments. Independent check: every network
// is solved again here from its node equations (the output node of an
// open-drain stage as an unknown of its own), and a slow sweep of the input up
// and down finds the two switching points without any of the closed forms.

import { near, eq, ok } from '../assert.js';
import {
  hysteresis, thresholds, invThresholds, noninvThresholds, uvloThresholds, invDesign, noninvDesignFree, noninvDesignFixed, cornerOf,
  MODES, SOLVES, OUTPUTS, REFS, PINS, DEFAULT_SERIES, RPU_SHARE, RF_HIGH_OHM,
} from '../../src/engine/hysteresis.js';
import { nearestStandard, SERIES } from '../../src/engine/eseries.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { stepsTrace, parseNumber, renderStatic } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/hysteresis.js';

registerStrings(page.strings);

// TI TIDU020A (TIPD144): inverting, push-pull, 5 V supply and reference, thresholds 2.3 V and 2.7 V.
const tidu = { mode: 'inv', solve: 'design', out: 'pp', voh: 5, vol: 0, vref: 5, vH: 2.7, vL: 2.3, r2Ohm: 100e3 };
// TI SNOA997A: inverting, open-drain with 100 kΩ to 3 V, thresholds 2.2 V and 2.5 V, R2 = 500 kΩ.
const snoa = { mode: 'inv', solve: 'design', out: 'od', vpu: 3, rpuOhm: 100e3, vol: 0, vref: 3, vH: 2.5, vL: 2.2, r2Ohm: 500e3 };
// TI SBOA313A: non-inverting, open-drain with 100 kΩ to 3 V, thresholds 1.3 V and 1.7 V, feedback 2 MΩ.
const sboa = { mode: 'noninv', solve: 'design', ref: 'free', out: 'od', vpu: 3, rpuOhm: 100e3, vol: 0, vH: 1.7, vL: 1.3, rfOhm: 2e6 };
// TI TPS54360 datasheet: enable threshold 1.2 V, 1.2 µA pull-up and 3.4 µA hysteresis current; start 8 V, stop 6.25 V.
const tps = { mode: 'uvlo', solve: 'design', pin: 'ihys', ven: 1.2, i1A: 1.2e-6, ihysA: 3.4e-6, vStart: 8, vStop: 6.25 };
// A pin with thresholds of its own: 1.2 V rising, 1.1 V falling.
const fixedPin = { mode: 'uvlo', solve: 'design', pin: 'fixed', venR: 1.2, venF: 1.1, vStart: 8, r2Ohm: 100e3 };
// A comparator with a 1.2 V reference watching a rail through R1 and R2.
const fixedRef = { mode: 'noninv', solve: 'design', ref: 'fixed', out: 'pp', voh: 5, vol: 0, vth: 1.2, vH: 2.7, vL: 2.3, r1Ohm: 100e3 };

const err = (r) => (r.ok ? 'ok' : r.errors.join());
const kOhm = (x) => x / 1e3;

/** True when no number anywhere in the result is NaN or infinite. */
function finiteAll(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(finiteAll);
  return true;
}

/** The analysis of the network a design arrived at, with the exact (not rounded) resistors. */
function analyseExact(p, r) {
  return hysteresis({
    ...p, solve: 'analyze', r1Ohm: r.exact.r1, r2Ohm: r.exact.r2 ?? undefined, rfOhm: r.exact.rf ?? undefined, vth: r.exact.vth ?? p.vth,
  });
}

// ---- Independent reference: the circuit as node equations ----

/**
 * Voltage of the + node for one output state. `sources` are [voltage, resistance]
 * branches into the node. A push-pull output, or any output in its low state, is
 * a source behind R_f. An open-drain output in its high state is a second
 * unknown node between R_pu and R_f; the two node equations are solved by
 * Cramer's rule:
 *   (G + 1/Rf)·Vp − (1/Rf)·Vo = I      −(1/Rf)·Vp + (1/Rpu + 1/Rf)·Vo = Vpu/Rpu
 */
function plusNode({ sources, rf, state, out, voh, vpu, rpu, vol = 0 }) {
  const g = sources.reduce((a, [, r]) => a + 1 / r, 0);
  const i = sources.reduce((a, [v, r]) => a + v / r, 0);
  if (state === 'low' || out === 'pp') {
    const vo = state === 'low' ? vol : voh;
    return (i + vo / rf) / (g + 1 / rf);
  }
  const a11 = g + 1 / rf;
  const a12 = -1 / rf;
  const a22 = 1 / rpu + 1 / rf;
  return (i * a22 - a12 * (vpu / rpu)) / (a11 * a22 - a12 * a12);
}

/** Circuit description for the reference from the parameters of an analysis. */
const circuit = (p) => ({ out: p.out, voh: p.voh, vpu: p.vpu, rpu: p.rpuOhm, vol: p.vol ?? 0, rf: p.rfOhm });

/** Thresholds of the inverting circuit: the + node in the two output states. */
function refInv(p) {
  const c = { ...circuit(p), sources: [[p.vref, p.r1Ohm], [0, p.r2Ohm]] };
  return { vH: plusNode({ ...c, state: 'high' }), vL: plusNode({ ...c, state: 'low' }) };
}

/** Thresholds of the non-inverting circuit: the node is linear in the input, so two evaluations give the input at which it equals V_th. */
function refNoninv(p) {
  const at = (vin, state) => plusNode({ ...circuit(p), sources: [[vin, p.r1Ohm], ...(p.ref === 'fixed' ? [[0, p.r2Ohm]] : [])], state });
  const cross = (state) => (p.vth - at(0, state)) / (at(1, state) - at(0, state));
  return { vH: cross('low'), vL: cross('high') };
}

/** Pin voltage of a UVLO divider for an input voltage, with the current the pin sources. */
const pinNode = (p, vin, on) => (vin / p.r1Ohm + (p.pin === 'ihys' ? p.i1A + (on ? p.ihysA : 0) : 0)) / (1 / p.r1Ohm + 1 / p.r2Ohm);

/**
 * Sweep the input up and then down in small steps, with the output following
 * the comparison at every step, and note where it changes: { up, down, changes }.
 * `high(vin, state)` says whether the output is high for this input given its present state.
 */
function sweepInput(high, lo, hi, step) {
  let state = high(lo, false);
  state = high(lo, state);
  const first = state;
  let up = NaN;
  let down = NaN;
  let changes = 0;
  for (let v = lo; v <= hi; v += step) {
    const s = high(v, state);
    if (s !== state) { up = v; state = s; changes++; }
  }
  for (let v = hi; v >= lo; v -= step) {
    const s = high(v, state);
    if (s !== state) { down = v; state = s; changes++; }
  }
  return { up, down, changes, startsHigh: first, endsAsStarted: state === first };
}
const sweepInv = (p, lo, hi, step) => sweepInput((vin, on) => plusNode({ ...circuit(p), sources: [[p.vref, p.r1Ohm], [0, p.r2Ohm]], state: on ? 'high' : 'low' }) > vin, lo, hi, step);
const sweepNoninv = (p, lo, hi, step) => sweepInput((vin, on) => plusNode({
  ...circuit(p), sources: [[vin, p.r1Ohm], ...(p.ref === 'fixed' ? [[0, p.r2Ohm]] : [])], state: on ? 'high' : 'low',
}) > p.vth, lo, hi, step);
const sweepUvlo = (p, lo, hi, step) => sweepInput((vin, on) => pinNode(p, vin, on) > (p.pin === 'ihys' ? p.ven : on ? p.venF : p.venR), lo, hi, step);

// ---- Page helpers: field values as the form would hold them ----
const fields = page.sections.flatMap((s) => s.fields);
function inputs(set = {}) {
  const v = {};
  const u = {};
  for (const f of fields) {
    const val = set[f.key] ?? f.default;
    const raw = val === undefined || val === null ? '' : String(val);
    v[f.key] = f.type === 'number' ? parseNumber(raw, f.si) : raw;
    if (f.type === 'number') u[f.key] = set[`${f.key}_u`] ?? f.unit ?? f.units?.[0];
  }
  return { v, u };
}
/** Render one set of inputs: result, HTML, the recorded steps and the diagram. */
function show(set) {
  const { v, u } = inputs(set);
  const r = page.compute(v, u);
  const seen = [];
  stepsTrace.record = (items) => seen.push(...items);
  let html;
  try { html = page.render(r, v, u); } finally { stepsTrace.record = null; }
  return { r, html, steps: seen, svg: page.diagram(v, u, r.ok === false ? undefined : r) };
}
function inBothLanguages(fn) {
  const before = getLang();
  try {
    for (const l of ['tr', 'en']) { setLang(l); fn(l); }
  } finally {
    setLang(before);
  }
}
const plainText = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

/** Problems of a diagram: a missing number, a comma in geometry, a label or shape outside the drawing. */
function svgProblems(svgText) {
  const bad = [];
  if (/NaN|undefined|Infinity/.test(svgText)) bad.push('NaN/undefined/Infinity');
  const [, , , W, H] = svgText.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
  for (const [, name, val] of svgText.matchAll(/\s(x|y|cx|cy|r|rx|width|height)="([^"]*)"/g)) {
    if (!/^-?\d+(\.\d+)?$/.test(val)) bad.push(`${name}="${val}"`);
  }
  // Symbol bodies are drawn around the origin inside a translated group: only their transform is checked.
  for (const [, val] of svgText.matchAll(/\stransform="([^"]*)"/g)) {
    if (!/^translate\(-?\d+(\.\d+)?,-?\d+(\.\d+)?\) rotate\(-?\d+\)$/.test(val)) bad.push(`transform="${val}"`);
  }
  const top = svgText.replace(/<g transform[\s\S]*?<\/g>/g, '');
  for (const [, tag, attrs] of top.matchAll(/<(circle|text|rect)\b([^>]*)>/g)) {
    const a = Object.fromEntries([...attrs.matchAll(/\s(x|y|cx|cy|width|height)="([^"]*)"/g)].map(([, k, val]) => [k, Number(val)]));
    const x = a.cx ?? a.x;
    const y = a.cy ?? a.y;
    if (!(x >= 0 && x <= W && y >= 0 && y <= H)) bad.push(`${tag} outside the drawing (${x}, ${y})`);
    if (tag === 'rect' && !(a.width >= 0 && a.height >= 0 && x + a.width <= W && y + a.height <= H)) bad.push('rect outside the drawing');
  }
  for (const [, val] of top.matchAll(/\s(?:d|points)="([^"]*)"/g)) {
    const nums = (val.match(/-?\d+(\.\d+)?(e[-+]?\d+)?/gi) ?? []).map(Number);
    if (nums.some((x) => x < -0.5 || x > Math.max(W, H) + 0.5)) bad.push(`path outside the drawing: ${val.slice(0, 40)}`);
    if (/\d,\d+(\.\d+)?,\d/.test(val.replace(/[A-Za-z]/g, ' '))) bad.push(`comma in ${val.slice(0, 40)}`);
  }
  return bad;
}
const geometryCount = (svgText) => [...svgText.matchAll(/\s(?:d|points|transform|x|y|cx|cy|r|width|height)="([^"]*)"/g)]
  .reduce((n, [, val]) => n + (val.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).length, 0);

export const cases = [
  ['hysteresis: TI TIDU020A, inverting push-pull comparator, 2.3 V and 2.7 V from 5 V', () => {
    // With V_ref = V_OH = Vcc and V_OL = 0 the general solution is the design's own closed form:
    // R1 = R2·(Vcc − VH)/VL = 100 kΩ·2.3/2.3 = 100 kΩ;  Rf = R1·VL/(VH − VL) = 100 kΩ·2.3/0.4 = 575 kΩ
    const r = hysteresis(tidu);
    eq(r.ok, true);
    near(r.exact.r1, 100e3, 1e-12);
    near(r.exact.rf, 575e3, 1e-12);
    eq(r.exact.r2, 100e3);
    near(r.exact.rf / r.exact.r1, 2.3 / (2.7 - 2.3), 1e-12, 'Rf/R1 = VL/(VH − VL)');
    near(r.exact.r2 / r.exact.r1, 2.3 / (5 - 2.7), 1e-12, 'R2/R1 = VL/(Vcc − VH)');
    // D = (5 − 2.3)·(5 − 2.7) + 2.3·(5 − 2.7) = 6.21 + 5.29 = 11.5 V²
    near(r.aux.d, 11.5, 1e-12);
    near(r.exact.vH, 2.7, 1e-12);
    near(r.exact.vL, 2.3, 1e-12);
    // E96: 100 kΩ is a standard value, 575 kΩ becomes the 576 kΩ of the reference design.
    eq(r.series, 'E96');
    eq(DEFAULT_SERIES, 'E96');
    eq(r.net.r1, 100e3);
    eq(r.net.rf, 576e3);
    eq(r.chosen, 'r2');
    // With 576 kΩ: VL = (5/100k)/(2/100k + 1/576k) = 50 µA/21.736111 µS = 2.300319 V; VH = 5 V − VL by symmetry (R1 = R2, Vref = VOH).
    near(r.vL, 2.300319, 1e-6);
    near(r.vH, 2.699681, 1e-6);
    near(r.vH + r.vL, 5, 1e-12);
    near(r.hys, 0.399361, 1e-6);
    near(r.centre, 2.5, 1e-12);
    near(r.devH, -0.0003195, 1e-3);
    near(r.devL, 0.0003195, 1e-3);
    // Without feedback the divider sits at 5 V·100k/200k = 2.5 V and carries 5 V/200 kΩ = 25 µA.
    near(r.vNoFb, 2.5, 1e-12);
    near(r.iDivA, 25e-6, 1e-12);
    eq(r.rpuShare, null);
    eq(r.tol, null);
    eq(r.warnings.length, 0);
    eq(`${MODES}|${SOLVES}|${OUTPUTS}|${REFS}|${PINS}`, 'inv,noninv,uvlo|design,analyze|pp,od|free,fixed|fixed,ihys');
    // The design function on its own gives the same values.
    const d = invDesign({ vref: 5, vH: 2.7, vL: 2.3, r2: 100e3, vHi: 5 });
    near(d.rf, 575e3, 1e-12);
    near(d.r1, 100e3, 1e-12);
    eq(d.rf, d.rf0, 'without a pull-up Rf is the push-pull value');
    // The standard values analysed give the same numbers.
    const a = hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 100e3, rfOhm: 576e3 });
    near(a.vH, r.vH, 1e-12);
    near(a.vL, r.vL, 1e-12);
    eq(a.exact, null);
    eq(a.series, null);
  }],

  ['hysteresis: TI SNOA997A, inverting open-drain comparator, 2.2 V and 2.5 V from 3 V', () => {
    // D = (3 − 2.2)·(3 − 2.5) + 2.2·(3 − 2.5) = 0.4 + 1.1 = 1.5 V²
    // Rf0 = 500 kΩ·1.5/(3·0.3) = 833.333 kΩ;  k = 0.5·2.2/(3·0.3) = 1.222222
    // Rf = (733.333k + √(733.333k² + 4·1.222222·100k·500k))/2 = (733.333k + √(5.37778e11 + 2.44444e11))/2
    //    = (733.333k + 884.433k)/2 = 808.883 kΩ   (the note: 808.88 kΩ ≅ 809 kΩ)
    // R1 = (3 − 2.2)/(2.2/500k + 2.2/808.883k) = 0.8 V/7.11980 µA = 112.363 kΩ   (the note: 112.36 kΩ ≅ 112 kΩ)
    const r = hysteresis(snoa);
    eq(r.ok, true);
    near(r.aux.d, 1.5, 1e-12);
    near(kOhm(r.aux.rf0), 833.3333, 1e-6);
    near(r.aux.k, 1.222222, 1e-6);
    near(kOhm(r.exact.rf), 808.88, 1e-5);
    near(kOhm(r.exact.rf), 808.8833, 1e-6);
    near(kOhm(r.exact.r1), 112.36, 3e-5);
    near(kOhm(r.exact.r1), 112.3627, 1e-6);
    near(r.exact.vH, 2.5, 1e-12);
    near(r.exact.vL, 2.2, 1e-12);
    // The two node equations the note starts from, with the solution put in.
    const { r1, rf } = r.exact;
    near((3 - 2.2) / r1, 2.2 / 500e3 + 2.2 / rf, 1e-12, 'output low');
    near((3 - 2.5) / (100e3 + rf) + (3 - 2.5) / r1, 2.5 / 500e3, 1e-12, 'output high');
    // Against the node equations with the output node as an unknown.
    const ref = refInv({ ...snoa, r1Ohm: r1, rfOhm: rf });
    near(ref.vH, 2.5, 1e-12);
    near(ref.vL, 2.2, 1e-12);
    // The rounded values of the note (809 kΩ, 112 kΩ) give 2.5012 V and 2.2019 V.
    const note = invThresholds({ vref: 3, r1: 112e3, r2: 500e3, rf: 809e3, vHi: 3, rPu: 100e3 });
    near(note.vH, 2.5012, 1e-4);
    near(note.vL, 2.2019, 1e-4);
    // E96: 113 kΩ and 806 kΩ. The pull-up is 100/806 = 12.4 % of Rf: the hint, not an error.
    eq(r.net.r1, 113e3);
    eq(r.net.rf, 806e3);
    near(r.rpuShare, 100 / 806, 1e-12);
    eq(r.warnings.join(), 'hy_rpuBig');
    // Without the pull-up (push-pull at 3 V) Rf is the 833.333 kΩ of the intermediate step.
    near(kOhm(hysteresis({ ...snoa, out: 'pp', voh: 3 }).exact.rf), 833.3333, 1e-6);
  }],

  ['hysteresis: TI SBOA313A, non-inverting open-drain comparator, 1.3 V and 1.7 V', () => {
    // ρ = 1 + 100k/2M = 1.05;  b = 3 − 1.7 + 1.05·1.3 = 2.665 V
    // x = (√(2.665² + 4·3·1.05·0.4) − 2.665)/(2·3) = (√12.142225 − 2.665)/6 = (3.484570 − 2.665)/6 = 0.1365949
    // R1 = 0.1365949·2 MΩ = 273.19 kΩ;  Vth = 1.7·2M/(2M + 273.19k) = 1.495696 V
    const r = hysteresis(sboa);
    eq(r.ok, true);
    near(r.aux.rho, 1.05, 1e-12);
    near(r.aux.b, 2.665, 1e-12);
    near(r.aux.x, 0.1365949, 1e-6);
    near(kOhm(r.exact.r1), 273.19, 2e-6);
    near(r.exact.vth, 1.495696, 1e-6);
    near(r.exact.vH, 1.7, 1e-12);
    near(r.exact.vL, 1.3, 1e-12);
    eq(r.exact.r2, null);
    eq(r.chosen, 'rf');
    eq(r.ref, 'free');
    // The quadratic of the note, with its R2 = 2 MΩ (feedback) and R3 = 100 kΩ (pull-up):
    // 0 = Vpu·R1² + [Vpu·R2 + VL·(R2 + R3) − VH·R2]·R1 + (VL − VH)·(R2² + R2·R3) = 3·R1² + 5.33e6·R1 − 1.68e12
    const x = r.exact.r1;
    const [a, b, c] = [3, 3 * 2e6 + 1.3 * 2.1e6 - 1.7 * 2e6, (1.3 - 1.7) * (4e12 + 2e11)];
    near(b, 5.33e6, 1e-12);
    near(c, -1.68e12, 1e-12);
    ok(Math.abs(a * x * x + b * x + c) < 1e-9 * Math.abs(c), 'R1 is a root of the note’s quadratic');
    near(x, (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), 1e-12, 'its positive root');
    // The two expressions for the reference agree: from the rising and from the falling threshold.
    near(r.exact.vth, (1.3 * 2.1e6 + 3 * x) / (2.1e6 + x), 1e-12);
    // 1.4958 V, as the note prints the reference, is what R1 rounded to 273 kΩ gives; 273.19 kΩ gives 1.4957 V.
    near((1.7 * 2e6) / (2e6 + 273e3), 1.4958, 2e-5);
    // Against the node equations: the thresholds of this network are the ones asked for.
    const ref = refNoninv({ ...sboa, r1Ohm: x, vth: r.exact.vth });
    near(ref.vH, 1.7, 1e-12);
    near(ref.vL, 1.3, 1e-12);
    // E96: R1 = 274 kΩ, the reference stays at its calculated value. 100 kΩ is 5 % of 2 MΩ: no hint.
    eq(r.net.r1, 274e3);
    eq(r.net.vth, r.exact.vth);
    near(r.vH, r.exact.vth * (1 + 274e3 / 2e6), 1e-12);
    near(r.vH, 1.700606, 1e-6);
    near(r.vL, 1.299420, 1e-6);
    eq(r.warnings.length, 0);
    near(noninvDesignFree({ vH: 1.7, vL: 1.3, rf: 2e6, vHi: 3, rPu: 100e3 }).r1, x, 1e-12, 'the design function on its own');
    // Push-pull: the quadratic collapses to R1 = Rf·(VH − VL)/(VOH − VOL) = 2 MΩ·0.4/3 = 266.667 kΩ.
    const pp = hysteresis({ ...sboa, out: 'pp', voh: 3 });
    near(kOhm(pp.exact.r1), 266.6667, 1e-6);
    near(pp.exact.vth, (1.7 * 2e6) / (2e6 + pp.exact.r1), 1e-12);
  }],

  ['hysteresis: TI TPS54360 datasheet, UVLO divider with a hysteresis current, start 8 V and stop 6.25 V', () => {
    // R1 = (8 − 6.25)/3.4 µA = 514.706 kΩ;  R2 = 1.2/((8 − 1.2)/514.706k + 1.2 µA) = 1.2 V/14.4114 µA = 83.267 kΩ
    const r = hysteresis(tps);
    eq(r.ok, true);
    near(kOhm(r.exact.r1), 514.7059, 1e-6);
    near(kOhm(r.exact.r1), 514.7, 2e-5);
    near(kOhm(r.exact.r2), 83.2672, 1e-6);
    near(r.exact.vH, 8, 1e-12);
    near(r.exact.vL, 6.25, 1e-12);
    eq(r.exact.rf, null);
    eq(r.chosen, null);
    eq(r.pin, 'ihys');
    // The datasheet uses 523 kΩ and 84.5 kΩ: with R1 = 523 kΩ its formula gives R2 = 1.2/(6.8/523k + 1.2 µA) = 84.496 kΩ.
    near(1.2 / ((8 - 1.2) / 523e3 + 1.2e-6), 84.5e3, 1e-3);
    ok(Math.abs(1.2 / ((8 - 1.2) / 523e3 + 1.2e-6) - 84.5e3) < 100, 'within 0.1 kΩ');
    // Those two values analysed: Vstart = 1.2 + 523k·(1.2/84.5k − 1.2 µA) = 1.2 + 523k·13.0012 µA = 7.99962 V;
    // Vstop = Vstart − 523k·3.4 µA = 7.99962 − 1.7782 = 6.22142 V
    const a = hysteresis({ ...tps, solve: 'analyze', r1Ohm: 523e3, r2Ohm: 84.5e3 });
    ok(Math.abs(a.vH - 8) < 0.01, `start ${a.vH}`);
    near(a.vH, 7.99962, 1e-6);
    near(a.vL, 6.22142, 1e-6);
    near(a.hys, 523e3 * 3.4e-6, 1e-12, 'hysteresis = R1·IHYS');
    near(a.iDivA, (a.vH - 1.2) / 523e3, 1e-12);
    eq(a.vNoFb, null);
    // E96 of the exact values: 511 kΩ and 82.5 kΩ → 1.2 + 511k·(1.2/82.5k − 1.2 µA) = 8.01953 V and 6.28213 V.
    eq(r.net.r1, 511e3);
    eq(r.net.r2, 82.5e3);
    near(r.vH, 8.01953, 1e-6);
    near(r.vL, 6.28213, 1e-6);
    // Against the pin node swept up and down: on above Vstart, off again below Vstop.
    const s = sweepUvlo({ ...tps, r1Ohm: 523e3, r2Ohm: 84.5e3 }, 0, 12, 1e-3);
    ok(Math.abs(s.up - a.vH) <= 1.001e-3 && Math.abs(s.down - a.vL) <= 1.001e-3, `sweep ${s.up} / ${s.down}`);
    eq(`${s.changes}/${s.startsHigh}`, '2/false');
    // Without a pull-up current the divider alone sets the start: R2 = 1.2/(6.8/514.706k) = 90.83 kΩ.
    near(kOhm(hysteresis({ ...tps, i1A: 0 }).exact.r2), (1.2 * 514.7059) / 6.8, 1e-6);
    eq(hysteresis({ ...tps, i1A: undefined }).exact.r2, hysteresis({ ...tps, i1A: 0 }).exact.r2, 'the pull-up current defaults to 0');
  }],

  ['hysteresis: UVLO divider on a pin with fixed thresholds', () => {
    // R1 = R2·(Vstart/VEN,r − 1) = 100 kΩ·(8/1.2 − 1) = 566.667 kΩ; Vstop = 8·1.1/1.2 = 7.3333 V follows from the pin.
    const r = hysteresis(fixedPin);
    near(kOhm(r.exact.r1), 566.6667, 1e-6);
    near(r.exact.vH, 8, 1e-12);
    near(r.exact.vL, (8 * 1.1) / 1.2, 1e-12);
    eq(r.target.vL, null, 'the stop voltage is not an input');
    eq(r.chosen, 'r2');
    // E96: 562 kΩ → Vstart = 1.2·6.62 = 7.944 V, Vstop = 1.1·6.62 = 7.282 V; at Vstart the divider draws 7.944 V/662 kΩ = 12 µA.
    eq(r.net.r1, 562e3);
    near(r.vH, 7.944, 1e-12);
    near(r.vL, 7.282, 1e-12);
    near(r.hys, 0.662, 1e-9);
    near(r.iDivA, 12e-6, 1e-9);
    near(r.iDivA, r.vH / (562e3 + 100e3), 1e-12, 'Vstart/(R1 + R2)');
    // Analysis of given resistors; the ratio of the thresholds is the ratio of the pin thresholds.
    const a = hysteresis({ ...fixedPin, solve: 'analyze', r1Ohm: 470e3, r2Ohm: 82e3 });
    near(a.vH, 1.2 * (1 + 470 / 82), 1e-12);
    near(a.vL / a.vH, 1.1 / 1.2, 1e-12);
    const s = sweepUvlo({ ...fixedPin, r1Ohm: 470e3, r2Ohm: 82e3 }, 0, 12, 1e-3);
    ok(Math.abs(s.up - a.vH) <= 1.001e-3 && Math.abs(s.down - a.vL) <= 1.001e-3, `sweep ${s.up} / ${s.down}`);
    // A pin without hysteresis: start and stop coincide, and the result says so.
    const flat = hysteresis({ ...fixedPin, venF: 1.2 });
    eq(flat.hys, 0);
    eq(flat.warnings.join(), 'hy_uvNoHys');
    eq(r.warnings.length, 0);
  }],

  ['hysteresis: non-inverting comparator with a given reference (R2 and Rf from a chosen R1)', () => {
    // Push-pull: Rf = R1·(VOH − VOL)/(VH − VL) = 100 kΩ·5/0.4 = 1.25 MΩ
    // 1/R2 = ((2.7 − 1.2)/100k − 1.2/1.25M)/1.2 = (15 µA − 0.96 µA)/1.2 V → R2 = 85.470 kΩ
    const r = hysteresis(fixedRef);
    near(r.exact.rf, 1.25e6, 1e-12);
    near(kOhm(r.exact.r2), 85.47009, 1e-6);
    near(r.exact.vH, 2.7, 1e-12);
    near(r.exact.vL, 2.3, 1e-12);
    eq(r.chosen, 'r1');
    eq(r.net.r2, 84.5e3);
    eq(r.net.rf, 1.24e6);
    // With the standard values: VH = 100k·1.2·(1/100k + 1/84.5k + 1/1.24M) = 2.716893 V; VL = VH − 5·100k/1.24M = 2.313667 V
    near(r.vH, 2.716893, 1e-6);
    near(r.vL, 2.313667, 1e-6);
    near(r.vNoFb, 1.2 * (1 + 100 / 84.5), 1e-12);
    // Open-drain, 10 kΩ to 5 V: Rf0 = 1.25 MΩ, m = 1.2/0.4 = 3
    // Rf = (1.24M + √(1.24M² + 4·3·10k·100k))/2 = (1.24M + 1.244829M)/2 = 1.242415 MΩ
    const od = hysteresis({ ...fixedRef, out: 'od', vpu: 5, rpuOhm: 10e3 });
    near(od.aux.rf0, 1.25e6, 1e-12);
    near(od.aux.m, 3, 1e-12);
    near(noninvDesignFixed({ vth: 1.2, vH: 2.7, vL: 2.3, r1: 100e3, vHi: 5, rPu: 10e3 }).rf, od.exact.rf, 1e-12, 'the design function on its own');
    near(od.exact.rf, 1.242415e6, 1e-6);
    near(od.exact.vH, 2.7, 1e-12);
    near(od.exact.vL, 2.3, 1e-12);
    const ref = refNoninv({ ...fixedRef, out: 'od', vpu: 5, rpuOhm: 10e3, r1Ohm: 100e3, r2Ohm: od.exact.r2, rfOhm: od.exact.rf });
    near(ref.vH, 2.7, 1e-12);
    near(ref.vL, 2.3, 1e-12);
    eq(od.aux.root, 1, 'the larger root');
    // A reference below the low output level (2 V against VOL = 6 V): the larger root gives a negative R2, the smaller one works.
    // Rf0 = 600k·4/0.1 = 24 MΩ, m = (2 − 6)/0.1 = −40: Rf = (23.988M − √(23.988M² − 4·40·12k·600k))/2 = (23.988M − 23.963976M)/2 = 12.012 kΩ
    const odd = { ...fixedRef, out: 'od', vpu: 10, rpuOhm: 12e3, vol: 6, vth: 2, vH: 1, vL: 0.9, r1Ohm: 600e3 };
    const low = hysteresis(odd);
    eq(low.aux.root, -1, 'the smaller root');
    near(low.exact.rf, 12012.018, 1e-7);
    near(low.exact.r2, 6036.22, 1e-6);
    const refLow = refNoninv({ ...odd, r2Ohm: low.exact.r2, rfOhm: low.exact.rf });
    near(refLow.vH, 1, 1e-9);
    near(refLow.vL, 0.9, 1e-9);
    // The larger root, 23.976 MΩ, would need 1/R2 = ((1 − 2)/600k + 4/23.976M)/2 < 0.
    ok(noninvDesignFixed({ vth: 2, vH: 1, vL: 0.9, r1: 600e3, vHi: 10, rPu: 12e3, vol: 6 }).rf < 13e3, 'the function returns the valid root');
  }],

  ['hysteresis: design followed by analysis returns the thresholds asked for, in every circuit', () => {
    const levels = [
      { out: 'pp', voh: 5, vol: 0 }, { out: 'pp', voh: 3.1, vol: 0.2 }, { out: 'od', vpu: 5, rpuOhm: 10e3, vol: 0 },
      { out: 'od', vpu: 3.3, rpuOhm: 4.7e3, vol: 0.15 }, { out: 'od', vpu: 12, rpuOhm: 220e3, vol: 0.05 },
    ];
    let count = 0;
    const roundTrip = (p, where) => {
      const d = hysteresis(p);
      eq(err(d), 'ok', where);
      const a = analyseExact(p, d);
      eq(err(a), 'ok', `${where} (analysis)`);
      const wantL = p.vL ?? p.vStop ?? d.exact.vL;
      const wantH = p.vH ?? p.vStart;
      near(a.vH, wantH, 1e-9, `${where}: upper`);
      near(a.vL, wantL, 1e-9, `${where}: lower`);
      near(d.exact.vH, wantH, 1e-9, where);
      ok(d.exact.r1 > 0 && (d.exact.rf === null || d.exact.rf > 0) && (d.exact.r2 === null || d.exact.r2 > 0), `${where}: positive resistors`);
      count++;
      return { d, a };
    };
    for (const lv of levels) {
      for (const [vH, vL] of [[2.7, 2.3], [1.5, 1.45], [2.9, 0.6], [1.0, 0.9]]) {
        for (const r2Ohm of [10e3, 100e3, 2.2e6]) {
          const p = { mode: 'inv', solve: 'design', vref: 3.3, vH, vL, r2Ohm, ...lv };
          const { d } = roundTrip(p, `inv ${JSON.stringify(lv)} ${vH}/${vL} R2 = ${r2Ohm}`);
          const ref = refInv({ ...p, r1Ohm: d.exact.r1, rfOhm: d.exact.rf });
          near(ref.vH, vH, 1e-9, 'inv: node equations, upper');
          near(ref.vL, vL, 1e-9, 'inv: node equations, lower');
        }
        for (const rfOhm of [100e3, 1e6, 4.7e6]) {
          const p = { mode: 'noninv', solve: 'design', ref: 'free', vH, vL, rfOhm, ...lv };
          const { d } = roundTrip(p, `noninv free ${JSON.stringify(lv)} ${vH}/${vL} Rf = ${rfOhm}`);
          const ref = refNoninv({ ...p, r1Ohm: d.exact.r1, vth: d.exact.vth });
          near(ref.vH, vH, 1e-9, 'noninv free: node equations, upper');
          near(ref.vL, vL, 1e-9, 'noninv free: node equations, lower');
        }
      }
      for (const [vth, vH, vL] of [[1.2, 2.7, 2.3], [0.6, 4.5, 4.2], [1.24, 10.5, 9.5], [2.5, 3.3, 3.2]]) {
        for (const r1Ohm of [47e3, 1e6]) {
          const p = { mode: 'noninv', solve: 'design', ref: 'fixed', vth, vH, vL, r1Ohm, ...lv };
          const { d } = roundTrip(p, `noninv fixed ${JSON.stringify(lv)} ${vth}: ${vH}/${vL} R1 = ${r1Ohm}`);
          const ref = refNoninv({ ...p, r2Ohm: d.exact.r2, rfOhm: d.exact.rf });
          near(ref.vH, vH, 1e-9, 'noninv fixed: node equations, upper');
          near(ref.vL, vL, 1e-9, 'noninv fixed: node equations, lower');
        }
      }
    }
    for (const [venR, venF, vStart] of [[1.2, 1.1, 8], [0.8, 0.8, 3], [1.25, 1.0, 40], [2.5, 2.3, 2.6]]) {
      roundTrip({ mode: 'uvlo', solve: 'design', pin: 'fixed', venR, venF, vStart, r2Ohm: 33e3 }, `uvlo fixed ${venR}/${venF} → ${vStart}`);
    }
    for (const [ven, i1A, ihysA, vStart, vStop] of [[1.2, 1.2e-6, 3.4e-6, 8, 6.25], [1.2, 0, 3.4e-6, 8, 6.25], [1.25, 0.9e-6, 2.9e-6, 12, 10], [0.5, 5e-6, 1e-6, 36, 30], [1.2, 1e-6, 4e-6, 2, 1.5]]) {
      roundTrip({ mode: 'uvlo', solve: 'design', pin: 'ihys', ven, i1A, ihysA, vStart, vStop }, `uvlo ihys ${ven} V, ${i1A}/${ihysA} A → ${vStart}/${vStop}`);
    }
    ok(count === 5 * (4 * 6 + 4 * 2) + 4 + 5, `every combination was designed (${count})`);
  }],

  ['hysteresis: thresholds of given resistors against the node equations and a sweep of the input', () => {
    const stages = [
      { out: 'pp', voh: 5, vol: 0 }, { out: 'pp', voh: 4.8, vol: 0.3 }, { out: 'od', vpu: 5, rpuOhm: 10e3, vol: 0 },
      { out: 'od', vpu: 3.3, rpuOhm: 100e3, vol: 0.1 }, { out: 'od', vpu: 5, rpuOhm: 1e6, vol: 0 },
    ];
    for (const st of stages) {
      for (const [r1Ohm, r2Ohm, rfOhm] of [[100e3, 100e3, 576e3], [10e3, 47e3, 1e6], [330e3, 100e3, 220e3], [1e6, 2.2e6, 10e6]]) {
        const where = `${JSON.stringify(st)} ${r1Ohm}/${r2Ohm}/${rfOhm}`;
        // Inverting: the two states of the + node.
        const pi = { mode: 'inv', solve: 'analyze', vref: 5, r1Ohm, r2Ohm, rfOhm, ...st };
        const ri = hysteresis(pi);
        eq(err(ri), 'ok', where);
        near(ri.vH, refInv(pi).vH, 1e-12, `inv upper ${where}`);
        near(ri.vL, refInv(pi).vL, 1e-12, `inv lower ${where}`);
        ok(ri.vH > ri.vL && ri.hys > 0, `inv: positive hysteresis ${where}`);
        // The sweep: the output starts high, goes low at the upper threshold on the way up and high again at the lower one.
        const si = sweepInv(pi, 0, 5, 5e-4);
        ok(si.startsHigh && si.changes === 2 && si.endsAsStarted, `inv sweep changes ${where}`);
        ok(Math.abs(si.up - ri.vH) <= 5.01e-4 && Math.abs(si.down - ri.vL) <= 5.01e-4, `inv sweep ${si.up}/${si.down} against ${ri.vH}/${ri.vL} ${where}`);
        // Non-inverting, with and without R2.
        for (const ref of ['free', 'fixed']) {
          const pn = { mode: 'noninv', solve: 'analyze', ref, vth: 1.2, r1Ohm, r2Ohm, rfOhm, ...st };
          const rn = hysteresis(pn);
          eq(err(rn), 'ok', `${ref} ${where}`);
          near(rn.vH, refNoninv(pn).vH, 1e-11, `noninv ${ref} rising ${where}`);
          near(rn.vL, refNoninv(pn).vL, 1e-11, `noninv ${ref} falling ${where}`);
          eq(rn.net.r2, ref === 'fixed' ? r2Ohm : null, 'R2 only with the divider');
          // The output starts low, goes high at the rising threshold and low again at the falling one (when that is above 0 V).
          if (rn.vL > 0.01) {
            const sn = sweepNoninv(pn, 0, rn.vH + 1, 5e-4);
            ok(!sn.startsHigh && sn.changes === 2 && sn.endsAsStarted, `noninv sweep changes ${ref} ${where}`);
            ok(Math.abs(sn.up - rn.vH) <= 5.01e-4 && Math.abs(sn.down - rn.vL) <= 5.01e-4, `noninv sweep ${sn.up}/${sn.down} against ${rn.vH}/${rn.vL}`);
          } else {
            ok(rn.warnings.includes('hy_latch'), `latches: ${ref} ${where}`);
          }
        }
      }
    }
    // The functions on their own, and the general one that picks by circuit.
    const n = { mode: 'inv', vref: 5, r1: 100e3, r2: 100e3, rf: 576e3, vHi: 5, rPu: 0, vol: 0 };
    eq(JSON.stringify(thresholds(n)), JSON.stringify(invThresholds(n)));
    eq(JSON.stringify(thresholds({ ...n, mode: 'noninv', vth: 1.2 })), JSON.stringify(noninvThresholds({ ...n, vth: 1.2 })));
    eq(JSON.stringify(thresholds({ mode: 'uvlo', pin: 'fixed', venR: 1.2, venF: 1.1, r1: 5e5, r2: 1e5 })), JSON.stringify(uvloThresholds({ pin: 'fixed', venR: 1.2, venF: 1.1, r1: 5e5, r2: 1e5 })));
  }],

  ['hysteresis: limiting cases', () => {
    // A very large feedback resistor: both thresholds meet at the threshold without feedback.
    const inv = hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 100e3, rfOhm: 1e15 });
    near(inv.vH, 2.5, 1e-9);
    near(inv.vL, 2.5, 1e-9);
    near(inv.vNoFb, 2.5, 1e-12);
    ok(inv.hys > 0 && inv.hys < 1e-8, `hysteresis ${inv.hys}`);
    const non = hysteresis({ ...fixedRef, solve: 'analyze', r2Ohm: 84.5e3, rfOhm: 1e15 });
    near(non.vH, non.vNoFb, 1e-9);
    near(non.vL, non.vNoFb, 1e-9);
    near(non.vNoFb, 1.2 * (1 + 100 / 84.5), 1e-12);
    // An open-drain output with no pull-up resistance is a push-pull output at the pull-up voltage.
    for (const [solve, extra] of [['analyze', { r1Ohm: 120e3, rfOhm: 470e3 }], ['design', {}]]) {
      const pp = hysteresis({ ...tidu, solve, ...extra, out: 'pp', voh: 3.3 });
      const od = hysteresis({ ...tidu, solve, ...extra, out: 'od', vpu: 3.3, rpuOhm: 0 });
      eq(err(od), 'ok', solve);
      near(od.vH, pp.vH, 1e-12, `${solve}: upper`);
      near(od.vL, pp.vL, 1e-12, `${solve}: lower`);
      if (solve === 'design') { near(od.exact.rf, pp.exact.rf, 1e-12); near(od.exact.r1, pp.exact.r1, 1e-12); }
      eq(od.warnings.includes('hy_rpuBig'), false);
    }
    for (const p of [sboa, { ...fixedRef, out: 'od', vpu: 5, rpuOhm: 10e3 }]) {
      const pp = hysteresis({ ...p, out: 'pp', voh: p.vpu });
      const od = hysteresis({ ...p, rpuOhm: 0 });
      near(od.exact.r1, pp.exact.r1, 1e-12);
      near(od.exact.rf, pp.exact.rf, 1e-12);
      // A pull-up that is small against Rf is close to push-pull, and the solution is continuous in it.
      const tiny = hysteresis({ ...p, rpuOhm: 1e-3 });
      near(tiny.exact.r1, pp.exact.r1, 1e-7);
      near(tiny.exact.rf, pp.exact.rf, 1e-7);
    }
    near(hysteresis({ ...snoa, rpuOhm: 1e-3 }).exact.rf, hysteresis({ ...snoa, out: 'pp', voh: 3 }).exact.rf, 1e-7);
    // Non-inverting without R2: VH = Vth·(1 + R1/Rf) − VOL·R1/Rf, VL = Vth·(1 + R1/Rf) − VOH·R1/Rf
    const simple = hysteresis({ mode: 'noninv', solve: 'analyze', ref: 'free', out: 'pp', voh: 5, vol: 0.2, vth: 2.5, r1Ohm: 20e3, rfOhm: 1e6 });
    near(simple.vH, 2.5 * 1.02 - 0.2 * 0.02, 1e-12);
    near(simple.vL, 2.5 * 1.02 - 5 * 0.02, 1e-12);
    near(simple.hys, (5 - 0.2) * 0.02, 1e-12, 'ΔV = (VOH − VOL)·R1/Rf');
    eq(simple.vNoFb, 2.5);
    eq(simple.net.r2, null);
    // … and with R2 so large that it does not count, the same numbers.
    const far = hysteresis({ mode: 'noninv', solve: 'analyze', ref: 'fixed', out: 'pp', voh: 5, vol: 0.2, vth: 2.5, r1Ohm: 20e3, r2Ohm: 1e15, rfOhm: 1e6 });
    near(far.vH, simple.vH, 1e-9);
    near(far.vL, simple.vL, 1e-9);
    // R2 that is given but not used (reference free) changes nothing.
    near(hysteresis({ mode: 'noninv', solve: 'analyze', ref: 'free', out: 'pp', voh: 5, vol: 0.2, vth: 2.5, r1Ohm: 20e3, r2Ohm: 5e3, rfOhm: 1e6 }).vH, simple.vH, 1e-12);
    // A hysteresis-current pin with a vanishing current: start and stop meet at the divider value VEN·(1 + R1/R2).
    const weak = hysteresis({ ...tps, solve: 'analyze', i1A: 0, ihysA: 1e-15, r1Ohm: 523e3, r2Ohm: 84.5e3 });
    near(weak.vH, 1.2 * (1 + 523 / 84.5), 1e-12);
    near(weak.vL, weak.vH, 1e-9);
  }],

  ['hysteresis: more feedback resistance means less hysteresis, more R1 on a current pin means more', () => {
    const steps = [100e3, 220e3, 576e3, 1e6, 4.7e6, 22e6];
    for (const base of [
      { ...tidu, solve: 'analyze', r1Ohm: 100e3 }, { ...snoa, solve: 'analyze', r1Ohm: 112e3 },
      { ...fixedRef, solve: 'analyze', r2Ohm: 84.5e3 }, { ...sboa, solve: 'analyze', vth: 1.5, r1Ohm: 100e3 },
    ]) {
      const hys = steps.map((rfOhm) => hysteresis({ ...base, rfOhm }).hys);
      for (let i = 1; i < hys.length; i++) ok(hys[i] < hys[i - 1] && hys[i] > 0, `${base.mode}/${base.out}: ${hys[i]} after ${hys[i - 1]}`);
    }
    // In design the other way round: a wider window needs a smaller feedback resistor.
    const rf = [0.1, 0.2, 0.4, 0.8, 1.6].map((w) => hysteresis({ ...tidu, vH: 2.5 + w / 2, vL: 2.5 - w / 2 }).exact.rf);
    for (let i = 1; i < rf.length; i++) ok(rf[i] < rf[i - 1], `Rf ${rf[i]} after ${rf[i - 1]}`);
    // The centre of the window moves with the divider, not with Rf: R1 = R2 keeps it at half the supply.
    for (const rfOhm of steps) near(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 100e3, rfOhm }).centre, 2.5, 1e-12);
    // Hysteresis-current pin: ΔV = R1·IHYS, so it grows in proportion to R1 and does not depend on R2.
    for (const r1Ohm of [100e3, 523e3, 2e6]) {
      for (const r2Ohm of [10e3, 84.5e3]) near(hysteresis({ ...tps, solve: 'analyze', r1Ohm, r2Ohm }).hys, r1Ohm * 3.4e-6, 1e-9);
    }
    // Fixed thresholds: the hysteresis scales with the divider ratio.
    near(hysteresis({ ...fixedPin, solve: 'analyze', r1Ohm: 900e3, r2Ohm: 100e3 }).hys, 0.1 * 10, 1e-9);
  }],

  ['hysteresis: standard values, the chosen resistor as typed, and the thresholds they give', () => {
    for (const series of ['E12', 'E24', 'E48', 'E96', 'E192']) {
      for (const p of [tidu, snoa, sboa, fixedRef, { ...fixedRef, out: 'od', vpu: 5, rpuOhm: 10e3 }, tps, fixedPin]) {
        const r = hysteresis({ ...p, series, r2Ohm: p.r2Ohm && p.r2Ohm * 1.2345, r1Ohm: p.r1Ohm && p.r1Ohm * 1.2345, rfOhm: p.rfOhm && p.rfOhm * 1.2345 });
        const where = `${p.mode}/${p.ref ?? p.pin ?? p.out} ${series}`;
        eq(err(r), 'ok', where);
        eq(r.series, series);
        for (const k of ['r1', 'r2', 'rf']) {
          if (r.exact[k] === null) { eq(r.net[k], null, `${where}: no ${k}`); continue; }
          if (k === r.chosen) {
            // 123.45 kΩ is no standard value in any series: it is left alone.
            eq(r.net[k], r.exact[k], `${where}: the chosen ${k} is used as typed`);
            ok(nearestStandard(r.net[k], series).nearest !== r.net[k], 'and it is not a standard value');
          } else {
            eq(r.net[k], nearestStandard(r.exact[k], series).nearest, `${where}: ${k} is the nearest standard value`);
          }
        }
        // The result is the analysis of the standard values, and the deviation is measured from the exact thresholds.
        const t = thresholds(r.net);
        eq(r.vH, t.vH, where);
        eq(r.vL, t.vL, where);
        near(r.devH, r.vH - r.exact.vH, 1e-12, where);
        near(r.devL, r.vL - r.exact.vL, 1e-12, where);
        near(r.hys, r.vH - r.vL, 1e-12);
        near(r.centre, (r.vH + r.vL) / 2, 1e-12);
      }
    }
    // E24: 575 kΩ lies between 560 kΩ and 620 kΩ, 560 kΩ is nearer.
    // VL = 50 µA/(20 µS + 1/560k) = 2.295082 V, VH = 5 − VL = 2.704918 V: 4.9 mV off each.
    const e24 = hysteresis({ ...tidu, series: 'E24' });
    eq(e24.net.rf, 560e3);
    near(e24.vH, 2.704918, 1e-6);
    near(e24.devH, 0.004918, 1e-3);
    near(e24.devL, -0.004918, 1e-3);
    // E192 has 576 kΩ as well (575 is not in it), so nothing changes against E96 here.
    eq(hysteresis({ ...tidu, series: 'E192' }).net.rf, 576e3);
    // The series is ignored in analysis, and an unknown one is refused.
    eq(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 1e5, rfOhm: 5e5, series: 'E12' }).series, null);
    eq(err(hysteresis({ ...tidu, series: 'E7' })), 'hy_positive');
    ok(SERIES.includes(DEFAULT_SERIES), 'default series');
  }],

  ['hysteresis: tolerance, every corner of resistors and reference', () => {
    // TPS54360 values, enable threshold 1.1 / 1.2 / 1.3 V (min / typ / max of the datasheet) = ±8.33 %.
    const a = { ...tps, solve: 'analyze', r1Ohm: 523e3, r2Ohm: 84.5e3 };
    const tv = hysteresis({ ...a, tolV: 0.1 / 1.2 });
    // Vstart = VEN·(1 + R1/R2) − R1·I1 is linear in VEN; the currents stay nominal.
    const start = (ven) => ven * (1 + 523 / 84.5) - 523e3 * 1.2e-6;
    near(tv.tol.vH.min, start(1.1), 1e-12);
    near(tv.tol.vH.max, start(1.3), 1e-12);
    near(tv.tol.vL.min, start(1.1) - 523e3 * 3.4e-6, 1e-12);
    near(tv.tol.vL.max, start(1.3) - 523e3 * 3.4e-6, 1e-12);
    near(tv.tol.hys.min, 523e3 * 3.4e-6, 1e-9, 'the hysteresis does not depend on the threshold');
    near(tv.tol.hys.max, 523e3 * 3.4e-6, 1e-9);
    eq(tv.tol.corners, 2);
    eq(JSON.stringify(tv.tol.vH.atMin), '{"ref":-1}');
    eq(JSON.stringify(tv.tol.vH.atMax), '{"ref":1}');
    eq(tv.tol.tolR, 0);
    near(tv.vH, start(1.2), 1e-12, 'the nominal result is unchanged');
    // Resistors ±1 % as well: Vstart is highest with R1 high and R2 low. 2 resistors and the threshold = 8 corners.
    const all = hysteresis({ ...a, tolR: 0.01, tolV: 0.1 / 1.2 });
    eq(all.tol.corners, 8);
    near(all.tol.vH.max, 1.3 * (1 + (523 * 1.01) / (84.5 * 0.99)) - 523e3 * 1.01 * 1.2e-6, 1e-12);
    near(all.tol.vH.min, 1.1 * (1 + (523 * 0.99) / (84.5 * 1.01)) - 523e3 * 0.99 * 1.2e-6, 1e-12);
    eq(JSON.stringify(all.tol.vH.atMax), '{"r1":1,"r2":-1,"ref":1}');
    near(all.tol.hys.max, 523e3 * 1.01 * 3.4e-6, 1e-9);
    ok(all.tol.vH.min < tv.tol.vH.min && all.tol.vH.max > tv.tol.vH.max, 'more tolerance, wider range');
    // No tolerance given: no range. Zero is the same as not given.
    eq(hysteresis(a).tol, null);
    eq(hysteresis({ ...a, tolR: 0, tolV: 0 }).tol, null);

    // Every circuit: the corners bracket the nominal value, and no point inside the tolerance box lies outside them.
    const nets = [
      hysteresis({ ...tidu, tolR: 0.01, tolV: 0.02 }), hysteresis({ ...snoa, tolR: 0.05, tolV: 0.01 }), hysteresis({ ...sboa, tolR: 0.01, tolV: 0.005 }),
      hysteresis({ ...fixedRef, tolR: 0.01, tolV: 0.02 }), hysteresis({ ...fixedRef, out: 'od', vpu: 5, rpuOhm: 10e3, tolR: 0.02 }),
      hysteresis({ ...fixedPin, tolR: 0.01, tolV: 0.03 }), hysteresis({ ...tps, tolR: 0.01 }),
    ];
    eq(nets.map((r) => r.tol.corners).join(), '16,32,16,16,16,8,4');
    let seed = 12345;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed / 2147483648) * 2 - 1; };
    for (const r of nets) {
      const where = `${r.mode}/${r.ref ?? r.pin ?? r.out}`;
      for (const key of ['vH', 'vL']) {
        ok(r.tol[key].min < r[key] && r[key] < r.tol[key].max, `${where}: ${key} ${r.tol[key].min} < ${r[key]} < ${r.tol[key].max}`);
        // The corner named for an extreme gives that extreme.
        near(thresholds(cornerOf(r.net, r.tol[key].atMin, r.tol.tolR, r.tol.tolV))[key], r.tol[key].min, 1e-12, `${where}: corner of the lowest ${key}`);
        near(thresholds(cornerOf(r.net, r.tol[key].atMax, r.tol.tolR, r.tol.tolV))[key], r.tol[key].max, 1e-12, `${where}: corner of the highest ${key}`);
      }
      ok(r.tol.hys.min <= r.hys && r.hys <= r.tol.hys.max, `${where}: hysteresis`);
      for (let i = 0; i < 300; i++) {
        const inside = cornerOf(r.net, { r1: rnd(), r2: r.net.r2 === null ? 0 : rnd(), rf: r.net.rf === null ? 0 : rnd(), rPu: r.net.rPu ? rnd() : 0, ref: r.tol.tolV > 0 ? rnd() : 0 }, r.tol.tolR, r.tol.tolV);
        const t = thresholds(inside);
        ok(t.vH >= r.tol.vH.min * (1 - 1e-12) && t.vH <= r.tol.vH.max * (1 + 1e-12), `${where}: upper threshold ${t.vH} outside the corners`);
        ok(t.vL >= r.tol.vL.min * (1 - 1e-12) && t.vL <= r.tol.vL.max * (1 + 1e-12), `${where}: lower threshold ${t.vL} outside the corners`);
      }
    }
    // Inverting push-pull, by hand for the highest upper threshold: R1 low, R2 high, Rf low, Vref high.
    const t0 = nets[0];
    eq(JSON.stringify(t0.tol.vH.atMax), '{"r1":-1,"r2":1,"rf":-1,"ref":1}');
    near(t0.tol.vH.max, (5.1 / 99e3 + 5 / 570.24e3) / (1 / 99e3 + 1 / 101e3 + 1 / 570.24e3), 1e-12);
    // The pull-up resistor moves with the others, but only where it is in the path: the lower threshold (output low) does not see it.
    ok('rPu' in nets[1].tol.vH.atMax && !('rPu' in nets[1].tol.vL.atMax) && !('rPu' in nets[1].tol.vL.atMin), 'Rpu in the corner of VH only');
    eq(JSON.stringify(nets[2].tol.vL.atMin), '{"r1":1,"rf":-1,"rPu":-1,"ref":-1}');
    // A pin with fixed thresholds: both thresholds move together with the reference.
    near(nets[5].tol.vH.max / nets[5].tol.vL.max, 1.2 / 1.1, 1e-12);
    // The output levels stay nominal: with only the reference of the inverting circuit off by 2 %, the feedback term keeps its value.
    const onlyRef = hysteresis({ ...tidu, tolV: 0.02 });
    near(onlyRef.tol.vH.max, (5.1 / 100e3 + 5 / 576e3) / (2 / 100e3 + 1 / 576e3), 1e-12);
    eq(onlyRef.tol.corners, 2);
    // Out of range.
    for (const o of [{ tolR: 1 }, { tolR: -0.01 }, { tolV: 1.5 }, { tolV: NaN }, { tolR: Infinity }]) eq(err(hysteresis({ ...tidu, ...o })), 'hy_tol', JSON.stringify(o));
  }],

  ['hysteresis: tolerance of the pin currents of a pin with a hysteresis current', () => {
    // TPS54360 values on 523 kΩ / 84.5 kΩ. The datasheet gives the hysteresis current as 2.2 / 3.4 / 4.5 µA (min / typ / max): about ±35 %.
    const a = { ...tps, solve: 'analyze', r1Ohm: 523e3, r2Ohm: 84.5e3 };
    const [R1, R2, I1, IH] = [523e3, 84.5e3, 1.2e-6, 3.4e-6];
    // The two formulas, written out here: Vstart = VEN + R1·(VEN/R2 − I1), Vstop = Vstart − R1·IHYS.
    const start = (ven, r1, r2, i1) => ven + r1 * (ven / r2 - i1);
    const stop = (ven, r1, r2, i1, ih) => start(ven, r1, r2, i1) - r1 * ih;
    const nominal = hysteresis(a);

    // The currents alone, ±35 %: the start voltage sees I1 only, the hysteresis IHYS only, the stop voltage both.
    const ti = hysteresis({ ...a, tolI: 0.35 });
    eq(ti.tol.corners, 4, 'two currents, four corners');
    eq(`${ti.tol.tolR}/${ti.tol.tolV}/${ti.tol.tolI}`, '0/0/0.35');
    near(ti.tol.vH.min, start(1.2, R1, R2, I1 * 1.35), 1e-12);
    near(ti.tol.vH.max, start(1.2, R1, R2, I1 * 0.65), 1e-12);
    eq(JSON.stringify(ti.tol.vH.atMin), '{"i1":1}', 'more pull-up current, lower start; IHYS is not in it');
    eq(JSON.stringify(ti.tol.vH.atMax), '{"i1":-1}');
    near(ti.tol.hys.min, R1 * IH * 0.65, 1e-9);
    near(ti.tol.hys.max, R1 * IH * 1.35, 1e-9);
    eq(JSON.stringify(ti.tol.hys.atMin), '{"ihys":-1}', 'the hysteresis is R1·IHYS: I1 is not in it');
    eq(JSON.stringify(ti.tol.hys.atMax), '{"ihys":1}');
    near(ti.tol.vL.min, stop(1.2, R1, R2, I1 * 1.35, IH * 1.35), 1e-12);
    near(ti.tol.vL.max, stop(1.2, R1, R2, I1 * 0.65, IH * 0.65), 1e-12);
    eq(JSON.stringify(ti.tol.vL.atMin), '{"i1":1,"ihys":1}');
    eq(JSON.stringify(ti.tol.vL.atMax), '{"i1":-1,"ihys":-1}');
    // By hand: 523 kΩ·3.4 µA = 1.7782 V of hysteresis becomes 1.15583 V … 2.40057 V; the start voltage moves by 523 kΩ·0.42 µA = 0.21966 V each way.
    near(ti.tol.hys.min, 1.15583, 1e-6);
    near(ti.tol.hys.max, 2.40057, 1e-6);
    near(ti.tol.vH.max - nominal.vH, 0.21966, 1e-6);
    near(nominal.vH - ti.tol.vH.min, 0.21966, 1e-6);
    // The nominal result does not change, and this worst case carries no remark about typical currents.
    eq(`${ti.vH}/${ti.vL}/${ti.hys}`, `${nominal.vH}/${nominal.vL}/${nominal.hys}`);
    eq(ti.warnings.length, 0);

    // Zero or no current tolerance: everything as before; a worst case without it says that the currents are typical.
    eq(hysteresis({ ...a, tolI: 0 }).tol, null);
    eq(hysteresis({ ...a, tolI: undefined }).tol, null);
    eq(nominal.warnings.length, 0, 'no worst case, no remark');
    for (const o of [{ tolR: 0.01 }, { tolV: 0.05 }, { tolR: 0.01, tolV: 0.05 }]) {
      const without = hysteresis({ ...a, ...o });
      eq(JSON.stringify(hysteresis({ ...a, ...o, tolI: 0 })), JSON.stringify(without), `tolI = 0 with ${JSON.stringify(o)}`);
      eq(without.tol.tolI, 0);
      eq(without.warnings.join(), 'hy_tolINone', JSON.stringify(o));
      const withI = hysteresis({ ...a, ...o, tolI: 0.2 });
      eq(withI.warnings.length, 0, 'given: no remark');
      eq(withI.tol.corners, without.tol.corners * 4, 'two more dimensions');
      ok(withI.tol.vL.min < without.tol.vL.min && withI.tol.vL.max > without.tol.vL.max && withI.tol.hys.max > without.tol.hys.max, 'and a wider range');
    }

    // A pin without a pull-up current has one current to move, not two; the start voltage then has no spread from the currents.
    const z = hysteresis({ ...a, i1A: 0, tolI: 0.35 });
    eq(z.tol.corners, 2);
    eq(`${z.tol.vH.min}/${z.tol.vH.max}`, `${z.vH}/${z.vH}`);
    eq(JSON.stringify(z.tol.vH.atMin), '{}');
    eq(JSON.stringify(z.tol.vL.atMin), '{"ihys":1}');
    near(z.tol.hys.max, R1 * IH * 1.35, 1e-9);
    eq(hysteresis({ ...a, i1A: 0, tolR: 0.01, tolV: 0.05, tolI: 0.35 }).tol.corners, 16, 'R1, R2, VEN and IHYS');

    // Everything together: resistors 1 %, threshold 1.1 … 1.3 V (8.33 %), currents 35 %. 2 + 1 + 2 dimensions = 32 corners.
    const all = hysteresis({ ...a, tolR: 0.01, tolV: 0.1 / 1.2, tolI: 0.35 });
    eq(all.tol.corners, 32);
    // The extremes from the formulas over every combination of the five pairs of ends, without the engine's corners.
    const ends = (x, t) => [x * (1 - t), x * (1 + t)];
    const seen = { vH: [], vL: [], hys: [] };
    for (const ven of [1.1, 1.3]) {
      for (const r1 of ends(R1, 0.01)) {
        for (const r2 of ends(R2, 0.01)) {
          for (const i1 of ends(I1, 0.35)) {
            for (const ih of ends(IH, 0.35)) {
              seen.vH.push(start(ven, r1, r2, i1));
              seen.vL.push(stop(ven, r1, r2, i1, ih));
              seen.hys.push(r1 * ih);
            }
          }
        }
      }
    }
    eq(seen.vH.length, 32);
    for (const key of ['vH', 'vL', 'hys']) {
      near(all.tol[key].min, Math.min(...seen[key]), 1e-9, `lowest ${key}`);
      near(all.tol[key].max, Math.max(...seen[key]), 1e-9, `highest ${key}`);
    }
    // Which ends they are. Start, highest: VEN 1.3 V, R1 high, R2 low, I1 low = 1.3 + 528.23k·(1.3/83.655k − 0.78 µA) = 9.09668 V.
    near(all.tol.vH.max, start(1.3, R1 * 1.01, R2 * 0.99, I1 * 0.65), 1e-12);
    near(all.tol.vH.max, 9.09668, 1e-5);
    // Start, lowest: 1.1 + 517.77k·(1.1/85.345k − 1.62 µA) = 6.93468 V.
    near(all.tol.vH.min, start(1.1, R1 * 0.99, R2 * 1.01, I1 * 1.35), 1e-12);
    near(all.tol.vH.min, 6.93468, 1e-5);
    // Stop: the same ends with the hysteresis current low (highest: 9.09668 − 528.23k·2.21 µA = 7.92929 V) or high (lowest: 6.93468 − 517.77k·4.59 µA = 4.55811 V).
    near(all.tol.vL.max, stop(1.3, R1 * 1.01, R2 * 0.99, I1 * 0.65, IH * 0.65), 1e-12);
    near(all.tol.vL.max, 7.92929, 1e-5);
    near(all.tol.vL.min, stop(1.1, R1 * 0.99, R2 * 1.01, I1 * 1.35, IH * 1.35), 1e-12);
    near(all.tol.vL.min, 4.55811, 1e-5);
    // Hysteresis: R1·IHYS at both low ends and both high ends, 517.77k·2.21 µA = 1.14427 V and 528.23k·4.59 µA = 2.42458 V.
    near(all.tol.hys.min, R1 * 0.99 * IH * 0.65, 1e-9);
    near(all.tol.hys.min, 1.14427, 1e-5);
    near(all.tol.hys.max, R1 * 1.01 * IH * 1.35, 1e-9);
    near(all.tol.hys.max, 2.42458, 1e-5);
    eq(JSON.stringify(all.tol.vH.atMax), '{"r1":1,"r2":-1,"ref":1,"i1":-1}');
    eq(JSON.stringify(all.tol.vH.atMin), '{"r1":-1,"r2":1,"ref":-1,"i1":1}');
    eq(JSON.stringify(all.tol.vL.atMin), '{"r1":-1,"r2":1,"ref":-1,"i1":1,"ihys":1}');
    eq(JSON.stringify(all.tol.vL.atMax), '{"r1":1,"r2":-1,"ref":1,"i1":-1,"ihys":-1}');
    eq(JSON.stringify(all.tol.hys.atMax), '{"r1":1,"ihys":1}', 'neither R2, the threshold nor I1 is in the hysteresis');
    eq(JSON.stringify(all.tol.hys.atMin), '{"r1":-1,"ihys":-1}');
    // The corner named for an extreme gives it, and no point inside the box lies outside the corners.
    for (const key of ['vH', 'vL']) {
      near(thresholds(cornerOf(all.net, all.tol[key].atMin, 0.01, 0.1 / 1.2, 0.35))[key], all.tol[key].min, 1e-12, `corner of the lowest ${key}`);
      near(thresholds(cornerOf(all.net, all.tol[key].atMax, 0.01, 0.1 / 1.2, 0.35))[key], all.tol[key].max, 1e-12, `corner of the highest ${key}`);
    }
    let seed = 2468;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed / 2147483648) * 2 - 1; };
    for (let i = 0; i < 500; i++) {
      const t = thresholds(cornerOf(all.net, { r1: rnd(), r2: rnd(), ref: rnd(), i1: rnd(), ihys: rnd() }, 0.01, 0.1 / 1.2, 0.35));
      ok(t.vH >= all.tol.vH.min && t.vH <= all.tol.vH.max && t.vL >= all.tol.vL.min && t.vL <= all.tol.vL.max, `inside the corners: ${t.vH} / ${t.vL}`);
      ok(t.vH - t.vL >= all.tol.hys.min * (1 - 1e-12) && t.vH - t.vL <= all.tol.hys.max * (1 + 1e-12), `hysteresis inside the corners: ${t.vH - t.vL}`);
    }
    // A corner moves the currents only when the current tolerance is handed over.
    eq(cornerOf(all.net, { i1: 1, ihys: -1 }, 0.01, 0.05).ihys, IH);
    near(cornerOf(all.net, { i1: 1, ihys: -1 }, 0, 0, 0.35).i1, I1 * 1.35, 1e-12);
    near(cornerOf(all.net, { i1: 1, ihys: -1 }, 0, 0, 0.35).ihys, IH * 0.65, 1e-12);
    // The currents dominate: resistors and threshold alone move the hysteresis by ±1 %, with the currents it is −36 % … +36 %.
    const rv = hysteresis({ ...a, tolR: 0.01, tolV: 0.1 / 1.2 });
    near(rv.tol.hys.max / nominal.hys, 1.01, 1e-9);
    near(all.tol.hys.max / nominal.hys, 1.01 * 1.35, 1e-9);
    near(all.tol.hys.min / nominal.hys, 0.99 * 0.65, 1e-9);
    // The datasheet's larger divider, 887 kΩ and 121 kΩ: 3.0158 V of hysteresis becomes 1.94067 V … 4.11204 V.
    const big = hysteresis({ ...a, r1Ohm: 887e3, r2Ohm: 121e3, tolR: 0.01, tolV: 0.1 / 1.2, tolI: 0.35 });
    near(big.hys, 887e3 * IH, 1e-9);
    near(big.tol.hys.min, 1.94067, 1e-5);
    near(big.tol.hys.max, 4.11204, 1e-5);
    near(big.tol.vH.max, start(1.3, 887e3 * 1.01, 121e3 * 0.99, I1 * 0.65), 1e-12);
    near(big.tol.vL.min, stop(1.1, 887e3 * 0.99, 121e3 * 1.01, I1 * 1.35, IH * 1.35), 1e-12);
    // In design the corners are those of the standard values (511 kΩ here).
    near(hysteresis({ ...tps, tolI: 0.35 }).tol.hys.max, 511e3 * IH * 1.35, 1e-9);

    // A pin with fixed thresholds and the comparators have no pin currents: the value changes nothing there …
    eq(hysteresis({ ...fixedPin, tolI: 0.35 }).tol, null);
    eq(JSON.stringify(hysteresis({ ...fixedPin, tolR: 0.01, tolI: 0.35 })), JSON.stringify(hysteresis({ ...fixedPin, tolR: 0.01 })));
    eq(hysteresis({ ...tidu, tolI: 0.35 }).tol, null);
    eq(JSON.stringify(hysteresis({ ...tidu, tolR: 0.01, tolI: 0.35 })), JSON.stringify(hysteresis({ ...tidu, tolR: 0.01 })));
    ok(!hysteresis({ ...fixedPin, tolR: 0.01 }).warnings.includes('hy_tolINone') && !hysteresis({ ...tidu, tolR: 0.01 }).warnings.includes('hy_tolINone'), 'and no remark about it');
    // … but it still has to be a tolerance, like the other two.
    for (const o of [{ tolI: 1 }, { tolI: -0.1 }, { tolI: NaN }, { tolI: Infinity }, { tolI: 35 }]) {
      eq(err(hysteresis({ ...a, ...o })), 'hy_tol', JSON.stringify(o));
      eq(err(hysteresis({ ...tidu, ...o })), 'hy_tol', `inverting ${JSON.stringify(o)}`);
    }
    eq(err(hysteresis({ ...a, tolI: 0.99 })), 'ok');
  }],

  ['hysteresis: hints for a large pull-up or feedback resistor, and results that are no hysteresis', () => {
    eq(RPU_SHARE, 0.1);
    eq(RF_HIGH_OHM, 10e6);
    const a = { ...tidu, solve: 'analyze', out: 'od', vpu: 5, r1Ohm: 100e3, rfOhm: 1e6 };
    // 100 kΩ on 1 MΩ is exactly 10 %: no hint. 101 kΩ: the hint.
    eq(hysteresis({ ...a, rpuOhm: 100e3 }).warnings.length, 0);
    eq(hysteresis({ ...a, rpuOhm: 101e3 }).warnings.join(), 'hy_rpuBig');
    near(hysteresis({ ...a, rpuOhm: 101e3 }).rpuShare, 0.101, 1e-12);
    // 10 MΩ exactly: no hint; above it: the hint. A push-pull output has no pull-up to compare.
    eq(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 1e6, rfOhm: 10e6 }).warnings.length, 0);
    eq(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 1e6, rfOhm: 10.1e6 }).warnings.join(), 'hy_rfHigh');
    // In design the hints look at the standard values that will be fitted: 2.3 V / 2.7 V on R2 = 2 MΩ needs 11.5 MΩ.
    const big = hysteresis({ ...tidu, r2Ohm: 2e6 });
    eq(big.net.rf, 11.5e6);
    eq(big.warnings.join(), 'hy_rfHigh');
    // A UVLO divider has no feedback resistor: no such hints.
    eq(hysteresis({ ...fixedPin, r2Ohm: 20e6 }).warnings.length, 0);
    // An open-drain output whose low level reaches the node more strongly than its high level: no hysteresis.
    // Low: (0.2/100k + 1/100k)/(3/100k) = 0.4 V. High: (0.2/100k + 1.2/1.1M)/(2/100k + 1/1.1M) = 0.1478 V.
    const neg = hysteresis({ mode: 'inv', solve: 'analyze', out: 'od', vpu: 1.2, rpuOhm: 1e6, vol: 1, vref: 0.2, r1Ohm: 100e3, r2Ohm: 100e3, rfOhm: 100e3 });
    eq(neg.ok, true);
    near(neg.vL, 0.4, 1e-12);
    near(neg.vH, 0.147826, 1e-6);
    ok(neg.hys < 0 && neg.warnings.includes('hy_negHys'), 'no hysteresis is said so');
    // Non-inverting with too much feedback: VH = 1·1.5 = 1.5 V, VL = 1.5 − 5·0.5 = −1 V: it never comes back on a single supply.
    const latch = hysteresis({ mode: 'noninv', solve: 'analyze', ref: 'free', out: 'pp', voh: 5, vol: 0, vth: 1, r1Ohm: 100e3, rfOhm: 200e3 });
    near(latch.vH, 1.5, 1e-12);
    near(latch.vL, -1, 1e-12);
    eq(latch.warnings.join(), 'hy_latch');
    // Hysteresis-current pin with a large R1: 3 MΩ·3.4 µA = 10.2 V below a 4.8 V start.
    const never = hysteresis({ ...tps, solve: 'analyze', r1Ohm: 3e6, r2Ohm: 500e3 });
    near(never.vH, 1.2 + 3e6 * (1.2 / 500e3 - 1.2e-6), 1e-12);
    near(never.vL, never.vH - 10.2, 1e-12);
    eq(never.warnings.join(), 'hy_uvStop');
  }],

  ['hysteresis: pin voltage at the highest input voltage', () => {
    // Fixed thresholds: a plain divider. 42 V·100k/662k = 6.3444 V.
    const f = hysteresis({ ...fixedPin, vinMax: 42 });
    near(f.pinAtMax.vPin, (42 * 100) / 662, 1e-12);
    eq(f.pinAtMax.ok, null, 'no limit given: a value, not a verdict');
    eq(f.pinAtMax.vPinMax, null);
    eq(f.warnings.length, 0);
    eq(hysteresis({ ...fixedPin, vinMax: 42, vPinMax: 7 }).pinAtMax.ok, true);
    const over = hysteresis({ ...fixedPin, vinMax: 42, vPinMax: 6 });
    eq(over.pinAtMax.ok, false);
    eq(over.warnings.join(), 'hy_pinOver');
    // Hysteresis-current pin: the node equation with both currents (the pin is above its threshold there).
    // (60/523k + 1.2 µA + 3.4 µA)/(1/523k + 1/84.5k) = 119.3226 µA/13.74628 µS = 8.68031 V
    const i = hysteresis({ ...tps, solve: 'analyze', r1Ohm: 523e3, r2Ohm: 84.5e3, vinMax: 60, vPinMax: 8.4 });
    near(i.pinAtMax.vPin, 8.68031, 1e-6);
    near(i.pinAtMax.vPin, (60 / 523e3 + 4.6e-6) / (1 / 523e3 + 1 / 84.5e3), 1e-12);
    eq(i.pinAtMax.ok, false);
    // At the start voltage, with the pull-up current only, the pin is at its threshold: the same node equation.
    near((i.vH / 523e3 + 1.2e-6) / (1 / 523e3 + 1 / 84.5e3), 1.2, 1e-12);
    // In design the standard values are what the pin sees.
    near(hysteresis({ ...tps, vinMax: 60 }).pinAtMax.vPin, (60 / 511e3 + 4.6e-6) / (1 / 511e3 + 1 / 82.5e3), 1e-12);
    // Not given, or given for a comparator: nothing. A limit without an input voltage: nothing either.
    eq(hysteresis(tps).pinAtMax, null);
    eq(hysteresis({ ...tidu, vinMax: 60, vPinMax: 5 }).pinAtMax, null);
    eq(hysteresis({ ...tps, vPinMax: 8.4 }).pinAtMax, null);
    for (const o of [{ vinMax: 0 }, { vinMax: -5 }, { vinMax: NaN }, { vinMax: 60, vPinMax: 0 }, { vinMax: 60, vPinMax: Infinity }]) eq(err(hysteresis({ ...tps, ...o })), 'hy_positive', JSON.stringify(o));
  }],

  ['hysteresis: a request no network can meet is refused with its reason', () => {
    // Thresholds in the wrong order, in every circuit.
    for (const p of [tidu, snoa, sboa, fixedRef]) {
      eq(err(hysteresis({ ...p, vH: p.vL })), 'hy_order', `${p.mode}: equal`);
      eq(err(hysteresis({ ...p, vH: p.vL - 0.1 })), 'hy_order', `${p.mode}: reversed`);
    }
    eq(err(hysteresis({ ...tps, vStart: 6 })), 'hy_order');
    eq(err(hysteresis({ ...tps, vStop: 8 })), 'hy_order');
    // Output levels: high must be above low.
    eq(err(hysteresis({ ...tidu, vol: 5 })), 'hy_levels');
    eq(err(hysteresis({ ...snoa, vol: 3.5 })), 'hy_levels');
    eq(err(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 1e5, rfOhm: 1e6, vol: 6 })), 'hy_levels');
    // Inverting: the node cannot rise to the larger of reference and high level, nor stay above the reference with the output low.
    eq(err(hysteresis({ ...tidu, vH: 5 })), 'hy_vhHigh');
    eq(err(hysteresis({ ...tidu, vH: 6 })), 'hy_vhHigh');
    eq(err(hysteresis({ ...tidu, vref: 2, voh: 5, vH: 2.7, vL: 2.3 })), 'hy_vlHigh');
    eq(err(hysteresis({ ...tidu, vref: 2.3 })), 'hy_vlHigh');
    // Reference 2.5 V, thresholds 2.3 V / 2.7 V: the two node equations add up to 0 = 5·g2. No resistors do that.
    eq(err(hysteresis({ ...tidu, vref: 2.5 })), 'hy_noSolution');
    // … but 2.3 V / 2.6 V works, with the upper threshold above the reference: R1 = R2/46, Rf = R2/3.
    const above = hysteresis({ ...tidu, vref: 2.5, vH: 2.6 });
    near(above.exact.r1, 100e3 / 46, 1e-9);
    near(above.exact.rf, 100e3 / 3, 1e-9);
    // The same with a 10 kΩ pull-up has no real root; with 1 kΩ it has one.
    eq(err(hysteresis({ ...tidu, vref: 2.5, vH: 2.6, out: 'od', vpu: 5, rpuOhm: 10e3 })), 'hy_noSolution');
    eq(err(hysteresis({ ...tidu, vref: 2.5, vH: 2.6, out: 'od', vpu: 5, rpuOhm: 1e3 })), 'ok');
    // Non-inverting with a given reference: the rising threshold lies above it …
    eq(err(hysteresis({ ...fixedRef, vth: 2.7 })), 'hy_vhLow');
    eq(err(hysteresis({ ...fixedRef, vth: 3 })), 'hy_vhLow');
    // … and far enough above it: with Vth = 2.5 V the feedback for 0.4 V alone gives VH = 2.5·(1 + 100k/1.25M) = 2.7 V, R2 would be infinite.
    eq(err(hysteresis({ ...fixedRef, vth: 2.5 })), 'hy_r2Neg');
    eq(err(hysteresis({ ...fixedRef, vth: 2.6 })), 'hy_r2Neg');
    eq(err(hysteresis({ ...fixedRef, vth: 2.49 })), 'ok');
    // Without R2 any pair of thresholds can be made: the reference is free.
    for (const [vH, vL] of [[0.02, 0.01], [4.9, 0.1], [40, 30]]) eq(err(hysteresis({ ...sboa, vH, vL })), 'ok', `${vH}/${vL}`);
    // UVLO: the divider only scales down; the falling pin threshold is not above the rising one.
    eq(err(hysteresis({ ...fixedPin, vStart: 1.2 })), 'hy_startLow');
    eq(err(hysteresis({ ...fixedPin, vStart: 1 })), 'hy_startLow');
    eq(err(hysteresis({ ...fixedPin, venF: 1.3 })), 'hy_enOrder');
    eq(err(hysteresis({ ...fixedPin, solve: 'analyze', r1Ohm: 1e5, venF: 1.3 })), 'hy_enOrder');
    // Hysteresis-current pin: R2 = VEN/((Vstart − VEN)/R1 + I1) is not positive for a start voltage below VEN − R1·I1.
    eq(err(hysteresis({ ...tps, vStart: 0.5, vStop: 0.2 })), 'hy_uvR2'); // R1 = 88.2 kΩ, VEN − R1·I1 = 1.094 V
    eq(err(hysteresis({ ...tps, i1A: 0, vStart: 1.2, vStop: 1 })), 'hy_uvR2');
    eq(err(hysteresis({ ...tps, i1A: 0, vStart: 1.21, vStop: 1 })), 'ok');
    // Analysis: 10 MΩ ∥ 10 MΩ with 1.2 µA is 6 V on the pin with no input at all.
    eq(err(hysteresis({ ...tps, solve: 'analyze', r1Ohm: 10e6, r2Ohm: 10e6 })), 'hy_uvOn');
  }],

  ['hysteresis: invalid input is reported, not calculated', () => {
    eq(err(hysteresis(undefined)), 'hy_positive');
    eq(err(hysteresis({ ...tidu, mode: 'schmitt' })), 'hy_positive');
    eq(err(hysteresis({ ...tidu, solve: 'guess' })), 'hy_positive');
    eq(err(hysteresis({ ...tidu, out: 'tristate' })), 'hy_positive');
    eq(err(hysteresis({ ...sboa, ref: 'floating' })), 'hy_positive');
    eq(err(hysteresis({ ...tps, pin: 'latch' })), 'hy_positive');
    for (const o of [{ vref: 0 }, { vref: -5 }, { vref: NaN }, { voh: 0 }, { voh: undefined }, { vol: -0.1 }, { vH: NaN }, { vL: 0 }, { vL: -1 }, { r2Ohm: 0 }, { r2Ohm: -1e3 }, { r2Ohm: Infinity }, { r2Ohm: undefined }]) {
      eq(err(hysteresis({ ...tidu, ...o })), 'hy_positive', JSON.stringify(o));
    }
    for (const o of [{ r1Ohm: 0 }, { rfOhm: 0 }, { r1Ohm: NaN }, { rfOhm: -5 }, { r2Ohm: undefined }]) eq(err(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 1e5, rfOhm: 5e5, ...o })), 'hy_positive', JSON.stringify(o));
    for (const o of [{ vpu: 0 }, { rpuOhm: -1 }, { rpuOhm: NaN }, { rfOhm: 0 }]) eq(err(hysteresis({ ...sboa, ...o })), 'hy_positive', JSON.stringify(o));
    for (const o of [{ vth: 0 }, { vth: NaN }, { r1Ohm: 0 }]) eq(err(hysteresis({ ...fixedRef, ...o })), 'hy_positive', JSON.stringify(o));
    eq(err(hysteresis({ ...fixedRef, solve: 'analyze', rfOhm: 1e6 })), 'hy_positive', 'with R2 chosen, R2 is required');
    eq(err(hysteresis({ ...sboa, solve: 'analyze', vth: 1.5, r1Ohm: 1e5 })), 'ok', 'without R2 it is not');
    for (const o of [{ ven: 0 }, { ihysA: 0 }, { ihysA: -1e-6 }, { i1A: -1e-6 }, { vStart: NaN }, { vStop: 0 }]) eq(err(hysteresis({ ...tps, ...o })), 'hy_positive', JSON.stringify(o));
    for (const o of [{ venR: 0 }, { venF: NaN }, { vStart: 0 }, { r2Ohm: 0 }]) eq(err(hysteresis({ ...fixedPin, ...o })), 'hy_positive', JSON.stringify(o));
    // Fields of another circuit or direction are not looked at.
    eq(err(hysteresis({ ...tidu, vth: NaN, ven: NaN, vStart: -1, r1Ohm: NaN, rfOhm: NaN, vpu: NaN, rpuOhm: NaN })), 'ok');
    eq(err(hysteresis({ ...tps, out: 'nothing', voh: NaN, vH: NaN, vL: NaN, r1Ohm: NaN, r2Ohm: NaN })), 'ok');
    eq(err(hysteresis({ ...tidu, solve: 'analyze', r1Ohm: 1e5, rfOhm: 5e5, vH: NaN, vL: NaN })), 'ok');
  }],

  ['hysteresis: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 1e9, 1e30, 1e300, NaN, Infinity, -Infinity, undefined, null];
    const keys = ['voh', 'vpu', 'rpuOhm', 'vol', 'vref', 'vth', 'vH', 'vL', 'r1Ohm', 'r2Ohm', 'rfOhm', 'venR', 'venF', 'ven', 'i1A', 'ihysA', 'vStart', 'vStop', 'vinMax', 'vPinMax', 'tolR', 'tolV', 'tolI'];
    const base = { ...tidu, vpu: 5, rpuOhm: 10e3, vth: 1.2, r1Ohm: 100e3, rfOhm: 576e3, venR: 1.2, venF: 1.1, ven: 1.2, i1A: 1.2e-6, ihysA: 3.4e-6, vStart: 8, vStop: 6.25 };
    let good = 0;
    let bad = 0;
    for (const mode of MODES) {
      for (const solve of SOLVES) {
        for (const [out, ref, pin] of [['pp', 'free', 'fixed'], ['od', 'fixed', 'ihys']]) {
          const start = { ...base, mode, solve, out, ref, pin };
          eq(err(hysteresis(start)), 'ok', `${mode}/${solve}/${out}`);
          for (const k of keys) {
            for (const x of odd) {
              const r = hysteresis({ ...start, [k]: x });
              const where = `${mode}/${solve}/${out} ${k} = ${x}`;
              if (r.ok) {
                good++;
                ok(finiteAll(r), `${where}: a number is not finite`);
                ok(r.net.r1 > 0 && (r.net.r2 === null || r.net.r2 > 0) && (r.net.rf === null || r.net.rf > 0), `${where}: a resistor is not positive`);
                ok(Math.abs(r.hys - (r.vH - r.vL)) <= 1e-9 * Math.max(Math.abs(r.vH), Math.abs(r.vL)), `${where}: hysteresis`);
                ok(Array.isArray(r.warnings) && r.warnings.every((w) => typeof w === 'string'), `${where}: warnings`);
              } else {
                bad++;
                ok(Array.isArray(r.errors) && r.errors.length > 0 && r.errors.every((e) => typeof e === 'string'), `${where}: no error key`);
              }
            }
          }
        }
      }
    }
    ok(good > 1500 && bad > 400, `odd values are partly valid inputs, partly refused (${good} / ${bad})`);
  }],

  ['hysteresis page: every circuit, direction, output, option and example renders steps whose numbers give the result', () => {
    const levels = [{}, { out: 'od' }, { out: 'od', vpu: 3.3, rpu: '100k', vol: 0.1 }, { voh: 4.6, vol: 0.2 }];
    const sets = [];
    for (const lv of levels) {
      for (const solve of ['design', 'analyze']) {
        sets.push({ mode: 'inv', solve, ...lv }, { mode: 'inv', solve, vref: 3.3, vh: 2, vl: 1.5, r1: '82k', r2: '120k', rf: '1M', ...lv });
        for (const ref of ['free', 'fixed']) sets.push({ mode: 'noninv', solve, ref, ...lv }, { mode: 'noninv', solve, ref, vth: 0.8, vh: 3, vl: 2.5, r1: '220k', r2: '91k', rf: '3M3', ...lv });
      }
    }
    for (const solve of ['design', 'analyze']) {
      for (const ut of ['fixed', 'ihys']) {
        sets.push({ mode: 'uvlo', solve, ut }, { mode: 'uvlo', solve, ut, vinmax: 42 }, { mode: 'uvlo', solve, ut, vinmax: 60, vpinmax: 8.4, r1: '523k', r2: '84k5' },
          { mode: 'uvlo', solve, ut, i1: 0, ihys: 0.01, ihys_u: 'mA', vstart: 24, vstop: 20, venr: 2.5, venf: 2.3, r1: '1M', r2: '56k' });
      }
    }
    // Tolerances, the other series, and the examples of the sources.
    sets.push({ tolr: 1 }, { tolv: 2 }, { tolr: 1, tolv: 2, out: 'od' }, { solve: 'analyze', tolr: 5, tolv: 1 }, { mode: 'noninv', tolr: 1, tolv: 0.5 },
      { mode: 'noninv', ref: 'fixed', out: 'od', tolr: 1, tolv: 1 }, { mode: 'noninv', solve: 'analyze', ref: 'fixed', tolr: 0.1 }, { mode: 'uvlo', tolr: 1, tolv: 3 },
      { mode: 'uvlo', ut: 'ihys', tolr: 1, tolv: 8.33, vinmax: 60 }, { mode: 'uvlo', solve: 'analyze', ut: 'ihys', r1: '523k', r2: '84k5', tolv: 8.33 },
      // The pin currents with a tolerance of their own: alone, with the others, and with no pull-up current.
      { mode: 'uvlo', ut: 'ihys', toli: 35 }, { mode: 'uvlo', solve: 'analyze', ut: 'ihys', r1: '523k', r2: '84k5', tolr: 1, tolv: 8.33, toli: 35 },
      { mode: 'uvlo', solve: 'analyze', ut: 'ihys', r1: '887k', r2: '121k', i1: 0, tolr: 1, toli: 20 }, { mode: 'uvlo', ut: 'ihys', toli: 50, vinmax: 60, vpinmax: 8.4 },
      { ser: 'E12' }, { ser: 'E24', out: 'od' }, { ser: 'E48', mode: 'noninv' }, { ser: 'E192', mode: 'uvlo', ut: 'ihys' },
      // Negative intermediate values: an upper threshold above the reference, a reference above the pull-up, the smaller root.
      { out: 'od', vpu: 5, rpu: '1k', vref: 2.5, vh: 2.6 }, { mode: 'noninv', out: 'od', vpu: 1, rpu: '100k', vh: 3, vl: 0.2, rf: '1M' },
      { mode: 'noninv', ref: 'fixed', out: 'od', vpu: 10, rpu: '12k', vol: 6, vth: 2, vh: 1, vl: 0.9, r1: '600k' },
      ...fields.find((f) => f.key === 'ex').options.filter((o) => o.set).map((o) => o.set));
    const problems = [];
    let checked = 0;
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        const { r, html, steps } = show(set);
        if (!r.ok) { problems.push(`${where}: ${r.errors.join()}`); continue; }
        if (/NaN|undefined|Infinity/.test(plainText(html))) problems.push(`${where}: NaN/undefined in the result`);
        if (!html.includes('class="block steps"') || !html.includes('class="refs"')) problems.push(`${where}: no steps or sources`);
        if (!html.includes('class="hero-value"') || !html.includes('class="kv"') || !html.includes('class="checks"')) problems.push(`${where}: headline values, table or checks missing`);
        if (!html.includes('class="block origin"')) problems.push(`${where}: no derivation`);
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (/\{[a-zA-Z]+\}/.test(plainText(html.replace(/<math>[\s\S]*?<\/math>/g, ' ')))) problems.push(`${where}: an unfilled placeholder`);
        if (steps.length < 3) problems.push(`${where}: only ${steps.length} steps`);
        if (r.tol && steps.filter((x) => /^V_{[A-Za-z]+,(min|max)} =/.test(x.sym)).length !== 4) problems.push(`${where}: the four corners are not shown`);
        for (const s of steps) {
          if (!s.num || !s.res) continue;
          let calc;
          let shown;
          try { calc = evaluate(s.num); shown = evaluate(s.res); } catch (e) { problems.push(`${where}: cannot evaluate ${s.num} (${e.message})`); continue; }
          checked++;
          // Tighter than the general check: 0.5 %, and no power of ten apart.
          if (!agrees(calc, shown, 0.005) || (shown !== 0 && Math.abs(calc / shown - 1) > 0.005)) problems.push(`${where}: ${s.num} → ${calc}, shown ${s.res}`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    ok(checked > 900, `expected the steps to be evaluated, got ${checked}`);
  }],

  ['hysteresis page: the default is the TIDU020A example; headline values, examples and messages', () => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults: inverting, design, 2.3 V / 2.7 V from 5 V on R2 = 100 kΩ.
      const d = show();
      eq(`${d.r.mode}/${d.r.solve}/${d.r.out}`, 'inv/design/pp');
      near(d.r.exact.rf, 575e3, 1e-12);
      ok(d.html.includes('hero-value">100 <span class="u">kΩ</span>') && d.html.includes('hero-value">576 <span class="u">kΩ</span>'), 'standard values as heroes');
      ok(d.html.includes('E96 · exact value 575 kΩ') && d.html.includes('target 2.7 V') && d.html.includes('deviation'), 'exact value and deviation under them');
      ok(d.html.includes('With standard values (E96)') && d.html.includes('Exact values') && d.html.includes('2.6997 V') && d.html.includes('2.3003 V'), 'both blocks');
      ok(d.html.includes('100 kΩ (chosen)') && d.html.includes('576 kΩ (standard value)'), 'which resistor is whose');
      ok(!d.html.includes('class="msg warn"') && !d.html.includes('class="msg error"') && !d.html.includes('class="fail"'), 'no message');
      ok(d.html.includes('TIDU020A') && d.html.includes('SNOA997A') && d.html.includes('SBOA313A') && d.html.includes('TPS54360') && d.html.includes('SLVAE47A'), 'the five sources by name');
      // Analysis shows the thresholds and the hysteresis.
      const a = show({ solve: 'analyze' });
      ok(a.html.includes('hero-value">2.7 <span class="u">V</span>') && a.html.includes('hero-value">399.4 <span class="u">mV</span>'), 'thresholds as heroes');
      ok(a.html.includes('Threshold without feedback') && a.html.includes('25 µA') && !a.html.includes('Exact values'), 'analysis rows');
      // The examples reproduce their sources.
      const ex = Object.fromEntries(fields.find((f) => f.key === 'ex').options.map((o) => [o.value, o.set]));
      eq(Object.keys(ex).join(), 'none,tidu,snoa,sboa,tps,tpsa');
      near(show(ex.tidu).r.exact.rf, 575e3, 1e-12);
      const sn = show(ex.snoa);
      near(sn.r.exact.rf, 808883.3, 1e-6);
      near(sn.r.exact.r1, 112362.7, 1e-6);
      ok(sn.html.includes('808.883 kΩ') && sn.html.includes('112.363 kΩ') && sn.html.includes('A hint, not a limit'), 'SNOA997A numbers and the pull-up hint');
      const sb = show(ex.sboa);
      near(sb.r.exact.r1, 273189.9, 1e-6);
      ok(sb.html.includes('273.19 kΩ') && sb.html.includes('1.4957 V') && sb.html.includes('Reference voltage Vth'), 'SBOA313A numbers');
      const tp = show(ex.tps);
      near(tp.r.exact.r1, 514705.9, 1e-6);
      ok(tp.html.includes('514.706 kΩ') && tp.html.includes('83.2672 kΩ') && tp.html.includes('zener'), 'TPS54360 numbers and the standing note on the pin');
      // … and the two resistors the datasheet goes on with: 8.00 V and 6.22 V.
      const ta = show(ex.tpsa);
      eq(ta.r.solve, 'analyze');
      near(ta.r.vH, 7.99962, 1e-6);
      near(ta.r.vL, 6.22142, 1e-6);
      ok(ta.html.includes('hero-value">8 <span class="u">V</span>') && ta.html.includes('hero-value">6.221 <span class="u">V</span>'), 'start and stop as heroes');
      for (const set of Object.values(ex)) if (set) ok(['mode', 'solve', 'ser', 'tolr', 'tolv', 'toli'].every((k) => k in set), 'an example sets the direction and clears the options');
      // An example does not depend on what was entered before it.
      near(show({ tolr: 5, tolv: 5, ser: 'E12', out: 'od', vol: 1, ...ex.tidu }).r.net.rf, 576e3, 1e-12);
      eq(show({ tolr: 5, ...ex.tidu }).r.tol, null);
      // Units of the pin currents, SI input of the resistors, percent of the tolerances.
      near(show({ mode: 'uvlo', ut: 'ihys', ihys: 0.0034, ihys_u: 'mA', i1: 0.0012, i1_u: 'mA' }).r.exact.r1, 514705.9, 1e-6);
      near(show({ r2: '1M' }).r.exact.rf, 5.75e6, 1e-12);
      near(show({ r2: '4k7' }).r.net.r2, 4700, 1e-12);
      near(show({ tolr: 1, tolv: 2 }).r.tol.tolR, 0.01, 1e-12);
      near(show({ tolr: 1, tolv: 2 }).r.tol.tolV, 0.02, 1e-12);
      ok(show({ tolr: 1 }).html.includes('Worst case') && show({ tolr: 1 }).html.includes('worst case 2.6') && show({ tolr: 1 }).html.includes('8 corners'), 'tolerance block and the range under the heroes');
      ok(show({ tolr: 1, out: 'od' }).html.includes('Rpu −1%') && show({ tolr: 1 }).html.includes('R1 −1%'), 'the corner behind each extreme');
      // The tolerance of the pin currents: its corners are named like the others, in the steps and in the block.
      const tpsSet = { mode: 'uvlo', solve: 'analyze', ut: 'ihys', r1: '523k', r2: '84k5' };
      const cur = show({ ...tpsSet, tolr: 1, tolv: 8.33, toli: 35 });
      near(cur.r.tol.tolI, 0.35, 1e-12);
      eq(cur.r.tol.corners, 32);
      ok(cur.html.includes('(R1 +1%, R2 −1%, VEN +8.33%, I1 −35%)') && cur.html.includes('(R1 −1%, R2 +1%, VEN −8.33%, I1 +35%, IHYS +35%)'), 'the current corners in the step labels');
      ok(cur.html.includes('resistors ±1%, VEN ±8.33%, pin currents ±35%') && cur.html.includes('32 corners') && cur.html.includes('I1 and IHYS each at an end of theirs'), 'what was moved, and the note for this pin type');
      ok(cur.html.includes('6.935 V … 9.0964 V') && cur.html.includes('4.5584 V … 7.929 V') && cur.html.includes('1.1443 V … 2.4246 V'), 'the three ranges');
      ok(cur.html.includes('worst case 6.935 V … 9.096 V') && cur.html.includes('worst case 1.144 V … 2.425 V'), 'and under the headline values');
      ok(!cur.html.includes('taken at their typical values') && !cur.html.includes('class="msg warn"'), 'no remark when the tolerance is given');
      // Without it, a worst case says that the currents are typical; no worst case, no remark.
      const noCur = show({ ...tpsSet, tolr: 1 });
      eq(noCur.r.warnings.join(), 'hy_tolINone');
      ok(noCur.html.includes('class="msg warn"') && noCur.html.includes('The pin currents are taken at their typical values') && noCur.html.includes('2.2 / 3.4 / 4.5 µA'), 'the remark, as a warning');
      ok(noCur.html.includes('resistors ±1%, VEN none, pin currents none'), 'and in the block');
      ok(show({ ...tpsSet, tolv: 8.33 }).html.includes('taken at their typical values') && !show(tpsSet).html.includes('taken at their typical values'), 'with the threshold tolerance too; not without a worst case');
      ok(!show({ mode: 'uvlo', tolr: 1 }).html.includes('taken at their typical values') && !show({ tolr: 1 }).html.includes('pin currents'), 'not for a pin with fixed thresholds, not for a comparator');
      // The currents alone give a worst case as well.
      const only = show({ ...tpsSet, toli: 35 });
      eq(only.r.tol.corners, 4);
      ok(only.html.includes('Worst case') && only.html.includes('resistors none, VEN none, pin currents ±35%') && only.html.includes('1.1558 V … 2.4006 V'), 'currents only');
      // A value left in the field while it is hidden is not used.
      eq(show({ toli: 35 }).r.tol, null);
      eq(show({ mode: 'uvlo', toli: 35 }).r.tol, null);
      eq(show({ mode: 'uvlo', tolr: 1, toli: 35 }).r.tol.tolI, 0);
      eq(show({ mode: 'noninv', tolr: 1, toli: 99999 }).r.ok, true);
      ok(show({ mode: 'uvlo', ut: 'ihys' }).html.includes('goes into the tolerance fields'), 'the note under the steps says where the spread goes');
      // Messages.
      const pull = show({ out: 'od', rpu: '100k' });
      eq(pull.r.net.rf, 523e3); // exact 525.3 kΩ
      ok(pull.html.includes('19.1%') && pull.html.includes('A hint, not a limit') && pull.html.includes('class="warn"'), 'pull-up share as a hint and a caution row');
      ok(show({ r2: '2M' }).html.includes('above 10 MΩ'), 'large feedback resistor');
      ok(show({ mode: 'uvlo', venf: 1.2 }).html.includes('no hysteresis'), 'pin without hysteresis');
      ok(show({ mode: 'uvlo', vinmax: 60, vpinmax: 5 }).html.includes('class="fail"') && show({ mode: 'uvlo', vinmax: 60, vpinmax: 5 }).html.includes('Clamp the pin'), 'pin over its maximum');
      ok(show({ mode: 'uvlo', vinmax: 30, vpinmax: 7 }).html.includes('class="pass"') && show({ mode: 'uvlo', vinmax: 30 }).html.includes('class="na"'), 'pin check passes, or only a value');
      ok(show({ mode: 'uvlo' }).html.includes('cannot be chosen on its own') && show({ mode: 'uvlo' }).html.includes('follows from the pin thresholds'), 'the stop voltage of a fixed pin');
      ok(show({ mode: 'noninv', solve: 'analyze', vth: 1, r1: '100k', rf: '200k' }).html.includes('it latches'), 'latch');
      ok(show({ out: 'od' }).html.includes('The larger root') && !show({ out: 'od' }).html.includes('The smaller root'), 'which root, as a rule');
      ok(show({ mode: 'noninv', ref: 'fixed', out: 'od', vpu: 10, rpu: '12k', vol: 6, vth: 2, vh: 1, vl: 0.9, r1: '600k' }).html.includes('The smaller root'), 'which root, in the odd case');
      const bad = show({ vh: 2 });
      eq(bad.r.ok, false);
      ok(bad.html.includes('class="msg error"') && bad.html.includes('hysteresis cannot be negative') && bad.svg.includes('<svg'), 'error message and drawing');
      ok(show({ vh: 5.5 }).html.includes('cannot make the upper threshold'), 'upper threshold too high');
      ok(show({ vref: 2 }).html.includes('cannot make the lower threshold'), 'lower threshold above the reference');
      ok(show({ mode: 'noninv', ref: 'fixed', vth: 2.5 }).html.includes('R2 would not be positive'), 'no R2');
      ok(show({ mode: 'uvlo', vstart: 1 }).html.includes('only scales the input voltage down'), 'start below the pin threshold');
      ok(show({ mode: 'uvlo', ut: 'ihys', vstart: 5 }).html.includes('hysteresis cannot be negative'), 'start below stop');
      ok(show({ vol: 6 }).html.includes('must be above its low level'), 'levels');
    } finally {
      setLang(before);
    }
  }],

  ['hysteresis page: the URL parameters are the field keys, and a link opens the calculation it describes', () => {
    // The parameters lesson links are written with.
    const want = ['mode', 'solve', 'out', 'voh', 'vpu', 'rpu', 'vol', 'vref', 'vth', 'ref', 'vh', 'vl', 'r1', 'r2', 'rf', 'ut', 'venr', 'venf', 'ven', 'i1', 'ihys', 'vstart', 'vstop', 'vinmax', 'vpinmax', 'ser', 'tolr', 'tolv', 'toli'];
    const keys = fields.map((f) => f.key);
    eq(want.filter((k) => !keys.includes(k)).join(), '', 'missing');
    eq(keys.filter((k) => !want.includes(k)).join(), 'ex', 'the only extra field is the example list');
    const opts = (k) => fields.find((f) => f.key === k).options.map((o) => o.value).join();
    eq(`${opts('mode')}|${opts('solve')}|${opts('out')}|${opts('ref')}|${opts('ut')}`, 'inv,noninv,uvlo|design,analyze|pp,od|free,fixed|fixed,ihys');
    eq(opts('ser'), 'E12,E24,E48,E96,E192');
    const dflt = (k) => String(fields.find((f) => f.key === k).default);
    eq(`${dflt('mode')}/${dflt('solve')}/${dflt('out')}/${dflt('ref')}/${dflt('ut')}/${dflt('ser')}`, 'inv/design/pp/free/fixed/E96');
    eq(`${dflt('tolr')}|${dflt('tolv')}|${dflt('toli')}|${dflt('vinmax')}|${dflt('vpinmax')}`, '||||', 'optional fields start empty');
    // Units: volts, ohms with SI prefixes, µA or mA, percent.
    for (const k of ['voh', 'vpu', 'vol', 'vref', 'vth', 'vh', 'vl', 'venr', 'venf', 'ven', 'vstart', 'vstop', 'vinmax', 'vpinmax']) eq(fields.find((f) => f.key === k).units.join(), 'V', k);
    for (const k of ['rpu', 'r1', 'r2', 'rf']) { const f = fields.find((x) => x.key === k); eq(`${f.units.join()}/${f.si}`, 'ohm/true', k); }
    for (const k of ['i1', 'ihys']) eq(fields.find((f) => f.key === k).units.join(), 'uA,mA', k);
    for (const k of ['tolr', 'tolv', 'toli']) { const f = fields.find((x) => x.key === k); eq(`${f.units.join()}/${f.max}/${f.optional}/${f.valid}`, `pct/${k === 'toli' ? 90 : 50}/true/nonneg`, k); }
    // The tolerance of the pin currents is asked for only where there are pin currents.
    const toli = fields.find((f) => f.key === 'toli');
    eq([{ mode: 'uvlo', ut: 'ihys' }, { mode: 'uvlo', ut: 'ihys', solve: 'analyze' }, { mode: 'uvlo', ut: 'fixed' }, { mode: 'inv', ut: 'ihys' }, { mode: 'noninv', ut: 'ihys' }].map((v) => toli.show(v)).join(),
      'true,true,false,false,false', 'shown for a UVLO pin with a hysteresis current only');
    ok(['tolr', 'tolv'].every((k) => !fields.find((f) => f.key === k).show), 'the other two tolerances are always shown');

    const before = getLang();
    setLang('en');
    try {
      const open = (query) => {
        const out = renderStatic(page, query);
        const got = Object.fromEntries(out.inputs.map((x) => [x.key, `${x.value}${x.unit ? ` ${x.unit}` : ''}`]));
        return { ...out, got, text: plainText(out.resultHtml) };
      };
      // No parameters: the TIDU020A example.
      const none = open('');
      eq(none.ok, true);
      eq(`${none.got.vref}|${none.got.vh}|${none.got.vl}|${none.got.r2}|${none.got.voh}|${none.got.vol}`, '5 V|2.7 V|2.3 V|100k Ω|5 V|0 V');
      ok(!('r1' in none.got) && !('rf' in none.got) && !('vth' in none.got) && !('vpu' in none.got) && !('ven' in none.got), 'fields of other circuits are not shown');
      ok(none.text.includes('576 kΩ') && none.text.includes('575 kΩ'), 'result of the default');
      // One link per source example.
      const snoaLink = open('mode=inv&solve=design&out=od&vpu=3&rpu=100k&vol=0&vref=3&vh=2.5&vl=2.2&r2=500k');
      eq(snoaLink.ok, true);
      eq(`${snoaLink.got.vpu}|${snoaLink.got.rpu}|${snoaLink.got.vref}|${snoaLink.got.r2}`, '3 V|100k Ω|3 V|500k Ω');
      ok(snoaLink.text.includes('808.883 kΩ') && snoaLink.text.includes('112.363 kΩ'), 'SNOA997A by link');
      const sboaLink = open('mode=noninv&solve=design&ref=free&out=od&vpu=3&rpu=100k&vol=0&vh=1.7&vl=1.3&rf=2M');
      eq(sboaLink.ok, true);
      ok(sboaLink.text.includes('273.19 kΩ') && sboaLink.text.includes('1.4957 V'), 'SBOA313A by link');
      ok(!('r2' in sboaLink.got) && !('r1' in sboaLink.got) && sboaLink.got.rf === '2M Ω', 'only the chosen resistor is asked for');
      const tpsLink = open('mode=uvlo&solve=design&ut=ihys&ven=1.2&i1=1.2&i1_u=uA&ihys=3.4&ihys_u=uA&vstart=8&vstop=6.25');
      eq(tpsLink.ok, true);
      ok(tpsLink.text.includes('514.706 kΩ') && tpsLink.text.includes('83.2672 kΩ'), 'TPS54360 design by link');
      const tpsCheck = open('mode=uvlo&solve=analyze&ut=ihys&ven=1.2&i1=1.2&ihys=3.4&r1=523k&r2=84k5&vinmax=60&vpinmax=8.4&tolv=8.33');
      eq(tpsCheck.ok, true);
      eq(`${tpsCheck.got.r1}|${tpsCheck.got.r2}|${tpsCheck.got.vinmax}|${tpsCheck.got.vpinmax}|${tpsCheck.got.tolv}`, '523k Ω|84k5 Ω|60 V|8.4 V|8.33 %');
      ok(tpsCheck.text.includes('7.9996 V') && tpsCheck.text.includes('6.2214 V') && tpsCheck.text.includes('8.68 V'), 'TPS54360 analysis by link');
      // Currents in mA, a series, tolerances, a reference with R2.
      const other = open('mode=noninv&solve=design&ref=fixed&vth=1.2&vh=2.7&vl=2.3&r1=100k&ser=E24&tolr=1&tolv=2');
      eq(other.ok, true);
      eq(`${other.got.ser}|${other.got.tolr}|${other.got.vth}|${other.got.r1}`, `E24 (±5%)|1 %|1.2 V|100k Ω`);
      // The tolerance of the pin currents by link, on the datasheet's 887 kΩ / 121 kΩ: 8.9323 V and 5.9165 V nominal.
      const curLink = open('mode=uvlo&solve=analyze&ut=ihys&ven=1.2&i1=1.2&ihys=3.4&r1=887k&r2=121k&tolr=1&tolv=8.33&toli=35');
      eq(curLink.ok, true);
      eq(`${curLink.got.r1}|${curLink.got.r2}|${curLink.got.tolr}|${curLink.got.tolv}|${curLink.got.toli}`, '887k Ω|121k Ω|1 %|8.33 %|35 %');
      ok(curLink.text.includes('8.9323 V') && curLink.text.includes('5.9165 V') && curLink.text.includes('3.0158 V'), 'nominal values');
      ok(curLink.text.includes('7.5817 V … 10.323 V') && curLink.text.includes('3.5511 V … 8.3433 V') && curLink.text.includes('1.9407 V … 4.112 V'), 'the worst case with the currents');
      ok(curLink.text.includes('pin currents ±35%') && !curLink.text.includes('taken at their typical values'), 'named, and no remark');
      eq(open('mode=uvlo&solve=analyze&ut=ihys&r1=887k&r2=121k&tolr=1&tolv=8.33&toli=35&toli_u=pct').text.includes('1.9407 V … 4.112 V'), true, 'with its unit spelled out');
      // Without it the same link shows the narrow range and the remark.
      const noCurLink = open('mode=uvlo&solve=analyze&ut=ihys&r1=887k&r2=121k&tolr=1&tolv=8.33');
      ok(!('toli' in noCurLink.got) && noCurLink.text.includes('2.9856 V … 3.046 V') && noCurLink.text.includes('taken at their typical values'), 'typical currents');
      // The field is neither shown nor used for the other pin type and the comparators, whatever the link carries.
      const hidden = open('mode=uvlo&ut=fixed&tolr=1&toli=35');
      ok(hidden.ok && !('toli' in hidden.got) && !hidden.text.includes('pin currents'), 'fixed thresholds');
      eq(open('mode=inv&toli=80').ok, true, 'hidden: not validated');
      eq(open('mode=uvlo&ut=ihys&toli=52').ok, true, 'shown: the TPS54360 pull-up current spread (−52 %) is accepted');
      eq(open('mode=uvlo&ut=ihys&toli=95').ok, false, 'shown: above the field limit');
      eq(open('mode=uvlo&ut=ihys&toli=-5').ok, false, 'shown: negative');
      near(page.compute(...Object.values(inputs({ mode: 'uvlo', ut: 'ihys', i1: 0.0012, i1_u: 'mA' }))).net.i1, 1.2e-6, 1e-12);
      eq(open('mode=uvlo&ut=ihys&i1=0.0012&i1_u=mA&ihys=0.0034&ihys_u=mA').text.includes('514.706 kΩ'), true, 'mA');
      // A value that is not an option falls back to the default; an invalid number is an invalid input, not a wrong result.
      eq(open('mode=schmitt&out=tristate').ok, true);
      const broken = open('vh=abc');
      eq(broken.ok, false);
      ok(broken.inputs.find((x) => x.key === 'vh').error.length > 0, 'the field carries its error');
      eq(open('tolr=80').ok, false, 'a tolerance above the field limit');
      eq(open('vol=-1').ok, false, 'a negative low level');
    } finally {
      setLang(before);
    }
  }],

  ['hysteresis page: the drawing shows the circuit with its values and stays clean for extreme or invalid inputs', () => {
    const sets = [
      {}, { solve: 'analyze' }, { out: 'od' }, { out: 'od', solve: 'analyze', rpu: '4M7' }, { mode: 'noninv' }, { mode: 'noninv', ref: 'fixed' }, { mode: 'noninv', out: 'od' },
      { mode: 'noninv', out: 'od', ref: 'fixed', solve: 'analyze' }, { mode: 'uvlo' }, { mode: 'uvlo', ut: 'ihys' }, { mode: 'uvlo', ut: 'ihys', solve: 'analyze', r1: '523k', r2: '84k5' },
      { r2: '1e12' }, { r2: '1e-6' }, { vh: 4.999999, vl: 1e-9 }, { solve: 'analyze', r1: '1e-9', rf: '1e15' }, { mode: 'noninv', rf: '1e15', vh: 1e6, vl: 1e-6 },
      { mode: 'noninv', solve: 'analyze', vth: 1, r1: '100k', rf: '200k' }, { mode: 'uvlo', solve: 'analyze', ut: 'ihys', r1: '3M', r2: '500k' }, { mode: 'uvlo', vstart: 1e9 },
      { mode: 'uvlo', ut: 'ihys', i1: 0, ihys: 1e-9 }, { tolr: 50, tolv: 50 },
      // Invalid input: the drawing falls back to the names of the parts.
      { vh: 2 }, { vh: '' }, { vh: 'abc' }, { r2: 0 }, { vref: -1 }, { vol: 9 }, { out: 'od', rpu: '' }, { mode: 'noninv', rf: '' }, { mode: 'noninv', ref: 'fixed', vth: 9 },
      { mode: 'uvlo', vstart: 0.5 }, { mode: 'uvlo', ut: 'ihys', ihys: 0 }, { mode: 'uvlo', ut: 'ihys', vstart: '' }, { mode: 'uvlo', solve: 'analyze', r1: '' },
    ];
    const problems = [];
    const counts = new Map();
    inBothLanguages((lang) => {
      for (const set of sets) {
        const id = JSON.stringify(set);
        let out;
        try { out = show(set); } catch (e) { problems.push(`${lang} ${id} threw ${e.message}`); continue; }
        if (!out.svg?.includes('<svg')) { problems.push(`${lang} ${id} drew nothing`); continue; }
        for (const p of svgProblems(out.svg)) problems.push(`${lang} ${id}: ${p}`);
        const count = geometryCount(out.svg);
        if (counts.has(id) && counts.get(id) !== count) problems.push(`${id}: geometry differs between TR and EN`);
        counts.set(id, count);
        if ((out.svg.match(/<polyline class="wave"/g) ?? []).length !== 2) problems.push(`${lang} ${id}: the hysteresis loop is two lines`);
        if (out.r.ok && !/class="val"[^>]*>[^<]* = /.test(out.svg)) problems.push(`${lang} ${id}: a valid result shows its values`);
        if (!out.r.ok && /class="val"/.test(out.svg)) problems.push(`${lang} ${id}: an invalid result shows no values`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    const before = getLang();
    setLang('en');
    try {
      // Inverting, design: the standard values, reference and levels, and the thresholds they give.
      const inv = show().svg;
      for (const s of ['>R1<', '>R2<', '>Rf<', '>100 kΩ<', '>576 kΩ<', '>Vref = 5 V<', '>VOH = 5 V<', '>VOL = 0 V<', '>Vin<', '>Vout<', '>VH = 2.7 V · VL = 2.3 V<', '>ΔV = 399.4 mV<']) ok(inv.includes(s), `inverting: ${s}`);
      ok(!inv.includes('Rpu') && show({ out: 'od' }).svg.includes('>Rpu<') && show({ out: 'od' }).svg.includes('>Vpu = 5 V<') && !show({ out: 'od' }).svg.includes('VOH'), 'the pull-up only for an open-drain output');
      // Non-inverting: R2 only with the divider, the reference with its calculated value.
      const non = show({ mode: 'noninv' }).svg;
      ok(non.includes('>Vth = 2.5 V<') && non.includes('>46.4 kΩ<') && !non.includes('>R2<'), 'non-inverting without R2');
      ok(show({ mode: 'noninv', ref: 'fixed' }).svg.includes('>R2<') && show({ mode: 'noninv', ref: 'fixed' }).svg.includes('>84.5 kΩ<'), 'with R2');
      // UVLO: the pin with its thresholds or its currents.
      const uv = show({ mode: 'uvlo' }).svg;
      ok(uv.includes('>VIN<') && uv.includes('EN / UVLO') && uv.includes('1.2 V ↑ · 1.1 V ↓') && uv.includes('Vstart = 7.944 V') && !uv.includes('IHYS'), 'pin with fixed thresholds');
      const ih = show({ mode: 'uvlo', ut: 'ihys' }).svg;
      ok(ih.includes('VEN = 1.2 V') && ih.includes('I1 = 1.2 µA · IHYS = 3.4 µA') && ih.includes('>511 kΩ<') && ih.includes('>82.5 kΩ<'), 'pin with a hysteresis current');
      // The loop is drawn the right way round: an inverting comparator is high on the left, the others on the right.
      const first = (svgText) => svgText.match(/<polyline class="wave" points="([^"]*)"/)[1].split(' ').map((p) => p.split(',').map(Number));
      ok(first(inv)[0][1] < first(inv)[3][1], 'inverting: high at low input');
      ok(first(non)[0][1] > first(non)[3][1] && first(uv)[0][1] > first(uv)[3][1], 'non-inverting and UVLO: high at high input');
      ok(inv.includes(page.strings.en.hy_dgInv) && non.includes(page.strings.en.hy_dgNoninv) && uv.includes(page.strings.en.hy_dgUvlo), 'described for a screen reader');
    } finally {
      setLang(before);
    }
  }],

  ['hysteresis page: Turkish and English strings match, and every key the page uses exists', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(hy_|ok_hy_|warn_hy_|err_hy_)/.test(k)), 'all keys carry the hy_ prefix, so no other page is overwritten');
    // The same placeholders in both languages.
    const holes = (s) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join();
    eq(tr.filter((k) => holes(page.strings.tr[k]) !== holes(page.strings.en[k])).join(), '', 'placeholders differ');
    // Every message key the engine can return has a text.
    for (const k of ['hy_positive', 'hy_levels', 'hy_order', 'hy_vhHigh', 'hy_vlHigh', 'hy_noSolution', 'hy_vhLow', 'hy_r2Neg', 'hy_enOrder', 'hy_startLow', 'hy_uvR2', 'hy_uvOn', 'hy_tol', 'hy_range']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['hy_negHys', 'hy_latch', 'hy_rpuBig', 'hy_rfHigh', 'hy_uvNoHys', 'hy_uvStop', 'hy_pinOver', 'hy_tolINone']) ok(en.has(`warn_${k}`), `warn_${k}`);
    // Labels, hints and info texts of the form, for every circuit (labels may depend on it).
    for (const mode of MODES) {
      for (const s of page.sections) {
        ok(s.title === 'sectionSetup' || en.has(s.title), `section ${s.title}`);
        for (const f of s.fields) {
          const label = typeof f.label === 'function' ? f.label({ mode }) : f.label;
          for (const k of [label, f.hint, f.info, ...(f.options ?? []).filter((o) => !o.raw).map((o) => o.label)]) ok(k === undefined || en.has(k), `${f.key}: ${k}`);
        }
      }
    }
    // Field keys are unique and short (they become URL parameters); option values are plain ASCII.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[a-z0-9]{1,7}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => /^[A-Za-z0-9]+$/.test(o.value))), 'option values');
    // The plot outputs and the sources.
    for (const o of page.plot.y) ok(en.has(o.label), `plot label ${o.label}`);
    // The limits named in the texts are the ones the engine uses.
    ok(page.strings.en.hy_exTidu.includes('2.3 V') && page.strings.tr.hy_exTidu.includes('2,3 V'), 'decimal comma in the Turkish example names');
    // No untranslated key and no unfilled placeholder shows up in a rendered result or drawing.
    inBothLanguages((lang) => {
      for (const set of [
        {}, { solve: 'analyze', out: 'od', rpu: '100k', tolr: 1, tolv: 1 }, { mode: 'noninv', out: 'od', tolr: 1 }, { mode: 'noninv', ref: 'fixed', solve: 'analyze', tolv: 2 },
        { mode: 'noninv', solve: 'analyze', vth: 1, r1: '100k', rf: '20M' }, { mode: 'uvlo', venf: 1.2, vinmax: 60, vpinmax: 5, tolr: 1 }, { mode: 'uvlo', ut: 'ihys', vinmax: 60, tolv: 8.33 },
        { mode: 'uvlo', solve: 'analyze', ut: 'ihys', r1: '3M', r2: '500k' }, { vh: 1 }, { vref: 2 }, { mode: 'uvlo', vstart: 0.1 }, { tolr: 80 },
        { mode: 'uvlo', ut: 'ihys', tolr: 1 }, { mode: 'uvlo', solve: 'analyze', ut: 'ihys', tolv: 8.33, toli: 35 }, { mode: 'uvlo', ut: 'ihys', toli: 35 },
      ]) {
        const { html, svg } = show(set);
        const shown = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?hy_[A-Za-z0-9]+/.test(shown), `${lang} ${JSON.stringify(set)}: an untranslated key is shown (${shown.match(/\b(ok_|warn_|err_)?hy_[A-Za-z0-9]+/)?.[0]})`);
        ok(!/\{[a-z]+\}/.test(plainText(html.replace(/<math>[\s\S]*?<\/math>/g, ' '))), `${lang} ${JSON.stringify(set)}: an unfilled placeholder`);
      }
      // The remark about typical pin currents and the field it points to, in both languages.
      const remark = show({ mode: 'uvlo', ut: 'ihys', tolr: 1 }).html;
      ok(remark.includes(lang === 'tr' ? 'Pin akımları tipik değerlerinde alındı' : 'The pin currents are taken at their typical values'), `${lang}: remark`);
      ok(remark.includes(lang === 'tr' ? '2,2 / 3,4 / 4,5 µA' : '2.2 / 3.4 / 4.5 µA'), `${lang}: the datasheet range in the remark`);
      ok(page.strings[lang].hy_toli === (lang === 'tr' ? 'Pin akımlarının toleransı' : 'Tolerance of the pin currents'), `${lang}: field label`);
      ok(page.strings[lang].hy_toliInfo.includes(lang === 'tr' ? '2,2 / 3,4 / 4,5 µA' : '2.2 / 3.4 / 4.5 µA'), `${lang}: field info`);
      // Turkish numbers carry a decimal comma, also in the drawing; English ones a point.
      const d = show({ solve: 'analyze' });
      ok(d.html.includes(lang === 'tr' ? '399,4' : '399.4') && d.svg.includes(lang === 'tr' ? '399,4 mV' : '399.4 mV'), `${lang}: number format`);
    });
  }],
];
