// CAN bit timing (src/engine/canbit.js, src/pages/canbit.js).
// Expected values are the numbers of the documents the page cites, with the
// arithmetic in the comments: the two worked examples of NXP AN1798 and the
// conditions, the limiting case and the register formulas of the Bosch paper
// "The Configuration of the CAN Bit Timing". Independent checks: the split
// with the largest tolerance is found again by trying every split, the
// segments for a target sample point are worked out here in whole numbers,
// and the ranking is rebuilt from its rules.

import { near, eq, ok } from '../assert.js';
import {
  canbit, tolerance, propagation, segmentsForTolerance, segmentsForSample, registers, ranking, roundUp,
  NBT_MIN, NBT_MAX, SEG_MAX, SJW_MAX, IPT_VALUES, MODES, SEGS, PROP_MAX, CABLE_DELAY, REG_MAX, DF_MAX,
} from '../../src/engine/canbit.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { stepsTrace, parseNumber, renderStatic } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/canbit.js';

registerStrings(page.strings);

// The bus of the two examples of NXP AN1798: 5 ns/m, transmitter plus receiver delay 150 ns.
const AN = { tCable: 5e-9, tNode: 150e-9 };
/** NXP AN1798, example 1: 1 Mbit/s, 20 m, 8 MHz. */
const EX1 = { fHz: 8e6, rate: 1e6, lenM: 20, ...AN };
/** NXP AN1798, example 2: 125 kbit/s, 50 m, 8 MHz. */
const EX2 = { fHz: 8e6, rate: 125e3, lenM: 50, ...AN };
/** Bosch, section 4: Prop_Seg = 1, Phase_Seg1 = Phase_Seg2 = SJW = 4; 125 kbit/s and 40 m. 10 MHz gives 10 quanta of 800 ns. */
const BOSCH = { fHz: 10e6, rate: 125e3, lenM: 40, ...AN };

const err = (r) => (r.ok ? 'ok' : r.errors.join());
const segs = (x) => (x.prop === null ? '-' : `${x.prop}/${x.ps1}/${x.ps2}/${x.sjw}`);
const rowOf = (r, nbt) => r.rows.find((x) => x.nbt === nbt);
const reasons = (r) => r.rows.map((x) => `${x.nbt}:${x.reason ?? 'ok'}`).join(' ');

/** True when no number anywhere in the result is NaN or infinite. */
function finiteAll(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(finiteAll);
  return true;
}

// ---- Independent references ----

/** The two conditions of the Bosch paper, written out here once more. */
const cond1 = (nbt, ps1, ps2) => Math.min(ps1, ps2) / (2 * (13 * nbt - ps2));
const cond2 = (nbt, sjw) => sjw / (20 * nbt);
/** The value the paper gives as the largest possible tolerance: Prop_Seg = 1, Phase_Seg1 = Phase_Seg2 = SJW = 4 at 10 quanta. */
const CAP = 4 / (2 * (13 * 10 - 4));

/**
 * Every split of the NBT − 1 quanta inside the ranges, with a Prop_Seg of at least `need` and a Phase_Seg2 of at
 * least IPT. `both` is the smaller of the two conditions, df the same with the upper limit of the paper.
 * Segment limits: 'sep', Prop_Seg and Phase_Seg1 up to 8 tq each; 'sum', Phase_Seg1 up to 8 tq and Prop_Seg +
 * Phase_Seg1 up to 16 tq, which leaves a Prop_Seg of up to 15 tq.
 */
function allSplits(nbt, need, ipt, seg = 'sep') {
  const out = [];
  for (let prop = 1; prop <= (seg === 'sum' ? 15 : 8); prop++) {
    for (let ps1 = 1; ps1 <= 8; ps1++) {
      const ps2 = nbt - 1 - prop - ps1;
      if (prop < need || prop + ps1 > 16 || ps2 < 1 || ps2 < ipt || ps2 > 8) continue;
      const sjw = Math.min(4, ps1, ps2);
      const both = Math.min(cond1(nbt, ps1, ps2), cond2(nbt, sjw));
      out.push({ prop, ps1, ps2, sjw, both, df: Math.min(both, CAP) });
    }
  }
  return out;
}

/**
 * The ranking, rebuilt from its rules: the entries that are valid; an exact bit rate first; with a target sample
 * point the smaller distance to it (compared in steps of 10⁻¹², so that rounding noise is no distance); the larger
 * usable tolerance; the larger NBT.
 */
function rankRef(rows, target = null) {
  const dist = (x) => (target === null ? 0 : Math.round(Math.abs(x.sp - target) * 1e12));
  const before = (a, b) => {
    if (a.exact !== b.exact) return a.exact;
    if (dist(a) !== dist(b)) return dist(a) < dist(b);
    if (a.usable !== b.usable) return a.usable > b.usable;
    return a.nbt > b.nbt;
  };
  const left = rows.filter((x) => x.valid);
  const out = [];
  while (left.length) {
    let first = left[0];
    for (const x of left) if (before(x, first)) first = x;
    out.push(first);
    left.splice(left.indexOf(first), 1);
  }
  return out;
}

/** The best of them: largest df; then the longest Prop_Seg; then equal phase segments; then the longer Phase_Seg2. */
function bruteBest(nbt, need, ipt, seg = 'sep') {
  const list = allSplits(nbt, need, ipt, seg);
  if (!list.length) return null;
  const top = Math.max(...list.map((x) => x.df));
  let rest = list.filter((x) => x.df === top);
  const stage = rest.length > 1 ? 'tie' : 'unique';
  const prop = Math.max(...rest.map((x) => x.prop));
  rest = rest.filter((x) => x.prop === prop);
  let by = stage === 'tie' && rest.length === 1 ? 'prop' : stage;
  if (rest.length > 1) {
    const equal = rest.filter((x) => x.ps1 === x.ps2);
    if (equal.length) { rest = equal; by = 'equal'; } else { rest = [rest.reduce((a, x) => (x.ps2 > a.ps2 ? x : a))]; by = 'ps2'; }
  }
  return { ...rest[0], count: list.length, by };
}

/**
 * Segments for a target sample point given in thousandths, in whole numbers only:
 * Phase_Seg2 = round(NBT · (1000 − target) / 1000), a half upwards.
 */
function sampleRef(nbt, need, ipt, permille, seg = 'sep') {
  const ps2 = Math.min(Math.max(Math.floor((nbt * (1000 - permille) + 500) / 1000), Math.max(ipt, 1)), 8);
  const tseg1 = nbt - 1 - ps2;
  const prop = Math.max(1, need, tseg1 - 8);
  if (need > (seg === 'sum' ? 15 : 8)) return 'prop';
  // With separate fields a Prop_Seg above 8 tq here means that more than 16 quanta lie before the sample point.
  if (seg === 'sum' ? tseg1 > 16 : prop > 8) return 'span';
  if (tseg1 - prop < 1) return 'room';
  return { prop, ps1: tseg1 - prop, ps2, sjw: Math.min(4, tseg1 - prop, ps2) };
}

/** A repeatable sequence of numbers between 0 and 1. */
function sequence(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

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
const plainText = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ');
const EXAMPLES = Object.fromEntries(fields.find((f) => f.key === 'ex').options.map((o) => [o.value, o.set]));
/** The first headline value as the page writes it: the numbers large, their names small. */
const cfgHero = (brp, nbt) => `hero-value"><span class="u">BRP</span> ${brp} · <span class="u">NBT</span> ${nbt}</div>`;

/** Problems of a diagram: a missing number, a comma in geometry, a label or shape outside the drawing. */
function svgProblems(svgText) {
  const bad = [];
  if (/NaN|undefined|Infinity/.test(svgText)) bad.push('NaN/undefined/Infinity');
  const [, , , W, H] = svgText.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
  for (const [, name, val] of svgText.matchAll(/\s(x|y|cx|cy|r|rx|width|height)="([^"]*)"/g)) {
    if (!/^-?\d+(\.\d+)?$/.test(val)) bad.push(`${name}="${val}"`);
  }
  for (const [, tag, attrs] of svgText.matchAll(/<(circle|text|rect)\b([^>]*)>/g)) {
    const a = Object.fromEntries([...attrs.matchAll(/\s(x|y|cx|cy|width|height)="([^"]*)"/g)].map(([, k, val]) => [k, Number(val)]));
    const x = a.cx ?? a.x;
    const y = a.cy ?? a.y;
    if (!(x >= 0 && x <= W && y >= 0 && y <= H)) bad.push(`${tag} outside the drawing (${x}, ${y})`);
    if (tag === 'rect' && !(a.width > 0 && a.height > 0 && x + a.width <= W && y + a.height <= H)) bad.push(`rect outside the drawing (${x} + ${a.width})`);
  }
  for (const [, val] of svgText.matchAll(/\s(?:d|points)="([^"]*)"/g)) {
    const nums = (val.match(/-?\d+(\.\d+)?(e[-+]?\d+)?/gi) ?? []).map(Number);
    if (nums.some((x) => x < -0.5 || x > Math.max(W, H) + 0.5)) bad.push(`path outside the drawing: ${val.slice(0, 40)}`);
    if (/\d,\d+(\.\d+)?,\d/.test(val.replace(/[A-Za-z]/g, ' '))) bad.push(`comma in ${val.slice(0, 40)}`);
  }
  return bad;
}
const geometryCount = (svgText) => [...svgText.matchAll(/\s(?:d|points|x|y|width|height)="([^"]*)"/g)]
  .reduce((n, [, val]) => n + (val.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).length, 0);
/** The rectangles of a drawing with a given class: [{ x, y, width, height }]. */
const rectsOf = (svgText, cls) => [...svgText.matchAll(new RegExp(`<rect class="${cls}" x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`, 'g'))]
  .map(([, x, y, width, height]) => ({ x: Number(x), y: Number(y), width: Number(width), height: Number(height) }));
/** The rows of the table of bit times. */
const tableRows = (html) => [...html.match(/<table class="grid">[\s\S]*?<\/table>/)[0].matchAll(/<tr( class="on-row")?>([\s\S]*?)<\/tr>/g)]
  .map(([, on, cells]) => ({
    on: !!on,
    bold: /<th scope="row" style="font-weight:700/.test(cells),
    tags: [...cells.matchAll(/<span class="badge">([^<]*)<\/span>/g)].map((m) => m[1]),
    span: Number(cells.match(/colspan="(\d+)"/)?.[1] ?? 1),
    cells: [...cells.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => c[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()),
  }));

export const cases = [
  ['canbit: NXP AN1798, example 1: 8 MHz, 1 Mbit/s and 20 m, every number of the note', () => {
    // Physical delay of the bus 20 m · 5 ns/m = 100 ns; t_PROP_SEG = 2 · (100 ns + 150 ns) = 500 ns.
    const p = propagation(20, 5e-9, 150e-9);
    near(p.tBus, 100e-9, 1e-12);
    near(p.tProp, 500e-9, 1e-12);
    const r = canbit(EX1);
    eq(err(r), 'ok');
    near(r.tBus, 100e-9, 1e-12);
    near(r.tProp, 500e-9, 1e-12);
    near(r.tBit, 1e-6, 1e-12);
    // Prescaler 1: tq = 125 ns, 1000 / 125 = 8 time quanta per bit. No other bit time exists at 8 clock periods per bit.
    const b = r.best;
    eq(`${b.nbt}/${b.brp}`, '8/1');
    near(b.tq, 125e-9, 1e-12);
    near(b.tBit, 1e-6, 1e-12);
    eq(`${b.exact}/${b.err}`, 'true/0');
    near(b.actual, 1e6, 1e-12);
    // PROP_SEG = ROUND_UP(500 ns / 125 ns) = ROUND_UP(4) = 4
    near(b.quanta, 4, 1e-12);
    eq(b.need, 4);
    // 8 − 4 − 1 = 3 quanta are left, the fewest the procedure of the note accepts: PHASE_SEG1 = 1, PHASE_SEG2 = 2, RJW = 1.
    eq(segs(b), '4/1/2/1');
    eq(b.tried, 1, 'the only split there is');
    eq(b.tseg1, 5);
    // Equation (10): 1 / (20 · 8) = 0.00625.  Equation (11): 1 / (2 · (13 · 8 − 2)) = 1/204 = 0.00490.
    near(b.df2, 0.00625, 1e-12);
    near(b.df1, 1 / 204, 1e-12);
    eq(b.df1.toFixed(5), '0.00490');
    // The note takes the smaller of the two as the required oscillator tolerance: 0.0049 (0.49 %).
    eq(b.df, b.df1);
    eq((b.df * 100).toFixed(2), '0.49');
    eq(b.usable, b.df, 'the rate is exact: nothing is subtracted');
    // The note gives the time it has to hold over as 12.75 µs (12.75 bit periods): (13 · 8 − 2) · 125 ns; condition II looks at 10 bit times.
    near(b.win1, 12.75e-6, 1e-12);
    near(b.win2, 10e-6, 1e-12);
    // The sample point lies after 1 + 4 + 1 of the 8 quanta.
    near(b.sp, 0.75, 1e-12);
    // The note remarks that PHASE_SEG1 = 1 allows one sample per bit only: the only warning. The propagation time is exactly half
    // the bit time, not more: no warning about the length of the bus.
    eq(r.warnings.join(), 'cn_ps1');
    near(r.propShare, 0.5, 1e-12);
    eq(r.long, false);
    // Every other bit time needs more clock periods per bit than there are.
    eq(r.ranked.length, 1);
    eq(reasons(r), '8:ok 9:rate 10:rate 11:rate 12:rate 13:rate 14:rate 15:rate 16:rate 17:brpLow 18:brpLow 19:brpLow 20:brpLow 21:brpLow 22:brpLow 23:brpLow 24:brpLow 25:brpLow');
    // 9 quanta of 125 ns are 1125 ns: 888.9 kbit/s, −11.1 %. From 17 quanta on the prescaler would round to 0.
    near(rowOf(r, 9).err, 8 / 9 - 1, 1e-12);
    near(rowOf(r, 16).ideal, 0.5, 1e-12);
    eq(`${rowOf(r, 16).brpLimit}/${rowOf(r, 17).brpLimit}`, 'null/low');
    // The summary of the note, as one line.
    eq(`${b.brp}/${b.nbt}/${b.prop}/${b.ps1}/${b.ps2}/${b.sjw}/${(b.df * 100).toFixed(2)}`, '1/8/4/1/2/1/0.49');
    eq(r.none, null);
    eq(`${r.mode}/${r.ipt}/${r.brpMax}/${r.sp}/${r.tol}/${r.tolOk}`, 'tol/2/64/null/null/null', 'the defaults of the engine');
  }],

  ['canbit: NXP AN1798, example 2: 8 MHz, 125 kbit/s and 50 m, both prescalers of the note and the one it chooses', () => {
    // Physical delay of the bus 50 m · 5 ns/m = 250 ns; t_PROP_SEG = 2 · (250 ns + 150 ns) = 800 ns.
    const r = canbit(EX2);
    eq(err(r), 'ok');
    near(r.tBus, 250e-9, 1e-12);
    near(r.tProp, 800e-9, 1e-12);
    near(r.tBit, 8e-6, 1e-12);
    near(r.propShare, 0.1, 1e-12);
    // First pass of the note: prescaler 4, tq = 500 ns, 8000 / 500 = 16 time quanta per bit.
    const a = rowOf(r, 16);
    eq(`${a.brp}/${a.exact}/${a.valid}`, '4/true/true');
    near(a.tq, 500e-9, 1e-12);
    // PROP_SEG = ROUND_UP(800 ns / 500 ns) = ROUND_UP(1.6) = 2
    near(a.quanta, 1.6, 1e-12);
    eq(a.need, 2);
    // 16 − 2 − 1 = 13 quanta are left: PHASE_SEG1 = PHASE_SEG2 = 6, and the note gives the odd quantum to PROP_SEG; RJW = 4.
    eq(segs(a), '3/6/6/4');
    // Equation (10): 4 / (20 · 16) = 0.0125.  Equation (11): 6 / (2 · (13 · 16 − 6)) = 6/404 = 0.01485.  The smaller: 1.25 %.
    near(a.df2, 0.0125, 1e-12);
    near(a.df1, 6 / 404, 1e-12);
    eq(a.df1.toFixed(5), '0.01485');
    eq(a.df, 0.0125);
    // Second pass: prescaler 8, tq = 1000 ns, 8000 / 1000 = 8 time quanta per bit.
    const b = rowOf(r, 8);
    eq(`${b.brp}/${b.exact}/${b.valid}`, '8/true/true');
    near(b.tq, 1e-6, 1e-12);
    // PROP_SEG = ROUND_UP(800 ns / 1000 ns) = ROUND_UP(0.8) = 1
    near(b.quanta, 0.8, 1e-12);
    eq(b.need, 1);
    // 8 − 1 − 1 = 6 quanta are left: PHASE_SEG1 = PHASE_SEG2 = 3, RJW = 3.
    eq(segs(b), '1/3/3/3');
    // Equation (10): 3 / (20 · 8) = 0.01875.  Equation (11): 3 / (2 · (13 · 8 − 3)) = 3/202 = 0.01485.
    near(b.df2, 0.01875, 1e-12);
    near(b.df1, 3 / 202, 1e-12);
    eq(b.df1.toFixed(5), '0.01485');
    eq((b.df * 100).toFixed(3), '1.485');
    // The note gives 0.01485 (1.485 %) over 101 µs (12.625 bit times): (13 · 8 − 3) · 1 µs.
    near(b.win1, 101e-6, 1e-12);
    near(b.win1 / b.tBit, 12.625, 1e-12);
    near(b.win2, 80e-6, 1e-12);
    // The values the note chooses: prescaler 8, 8 quanta, 1 / 3 / 3, RJW 3, 1.485 %.
    eq(r.best, b);
    eq(`${b.brp}/${b.nbt}/${b.prop}/${b.ps1}/${b.ps2}/${b.sjw}/${(b.df * 100).toFixed(3)}`, '8/8/1/3/3/3/1.485');
    near(b.sp, 5 / 8, 1e-12);
    eq(r.ranked.map((x) => x.nbt).join(), '8,16', 'the two prescalers of the note, the better one first');
    eq(r.warnings.length, 0);
    eq(`${r.exactAny}/${r.spMiss}/${b.capped}/${a.capped}`, 'true/false/false/false');
    // Does another bit time allow more than 1.485 %? No: 8 MHz / 125 kbit/s = 64 clock periods per bit, and only
    // 8 · 8 and 16 · 4 make 64. Every other bit time misses the rate by more than its segments allow:
    //   9 · 7 = 63 and 21 · 3 = 63: +1.587 %; 13 · 5 = 65: −1.538 %; all others are off by 3 % or more.
    eq(reasons(r), '8:ok 9:rate 10:rate 11:rate 12:rate 13:rate 14:rate 15:rate 16:ok 17:rate 18:rate 19:rate 20:rate 21:rate 22:rate 23:rate 24:rate 25:rate');
    ok(r.rows.every((x) => x === b || !(x.usable > b.usable)), 'no bit time allows more than the one the note chooses');
    // The closest miss is 13 quanta: 2 / 5 / 5 allows 5/328 = 1.5244 %, and the rate is 64/65 − 1 = −1.5385 % off: −0.014 % is left.
    const c = rowOf(r, 13);
    eq(`${c.brp}/${segs(c)}/${c.valid}/${c.reason}`, '5/2/5/5/4/false/rate');
    near(c.err, 64 / 65 - 1, 1e-12);
    near(c.df, 5 / 328, 1e-12);
    near(c.usable, 5 / 328 - 1 / 65, 1e-9);
    ok(c.usable < 0 && c.usable > -2e-4, 'a miss by 0.014 %');
    near(rowOf(r, 9).err, 64 / 63 - 1, 1e-12);
    near(rowOf(r, 21).err, 64 / 63 - 1, 1e-12);
    // A rate that is far off is not given segments at all.
    eq(`${rowOf(r, 10).brp}/${segs(rowOf(r, 10))}/${rowOf(r, 10).df}`, '6/-/null');
    near(rowOf(r, 10).err, 64 / 60 - 1, 1e-12);
    // The prescaler of every bit time is the rounded one: 64 / NBT.
    eq(r.rows.map((x) => x.brp).join(), '8,7,6,6,5,5,5,4,4,4,4,3,3,3,3,3,3,3');
    for (const x of r.rows) {
      near(x.ideal, 64 / x.nbt, 1e-12, `NBT ${x.nbt}`);
      eq(x.brp, Math.round(64 / x.nbt), `NBT ${x.nbt}`);
      near(x.tq, x.brp / 8e6, 1e-12);
      near(x.actual, 8e6 / (x.brp * x.nbt), 1e-12);
      eq(x.exact, x.brp * x.nbt === 64, `NBT ${x.nbt}: exact`);
    }
  }],

  ['canbit: the two tolerance conditions, and the 1.58 % of the Bosch paper as their upper limit', () => {
    // Bosch, section 4:  I: df ≤ min(Phase_Seg1, Phase_Seg2) / (2 · (13 · bit_time − Phase_Seg2))   II: df ≤ SJW / (20 · bit_time)
    // The combination the paper names is Prop_Seg = 1 with Phase_Seg1 = Phase_Seg2 = SJW = 4: 10 quanta.
    //   I: 4 / (2 · (130 − 4)) = 4/252 = 1.5873 %     II: 4 / 200 = 2 %     → 1.58 % as the paper prints it
    const t = tolerance(10, 4, 4, 4);
    near(t.df1, 4 / 252, 1e-15);
    near(t.df2, 0.02, 1e-15);
    eq(t.df, t.df1);
    eq(Math.floor(t.df * 1e4) / 100, 1.58, 'cut off after two decimals, as printed');
    // That value is the upper limit of the tool: df = min(I, II, 4/252). Here condition I gives it by itself.
    eq(DF_MAX, 4 / 252);
    eq(DF_MAX, CAP);
    eq(t.capped, false, 'the limiting case is not limited by its own value');
    // The formulas for every combination, and the jump width when it is left out: min(4, Phase_Seg1, Phase_Seg2).
    for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) {
      for (let ps1 = 1; ps1 <= 8; ps1++) {
        for (let ps2 = 1; ps2 <= 8; ps2++) {
          const x = tolerance(nbt, ps1, ps2);
          const sjw = Math.min(4, ps1, ps2);
          near(x.df1, cond1(nbt, ps1, ps2), 1e-15, `${nbt}/${ps1}/${ps2}`);
          near(x.df2, cond2(nbt, sjw), 1e-15, `${nbt}/${ps1}/${ps2}`);
          eq(x.df, Math.min(x.df1, x.df2, 4 / 252), `${nbt}/${ps1}/${ps2}: the smallest of the three`);
          eq(x.capped, Math.min(x.df1, x.df2) > 4 / 252, `${nbt}/${ps1}/${ps2}: whether the limit is what limits`);
          eq(tolerance(nbt, ps1, ps2, 1).df2, 1 / (20 * nbt), 'a given jump width is used');
        }
      }
    }
    eq(`${NBT_MIN}/${NBT_MAX}/${SEG_MAX}/${SJW_MAX}/${IPT_VALUES}/${MODES}/${CABLE_DELAY}`, '8/25/8/4/0,1,2/tol,sp/5e-9');
    // The same case through the search. The paper: this combination "can be used for bit rates of up to 125 kBit/s
    // (bit time = 8 µs) with a bus length of 40 m". 10 MHz / 8 gives the 800 ns quantum; with 5 ns/m and a node
    // delay of 150 ns the propagation time is 2 · (200 ns + 150 ns) = 700 ns, which one quantum covers.
    const r = canbit(BOSCH);
    near(r.tProp, 700e-9, 1e-12);
    const b = r.best;
    eq(`${b.nbt}/${b.brp}/${segs(b)}`, '10/8/1/4/4/4');
    near(b.tq, 800e-9, 1e-12);
    near(b.quanta, 0.875, 1e-12);
    eq(b.need, 1);
    eq(b.df, 4 / 252);
    eq(b.capped, false);
    near(b.sp, 0.6, 1e-12);
    eq(r.warnings.length, 0);
    // 80 clock periods per bit: 8 · 10, 10 · 8, 16 · 5 and 20 · 4 are exact; 9 · 9 = 81 is −1.235 % off and keeps 0.093 %.
    eq(r.ranked.map((x) => `${x.nbt}:${(x.usable * 100).toFixed(3)}`).join(' '), '10:1.587 8:1.485 16:1.250 20:1.000 9:0.093');
    // Without any delay the segments are the same: the limit of the paper does not depend on the bus.
    const zero = canbit({ fHz: 10e6, rate: 125e3 });
    eq(`${zero.tProp}/${zero.best.need}/${zero.best.nbt}/${segs(zero.best)}`, '0/0/10/1/4/4/4');
    eq(zero.best.df, 4 / 252);
    // One metre more than 800 ns allow and Prop_Seg needs two quanta: 10 quanta then allow 3/(2 · 126) = 1.190 % only
    // (2/3/4), and 8 quanta of 1 µs become the best.
    const longer = canbit({ ...BOSCH, lenM: 51 });
    near(longer.tProp, 810e-9, 1e-12);
    eq(`${rowOf(longer, 10).need}/${segs(rowOf(longer, 10))}`, '2/2/3/4/3');
    near(rowOf(longer, 10).df, 3 / 252, 1e-12);
    eq(`${longer.best.nbt}/${segs(longer.best)}`, '8/1/3/3/3');

    // The paper gives 1.58 % as the largest oscillator tolerance there can be. Its two conditions, tried on every bit time
    // and every split, give more for exactly one of them: 12 quanta, Prop_Seg = 1, Phase_Seg1 = Phase_Seg2 = 5 (SJW = 4):
    //   I: 5 / (2 · (156 − 5)) = 5/302 = 1.6556 %,  II: 4 / 240 = 1.6667 %.
    // Whether something outside the two conditions stands behind the paper's value cannot be told from the sources,
    // so the tool keeps to it: there the tolerance is 4/252 = 1.5873 %, and the result says that the limit is what limits.
    const every = [];
    for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) for (const s of allSplits(nbt, 1, 0)) every.push({ nbt, ...s });
    eq(every.length, 492, 'splits there are');
    const above = every.filter((x) => x.both > 4 / 252);
    eq(above.map((x) => `${x.nbt}:${x.prop}/${x.ps1}/${x.ps2}/${x.sjw}`).join(), '12:1/5/5/4', 'the only one the limit touches');
    near(above[0].both, 5 / 302, 1e-15);
    near(cond1(12, 5, 5), 5 / 302, 1e-15);
    near(cond2(12, 4), 4 / 240, 1e-15);
    eq(Math.max(...every.map((x) => x.df)), DF_MAX, 'with the limit no split allows more than 4/252');
    eq(every.filter((x) => x.df === DF_MAX).map((x) => `${x.nbt}:${x.prop}/${x.ps1}/${x.ps2}`).join(), '10:1/4/4,12:1/5/5', 'the split of the paper, and the one that is cut down to it');
    const five = tolerance(12, 5, 5);
    near(five.df1, 5 / 302, 1e-15);
    near(five.df2, 4 / 240, 1e-15);
    eq(`${(five.df1 * 100).toFixed(4)}/${(five.df2 * 100).toFixed(4)}/${(five.df * 100).toFixed(4)}`, '1.6556/1.6667/1.5873', 'the conditions keep their own values');
    eq(five.df, 4 / 252);
    eq(five.capped, true);
    // 12 quanta with a Prop_Seg of 1 quantum and an information processing time of 2 tq: the search still returns
    // 1/5/5. No other split of 12 quanta comes near the limit (the next are 1/4/6 with 4/300 = 1.333 % and 2/4/5
    // with 4/302 = 1.325 %), so there is no tie at the limit for the order of the rules to decide.
    const s12 = segmentsForTolerance(12, 1, 2);
    eq(`${segs(s12)}/${s12.df}/${s12.capped}/${s12.tried}`, `1/5/5/4/${4 / 252}/true/35`);
    eq(allSplits(12, 1, 2).filter((x) => x.df === DF_MAX).map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(), '1/5/5');
    eq(allSplits(12, 1, 2).map((x) => x.df).sort((p, q) => q - p).slice(0, 3).map((x) => (x * 100).toFixed(4)).join(), '1.5873,1.3333,1.3245');
    eq(segs(segmentsForTolerance(12, 2, 2)), '2/4/5/4', 'with two quanta for Prop_Seg the limit is out of reach');
    near(segmentsForTolerance(12, 2, 2).df, 4 / 302, 1e-15);
    // Through the calculator: 12 MHz, 125 kbit/s, 30 m is 96 = 12 · 8 clock periods per bit, tq = 666.7 ns, propagation
    // time 2 · (150 ns + 150 ns) = 600 ns. Condition I 1.6556 %, condition II 1.6667 %, usable 1.5873 %.
    const twelve = canbit({ fHz: 12e6, rate: 125e3, lenM: 30, ...AN });
    eq(`${twelve.best.nbt}/${twelve.best.brp}/${segs(twelve.best)}`, '12/8/1/5/5/4');
    near(twelve.best.df1, 5 / 302, 1e-15);
    near(twelve.best.df2, 4 / 240, 1e-15);
    eq(twelve.best.df, 4 / 252);
    eq(twelve.best.usable, 4 / 252);
    eq(`${twelve.best.capped}/${twelve.best.exact}`, 'true/true');
    eq(twelve.ranked.map((x) => `${x.nbt}:${(x.usable * 100).toFixed(3)}`).join(' '), '12:1.587 8:1.485 16:1.250 24:0.833');
    // Nothing else of the result is limited, and no other example is.
    eq(twelve.rows.filter((x) => x.capped).map((x) => x.nbt).join(), '12');
    eq(`${canbit(EX1).best.capped}/${canbit(EX2).best.capped}/${canbit(BOSCH).best.capped}`, 'false/false/false');
    // 120 clock periods per bit (12 MHz, 100 kbit/s, 20 m) are both 10 · 12 and 12 · 10: the two splits at the limit
    // tie at 1.5873 %, and the larger NBT comes first.
    const both = canbit({ fHz: 12e6, rate: 100e3, lenM: 20, ...AN });
    eq(both.ranked.slice(0, 3).map((x) => `${x.nbt}:${segs(x)}:${x.capped}`).join(' '), '12:1/5/5/4:true 10:1/4/4/4:false 8:1/3/3/3:false');
    eq(rowOf(both, 12).usable, rowOf(both, 10).usable);
    // A rate error is taken off the limited value: 16 MHz for 83.333 kbit/s is 12 · 16 = 192 of 192.0008 clock periods.
    const typed = canbit({ fHz: 16e6, rate: 83333, lenM: 10, ...AN });
    eq(`${typed.best.nbt}/${segs(typed.best)}/${typed.best.capped}`, '12/1/5/5/4/true');
    near(typed.best.usable, 4 / 252 - 4e-6, 1e-6);
    ok(typed.best.usable < 4 / 252, 'below the limit by the error');
  }],

  ['canbit: "largest tolerance" is the best of all allowed splits, found again by trying every one', () => {
    // Every bit time, every length Prop_Seg may need and every information processing time, with separate fields.
    // (The same with TSEG1 as one number: see the test of the segment limits.)
    let compared = 0;
    const ties = { unique: 0, prop: 0, equal: 0, ps2: 0 };
    for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) {
      for (let need = 0; need <= 10; need++) {
        for (const ipt of IPT_VALUES) {
          const where = `NBT ${nbt}, need ${need}, IPT ${ipt}`;
          const got = segmentsForTolerance(nbt, need, ipt);
          const want = bruteBest(nbt, need, ipt);
          if (!want) {
            eq(got.ok, false, where);
            // More than 8 quanta cannot be a Prop_Seg; otherwise nothing is left for the two phase segments.
            eq(got.reason, need > 8 ? 'prop' : 'room', where);
            ok(need > 8 || Math.max(1, need) + 1 + Math.max(1, ipt) > nbt - 1, `${where}: no room`);
            continue;
          }
          compared++;
          ties[want.by]++;
          eq(got.ok, true, where);
          eq(`${got.prop}/${got.ps1}/${got.ps2}/${got.sjw}`, `${want.prop}/${want.ps1}/${want.ps2}/${want.sjw}`, where);
          eq(got.df, want.df, `${where}: df`);
          eq(got.tried, want.count, `${where}: splits compared`);
          // No split inside the ranges allows more.
          ok(allSplits(nbt, need, ipt).every((x) => x.df <= got.df), `${where}: the maximum`);
          // What follows from the split.
          eq(1 + got.prop + got.ps1 + got.ps2, nbt, where);
          eq(got.tseg1, got.prop + got.ps1);
          near(got.sp, (1 + got.prop + got.ps1) / nbt, 1e-15);
          eq(got.sjw, Math.min(4, got.ps1, got.ps2));
          ok(got.prop >= Math.max(1, need) && got.prop <= 8 && got.ps1 >= 1 && got.ps1 <= 8 && got.ps2 >= Math.max(1, ipt) && got.ps2 <= 8, `${where}: ranges`);
        }
      }
    }
    ok(compared > 430, `combinations compared (${compared})`);
    // Each rule of the order decides somewhere.
    ok(ties.unique > 200 && ties.prop > 50 && ties.equal > 20 && ties.ps2 > 30, `ties decided by each rule (${JSON.stringify(ties)})`);
    // The order by hand.
    // 1. The longest Prop_Seg. 15 quanta: 1/5/8, 1/6/7, 1/7/6 and 2/6/6 all allow 4/300 = 1.333 % (condition II); 2/6/6 it is.
    eq(allSplits(15, 1, 2).filter((x) => x.df === 4 / 300).map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(' '), '1/5/8 1/6/7 1/7/6 2/6/6');
    eq(segs(segmentsForTolerance(15, 1, 2)), '2/6/6/4');
    //    The first pass of AN1798 example 2 is this rule: 2/5/8, 2/6/7, 2/7/6 and 3/6/6 allow 1.25 %, the note takes 3/6/6.
    eq(allSplits(16, 2, 2).filter((x) => x.df === 0.0125).map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(' '), '2/5/8 2/6/7 2/7/6 3/6/6');
    eq(segs(segmentsForTolerance(16, 2, 2)), '3/6/6/4');
    // 2. Equal phase segments before unequal ones. 14 quanta: 1/5/7 gives 5/350 = 1/70 by condition I, 1/6/6 gives 4/280 = 1/70 by condition II.
    eq(allSplits(14, 1, 2).filter((x) => x.df === 1 / 70).map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(' '), '1/5/7 1/6/6');
    eq(segs(segmentsForTolerance(14, 1, 2)), '1/6/6/4');
    // 3. The longer Phase_Seg2 (Bosch: Phase_Seg2 = Phase_Seg1 + 1 when the quanta do not divide evenly). 22 quanta with
    //    Prop_Seg = 8: 8/6/7 and 8/7/6 both allow 4/440.
    eq(allSplits(22, 8, 2).filter((x) => x.df === 4 / 440).map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(' '), '8/6/7 8/7/6');
    eq(segs(segmentsForTolerance(22, 8, 2)), '8/6/7/4');
    // The information processing time is the lower limit of Phase_Seg2: 8 quanta with a Prop_Seg of 5 leave two.
    eq(segs(segmentsForTolerance(8, 5, 0)), '5/1/1/1');
    eq(segs(segmentsForTolerance(8, 5, 1)), '5/1/1/1');
    eq(segmentsForTolerance(8, 5, 2).reason, 'room', '5 + 1 + 2 quanta do not fit into 7');
    eq(segmentsForTolerance(8, 4, 2).tried, 1);
    eq(segmentsForTolerance(25, 9, 2).reason, 'prop');
    eq(segs(segmentsForTolerance(25, 8, 2)), '8/8/8/4', '25 quanta: every segment at its longest');
    eq(segmentsForTolerance(25, 0, 0).tried, 1);

    // The same through the calculator, for inputs drawn at random: every bit time that was given segments has
    // those of the search over all splits, for the Prop_Seg its own quantum needs.
    const next = sequence(20261211);
    const pick = (list) => list[Math.floor(next() * list.length)];
    let rows = 0;
    let valid = 0;
    let inexact = 0;
    for (let i = 0; i < 400; i++) {
      const p = {
        fHz: pick([4e6, 8e6, 10e6, 12e6, 16e6, 20e6, 24e6, 32e6, 36e6, 40e6, 48e6, 64e6, 80e6]) * (next() < 0.2 ? 1 + (next() - 0.5) * 0.02 : 1),
        rate: pick([10e3, 20e3, 50e3, 83333, 100e3, 125e3, 250e3, 500e3, 800e3, 1e6]),
        lenM: Math.round(next() * next() * 600),
        tCable: pick([5e-9, 5e-9, 4.5e-9, 6e-9]),
        tNode: pick([0, 60e-9, 150e-9, 250e-9, 400e-9]),
        ipt: pick(IPT_VALUES),
        brpMax: pick([32, 64, 256, 1024]),
      };
      const r = canbit(p);
      eq(err(r), 'ok', JSON.stringify(p));
      const tProp = 2 * (p.lenM * p.tCable + p.tNode);
      near(r.tProp, tProp, 1e-12);
      for (const x of r.rows) {
        const where = `${JSON.stringify(p)} NBT ${x.nbt}`;
        // Prescaler, quantum, rate and the quanta the propagation time takes, by their formulas.
        const brp = Math.min(Math.max(Math.round(p.fHz / (p.rate * x.nbt)), 1), p.brpMax);
        eq(x.brp, brp, where);
        near(x.tq, brp / p.fHz, 1e-12, where);
        near(x.actual, p.fHz / (brp * x.nbt), 1e-12, where);
        near(x.tBit, x.nbt * brp / p.fHz, 1e-12, where);
        eq(x.need, roundUp(tProp / (brp / p.fHz)), where);
        ok(x.need >= x.quanta - 1e-6 && x.need < x.quanta + 1, `${where}: rounded up`);
        if (x.prop === null) {
          ok(!x.valid && x.reason !== null, `${where}: no segments, a reason`);
          continue;
        }
        rows++;
        const want = bruteBest(x.nbt, x.need, p.ipt);
        eq(segs(x), `${want.prop}/${want.ps1}/${want.ps2}/${want.sjw}`, where);
        eq(x.df, want.df, where);
        near(x.usable, want.df - Math.abs(p.fHz / (brp * x.nbt) / p.rate - 1), 1e-9, `${where}: usable`);
        eq(x.valid, x.usable > 0, where);
        if (!x.valid) continue;
        valid++;
        // The propagation time fits into Prop_Seg, and the bit is made of its four segments.
        ok(tProp <= x.prop * x.tq * (1 + 1e-9), `${where}: Prop_Seg covers the propagation time`);
        eq(1 + x.prop + x.ps1 + x.ps2, x.nbt, where);
        near(x.sp, (1 + x.prop + x.ps1) / x.nbt, 1e-15, where);
        near(x.win1, (13 * x.nbt - x.ps2) * x.tq, 1e-12, where);
        near(x.win2, 10 * x.nbt * x.tq, 1e-12, where);
      }
      // The ranking, against the one rebuilt from its rules: exact bit rates first, then the larger usable tolerance,
      // then the larger NBT. The result is its first entry.
      const want = rankRef(r.rows);
      eq(r.ranked.map((x) => x.nbt).join(), want.map((x) => x.nbt).join(), `${JSON.stringify(p)}: ranking`);
      eq(r.best ?? null, want[0] ?? null, `${JSON.stringify(p)}: best`);
      eq(r.ranked.length, r.rows.filter((x) => x.valid).length);
      // An exact bit time that is valid is never behind one that is not exact, and inside either group the tolerance falls.
      ok(r.ranked.every((x, k) => k === 0 || !x.exact || r.ranked[k - 1].exact), `${JSON.stringify(p)}: exact first`);
      ok(r.ranked.every((x, k) => k === 0 || x.exact !== r.ranked[k - 1].exact || x.usable <= r.ranked[k - 1].usable), `${JSON.stringify(p)}: tolerance inside a group`);
      if (r.best && !r.best.exact) { ok(r.rows.every((x) => !(x.valid && x.exact)), `${JSON.stringify(p)}: not exact only when no exact bit time is valid`); inexact++; }
      eq(r.best === null, r.none !== null, `${JSON.stringify(p)}: a reason when there is no configuration`);
    }
    ok(rows > 800 && valid > 500, `bit times compared with the search over every split (${rows}, ${valid} of them valid)`);
    ok(inexact > 20, `results that are not exact (${inexact})`);
  }],

  ['canbit: "target sample point" places Phase_Seg2 first, against segments worked out in whole numbers', () => {
    // Phase_Seg2 = round(NBT · (1 − target)) inside max(IPT, 1) … 8; TSEG1 = NBT − 1 − Phase_Seg2;
    // Prop_Seg = max(needed, TSEG1 − 8); Phase_Seg1 = TSEG1 − Prop_Seg.
    let compared = 0;
    const seen = { ok: 0, prop: 0, span: 0, room: 0 };
    for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) {
      for (let need = 0; need <= 9; need++) {
        for (const ipt of IPT_VALUES) {
          for (const permille of [1, 100, 250, 333, 500, 600, 625, 667, 700, 750, 800, 812, 850, 875, 900, 950, 990, 1000]) {
            const where = `NBT ${nbt}, need ${need}, IPT ${ipt}, target ${permille / 10} %`;
            const got = segmentsForSample(nbt, need, ipt, permille / 1000);
            const want = sampleRef(nbt, need, ipt, permille);
            compared++;
            if (typeof want === 'string') {
              seen[want]++;
              eq(`${got.ok}/${got.reason}`, `false/${want}`, where);
              continue;
            }
            seen.ok++;
            eq(got.ok, true, where);
            eq(`${got.prop}/${got.ps1}/${got.ps2}/${got.sjw}`, `${want.prop}/${want.ps1}/${want.ps2}/${want.sjw}`, where);
            eq(1 + got.prop + got.ps1 + got.ps2, nbt, where);
            near(got.sp, (nbt - got.ps2) / nbt, 1e-15, where);
            near(got.df1, cond1(nbt, got.ps1, got.ps2), 1e-15, where);
            near(got.df2, cond2(nbt, got.sjw), 1e-15, where);
            near(got.ps2Ideal, nbt * (1000 - permille) / 1000, 1e-12, where);
            ok(got.prop >= Math.max(1, need) && got.prop <= 8 && got.ps1 >= 1 && got.ps1 <= 8 && got.ps2 >= Math.max(1, ipt) && got.ps2 <= 8, `${where}: ranges`);
            // No other Phase_Seg2 inside its range puts the sample point closer to the target.
            const off = (ps2) => Math.abs((nbt - ps2) * 1000 - permille * nbt);
            for (let ps2 = Math.max(1, ipt); ps2 <= 8; ps2++) ok(off(got.ps2) <= off(ps2), `${where}: Phase_Seg2 = ${ps2} would be closer`);
          }
        }
      }
    }
    ok(compared > 9000 && seen.ok > 3000 && seen.prop > 900 && seen.span > 300 && seen.room > 1000, `targets compared (${compared}: ${JSON.stringify(seen)})`);

    // AN1798 example 2 with a target of 80 %.
    //   8 quanta:  8 · 0.2 = 1.6 → Phase_Seg2 = 2; TSEG1 = 5; Prop_Seg = max(1, −3) = 1; Phase_Seg1 = 4 → 6/8 = 75 %
    //   16 quanta: 16 · 0.2 = 3.2 → 3; TSEG1 = 12; Prop_Seg = max(2, 4) = 4; Phase_Seg1 = 8 → 13/16 = 81.25 %
    const r = canbit({ ...EX2, mode: 'sp', sp: 0.8 });
    eq(err(r), 'ok');
    eq(`${r.mode}/${r.sp}`, 'sp/0.8');
    eq(`${segs(rowOf(r, 8))} | ${segs(rowOf(r, 16))}`, '1/4/2/2 | 4/8/3/3');
    near(rowOf(r, 8).sp, 0.75, 1e-12);
    near(rowOf(r, 16).sp, 0.8125, 1e-12);
    near(rowOf(r, 8).ps2Ideal, 1.6, 1e-12);
    eq(rowOf(r, 8).tried, null, 'nothing is searched in this mode');
    //   8 quanta:  I: 2/(2 · 102) = 0.980 %, II: 2/160 = 1.25 %      16 quanta:  I: 3/(2 · 205) = 0.732 %, II: 3/320 = 0.9375 %
    near(rowOf(r, 8).df, 2 / 204, 1e-12);
    near(rowOf(r, 16).df, 3 / 410, 1e-12);
    // In this mode the bit times are ranked by the sample point: 16 quanta miss the target by 1.25 points, 8 quanta by 5.
    // The larger tolerance of 8 quanta (0.980 % against 0.732 %) decides only between equal distances.
    eq(r.best, rowOf(r, 16));
    eq(`${r.best.nbt}/${r.best.brp}/${segs(r.best)}/${r.best.sp}`, '16/4/4/8/3/3/0.8125');
    eq(r.ranked.map((x) => x.nbt).join(), '16,8');
    ok(rowOf(r, 8).usable > r.best.usable, 'the sample point comes before the tolerance');
    // 81.25 % is the target as closely as whole quanta allow (half a quantum of 16 is 3.125 points): no warning.
    eq(`${r.spMiss}/${r.warnings.length}`, 'false/0');
    // A target of 75 % is met exactly by both: 8 · 0.25 = 2 → 1/4/2, and 16 · 0.25 = 4 → TSEG1 = 11, Prop_Seg = max(2, 3) = 3 → 3/8/4.
    // Both allow 1/102 (2/204 and 4/408): the same distance, the same tolerance, so the larger NBT comes first.
    const exact = canbit({ ...EX2, mode: 'sp', sp: 0.75 });
    eq(`${segs(rowOf(exact, 8))} | ${segs(rowOf(exact, 16))}`, '1/4/2/2 | 3/8/4/4');
    eq(`${rowOf(exact, 8).sp}/${rowOf(exact, 16).sp}`, '0.75/0.75');
    eq(rowOf(exact, 8).df, rowOf(exact, 16).df);
    near(rowOf(exact, 16).df, 1 / 102, 1e-12);
    eq(exact.ranked.map((x) => x.nbt).join(), '16,8');
    eq(`${exact.spMiss}/${exact.warnings.length}`, 'false/0');
    // 87.5 %: 16 · 0.125 = 2 → 5/8/2, exactly 87.5 %. 8 · 0.125 = 1 is below the information processing time of 2 tq:
    // Phase_Seg2 = 2 and the sample point 75 %. 16 quanta are the result, on the target.
    const late = canbit({ ...EX2, mode: 'sp', sp: 0.875 });
    eq(`${segs(rowOf(late, 8))} | ${segs(rowOf(late, 16))}`, '1/4/2/2 | 5/8/2/2');
    eq(`${late.best.nbt}/${late.best.brp}/${segs(late.best)}/${late.best.sp}`, '16/4/5/8/2/2/0.875');
    near(late.best.df, 2 / 412, 1e-12);
    eq(late.ranked.map((x) => x.nbt).join(), '16,8');
    eq(`${late.spMiss}/${late.warnings.length}`, 'false/0');
    // With an IPT of 1 tq, 8 quanta give 1/5/1 and 87.5 % as well.
    const late1 = canbit({ ...EX2, mode: 'sp', sp: 0.875, ipt: 1 });
    eq(`${segs(rowOf(late1, 8))}/${rowOf(late1, 8).sp}`, '1/5/1/1/0.875');
    // 1/(2 · (104 − 1)) = 1/206 for 8 quanta, 2/(2 · (208 − 2)) = 2/412 for 16: the same; the larger NBT first again.
    near(rowOf(late1, 8).df, 1 / 206, 1e-12);
    eq(rowOf(late1, 16).df, rowOf(late1, 8).df);
    eq(late1.ranked.map((x) => x.nbt).join(), '16,8');
    eq(late1.spMiss, false, 'both are on the target');
    // Four exact bit times: 10 MHz at 125 kbit/s over 40 m with a target of 80 %. 20 and 10 quanta are both on the
    // target, with 4/512 and 2/256 = 0.781 % (the larger NBT first); 16 quanta miss it by 1.25 points, 8 by 5.
    const four = canbit({ ...BOSCH, mode: 'sp', sp: 0.8 });
    eq(four.ranked.map((x) => `${x.nbt}:${segs(x)}:${(x.sp * 100).toFixed(2)}:${(x.usable * 100).toFixed(3)}`).join(' '),
      '20:7/8/4/4:80.00:0.781 10:1/6/2/2:80.00:0.781 16:4/8/3/3:81.25:0.732 8:1/4/2/2:75.00:0.980');
    // The same distance on either side of the target: at 77.5 % three of them sample at 75 % and 10 quanta at 80 %,
    // all 2.5 points off. Then the larger tolerance decides (0.980 % before 0.781 %), then the larger NBT.
    const side = canbit({ ...BOSCH, mode: 'sp', sp: 0.775 });
    eq(side.ranked.map((x) => `${x.nbt}:${segs(x)}:${(x.sp * 100).toFixed(2)}:${(x.usable * 100).toFixed(3)}`).join(' '),
      '20:6/8/5/4:75.00:0.980 16:3/8/4/4:75.00:0.980 8:1/4/2/2:75.00:0.980 10:1/6/2/2:80.00:0.781');
    eq(`${side.spMiss}/${side.warnings.length}`, 'false/0');
    // A target that one bit time meets and the other does not, 68.75 %: 16 quanta are on it (2/8/5); 8 quanta
    // round 8 · 0.3125 = 2.5 up to Phase_Seg2 = 3 and sample at 62.5 %, with the larger tolerance (1.485 % against 1.232 %).
    const mid = canbit({ ...EX2, mode: 'sp', sp: 0.6875 });
    eq(mid.ranked.map((x) => `${x.nbt}:${segs(x)}:${x.sp}`).join(' '), '16:2/8/5/4:0.6875 8:1/3/3/3:0.625');
    ok(rowOf(mid, 8).usable > rowOf(mid, 16).usable);
    // Bit times that are not exact come after the exact ones in this mode as well, each group by its sample points:
    // 32 MHz, 10 kbit/s, prescaler up to 256, target 80 %. 15 quanta are on the target but 0.156 % off the rate
    // (15 · 213 = 3195 of 3200 clock periods), so they follow the two exact bit times.
    const mixed = canbit({ fHz: 32e6, rate: 10e3, lenM: 10, ...AN, brpMax: 256, mode: 'sp', sp: 0.8 });
    eq(mixed.ranked.map((x) => `${x.nbt}${x.exact ? '' : '~'}`).join(' '), '20 16 15~ 21~ 19~ 14~ 18~ 17~ 13~');
    eq(`${mixed.best.nbt}/${mixed.best.brp}/${segs(mixed.best)}/${mixed.best.sp}/${mixed.warnings.length}`, '20/160/7/8/4/4/0.8/0');
    eq(rowOf(mixed, 15).sp, 0.8);
    eq(mixed.ranked.map((x) => x.nbt).join(), rankRef(mixed.rows, 0.8).map((x) => x.nbt).join(), 'against the ranking rebuilt from its rules');
    // The warning is for a result that misses the target by more than rounding to whole quanta explains, which
    // happens when Phase_Seg2 is at an end of its range. 99 %: Phase_Seg2 cannot be shorter than the 2 tq of the
    // information processing time, so 16 quanta stay at 87.5 %.
    const far = canbit({ ...EX2, mode: 'sp', sp: 0.99 });
    eq(`${far.best.nbt}/${segs(far.best)}/${far.best.sp}`, '16/5/8/2/2/0.875');
    eq(`${far.spMiss}/${far.warnings.join()}`, 'true/cn_spOff');
    // 20 %: Phase_Seg2 cannot be longer than 8 tq. 16 quanta: TSEG1 = 7 → 2/5/8, 50 %. 8 quanta have no room (TSEG1 = −1).
    const early = canbit({ ...EX2, mode: 'sp', sp: 0.2 });
    eq(`${early.best.nbt}/${segs(early.best)}/${early.best.sp}/${rowOf(early, 8).reason}`, '16/2/5/8/4/0.5/room');
    eq(`${early.spMiss}/${early.warnings.join()}`, 'true/cn_spOff');
    // Half a quantum is the limit of what rounding explains: 16 quanta and a target of 84.375 % lie exactly between
    // 81.25 % and 87.5 %; the half rounds up to Phase_Seg2 = 3 and no warning is given.
    const half = canbit({ ...EX2, mode: 'sp', sp: 0.84375 });
    eq(`${half.best.nbt}/${segs(half.best)}/${half.best.sp}/${half.spMiss}`, '16/4/8/3/3/0.8125/false');
    // A half rounds up, also when the arithmetic puts it just below: 10 · 0.25 = 2.5 → 3; 15 · (1 − 0.9) = 1.4999999999999996 → 2.
    eq(segmentsForSample(10, 1, 2, 0.75).ps2, 3);
    ok(15 * (1 - 0.9) < 1.5, 'the product is below the half');
    eq(segmentsForSample(15, 1, 0, 0.9).ps2, 2);
    eq(segmentsForSample(20, 1, 2, 0.875).ps2, 3, '20 · 0.125 = 2.5');
    eq(segmentsForSample(12, 1, 0, 0.875).ps2, 2, '12 · 0.125 = 1.5');
    // Each way the target can fail. 25 quanta at 99 %: Phase_Seg2 = 2, TSEG1 = 22, Prop_Seg would be 14.
    const span = segmentsForSample(25, 1, 2, 0.99);
    eq(`${span.ok}/${span.reason}/${span.tseg1}`, 'false/span/22');
    eq(segmentsForSample(8, 4, 2, 0.5).reason, 'room', '8 · 0.5 = 4 → TSEG1 = 3, and Prop_Seg needs 4');
    eq(segmentsForSample(8, 1, 2, 0.01).reason, 'room', 'Phase_Seg2 = 8 leaves nothing before the sample point');
    eq(segmentsForSample(16, 9, 2, 0.8).reason, 'prop');
    // The target is a share above 0 and at most 100 %; in the other mode it is not looked at.
    for (const sp of [0, -0.5, 1.01, 80, NaN, Infinity, undefined, null, '0.8']) eq(err(canbit({ ...EX2, mode: 'sp', sp })), 'cn_sp', `sp = ${sp}`);
    eq(err(canbit({ ...EX2, mode: 'sp', sp: 1 })), 'ok', '100 %: Phase_Seg2 as short as it may be');
    eq(`${canbit({ ...EX2, mode: 'sp', sp: 1 }).best.nbt}/${segs(canbit({ ...EX2, mode: 'sp', sp: 1 }).best)}`, '16/5/8/2/2', '14/16 is closer to the end of the bit than 6/8');
    eq(err(canbit({ ...EX2, mode: 'tol', sp: 80 })), 'ok');
    eq(canbit({ ...EX2, mode: 'tol', sp: 0.9 }).sp, null);
    eq(JSON.stringify(canbit({ ...EX2, sp: 0.9 })), JSON.stringify(canbit(EX2)));
  }],

  ['canbit: a clock that cannot make the rate exactly: the error is taken off the tolerance', () => {
    // 10 MHz and 124 kbit/s: 80.645 clock periods per bit, no product of a prescaler and 8 … 25.
    //   9 quanta, BRP 9:  10 MHz / 81 = 123.457 kbit/s, 10000/10044 − 1 = −0.4381 %; tq = 900 ns, Prop_Seg ≥ ⌈800/900⌉ = 1;
    //                     1/3/4 allows 3/(2 · 113) = 1.3274 % → 1.3274 − 0.4381 = 0.8894 %
    //   10 quanta, BRP 8: 125 kbit/s, 1/124 = +0.8065 %; 1/4/4 allows 4/252 = 1.5873 % → 0.7808 %
    const r = canbit({ fHz: 10e6, rate: 124e3, lenM: 50, ...AN });
    eq(err(r), 'ok');
    const b = r.best;
    eq(`${b.nbt}/${b.brp}/${segs(b)}/${b.exact}`, '9/9/1/3/4/3/false');
    near(b.actual, 10e6 / 81, 1e-12);
    near(b.err, 10000 / 10044 - 1, 1e-12);
    near(b.df, 3 / 226, 1e-12);
    near(b.usable, 3 / 226 - 44 / 10044, 1e-9);
    eq((b.usable * 100).toFixed(4), '0.8894');
    const ten = rowOf(r, 10);
    near(ten.err, 1 / 124, 1e-12);
    near(ten.usable, 4 / 252 - 1 / 124, 1e-9);
    eq(ten.valid, true);
    // The error counts with its size, whichever way the rate is off.
    ok(b.err < 0 && ten.err > 0 && b.usable > ten.usable, '−0.44 % against +0.81 %');
    eq(r.ranked.map((x) => `${x.nbt}:${(x.usable * 100).toFixed(3)}`).join(' '), '9:0.889 10:0.781 8:0.679 16:0.444 20:0.194');
    eq(r.ranked.every((x) => !x.exact), true);
    // No bit time is exact: the warning of TI SPRAC35. The rate closest to the target is that of the result here.
    eq(r.exactAny, false);
    eq(r.warnings.join(), 'cn_noExact');
    eq(r.nearest, b);
    // A bit time whose error is as large as its tolerance is of no use: 13 quanta in AN1798 example 2 (see there);
    // one that is further off than any configuration allows gets no segments.
    const ex2 = canbit(EX2);
    eq(`${rowOf(ex2, 13).reason}/${rowOf(ex2, 13).df !== null}/${rowOf(ex2, 10).reason}/${rowOf(ex2, 10).df}`, 'rate/true/rate/null');
    ok(Math.abs(rowOf(ex2, 10).err) > DF_MAX && Math.abs(rowOf(ex2, 13).err) < DF_MAX);

    // An exact bit rate comes before a larger tolerance: a rate offset is paid by every link of the network.
    // 32 MHz, 10 kbit/s, prescaler up to 256.
    //   3200 clock periods per bit: 16 · 200, 20 · 160 and 25 · 128 are exact (8 · 400 and 10 · 320 need a larger prescaler).
    //   16 quanta, BRP 200: exact; 3/6/6 allows 1.25 %                                            ← the result
    //   13 quanta, BRP 246: 13 · 246 = 3198, 3200/3198 − 1 = +0.0625 %; 1/5/6 allows 5/326 = 1.5337 % → 1.4712 %
    const i = canbit({ fHz: 32e6, rate: 10e3, lenM: 10, ...AN, brpMax: 256 });
    eq(`${i.best.nbt}/${i.best.brp}/${segs(i.best)}/${i.best.exact}/${i.best.usable}`, '16/200/3/6/6/4/true/0.0125');
    eq(i.rows.filter((x) => x.exact).map((x) => x.nbt).join(), '16,20,25');
    const more = rowOf(i, 13);
    eq(`${more.brp}/${segs(more)}/${more.exact}/${more.valid}`, '246/1/5/6/4/false/true');
    near(more.err, 2 / 3198, 1e-9);
    near(more.usable, 5 / 326 - 2 / 3198, 1e-9);
    ok(more.usable > i.best.usable, 'the bit time that is passed over keeps more');
    // The exact bit times first (1.25 %, 1 %, 0.8 %), then the others by what they keep.
    eq(i.ranked.map((x) => `${x.nbt}${x.exact ? '' : '~'}`).join(' '), '16 20 25 13~ 14~ 15~ 17~ 18~ 19~ 23~ 21~ 22~ 24~');
    eq(i.ranked.indexOf(more), 3, 'the first of those that are not exact');
    eq(`${i.exactAny}/${i.warnings.length}`, 'true/0', 'the result is exact: nothing to warn about');
    eq(`${rowOf(i, 8).brp}/${rowOf(i, 8).brpLimit}/${rowOf(i, 8).reason}`, '256/high/brpHigh', '8 quanta would need a prescaler of 400');
    // The result is not exact only when no exact bit time is valid. 40 MHz, 50 kbit/s, 1000 m: 800 clock periods per
    // bit; 16 · 50, 20 · 40 and 25 · 32 are exact, but the propagation time of 2 · (5000 ns + 150 ns) = 10.3 µs needs
    // 9, 11 and 13 of their quanta (8 · 100 and 10 · 80 are beyond the prescaler). What is left:
    //   14 quanta, BRP 57: 798 clock periods, +0.2506 %; tq = 1.425 µs, Prop_Seg = ⌈7.23⌉ = 8 → 8/2/3: 2/358 = 0.5587 % → 0.3080 %
    //   15 quanta, BRP 53: 795 clock periods, +0.6289 %; 8/3/3: 3/384 = 0.7813 % → 0.1523 %
    const none = canbit({ fHz: 40e6, rate: 50e3, lenM: 1000, ...AN });
    eq(none.rows.filter((x) => x.exact).map((x) => `${x.nbt}:${x.reason}`).join(' '), '16:prop 20:prop 25:prop');
    eq(`${none.best.nbt}/${none.best.brp}/${segs(none.best)}/${none.best.exact}`, '14/57/8/2/3/2/false');
    near(none.best.err, 800 / 798 - 1, 1e-12);
    near(none.best.usable, 2 / 358 - 2 / 798, 1e-9);
    eq(none.ranked.map((x) => `${x.nbt}:${(x.usable * 100).toFixed(4)}`).join(' '), '14:0.3080 15:0.1523');
    eq(`${none.exactAny}/${none.warnings.join()}`, 'true/cn_long,cn_inexact', 'a warning of its own: the clock can make the rate, but not on this bus');
    // With the classic prescaler of 64 only 25 quanta remain: 25 · 128 is out of reach as well.
    eq(canbit({ fHz: 32e6, rate: 10e3, lenM: 10, ...AN, brpMax: 64 }).none, 'brp');

    // A prescaler that is a whole number but for rounding noise is exact; a real difference is not.
    const noise = canbit({ ...EX2, fHz: 8e6 * (1 + 2e-10) });
    eq(`${noise.best.exact}/${noise.best.err}/${noise.warnings.length}`, 'true/0/0');
    const off = canbit({ ...EX2, fHz: 8e6 * (1 + 1e-6) });
    eq(`${off.best.nbt}/${off.best.exact}/${off.warnings.join()}`, '8/false/cn_noExact');
    near(off.best.err, 1e-6, 1e-6);
    near(off.best.usable, 3 / 202 - 1e-6, 1e-9);
    // 83.333 kbit/s typed with five digits from 16 MHz: 192.0008 clock periods, 12 · 16 = 192 is 4 ppm fast.
    const typed = canbit({ fHz: 16e6, rate: 83333, lenM: 10, ...AN });
    eq(`${typed.best.exact}/${typed.exactAny}/${typed.warnings.join()}`, 'false/false/cn_noExact');
    near(typed.best.err, 4e-6, 1e-3);
    // The largest prescaler: a bit time that needs more gets the largest one, and is of use only if its rate still is.
    const wide = canbit({ fHz: 80e6, rate: 20e3, brpMax: 256 });
    //   4000 clock periods per bit: 16 · 250, 20 · 200 and 25 · 160; 8 and 10 quanta would need 500 and 400.
    eq(wide.rows.map((x) => (x.brpLimit ?? '-')[0]).join(''), 'hhhhhhhh----------', '4000 / 256 = 15.6: from 16 quanta on the prescaler reaches');
    eq(`${rowOf(wide, 15).brp}/${rowOf(wide, 15).reason}`, '256/brpHigh', '15 · 256 = 3840: +4.2 %');
    eq(wide.best.nbt, 16);
    // … and a prescaler just inside the range can be good enough: 4020 clock periods, 15.7 quanta of 256:
    // 16 · 251 = 4016 (+0.1 %) is valid and keeps 1.15 %. The result is 20 · 201 = 4020 all the same: it is exact (1 %).
    const edge = canbit({ fHz: 80.4e6, rate: 20e3, brpMax: 256 });
    eq(`${rowOf(edge, 16).brp}/${rowOf(edge, 16).valid}/${rowOf(edge, 16).exact}`, '251/true/false');
    near(rowOf(edge, 16).usable, 0.0125 - 4 / 4016, 1e-9);
    eq(`${edge.best.nbt}/${edge.best.brp}/${edge.best.exact}/${edge.best.usable}`, '20/201/true/0.01');
    eq(edge.ranked.slice(0, 2).map((x) => x.nbt).join(), '20,16');
    const clamped = canbit({ fHz: 64.4e6, rate: 20e3, brpMax: 128 });
    //   3220 clock periods; 25 quanta would need 128.8 → 129, the largest is 128: 25 · 128 = 3200, +0.625 %; 8/8/8 allows 0.8 %.
    eq(`${rowOf(clamped, 25).brp}/${rowOf(clamped, 25).brpLimit}/${rowOf(clamped, 25).valid}`, '128/high/true');
    near(rowOf(clamped, 25).usable, 0.008 - 20 / 3200, 1e-9);
  }],

  ['canbit: every reason a bit time is of no use, and why no configuration is left', () => {
    // Bit times one by one.
    //   brpLow: 8 MHz and 1 Mbit/s, 17 quanta: the prescaler would be 8/17 = 0.47.
    const ex1 = canbit(EX1);
    eq(`${rowOf(ex1, 17).reason}/${rowOf(ex1, 17).brp}/${rowOf(ex1, 17).prop}`, 'brpLow/1/null');
    near(rowOf(ex1, 17).ideal, 8 / 17, 1e-12);
    //   rate: 9 quanta with the prescaler 1 are 888.9 kbit/s.
    eq(rowOf(ex1, 9).reason, 'rate');
    //   brpHigh: 80 MHz and 10 kbit/s with a prescaler up to 64: 25 quanta would need 320 and get 64: 50 kbit/s.
    const high = canbit({ fHz: 80e6, rate: 10e3 });
    eq(`${rowOf(high, 25).reason}/${rowOf(high, 25).brp}`, 'brpHigh/64');
    near(rowOf(high, 25).ideal, 320, 1e-12);
    near(rowOf(high, 25).err, 4, 1e-12);
    //   prop: 1 Mbit/s over 100 m: 2 · (500 ns + 150 ns) = 1300 ns are 10.4 quanta of 125 ns: Prop_Seg would be 11.
    const far = canbit({ ...EX1, lenM: 100 });
    near(far.tProp, 1300e-9, 1e-12);
    eq(`${rowOf(far, 8).reason}/${rowOf(far, 8).need}/${rowOf(far, 8).prop}`, 'prop/11/null');
    near(rowOf(far, 8).quanta, 10.4, 1e-12);
    //   room: 1 Mbit/s over 30 m: 2 · (150 ns + 150 ns) = 600 ns are 4.8 quanta: Prop_Seg = 5, and 5 + 1 + 2 do not fit
    //   into the 7 quanta after Sync_Seg. A controller with an information processing time of 1 tq gets 5/1/1.
    const tight = canbit({ ...EX1, lenM: 30 });
    eq(`${rowOf(tight, 8).reason}/${rowOf(tight, 8).need}`, 'room/5');
    eq(segs(canbit({ ...EX1, lenM: 30, ipt: 1 }).best), '5/1/1/1');
    eq(segs(canbit({ ...EX1, lenM: 30, ipt: 0 }).best), '5/1/1/1');
    //   span: a target sample point of 99 % at 25 quanta (25 MHz, 1 Mbit/s): 22 quanta before the sample point.
    const late = canbit({ fHz: 25e6, rate: 1e6, mode: 'sp', sp: 0.99 });
    eq(`${rowOf(late, 25).reason}/${rowOf(late, 25).tseg1}/${rowOf(late, 25).prop}`, 'span/22/null');

    // No configuration at all, and why. Numbers that are valid are not an error: the result says what is missing.
    //   clock: 4 MHz for 1 Mbit/s are 4 clock periods per bit; a bit needs 8 quanta.
    const clock = canbit({ fHz: 4e6, rate: 1e6 });
    eq(`${clock.ok}/${clock.best}/${clock.none}/${clock.ranked.length}/${clock.reg}/${clock.tolOk}`, 'true/null/clock/0/null/null');
    eq(reasons(clock), '8:rate 9:brpLow 10:brpLow 11:brpLow 12:brpLow 13:brpLow 14:brpLow 15:brpLow 16:brpLow 17:brpLow 18:brpLow 19:brpLow 20:brpLow 21:brpLow 22:brpLow 23:brpLow 24:brpLow 25:brpLow');
    //   … but a clock that is short of 8 periods by less than the tolerance still works: 7.96 MHz, −0.5 %.
    const short = canbit({ fHz: 7.96e6, rate: 1e6 });
    eq(`${short.none}/${short.best.nbt}/${short.best.brp}`, 'null/8/1');
    near(short.best.err, -0.005, 1e-9);
    near(short.best.usable, 3 / 202 - 0.005, 1e-9);
    //   brp: 80 MHz for 10 kbit/s with a prescaler up to 64: even 25 quanta need 320.
    eq(high.none, 'brp');
    ok(high.rows.every((x) => x.reason === 'brpHigh'));
    // A wider prescaler reaches: 10 · 800 = 8000 is exact and allows 1.5873 %, the largest tolerance there is.
    // 12 · 667 = 8004 is −0.05 % off: 1/5/5 is held to the same 1.5873 % by the upper limit and keeps 1.5373 %.
    const reach = canbit({ fHz: 80e6, rate: 10e3, brpMax: 1024 });
    eq(`${reach.best.nbt}/${reach.best.brp}/${segs(reach.best)}/${reach.best.exact}/${reach.best.usable}`, `10/800/1/4/4/4/true/${4 / 252}`);
    eq(reach.ranked.slice(0, 6).map((x) => `${x.nbt}${x.exact ? '' : '~'}`).join(' '), '10 8 16 20 25 12~');
    eq(`${rowOf(reach, 12).brp}/${segs(rowOf(reach, 12))}/${rowOf(reach, 12).capped}`, '667/1/5/5/4/true');
    near(rowOf(reach, 12).usable, 4 / 252 - 4 / 8004, 1e-9);
    eq(reach.warnings.length, 0);
    //   rate: 9.5 MHz for 1 Mbit/s: 9.5 clock periods are neither 9 (+5.6 %) nor 10 (−5 %).
    const odd = canbit({ fHz: 9.5e6, rate: 1e6 });
    eq(odd.none, 'rate');
    eq(`${odd.nearest.nbt}/${odd.nearest.brp}`, '10/1');
    near(odd.nearest.err, -0.05, 1e-12);
    //   … and a UART crystal: 7.3728 MHz for 125 kbit/s are 58.98 clock periods; 10 · 6 = 60 is the nearest, −1.696 %.
    const uart = canbit({ fHz: 7.3728e6, rate: 125e3, lenM: 10, ...AN });
    eq(`${uart.none}/${uart.nearest.nbt}/${uart.nearest.brp}`, 'rate/10/6');
    near(uart.nearest.err, 7372.8 / 7500 - 1, 1e-12);
    //   prop: 1 Mbit/s over 100 m (above), and over 30 m with an information processing time of 2 tq.
    eq(`${far.none}/${tight.none}`, 'prop/prop');
    eq(far.warnings.length, 0, 'the reason says it: no second warning about the length');
    eq(far.long, true);
    //   sp: 1 Mbit/s over 20 m has one configuration, 4/1/2 with the sample point at 75 %. A target of 50 % asks for a
    //   Phase_Seg2 of 4, which leaves 3 quanta for a Prop_Seg of 4.
    const target = canbit({ ...EX1, mode: 'sp', sp: 0.5 });
    eq(`${target.none}/${rowOf(target, 8).reason}`, 'sp/room');
    eq(canbit({ ...EX1, mode: 'sp', sp: 0.75 }).best.nbt, 8);
    eq(late.none, 'sp', '25 MHz, 1 Mbit/s, 99 %');
    //   … while a bus that is too long in either mode stays a matter of the propagation time.
    eq(canbit({ ...EX1, lenM: 100, mode: 'sp', sp: 0.8 }).none, 'prop');
    // A rate that can be made, but only with all the tolerance of its segments used up, is a matter of the rate:
    // 8.12 MHz for 1 Mbit/s over 10 m: 8 quanta of 123 ns, +1.5 %; 400 ns need 4 of them, and 4/1/2 allows 0.49 %.
    const used = canbit({ ...EX1, fHz: 8.12e6, lenM: 10 });
    eq(`${used.none}/${rowOf(used, 8).reason}/${segs(rowOf(used, 8))}`, 'rate/rate/4/1/2/1');
    ok(rowOf(used, 8).usable < 0 && Math.abs(rowOf(used, 8).err) < DF_MAX);
    // With no configuration a bus that is long for the bit rate is still said to be: 4 MHz, 1 Mbit/s, 100 m.
    eq(canbit({ fHz: 4e6, rate: 1e6, lenM: 100, ...AN }).warnings.join(), 'cn_long');
  }],

  ['canbit: the warnings: a bus long for the bit rate, one sample per bit, no exact rate, a clock outside the tolerance', () => {
    // TI SPRAC35: a propagation time above half the bit time. 10 MHz, 125 kbit/s, 420 m: 2 · (2100 ns + 150 ns) = 4.5 µs
    // of 8 µs. 10 quanta of 800 ns: Prop_Seg = ⌈5.625⌉ = 6, which leaves 1 and 2 quanta for the phase segments.
    const long = canbit({ ...BOSCH, lenM: 420 });
    near(long.tProp, 4.5e-6, 1e-12);
    near(long.propShare, 0.5625, 1e-12);
    eq(`${long.best.nbt}/${segs(long.best)}`, '10/6/1/2/1');
    near(long.best.df, 1 / 256, 1e-12, '1/(2 · (130 − 2)) = 0.39 %');
    eq(long.long, true);
    eq(long.warnings.join(), 'cn_long,cn_ps1');
    eq(reasons(long), '8:room 9:rate 10:ok 11:rate 12:rate 13:rate 14:rate 15:rate 16:prop 17:rate 18:rate 19:rate 20:prop 21:rate 22:rate 23:rate 24:rate 25:rate');
    // Exactly half is not more than half: AN1798 example 1 (500 ns of 1000 ns), also with rounding noise on either side.
    eq(canbit(EX1).long, false);
    eq(canbit({ ...EX1, tNode: 150e-9 * (1 + 1e-12) }).long, false);
    eq(canbit({ ...EX1, tNode: 151e-9 }).long, true);
    eq(canbit({ ...EX2, lenM: 385 }).long, true, '2 · (1925 + 150) = 4150 ns of 8000');
    eq(canbit({ ...EX2, lenM: 385 }).warnings.includes('cn_long'), false, 'no configuration there: the reason is the propagation time');
    eq(canbit({ ...EX2, lenM: 385 }).none, 'prop');
    // NXP AN1798: Phase_Seg1 = 1 allows one sample per bit only.
    eq(canbit(EX1).warnings.includes('cn_ps1'), true);
    eq(canbit(EX2).warnings.includes('cn_ps1'), false);
    eq(canbit(EX2).best.ps1, 3);
    // No exact rate, and exact rates of which none is valid: see the test above.
    eq(canbit({ ...EX2, fHz: 8.01e6 }).warnings.join(), 'cn_noExact');
    // The clock of the node against the usable tolerance: 1.485 % in AN1798 example 2.
    eq(canbit(EX2).tolOk, null, 'nothing entered, nothing checked');
    for (const [tol, pass] of [[0, true], [50e-6, true], [0.005, true], [0.0148, true], [3 / 202, true], [0.0149, false], [0.02, false], [0.5, false]]) {
      const r = canbit({ ...EX2, tol });
      eq(r.tol, tol);
      eq(r.tolOk, pass, `±${tol * 100} %`);
      eq(r.warnings.join(), pass ? '' : 'cn_tolHigh', `±${tol * 100} %`);
    }
    // The rate error is part of it: 10 MHz / 124 kbit/s keeps 0.889 %.
    eq(canbit({ fHz: 10e6, rate: 124e3, lenM: 50, ...AN, tol: 0.0088 }).tolOk, true);
    eq(canbit({ fHz: 10e6, rate: 124e3, lenM: 50, ...AN, tol: 0.009 }).tolOk, false);
    eq(canbit({ fHz: 10e6, rate: 124e3, lenM: 50, ...AN, tol: 0.009 }).warnings.join(), 'cn_noExact,cn_tolHigh');
    // Without a configuration there is nothing to compare with.
    eq(canbit({ fHz: 4e6, rate: 1e6, tol: 0.001 }).tolOk, null);
    // Everything at once, in a fixed order.
    //   10.01 MHz: 10 quanta, +0.1 %, 6/1/2 allows 0.39 %: 0.29 % are left, and the clock is given as ±1 %.
    eq(canbit({ fHz: 10.01e6, rate: 125e3, lenM: 420, ...AN, tol: 0.01 }).warnings.join(), 'cn_long,cn_noExact,cn_ps1,cn_tolHigh');
  }],

  ['canbit: the ranking: an exact bit rate, the sample point when it is the target, the usable tolerance, the larger NBT', () => {
    // 24 MHz, 250 kbit/s, 130 m: 96 clock periods per bit, propagation time 2 · (650 ns + 150 ns) = 1600 ns.
    //   12 quanta of 333 ns: Prop_Seg = ⌈4.8⌉ = 5 → 5/3/3: 3/(2 · 153) = 1/102
    //   16 quanta of 250 ns: Prop_Seg = ⌈6.4⌉ = 7 → 7/4/4: 4/(2 · 204) = 1/102     the same tolerance: the larger NBT first
    //   8 quanta of 500 ns:  Prop_Seg = ⌈3.2⌉ = 4 → 4/1/2: 1/204
    const r = canbit({ fHz: 24e6, rate: 250e3, lenM: 130, ...AN });
    near(r.tProp, 1600e-9, 1e-12);
    eq(`${segs(rowOf(r, 12))} | ${segs(rowOf(r, 16))} | ${segs(rowOf(r, 8))}`, '5/3/3/3 | 7/4/4/4 | 4/1/2/1');
    eq(rowOf(r, 12).usable, rowOf(r, 16).usable);
    near(rowOf(r, 16).usable, 1 / 102, 1e-12);
    eq(r.ranked.map((x) => x.nbt).join(), '16,12,8');
    eq(r.best.nbt, 16);
    eq(rowOf(r, 24).reason, 'prop', '24 quanta of 167 ns would need 10 for Prop_Seg');
    // The order itself, on rows made up for it. `exact`: the bit rate is exactly the target; `sp`: the sample point.
    const row = (nbt, usable, exact = true, sp = 0.75, valid = true) => ({ nbt, usable, exact, sp, valid });
    const order = (rows, ...mode) => ranking(rows, ...mode).map((x) => x.nbt).join();
    // "Largest tolerance" (also what a call without a mode means).
    eq(order([row(8, 0.010), row(10, 0.012), row(16, 0.011)]), '10,16,8', 'the usable tolerance');
    eq(order([row(8, 0.010), row(10, 0.012), row(16, 0.011)], 'tol'), '10,16,8');
    eq(order([row(8, 0.015, false), row(10, 0.010), row(16, 0.001), row(20, 0.016, false)]), '10,16,20,8', 'an exact bit rate before any tolerance; each group by its tolerance');
    eq(order([row(8, 0.010), row(20, 0.010), row(16, 0.010)]), '20,16,8', 'equal tolerances: the larger NBT');
    eq(order([row(8, 0.010, false), row(20, 0.010, false), row(16, 0.010, false)]), '20,16,8', 'the same among those that are not exact');
    eq(order([row(8, 0.010, true, 0.9), row(10, 0.012, true, 0.5)], 'tol', 0.9), '10,8', 'the sample point is not looked at in this mode');
    eq(order([row(8, 0.02, true, 0.75, false), row(10, 0.001), row(12, 0.5, true, 0.75, false)]), '10', 'rows that are not valid are left out');
    eq(order([]), '');
    // "Target sample point": the distance to the target comes before the tolerance.
    eq(order([row(8, 0.012, true, 0.75), row(16, 0.007, true, 0.8125), row(20, 0.009, true, 0.70)], 'sp', 0.8), '16,8,20', 'the closest sample point');
    eq(order([row(8, 0.012, true, 0.75), row(10, 0.008, true, 0.85), row(16, 0.012, true, 0.85)], 'sp', 0.8), '16,8,10', 'the same distance on either side: the larger tolerance, then the larger NBT');
    eq(order([row(8, 0.012, true, 0.75), row(10, 0.012, true, 0.85), row(16, 0.012, true, 0.75)], 'sp', 0.8), '16,10,8');
    eq(order([row(15, 0.02, false, 0.8), row(8, 0.001, true, 0.5), row(16, 0.002, true, 0.6)], 'sp', 0.8), '16,8,15', 'an exact bit rate before the sample point as well');
    eq(order([row(9, 0.01, false, 0.78), row(15, 0.001, false, 0.8)], 'sp', 0.8), '15,9', 'and the sample point inside the group that is not exact');
    // Distances that differ by rounding noise are the same distance: 0.7 + 0.1 is 0.7999999999999999.
    ok(0.7 + 0.1 !== 0.8, 'two spellings of 80 %');
    eq(order([row(10, 0.009, true, 0.7 + 0.1), row(20, 0.008, true, 0.8)], 'sp', 0.8), '10,20', 'the tolerance decides, not the last digit of the distance');
    eq(order([row(20, 0.008, true, 0.7 + 0.1), row(10, 0.008, true, 0.8)], 'sp', 0.8), '20,10', 'and with equal tolerances the larger NBT');
    const rows = [row(8, 0.010), row(10, 0.012)];
    ranking(rows);
    eq(rows.map((x) => x.nbt).join(), '8,10', 'the list given is not reordered');
    // The ranking of results, against the one rebuilt from its rules, in both modes.
    for (const p of [EX1, EX2, BOSCH, { fHz: 32e6, rate: 10e3, lenM: 10, ...AN, brpMax: 256 }, { fHz: 80e6, rate: 10e3, brpMax: 1024 }, { fHz: 10e6, rate: 124e3, lenM: 50, ...AN }, { fHz: 12e6, rate: 100e3, lenM: 20, ...AN }]) {
      eq(canbit(p).ranked.map((x) => x.nbt).join(), rankRef(canbit(p).rows).map((x) => x.nbt).join(), JSON.stringify(p));
      for (const sp of [0.5, 0.625, 0.75, 0.8, 0.875, 0.9]) {
        const q = canbit({ ...p, mode: 'sp', sp });
        eq(q.ranked.map((x) => x.nbt).join(), rankRef(q.rows, sp).map((x) => x.nbt).join(), `${JSON.stringify(p)} at ${sp}`);
        eq(q.best ?? null, rankRef(q.rows, sp)[0] ?? null);
      }
    }
    // The rows of a result stay in the order of NBT; the ranking is a list of its own.
    eq(r.rows.map((x) => x.nbt).join(), '8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25');
    ok(r.ranked.every((x) => r.rows.includes(x)), 'the same entries');
  }],

  ['canbit: segment limits: Prop_Seg and Phase_Seg1 as two fields of 8 tq, or their sum TSEG1 as one number of 16 tq', () => {
    // Bosch: the table of ranges (1 … 8 tq each) is the minimum the protocol requires, and most implementations are
    // programmed with the sum of Prop_Seg and Phase_Seg1 as one number, TSEG1: four bits, 1 … 16 tq. A controller that
    // is given the sum does not know its parts, so the part the propagation takes may be longer than 8 tq:
    //   sep  Prop_Seg 1 … 8, Phase_Seg1 1 … 8          sum  Prop_Seg 1 … 15, Phase_Seg1 1 … 8, Prop_Seg + Phase_Seg1 ≤ 16
    eq(`${SEGS}/${PROP_MAX.sep}/${PROP_MAX.sum}/${SEG_MAX}/${REG_MAX.tseg1}`, 'sep,sum/8/15/8/16');
    eq(canbit(EX2).seg, 'sep', 'separate fields unless the option says otherwise');

    // 500 kbit/s over 100 m from a 16 MHz clock (5 ns/m, node delay 150 ns, IPT 2 tq):
    //   t_prop = 2 · (500 ns + 150 ns) = 1300 ns; 32 clock periods per bit are 8 · 4 or 16 · 2.
    //   8 quanta of 250 ns:  ⌈5.2⌉ = 6 for Prop_Seg, and 6 + 1 + 2 do not fit into the 7 quanta after Sync_Seg
    //   16 quanta of 125 ns: ⌈10.4⌉ = 11 for Prop_Seg, more than a field of 8 tq holds
    const LONG = { fHz: 16e6, rate: 500e3, lenM: 100, ...AN };
    const sep = canbit(LONG);
    eq(`${sep.seg}/${sep.best}/${sep.none}/${sep.ranked.length}/${sep.reg}`, 'sep/null/prop/0/null');
    near(sep.tProp, 1300e-9, 1e-15);
    eq(`${rowOf(sep, 8).reason}/${rowOf(sep, 8).need}/${rowOf(sep, 8).brp} | ${rowOf(sep, 16).reason}/${rowOf(sep, 16).need}/${rowOf(sep, 16).brp}`, 'room/6/4 | prop/11/2');
    near(rowOf(sep, 16).quanta, 10.4, 1e-12);
    eq(sep.warnings.length, 0, 'the reason says it');
    // With TSEG1 as one number the 15 quanta after Sync_Seg are 11 + 2 + 2, SJW 2:
    //   I: 2 / (2 · (13 · 16 − 2)) = 2/412 = 0.4854 %     II: 2 / (20 · 16) = 2/320 = 0.625 %     sample point 14/16 = 87.5 %
    const sum = canbit({ ...LONG, seg: 'sum' });
    const b = sum.best;
    eq(`${sum.seg}/${sum.none}/${b.nbt}/${b.brp}/${segs(b)}/${b.need}/${b.tseg1}/${b.exact}/${b.sp}`, 'sum/null/16/2/11/2/2/2/11/13/true/0.875');
    near(b.tq, 125e-9, 1e-15);
    near(sum.tProp, 1300e-9, 1e-15);
    eq(`${b.df1}/${b.df2}/${b.df}/${b.usable}/${b.capped}`, `${2 / 412}/${2 / 320}/${2 / 412}/${2 / 412}/false`);
    eq(`${(b.df1 * 100).toFixed(4)}/${(b.df2 * 100).toFixed(4)}/${(b.usable * 100).toFixed(4)}`, '0.4854/0.6250/0.4854');
    eq(b.tried, 3, '11/1/3, 11/2/2 and 12/1/2');
    eq(allSplits(16, 11, 2, 'sum').map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(' '), '11/1/3 11/2/2 12/1/2');
    ok(1300e-9 <= b.prop * b.tq && 1300e-9 > (b.prop - 1) * b.tq, '1300 ns of the 1375 ns of Prop_Seg');
    //   BTR0 = (2 − 1) · 64 + (2 − 1) = 65 = 0x41     BTR1 = (2 − 1) · 16 + (11 + 2 − 1) = 28 = 0x1C
    eq(JSON.stringify(sum.reg), '{"btr0":65,"btr1":28}');
    eq(`${sum.reg.btr0.toString(16)}/${sum.reg.btr1.toString(16)}`, '41/1c');
    //   1300 ns are more than half of the 2000 ns of the bit: long for the rate. Phase_Seg1 = 2: three samples are possible.
    eq(`${sum.long}/${sum.warnings.join()}`, 'true/cn_long');
    near(sum.propShare, 0.65, 1e-12);
    eq(`${sum.ranked.length}/${rowOf(sum, 8).reason}`, '1/room', '8 quanta stay out: there the room is missing, not the range');
    // The result with separate fields carries this configuration as the only one there is.
    eq(`${sep.altOnly}/${sep.altBetter}/${sep.altWhy}`, 'true/false/only');
    eq(JSON.stringify(sep.alt), JSON.stringify(b));
    eq(`${sum.alt}/${sum.altOnly}/${sum.altBetter}/${sum.altWhy}`, 'null/false/false/null', 'under the wider limits there is nothing to compare with');

    // The other pairs of that kind from 16 MHz: no configuration with separate fields, one with TSEG1 as one number.
    //   1 Mbit/s over 40 m:  700 ns are 11.2 quanta of 62.5 ns → 12/1/2, SJW 1: 1/(2 · 206) = 0.2427 %; one sample per bit
    const m1 = canbit({ fHz: 16e6, rate: 1e6, lenM: 40, ...AN, seg: 'sum' });
    eq(`${m1.best.nbt}/${m1.best.brp}/${segs(m1.best)}/${m1.best.need}/${m1.best.sp}/${m1.best.df}`, `16/1/12/1/2/1/12/0.875/${1 / 412}`);
    near(m1.tProp, 700e-9, 1e-15);
    eq(`${m1.warnings.join()}/${JSON.stringify(m1.reg)}`, 'cn_long,cn_ps1/{"btr0":0,"btr1":28}');
    const m1sep = canbit({ fHz: 16e6, rate: 1e6, lenM: 40, ...AN });
    eq(`${m1sep.none}/${rowOf(m1sep, 8).reason}/${rowOf(m1sep, 8).need}/${rowOf(m1sep, 16).reason}/${rowOf(m1sep, 16).need}/${m1sep.altOnly}`, 'prop/room/6/prop/12/true');
    eq(JSON.stringify(m1sep.alt), JSON.stringify(m1.best));
    //   250 kbit/s over 250 m: 2800 ns are 11.2 quanta of 250 ns → 12/1/2;   125 kbit/s over 500 m: 5300 ns are 10.6 quanta of 500 ns → 11/2/2
    for (const [rate, lenM, want] of [[250e3, 250, '16/4/12/1/2/1'], [125e3, 500, '16/8/11/2/2/2']]) {
      const one = canbit({ fHz: 16e6, rate, lenM, ...AN, seg: 'sum' });
      eq(`${one.best.nbt}/${one.best.brp}/${segs(one.best)}`, want, `${rate} bit/s over ${lenM} m`);
      eq(`${canbit({ fHz: 16e6, rate, lenM, ...AN }).none}/${canbit({ fHz: 16e6, rate, lenM, ...AN }).altOnly}`, 'prop/true', `${rate} bit/s over ${lenM} m`);
    }

    // Both options have a configuration, and TSEG1 as one number a better one: 8 MHz, 100 kbit/s, 500 m.
    //   80 clock periods per bit; t_prop = 2 · (2500 ns + 150 ns) = 5300 ns.
    //   10 quanta of 1 µs:    ⌈5.3⌉ = 6 → 6/1/2: 1/(2 · 128) = 0.3906 %         (8 quanta of 1.25 µs: 5 + 1 + 2 do not fit)
    //   16 quanta of 625 ns:  ⌈8.48⌉ = 9 → 9/3/3: 3/(2 · 205) = 0.7317 %        only with TSEG1 as one number
    //   20 quanta of 500 ns:  ⌈10.6⌉ = 11 → 11/4/4: 4/(2 · 256) = 0.7813 %      only with TSEG1 as one number
    const B = { fHz: 8e6, rate: 100e3, lenM: 500, ...AN };
    const bSep = canbit(B);
    const bSum = canbit({ ...B, seg: 'sum' });
    eq(`${bSep.best.nbt}/${segs(bSep.best)}/${bSep.best.df}/${bSep.ranked.length}`, `10/6/1/2/1/${1 / 256}/1`);
    eq(`${rowOf(bSep, 16).reason}/${rowOf(bSep, 16).need}/${rowOf(bSep, 20).reason}/${rowOf(bSep, 20).need}`, 'prop/9/prop/11');
    eq(`${bSum.best.nbt}/${segs(bSum.best)}/${bSum.best.df}`, `20/11/4/4/4/${4 / 512}`);
    eq(bSum.ranked.map((x) => `${x.nbt}:${segs(x)}:${(x.usable * 100).toFixed(4)}`).join(' '), '20:11/4/4/4:0.7813 16:9/3/3/3:0.7317 10:6/1/2/1:0.3906');
    eq(`${bSep.altOnly}/${bSep.altBetter}/${bSep.altWhy}`, 'false/true/tol');
    eq(JSON.stringify(bSep.alt), JSON.stringify(bSum.best));
    eq(`${bSum.altBetter}/${bSum.alt}`, 'false/null');
    eq(JSON.stringify(rowOf(bSum, 10)), JSON.stringify(rowOf(bSep, 10)), 'a bit time both options allow has the same segments under either');
    // The comparison follows the ranking of the mode, without its last rule (the larger NBT only breaks ties).
    //   a target sample point of 87.5 %: 10 quanta stay at 80 % (6/1/2); with TSEG1 as one number 16 quanta reach it (9/4/2)
    const bSp = canbit({ ...B, mode: 'sp', sp: 0.875 });
    eq(`${bSp.best.nbt}/${segs(bSp.best)}/${bSp.best.sp}/${bSp.spMiss}`, '10/6/1/2/1/0.8/true');
    eq(`${bSp.altBetter}/${bSp.altWhy}/${bSp.alt.nbt}/${segs(bSp.alt)}/${bSp.alt.sp}`, 'true/sp/16/9/4/2/2/0.875');
    //   … and a target that 10 quanta meet (80 %): 20 quanta meet it as well, with twice the tolerance
    const bSp80 = canbit({ ...B, mode: 'sp', sp: 0.8 });
    eq(`${bSp80.best.nbt}/${bSp80.best.sp}/${bSp80.altWhy}/${bSp80.alt.nbt}/${segs(bSp80.alt)}/${bSp80.alt.sp}`, '10/0.8/tol/20/11/4/4/4/0.8');
    //   … and a target no bit time meets with separate fields (70 %): 20 quanta as 11/2/6
    const bSp70 = canbit({ ...B, mode: 'sp', sp: 0.7 });
    eq(`${bSp70.best}/${bSp70.none}/${bSp70.altOnly}/${bSp70.alt.nbt}/${segs(bSp70.alt)}/${bSp70.alt.sp}`, 'null/sp/true/20/11/2/6/2/0.7');
    //   an exact bit rate: 40 MHz, 50 kbit/s, 1000 m has only bit times that are not exact with separate fields (see
    //   the test of the rate error); with TSEG1 as one number the exact 20 · 40 is valid (11/4/4).
    const exact = canbit({ fHz: 40e6, rate: 50e3, lenM: 1000, ...AN });
    eq(`${exact.best.exact}/${exact.altBetter}/${exact.altWhy}/${exact.alt.nbt}/${exact.alt.brp}/${segs(exact.alt)}/${exact.alt.exact}`, 'false/true/exact/20/40/11/4/4/4/true');
    //   the same tolerance in a larger NBT is not better: 12 MHz, 100 kbit/s, 500 m. 15 quanta as 8/3/3 allow 3/384, and
    //   20 quanta as 11/4/4 allow 4/512: both 1/128.
    const tie = canbit({ fHz: 12e6, rate: 100e3, lenM: 500, ...AN });
    const tieSum = canbit({ fHz: 12e6, rate: 100e3, lenM: 500, ...AN, seg: 'sum' });
    eq(`${tie.best.nbt}/${segs(tie.best)}/${tie.best.usable} | ${tieSum.best.nbt}/${segs(tieSum.best)}/${tieSum.best.usable}`, '15/8/3/3/3/0.0078125 | 20/11/4/4/4/0.0078125');
    eq(`${tie.alt}/${tie.altOnly}/${tie.altBetter}/${tie.altWhy}`, 'null/false/false/null');
    // A short bus has nothing to gain: the examples of the sources are the same under both, and nothing is said.
    for (const p of [EX1, EX2, BOSCH]) {
      const wide = canbit({ ...p, seg: 'sum' });
      eq(`${wide.best.nbt}/${wide.best.brp}/${segs(wide.best)}/${wide.best.usable}`, `${canbit(p).best.nbt}/${canbit(p).best.brp}/${segs(canbit(p).best)}/${canbit(p).best.usable}`);
      eq(`${canbit(p).alt}/${canbit(p).altOnly}/${canbit(p).altBetter}`, 'null/false/false');
    }

    // "Largest tolerance" under the wider limits, against every split tried here: every bit time, every length
    // Prop_Seg may need (up to one more than it can have) and every information processing time.
    let compared = 0;
    let longer = 0;
    for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) {
      for (let need = 0; need <= 16; need++) {
        for (const ipt of IPT_VALUES) {
          const where = `NBT ${nbt}, need ${need}, IPT ${ipt}`;
          const got = segmentsForTolerance(nbt, need, ipt, 'sum');
          const want = bruteBest(nbt, need, ipt, 'sum');
          if (need > 15) { eq(`${got.ok}/${got.reason}`, 'false/prop', where); continue; }
          if (!want) { eq(`${got.ok}/${got.reason}`, 'false/room', where); continue; }
          compared++;
          eq(`${got.ok}/${got.prop}/${got.ps1}/${got.ps2}/${got.sjw}`, `true/${want.prop}/${want.ps1}/${want.ps2}/${want.sjw}`, where);
          eq(got.df, want.df, where);
          eq(got.tried, want.count, where);
          ok(allSplits(nbt, need, ipt, 'sum').every((x) => x.df <= got.df), `${where}: the maximum`);
          ok(got.prop >= Math.max(1, need) && got.prop <= 15 && got.ps1 >= 1 && got.ps1 <= 8 && got.ps2 >= Math.max(1, ipt) && got.ps2 <= 8 && got.prop + got.ps1 <= 16, `${where}: ranges`);
          eq(1 + got.prop + got.ps1 + got.ps2, nbt, where);
          eq(got.tseg1, got.prop + got.ps1, where);
          if (got.prop > 8) longer++;
          // With separate fields: the same call without the option, and the same as naming it.
          const narrow = segmentsForTolerance(nbt, need, ipt);
          eq(JSON.stringify(segmentsForTolerance(nbt, need, ipt, 'sep')), JSON.stringify(narrow), where);
          // A bit time that has a split with separate fields gains no tolerance from the wider limits (every split with a
          // Prop_Seg above 8 tq has one with 8 tq whose phase segments are at least as long); the others gain a split.
          if (narrow.ok) eq(got.df, narrow.df, `${where}: no more tolerance`);
          else eq(narrow.reason, need > 8 ? 'prop' : 'room', where);
          if (narrow.ok && got.prop !== narrow.prop) ok(got.prop > narrow.prop && got.prop > 8, `${where}: on a tie the longer Prop_Seg`);
        }
      }
    }
    ok(compared > 600 && longer > 300, `combinations compared (${compared}), ${longer} of them with a Prop_Seg above 8 tq`);
    eq(segmentsForTolerance(8, 6, 2, 'sum').reason, 'room', '6 + 1 + 2 quanta do not fit into 7, whatever the limit');
    // The order of the rules over the wider ranges. 25 quanta: 8/8/8, 9/7/8 and 10/6/8 all allow 4/500 (condition II);
    // the longest Prop_Seg it is. With separate fields 8/8/8 is the only split.
    eq(allSplits(25, 1, 2, 'sum').filter((x) => x.df === 0.008).map((x) => `${x.prop}/${x.ps1}/${x.ps2}`).join(' '), '8/8/8 9/7/8 10/6/8');
    eq(`${segs(segmentsForTolerance(25, 1, 2, 'sum'))} | ${segs(segmentsForTolerance(25, 1, 2))}`, '10/6/8/4 | 8/8/8/4');
    eq(`${segmentsForTolerance(25, 1, 2, 'sum').sp}/${segmentsForTolerance(25, 1, 2).sp}`, '0.68/0.68', 'the sample point is the same');
    // The longest Prop_Seg there is: 15 quanta, next to a Phase_Seg1 of 1.
    eq(`${segs(segmentsForTolerance(25, 15, 2, 'sum'))} | ${segs(segmentsForTolerance(18, 15, 0, 'sum'))} | ${segs(segmentsForTolerance(19, 15, 2, 'sum'))}`, '15/1/8/1 | 15/1/1/1 | 15/1/2/1');
    eq(`${segmentsForTolerance(25, 16, 2, 'sum').reason}/${segmentsForTolerance(17, 15, 0, 'sum').reason}/${segmentsForTolerance(18, 15, 2, 'sum').reason}`, 'prop/room/room');

    // A target sample point under the wider limits: Phase_Seg2 as before; TSEG1 = NBT − 1 − Phase_Seg2 may be 16 at most;
    // Prop_Seg = max(1, needed, TSEG1 − 8). Against the segments worked out in whole numbers.
    let targets = 0;
    const seen = { ok: 0, prop: 0, span: 0, room: 0 };
    for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) {
      for (let need = 0; need <= 16; need++) {
        for (const ipt of IPT_VALUES) {
          for (const permille of [1, 250, 500, 600, 667, 700, 750, 800, 812, 850, 875, 900, 950, 990, 1000]) {
            const where = `NBT ${nbt}, need ${need}, IPT ${ipt}, target ${permille / 10} %`;
            const got = segmentsForSample(nbt, need, ipt, permille / 1000, 'sum');
            const want = sampleRef(nbt, need, ipt, permille, 'sum');
            targets++;
            if (typeof want === 'string') { seen[want]++; eq(`${got.ok}/${got.reason}`, `false/${want}`, where); continue; }
            seen.ok++;
            eq(`${got.ok}/${got.prop}/${got.ps1}/${got.ps2}/${got.sjw}`, `true/${want.prop}/${want.ps1}/${want.ps2}/${want.sjw}`, where);
            ok(got.prop >= Math.max(1, need) && got.prop <= 15 && got.ps1 >= 1 && got.ps1 <= 8 && got.ps2 >= Math.max(1, ipt) && got.ps2 <= 8 && got.prop + got.ps1 <= 16, `${where}: ranges`);
            near(got.sp, (nbt - got.ps2) / nbt, 1e-15, where);
            // What both limits allow is the same under either.
            if (need <= 8) eq(JSON.stringify(got), JSON.stringify(segmentsForSample(nbt, need, ipt, permille / 1000)), `${where}: as with separate fields`);
          }
        }
      }
    }
    ok(targets > 12000 && seen.ok > 4000 && seen.prop > 700 && seen.span > 800 && seen.room > 3000, `targets compared (${targets}: ${JSON.stringify(seen)})`);
    // 87.5 % at 16 quanta with 11 for the propagation: 16 · 0.125 = 2 → TSEG1 = 13 → 11/2/2. With separate fields: not valid.
    eq(`${segs(segmentsForSample(16, 11, 2, 0.875, 'sum'))}/${segmentsForSample(16, 11, 2, 0.875, 'sum').sp} | ${segmentsForSample(16, 11, 2, 0.875).reason}`, '11/2/2/2/0.875 | prop');
    // … which is the fourth example with that target, through the calculator.
    const sp875 = canbit({ ...LONG, seg: 'sum', mode: 'sp', sp: 0.875 });
    eq(`${sp875.best.nbt}/${segs(sp875.best)}/${sp875.best.sp}/${sp875.warnings.join()}`, '16/11/2/2/2/0.875/cn_long');
    eq(canbit({ ...LONG, mode: 'sp', sp: 0.875 }).altOnly, true);
    // A target of 80 % there: 16 · 0.2 = 3.2 → 3 → TSEG1 = 12 → 11/1/3, the sample point at 81.25 %.
    eq(`${segs(canbit({ ...LONG, seg: 'sum', mode: 'sp', sp: 0.8 }).best)}/${canbit({ ...LONG, seg: 'sum', mode: 'sp', sp: 0.8 }).best.sp}`, '11/1/3/1/0.8125');
    // A target that needs more than 16 quanta before the sample point is not valid under either limit: 25 quanta at 90 %
    // (Phase_Seg2 = 3, TSEG1 = 21). 25 MHz, 1 Mbit/s and a node delay of 210 ns (420 ns are 10.5 quanta of 40 ns):
    const late = segmentsForSample(25, 11, 2, 0.9, 'sum');
    eq(`${late.ok}/${late.reason}/${late.tseg1}`, 'false/span/21');
    const lateAll = canbit({ fHz: 25e6, rate: 1e6, lenM: 0, tNode: 210e-9, seg: 'sum', mode: 'sp', sp: 0.9 });
    eq(`${lateAll.none}/${rowOf(lateAll, 25).reason}/${rowOf(lateAll, 25).tseg1}/${rowOf(lateAll, 25).need}`, 'sp/span/21/11');
    //   … 70 % asks for Phase_Seg2 = 8 and TSEG1 = 16: 11/5/8, the sample point at 68 %. "Largest tolerance" finds the same.
    const fits = canbit({ fHz: 25e6, rate: 1e6, lenM: 0, tNode: 210e-9, seg: 'sum', mode: 'sp', sp: 0.7 });
    eq(`${segs(fits.best)}/${fits.best.sp}/${fits.best.tseg1}`, '11/5/8/4/0.68/16');
    eq(segs(canbit({ fHz: 25e6, rate: 1e6, lenM: 0, tNode: 210e-9, seg: 'sum' }).best), '11/5/8/4');
    near(fits.best.df, 5 / 634, 1e-15, 'I: 5/(2 · (325 − 8)); II: 4/500');

    // The same through the calculator, for inputs drawn at random: under the wider limits every bit time has the
    // segments of the search over all splits, and what the result with separate fields says about the other option
    // is the result of that option.
    const next = sequence(20261213);
    const pick = (list) => list[Math.floor(next() * list.length)];
    const flags = { none: 0, only: 0, tol: 0, sp: 0, exact: 0 };
    let rows = 0;
    for (let i = 0; i < 600; i++) {
      const mode = pick(MODES);
      const rate = pick([20e3, 50e3, 100e3, 125e3, 250e3, 500e3, 800e3, 1e6]);
      const tNode = pick([60e-9, 150e-9, 250e-9]);
      // A bus whose propagation time is between a seventh of the bit time and nearly all of it: where the limits matter.
      const share = 0.15 + next() * 0.8;
      const p = {
        fHz: pick([8e6, 10e6, 12e6, 16e6, 20e6, 24e6, 32e6, 36e6, 40e6, 48e6, 80e6]) * (next() < 0.15 ? 1 + (next() - 0.5) * 0.01 : 1),
        rate,
        lenM: Math.max(0, Math.round((share / rate / 2 - tNode) / 5e-9)),
        ...AN,
        tNode,
        ipt: pick(IPT_VALUES),
        brpMax: pick([64, 256]),
        mode,
        ...(mode === 'sp' ? { sp: pick([0.5, 0.625, 0.7, 0.75, 0.8, 0.875, 0.9]) } : {}),
      };
      const where = JSON.stringify(p);
      const narrow = canbit(p);
      const wide = canbit({ ...p, seg: 'sum' });
      eq(`${err(narrow)}/${err(wide)}`, 'ok/ok', where);
      for (const x of wide.rows) {
        if (x.prop === null) continue;
        rows++;
        if (mode === 'tol') {
          const want = bruteBest(x.nbt, x.need, p.ipt, 'sum');
          eq(`${segs(x)}/${x.df}`, `${want.prop}/${want.ps1}/${want.ps2}/${want.sjw}/${want.df}`, `${where} NBT ${x.nbt}`);
        }
        ok(x.prop >= Math.max(1, x.need) && x.prop <= 15 && x.ps1 <= 8 && x.prop + x.ps1 <= 16 && 1 + x.prop + x.ps1 + x.ps2 === x.nbt, `${where} NBT ${x.nbt}: ranges`);
        if (x.valid) ok(narrow.tProp <= x.prop * x.tq * (1 + 1e-9), `${where} NBT ${x.nbt}: Prop_Seg covers the propagation time`);
        // A bit time that is valid with separate fields is valid here, with the same tolerance.
        const same = rowOf(narrow, x.nbt);
        if (same.valid) eq(`${x.valid}/${x.usable}`, `true/${same.usable}`, `${where} NBT ${x.nbt}: as with separate fields`);
        else if (x.valid) ok(x.need > 8 && x.prop > 8 && same.reason === 'prop', `${where} NBT ${x.nbt}: valid only because Prop_Seg may be longer`);
      }
      eq(wide.ranked.map((x) => x.nbt).join(), rankRef(wide.rows, p.sp ?? null).map((x) => x.nbt).join(), `${where}: ranking`);
      ok(wide.ranked.length >= narrow.ranked.length, `${where}: no bit time is lost`);
      eq(`${wide.alt}/${wide.altOnly}/${wide.altBetter}/${wide.altWhy}`, 'null/false/false/null', where);
      // The flags of the result with separate fields.
      const a = narrow.best;
      const o = wide.best;
      let want = null;
      if (o && !a) want = 'only';
      else if (o && a) {
        const dist = (x) => (mode === 'sp' ? Math.abs(x.sp - p.sp) : 0);
        if (o.exact !== a.exact) want = o.exact ? 'exact' : null;
        else if (Math.abs(dist(a) - dist(o)) > 1e-12) want = dist(o) < dist(a) ? 'sp' : null;
        else if (o.usable - a.usable > 1e-12) want = 'tol';
      }
      eq(narrow.altWhy, want, where);
      eq(`${narrow.altOnly}/${narrow.altBetter}`, `${want === 'only'}/${want !== null && want !== 'only'}`, where);
      eq(JSON.stringify(narrow.alt), JSON.stringify(want ? o : null), where);
      if (want) ok(o.prop > 8 && o.need > 8, `${where}: what is told has a Prop_Seg above 8 tq`);
      if (want === 'only') ok(narrow.none === 'prop' || narrow.none === 'sp', `${where}: only the propagation time or the target can stand in the way`);
      if (!a && !o) eq(narrow.none, wide.none === 'prop' || wide.none === 'sp' ? narrow.none : wide.none, where);
      flags[want ?? 'none']++;
    }
    ok(rows > 800, `bit times compared under the wider limits (${rows})`);
    ok(flags.none > 150 && flags.only > 15 && flags.tol > 8 && flags.sp > 3 && flags.exact > 0, `what the other option changes, each kind met (${JSON.stringify(flags)})`);
  }],

  ['canbit: the two register bytes of the classic layout', () => {
    // Bosch: Bit Timing Register 0 = (SJW − 1) · 64 + (BRP − 1), Bit Timing Register 1 = (Phase_Seg2 − 1) · 16 + (Phase_Seg1 + Prop_Seg − 1).
    // SJW 3, BRP 8, Prop_Seg 1, Phase_Seg1 3, Phase_Seg2 3:  BTR0 = 2 · 64 + 7 = 135 = 0x87,  BTR1 = 2 · 16 + 3 = 35 = 0x23.
    const reg = registers({ sjw: 3, brp: 8, prop: 1, ps1: 3, ps2: 3 });
    eq(`${reg.btr0}/${reg.btr1}`, '135/35');
    eq(`${reg.btr0.toString(16)}/${reg.btr1.toString(16)}`, '87/23');
    // These are the values of AN1798 example 2.
    eq(JSON.stringify(canbit(EX2).reg), '{"btr0":135,"btr1":35}');
    // Example 1: SJW 1, BRP 1, 4/1/2:  BTR0 = 0,  BTR1 = 1 · 16 + 4 = 20 = 0x14.
    eq(JSON.stringify(canbit(EX1).reg), '{"btr0":0,"btr1":20}');
    // The case of the Bosch paper: SJW 4, BRP 8, 1/4/4:  BTR0 = 3 · 64 + 7 = 199 = 0xC7,  BTR1 = 3 · 16 + 4 = 52 = 0x34.
    eq(JSON.stringify(canbit(BOSCH).reg), '{"btr0":199,"btr1":52}');
    // Every field is its value minus one, in its own bits: 2 bits SJW and 6 bits BRP; 3 bits TSEG2 and 4 bits TSEG1.
    for (const [sjw, brp, prop, ps1, ps2] of [[1, 1, 1, 1, 1], [4, 64, 8, 8, 8], [2, 33, 5, 2, 7], [4, 5, 3, 6, 6], [1, 64, 8, 1, 2]]) {
      const x = registers({ sjw, brp, prop, ps1, ps2 });
      eq(x.btr0 >> 6, sjw - 1, 'SJW');
      eq(x.btr0 & 63, brp - 1, 'BRP');
      eq(x.btr1 >> 4, ps2 - 1, 'TSEG2');
      eq(x.btr1 & 15, prop + ps1 - 1, 'TSEG1');
      ok(x.btr0 >= 0 && x.btr0 <= 255 && x.btr1 >= 0 && x.btr1 <= 127, 'one byte each');
    }
    eq(JSON.stringify(registers({ sjw: 4, brp: 64, prop: 8, ps1: 8, ps2: 8 })), '{"btr0":255,"btr1":127}');
    eq(JSON.stringify(REG_MAX), '{"brp":64,"tseg1":16,"tseg2":8}');
    // The second byte holds Prop_Seg and Phase_Seg1 only as their sum, so a Prop_Seg above 8 tq has its place in it
    // as long as the sum is 16 at most. 16 MHz, 500 kbit/s, 100 m with TSEG1 as one number: SJW 2, BRP 2, 11/2/2:
    //   BTR0 = 1 · 64 + 1 = 65 = 0x41,  BTR1 = 1 · 16 + (13 − 1) = 28 = 0x1C.
    eq(JSON.stringify(registers({ sjw: 2, brp: 2, prop: 11, ps1: 2, ps2: 2 })), '{"btr0":65,"btr1":28}');
    eq(JSON.stringify(canbit({ fHz: 16e6, rate: 500e3, lenM: 100, ...AN, seg: 'sum' }).reg), '{"btr0":65,"btr1":28}');
    eq(JSON.stringify(registers({ sjw: 1, brp: 1, prop: 15, ps1: 1, ps2: 8 })), '{"btr0":0,"btr1":127}', 'TSEG1 = 16');
    eq(registers({ sjw: 1, brp: 1, prop: 15, ps1: 2, ps2: 8 }), null, 'TSEG1 = 17 has no place in four bits');
    eq(JSON.stringify(registers({ sjw: 2, brp: 2, prop: 11, ps1: 2, ps2: 2 })), JSON.stringify(registers({ sjw: 2, brp: 2, prop: 5, ps1: 8, ps2: 2 })), 'the bytes do not tell the two parts of TSEG1 apart');
    // A prescaler above 64 has no place in six bits: no bytes are given.
    eq(registers({ sjw: 4, brp: 65, prop: 1, ps1: 4, ps2: 4 }), null);
    const wide = canbit({ fHz: 80e6, rate: 20e3, brpMax: 256 });
    eq(`${wide.best.nbt}/${wide.best.brp}/${wide.reg}`, '16/250/null');
    // Values that are no segment lengths give nothing either.
    for (const bad of [{ brp: 0 }, { sjw: 5 }, { sjw: 0 }, { ps2: 9 }, { prop: 9, ps1: 8 }, { brp: 1.5 }, { ps1: NaN }, { prop: undefined }]) {
      eq(registers({ sjw: 3, brp: 8, prop: 1, ps1: 3, ps2: 3, ...bad }), null, JSON.stringify(bad));
    }
    // The result carries them only when there is a configuration.
    eq(canbit({ fHz: 4e6, rate: 1e6 }).reg, null);
  }],

  ['canbit: a quotient within rounding noise of a whole number is that number', () => {
    // 500 ns / 125 ns must be 4 quanta, whatever the arithmetic makes of it: with 5, AN1798 example 1 would have no configuration.
    eq([4, 4.000000000000001, 3.9999999999999996, 4.000000001].map(roundUp).join(), '4,4,4,4');
    eq([4.0000001, 4.5, 3.2, 0.8, 1.6, 0.001].map(roundUp).join(), '5,5,4,1,2,1');
    eq([0, 1e-12, 1, 8, 25].map(roundUp).join(), '0,0,1,8,25');
    // The propagation time by its formula: 2 · (L · t_cable + t_node).
    for (const [len, cable, node] of [[0, 5e-9, 0], [20, 5e-9, 150e-9], [50, 5e-9, 150e-9], [40, 5.5e-9, 120e-9], [1000, 4e-9, 0], [0, 0, 255e-9]]) {
      const p = propagation(len, cable, node);
      near(p.tBus, len * cable, 1e-15);
      near(p.tProp, 2 * (len * cable + node), 1e-15);
    }
    // A propagation time that is a whole number of quanta takes exactly that many, with noise on either side.
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const scale of [1, 1 + 4e-13, 1 - 4e-13]) {
        // 16 MHz and 1 Mbit/s: 16 quanta of 62.5 ns; a node delay of k · 31.25 ns is k quanta there and back.
        const r = canbit({ fHz: 16e6, rate: 1e6, lenM: 0, tNode: k * 31.25e-9 * scale, ipt: 0 });
        eq(rowOf(r, 16).need, k, `${k} quanta, scale ${scale}`);
      }
      // … and a little more takes one more.
      eq(rowOf(canbit({ fHz: 16e6, rate: 1e6, lenM: 0, tNode: k * 31.25e-9 * 1.001, ipt: 0 }), 16).need, k + 1, `${k} quanta and a bit`);
    }
    // Bus length, cable delay and node delay left out: no bus, 5 ns/m, no delay.
    const bare = canbit({ fHz: 8e6, rate: 125e3 });
    eq(`${bare.lenM}/${bare.tCable}/${bare.tNode}/${bare.tProp}/${bare.best.need}/${bare.best.prop}`, '0/5e-9/0/0/0/1', 'Prop_Seg is at least 1 tq');
    eq(segs(bare.best), '1/3/3/3');
  }],

  ['canbit: invalid input is reported, not calculated', () => {
    eq(err(canbit(undefined)), 'cn_positive');
    eq(err(canbit(null)), 'cn_positive');
    eq(err(canbit({})), 'cn_positive');
    for (const o of [{ fHz: 0 }, { fHz: -8e6 }, { fHz: NaN }, { fHz: Infinity }, { fHz: undefined }, { fHz: '8e6' },
      { rate: 0 }, { rate: -125e3 }, { rate: NaN }, { rate: Infinity }, { rate: undefined }, { rate: '125000' }]) {
      eq(err(canbit({ ...EX2, ...o })), 'cn_positive', JSON.stringify(o));
    }
    for (const o of [{ ipt: 3 }, { ipt: -1 }, { ipt: 1.5 }, { ipt: '2' }, { ipt: NaN }, { mode: 'best' }, { mode: '' }, { mode: 1 }, { seg: 'both' }, { seg: '' }, { seg: 16 }, { seg: 'SUM' }]) {
      eq(err(canbit({ ...EX2, ...o })), 'cn_option', JSON.stringify(o));
    }
    for (const o of [{ brpMax: 0 }, { brpMax: -64 }, { brpMax: 63.5 }, { brpMax: NaN }, { brpMax: Infinity }, { brpMax: '64' }]) {
      eq(err(canbit({ ...EX2, ...o })), 'cn_brpmax', JSON.stringify(o));
    }
    for (const o of [{ lenM: -1 }, { lenM: NaN }, { lenM: Infinity }, { lenM: '50' }, { tCable: -5e-9 }, { tCable: NaN }, { tNode: -1e-9 }, { tNode: Infinity }]) {
      eq(err(canbit({ ...EX2, ...o })), 'cn_delay', JSON.stringify(o));
    }
    for (const o of [{ tol: -0.01 }, { tol: 1 }, { tol: 1.5 }, { tol: NaN }, { tol: Infinity }, { tol: '0.01' }]) {
      eq(err(canbit({ ...EX2, ...o })), 'cn_tol', JSON.stringify(o));
    }
    // Left out, null or zero: the default, no bus, no tolerance.
    for (const o of [{ ipt: undefined }, { mode: undefined }, { seg: undefined }, { brpMax: undefined }, { lenM: undefined }, { tCable: undefined }, { tNode: undefined }, { tol: undefined }, { tol: null },
      { lenM: 0 }, { tCable: 0 }, { tNode: 0 }, { tol: 0 }, { brpMax: 1 }, { ipt: 0 }, { seg: 'sep' }, { seg: 'sum' }]) {
      eq(err(canbit({ ...EX2, ...o })), 'ok', JSON.stringify(o));
    }
    eq(err(canbit({ ...EX2, tol: 0.999 })), 'ok', 'below 100 % a tolerance is compared, however large');
    // An unknown option is named before a number is, a number before the bus.
    eq(err(canbit({ fHz: 0, rate: 0, ipt: 7 })), 'cn_option');
    eq(err(canbit({ fHz: 0, rate: 0, seg: 'tseg1' })), 'cn_option');
    eq(err(canbit({ fHz: 0, rate: 125e3, brpMax: 0, lenM: -1 })), 'cn_positive');
    eq(err(canbit({ ...EX2, brpMax: 0, lenM: -1 })), 'cn_brpmax');
    eq(err(canbit({ ...EX2, lenM: -1, tol: 5 })), 'cn_delay');
    // An error is a list of one key and nothing of a result.
    eq(JSON.stringify(canbit({ ...EX2, rate: -1 })), '{"ok":false,"errors":["cn_positive"]}');
  }],

  ['canbit: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 0.5, 1, 7, 1e9, 1e30, 1e300, 1.7e308, NaN, Infinity, -Infinity, undefined, null];
    const keys = ['fHz', 'rate', 'lenM', 'tCable', 'tNode', 'brpMax', 'sp', 'tol'];
    let good = 0;
    let bad = 0;
    let none = 0;
    for (const mode of MODES) {
      // Every information processing time under both segment limits.
      for (const [ipt, seg] of IPT_VALUES.flatMap((i) => SEGS.map((g) => [i, g]))) {
        const start = { ...EX2, ipt, brpMax: 64, mode, seg, sp: 0.8, tol: 0.001 };
        eq(err(canbit(start)), 'ok', `${mode}, IPT ${ipt}, ${seg}`);
        for (const key of keys) {
          for (const x of odd) {
            const r = canbit({ ...start, [key]: x });
            const where = `${mode}, IPT ${ipt}, ${seg}: ${key} = ${x}`;
            if (r.ok) {
              good++;
              if (!r.best) none++;
              ok(finiteAll(r), `${where}: a number is not finite`);
              eq(r.rows.length, 18, `${where}: one entry per bit time`);
              ok(r.rows.every((row) => Number.isInteger(row.brp) && row.brp >= 1 && row.brp <= r.brpMax && row.tq > 0), `${where}: prescaler and quantum`);
              ok(r.rows.every((row) => row.valid === (row.reason === null)), `${where}: a reason for every bit time that is not valid`);
              ok(r.rows.filter((row) => row.valid).every((row) => row.usable > 0 && row.prop >= 1 && row.ps1 >= 1 && row.ps2 >= Math.max(1, ipt)), `${where}: valid bit times`);
              ok(r.rows.filter((row) => row.prop !== null).every((row) => row.prop <= PROP_MAX[seg] && row.ps1 <= 8 && row.ps2 <= 8 && row.prop + row.ps1 <= 16), `${where}: the segment limits`);
              ok(seg === 'sep' || (r.alt === null && !r.altOnly && !r.altBetter && r.altWhy === null), `${where}: nothing to compare with`);
              ok(r.alt === null ? !r.altOnly && !r.altBetter : r.altOnly !== r.altBetter && r.altOnly === !r.best, `${where}: the two flags`);
              eq(r.best === null, r.none !== null, `${where}: a reason when there is no configuration`);
              ok(Array.isArray(r.warnings) && r.warnings.every((w) => typeof w === 'string'), `${where}: warnings`);
            } else {
              bad++;
              ok(Array.isArray(r.errors) && r.errors.length === 1 && typeof r.errors[0] === 'string', `${where}: no error key`);
              ok(finiteAll({ ...r, errors: null }), `${where}: a number of the error is not finite`);
            }
          }
        }
      }
    }
    ok(good > 900 && bad > 600 && none > 300, `odd values are partly valid inputs, partly refused (${good} / ${bad}, ${none} of the valid ones without a configuration)`);
    // Far ends that are still numbers.
    const fast = canbit({ fHz: 1e300, rate: 125e3 });
    eq(`${fast.ok}/${fast.none}`, 'true/brp');
    ok(finiteAll(fast), 'a huge clock');
    const slow = canbit({ fHz: 8e6, rate: 1e-300 });
    eq(`${slow.ok}/${slow.none}`, 'true/brp');
    eq(`${canbit({ fHz: 1e-300, rate: 125e3 }).none}/${canbit({ fHz: 8e6, rate: 1e300 }).none}`, 'clock/clock');
    const longBus = canbit({ ...EX2, lenM: 1e300 });
    eq(`${longBus.ok}/${longBus.none}`, 'true/prop');
    ok(finiteAll(longBus) && rowOf(longBus, 8).need > 1e290, 'a bus of 1e300 m');
    // … and those that are not.
    eq(err(canbit({ fHz: 1.7e308, rate: 5e-324 })), 'cn_range');
    eq(err(canbit({ ...EX2, lenM: 1e300, tCable: 1e300 })), 'cn_range');
    eq(err(canbit({ fHz: 1e300, rate: 125e3, lenM: 1e300 })), 'cn_range');
  }],

  ['canbit page: every option, unit and example renders steps whose numbers give the result', () => {
    const sets = [];
    for (const mode of ['tol', 'sp']) {
      for (const ipt of ['0', '1', '2']) {
        sets.push({ mode, ipt }, { mode, ipt, f: 16, rate: 500, len: 25 }, { mode, ipt, f: 8, rate: 1, rate_u: 'Mbps', len: 20 }, { mode, ipt, f: 10, len: 40 },
          { mode, ipt, f: 40, rate: 250, len: 120, tnode: 210, brpmax: 256 }, { mode, ipt, f: 12, len: 30 }, { mode, ipt, f: 10, rate: 124 },
          { mode, ipt, f: 36, rate: 50, len: 600, tcab: 5.5, tnode: 90, brpmax: 1024, sp: 87.5 }, { mode, ipt, f: 16000, f_u: 'kHz', rate: 83333, rate_u: 'bps', len: 10, sp: 70 },
          { mode, ipt, f: 32, rate: 10, len: 10, brpmax: 256, tol: 100, tol_u: 'ppm', sp: 62.5 }, { mode, ipt, f: 33.3, rate: 250, len: 5, sp: 75 });
      }
    }
    for (const sp of [1, 50, 60, 66.7, 75, 80, 81.25, 87.5, 90, 99, 100]) sets.push({ mode: 'sp', sp }, { mode: 'sp', sp, f: 20, rate: 500, len: 15 }, { mode: 'sp', sp, seg: 'sum', rate: 100, len: 500 });
    // The segment limits: buses that need more than 8 quanta, with separate fields (and what is said about the other option) and with TSEG1 as one number.
    for (const seg of ['sep', 'sum']) {
      for (const mode of ['tol', 'sp']) {
        for (const ipt of ['0', '1', '2']) {
          sets.push({ seg, mode, ipt }, { seg, mode, ipt, f: 16, rate: 500, len: 100 }, { seg, mode, ipt, rate: 100, len: 500 }, { seg, mode, ipt, f: 16, rate: 1, rate_u: 'Mbps', len: 40 },
            { seg, mode, ipt, f: 40, rate: 50, len: 1000, sp: 70 }, { seg, mode, ipt, f: 16, rate: 250, len: 250, sp: 87.5 }, { seg, mode, ipt, f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 290, sp: 90 },
            { seg, mode, ipt, f: 18, rate: 1, rate_u: 'Mbps', len: 0, tnode: 400, sp: 95 }, { seg, mode, ipt, f: 20, rate: 124, len: 400, sp: 75 });
        }
      }
    }
    sets.push({ len: 0, tnode: 0 }, { tcab: 0 }, { len: 385 }, { f: 4, rate: 1, rate_u: 'Mbps' }, { f: 80, rate: 10 }, { f: 9.5, rate: 1, rate_u: 'Mbps' }, { f: 7.3728 },
      { f: 8, rate: 1, rate_u: 'Mbps', len: 100 }, { f: 8, rate: 1, rate_u: 'Mbps', len: 20, mode: 'sp', sp: 50 }, { f: 10, len: 420 }, { f: 8000000, f_u: 'Hz', rate: 125000, rate_u: 'bps' },
      { tol: 0.5 }, { tol: 2 }, { tol: 0 }, { tol: 99 }, { brpmax: 1 }, { brpmax: 4 }, { f: 80, rate: 10, brpmax: 1024 }, { f: 8.13, rate: 1, rate_u: 'Mbps', len: 20 },
      // Far ends: a clock and a rate that have nothing to do with each other, a bus of any length.
      { f: 1e6 }, { f: 1e-3, f_u: 'Hz' }, { rate: 1e9 }, { rate: 1e-6, rate_u: 'bps' }, { len: 1e9 }, { len: 1e-9 }, { tnode: 1e9 }, { tcab: 1e6 }, { brpmax: 1e9 },
      ...Object.values(EXAMPLES).filter(Boolean));
    const problems = [];
    let checked = 0;
    let withBest = 0;
    let longProp = 0;
    let alts = 0;
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        const { r, html, steps } = show(set);
        if (!r.ok) { problems.push(`${where}: ${r.errors.join()}`); continue; }
        const text = plainText(html);
        if (/NaN|undefined|Infinity|\[object/.test(text)) problems.push(`${where}: NaN/undefined in the result`);
        if (!html.includes('class="block steps"') || !html.includes('class="refs"')) problems.push(`${where}: no steps or sources`);
        if (!html.includes('class="block origin"')) problems.push(`${where}: no derivation`);
        if ((html.match(/<table class="grid">/g) ?? []).length !== 1 || (html.match(/<tr/g) ?? []).length < 19) problems.push(`${where}: no table of bit times`);
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (/\{[a-zA-Z]+\}/.test(plainText(html.replace(/<math>[\s\S]*?<\/math>/g, ' ')))) problems.push(`${where}: an unfilled placeholder`);
        const b = r.best;
        // With a configuration: headline values, checks and the tables; without one: the reason as an error message.
        if (!!b !== html.includes('class="hero-value"') || !!b !== html.includes('class="checks"')) problems.push(`${where}: headline values and checks go with a configuration`);
        if (!b !== html.includes('class="msg error"')) problems.push(`${where}: a result without a configuration says why`);
        if (!html.includes('class="kv"')) problems.push(`${where}: no rows`);
        // What TSEG1 as one number would give is said with a link to it, and only when there is something to say.
        const link = html.match(/<a href="(#\/canbit[^"]*)">/)?.[1] ?? null;
        if (!!r.alt !== (link !== null)) problems.push(`${where}: a link to the other segment limits goes with an alternative`);
        if (r.alt) alts++;
        if (r.alt && !/[?;]seg=sum(&|$)/.test(link)) problems.push(`${where}: the link does not change the segment limits (${link})`);
        if ((r.seg === 'sum') !== text.includes(lang === 'tr' ? 'Dilim sınırları “tek sayı (TSEG1)” olarak alındı' : 'Segment limits taken as “one number (TSEG1)”')) problems.push(`${where}: the note on the reading of the register layout`);
        if (b) {
          withBest++;
          // Propagation time, quantum, quanta, shortest Prop_Seg, rate (and its error); the segments (one step, or five for a
          // target sample point); jump width, the two conditions, their minimum (and the usable tolerance); sample point; two bytes.
          // One more where a Prop_Seg above 8 tq is found by the search: the sum the controller is given.
          const want = 5 + (b.exact ? 0 : 1) + (r.mode === 'sp' ? 5 : 1 + (b.prop > 8 ? 1 : 0)) + 4 + (b.exact ? 0 : 1) + 1 + (r.reg ? 2 : 0);
          if (b.prop > 8) longProp++;
          if (b.prop > 8 !== steps.some((x) => x.note === 'cn_stepTseg1')) problems.push(`${where}: the note on TSEG1 goes with a Prop_Seg above 8 tq`);
          if (b.prop > 8 !== text.includes(lang === 'tr' ? 'Prop_Seg burada 8 tq’dan uzun' : 'Prop_Seg is longer than 8 tq here')) problems.push(`${where}: the remark on TSEG1 in the result`);
          if (b.prop > 8 && r.seg !== 'sum') problems.push(`${where}: a Prop_Seg above 8 tq with separate fields`);
          if (steps.length !== want) problems.push(`${where}: ${steps.length} steps, expected ${want}`);
          if (steps.filter((x) => /^df_/.test(x.sym)).length !== 2) problems.push(`${where}: the two conditions are not shown`);
        } else if (steps.length !== 3) problems.push(`${where}: ${steps.length} steps without a configuration, expected 3`);
        for (const s of steps) {
          if (!s.num || !s.res) continue;
          let calc;
          let shown;
          try { calc = evaluate(s.num); shown = evaluate(s.res); } catch (e) {
            // A minimum or a maximum of several values is not evaluated here; everything else must be.
            if (!/\\(min|max)\(/.test(s.num)) problems.push(`${where}: cannot evaluate ${s.num} (${e.message})`);
            continue;
          }
          checked++;
          // Tighter than the general check: 0.5 %, and no power of ten apart.
          if (!agrees(calc, shown, 0.005) || (shown !== 0 && Math.abs(calc / shown - 1) > 0.005)) problems.push(`${where}: ${s.num} → ${calc}, shown ${s.res}`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    ok(checked > 1500 && withBest > 150, `expected the steps to be evaluated, got ${checked} (${withBest} results with a configuration)`);
    ok(longProp > 40 && alts > 40, `results with a Prop_Seg above 8 tq (${longProp}) and with an alternative under the other segment limits (${alts})`);
  }],

  ['canbit page: the default is NXP AN1798 example 2; headline values, checks, examples and messages', () => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults: 8 MHz, 125 kbit/s, 50 m, 5 ns/m, 150 ns, IPT 2 tq, prescaler up to 64, largest tolerance, no clock tolerance.
      const d = show();
      eq(`${d.r.fHz}/${d.r.rate}/${d.r.lenM}/${d.r.tCable}/${d.r.tNode}/${d.r.ipt}/${d.r.brpMax}/${d.r.mode}/${d.r.sp}/${d.r.tol}`, '8000000/125000/50/5e-9/1.5e-7/2/64/tol/null/null');
      eq(JSON.stringify(d.r), JSON.stringify(canbit(EX2)), 'the page passes the engine the example of the note');
      ok(d.html.includes(cfgHero(8, 8)) && d.html.includes('hero-value">62.5%</div>') && d.html.includes('hero-value">±1.485%</div>'), 'configuration, sample point and tolerance as heroes');
      ok(d.html.includes('<div class="hero-sub">Sync_Seg 1 · Prop_Seg 1 · Phase_Seg1 3 · Phase_Seg2 3 · SJW 3 (tq)</div>'), 'the four segments and the jump width under the configuration');
      ok(d.html.includes('<div class="hero-sub">5 / 8 tq</div>') && d.html.includes('<div class="hero-sub">±14851 ppm · for the clock of every node</div>'), 'the place of the sample point, and the tolerance in ppm');
      const text = plainText(d.html);
      // Checks: the propagation time fits; the three hints pass. Nothing warns, nothing fails.
      eq((d.html.match(/<li class="pass">/g) ?? []).length, 4, 'four passes');
      ok(!d.html.includes('<li class="warn">') && !d.html.includes('<li class="fail">') && !d.html.includes('class="msg warn"') && !d.html.includes('class="msg error"'), 'no caution, no message');
      ok(text.includes('800 ns ≤ 1 · 1 µs = 1 µs · margin 200 ns') && text.includes('800 ns ≤ 8 µs / 2 = 4 µs'), 'the propagation time against Prop_Seg and against half the bit time');
      ok(text.includes('The bit rate is met exactly 125 kbit/s') && text.includes('Phase_Seg1 ≥ 2 tq (NXP AN1798) Phase_Seg1 = 3 tq'), 'rate and samples per bit');
      ok(!text.includes('The clock tolerance of this node is not more than'), 'no clock tolerance entered: no such check');
      ok(text.includes('the network as a whole is limited by the node with the narrowest tolerance range (Bosch)'), 'the limit is for every node');
      // Result rows.
      ok(text.includes('Prescaler (BRP) 8') && text.includes('Time quantum (tq) 1 µs') && text.includes('Bit time (NBT) 8 tq = 8 µs') && text.includes('Actual bit rate 125 kbit/s'), 'prescaler, quantum, bit time, rate');
      ok(text.includes('Sync_Seg (synchronisation segment) 1 tq = 1 µs') && text.includes('Prop_Seg (propagation segment) 1 tq = 1 µs')
        && text.includes('Phase_Seg1 (phase buffer segment 1) 3 tq = 3 µs') && text.includes('Phase_Seg2 (phase buffer segment 2) 3 tq = 3 µs')
        && text.includes('SJW (resynchronisation jump width) 3 tq = 3 µs'), 'the segments with their names');
      ok(text.includes('Sample point 62.5% (5 / 8 tq = 5 µs)'), 'sample point');
      ok(text.includes('Tolerance allowed by condition I 1.485%') && text.includes('Tolerance allowed by condition II 1.875%')
        && text.includes('Oscillator tolerance allowed (df) ±1.485%') && text.includes('Usable oscillator tolerance ±1.485% (±14851 ppm)'), 'the two conditions and their minimum');
      // AN1798: 1.485 % over 101 µs; condition II looks at ten bit times.
      ok(text.includes('Time the tolerance has to hold over (condition I · condition II) 101 µs · 80 µs'), 'the time the clock has to hold its tolerance over');
      ok(!text.includes('Bit rate error') && !text.includes('limited by the value the Bosch paper gives') && !text.includes('The propagation time is taken as 0')
        && !text.includes('Prop_Seg is longer than 8 tq') && !text.includes('On a controller that takes TSEG1 as one number') && !text.includes('Segment limits taken as') && !d.html.includes('<a href="#/canbit'), 'no row, note or link that does not apply');
      ok(text.includes('One-way delay of the cable (L · tcable) 250 ns') && text.includes('Propagation time to be covered 800 ns')
        && text.includes('Nominal bit time (1 / bit rate) 8 µs') && text.includes('Propagation time as a share of the bit time 10%')
        && text.includes('Duration of Prop_Seg 1 tq = 1 µs · margin 200 ns'), 'propagation');
      // The register bytes of the brief: SJW 3, BRP 8, 1/3/3 → 0x87 and 0x23; other controllers arrange the numbers differently.
      ok(text.includes('TSEG1 = Prop_Seg + Phase_Seg1 · TSEG2 = Phase_Seg2 4 · 3') && text.includes('BTR0 = (SJW − 1) · 64 + (BRP − 1) 135 (0x87)')
        && text.includes('BTR1 = (Phase_Seg2 − 1) · 16 + (Prop_Seg + Phase_Seg1 − 1) 35 (0x23)'), 'registers in decimal and hexadecimal');
      ok(text.includes('Other controllers put the same numbers (BRP, TSEG1, TSEG2, SJW) into other registers and bit positions'), 'the note on other controllers');
      // What is not modelled, and the sources by name.
      ok(text.includes('Not included: the data phase of CAN FD') && text.includes('transmitter delay compensation') && text.includes('ringing and edge quality on the bus')
        && text.includes('jitter of a clock derived from a PLL') && text.includes('the tolerance has to hold over only 10 to 13 bit times') && text.includes('delays that differ from node to node'), 'what is not modelled');
      for (const name of ['F. Hartwich, A. Bassemir (Robert Bosch GmbH)', 'The Configuration of the CAN Bit Timing', '6th International CAN Conference, 1999', 'NXP (Freescale) AN1798', 'CAN Bit Timing Requirements', 'TI SPRAC35', 'Calculator for CAN Bit Timing Parameters']) {
        ok(d.html.includes(name), `source: ${name}`);
      }
      ok(d.html.indexOf('class="checks"') < d.html.indexOf('class="block steps"') && d.html.indexOf('class="block steps"') < d.html.indexOf('class="block origin"')
        && d.html.indexOf('class="block origin"') < d.html.indexOf('<table class="grid">'), 'checks, steps, derivation, tables');
      // The steps: propagation time, quantum, quanta, Prop_Seg, rate, the split, jump width, the two conditions, sample point, registers.
      eq(d.steps.map((x) => x.sym.split(' = ')[0]).join(' · '), 't_{prop} · t_q · q · Prop \\ge \\max(1, ⌈q⌉) · f_{bit} · Prop · SJW · df_I · df_{II} · df · SP · BTR0 · BTR1');
      eq(d.steps[0].num, '2 \\cdot (\\text{50 m} \\cdot \\text{5 ns/m} + \\text{150 ns})');
      eq(d.steps[0].res, '\\text{800 ns}');
      eq(`${d.steps[2].num} = ${d.steps[2].res}`, '\\frac{\\text{800 ns}}{\\text{1 µs}} = \\text{0.8}');
      eq(d.steps[5].sym, 'Prop = 1, \\quad PS_1 = 3, \\quad PS_2 = 3');
      eq(`${d.steps[7].num} = ${d.steps[7].res}`, '\\frac{3}{2 \\cdot (13 \\cdot 8 − 3)} = \\text{1.485 %}');
      eq(`${d.steps[8].num} = ${d.steps[8].res}`, '\\frac{3}{20 \\cdot 8} = \\text{1.875 %}');
      // The smallest of the two and the upper limit of the paper; here condition I, so nothing is said about the limit.
      eq(`${d.steps[9].sym} | ${d.steps[9].num} = ${d.steps[9].res} | ${d.steps[9].note}`, 'df = \\min(df_I, df_{II}, df_{max}) | \\min(\\text{1.485 %}, \\text{1.875 %}, \\text{1.587 %}) = \\text{1.485 %} | undefined');
      ok(text.includes('upper limit: 4/252, the value for Prop_Seg = 1 and Phase_Seg1 = Phase_Seg2 = SJW = 4 (NBT = 10); the Bosch paper gives it as 1.58 %, the largest possible tolerance'), 'what df_max stands for');
      eq(`${d.steps[11].num} = ${d.steps[11].res}`, '(3 − 1) \\cdot 64 + (8 − 1) = 135 = \\text{0x87}');
      eq(`${d.steps[12].num} = ${d.steps[12].res}`, '(3 − 1) \\cdot 16 + (1 + 3 − 1) = 35 = \\text{0x23}');
      ok(text.includes('Segments (splits compared: 10)') && text.includes('Every split of the NBT − 1 quanta that keeps the ranges and leaves Prop_Seg long enough is tried'), 'the rule of the split');

      // The examples reproduce their sources.
      eq(Object.keys(EXAMPLES).join(), 'none,an1,an2,bosch,long');
      for (const set of Object.values(EXAMPLES)) if (set) eq(Object.keys(set).join(), 'f,f_u,rate,rate_u,len,tcab,tnode,brpmax,ipt,seg,mode,sp,tol', 'an example sets every field');
      eq(Object.entries(EXAMPLES).filter(([, set]) => set).map(([key, set]) => `${key}:${set.seg}`).join(), 'an1:sep,an2:sep,bosch:sep,long:sum', 'the examples of the sources keep the ranges of their tables');
      eq(JSON.stringify(show(EXAMPLES.an2).r), JSON.stringify(d.r), 'example 2 is the default');
      // AN1798 example 1: prescaler 1, 8 quanta, 4/1/2, RJW 1, 0.49 %; only one sample per bit.
      const an1 = show(EXAMPLES.an1);
      eq(JSON.stringify(an1.r), JSON.stringify(canbit(EX1)));
      ok(an1.html.includes(cfgHero(1, 8)) && an1.html.includes('hero-value">75%</div>') && an1.html.includes('hero-value">±0.4902%</div>'), 'example 1 as heroes');
      ok(an1.html.includes('Sync_Seg 1 · Prop_Seg 4 · Phase_Seg1 1 · Phase_Seg2 2 · SJW 1 (tq)'), 'its segments');
      const an1Text = plainText(an1.html);
      ok(an1.html.includes('class="msg warn"') && an1Text.includes('Phase_Seg1 = 1 tq: with this configuration only one sample per bit can be taken; three-sample mode needs a Phase_Seg1 of at least 2 tq (NXP AN1798).'), 'one sample per bit');
      eq((an1.html.match(/<li class="warn">/g) ?? []).length, 1, 'the check of the samples cautions');
      eq((an1.html.match(/<li class="pass">/g) ?? []).length, 3);
      ok(an1Text.includes('500 ns ≤ 4 · 125 ns = 500 ns · margin 0 s') && an1Text.includes('500 ns ≤ 1 µs / 2 = 500 ns'), 'the propagation time fills Prop_Seg and is half the bit time, not more');
      ok(an1Text.includes('(condition I · condition II) 12.75 µs · 10 µs') && an1Text.includes('Tolerance allowed by condition II 0.625%'), '12.75 µs, as the note says');
      ok(an1Text.includes('135 (0x87)') === false && an1Text.includes('BTR0 = (SJW − 1) · 64 + (BRP − 1) 0 (0x00)') && an1Text.includes('20 (0x14)'), 'its register bytes');
      // The case of the Bosch paper: 10 quanta, 1/4/4 with SJW 4, 1.58 %.
      const bosch = show(EXAMPLES.bosch);
      eq(JSON.stringify(bosch.r), JSON.stringify(canbit(BOSCH)));
      ok(bosch.html.includes(cfgHero(8, 10)) && bosch.html.includes('hero-value">60%</div>') && bosch.html.includes('hero-value">±1.587%</div>'), 'the Bosch case as heroes');
      ok(bosch.html.includes('Sync_Seg 1 · Prop_Seg 1 · Phase_Seg1 4 · Phase_Seg2 4 · SJW 4 (tq)'), 'its segments');
      const boschText = plainText(bosch.html);
      ok(boschText.includes('700 ns ≤ 1 · 800 ns = 800 ns · margin 100 ns') && boschText.includes('199 (0xC7)') && boschText.includes('52 (0x34)'), 'propagation and registers');
      ok(!bosch.html.includes('class="msg warn"') && !boschText.includes('limited by the value the Bosch paper gives'), 'no warning, and no remark on the limit: this is the 1.58 % itself, by condition I');
      ok(boschText.includes('Tolerance allowed by condition I 1.587%') && boschText.includes('Tolerance allowed by condition II 2%') && boschText.includes('Oscillator tolerance allowed (df) ±1.587%'), 'its two conditions');
      // An example does not depend on what was entered before it.
      eq(JSON.stringify(show({ mode: 'sp', sp: 60, tol: 3, ipt: '0', brpmax: 3, tcab: 9, tnode: 1, len: 999, ...EXAMPLES.an1 }).r), JSON.stringify(an1.r));
      eq(JSON.stringify(show({ f: 3, f_u: 'Hz', rate: 7, rate_u: 'bps', tol: 1, tol_u: 'ppm', ...EXAMPLES.bosch }).r), JSON.stringify(bosch.r));
      eq(JSON.stringify(show({ seg: 'sum', ...EXAMPLES.an2 }).r), JSON.stringify(d.r), 'nor on the segment limits chosen before');

      // Units: the clock in MHz, kHz or Hz; the rate in kbit/s, Mbit/s or bit/s; the delays in ns; the tolerance in percent or ppm.
      eq(show({ f: 8000, f_u: 'kHz' }).r.fHz, 8e6);
      eq(show({ f: 8000000, f_u: 'Hz' }).r.fHz, 8e6);
      eq(show({ f: 33.3 }).r.fHz, 33300000, 'no rounding noise from the unit factor');
      eq(`${show({ rate: 0.125, rate_u: 'Mbps' }).r.rate}/${show({ rate: 125000, rate_u: 'bps' }).r.rate}/${show({ rate: 83.333 }).r.rate}`, '125000/125000/83333');
      eq(`${show({ tcab: 5.5 }).r.tCable}/${show({ tnode: 235 }).r.tNode}/${show({ len: 12.5 }).r.lenM}`, '5.5e-9/2.35e-7/12.5');
      eq(`${show({ ipt: '0' }).r.ipt}/${show({ ipt: '1' }).r.ipt}/${show({ brpmax: 1024 }).r.brpMax}`, '0/1/1024');
      near(show({ tol: 0.5 }).r.tol, 0.005, 1e-12);
      near(show({ tol: 100, tol_u: 'ppm' }).r.tol, 1e-4, 1e-12);
      eq(`${show({ tol: 0 }).r.tol}/${show({ tol: '' }).r.tol}`, '0/null', 'zero is checked, empty is not');
      // The target sample point travels in its mode only, as a share.
      eq(`${show({ mode: 'sp' }).r.sp}/${show({ mode: 'sp', sp: 87.5 }).r.sp}/${show({ sp: 87.5 }).r.sp}`, '0.8/0.875/null');

      // The clock of the node against the tolerance: 100 ppm pass, 2 % do not.
      const fine = show({ tol: 100, tol_u: 'ppm' });
      eq((fine.html.match(/<li class="pass">/g) ?? []).length, 5);
      ok(plainText(fine.html).includes('The clock tolerance of this node is not more than the usable tolerance ±0.01% (100 ppm) ≤ ±1.485%'), 'the check with its numbers');
      const loose = show({ tol: 2 });
      eq((loose.html.match(/<li class="fail">/g) ?? []).length, 1, 'the check fails');
      const looseText = plainText(loose.html);
      ok(looseText.includes('±2% > ±1.485%') && loose.html.includes('class="msg warn"')
        && looseText.includes('The clock tolerance of this node (±2%) is more than this configuration allows (±1.485%). It takes a more stable clock source, a shorter bus or a lower bit rate (Bosch).'), 'and says what helps');
      // A clock that cannot make the rate: 10 MHz for 124 kbit/s.
      const off = show({ f: 10, rate: 124 });
      const offText = plainText(off.html);
      ok(off.html.includes(cfgHero(9, 9)) && off.html.includes('hero-value">±0.8894%</div>'), 'the result with the error taken off');
      ok(offText.includes('This clock cannot make this bit rate exactly: fsys / bit rate = 80.64516, which is not the product of an NBT from 8 to 25 and a prescaler from 1 to 64. The chosen configuration runs at 123.457 kbit/s (−0.438%); that error has been subtracted from the oscillator tolerance.'), 'the warning with the error');
      ok(offText.includes('The bit rate is met exactly 123.457 kbit/s ≠ 124 kbit/s · −0.438%') && offText.includes('Actual bit rate 123.457 kbit/s · target 124 kbit/s')
        && offText.includes('Bit rate error −0.4381% (−4381 ppm)') && offText.includes('Oscillator tolerance allowed (df) ±1.327%'), 'check and rows');
      eq((off.html.match(/<li class="warn">/g) ?? []).length, 1);
      eq(off.steps.map((x) => x.sym.split(' = ')[0]).join(' · '), 't_{prop} · t_q · q · Prop \\ge \\max(1, ⌈q⌉) · f_{bit} · ε · Prop · SJW · df_I · df_{II} · df · df − {|ε|} · SP · BTR0 · BTR1', 'two steps more: the error and what is left');
      // 1.327 − 0.438 would give 0.889; the result has four digits of its own, so its terms carry six.
      eq(`${off.steps[11].num} = ${off.steps[11].res}`, '\\text{1.32743 %} − \\text{0.438072 %} = \\text{0.8894 %}', 'enough digits for the difference');
      // An exact bit time comes before one that keeps more: 32 MHz, 10 kbit/s, prescaler up to 256. The result is 16 quanta
      // (exact, 1.25 %), not 13 quanta (+0.0625 %, 1.471 %); nothing warns, and the table shows both.
      const alt = show({ f: 32, rate: 10, len: 10, brpmax: 256 });
      const altText = plainText(alt.html);
      ok(alt.html.includes(cfgHero(200, 16)) && alt.html.includes('hero-value">±1.25%</div>') && alt.html.includes('Sync_Seg 1 · Prop_Seg 3 · Phase_Seg1 6 · Phase_Seg2 6 · SJW 4 (tq)'), 'the exact bit time as heroes');
      ok(!alt.html.includes('class="msg warn"') && altText.includes('The bit rate is met exactly 10 kbit/s') && !altText.includes('Bit rate error'), 'exact: no warning, no error row');
      eq(tableRows(alt.html).slice(1, 6).map((x) => `${x.cells[0]} ${x.cells[1]} ${x.cells[7]}`).join(' | '),
        // 14 quanta: BRP 229, 14 · 229 = 3206 clock periods, 3200/3206 − 1 = −0.187 %.
        '16 ±1.25% chosen 0% | 20 ±1% 0% | 25 ±0.8% 0% | 13 ±1.471% +0.0625% not exact | 14 ±1.241% −0.187% not exact', 'the exact rows first, then the others by what they keep');
      // A prescaler above 64 has no place in the two bytes.
      ok(altText.includes('BRP = 200 is more than the 64 the classic two-byte layout holds: BTR0 and BTR1 are not given.') && !altText.includes('BTR0 = (SJW − 1)') && altText.includes('TSEG2 = Phase_Seg2 9 · 6'), 'no register bytes');
      eq(alt.steps.filter((x) => /^BTR/.test(x.sym)).length, 0);
      // The clock can make the rate, but no bit time that does is valid on this bus: 40 MHz, 50 kbit/s, 1000 m.
      const none = show({ f: 40, rate: 50, len: 1000 });
      const noneText = plainText(none.html);
      ok(none.html.includes(cfgHero(57, 14)) && none.html.includes('hero-value">±0.308%</div>'), 'the best of what is left');
      ok(noneText.includes('No valid configuration gives the bit rate exactly: the bit times that do (NBT = 16, 20, 25) are not valid here; their rows in the table say why. The chosen configuration runs at 50.1253 kbit/s (+0.251%); that error has been subtracted from the oscillator tolerance.'), 'the other warning');
      ok(noneText.includes('Bit rate error +0.2506% (+2506 ppm)') && noneText.includes('The bit rate is met exactly 50.1253 kbit/s ≠ 50 kbit/s · +0.251%'), 'row and check');
      // A bus long for its bit rate: 10 MHz, 125 kbit/s, 420 m.
      const long = show({ f: 10, len: 420 });
      const longText = plainText(long.html);
      ok(longText.includes('The propagation time is more than half the bit time (tprop = 4.5 µs, bit time 8 µs, 56.3% of it): the bus is long for this bit rate (the criterion of TI SPRAC35).'), 'the warning of TI SPRAC35');
      ok(longText.includes('4.5 µs > 8 µs / 2 = 4 µs') && longText.includes('4.5 µs ≤ 6 · 800 ns = 4.8 µs · margin 300 ns'), 'the two checks of the propagation time');
      eq((long.html.match(/<li class="warn">/g) ?? []).length, 2, 'half the bit time and the samples');
      eq((long.html.match(/<ul class="msg warn">[\s\S]*?<\/ul>/)[0].match(/<li>/g) ?? []).length, 2, 'two warnings');
      // The one split whose two conditions give more than the 1.58 % of the paper is held to it, and said to be:
      // 12 MHz, 125 kbit/s, 30 m. The conditions keep their own values.
      const cap = show({ f: 12, len: 30 });
      const twelve = plainText(cap.html);
      ok(cap.html.includes(cfgHero(8, 12)) && cap.html.includes('hero-value">±1.587%</div>') && cap.html.includes('Sync_Seg 1 · Prop_Seg 1 · Phase_Seg1 5 · Phase_Seg2 5 · SJW 4 (tq)'), 'the limited tolerance as hero');
      ok(twelve.includes('Tolerance allowed by condition I 1.656%') && twelve.includes('Tolerance allowed by condition II 1.667%')
        && twelve.includes('Oscillator tolerance allowed (df) ±1.587%') && twelve.includes('Usable oscillator tolerance ±1.587% (±15873 ppm)'), 'the two conditions as calculated, and what is used');
      ok(twelve.includes('The oscillator tolerance is limited by the value the Bosch paper gives as the largest possible tolerance (1.58 %); conditions I and II alone give 1.656%.'), 'the result names the limit');
      const capStep = cap.steps.find((x) => x.sym.startsWith('df = '));
      eq(`${capStep.num} = ${capStep.res} | ${capStep.note}`, '\\min(\\text{1.656 %}, \\text{1.667 %}, \\text{1.587 %}) = \\text{1.587 %} | cn_stepCap');
      ok(twelve.includes('Limited by the value the Bosch paper gives as the largest possible tolerance (1.58 %).'), 'and so does the step');
      eq(tableRows(cap.html).slice(1, 5).map((x) => `${x.cells[0]} ${x.cells[1]}`).join(' | '), '12 ±1.587% chosen | 8 ±1.485% | 16 ±1.25% | 24 ±0.8333%');
      // No bus and no node delay: a limit, and said to be one.
      const zero = show({ len: 0, tnode: 0 });
      ok(plainText(zero.html).includes('The propagation time is taken as 0 (bus length and node delay are 0). No network is without delay') && plainText(zero.html).includes('0 s ≤ 1 · 1 µs = 1 µs · margin 1 µs'), 'the note on a propagation time of zero');
      eq(zero.steps[2].res, '\\text{0}', 'zero quanta');
      eq(zero.steps[3].res, '1', 'Prop_Seg is 1 tq all the same');

      // A target sample point: the bit time whose sample point is closest (16 quanta, 81.25 %; 8 quanta give 75 %),
      // its own steps, and the target next to the result.
      const sp = show({ mode: 'sp' });
      const spText = plainText(sp.html);
      ok(sp.html.includes(cfgHero(4, 16)) && sp.html.includes('hero-value">81.25%</div>') && sp.html.includes('<div class="hero-sub">13 / 16 tq · target 80%</div>')
        && sp.html.includes('hero-value">±0.7317%</div>') && spText.includes('Sample point 81.25% (13 / 16 tq = 6.5 µs) · target 80%'), 'result and target');
      ok(sp.html.includes('Sync_Seg 1 · Prop_Seg 4 · Phase_Seg1 8 · Phase_Seg2 3 · SJW 3 (tq)'), 'its segments');
      ok(!sp.html.includes('class="msg warn"'), '81.25 % is the target as closely as whole quanta allow: no warning');
      ok(spText.includes('At every bit time the sample point is put as close to the target as it goes'), 'the note of the mode');
      eq(sp.steps.map((x) => x.sym.split(' = ')[0]).join(' · '), 't_{prop} · t_q · q · Prop \\ge \\max(1, ⌈q⌉) · f_{bit} · x · PS_2 · TSEG1 · Prop · PS_1 · SJW · df_I · df_{II} · df · SP · BTR0 · BTR1');
      eq(`${sp.steps[5].num} = ${sp.steps[5].res}`, '16 \\cdot (1 − \\text{80 %}) = \\text{3.2}');
      eq(`${sp.steps[6].res}/${sp.steps[7].num}/${sp.steps[7].res}/${sp.steps[8].num}/${sp.steps[8].res}/${sp.steps[9].num}/${sp.steps[9].res}`, '3/16 − 1 − 3/12/\\max(1, 2, 12 − 8)/4/12 − 4/8');
      // 87.5 % is met exactly by 16 quanta.
      const late = show({ mode: 'sp', sp: 87.5 });
      ok(late.html.includes(cfgHero(4, 16)) && late.html.includes('hero-value">87.5%</div>') && late.html.includes('<div class="hero-sub">14 / 16 tq · target 87.5%</div>')
        && late.html.includes('Sync_Seg 1 · Prop_Seg 5 · Phase_Seg1 8 · Phase_Seg2 2 · SJW 2 (tq)') && !late.html.includes('class="msg warn"'), 'on the target');
      // A target the result cannot come close to is said to be out of reach: 99 %, and 20 %.
      const far = plainText(show({ mode: 'sp', sp: 99 }).html);
      ok(far.includes('The chosen configuration samples at 87.5%, not at the target of 99%: its Phase_Seg2 of 2 tq is at the end of the range max(IPT, 1) … 8 tq, so the sample point cannot move closer to the target.'), 'a target beyond the shortest Phase_Seg2');
      ok(plainText(show({ mode: 'sp', sp: 20 }).html).includes('The chosen configuration samples at 50%, not at the target of 20%: its Phase_Seg2 of 8 tq is at the end of the range'), 'and beyond the longest');
      for (const target of [62.5, 75, 80, 84.375, 87.5]) ok(!plainText(show({ mode: 'sp', sp: target }).html).includes('The chosen configuration samples at'), `${target} %: no such warning`);
      ok(!text.includes('target 80%') && !text.includes('At every bit time the sample point'), 'nothing of it in the other mode');
      // The page does not recommend a sample point: the field says whose value to enter.
      const spField = fields.find((f) => f.key === 'sp');
      eq(page.strings.en[spField.hint], 'Enter the sample point your network or higher-layer protocol specifies.');
      eq(spField.info, undefined);

      // What is no input is an error with its text, and the drawing stays.
      const bad = show({ tol: 150 });
      eq(bad.r.ok, false);
      ok(bad.html.includes('class="msg error"') && plainText(bad.html).includes('A tolerance must be 0 % or more and below 100 %') && bad.svg.includes('<svg'), 'a tolerance out of range');
      ok(plainText(show({ mode: 'sp', sp: 0 }).html).includes('The target sample point must be above 0 % and at most 100 %'), 'a target of 0 %');
      ok(plainText(show({ brpmax: 2.5 }).html).includes('The largest prescaler must be a whole number of 1 or more'), 'a prescaler that is no whole number');
      ok(plainText(show({ len: -1 }).html).includes('cannot be negative') && plainText(show({ f: 0 }).html).includes('must be greater than zero'), 'bus and clock');
      ok(!/\{[a-z]+\}/.test(text + an1Text + boschText + offText + altText + noneText + longText + twelve + spText + far + looseText), 'no unfilled placeholder in a message');
    } finally {
      setLang(before);
    }
  }],

  ['canbit page: without a configuration the result says why and lists every bit time with its reason', () => {
    const before = getLang();
    setLang('en');
    try {
      const none = (set) => {
        const out = show(set);
        const text = plainText(out.html);
        // Valid numbers: a result, not an invalid input. No headline values and no checks; the reason as an error
        // message, the propagation time in three steps, and the table of every bit time.
        eq(`${out.r.ok}/${out.r.best}`, 'true/null', JSON.stringify(set));
        ok(out.html.startsWith('<ul class="msg error">') && !out.html.includes('class="msg-empty"'), `${JSON.stringify(set)}: the reason comes first, without the line for invalid input`);
        eq((out.html.match(/<ul class="msg error">[\s\S]*?<\/ul>/)[0].match(/<li>/g) ?? []).length, 1, 'one reason');
        ok(!out.html.includes('class="hero"') && !out.html.includes('class="checks"') && !text.includes('Register values'), `${JSON.stringify(set)}: nothing of a configuration`);
        ok(out.html.includes('class="block steps"') && out.html.includes('class="block origin"') && out.html.includes('class="refs"'), `${JSON.stringify(set)}: steps, derivation and sources stay`);
        eq(out.steps.map((x) => x.sym.split(' = ')[0]).join(' · '), 't_{prop} · t_{bit} · \\frac{t_{prop}}{t_{bit}}', JSON.stringify(set));
        const rows = tableRows(out.html);
        eq(rows.length, 19, 'a heading and every bit time');
        ok(rows.slice(1).every((x, i) => x.cells[0] === String(8 + i) && x.tags.join() === 'not valid' && x.span === 7 && !x.on && !x.bold), `${JSON.stringify(set)}: all of them not valid, in the order of NBT`);
        ok(out.svg.includes('>no valid configuration<') && !out.svg.includes('SJW') && out.svg.includes(page.strings.en.cn_dgAriaNone), `${JSON.stringify(set)}: the drawing says so, and is described as what it is`);
        ok(!/\{[a-z]+\}|NaN|undefined/.test(text), `${JSON.stringify(set)}: placeholder`);
        return { ...out, text, rows };
      };
      // The clock is below 8 times the bit rate: 4 MHz for 1 Mbit/s.
      const clock = none({ f: 4, rate: 1, rate_u: 'Mbps' });
      eq(clock.r.none, 'clock');
      ok(clock.text.includes('No valid configuration: the clock frequency is below 8 times the bit rate (4 MHz < 8 × 1 Mbit/s = 8 MHz). A bit lasts at least 8 time quanta, and a quantum cannot be shorter than one clock period.'), 'clock');
      eq(clock.rows[1].cells[1], 'not valid with BRP = 1 the bit rate is 500 kbit/s (−50%): no tolerance is left');
      eq(clock.rows[2].cells[1], 'not valid clock too slow: the prescaler would have to be 0.444, and 1 is the smallest');
      // … with the bus of the default (800 ns of a 1 µs bit) the length is named as well.
      ok(clock.html.includes('class="msg warn"') && clock.text.includes('The propagation time is more than half the bit time (tprop = 800 ns, bit time 1 µs, 80% of it)'), 'and the bus is long for 1 Mbit/s');
      // No prescaler in range: 80 MHz for 10 kbit/s with a prescaler up to 64.
      const brp = none({ f: 80, rate: 10 });
      eq(brp.r.none, 'brp');
      ok(brp.text.includes('No valid configuration: the prescaler does not reach. Even the longest bit time (25 tq) needs BRP = 320; the largest value is 64.'), 'prescaler');
      eq(brp.rows[18].cells[1], 'not valid the prescaler would have to be 320, and 64 is the largest');
      ok(!brp.html.includes('class="msg warn"'), 'nothing else to say');
      ok(plainText(show({ f: 80, rate: 10, brpmax: 1024 }).html).includes('Prescaler (BRP) 800'), 'a wider prescaler reaches, with the exact 10 · 800');
      // The clock is no product of a prescaler and a bit time: 9.5 MHz for 1 Mbit/s.
      const odd = none({ f: 9.5, rate: 1, rate_u: 'Mbps', len: 5 });
      eq(odd.r.none, 'rate');
      ok(odd.text.includes('No valid configuration: this clock cannot make this bit rate closely enough. fsys / bit rate = 9.5, which is not close enough to the product of a prescaler and an NBT from 8 to 25. The nearest rate is 950 kbit/s (−5%; NBT = 10, BRP = 1); that error uses up all the tolerance the segments allow.'), 'rate');
      eq(odd.rows[2].cells[1], 'not valid with BRP = 1 the bit rate is 1.056 Mbit/s (+5.56%): no tolerance is left');
      // The propagation time is too long: 1 Mbit/s over 100 m. The time and the bit time are given.
      const far = none({ f: 8, rate: 1, rate_u: 'Mbps', len: 100 });
      eq(far.r.none, 'prop');
      ok(far.text.includes('No valid configuration: the propagation time is too long for this bit rate. tprop = 1.3 µs, bit time 1 µs (130% of it). Prop_Seg can be 8 tq at most, and both phase segments need room as well.'), 'propagation, with t_prop and the bit time');
      eq(far.rows[1].cells[1], 'not valid BRP = 1, tq = 125 ns: Prop_Seg would have to be 11 tq, and 8 is the longest');
      ok(!far.html.includes('class="msg warn"'), 'the reason says it: no second message about the length');
      ok(far.text.includes('Propagation time to be covered 1.3 µs') && far.text.includes('Propagation time as a share of the bit time 130%'), 'the rows of the propagation');
      // … and over 30 m, where the quanta are there but no room for the phase segments.
      const tight = none({ f: 8, rate: 1, rate_u: 'Mbps', len: 30 });
      eq(tight.r.none, 'prop');
      eq(tight.rows[1].cells[1], 'not valid BRP = 1, tq = 125 ns: Prop_Seg needs 5 tq; no room is left for the phase segments');
      ok(plainText(show({ f: 8, rate: 1, rate_u: 'Mbps', len: 30, ipt: '1' }).html).includes('Prop_Seg 5 · Phase_Seg1 1 · Phase_Seg2 1 · SJW 1'), 'a controller with an IPT of 1 tq has one');
      // The target sample point cannot be met: 1 Mbit/s over 20 m with a target of 50 %.
      const target = none({ f: 8, rate: 1, rate_u: 'Mbps', len: 20, mode: 'sp', sp: 50 });
      eq(target.r.none, 'sp');
      ok(target.text.includes('The target sample point (50%) cannot be met at any bit time with this propagation time: either no quantum is left for Phase_Seg1, or Prop_Seg + Phase_Seg1 would exceed 16 tq. With the criterion “largest oscillator tolerance” there is a valid configuration.'), 'target');
      // … or lies too late for the only bit time there is: 25 MHz, 1 Mbit/s, 99 %.
      const late = none({ f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0, mode: 'sp', sp: 99 });
      eq(late.rows[18].cells[1], 'not valid this sample point needs Prop_Seg + Phase_Seg1 = 22 tq, and 16 is the most');
      ok(![clock, brp, odd, far, tight, target, late].some((x) => x.r.alt || x.html.includes('<a href="#/canbit') || x.text.includes('TSEG1 as one number')), 'none of these has a configuration with TSEG1 as one number either');

      // The segment limits. 16 MHz, 500 kbit/s, 100 m: 1300 ns are 10.4 quanta of 125 ns. With separate fields there is
      // no configuration; the message names the one a controller that is given TSEG1 as one number has, and links to it.
      const wide = none({ f: 16, rate: 500, len: 100 });
      eq(`${wide.r.none}/${wide.r.altOnly}/${wide.r.altBetter}`, 'prop/true/false');
      ok(wide.text.includes('No valid configuration: the propagation time is too long for this bit rate. tprop = 1.3 µs, bit time 2 µs (65% of it). Prop_Seg can be 8 tq at most, and both phase segments need room as well. '
        + 'Shorten the bus, lower the bit rate or use a transceiver with a shorter delay. '
        + 'On a controller that takes TSEG1 as one number a valid configuration exists: NBT = 16, BRP = 2, Prop_Seg 11, Phase_Seg1 2, Phase_Seg2 2, SJW 2 (tq); sample point 87.5%, usable tolerance ±0.4854%. '
        + 'If your controller programs Prop_Seg + Phase_Seg1 as one number (TSEG1), change “Segment limits”.'), 'one more sentence: the configuration of the other option');
      eq(wide.rows[9].cells[1], 'not valid BRP = 2, tq = 125 ns: Prop_Seg would have to be 11 tq, and 8 is the longest');
      ok(wide.html.includes('<p class="note"><a href="#/canbit?f=16&amp;f_u=MHz&amp;rate=500&amp;rate_u=kbps&amp;seg=sum&amp;len=100">Open the same inputs with “one number (TSEG1)”</a></p>'), 'and a link to the same inputs with it');
      ok(wide.html.indexOf('<a href="#/canbit') > wide.html.indexOf('</ul>') && wide.html.indexOf('<a href="#/canbit') < wide.html.indexOf('class="block steps"'), 'under the message, before the steps');
      // The link opens that configuration.
      const linkOf = (html) => html.match(/<a href="#\/canbit\?([^"]*)">/)[1].replace(/&amp;/g, '&');
      const opened = renderStatic(page, linkOf(wide.html));
      const openedText = plainText(opened.resultHtml);
      ok(opened.ok && openedText.includes('BRP 2 · NBT 16') && openedText.includes('Sync_Seg 1 · Prop_Seg 11 · Phase_Seg1 2 · Phase_Seg2 2 · SJW 2 (tq)') && openedText.includes('±0.4854%'), 'the configuration the message names');
      eq(opened.inputs.find((x) => x.key === 'seg').value, 'One number (TSEG1): Prop_Seg + Phase_Seg1 up to 16 tq');
      ok(!opened.resultHtml.includes('<a href="#/canbit'), 'there nothing is left to point to');
      // The other inputs travel as they are: units, an information processing time, a clock tolerance.
      const kept = show({ f: 16000, f_u: 'kHz', rate: 0.5, rate_u: 'Mbps', len: 100, brpmax: 32, ipt: '1', tol: 100, tol_u: 'ppm' });
      eq(linkOf(kept.html), 'f=16000&f_u=kHz&rate=0.5&rate_u=Mbps&brpmax=32&ipt=1&seg=sum&len=100&tol=100&tol_u=ppm');
      eq(JSON.stringify(show({ f: 16000, f_u: 'kHz', rate: 0.5, rate_u: 'Mbps', len: 100, brpmax: 32, ipt: '1', tol: 100, tol_u: 'ppm', seg: 'sum' }).r.best), JSON.stringify(kept.r.alt));
      // A target sample point that no bit time meets with separate fields: 8 MHz, 100 kbit/s, 500 m, 70 %.
      const wideSp = none({ rate: 100, len: 500, mode: 'sp', sp: 70 });
      eq(`${wideSp.r.none}/${wideSp.r.altOnly}`, 'sp/true');
      ok(wideSp.text.includes('With the criterion “largest oscillator tolerance” there is a valid configuration. On a controller that takes TSEG1 as one number a valid configuration exists: '
        + 'NBT = 20, BRP = 4, Prop_Seg 11, Phase_Seg1 2, Phase_Seg2 6, SJW 2 (tq); sample point 70%, usable tolerance ±0.3937%. If your controller programs'), 'the same sentence after the other reason');
      eq(linkOf(wideSp.html), 'rate=100&rate_u=kbps&seg=sum&len=500&mode=sp&sp=70', 'the parameters the calculator itself keeps in the address: fields at their default are left out');
      // With TSEG1 as one number the limit named is that of the sum. 8 MHz, 1 Mbit/s, 100 m: 11 quanta of the 7 there are.
      const sum = none({ seg: 'sum', f: 8, rate: 1, rate_u: 'Mbps', len: 100 });
      eq(sum.r.none, 'prop');
      ok(sum.text.includes('tprop = 1.3 µs, bit time 1 µs (130% of it). Prop_Seg + Phase_Seg1 (TSEG1) can be 16 tq at most, and both phase segments need room as well. Shorten the bus'), 'the limit of the option');
      eq(sum.rows[1].cells[1], 'not valid BRP = 1, tq = 125 ns: Prop_Seg needs 11 tq; no room is left for the phase segments');
      ok(!sum.html.includes('<a href="#/canbit') && sum.text.includes('Segment limits taken as “one number (TSEG1)”'), 'no link, and the note on the reading of the register layout');
      // … and a Prop_Seg that TSEG1 cannot hold: 16 MHz, 1 Mbit/s, 100 m needs 21 quanta of 62.5 ns.
      const sum16 = none({ seg: 'sum', f: 16, rate: 1, rate_u: 'Mbps', len: 100 });
      eq(sum16.rows[9].cells[1], 'not valid BRP = 1, tq = 62.5 ns: Prop_Seg would have to be 21 tq, and TSEG1 = 16 tq leaves 15 at most');
      eq(sum16.rows[1].cells[1], 'not valid BRP = 2, tq = 125 ns: Prop_Seg needs 11 tq; no room is left for the phase segments');
      // The messages in Turkish, with their numbers.
      setLang('tr');
      const tr = (set) => plainText(show(set).html);
      ok(tr({ f: 16, rate: 500, len: 100 }).includes('Prop_Seg en çok 8 tq olabilir ve iki faz dilimine de yer kalmalıdır. Hattı kısaltın, bit hızını düşürün ya da gecikmesi daha kısa bir alıcı-verici kullanın. '
        + 'TSEG1’i tek sayı olarak alan bir denetleyicide geçerli bir yapılandırma var: NBT = 16, BRP = 2, Prop_Seg 11, Phase_Seg1 2, Phase_Seg2 2, SJW 2 (tq); örnekleme noktası %87,5, kullanılabilir tolerans ±%0,4854. '
        + 'Denetleyiciniz Prop_Seg + Phase_Seg1 toplamını tek sayı (TSEG1) olarak programlıyorsa “Dilim sınırları” alanını değiştirin.'), 'tr: the configuration of the other option');
      ok(show({ f: 16, rate: 500, len: 100 }).html.includes('>Aynı girdileri “tek sayı (TSEG1)” seçeneğiyle aç</a>'), 'tr: the link');
      ok(tr({ seg: 'sum', f: 8, rate: 1, rate_u: 'Mbps', len: 100 }).includes('Prop_Seg + Phase_Seg1 (TSEG1) en çok 16 tq olabilir ve iki faz dilimine de yer kalmalıdır.'), 'tr: the limit of the sum');
      eq(tableRows(show({ seg: 'sum', f: 16, rate: 1, rate_u: 'Mbps', len: 100 }).html)[9].cells[1], 'geçersiz BRP = 1, tq = 62,5 ns: Prop_Seg 21 tq olmalıydı; TSEG1 = 16 tq en çok 15 tq bırakır');
      ok(tr({ f: 4, rate: 1, rate_u: 'Mbps' }).includes('Geçerli bir yapılandırma yok: saat frekansı bit hızının 8 katından düşük (4 MHz < 8 × 1 Mbit/s = 8 MHz).'), 'tr: clock');
      ok(tr({ f: 80, rate: 10 }).includes('En uzun bit süresinde (25 tq) bile BRP = 320 gerekir; en büyük değer 64.'), 'tr: prescaler');
      ok(tr({ f: 9.5, rate: 1, rate_u: 'Mbps' }).includes('fsys / bit hızı = 9,5; bu sayı, 8 … 25 arasındaki bir NBT ile bir ön bölücünün çarpımına yeterince yakın değil. En yakın hız 950 kbit/s (−%5; NBT = 10, BRP = 1)'), 'tr: rate');
      ok(tr({ f: 8, rate: 1, rate_u: 'Mbps', len: 100 }).includes('yayılma süresi bu bit hızı için fazla uzun. tprop = 1,3 µs, bit süresi 1 µs (oranı %130).'), 'tr: propagation');
      ok(tr({ f: 8, rate: 1, rate_u: 'Mbps', len: 20, mode: 'sp', sp: 50 }).includes('Hedef örnekleme noktası (%50) bu yayılma süresiyle hiçbir bit süresinde tutturulamıyor'), 'tr: target');
      ok(show({ f: 4, rate: 1, rate_u: 'Mbps' }).svg.includes('>geçerli yapılandırma yok<'), 'tr: drawing');
    } finally {
      setLang(before);
    }
  }],

  ['canbit page: the table lists every bit time, the valid ones ranked and the others with their reason', () => {
    const before = getLang();
    setLang('en');
    try {
      // AN1798 example 2: the two prescalers of the note, the one it chooses first and marked; sixteen bit times that miss the rate.
      const d = show();
      const rows = tableRows(d.html);
      eq(rows.length, 19, 'a heading and eighteen bit times');
      // The usable tolerance right after the bit time: the column a phone must not scroll out of view.
      eq(rows[0].cells.join('|'), 'NBT|Usable tolerance|BRP|tq|Prop / PS1 / PS2|SJW|Sample point|Rate error');
      eq(rows[1].cells.join('|'), '8|±1.485% chosen|8|1 µs|1 / 3 / 3|3|62.5%|0%');
      eq(rows[2].cells.join('|'), '16|±1.25%|4|500 ns|3 / 6 / 6|4|62.5%|0%');
      eq(rows.map((x) => (x.on ? 'h' : '-')).join(''), '-h-----------------', 'the result is shaded');
      eq(rows.map((x) => (x.bold ? 'b' : '-')).join(''), '-b-----------------', 'and its bit time is set in bold');
      eq(rows[1].tags.join(), 'chosen', 'and it is tagged, so that the mark does not rest on colour alone');
      eq(rows[2].tags.length, 0);
      eq(rows.slice(3).map((x) => x.cells[0]).join(), '9,10,11,12,13,14,15,17,18,19,20,21,22,23,24,25', 'the others in the order of NBT');
      ok(rows.slice(3).every((x) => x.tags.join() === 'not valid' && x.span === 7 && x.cells.length === 2), 'each with one cell for its reason');
      eq(rows[3].cells[1], 'not valid with BRP = 7 the bit rate is 127 kbit/s (+1.59%): no tolerance is left');
      eq(rows[7].cells[1], 'not valid with BRP = 5 the bit rate is 123.1 kbit/s (−1.54%): no tolerance is left', '13 quanta: the closest miss');
      const text = plainText(d.html);
      ok(text.includes('Every bit time (NBT = 8 … 25)'), 'title');
      ok(text.includes('Rows that give the bit rate exactly come first, because a rate offset is paid by every link of the network. Within either group the larger usable tolerance comes first, and on a tie the larger NBT. The shaded row tagged “chosen” is the result.')
        && !text.includes('closest to the target')
        && text.includes('Prop / PS1 / PS2: the length of Prop_Seg, Phase_Seg1 and Phase_Seg2 in tq.')
        && text.includes('“not exact”: at that bit time the prescaler does not give the target rate exactly; the error has been subtracted from the tolerance.')
        && text.includes('Rows tagged “not valid” follow at the end in the order of NBT, each with its reason.'), 'the legend explains ranking, abbreviations and tags');
      eq((d.html.match(/<div class="table-scroll"><table class="grid">/g) ?? []).length, 1, 'the table scrolls inside its own frame');
      // The rows are the ranking of the engine, with its numbers.
      eq(rows.slice(1, 1 + d.r.ranked.length).map((x) => x.cells[0]).join(), d.r.ranked.map((x) => x.nbt).join());
      // A clock that cannot make the rate: every valid row is tagged, the error stands in its column.
      const off = tableRows(show({ f: 10, rate: 124 }).html);
      eq(off[1].cells.join('|'), '9|±0.8894% chosen|9|900 ns|1 / 3 / 4|3|55.6%|−0.438% not exact');
      eq(off[2].cells.join('|'), '10|±0.7808%|8|800 ns|1 / 4 / 4|4|60%|+0.806% not exact');
      eq(off.slice(1, 6).map((x) => x.cells[0]).join(), '9,10,8,16,20');
      eq(off.slice(1, 6).map((x) => x.tags.join('+')).join(), 'chosen+not exact,not exact,not exact,not exact,not exact');
      // Exact and inexact rows side by side: the case of the Bosch paper has 9 quanta at −1.23 %.
      const bosch = tableRows(show(EXAMPLES.bosch).html);
      eq(bosch.slice(1, 6).map((x) => `${x.cells[0]}:${x.cells[1]}`).join(' '), '10:±1.587% chosen 8:±1.485% 16:±1.25% 20:±1% 9:±0.09287%');
      eq(bosch[5].cells[7], '−1.23% not exact');
      eq(bosch.slice(1, 6).map((x) => x.tags.length).join(''), '10001');
      // A tie on the tolerance puts the larger NBT first: 24 MHz, 250 kbit/s, 130 m.
      const tie = tableRows(show({ f: 24, rate: 250, len: 130 }).html);
      eq(tie.slice(1, 4).map((x) => `${x.cells[0]}:${x.cells[1]}:${x.cells[4]}`).join(' '), '16:±0.9804% chosen:7 / 4 / 4 12:±0.9804%:5 / 3 / 3 8:±0.4902%:4 / 1 / 2');
      // Each reason in words, with its numbers.
      const reasonOf = (set, nbt) => tableRows(show(set).html).find((x) => x.cells[0] === String(nbt)).cells[1];
      eq(reasonOf(EXAMPLES.an1, 17), 'not valid clock too slow: the prescaler would have to be 0.471, and 1 is the smallest');
      eq(reasonOf({ f: 32, rate: 10, len: 10, brpmax: 256 }, 8), 'not valid the prescaler would have to be 400, and 256 is the largest');
      eq(reasonOf({ f: 10, len: 420 }, 16), 'not valid BRP = 5, tq = 500 ns: Prop_Seg would have to be 9 tq, and 8 is the longest');
      eq(reasonOf({ f: 10, len: 420 }, 8), 'not valid BRP = 10, tq = 1 µs: Prop_Seg needs 5 tq; no room is left for the phase segments');
      eq(reasonOf({ f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0, mode: 'sp', sp: 99 }, 25), 'not valid this sample point needs Prop_Seg + Phase_Seg1 = 22 tq, and 16 is the most');
      // Exact rows before the others, whatever those keep: 32 MHz, 10 kbit/s, prescaler up to 256 (13 quanta keep 1.471 %).
      const mixed = tableRows(show({ f: 32, rate: 10, len: 10, brpmax: 256 }).html);
      eq(mixed.slice(1, 14).map((x) => `${x.cells[0]}${x.tags.includes('not exact') ? '~' : ''}`).join(' '), '16 20 25 13~ 14~ 15~ 17~ 18~ 19~ 23~ 21~ 22~ 24~');
      eq(mixed.slice(1, 5).map((x) => x.cells[1]).join(' | '), '±1.25% chosen | ±1% | ±0.8% | ±1.471%');
      eq(mixed.map((x) => (x.on ? 'h' : '-')).join(''), '-h-----------------');
      // A target sample point: the same columns, the rows by their distance to the target (81.25 % before 75 %), and the legend says so.
      const spShown = show({ mode: 'sp' });
      const sp = tableRows(spShown.html);
      eq(sp[0].cells.join('|'), rows[0].cells.join('|'));
      eq(sp.slice(1, 3).map((x) => `${x.cells[0]}:${x.cells[6]}:${x.cells[1]}`).join(' '), '16:81.3%:±0.7317% chosen 8:75%:±0.9804%');
      ok(plainText(spShown.html).includes('Rows that give the bit rate exactly come first, because a rate offset is paid by every link of the network. Within either group the row whose sample point is closest to the target comes first, '
        + 'on a tie the larger usable tolerance, then the larger NBT. The shaded row tagged “chosen” is the result.') && !plainText(spShown.html).includes('Within either group the larger usable tolerance comes first'), 'the legend of this criterion');
      // Four exact bit times, two of them on the target: 10 MHz, 125 kbit/s, 40 m, 80 %.
      eq(tableRows(show({ f: 10, len: 40, mode: 'sp' }).html).slice(1, 5).map((x) => `${x.cells[0]}:${x.cells[6]}:${x.cells[1]}`).join(' '), '20:80%:±0.7813% chosen 10:80%:±0.7813% 16:81.3%:±0.7317% 8:75%:±0.9804%');
      // TSEG1 as one number: the rows that need more than 8 quanta for the propagation are valid. 8 MHz, 100 kbit/s, 500 m.
      const sepRows = tableRows(show({ rate: 100, len: 500 }).html);
      eq(sepRows.slice(1, 2).map((x) => `${x.cells[0]}:${x.cells[1]}:${x.cells[4]}`).join(' '), '10:±0.3906% chosen:6 / 1 / 2');
      eq(`${sepRows[9].cells[1]} | ${sepRows[13].cells[1]}`, 'not valid BRP = 5, tq = 625 ns: Prop_Seg would have to be 9 tq, and 8 is the longest | not valid BRP = 4, tq = 500 ns: Prop_Seg would have to be 11 tq, and 8 is the longest');
      const sumRows = tableRows(show({ rate: 100, len: 500, seg: 'sum' }).html);
      eq(sumRows.slice(1, 4).map((x) => `${x.cells[0]}:${x.cells[1]}:${x.cells[4]}:${x.cells[5]}`).join(' '), '20:±0.7813% chosen:11 / 4 / 4:4 16:±0.7317%:9 / 3 / 3:3 10:±0.3906%:6 / 1 / 2:1');
      ok(sumRows.slice(4).every((x) => x.tags.join() === 'not valid'), 'three valid rows');
      // Turkish: the same rows with a decimal comma and the percent sign in front.
      setLang('tr');
      const tr = tableRows(show().html);
      eq(tr[0].cells.join('|'), 'NBT|Kullanılabilir tolerans|BRP|tq|Prop / PS1 / PS2|SJW|Örnekleme noktası|Hız hatası');
      eq(tr[1].cells.join('|'), '8|±%1,485 seçilen|8|1 µs|1 / 3 / 3|3|%62,5|%0');
      eq(tr[3].cells[1], 'geçersiz BRP = 7 ile bit hızı 127 kbit/s (+%1,59): tolerans kalmıyor');
      eq(tableRows(show({ f: 10, rate: 124 }).html)[1].cells[7], '−%0,438 tam değil');
    } finally {
      setLang(before);
    }
  }],

  ['canbit page: the URL parameters are the field keys, and a link opens the calculation it describes', () => {
    // The parameters lesson links are written with.
    eq(fields.map((f) => f.key).join(), 'ex,f,rate,brpmax,ipt,seg,len,tcab,tnode,mode,sp,tol');
    const opts = (k) => fields.find((f) => f.key === k).options.map((o) => o.value).join();
    eq(`${opts('ex')}|${opts('ipt')}|${opts('seg')}|${opts('mode')}`, 'none,an1,an2,bosch,long|0,1,2|sep,sum|tol,sp');
    const dflt = (k) => String(fields.find((f) => f.key === k).default);
    eq(`${dflt('ex')}/${dflt('f')}/${dflt('rate')}/${dflt('brpmax')}/${dflt('ipt')}/${dflt('seg')}/${dflt('len')}/${dflt('tcab')}/${dflt('tnode')}/${dflt('mode')}/${dflt('sp')}/${dflt('tol')}`, 'none/8/125/64/2/sep/50/5/150/tol/80/');
    const field = (k) => fields.find((f) => f.key === k);
    // The segment limits stand with the other properties of the controller, as a list of two, with the reason under it.
    eq(page.sections.find((x) => x.fields.includes(field('seg'))).fields.map((f) => f.key).join(), 'f,rate,brpmax,ipt,seg');
    eq(`${field('seg').type}/${field('seg').label}/${field('seg').hint}/${field('seg').options.map((o) => o.label)}`, 'select/cn_seg/cn_segHint/cn_segSep,cn_segSum');
    // Units: the clock in MHz first, the rate in kbit/s first; one unit for the bus; the tolerance in percent first.
    eq(field('f').units.join(), 'MHz,kHz,Hz');
    eq(field('rate').units.join(), 'kbps,Mbps,bps');
    eq(`${field('len').units}/${field('tcab').units}/${field('tnode').units}/${field('sp').units}/${field('tol').units}/${field('brpmax').units}`, 'm/ns/m/ns/pct/pct,ppm/undefined');
    // What the form accepts: a bus of no length and a node without delay are numbers; the prescaler is a whole number from 1.
    eq(`${field('len').valid}/${field('tcab').valid}/${field('tnode').valid}/${field('tol').valid}/${field('tol').optional}`, 'nonneg/nonneg/nonneg/nonneg/true');
    eq(`${field('brpmax').integer}/${field('brpmax').min}/${field('sp').max}/${field('f').valid}/${field('rate').valid}`, 'true/1/100/undefined/undefined');
    // The target sample point is asked for in its mode only.
    ok(fields.every((f) => (f.key === 'sp') === (typeof f.show === 'function')), 'one field depends on the mode');
    eq(`${field('sp').show({ mode: 'sp' })}/${field('sp').show({ mode: 'tol' })}`, 'true/false');
    // Presets: the common bit rates, clocks and prescaler widths; the tolerance in ppm and percent.
    eq(field('rate').presets.map((p) => `${p.value} ${p.unit}`).join(), '10 kbps,20 kbps,50 kbps,125 kbps,250 kbps,500 kbps,1 Mbps');
    eq(field('rate').presets.map((p) => p.label).join(), '10 kbit/s,20 kbit/s,50 kbit/s,125 kbit/s,250 kbit/s,500 kbit/s,1 Mbit/s');
    eq(field('f').presets.map((p) => `${p.value} ${p.unit}`).join(), '8 MHz,16 MHz,20 MHz,40 MHz');
    eq(field('brpmax').presets.map((p) => p.value).join(), '32,64,256,1024');
    eq(field('tol').presets.map((p) => `${p.value} ${p.unit}`).join(), '50 ppm,100 ppm,0.5 pct,1 pct');
    inBothLanguages((lang) => eq(field('tol').presets.map((p) => p.label).join(' | '), lang === 'tr' ? '±50 ppm | ±100 ppm | ±0,5 % | ±1 %' : '±50 ppm | ±100 ppm | ±0.5 % | ±1 %', `${lang}: tolerance presets`));

    const before = getLang();
    setLang('en');
    try {
      const open = (query) => {
        const out = renderStatic(page, query);
        const got = Object.fromEntries(out.inputs.map((x) => [x.key, `${x.value}${x.unit ? ` ${x.unit}` : ''}`]));
        return { ...out, got, text: plainText(out.resultHtml) };
      };
      // No parameters: NXP AN1798 example 2.
      const none = open('');
      eq(none.ok, true);
      eq(`${none.got.f}|${none.got.rate}|${none.got.brpmax}|${none.got.ipt}|${none.got.len}|${none.got.tcab}|${none.got.tnode}|${none.got.mode}`, '8 MHz|125 kbit/s|64|2 tq|50 m|5 ns/m|150 ns|Largest oscillator tolerance');
      eq(none.got.seg, 'Separate fields: Prop_Seg and Phase_Seg1 up to 8 tq each');
      ok(!('sp' in none.got) && !('tol' in none.got), 'the hidden target and the empty tolerance are not listed');
      ok(none.text.includes('BRP 8 · NBT 8') && none.text.includes('62.5%') && none.text.includes('±1.485%') && none.text.includes('Sync_Seg 1 · Prop_Seg 1 · Phase_Seg1 3 · Phase_Seg2 3 · SJW 3 (tq)'), 'result of the default');
      ok(none.diagramHtml.includes('<svg') && none.diagramHtml.includes('BRP 8 · NBT 8 · tq 1 µs'), 'with its drawing');
      // One link per example.
      const an2 = open('f=8&rate=125&len=50');
      eq(an2.text, none.text, 'example 2 by link is the default');
      const an1 = open('f=8&rate=1&rate_u=Mbps&len=20');
      eq(an1.ok, true);
      eq(`${an1.got.f}|${an1.got.rate}|${an1.got.len}`, '8 MHz|1 Mbit/s|20 m');
      ok(an1.text.includes('BRP 1 · NBT 8') && an1.text.includes('Prop_Seg 4 · Phase_Seg1 1 · Phase_Seg2 2 · SJW 1') && an1.text.includes('±0.4902%') && an1.text.includes('only one sample per bit'), 'example 1 by link');
      ok(open('f=8&rate=1000&len=20').text.includes('BRP 1 · NBT 8'), '… and with the rate in kbit/s');
      const bosch = open('f=10&len=40');
      ok(bosch.ok && bosch.text.includes('BRP 8 · NBT 10') && bosch.text.includes('Prop_Seg 1 · Phase_Seg1 4 · Phase_Seg2 4 · SJW 4') && bosch.text.includes('±1.587%'), 'the Bosch case by link');
      // The fourth example: 500 kbit/s over 100 m from 16 MHz, with TSEG1 as one number.
      const long = open('f=16&rate=500&len=100&seg=sum');
      eq(`${long.ok}|${long.got.f}|${long.got.rate}|${long.got.len}|${long.got.seg}`, 'true|16 MHz|500 kbit/s|100 m|One number (TSEG1): Prop_Seg + Phase_Seg1 up to 16 tq');
      ok(long.text.includes('BRP 2 · NBT 16') && long.text.includes('Sync_Seg 1 · Prop_Seg 11 · Phase_Seg1 2 · Phase_Seg2 2 · SJW 2 (tq)') && long.text.includes('87.5%') && long.text.includes('±0.4854%')
        && long.text.includes('65 (0x41)') && long.text.includes('28 (0x1C)'), 'its configuration and register bytes');
      eq(JSON.stringify(page.compute(...Object.values(inputs(EXAMPLES.long)))), JSON.stringify(canbit({ fHz: 16e6, rate: 500e3, lenM: 100, ...AN, seg: 'sum' })), 'the example is this link');
      eq(JSON.stringify(page.compute(...Object.values(inputs({ f: 16, rate: 500, len: 100, seg: 'sum' })))), JSON.stringify(page.compute(...Object.values(inputs(EXAMPLES.long)))));
      // … the same link without the option: no configuration, and the result says which one the option would give.
      const short16 = open('f=16&rate=500&len=100');
      eq(`${short16.ok}|${short16.got.seg}`, 'true|Separate fields: Prop_Seg and Phase_Seg1 up to 8 tq each');
      ok(short16.text.includes('No valid configuration: the propagation time is too long for this bit rate.') && short16.text.includes('a valid configuration exists: NBT = 16, BRP = 2, Prop_Seg 11, Phase_Seg1 2, Phase_Seg2 2, SJW 2 (tq)'), 'the counterpart');
      eq(open('f=16&rate=500&len=100&seg=sep').text, short16.text, 'the default written out');
      eq(open('f=16&rate=500&len=100&seg=tseg1').text, short16.text, 'a value that is no option is the default');
      // … and as a limit without any delay: the same segments.
      const limit = open('f=10&len=0&tnode=0');
      ok(limit.ok && limit.text.includes('BRP 8 · NBT 10') && limit.text.includes('Phase_Seg1 4 · Phase_Seg2 4') && limit.text.includes('The propagation time is taken as 0'), 'a bus of 0 m and a node delay of 0 ns are valid values');
      eq(`${limit.got.len}|${limit.got.tnode}`, '0 m|0 ns');
      // The example list in a link selects the entry only; the values travel as parameters.
      eq(open('ex=an1').got.ex, 'NXP AN1798, example 1: 8 MHz, 1 Mbit/s, 20 m');
      ok(open('ex=an1').text.includes('BRP 8 · NBT 8'), 'ex alone changes no value');
      // Every parameter, with its units; a value put in comes back as it was written.
      const sent = { f: '20000', f_u: 'kHz', rate: '0.5', rate_u: 'Mbps', brpmax: '32', ipt: '1', seg: 'sum', len: '25', tcab: '5.5', tnode: '120', mode: 'sp', sp: '87.5', tol: '100', tol_u: 'ppm' };
      const back = open(new URLSearchParams(sent).toString());
      eq(back.ok, true);
      eq(`${back.got.f}|${back.got.rate}|${back.got.brpmax}|${back.got.ipt}|${back.got.len}|${back.got.tcab}|${back.got.tnode}|${back.got.mode}|${back.got.sp}|${back.got.tol}`,
        '20000 kHz|0.5 Mbit/s|32|1 tq|25 m|5.5 ns/m|120 ns|Target sample point|87.5 %|100 ppm');
      eq(back.got.seg, 'One number (TSEG1): Prop_Seg + Phase_Seg1 up to 16 tq');
      const same = canbit({ fHz: 20e6, rate: 500e3, brpMax: 32, ipt: 1, seg: 'sum', lenM: 25, tCable: 5.5e-9, tNode: 120e-9, mode: 'sp', sp: 0.875, tol: 1e-4 });
      eq(same.seg, 'sum');
      eq(JSON.stringify(page.compute(...Object.values(inputs({ ...sent })))), JSON.stringify(same), 'the page passes the engine what the link says');
      ok(back.text.includes('target 87.5%') && back.text.includes('≤ ±'), 'target and tolerance check of the link');
      // Without a unit: MHz, kbit/s and percent.
      eq(open('tol=1').got.tol, '1 %');
      ok(open('tol=1').text.includes('±1% ≤ ±1.485%'), 'percent by default');
      ok(open('tol=100&tol_u=ppm').text.includes('±0.01% (100 ppm) ≤ ±1.485%'), 'ppm when it says so');
      eq(open('rate=250').got.rate, '250 kbit/s');
      // A target sample point by link.
      const sp = open('mode=sp&sp=87.5');
      eq(`${sp.ok}|${sp.got.mode}|${sp.got.sp}`, 'true|Target sample point|87.5 %');
      ok(sp.text.includes('BRP 4 · NBT 16') && sp.text.includes('14 / 16 tq · target 87.5%') && sp.text.includes('Sync_Seg 1 · Prop_Seg 5 · Phase_Seg1 8 · Phase_Seg2 2 · SJW 2 (tq)') && sp.text.includes('±0.4854%'), '16 quanta meet the target exactly');
      const sp80 = open('mode=sp');
      ok(sp80.text.includes('BRP 4 · NBT 16') && sp80.text.includes('81.25%') && sp80.text.includes('13 / 16 tq · target 80%') && sp80.text.includes('Sync_Seg 1 · Prop_Seg 4 · Phase_Seg1 8 · Phase_Seg2 3 · SJW 3 (tq)'), 'and the target of the field by default: 81.25 % for 80 %');
      ok(!open('sp=87.5').text.includes('target 87.5%') && open('sp=87.5').text.includes('62.5%'), 'the target alone does not change the mode');
      // A value that is not an option falls back to the default; an invalid number is an invalid input, not a wrong result.
      eq(open('ipt=5&mode=best&ex=nothing').ok, true);
      eq(open('ipt=5&mode=best&ex=nothing').text, none.text);
      const broken = open('rate=abc');
      eq(broken.ok, false);
      ok(broken.inputs.find((x) => x.key === 'rate').error.length > 0, 'the field carries its error');
      for (const q of ['f=0', 'f=-8', 'rate=0', 'len=-1', 'tcab=-5', 'tnode=-1', 'brpmax=0', 'brpmax=2.5', 'mode=sp&sp=0', 'mode=sp&sp=101', 'tol=-1', 'tol=150']) eq(open(q).ok, false, q);
      for (const q of ['len=0', 'tcab=0', 'tnode=0', 'brpmax=1', 'mode=sp&sp=100', 'tol=0', 'tol=150&tol_u=ppm', 'sp=0', 'sp=abc']) eq(open(q).ok, true, q);
      // Numbers that allow no configuration are not an invalid input: the link opens the reason.
      const short = open('f=4&rate=1&rate_u=Mbps');
      eq(short.ok, true, '4 MHz for 1 Mbit/s');
      ok(short.text.includes('No valid configuration: the clock frequency is below 8 times the bit rate') && short.resultHtml.includes('class="msg error"') && short.diagramHtml.includes('no valid configuration'), 'with its reason and its drawing');
      ok(open('rate=1&rate_u=Mbps&len=100').text.includes('tprop = 1.3 µs, bit time 1 µs'), 'a bus too long, by link');
    } finally {
      setLang(before);
    }
  }],

  ['canbit page: the drawing shows the bit to scale and stays clean for extreme or invalid inputs', () => {
    const sets = [
      {}, { mode: 'sp' }, { mode: 'sp', sp: 99 }, { mode: 'sp', sp: 1 }, { ipt: '0' }, { f: 16, rate: 500 }, { f: 20, rate: 1, rate_u: 'Mbps', len: 10 }, { f: 10, len: 40 }, { f: 12, len: 30 },
      { f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0 }, { f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0, ipt: '0' }, { f: 40, rate: 10, brpmax: 1024, len: 3000 }, { f: 10, len: 420 },
      { f: 8, rate: 1, rate_u: 'Mbps', len: 20 }, { f: 8, rate: 1, rate_u: 'Mbps', len: 30, ipt: '1' }, { len: 0, tnode: 0 }, { tcab: 0, tnode: 0 }, { f: 10, rate: 124 }, { f: 32, rate: 10, brpmax: 256 },
      { tol: 2 }, { tol: 99 }, { brpmax: 1, f: 1, rate: 125 }, { f: 80, rate: 10, brpmax: 1024 }, { f: 64.4, rate: 20, brpmax: 128, len: 0 },
      // TSEG1 as one number: a Prop_Seg of 9 to 15 quanta, up to all of TSEG1 but one.
      { seg: 'sum' }, { seg: 'sum', f: 16, rate: 500, len: 100 }, { seg: 'sum', rate: 100, len: 500 }, { seg: 'sum', f: 16, rate: 1, rate_u: 'Mbps', len: 40 }, { seg: 'sum', f: 40, rate: 50, len: 1000 },
      { seg: 'sum', f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 290 }, { seg: 'sum', f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 290, ipt: '0' }, { seg: 'sum', f: 18, rate: 1, rate_u: 'Mbps', len: 0, tnode: 400, ipt: '0' },
      { seg: 'sum', f: 18, rate: 1, rate_u: 'Mbps', len: 0, tnode: 400, ipt: '1' }, { seg: 'sum', f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0 }, { seg: 'sum', rate: 100, len: 500, mode: 'sp', sp: 70 },
      { seg: 'sum', f: 16, rate: 500, len: 100, mode: 'sp', sp: 87.5 }, { seg: 'sum', f: 16, rate: 1, rate_u: 'Mbps', len: 100 }, { f: 16, rate: 500, len: 100 },
      // No configuration, for each reason and at the far ends.
      { f: 4, rate: 1, rate_u: 'Mbps' }, { f: 80, rate: 10 }, { f: 9.5, rate: 1, rate_u: 'Mbps' }, { f: 8, rate: 1, rate_u: 'Mbps', len: 100 }, { f: 8, rate: 1, rate_u: 'Mbps', len: 20, mode: 'sp', sp: 50 },
      { len: 1e9 }, { len: 1e-9, tnode: 0 }, { tnode: 1e9 }, { tcab: 1e6 }, { f: 1e6 }, { f: 1e-3, f_u: 'Hz' }, { rate: 1e9 }, { rate: 1e-6, rate_u: 'bps' }, { f: 1e-6, f_u: 'Hz', rate: 1e9, rate_u: 'Mbps', len: 1e12 },
      { f: 4, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0 }, { brpmax: 1e9 },
      // Invalid input: the structure of a bit, without numbers.
      { f: '' }, { f: 'abc' }, { rate: '' }, { rate: 0 }, { f: -1 }, { len: -1 }, { len: '' }, { tcab: '' }, { tnode: 'x' }, { brpmax: 0 }, { brpmax: 2.5 }, { tol: -1 }, { tol: 150 },
      { mode: 'sp', sp: '' }, { mode: 'sp', sp: 0 }, { mode: 'sp', sp: 150 }, { f: '', mode: 'x', ipt: 'y' },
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
        if (/\{[a-z]+\}|cn_[A-Za-z]/.test(out.svg)) problems.push(`${lang} ${id}: a raw key or placeholder`);
        const b = out.r.ok ? out.r.best : null;
        // A configuration: four segments, the sample point, the jump width and a legend with numbers. None: two bars at most.
        // No result: the four segments without numbers.
        const four = ['soft', 'diel', 'zone', 'cu faded'].every((cls) => rectsOf(out.svg, cls).length >= 1);
        if (!!b !== /class="name"[^>]*>BRP \d+ · NBT \d+ · tq /.test(out.svg)) problems.push(`${lang} ${id}: the configuration is named ${b ? 'not' : 'without one'}`);
        if (out.r.ok && !b && (four || !out.svg.includes('class="badt"'))) problems.push(`${lang} ${id}: no configuration is not drawn as one`);
        if ((!out.r.ok || b) && (!four || (out.svg.match(/<path class="wave"/g) ?? []).length !== 1 || !out.svg.includes('>SJW'))) problems.push(`${lang} ${id}: segments, sample point or jump width missing`);
        if (!out.r.ok && (/\d (tq|ns|µs|ms|s)</.test(out.svg) || /%/.test(out.svg.replace(/aria-label="[^"]*"/, '')))) problems.push(`${lang} ${id}: numbers without a result`);
        if (b) {
          // To scale: the four segments fill the bit, each as wide as its quanta, and the propagation time lies inside Prop_Seg.
          const [sync, prop, ps1, ps2] = ['soft', 'diel', 'zone', 'cu faded'].map((cls) => rectsOf(out.svg, cls).find((x) => x.height === 26));
          const qw = 392 / b.nbt;
          const close = (a, c) => Math.abs(a - c) <= 0.11;
          if (!close(sync.width, qw) || !close(prop.width, b.prop * qw) || !close(ps1.width, b.ps1 * qw) || !close(ps2.width, b.ps2 * qw)) problems.push(`${lang} ${id}: segment widths`);
          if (!close(sync.x, 24) || !close(prop.x, 24 + qw) || !close(ps1.x, 24 + (1 + b.prop) * qw) || !close(ps2.x + ps2.width, 416)) problems.push(`${lang} ${id}: segment positions`);
          const sample = Number(out.svg.match(/<path class="wave" d="M([\d.]+),/)[1]);
          if (!close(sample, 24 + (1 + b.prop + b.ps1) * qw)) problems.push(`${lang} ${id}: the sample point is not at the end of Phase_Seg1`);
          const bracket = out.svg.match(/<path class="dimline" d="M([\d.]+),50H([\d.]+)M/);
          if (!bracket || !close(Number(bracket[1]), sample) || !close(Number(bracket[2]) - Number(bracket[1]), b.sjw * qw)) problems.push(`${lang} ${id}: the bracket of the jump width`);
          const ticks = out.svg.match(/<path class="dimline" d="((?:M[\d.]+,60V86)+)"/);
          if ((ticks?.[1].match(/M/g) ?? []).length !== b.nbt - 1) problems.push(`${lang} ${id}: one tick between any two quanta`);
          const cover = rectsOf(out.svg, 'zone-ok');
          if (out.r.tProp === 0 ? cover.length !== 0 : cover.length > 1) problems.push(`${lang} ${id}: the bar of the propagation time`);
          if (cover.length && (!close(cover[0].x, prop.x) || cover[0].width > prop.width + 0.11 || !close(cover[0].width, Math.min(b.quanta, b.prop) * qw))) problems.push(`${lang} ${id}: the propagation time under Prop_Seg, to scale`);
          if (!out.svg.includes(`>Sync_Seg 1 tq<`) || !out.svg.includes(`>Prop_Seg ${b.prop} tq<`) || !out.svg.includes(`>Phase_Seg1 ${b.ps1} tq<`) || !out.svg.includes(`>Phase_Seg2 ${b.ps2} tq<`) || !out.svg.includes(`>SJW ${b.sjw} tq<`)) problems.push(`${lang} ${id}: legend`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    const before = getLang();
    setLang('en');
    try {
      // AN1798 example 2: 8 quanta of 49 units between x = 24 and x = 416; 1 + 1 + 3 + 3.
      const d = show();
      for (const s of ['>the segments of one bit<', '>BRP 8 · NBT 8 · tq 1 µs<', '>sample point 62.5%<', '>SJW 3 tq<', '>propagation time to be covered 800 ns ≤ Prop_Seg 1 µs<',
        '>Sync_Seg 1 tq<', '>Prop_Seg 1 tq<', '>Phase_Seg1 3 tq<', '>Phase_Seg2 3 tq<']) ok(d.svg.includes(s), `default: ${s}`);
      ok(d.svg.includes(page.strings.en.cn_dgAria), 'described for a screen reader');
      eq(JSON.stringify(rectsOf(d.svg, 'soft')[0]), '{"x":24,"y":60,"width":49,"height":26}', 'Sync_Seg');
      eq(JSON.stringify(rectsOf(d.svg, 'diel')[0]), '{"x":73,"y":60,"width":49,"height":26}', 'Prop_Seg');
      eq(JSON.stringify(rectsOf(d.svg, 'zone')[0]), '{"x":122,"y":60,"width":147,"height":26}', 'Phase_Seg1');
      eq(JSON.stringify(rectsOf(d.svg, 'cu faded')[0]), '{"x":269,"y":60,"width":147,"height":26}', 'Phase_Seg2');
      ok(d.svg.includes('<path class="wave" d="M269,34V92"/>'), 'the sample point after 5 of 8 quanta');
      ok(d.svg.includes('<path class="dimline" d="M269,50H416M416,45V55"/>'), 'SJW = 3 tq from the sample point');
      // The propagation time: 800 ns of the 1000 ns of Prop_Seg, 0.8 · 49 = 39.2 units from the start of Prop_Seg.
      eq(JSON.stringify(rectsOf(d.svg, 'zone-ok')[0]), '{"x":73,"y":96,"width":39.2,"height":7}');
      ok(d.svg.includes('<path class="ext" d="M73,86V108M122,86V108"/>'), 'the extent of Prop_Seg carried down to it');
      // Example 1: the propagation time fills its four quanta exactly; the jump width is one quantum.
      const an1 = show(EXAMPLES.an1);
      eq(JSON.stringify(rectsOf(an1.svg, 'zone-ok')[0]), '{"x":73,"y":96,"width":196,"height":7}');
      eq(rectsOf(an1.svg, 'diel')[0].width, 196);
      ok(an1.svg.includes('>SJW 1 tq<') && an1.svg.includes('>sample point 75%<') && an1.svg.includes('<path class="wave" d="M318,34V92"/>'), 'example 1');
      // The Bosch case: 10 quanta of 39.2 units; the sample point after 6 of them; 700 ns of 800 ns.
      const bosch = show(EXAMPLES.bosch);
      near(rectsOf(bosch.svg, 'zone')[0].width, 156.8, 1e-9);
      ok(bosch.svg.includes('<path class="wave" d="M259.2,34V92"/>') && bosch.svg.includes('>BRP 8 · NBT 10 · tq 800 ns<') && bosch.svg.includes('>SJW 4 tq<'), 'the Bosch case');
      near(rectsOf(bosch.svg, 'zone-ok')[0].width, 0.875 * 39.2, 2e-3);
      // 25 quanta: every segment at its longest, 24 ticks.
      const full = show({ f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 0 });
      eq(full.r.best.nbt, 25);
      ok(full.svg.includes('>Prop_Seg 8 tq<') && full.svg.includes('>Phase_Seg2 8 tq<') && full.svg.includes('>SJW 4 tq<') && !full.svg.includes('zone-ok'), '25 quanta, no propagation time to draw');
      // A target sample point is drawn where it comes out, not where it was asked for.
      ok(show({ mode: 'sp' }).svg.includes('>sample point 81.3%<') && show({ mode: 'sp' }).svg.includes('>BRP 4 · NBT 16 · tq 500 ns<'), 'the sample point of the result');
      // TSEG1 as one number. The fourth example: 16 quanta of 24.5 units, Prop_Seg 11 of them, 1300 ns of its 1375 ns.
      const wide = show(EXAMPLES.long);
      for (const s of ['>BRP 2 · NBT 16 · tq 125 ns<', '>sample point 87.5%<', '>SJW 2 tq<', '>propagation time to be covered 1.3 µs ≤ Prop_Seg 1.38 µs<', '>Prop_Seg 11 tq<', '>Phase_Seg1 2 tq<', '>Phase_Seg2 2 tq<']) ok(wide.svg.includes(s), `long: ${s}`);
      eq(JSON.stringify(rectsOf(wide.svg, 'diel')[0]), '{"x":48.5,"y":60,"width":269.5,"height":26}', 'Prop_Seg: 11 of 16 quanta');
      eq(JSON.stringify(rectsOf(wide.svg, 'zone')[0]), '{"x":318,"y":60,"width":49,"height":26}', 'Phase_Seg1');
      near(rectsOf(wide.svg, 'zone-ok')[0].width, 10.4 * 24.5, 1e-9, '10.4 quanta of propagation time');
      ok(wide.svg.includes('<path class="wave" d="M367,34V92"/>'), 'the sample point after 14 of 16 quanta');
      // The longest Prop_Seg there is: 15 quanta. 25 MHz, 1 Mbit/s and a node delay of 290 ns: 580 ns are 14.5 quanta of 40 ns,
      // which leaves 15/1/8 (25 quanta). And 18 quanta (18 MHz, 400 ns, IPT 0): 15/1/1, the sample point after 17 of 18.
      const fifteen = show({ seg: 'sum', f: 25, rate: 1, rate_u: 'Mbps', len: 0, tnode: 290 });
      eq(`${fifteen.r.best.nbt}/${segs(fifteen.r.best)}`, '25/15/1/8/1');
      for (const s of ['>BRP 1 · NBT 25 · tq 40 ns<', '>Prop_Seg 15 tq<', '>Phase_Seg1 1 tq<', '>Phase_Seg2 8 tq<', '>SJW 1 tq<', '>sample point 68%<', '>propagation time to be covered 580 ns ≤ Prop_Seg 600 ns<']) ok(fifteen.svg.includes(s), `15 tq: ${s}`);
      near(rectsOf(fifteen.svg, 'diel')[0].width, 15 * 392 / 25, 1e-9);
      near(rectsOf(fifteen.svg, 'zone-ok')[0].width, 14.5 * 392 / 25, 0.06);
      eq(svgProblems(fifteen.svg).join(), '');
      const tight = show({ seg: 'sum', f: 18, rate: 1, rate_u: 'Mbps', len: 0, tnode: 400, ipt: '0' });
      eq(`${tight.r.best.nbt}/${segs(tight.r.best)}`, '18/15/1/1/1');
      ok(tight.svg.includes('>Prop_Seg 15 tq<') && tight.svg.includes('>sample point 94.4%<') && tight.svg.includes('>SJW 1 tq<'), '15 of 18 quanta');
      eq(svgProblems(tight.svg).join(), '');
      // The label of the sample point stays inside the drawing, and that of the jump width goes to the left of its bracket.
      ok(/<text[^>]*x="37[0-9.]*"[^>]*>sample point 94.4%</.test(tight.svg) && /<text[^>]*text-anchor="end"[^>]*>SJW 1 tq</.test(tight.svg), 'labels near the end of the bit');
      // No configuration: the nominal bit time and the propagation time to one scale. 1 Mbit/s over 100 m: 1.3 µs against 1 µs.
      const far = show({ f: 8, rate: 1, rate_u: 'Mbps', len: 100 });
      ok(far.svg.includes('>no valid configuration<') && far.svg.includes('>nominal bit time 1 µs<') && far.svg.includes('>propagation time to be covered 1.3 µs<'), 'what is drawn instead');
      near(rectsOf(far.svg, 'soft')[0].width, 392 / 1.3, 2e-4, 'the bit, shorter than …');
      eq(rectsOf(far.svg, 'zone-bad')[0].width, 392, '… the propagation time, which is what stands in the way');
      ok(!far.svg.includes('class="wave"') && !far.svg.includes('Sync_Seg'), 'no segments');
      // … for another reason the propagation time is drawn without the colour of a failure.
      const slow = show({ f: 4, rate: 1, rate_u: 'Mbps' });
      eq(`${rectsOf(slow.svg, 'zone-bad').length}/${rectsOf(slow.svg, 'zone').length}`, '0/1');
      near(rectsOf(slow.svg, 'zone')[0].width, 0.8 * 392, 2e-4);
      // Without a result: the structure of a bit with the names only.
      const bad = show({ f: '' });
      eq(bad.r.ok, false);
      ok(bad.svg.includes('>sample point<') && bad.svg.includes('>SJW<') && bad.svg.includes('>Phase_Seg1<') && bad.svg.includes('>propagation time to be covered (must fit into Prop_Seg)<'), 'names only');
      ok(!bad.svg.includes('BRP') && !bad.svg.includes(' tq<'), 'no numbers');
    } finally {
      setLang(before);
    }
  }],

  ['canbit page: Turkish and English strings match, and every key the page uses exists', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(cn_|warn_cn_|err_cn_)/.test(k)), 'all keys carry the cn_ prefix, so no other page is overwritten');
    // The same placeholders in both languages.
    const holes = (s) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join();
    eq(tr.filter((k) => holes(page.strings.tr[k]) !== holes(page.strings.en[k])).join(), '', 'placeholders differ');
    // Every message key the engine can return has a text: errors, the reasons for no configuration, warnings.
    for (const k of ['cn_positive', 'cn_option', 'cn_brpmax', 'cn_delay', 'cn_sp', 'cn_tol', 'cn_range']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['cn_noClock', 'cn_noBrp', 'cn_noRate', 'cn_noProp', 'cn_noSp']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['cn_long', 'cn_noExact', 'cn_inexact', 'cn_spOff', 'cn_ps1', 'cn_tolHigh']) ok(en.has(`warn_${k}`), `warn_${k}`);
    for (const k of ['cn_rBrpLow', 'cn_rBrpHigh', 'cn_rRateOff', 'cn_rPropLong', 'cn_rRoom', 'cn_rSpan']) ok(en.has(k), `reason ${k}`);
    // Labels, hints, info texts and options of the form.
    for (const s of page.sections) {
      ok(s.title === 'sectionSetup' || en.has(s.title), `section ${s.title}`);
      ok(s.note === undefined || en.has(s.note), `note of ${s.title}`);
      for (const f of s.fields) {
        for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).filter((o) => !o.raw).map((o) => o.label)]) ok(k === undefined || en.has(k), `${f.key}: ${k}`);
      }
    }
    // Field keys are unique and short (they become URL parameters); option values and unit keys are plain ASCII words.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[a-z0-9]{1,7}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => /^[A-Za-z0-9]+$/.test(o.value))), 'option values');
    ok(fields.every((f) => (f.units?.length ?? 0) < 2 || f.units.every((x) => /^[A-Za-z0-9]+$/.test(x))), 'unit keys that go into a link');
    // The plot: outputs with a label, inputs that are number fields.
    for (const o of page.plot.y) ok(en.has(o.label), `plot label ${o.label}`);
    for (const k of page.plot.x) eq(fields.find((f) => f.key === k)?.type, 'number', `plot input ${k}`);
    // Decimal comma and the percent sign in front in the Turkish texts that carry numbers.
    ok(page.strings.en.cn_exBosch.includes('1.58 %') && page.strings.tr.cn_exBosch.includes('%1,58'), 'example names');
    for (const k of ['cn_noteCap', 'cn_stepCap', 'cn_wDfMax']) ok(page.strings.en[k].includes('1.58 %') && page.strings.tr[k].includes('%1,58'), `${k}: the value of the Bosch paper`);
    // The wording of the limit, in both places it is named.
    for (const k of ['cn_noteCap', 'cn_stepCap']) {
      ok(page.strings.tr[k].includes('Bosch’un makalesinde izin verilen en büyük tolerans olarak verilen değer (%1,58) sınırlıyor'), `tr ${k}`);
      ok(page.strings.en[k].toLowerCase().includes('limited by the value the bosch paper gives as the largest possible tolerance (1.58 %)'), `en ${k}`);
    }
    // Why exact bit rates come first is said where the ranking is explained, for both criteria.
    for (const k of ['cn_tRankTol', 'cn_tRankSp']) {
      ok(page.strings.en[k].includes('a rate offset is paid by every link of the network') && page.strings.tr[k].includes('hız sapmasının bedelini ağdaki her bağlantı öder'), `${k}: why exact first`);
    }
    // The segment limits: label, options and hint as they were asked for, and the remark that the second option is this tool's reading.
    eq(`${page.strings.tr.cn_seg} | ${page.strings.tr.cn_segSep} | ${page.strings.tr.cn_segSum}`, 'Dilim sınırları | Ayrı alanlar: Prop_Seg ve Phase_Seg1 en çok 8 tq | Tek sayı (TSEG1): Prop_Seg + Phase_Seg1 en çok 16 tq');
    eq(`${page.strings.en.cn_seg} | ${page.strings.en.cn_segSep} | ${page.strings.en.cn_segSum}`, 'Segment limits | Separate fields: Prop_Seg and Phase_Seg1 up to 8 tq each | One number (TSEG1): Prop_Seg + Phase_Seg1 up to 16 tq');
    eq(`${page.strings.tr.cn_exLong} | ${page.strings.en.cn_exLong}`, '500 kbit/s, 100 m, 16 MHz (TSEG1 tek sayı) | 500 kbit/s over 100 m, 16 MHz (TSEG1 as one number)');
    ok(page.strings.tr.cn_segHint.includes('protokolün istediği en küçük ayar aralığıdır (Bosch, NXP AN1798)') && page.strings.tr.cn_segHint.includes('denetleyici yalnızca toplamı bilir, bu yüzden yayılmaya ayrılan kısım 8 tq’yu aşabilir')
      && page.strings.tr.cn_segHint.includes('Denetleyicinizin yazmaç tanımına bakın.'), 'tr: hint of the segment limits');
    ok(page.strings.en.cn_segHint.includes('the smallest programmable range the protocol requires (Bosch, NXP AN1798)') && page.strings.en.cn_segHint.includes('the controller knows only the sum')
      && page.strings.en.cn_segHint.includes('See the register description of your controller.'), 'en: hint of the segment limits');
    ok(page.strings.en.cn_noteSum.includes('what this tool reads from the two-byte register layout the Bosch paper describes') && page.strings.en.cn_noteSum.includes('not a range the sources tabulate'), 'en: the reading of the register layout');
    ok(page.strings.tr.cn_noteSum.includes('bu aracın Bosch’un anlattığı iki baytlı yazmaç düzeninden') && page.strings.tr.cn_noteSum.includes('kaynakların tablo olarak verdiği bir aralık değildir'), 'tr: the reading of the register layout');
    for (const k of ['cn_altOnly', 'cn_altTol', 'cn_altSp', 'cn_altExact', 'cn_altDo', 'cn_altOpen', 'cn_altCfg', 'cn_noteTseg1', 'cn_stepTseg1', 'cn_sTsegSum', 'cn_rPropLongSum', 'cn_limSep', 'cn_limSum']) ok(en.has(k), `segment limits: ${k}`);
    ok(page.strings.en.cn_tolInfo.includes('100 ppm = 0.01 %') && page.strings.tr.cn_tolInfo.includes('100 ppm = %0,01'), 'ppm against percent');
    ok(page.strings.en.err_cn_sp.includes('at most 100 %') && page.strings.tr.err_cn_sp.includes('en çok %100'), 'limits');
    // The example of the Bosch paper is named as the limiting case it is.
    ok(page.strings.en.cn_exBosch.includes('limiting case') && page.strings.tr.cn_exBosch.includes('sınır durum'), 'limiting case');
    // The terms of the brief in the Turkish page; the names of the segments stay English, with a Turkish gloss.
    for (const [key, word] of [['cn_rTq', 'Zaman kuantumu (tq)'], ['cn_rBrp', 'Ön bölücü (BRP)'], ['cn_rNbt', 'Bit süresi'], ['cn_secPick', 'Dilim'], ['cn_rSync', 'Sync_Seg (eşzamanlama dilimi)'],
      ['cn_rProp', 'Prop_Seg (yayılma dilimi)'], ['cn_rPs1', 'Phase_Seg1 (faz dilimi 1)'], ['cn_rPs2', 'Phase_Seg2 (faz dilimi 2)'], ['cn_hSp', 'Örnekleme noktası'],
      ['cn_rSjw', 'yeniden eşzamanlama sıçrama genişliği'], ['cn_hTol', 'osilatör toleransı'], ['cn_tcabInfo', 'yayılma gecikmesi'], ['cn_len', 'Hat uzunluğu'], ['cn_tnode', 'Düğüm'],
      ['cn_tnodeInfo', 'alıcı-verici'], ['cn_orgBit', 'zaman kuantumu']]) {
      ok(page.strings.tr[key].includes(word), `${key}: ${word}`);
    }
    // The node delay is an example value, and the hint says where the real one comes from, in both languages.
    ok(page.strings.en.cn_tnodeHint.includes('example value') && page.strings.en.cn_tnodeHint.includes('transceiver datasheet') && page.strings.en.cn_tnodeHint.includes('isolator and controller delays'), 'en: hint of the node delay');
    ok(page.strings.tr.cn_tnodeHint.includes('Örnek değer') && page.strings.tr.cn_tnodeHint.includes('alıcı-vericinin veri sayfasından') && page.strings.tr.cn_tnodeHint.includes('yalıtıcı ve denetleyici gecikmelerini'), 'tr: hint of the node delay');
    eq(fields.find((f) => f.key === 'tnode').hint, 'cn_tnodeHint');
    // Classical CAN only: the page says that the data phase of CAN FD is not covered.
    ok(page.strings.en.cn_note.includes('the data phase of CAN FD') && page.strings.tr.cn_note.includes('CAN FD’nin veri evresi'), 'in the note under the steps');
    ok(page.strings.en.cn_rateInfo.includes('data phase of CAN FD') && page.strings.tr.cn_rateInfo.includes('CAN FD’nin veri evresi'), 'and at the bit rate');
    // … and in the form, under the clock and the bit rate, where it shows without opening anything.
    const clockSection = page.sections.find((s) => s.fields.some((f) => f.key === 'rate'));
    eq(clockSection.note, 'cn_secNote');
    ok(page.strings.en.cn_secNote.includes('classical CAN') && page.strings.en.cn_secNote.includes('data phase of CAN FD') && page.strings.tr.cn_secNote.includes('Klasik CAN') && page.strings.tr.cn_secNote.includes('CAN FD’nin veri evresi'), 'the note of the form');
    // No untranslated key and no unfilled placeholder shows up in a rendered result or drawing.
    inBothLanguages((lang) => {
      for (const set of [
        {}, { mode: 'sp' }, { mode: 'sp', sp: 87.5, ipt: '1' }, { f: 10, rate: 124, tol: 1 }, { f: 32, rate: 10, len: 10, brpmax: 256 }, { f: 10, len: 420, tol: 50, tol_u: 'ppm' }, { f: 12, len: 30 }, { len: 0, tnode: 0 },
        { f: 4, rate: 1, rate_u: 'Mbps' }, { f: 80, rate: 10 }, { f: 9.5, rate: 1, rate_u: 'Mbps' }, { f: 8, rate: 1, rate_u: 'Mbps', len: 100 }, { f: 8, rate: 1, rate_u: 'Mbps', len: 30 },
        { f: 8, rate: 1, rate_u: 'Mbps', len: 20, mode: 'sp', sp: 50 }, { f: 25, rate: 1, rate_u: 'Mbps', mode: 'sp', sp: 99 }, { tol: 150 }, { rate: '' }, { brpmax: 0 }, { len: -1 }, { mode: 'sp', sp: 0 },
        ...Object.values(EXAMPLES).filter(Boolean),
      ]) {
        const { html, svg } = show(set);
        const shown = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?cn_[A-Za-z0-9]+/.test(shown), `${lang} ${JSON.stringify(set)}: an untranslated key is shown (${shown.match(/\b(ok_|warn_|err_)?cn_[A-Za-z0-9]+/)?.[0]})`);
        ok(!/\{[a-z]+\}/.test(plainText(html.replace(/<math>[\s\S]*?<\/math>/g, ' '))), `${lang} ${JSON.stringify(set)}: an unfilled placeholder`);
      }
      // Turkish numbers carry a decimal comma and the percent sign in front, also in the drawing; English ones a point.
      const d = show();
      const text = plainText(d.html);
      ok(d.html.includes(lang === 'tr' ? 'hero-value">%62,5</div>' : 'hero-value">62.5%</div>') && d.html.includes(lang === 'tr' ? 'hero-value">±%1,485</div>' : 'hero-value">±1.485%</div>'), `${lang}: headline values`);
      ok(d.html.includes(lang === 'tr' ? '±14851 ppm · her düğümün saati için' : '±14851 ppm · for the clock of every node'), `${lang}: the tolerance in ppm`);
      ok(text.includes(lang === 'tr' ? 'Örnekleme noktası %62,5 (5 / 8 tq = 5 µs)' : 'Sample point 62.5% (5 / 8 tq = 5 µs)'), `${lang}: a row`);
      ok(text.includes(lang === 'tr' ? 'Koşul II’nin izin verdiği tolerans %1,875' : 'Tolerance allowed by condition II 1.875%'), `${lang}: a condition`);
      ok(text.includes(lang === 'tr' ? '800 ns ≤ 1 · 1 µs = 1 µs · kalan pay 200 ns' : '800 ns ≤ 1 · 1 µs = 1 µs · margin 200 ns'), `${lang}: a check`);
      ok(d.svg.includes(lang === 'tr' ? '>örnekleme noktası %62,5<' : '>sample point 62.5%<') && d.svg.includes(lang === 'tr' ? '>bir bitin dilimleri<' : '>the segments of one bit<'), `${lang}: the drawing`);
      ok(show(EXAMPLES.bosch).svg.includes(lang === 'tr' ? '>gereken yayılma süresi 700 ns ≤ Prop_Seg 800 ns<' : '>propagation time to be covered 700 ns ≤ Prop_Seg 800 ns<'), `${lang}: caption of the drawing`);
      // The names of the segments are the same in both languages; the gloss is Turkish.
      ok(text.includes(lang === 'tr' ? 'Phase_Seg1 (faz dilimi 1) 3 tq = 3 µs' : 'Phase_Seg1 (phase buffer segment 1) 3 tq = 3 µs'), `${lang}: a segment`);
      // Warnings and notes in both languages.
      const off = plainText(show({ f: 10, rate: 124 }).html);
      ok(off.includes(lang === 'tr' ? 'Bu saat bu bit hızını tam veremiyor: fsys / bit hızı = 80,64516' : 'This clock cannot make this bit rate exactly: fsys / bit rate = 80.64516'), `${lang}: warning`);
      ok(off.includes(lang === 'tr' ? 'Bit hızı hatası −%0,4381 (−4381 ppm)' : 'Bit rate error −0.4381% (−4381 ppm)'), `${lang}: the error`);
      ok(plainText(show(EXAMPLES.an1).html).includes(lang === 'tr' ? 'bit başına yalnızca tek örnek alınabilir' : 'only one sample per bit can be taken'), `${lang}: one sample`);
      ok(plainText(show({ f: 10, len: 420 }).html).includes(lang === 'tr' ? 'hat bu bit hızı için uzun (TI SPRAC35’in ölçütü)' : 'the bus is long for this bit rate (the criterion of TI SPRAC35)'), `${lang}: a long bus`);
      ok(plainText(show({ tol: 2 }).html).includes(lang === 'tr' ? 'Bu düğümün saat toleransı (±%2) bu yapılandırmanın izin verdiğinden (±%1,485) büyük.' : 'The clock tolerance of this node (±2%) is more than this configuration allows (±1.485%).'), `${lang}: the clock`);
      ok(text.includes(lang === 'tr' ? 'ağın tamamı, toleransı en dar olan düğümle sınırlıdır (Bosch)' : 'the network as a whole is limited by the node with the narrowest tolerance range (Bosch)'), `${lang}: every node`);
      ok(text.includes(lang === 'tr' ? 'Hesaba katılmayanlar: CAN FD’nin veri evresi' : 'Not included: the data phase of CAN FD'), `${lang}: what is not modelled`);
      const capped = plainText(show({ f: 12, len: 30 }).html);
      ok(capped.includes(lang === 'tr' ? 'Osilatör toleransını Bosch’un makalesinde izin verilen en büyük tolerans olarak verilen değer (%1,58) sınırlıyor; koşul I ve II tek başına %1,656 verir.'
        : 'The oscillator tolerance is limited by the value the Bosch paper gives as the largest possible tolerance (1.58 %); conditions I and II alone give 1.656%.'), `${lang}: the 1.58 % as the limit`);
      ok(capped.includes(lang === 'tr' ? 'Bosch’un makalesinde izin verilen en büyük tolerans olarak verilen değer (%1,58) sınırlıyor.' : 'Limited by the value the Bosch paper gives as the largest possible tolerance (1.58 %).'), `${lang}: and in the step`);
      ok(capped.includes(lang === 'tr' ? 'Kullanılabilir osilatör toleransı ±%1,587 (±15873 ppm)' : 'Usable oscillator tolerance ±1.587% (±15873 ppm)'), `${lang}: the limited value`);
      // The ranking and the segment limits in both languages.
      ok(text.includes(lang === 'tr' ? 'Bit hızını tam veren satırlar önce gelir, çünkü hız sapmasının bedelini ağdaki her bağlantı öder.' : 'Rows that give the bit rate exactly come first, because a rate offset is paid by every link of the network.'), `${lang}: exact first, and why`);
      const spOff = plainText(show({ mode: 'sp', sp: 99 }).html);
      ok(spOff.includes(lang === 'tr' ? 'Seçilen yapılandırma hedefteki %99 yerine %87,5 noktasında örnekliyor: Phase_Seg2 = 2 tq, max(IPT, 1) … 8 tq aralığının ucunda olduğundan örnekleme noktası hedefe daha fazla yaklaşamıyor.'
        : 'The chosen configuration samples at 87.5%, not at the target of 99%: its Phase_Seg2 of 2 tq is at the end of the range max(IPT, 1) … 8 tq, so the sample point cannot move closer to the target.'), `${lang}: a target out of reach`);
      const inexact = plainText(show({ f: 40, rate: 50, len: 1000 }).html);
      ok(inexact.includes(lang === 'tr' ? 'Bit hızını tam veren geçerli bir yapılandırma yok: hızı tam veren bit süreleri (NBT = 16, 20, 25) burada geçersiz; nedenleri tablodaki satırlarında yazılı. Seçilen yapılandırmanın hızı 50,1253 kbit/s (+%0,251)'
        : 'No valid configuration gives the bit rate exactly: the bit times that do (NBT = 16, 20, 25) are not valid here; their rows in the table say why. The chosen configuration runs at 50.1253 kbit/s (+0.251%)'), `${lang}: no exact configuration`);
      ok(inexact.includes(lang === 'tr' ? 'TSEG1’i tek sayı olarak alan bir denetleyicide bit hızını tam veren bir yapılandırma var: NBT = 20, BRP = 40, Prop_Seg 11, Phase_Seg1 4, Phase_Seg2 4, SJW 4 (tq); örnekleme noktası %80, kullanılabilir tolerans ±%0,7813.'
        : 'On a controller that takes TSEG1 as one number a configuration gives the bit rate exactly: NBT = 20, BRP = 40, Prop_Seg 11, Phase_Seg1 4, Phase_Seg2 4, SJW 4 (tq); sample point 80%, usable tolerance ±0.7813%.'), `${lang}: and one with the other segment limits`);
      const better = plainText(show({ rate: 100, len: 500 }).html);
      ok(better.includes(lang === 'tr' ? 'TSEG1’i tek sayı olarak alan bir denetleyicide kullanılabilir tolerans ±%0,7813 olur (burada ±%0,3906): NBT = 20, BRP = 4, Prop_Seg 11, Phase_Seg1 4, Phase_Seg2 4, SJW 4 (tq); örnekleme noktası %80. Denetleyiciniz Prop_Seg + Phase_Seg1 toplamını tek sayı (TSEG1) olarak programlıyorsa “Dilim sınırları” alanını değiştirin. Aynı girdileri “tek sayı (TSEG1)” seçeneğiyle aç'
        : 'On a controller that takes TSEG1 as one number the usable tolerance becomes ±0.7813% (here ±0.3906%): NBT = 20, BRP = 4, Prop_Seg 11, Phase_Seg1 4, Phase_Seg2 4, SJW 4 (tq); sample point 80%. If your controller programs Prop_Seg + Phase_Seg1 as one number (TSEG1), change “Segment limits”. Open the same inputs with “one number (TSEG1)”'), `${lang}: a larger tolerance with the other segment limits`);
      const closer = plainText(show({ rate: 100, len: 500, mode: 'sp', sp: 87.5 }).html);
      ok(closer.includes(lang === 'tr' ? 'TSEG1’i tek sayı olarak alan bir denetleyicide örnekleme noktası hedefe daha yakın düşer: %87,5 (burada %80). Yapılandırma: NBT = 16, BRP = 5, Prop_Seg 9, Phase_Seg1 4, Phase_Seg2 2, SJW 2 (tq); kullanılabilir tolerans ±%0,4854.'
        : 'On a controller that takes TSEG1 as one number the sample point comes closer to the target: 87.5% (here 80%). The configuration: NBT = 16, BRP = 5, Prop_Seg 9, Phase_Seg1 4, Phase_Seg2 2, SJW 2 (tq); usable tolerance ±0.4854%.'), `${lang}: a closer sample point with the other segment limits`);
      const long = show(EXAMPLES.long);
      const longText = plainText(long.html);
      ok(longText.includes(lang === 'tr' ? 'Prop_Seg burada 8 tq’dan uzun. Denetleyiciye iki dilim ayrı ayrı değil, toplamları yazılır: TSEG1 = Prop_Seg + Phase_Seg1 = 13 tq.'
        : 'Prop_Seg is longer than 8 tq here. The controller is not given the two segments separately but their sum: TSEG1 = Prop_Seg + Phase_Seg1 = 13 tq.'), `${lang}: the controller is given the sum`);
      ok(longText.includes(lang === 'tr' ? 'Prop_Seg 8 tq’dan uzun: denetleyiciye iki dilim ayrı ayrı değil, toplamları TSEG1 = Prop_Seg + Phase_Seg1 yazılır.' : 'Prop_Seg is longer than 8 tq: the controller is given the sum TSEG1 = Prop_Seg + Phase_Seg1, not the two segments.'), `${lang}: and the step says so`);
      ok(longText.includes(lang === 'tr' ? 'Dilim sınırları “tek sayı (TSEG1)” olarak alındı.' : 'Segment limits taken as “one number (TSEG1)”.'), `${lang}: the reading of the register layout`);
      ok(long.svg.includes(lang === 'tr' ? '>örnekleme noktası %87,5<' : '>sample point 87.5%<') && long.svg.includes('>Prop_Seg 11 tq<'), `${lang}: its drawing`);
      eq(page.strings[lang].cn_hTol, lang === 'tr' ? 'Kullanılabilir osilatör toleransı' : 'Usable oscillator tolerance', `${lang}: label`);
      // The sources are names, the same in both languages.
      for (const name of ['The Configuration of the CAN Bit Timing', 'NXP (Freescale) AN1798', 'TI SPRAC35']) ok(d.html.includes(name), `${lang}: ${name}`);
    });
  }],
];
