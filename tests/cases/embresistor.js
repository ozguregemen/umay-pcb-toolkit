// Embedded resistor (src/engine/embresistor.js, src/pages/embresistor.js).
// Expected values are worked out by hand in the comments.

import { near, eq, ok } from '../assert.js';
import {
  embResistor, squares, elementResistance, lengthFor, toleranceWindow, powerDensity, atTemperature,
  STANDARD_SHEETS, SHEET_TOL_PCT, DIM_TOL_MM, MIN_FEATURE_MM, SQUARES_MIN, SQUARES_MAX, SOLVES,
} from '../../src/engine/embresistor.js';
import { registerStrings, setLang, getLang, dictionaries } from '../../src/i18n.js';
import { getPref, setPref } from '../../src/prefs.js';
import { stepsTrace, parseNumber } from '../../src/ui/calculator.js';
import { plotInputs, plotOutputs, sweep } from '../../src/ui/sweep.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/embresistor.js';

registerStrings(page.strings);

// The default element: 100 Ω/sq, 1.0 × 0.5 mm, sheet tolerance 5 %, dimensional tolerance 0.025 mm.
const base = { sheetOhm: 100, lengthMm: 1, widthMm: 0.5 };
const calc = (o = {}) => embResistor({ ...base, ...o });
const err = (r) => (r.ok ? 'ok' : r.errors.join());

/** True when no number anywhere in the result is NaN or infinite. */
function finiteAll(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(finiteAll);
  return true;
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
/** Runs fn with metric display units, whatever the reader of the browser runner prefers; the preference is put back. */
function inMetric(fn) {
  const units = getPref('units');
  try {
    if (units !== 'metric') setPref('units', 'metric');
    return fn();
  } finally {
    if (getPref('units') !== units) setPref('units', units);
  }
}
/** Problems of a diagram: a missing number, a comma in geometry, a shape of negative size or outside the drawing. */
function svgProblems(svgText) {
  const bad = [];
  if (/NaN|undefined|Infinity/.test(svgText)) bad.push('NaN/undefined/Infinity');
  const [, , , W, H] = svgText.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
  for (const [, tag, attrs] of svgText.matchAll(/<(rect|circle|text)\b([^>]*)>/g)) {
    const a = Object.fromEntries([...attrs.matchAll(/\s(x|y|cx|cy|r|width|height)="([^"]*)"/g)].map(([, k, val]) => [k, val]));
    for (const [k, val] of Object.entries(a)) if (!/^-?\d+(\.\d+)?$/.test(val)) bad.push(`${tag} ${k}="${val}"`);
    if (tag === 'rect') {
      const [x, y, w, h] = [a.x, a.y, a.width, a.height].map(Number);
      if (w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > W + 0.5 || y + h > H + 0.5) bad.push(`rect ${x},${y} ${w}×${h}`);
    }
    if (tag === 'text' && !(Number(a.x) >= 0 && Number(a.x) <= W && Number(a.y) >= 0 && Number(a.y) <= H)) bad.push(`text at ${a.x},${a.y}`);
  }
  for (const [, val] of svgText.matchAll(/\s(?:d|points)="([^"]*)"/g)) {
    const nums = (val.match(/-?\d+(\.\d+)?(e[-+]?\d+)?/gi) ?? []).map(Number);
    if (nums.some((x) => x < -0.5 || x > Math.max(W, H) + 0.5)) bad.push(`path outside the drawing: ${val.slice(0, 40)}`);
    if (/\d,\d+,\d/.test(val.replace(/[A-Za-z]/g, ' '))) bad.push(`comma in ${val.slice(0, 40)}`);
  }
  return bad;
}
const geometryCount = (svgText) => [...svgText.matchAll(/\s(?:d|points|transform|x|y|cx|cy|r|width|height)="([^"]*)"/g)]
  .reduce((n, [, val]) => n + (val.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).length, 0);
/** The resistor element as drawn: [width, height] of its filled rectangle. */
const elementBox = (svgText) => svgText.match(/<rect class="zone(?:-ok|-bad)?" x="[\d.]+" y="[\d.]+" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);
/** Number of division lines between squares (the first thin-line path; the legend sample is horizontal). */
const divisions = (svgText) => (svgText.match(/<path class="leader" d="((?:M[\d.]+,[\d.]+V[\d.]+)+)"/)?.[1].match(/V/g) ?? []).length;

export const cases = [
  ['embresistor: defaults give 2 squares and 200 Ω', () => {
    // N = 1.0 / 0.5 = 2; R = 100 Ω/sq · 2 = 200 Ω; A = 0.5 mm²
    const r = calc();
    eq(r.ok, true);
    eq(r.solve, 'r');
    near(r.squares, 2, 1e-12);
    near(r.resistanceOhm, 200, 1e-12);
    near(r.areaMm2, 0.5, 1e-12);
    eq(r.targetOhm, null);
    eq(r.power, null);
    eq(r.temp, null);
    // The tolerances start at 5 % and 0.025 mm.
    eq(SHEET_TOL_PCT, 5);
    eq(DIM_TOL_MM, 0.025);
    eq(r.sheetTolPct, 5);
    eq(r.dimTolMm, 0.025);
    eq(STANDARD_SHEETS.join(), '10,25,50,100,250');
    eq(SOLVES.join(), 'r,l');
    eq(`${MIN_FEATURE_MM}/${SQUARES_MIN}/${SQUARES_MAX}`, '0.1/0.2/50');
    // The pieces are public as well.
    eq(squares(1, 0.5), 2);
    eq(elementResistance(100, 1, 0.5), 200);
  }],

  ['embresistor: a square of any size has the sheet resistance', () => {
    // L = W → N = 1 → R = R_s, whether the square is 0.2 mm or 20 mm.
    for (const side of [0.2, 1, 20]) near(calc({ lengthMm: side, widthMm: side }).resistanceOhm, 100, 1e-12);
    // Scaling L and W together keeps R; R follows L and 1/W.
    near(calc({ lengthMm: 4, widthMm: 2 }).resistanceOhm, 200, 1e-12);
    near(calc({ lengthMm: 3 }).resistanceOhm, 600, 1e-12);
    near(calc({ widthMm: 0.25 }).resistanceOhm, 400, 1e-12);
    near(calc({ sheetOhm: 25 }).resistanceOhm, 50, 1e-12);
    // 25 Ω/sq, 0.25 × 2 mm: N = 0.125, R = 3.125 Ω, with the "few squares" warning.
    const few = calc({ sheetOhm: 25, lengthMm: 0.25, widthMm: 2 });
    near(few.squares, 0.125, 1e-12);
    near(few.resistanceOhm, 3.125, 1e-12);
    ok(few.warnings.includes('eb_fewSq'), 'few squares');
    ok(!few.warnings.includes('eb_manySq') && !few.warnings.includes('eb_small'), 'no other size warning');
  }],

  ['embresistor: length for a target resistance', () => {
    // L = R_t · W / R_s = 4700 · 0.3 / 250 = 5.64 mm; N = 5.64 / 0.3 = 18.8
    const r = embResistor({ solve: 'l', targetOhm: 4700, sheetOhm: 250, widthMm: 0.3 });
    eq(r.ok, true);
    eq(r.solve, 'l');
    near(r.lengthMm, 5.64, 1e-12);
    near(r.squares, 18.8, 1e-12);
    eq(r.resistanceOhm, 4700, 'the resistance is the target itself');
    eq(r.targetOhm, 4700);
    near(r.areaMm2, 1.692, 1e-12);
    near(lengthFor(4700, 250, 0.3), 5.64, 1e-12);
    // The other direction gives the target back.
    near(embResistor({ sheetOhm: 250, lengthMm: r.lengthMm, widthMm: 0.3 }).resistanceOhm, 4700, 1e-12);
    // A length entered is not looked at in this mode, and a target is not in the other.
    near(embResistor({ solve: 'l', targetOhm: 200, sheetOhm: 100, widthMm: 0.5, lengthMm: -3 }).lengthMm, 1, 1e-12);
    near(calc({ targetOhm: -1 }).resistanceOhm, 200, 1e-12);
    // Worst case with the length found: R_max = 250 · 1.05 · 5.665 / 0.275 = 5407.5 Ω; R_min = 250 · 0.95 · 5.615 / 0.325 = 4103.269 Ω
    near(r.tol.maxOhm, 5407.5, 1e-9);
    near(r.tol.minOhm, 4103.269231, 1e-8);
    eq(r.tol.dominant.join(), 'width', 'd / W = 8.33 % is the largest share');
  }],

  ['embresistor: worst-case window and statistical tolerance at the defaults', () => {
    // R_max = 105 · 1.025 / 0.475 = 226.578947 Ω (+13.289 %); R_min = 95 · 0.975 / 0.525 = 176.428571 Ω (−11.786 %)
    const t = calc().tol;
    near(t.maxOhm, 226.578947, 1e-8);
    near(t.minOhm, 176.428571, 1e-8);
    near(t.maxPct, 13.289474, 1e-6);
    near(t.minPct, -11.785714, 1e-6);
    // √(0.05² + 0.025² + 0.05²) = √0.005625 = 7.5 %
    near(t.rssPct, 7.5, 1e-12);
    near(t.sheetPct, 5, 1e-12);
    near(t.lengthPct, 2.5, 1e-12);
    near(t.widthPct, 5, 1e-12);
    // Sheet resistance and width contribute the same 5 %: both are named.
    eq(t.dominant.join(), 'sheet,width');
    eq(t.minZero, false);
    // The dimensional tolerance alone: 1.025 / 0.475 · 0.5 − 1 = 7.8947 %, more than the 5 % of the sheet → warning.
    near(t.dimPct, 7.894737, 1e-6);
    ok(calc().warnings.includes('eb_dimTol'), 'the dimensions move R more than the sheet resistance');
    eq(calc().warnings.join(), 'eb_dimTol');
    // The window is not symmetric: the upward deviation is the larger one.
    ok(t.maxPct > -t.minPct && -t.minPct > t.rssPct, 'worst case above RSS');
    // toleranceWindow alone gives the same, and takes the same defaults.
    near(toleranceWindow(base).maxOhm, t.maxOhm, 1e-12);
    near(toleranceWindow({ ...base, sheetTolPct: 5, dimTolMm: 0.025 }).rssPct, 7.5, 1e-12);
  }],

  ['embresistor: which tolerance dominates, and what widening the element does', () => {
    // Sheet alone: ±10 % with exact dimensions → 180 … 220 Ω, RSS 10 %.
    const s = calc({ sheetTolPct: 10, dimTolMm: 0 }).tol;
    near(s.minOhm, 180, 1e-12);
    near(s.maxOhm, 220, 1e-12);
    near(s.rssPct, 10, 1e-12);
    eq(s.dominant.join(), 'sheet');
    eq(s.dimPct, 0);
    eq(calc({ sheetTolPct: 10, dimTolMm: 0 }).warnings.length, 0);
    // Dimensions alone, 0.5 × 2 mm with ±0.05 mm: R_max = 100 · 0.55 / 1.95 = 28.2051 Ω, R_min = 100 · 0.45 / 2.05 = 21.9512 Ω
    const l = calc({ lengthMm: 0.5, widthMm: 2, sheetTolPct: 0, dimTolMm: 0.05 }).tol;
    near(l.maxOhm, 28.205128, 1e-7);
    near(l.minOhm, 21.951220, 1e-7);
    near(l.lengthPct, 10, 1e-12);
    near(l.widthPct, 2.5, 1e-12);
    eq(l.dominant.join(), 'length', 'the short side takes the larger share');
    // √(0.1² + 0.025²) = 10.3078 %
    near(l.rssPct, 10.307764, 1e-7);
    // Narrow element: the width dominates.
    eq(calc({ widthMm: 0.2, lengthMm: 2 }).tol.dominant.join(), 'width');
    // A square with exact sheet resistance: length and width share equally; all three equal with p = d/L = d/W.
    eq(calc({ lengthMm: 1, widthMm: 1, sheetTolPct: 0 }).tol.dominant.join(), 'length,width');
    eq(calc({ lengthMm: 0.5, widthMm: 0.5 }).tol.dominant.join(), 'sheet,length,width');
    // No tolerance at all: the window closes and nothing dominates.
    const none = calc({ sheetTolPct: 0, dimTolMm: 0 });
    near(none.tol.maxOhm, 200, 1e-12);
    near(none.tol.minOhm, 200, 1e-12);
    eq(none.tol.rssPct, 0);
    eq(none.tol.dominant.length, 0);
    eq(none.warnings.length, 0);
    // The same 2 squares four times as large: 1.00625 / 0.9875 − 1 = 1.8987 % from the dimensions, below 5 % → no warning.
    const wide = calc({ lengthMm: 4, widthMm: 2 });
    near(wide.tol.dimPct, 1.898734, 1e-6);
    eq(wide.warnings.length, 0);
    ok(wide.tol.maxPct < calc().tol.maxPct, 'a wider element has the narrower window');
    eq(wide.tol.dominant.join(), 'sheet');
  }],

  ['embresistor: a tolerance as large as the width is an error, as large as the length a zero lower limit', () => {
    // W − d ≤ 0: the element can be etched away, R has no upper limit.
    eq(err(calc({ widthMm: 0.025 })), 'eb_wTol');
    eq(err(calc({ widthMm: 0.02 })), 'eb_wTol');
    eq(err(calc({ dimTolMm: 0.5 })), 'eb_wTol');
    eq(err(embResistor({ solve: 'l', targetOhm: 200, sheetOhm: 100, widthMm: 0.02 })), 'eb_wTol');
    eq(calc({ widthMm: 0.026 }).ok, true);
    eq(toleranceWindow({ ...base, widthMm: 0.02 }).maxOhm, Infinity);
    // L − d ≤ 0: the terminations can touch; the lower limit is 0 Ω, with a warning.
    const short = calc({ lengthMm: 0.02 });
    eq(short.ok, true);
    eq(short.tol.minOhm, 0);
    eq(short.tol.minPct, -100);
    eq(short.tol.minZero, true);
    ok(short.warnings.includes('eb_minZero'), 'warning');
    // R_max = 100 · 1.05 · 0.045 / 0.475 = 9.947368 Ω against R = 4 Ω
    near(short.resistanceOhm, 4, 1e-12);
    near(short.tol.maxOhm, 9.947368, 1e-6);
    eq(calc({ lengthMm: 0.025 }).tol.minZero, true, 'equal counts as well');
    eq(calc({ lengthMm: 0.03 }).tol.minZero, false);
    ok(!calc({ lengthMm: 0.03 }).warnings.includes('eb_minZero'));
  }],

  ['embresistor: power density and the check against an allowed value', () => {
    // 50 mW in 1.0 × 0.5 mm = 0.5 mm² → 100 mW/mm²
    const p = calc({ powerW: 0.05 });
    near(p.power.densityMwMm2, 100, 1e-12);
    eq(p.power.limitMwMm2, null);
    eq(p.power.pass, null);
    eq(p.power.minAreaMm2, null);
    eq(p.power.maxPowerW, null);
    ok(!p.warnings.includes('eb_density'), 'no limit, no verdict');
    near(powerDensity(0.05, 1, 0.5), 100, 1e-12);
    // Allowed 50 mW/mm²: fails; the power needs 50 mW / 50 mW/mm² = 1 mm²; this area carries 50 · 0.5 = 25 mW.
    const f = calc({ powerW: 0.05, limitMwMm2: 50 });
    eq(f.power.pass, false);
    near(f.power.minAreaMm2, 1, 1e-12);
    near(f.power.maxPowerW, 0.025, 1e-12);
    ok(f.warnings.includes('eb_density'), 'warning');
    // Allowed 150 mW/mm²: passes; exactly on the limit passes too.
    const g = calc({ powerW: 0.05, limitMwMm2: 150 });
    eq(g.power.pass, true);
    ok(!g.warnings.includes('eb_density'));
    eq(calc({ powerW: 0.05, limitMwMm2: 100 }).power.pass, true);
    eq(calc({ powerW: 0.0501, limitMwMm2: 100 }).power.pass, false);
    // The element of the smallest area sits on the limit: 2 × 0.5 mm = 1 mm².
    near(calc({ lengthMm: 2, powerW: 0.05, limitMwMm2: 50 }).power.densityMwMm2, 50, 1e-12);
    eq(calc({ lengthMm: 2, powerW: 0.05, limitMwMm2: 50 }).power.pass, true);
    // A limit without a power: the largest power only.
    const lim = calc({ limitMwMm2: 50 });
    eq(lim.power.densityMwMm2, null);
    eq(lim.power.pass, null);
    near(lim.power.maxPowerW, 0.025, 1e-12);
    // Empty optional fields (undefined, null, NaN) are "not given".
    eq(calc({ powerW: NaN, limitMwMm2: null }).power, null);
  }],

  ['embresistor: resistance after a temperature change', () => {
    // 200 Ω · (1 + 100 ppm/°C · 60 °C · 10⁻⁶) = 200 · 1.006 = 201.2 Ω
    const r = calc({ tcrPpm: 100, deltaC: 60 });
    near(r.temp.resistanceOhm, 201.2, 1e-12);
    near(r.temp.changePct, 0.6, 1e-9);
    eq(r.temp.tcrPpm, 100);
    eq(r.temp.deltaC, 60);
    near(atTemperature(200, 100, 60), 201.2, 1e-12);
    // A negative TCR, a temperature that falls: −200 ppm/°C · 50 °C → −1 %; −200 · −40 → +0.8 %
    near(calc({ tcrPpm: -200, deltaC: 50 }).temp.resistanceOhm, 198, 1e-12);
    near(calc({ tcrPpm: -200, deltaC: -40 }).temp.resistanceOhm, 201.6, 1e-12);
    // Zero is a value: no change.
    eq(calc({ tcrPpm: 0, deltaC: 60 }).temp.resistanceOhm, 200);
    eq(calc({ tcrPpm: 100, deltaC: 0 }).temp.changePct, 0);
    // Only one of the two: no temperature result, and a note.
    for (const o of [{ tcrPpm: 100 }, { deltaC: 60 }, { tcrPpm: 100, deltaC: NaN }]) {
      const one = calc(o);
      eq(one.temp, null, JSON.stringify(o));
      ok(one.warnings.includes('eb_tempOne'), JSON.stringify(o));
    }
    ok(!calc().warnings.includes('eb_tempOne'));
    // In mode 'l' the temperature acts on the target.
    near(embResistor({ solve: 'l', targetOhm: 4700, sheetOhm: 250, widthMm: 0.3, tcrPpm: 100, deltaC: 60 }).temp.resistanceOhm, 4728.2, 1e-12);
  }],

  ['embresistor: warnings for small features and for few or many squares', () => {
    const has = (o, key) => calc(o).warnings.includes(key);
    // Below 0.1 mm an element is hard to etch; exactly 0.1 mm and 4 mil (0.1016 mm) are not flagged.
    ok(has({ widthMm: 0.09 }, 'eb_small'), 'narrow');
    ok(has({ lengthMm: 0.0762 }, 'eb_small'), '3 mil long');
    ok(!has({ widthMm: 0.1 }, 'eb_small') && !has({ widthMm: 0.1016 }, 'eb_small') && !has({ lengthMm: 0.1 }, 'eb_small'), 'at the limit');
    // The length found in mode 'l' is checked as well: 5 Ω of 100 Ω/sq at 0.5 mm is 0.025 mm long.
    const tiny = embResistor({ solve: 'l', targetOhm: 5, sheetOhm: 100, widthMm: 0.5 });
    near(tiny.lengthMm, 0.025, 1e-12);
    ok(tiny.warnings.includes('eb_small') && tiny.warnings.includes('eb_fewSq'), 'short and few squares');
    // N < 0.2: the terminations decide; N = 0.2 exactly is not flagged.
    ok(has({ lengthMm: 0.19, widthMm: 1 }, 'eb_fewSq'));
    ok(!has({ lengthMm: 0.2, widthMm: 1 }, 'eb_fewSq'), 'N = 0.2');
    // N > 50: a serpentine in practice; N = 50 exactly is not flagged.
    ok(has({ sheetOhm: 10, lengthMm: 30 }, 'eb_manySq'), 'N = 60');
    ok(!has({ sheetOhm: 10, lengthMm: 25 }, 'eb_manySq'), 'N = 50');
    near(calc({ sheetOhm: 10, lengthMm: 30 }).squares, 60, 1e-12);
    ok(!has({}, 'eb_fewSq') && !has({}, 'eb_manySq') && !has({}, 'eb_small'));
  }],

  ['embresistor: invalid input is reported, not calculated', () => {
    eq(err(embResistor(undefined)), 'eb_positive');
    eq(err(embResistor({ ...base, solve: 'x' })), 'eb_positive');
    for (const o of [{ sheetOhm: 0 }, { sheetOhm: -100 }, { sheetOhm: NaN }, { sheetOhm: undefined }, { sheetOhm: '100' }, { sheetOhm: Infinity },
      { widthMm: 0 }, { widthMm: -0.5 }, { widthMm: NaN }, { widthMm: undefined }, { lengthMm: 0 }, { lengthMm: -1 }, { lengthMm: NaN }, { lengthMm: undefined }]) {
      eq(err(calc(o)), 'eb_positive', JSON.stringify(o));
    }
    for (const o of [{ targetOhm: 0 }, { targetOhm: -5 }, { targetOhm: NaN }, { targetOhm: undefined }, { targetOhm: Infinity }]) {
      eq(err(embResistor({ solve: 'l', sheetOhm: 100, widthMm: 0.5, ...o })), 'eb_positive', JSON.stringify(o));
    }
    // Tolerances: zero is allowed, a negative value or 100 % and more is not; left out they take the defaults.
    for (const o of [{ sheetTolPct: -1 }, { sheetTolPct: 100 }, { sheetTolPct: 250 }, { sheetTolPct: NaN }, { sheetTolPct: Infinity }, { sheetTolPct: '5' },
      { dimTolMm: -0.01 }, { dimTolMm: NaN }, { dimTolMm: Infinity }]) {
      eq(err(calc(o)), 'eb_tol', JSON.stringify(o));
    }
    eq(calc({ sheetTolPct: 0, dimTolMm: 0 }).ok, true);
    eq(calc({ sheetTolPct: 99.9 }).ok, true);
    near(calc({ sheetTolPct: undefined, dimTolMm: null }).tol.rssPct, 7.5, 1e-12, 'defaults');
    // The dimensional tolerance must leave some width.
    eq(err(calc({ dimTolMm: 0.5 })), 'eb_wTol');
    // Optional values that are given must make sense.
    for (const o of [{ powerW: 0 }, { powerW: -0.05 }, { powerW: Infinity }, { limitMwMm2: 0 }, { limitMwMm2: -50 }, { powerW: 0.05, limitMwMm2: '50' }]) {
      eq(err(calc(o)), 'eb_power', JSON.stringify(o));
    }
    for (const o of [{ tcrPpm: Infinity }, { tcrPpm: '100', deltaC: 60 }, { deltaC: -Infinity }, { tcrPpm: 100, deltaC: '60' }]) {
      eq(err(calc(o)), 'eb_temp', JSON.stringify(o));
    }
    // A linear TCR that takes the resistance to zero or below, and numbers that overflow or vanish.
    eq(err(calc({ tcrPpm: -20000, deltaC: 60 })), 'eb_range');
    eq(err(calc({ tcrPpm: -10000, deltaC: 100 })), 'eb_range', 'exactly zero');
    eq(err(calc({ sheetOhm: 1e300, lengthMm: 1e300, widthMm: 1e-300, dimTolMm: 0 })), 'eb_range');
    eq(err(calc({ sheetOhm: 1e-300, lengthMm: 1e-300, widthMm: 1e300 })), 'eb_range');
    eq(err(embResistor({ solve: 'l', targetOhm: 1e300, sheetOhm: 1e-300, widthMm: 1e300 })), 'eb_range');
  }],

  ['embresistor: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 1e9, 1e30, 1e300, NaN, Infinity, -Infinity, undefined, null];
    const keys = ['sheetOhm', 'lengthMm', 'widthMm', 'targetOhm', 'sheetTolPct', 'dimTolMm', 'powerW', 'limitMwMm2', 'tcrPpm', 'deltaC'];
    let good = 0;
    for (const solve of SOLVES) {
      for (const extra of [{}, { powerW: 0.05, limitMwMm2: 50, tcrPpm: 100, deltaC: 60 }]) {
        const start = { ...base, solve, targetOhm: 200, ...extra };
        for (const k of keys) {
          for (const x of odd) {
            const r = embResistor({ ...start, [k]: x });
            const where = `${solve} ${k} = ${x}`;
            if (r.ok) {
              good++;
              ok(finiteAll(r), `${where}: a number is not finite`);
              ok(r.resistanceOhm > 0 && r.squares > 0 && r.lengthMm > 0 && r.tol.maxOhm >= r.resistanceOhm && r.tol.minOhm <= r.resistanceOhm && r.tol.minOhm >= 0,
                `${where}: the window does not hold the nominal value`);
            } else {
              ok(Array.isArray(r.errors) && r.errors.length > 0 && r.errors.every((e) => typeof e === 'string'), `${where}: no error key`);
            }
          }
        }
      }
    }
    ok(good > 100, `some of the odd values are still valid inputs (${good})`);
  }],

  ['embresistor page: every mode and option renders steps whose numbers give the result', () => {
    const sets = [
      {}, { solve: 'l' }, { solve: 'l', rt: '4k7', rs: 250, w: 0.3 }, { rs: 25, l: 0.25, w: 2 }, { rs: 10, l: 30 }, { l: 2.5, w: 1 },
      { pw: 50, pw_u: 'mW' }, { pw: 50, pw_u: 'mW', pd: 50 }, { pw: 0.02, pd: 50 }, { pd: 50 }, { tcr: 100, dT: 60 }, { tcr: -200, dT: -40 }, { tcr: 100 },
      { l: 40, l_u: 'mil', w: 20, w_u: 'mil', dt: 1, dt_u: 'mil' }, { l: 0.02 }, { rst: 0, dt: 0 }, { rst: 10, dt: 0.05, l: 0.5, w: 2 }, { rst: 1, dt: 0.01, l: 4, w: 2 },
      { solve: 'l', rt: '1M', rs: 250, w: 0.2, pw: 1, pw_u: 'mW', pd: 100, tcr: 50, dT: 100 }, { solve: 'l', rt: 5 }, { rs: 250, l: 12, w: 0.15, dt: 0.5, dt_u: 'mil' },
    ];
    const problems = [];
    let checked = 0;
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        const { r, html, steps } = show(set);
        if (!r.ok) { problems.push(`${where}: ${r.errors.join()}`); continue; }
        if (/NaN|undefined|Infinity/.test(html.replace(/<[^>]*>/g, ' '))) problems.push(`${where}: NaN/undefined in the result`);
        if (!html.includes('class="block steps"') || !html.includes('class="refs"')) problems.push(`${where}: no steps or sources`);
        if ((html.match(/<details class="block origin">/g) ?? []).length !== 1) problems.push(`${where}: not exactly one origin box`);
        if (html.indexOf('class="block origin"') < html.indexOf('class="block steps"')) problems.push(`${where}: the origin box must follow the steps`);
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (steps.length < 9) problems.push(`${where}: only ${steps.length} steps`);
        for (const s of steps) {
          if (!s.num || !s.res) continue;
          let calcd;
          let shown;
          try { calcd = evaluate(s.num); shown = evaluate(s.res); } catch (e) { problems.push(`${where}: cannot evaluate ${s.num} (${e.message})`); continue; }
          checked++;
          // Tighter than the general check: 0.5 %, and no power of ten apart.
          if (!agrees(calcd, shown, 0.005) || (shown !== 0 && Math.abs(calcd / shown - 1) > 0.005)) problems.push(`${where}: ${s.num} → ${calcd}, shown ${s.res}`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    ok(checked > 350, `expected the steps to be evaluated, got ${checked}`);
  }],

  ['embresistor page: headline values, tolerance window, messages and units', () => inMetric(() => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults: 200 Ω, 2 squares, the window and both statistics.
      const d = show();
      near(d.r.resistanceOhm, 200, 1e-12);
      ok(d.html.includes('hero-value">200 <span class="u">Ω</span>') && d.html.includes('hero-value">2 <span class="u">squares</span>'), 'resistance and squares as heroes');
      ok(d.html.includes('176.4 Ω … 226.6 Ω'), 'the window under the headline value');
      ok(d.html.includes('176.43 Ω … 226.58 Ω') && d.html.includes('−11.79% … +13.29%') && d.html.includes('±7.5%'), 'tolerance rows');
      ok(d.html.includes('±5% / ±2.5% / ±5%'), 'contributions');
      ok(d.html.includes('The largest contributions are the sheet resistance and width tolerances (±5% each).'), 'which tolerance dominates');
      ok(d.html.includes('class="msg warn"') && d.html.includes('by 7.895%') && d.html.includes('Make the element wider'), 'the dimensions move R more than the sheet');
      ok(!d.html.includes('class="msg error"') && !d.html.includes('class="msg ok"'), 'no other message');
      ok(d.html.includes('0.5 mm²'), 'area');
      // One dominant tolerance is named alone.
      ok(show({ l: 4, w: 2 }).html.includes('The largest contribution is the sheet resistance tolerance (±5%).'), 'sheet');
      ok(show({ l: 2, w: 0.2 }).html.includes('The largest contribution is the width tolerance (±12.5%).'), 'width');
      ok(show({ l: 0.5, w: 2, rst: 1 }).html.includes('The largest contribution is the length tolerance (±5%).'), 'length');
      ok(!show({ rst: 0, dt: 0 }).html.includes('largest contribution'), 'nothing to name without tolerances');
      // Mode "length": 4.7 kΩ of 250 Ω/sq at 0.3 mm → 5.64 mm, 18.8 squares; the target takes SI notation.
      const l = show({ solve: 'l', rt: '4k7', rs: 250, w: 0.3 });
      near(l.r.lengthMm, 5.64, 1e-12);
      ok(l.html.includes('hero-value">5.64 <span class="u">mm</span>') && l.html.includes('hero-value">18.8 <span'), 'length and squares as heroes');
      ok(l.html.includes('for 4.7 kΩ') && l.html.includes('222 mil'), 'target and the other unit');
      near(show({ solve: 'l' }).r.lengthMm, 1, 1e-12, 'the default target of 200 Ω gives the default element');
      // Units: 40 × 20 mil is 1.016 × 0.508 mm → 2 squares; 1 mil of tolerance is 0.0254 mm.
      const mil = show({ l: 40, l_u: 'mil', w: 20, w_u: 'mil', dt: 1, dt_u: 'mil' });
      near(mil.r.squares, 2, 1e-12);
      near(mil.r.lengthMm, 1.016, 1e-12);
      near(mil.r.dimTolMm, 0.0254, 1e-12);
      near(mil.r.tol.widthPct, 5, 1e-9);
      near(show({ solve: 'l', w: 12, w_u: 'mil' }).r.lengthMm, 0.6096, 1e-12);
      // Readers who prefer mil get the lengths in mil, with mm beside them; the steps stay in mm.
      try {
        setPref('units', 'imperial');
        const imp = show({ solve: 'l', rt: '4k7', rs: 250, w: 0.3 });
        ok(imp.html.includes('hero-value">222 <span class="u">mil</span>') && imp.html.includes('for 4.7 kΩ · 5.64 mm'), 'imperial hero');
        ok(imp.html.includes('222 mil · 5.64 mm') && imp.html.includes('11.81 mil · 0.3 mm'), 'imperial rows');
        ok(imp.svg.includes('>L = 222 mil<') && imp.svg.includes('>W = 11.8 mil<'), 'imperial drawing');
        eq(imp.steps.find((s) => s.label === 'eb_lOut').res, '\\text{5.64 mm}', 'the steps stay in mm');
        ok(show({ w: 0.09 }).html.includes('3.54 mil') && show({ w: 0.09 }).html.includes('below 3.94 mil'), 'imperial warning');
      } finally {
        setPref('units', 'metric');
      }
      // Power: 50 mW and 0.05 W are the same; without a limit the value and a note, with one a verdict.
      const p = show({ pw: 50, pw_u: 'mW' });
      near(p.r.power.densityMwMm2, 100, 1e-12);
      near(show({ pw: 0.05, pw_u: 'W' }).r.power.densityMwMm2, 100, 1e-12);
      near(show({ pw: 50 }).r.power.densityMwMm2, 100, 1e-12, 'milliwatts unless watts are chosen');
      ok(p.html.includes('100 mW/mm²') && p.html.includes('take it from the material supplier') && !p.html.includes('class="checks"'), 'value and note');
      const f = show({ pw: 50, pw_u: 'mW', pd: 50 });
      eq(f.r.power.pass, false);
      ok(f.html.includes('above the allowed 50 mW/mm²') && f.html.includes('at least 1 mm²') && f.html.includes('class="fail"'), 'fail, with the smallest area');
      ok(!f.html.includes('take it from the material supplier'), 'no note once a limit is given');
      const g = show({ pw: 50, pw_u: 'mW', pd: 150 });
      ok(g.html.includes('class="msg ok"') && g.html.includes('class="pass"') && g.html.includes('does not exceed the allowed 150 mW/mm²'), 'pass');
      ok(show({ pd: 50 }).html.includes('25 mW') && !show({ pd: 50 }).html.includes('class="checks"'), 'a limit alone gives the largest power');
      ok(!d.html.includes('Power density') && !d.html.includes('temperature change R(T)'), 'no optional rows by default');
      // Temperature: 100 ppm/°C over 60 °C → 201.2 Ω (+0.6 %); one value alone gives a note.
      const tc = show({ tcr: 100, dT: 60 });
      near(tc.r.temp.resistanceOhm, 201.2, 1e-12);
      ok(tc.html.includes('201.2 Ω') && tc.html.includes('+0.6% for ΔT = 60 °C'), 'resistance at temperature');
      ok(show({ tcr: -200, dT: -40 }).html.includes('201.6 Ω'), 'negative values');
      ok(show({ tcr: 100 }).html.includes('needs both TCR and ΔT'), 'one value only');
      // Warnings of the brief.
      const few = show({ rs: 25, l: 0.25, w: 2 });
      near(few.r.resistanceOhm, 3.125, 1e-12);
      ok(few.html.includes('3.125') && few.html.includes('0.125') && few.html.includes('the terminations'), 'few squares');
      ok(show({ rs: 10, l: 30 }).html.includes('serpentine in practice'), 'many squares');
      ok(show({ w: 0.09 }).html.includes('hard to etch') && show({ w: 0.09 }).html.includes('0.09 mm'), 'small feature');
      ok(show({ l: 0.02 }).html.includes('taken as 0 Ω'), 'tolerance as large as the length');
      // Engine errors reach the page as messages, with the generic drawing.
      const wrong = show({ w: 0.02 });
      eq(wrong.r.ok, false);
      ok(wrong.html.includes('class="msg error"') && wrong.html.includes('no upper limit') && wrong.svg.includes('<svg'), 'error message and drawing');
      for (const set of [{ rs: 0 }, { l: '' }, { w: -1 }, { solve: 'l', rt: '' }, { rst: '' }, { rst: 100 }, { dt: -1 }, { pw: -1 }, { pd: 0 }, { tcr: -20000, dT: 60 }]) {
        const bad = show(set);
        eq(bad.r.ok, false, JSON.stringify(set));
        ok(bad.html.includes('class="msg error"') && !bad.html.includes('hero-value'), `${JSON.stringify(set)}: message, no result`);
      }
      // The chips are the standard sheet resistivities; the defaults of the tolerances are the engine's.
      const rs = fields.find((x) => x.key === 'rs');
      eq(rs.presets.map((x) => x.value).join(), STANDARD_SHEETS.join());
      eq(rs.presets.map((x) => x.label).join(), '10,25,50,100,250');
      eq(inputs().v.rst, SHEET_TOL_PCT);
      eq(inputs().v.dt, DIM_TOL_MM);
      eq(`${inputs().v.rs}/${inputs().v.l}/${inputs().v.w}/${inputs().v.rt}`, '100/1/0.5/200');
      eq(fields.map((x) => x.key).join(), 'solve,rs,rt,l,w,rst,dt,pw,pd,tcr,dT');
      eq(fields.filter((x) => x.optional).map((x) => x.key).join(), 'pw,pd,tcr,dT');
      eq(fields.find((x) => x.key === 'rt').si, true);
      for (const k of ['l', 'w', 'dt']) eq(fields.find((x) => x.key === k).units.join(), 'mm,mil', k);
      eq(fields.find((x) => x.key === 'pw').units.join(), 'mW,W');
    } finally {
      setLang(before);
    }
  })],

  ['embresistor page: the result reads in Turkish as well', () => inMetric(() => {
    const before = getLang();
    setLang('tr');
    try {
      const d = show();
      ok(d.html.includes('hero-value">200 <span class="u">Ω</span>') && d.html.includes('hero-value">2 <span class="u">kare</span>'), 'heroes');
      ok(d.html.includes('176,4 Ω … 226,6 Ω') && d.html.includes('−%11,79 … +%13,29') && d.html.includes('±%7,5'), 'decimal comma and the percent sign in front');
      ok(d.html.includes('En büyük katkı tabaka direnci ve genişlik toleranslarından geliyor (her biri ±%5).'), 'dominant tolerances');
      ok(d.html.includes('Ω/kare'), 'sheet resistance per square');
      const l = show({ solve: 'l', rt: '4k7', rs: 250, w: 0.3 });
      ok(l.html.includes('hero-value">5,64 <span class="u">mm</span>') && l.html.includes('4,7 kΩ için'), 'length mode');
      ok(show({ pw: 50, pw_u: 'mW', pd: 50 }).html.includes('en az 1 mm²'), 'smallest area');
      ok(show({ w: 0.02 }).html.includes('üst sınırı kalmaz'), 'error');
      ok(d.svg.includes('üstten görünüm · ölçekli') && d.svg.includes('aria-label="İki bakır sonlandırma'), 'drawing');
    } finally {
      setLang(before);
    }
  })],

  ['embresistor page: the drawing is to scale, divided into squares, and clean for extreme or invalid inputs', () => inMetric(() => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults: 1.0 × 0.5 mm → twice as long as wide, one line between the two squares.
      const d = show().svg;
      const [w, h] = elementBox(d);
      near(w / h, 2, 1e-9);
      eq(divisions(d), 1);
      ok(d.includes('L = 1 mm') && d.includes('W = 0.5 mm') && d.includes('N = L / W = 2 · R = Rs · N = 200 Ω'), 'dimensions and result');
      ok(d.includes('aria-label="Top view of the resistor element') && d.includes('top view · to scale') && d.includes('square boundary'), 'labels');
      ok(d.includes('>1</text>') && d.includes('>2</text>'), 'the squares are numbered');
      // 2.5 squares: two lines and a half square at the end.
      const half = show({ l: 2.5, w: 1 }).svg;
      eq(divisions(half), 2);
      ok(half.includes('>0.5</text>'), 'the partial square is labelled');
      near(elementBox(half)[0] / elementBox(half)[1], 2.5, 1e-9);
      // 18.8 squares: 18 lines; 60 squares: a line every second square.
      eq(divisions(show({ solve: 'l', rt: '4k7', rs: 250, w: 0.3 }).svg), 18);
      const many = show({ rs: 10, l: 30 }).svg;
      eq(divisions(many), 29);
      ok(many.includes('2 squares per line') && !many.includes('square boundary'), 'the legend says what a line stands for');
      // Less than one square: no line; a very wide or very long element is no longer to scale.
      eq(divisions(show({ rs: 25, l: 0.25, w: 2 }).svg), 0);
      ok(!show({ rs: 25, l: 0.25, w: 2 }).svg.includes('square boundary'), 'no legend entry without a line');
      ok(show({ l: 0.03, w: 5 }).svg.includes('not to scale') && show({ l: 500, w: 0.2 }).svg.includes('not to scale'), 'clamped');
      eq(divisions(show({ l: 1e5, w: 0.5 }).svg), 0, 'far too many squares: no lines');
      // The element follows the power verdict; without a limit it is neutral.
      ok(show({ pw: 50, pw_u: 'mW', pd: 50 }).svg.includes('zone-bad') && show({ pw: 50, pw_u: 'mW', pd: 150 }).svg.includes('zone-ok'), 'verdict colour');
      ok(!/zone-(ok|bad)/.test(d) && !/zone-(ok|bad)/.test(show({ pw: 50, pw_u: 'mW' }).svg), 'neutral');
      // Invalid input: the sketch with symbols.
      const sketch = show({ w: 0 }).svg;
      ok(sketch.includes('N = L / W · R = Rs · N') && sketch.includes('>L</text>') && sketch.includes('>W</text>') && !/zone-(ok|bad)/.test(sketch), 'symbols only');
      near(elementBox(sketch)[0] / elementBox(sketch)[1], 2, 1e-9);
    } finally {
      setLang(before);
    }
    const sets = [
      {}, { solve: 'l' }, { solve: 'l', rt: '4k7', rs: 250, w: 0.3 }, { rs: 25, l: 0.25, w: 2 }, { rs: 10, l: 30 }, { l: 2.5, w: 1 }, { l: 0.999, w: 1 }, { l: 1.001, w: 1 },
      { l: 50, w: 1 }, { l: 50.5, w: 1 }, { l: 51, w: 1 }, { l: 499, w: 1 }, { l: 5e4, w: 1 }, { l: 5.1e4, w: 1 }, { l: 1e6, w: 1e-3, dt: 0 }, { l: 1e-6, w: 1e6 }, { l: 1e-9, w: 1e-9, dt: 0 },
      { l: 1e150, w: 1e-150, dt: 0 }, { l: 1e-150, w: 1e150 }, { l: 3, w: 1 }, { l: 2.999, w: 1 }, { l: 0.02 }, { l: 12, w: 0.8 }, { l: 15.7, w: 1 },
      { pw: 50, pw_u: 'mW', pd: 50 }, { pw: 50, pw_u: 'mW', pd: 150 }, { tcr: 100, dT: 60 }, { l: 40, l_u: 'mil', w: 20, w_u: 'mil', dt: 1, dt_u: 'mil' },
      // Invalid input: the drawing falls back to symbols.
      { l: 0 }, { w: -1 }, { w: 0.02 }, { rs: 0 }, { l: '', w: '' }, { solve: 'l', rt: '' }, { rst: 100 }, { l: 1e300, w: 1e-300, rs: 1e300, dt: 0 }, { pw: -1 },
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
        if (divisions(out.svg) > 50) problems.push(`${lang} ${id}: ${divisions(out.svg)} division lines`);
        if (!/aria-label="[^"]{40,}"/.test(out.svg)) problems.push(`${lang} ${id}: no description`);
        if (!out.r.ok && (/zone-(ok|bad)/.test(out.svg) || / = \d/.test(out.svg.replace(/<[^>]*>/g, ' ')))) problems.push(`${lang} ${id}: a value without a result`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
  })],

  ['embresistor page: the plot offers resistance against length, width and sheet resistance', () => inMetric(() => {
    eq(page.plot.x.join(), 'l,rt,w,rs');
    eq(page.plot.y.map((o) => o.key).join(), 'r,len,n,rmax,rmin,wc,rss');
    eq(page.plot.y[0].unit, 'Ω');
    for (const o of page.plot.y) {
      ok(typeof o.get === 'function' && typeof (typeof o.unit === 'function' ? o.unit() : o.unit) === 'string', `${o.key}: get and unit`);
      ok(dictionaries.tr[o.label] && dictionaries.en[o.label] && !/[{}]/.test(dictionaries.en[o.label]), `${o.key}: label ${o.label}`);
    }
    // Mode "resistance": L, W and Rs can be varied; the required length is not an output.
    const { v, u } = inputs();
    const res = page.compute(v, u);
    eq(plotInputs(page, v).map((f) => f.key).join(), 'l,w,rs');
    eq(plotOutputs(page, res, v, u).map((o) => o.key).join(), 'r,n,rmax,rmin,wc,rss');
    const out = (key) => page.plot.y.find((o) => o.key === key);
    const field = (key) => fields.find((f) => f.key === key);
    // R follows L, 1/W and Rs.
    eq(sweep(page, v, u, field('l'), [0.5, 1, 2], out('r')).map((p) => p[1]).join(), '100,200,400');
    eq(sweep(page, v, u, field('w'), [0.25, 0.5, 1], out('r')).map((p) => p[1]).join(), '400,200,100');
    eq(sweep(page, v, u, field('rs'), [10, 100, 250], out('r')).map((p) => p[1]).join(), '20,200,500');
    // A wider element has the narrower worst-case window; a width the tolerance eats up is a gap.
    const wc = sweep(page, v, u, field('w'), [0.02, 0.25, 0.5, 2], out('wc')).map((p) => p[1]);
    ok(Number.isNaN(wc[0]) && wc[1] > wc[2] && wc[2] > wc[3], `worst case against width: ${wc}`);
    near(wc[2], 13.289474, 1e-6);
    // Mode "length": the target takes the place of the length as an input, and the length that of the resistance as an output.
    const m = inputs({ solve: 'l' });
    const resL = page.compute(m.v, m.u);
    eq(plotInputs(page, m.v).map((f) => f.key).join(), 'rt,w,rs');
    eq(plotOutputs(page, resL, m.v, m.u).map((o) => o.key).join(), 'len,n,rmax,rmin,wc,rss');
    eq(sweep(page, m.v, m.u, field('rt'), [100, 200, 4700], out('len')).map((p) => p[1]).join(), '0.5,1,23.5');
    eq(sweep(page, m.v, m.u, field('w'), [0.25, 1], out('len')).map((p) => p[1]).join(), '0.5,2', 'a wider element must be longer');
    eq(sweep(page, m.v, m.u, field('w'), [0.25, 1], out('n')).map((p) => p[1]).join(), '2,2', 'the number of squares stays');
    // The length follows the reader's unit: 1 mm is 39.37 mil.
    eq(out('len').unit(), 'mm');
    try {
      setPref('units', 'imperial');
      eq(out('len').unit(), 'mil');
      near(sweep(page, m.v, m.u, field('rt'), [200], out('len'))[0][1], 39.370079, 1e-6);
    } finally {
      setPref('units', 'metric');
    }
  })],

  ['embresistor page: Turkish and English strings match, and every key the page uses exists', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(eb_|ok_eb_|warn_eb_|err_eb_)/.test(k)), 'all keys carry the eb_ prefix, so no other page is overwritten');
    eq(page.id, 'embresistor');
    // Every message key the engine can return has a text.
    for (const k of ['eb_positive', 'eb_tol', 'eb_wTol', 'eb_power', 'eb_temp', 'eb_range']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['eb_small', 'eb_fewSq', 'eb_manySq', 'eb_dimTol', 'eb_minZero', 'eb_density', 'eb_tempOne']) ok(en.has(`warn_${k}`), `warn_${k}`);
    ok(en.has('ok_eb_density'), 'ok_eb_density');
    // Labels, hints, notes and option labels of the form (the label of the mode switch is a shared string).
    const has = (k) => k === undefined || (k in dictionaries.tr && k in dictionaries.en);
    for (const s of page.sections) {
      ok(has(s.title) && has(s.note), `section ${s.title}`);
      for (const f of s.fields) {
        for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).map((o) => o.label)]) ok(has(k), `${f.key}: ${k}`);
        ok([f.label, f.hint, f.info].every((k) => k === undefined || k === 'mode' || en.has(k)), `${f.key}: own strings`);
      }
    }
    // Field keys are unique and short (they become URL parameters); option values are lowercase ASCII.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[A-Za-z]{1,6}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => /^[a-z0-9]+$/.test(o.value))), 'option values');
    // No untranslated key shows up in a rendered result or drawing (a key would appear as eb_… text),
    // and no placeholder is left unfilled.
    inBothLanguages((lang) => {
      for (const set of [{}, { solve: 'l', rt: '4k7', rs: 250, w: 0.3 }, { rs: 25, l: 0.02, w: 2, pw: 50, pw_u: 'mW', pd: 50, tcr: 100, dT: 60 }, { rs: 10, l: 30, w: 0.09, pw: 1, pd: 500, tcr: 100 },
        { pd: 50 }, { rst: 0, dt: 0 }, { w: 0.02 }, { rs: 0 }, { rst: 100 }, { pw: -1 }, { tcr: -20000, dT: 60 }, { l: 1e300, rs: 1e300, w: 1e-300, dt: 0 }]) {
        const { html, svg } = show(set);
        const shown = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?eb_[A-Za-z0-9]+/.test(shown), `${lang} ${JSON.stringify(set)}: an untranslated key is shown`);
        ok(!/\{[a-zA-Z]+\}/.test(shown.replace(/<[^>]*>/g, ' ')), `${lang} ${JSON.stringify(set)}: an unfilled placeholder`);
        ok(!/NaN|undefined|Infinity/.test(html.replace(/<[^>]*>/g, ' ')), `${lang} ${JSON.stringify(set)}: NaN/undefined`);
      }
    });
  }],
];
