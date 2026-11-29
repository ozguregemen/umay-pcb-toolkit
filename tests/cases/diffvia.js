// Differential via (src/engine/diffvia.js, src/pages/diffvia.js).
// Expected values are worked out by hand in the comments; the pinned examples are
// the test board of the source (also a published Saturn PCB Toolkit screenshot)
// and its Table 1.

import { near, eq, ok } from '../assert.js';
import {
  diffVia, averageDk, twinRodTerm, coaxTerm, viaImpedance, effectiveDk, twinRodImpedance, delayPsPerMm, stubResonanceGHz, stubRuleMm, roundOpeningFor,
  C_MM_PER_NS, MM_PER_INCH, L_NH_PER_INCH, C_PF_PER_INCH, ANISOTROPY_PCT, TARGET_OHM, TARGET_TOL_PCT, RATIO_CLOSE, RATIO_MAX, STUB_MM_PER_GBPS, SHAPES,
} from '../../src/engine/diffvia.js';
import { registerStrings, setLang, getLang, dictionaries } from '../../src/i18n.js';
import { getPref, setPref } from '../../src/prefs.js';
import { stepsTrace, parseNumber, renderStatic } from '../../src/ui/calculator.js';
import { plotInputs, plotOutputs, sweep } from '../../src/ui/sweep.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/diffvia.js';

registerStrings(page.strings);

const MIL = 0.0254;
// The default pair: drill 0.25 mm, pitch 1.0 mm, round openings of 0.8 mm, Dkz 4.3, anisotropy 18 %.
const base = { shape: 'round', drillMm: 0.25, pitchMm: 1, openingMm: 0.8, dkZ: 4.3 };
const calc = (o = {}) => diffVia({ ...base, ...o });
const oval = (o = {}) => diffVia({ ...base, shape: 'oval', alongMm: 0.8, acrossMm: 1.1, ...o });
const shared = (o = {}) => diffVia({ ...base, shape: 'shared', alongMm: 1.8, acrossMm: 0.9, ...o });
// The test board of the source: drill 28 mil, pitch 59 mil, oval openings 53 × 73 mil, Dkz 3.65, anisotropy 18 %.
const PAPER = { shape: 'oval', drillMm: 28 * MIL, pitchMm: 59 * MIL, alongMm: 53 * MIL, acrossMm: 73 * MIL, dkZ: 3.65, anisotropyPct: 18 };
const err = (r) => (r.ok ? 'ok' : r.errors.join());

/** True when no number anywhere in the result is NaN or infinite. */
function finiteAll(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(finiteAll);
  return true;
}

// ---- Page helpers: field values as the form would hold them ----
const fields = page.sections.flatMap((s) => s.fields);
const field = (key) => fields.find((f) => f.key === key);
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
const visible = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
/** The example of an option of the `ex` selector, as the form applies it. */
const EXAMPLES = Object.fromEntries(field('ex').options.map((o) => [o.value, o.set]));

/** Problems of a diagram: a missing number, a comma in geometry, a shape of negative size or outside the drawing. */
function svgProblems(svgText) {
  const bad = [];
  if (/NaN|undefined|Infinity/.test(svgText)) bad.push('NaN/undefined/Infinity');
  const [, , , W, H] = svgText.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
  for (const [, tag, attrs] of svgText.matchAll(/<(rect|circle|text)\b([^>]*)>/g)) {
    const a = Object.fromEntries([...attrs.matchAll(/\s(x|y|cx|cy|r|rx|width|height)="([^"]*)"/g)].map(([, k, val]) => [k, val]));
    for (const [k, val] of Object.entries(a)) if (!/^-?\d+(\.\d+)?$/.test(val)) bad.push(`${tag} ${k}="${val}"`);
    if (tag === 'rect') {
      const [x, y, w, h] = [a.x, a.y, a.width, a.height].map(Number);
      if (w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > W + 0.5 || y + h > H + 0.5) bad.push(`rect ${x},${y} ${w}×${h}`);
      if (a.rx !== undefined && !(Number(a.rx) > 0 && Number(a.rx) <= Math.min(w, h) / 2 + 0.11)) bad.push(`rect rx ${a.rx} for ${w}×${h}`);
    }
    if (tag === 'circle') {
      const [cx, cy, r] = [a.cx, a.cy, a.r].map(Number);
      if (!(r > 0) || cx - r < -0.5 || cy - r < -0.5 || cx + r > W + 0.5 || cy + r > H + 0.5) bad.push(`circle ${cx},${cy} r ${r}`);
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
const geometryCount = (svgText) => [...svgText.matchAll(/\s(?:d|points|transform|x|y|cx|cy|r|rx|width|height)="([^"]*)"/g)]
  .reduce((n, [, val]) => n + (val.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).length, 0);
/** The plane openings as drawn: round ones as [cx, cy, r], oval ones as [x, y, width, height, rx]. */
const roundOpenings = (svgText) => [...svgText.matchAll(/<circle class="diel" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
const ovalOpenings = (svgText) => [...svgText.matchAll(/<rect class="diel" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
/** The two barrels as drawn (without the swatch of the legend): [cx, cy, r]. */
const barrels = (svgText) => [...svgText.matchAll(/<circle class="cu" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => m.slice(1).map(Number)).slice(0, 2);

export const cases = [
  ['diffvia: the test board of the source gives the published numbers', () => {
    // Dkxy = 3.65 · 1.18 = 4.307; Dkavg = (4.307 + 3.65) / 2 = 3.9785
    // K = cosh⁻¹(59 / 28) = ln(2.107143 + √(2.107143² − 1)) = 1.376719
    // G = ln((73 + 53) / (2 · 28)) = ln 2.25 = 0.810930
    // Zvia = 60 / √3.9785 · √(1.376719 · 0.810930) = 30.0810 · 1.056609 = 31.7838 Ω; Zdiff = 63.5676 Ω
    // Dkeff = 3.9785 · 1.376719 / 0.810930 = 6.75431; Ztwin = 120 / √3.9785 · 1.376719 = 82.826 Ω
    const r = diffVia(PAPER);
    eq(r.ok, true);
    eq(r.shape, 'oval');
    near(r.dkXy, 4.307, 1e-12);
    near(r.dkAvg, 3.9785, 1e-12);
    near(r.twinTerm, 1.3767187, 1e-7);
    near(r.coaxTerm, Math.log(2.25), 1e-12);
    near(r.zViaOhm, 31.783808, 1e-7);
    near(r.zDiffOhm, 63.567615, 1e-7);
    near(r.dkEff, 6.7543118, 1e-7);
    near(r.zTwinOhm, 82.826019, 1e-7);
    // The published Saturn PCB Toolkit screenshot of this example shows 31.784 Ω, 63.568 Ω and 6.754.
    eq(r.zViaOhm.toFixed(3), '31.784');
    eq(r.zDiffOhm.toFixed(3), '63.568');
    eq(r.dkEff.toFixed(3), '6.754');
    // In mil or in mm: only ratios of lengths enter.
    const inMil = diffVia({ ...PAPER, drillMm: 28, pitchMm: 59, alongMm: 53, acrossMm: 73 });
    near(inMil.zDiffOhm, r.zDiffOhm, 1e-12);
    near(inMil.dkEff, r.dkEff, 1e-12);
    // 53 × 73 mil is 1.377 : 1: inside the range compared with a field solver, with a note on the accuracy.
    near(r.ratio, 73 / 53, 1e-12);
    eq(r.ratioBand, 'info');
    eq(r.warnings.join(), 'dfv_low', 'only the default target of 100 Ω is missed');
    // The pieces are public as well.
    near(averageDk(3.65, 18).dkAvg, 3.9785, 1e-12);
    near(averageDk(3.65).dkXy, 4.307, 1e-12, 'the anisotropy defaults to 18 %');
    near(twinRodTerm(59, 28), r.twinTerm, 1e-12);
    near(coaxTerm(73, 53, 28), r.coaxTerm, 1e-12);
    near(viaImpedance(3.9785, r.twinTerm, r.coaxTerm), r.zViaOhm, 1e-12);
    near(effectiveDk(3.9785, r.twinTerm, r.coaxTerm), r.dkEff, 1e-12);
    near(twinRodImpedance(3.9785, r.twinTerm), r.zTwinOhm, 1e-12);
  }],

  ['diffvia: Table 1 of the source (Dk = 1, openings 53 × 53 … 80 mil)', () => {
    // [W′ in mil, Zvia, Dkeff]; the source prints 56.2, 57.1, 59.0, 60.8, 62.4, 64.0, 65.5 Ω and 2.16, 2.10, 1.96, 1.85, 1.75, 1.67, 1.59.
    // First row: G = ln(106 / 56) = 0.638087; Zvia = 60 · √(1.376719 · 0.638087) = 56.236 Ω; Dkeff = 1.376719 / 0.638087 = 2.1576
    const table = [[53, 56.236, 2.1576], [55, 57.054, 2.0962], [60, 58.987, 1.9610], [65, 60.778, 1.8471], [70, 62.447, 1.7497], [75, 64.009, 1.6654], [80, 65.476, 1.5916]];
    const printed = [[56.2, 2.16], [57.1, 2.10], [59.0, 1.96], [60.8, 1.85], [62.4, 1.75], [64.0, 1.67], [65.5, 1.59]];
    table.forEach(([w, z, dk], i) => {
      const r = diffVia({ shape: 'oval', drillMm: 28 * MIL, pitchMm: 59 * MIL, alongMm: 53 * MIL, acrossMm: w * MIL, dkZ: 1, anisotropyPct: 0 });
      eq(r.ok, true, `W′ = ${w}`);
      eq(r.zViaOhm.toFixed(3), z.toFixed(3), `Zvia at W′ = ${w} mil`);
      eq(r.dkEff.toFixed(4), dk.toFixed(4), `Dkeff at W′ = ${w} mil`);
      eq(r.zViaOhm.toFixed(1), printed[i][0].toFixed(1), `Zvia as printed at W′ = ${w} mil`);
      eq(r.dkEff.toFixed(2), printed[i][1].toFixed(2), `Dkeff as printed at W′ = ${w} mil`);
      eq(r.dkAvg, 1, 'Dk = 1 without anisotropy');
      // Every opening of the table is inside the compared range: the largest, 53 × 80 mil, is the "1.5 : 1" of the source.
      ok(!r.warnings.includes('dfv_ratio'), `no ratio warning at W′ = ${w} mil`);
      eq(r.ratioBand, w <= 60 ? 'close' : 'info', `band at W′ = ${w} mil`);
    });
    eq(`${RATIO_CLOSE}/${RATIO_MAX}`, '1.2/1.51');
  }],

  ['diffvia: the default pair (0.25 mm drill, 1.0 mm pitch, 0.8 mm round openings, Dkz 4.3)', () => {
    // Dkxy = 4.3 · 1.18 = 5.074; Dkavg = 4.687; K = cosh⁻¹ 4 = ln(4 + √15) = 2.063437; G = ln(0.8 / 0.25) = ln 3.2 = 1.163151
    // Zvia = 60 / √4.687 · √(2.063437 · 1.163151) = 27.71424 · 1.549224 = 42.9356 Ω; Zdiff = 85.8712 Ω
    // Dkeff = 4.687 · 2.063437 / 1.163151 = 8.31477; Ztwin = 120 / √4.687 · 2.063437 = 114.3734 Ω
    const r = calc();
    eq(r.ok, true);
    eq(r.shape, 'round');
    near(r.dkXy, 5.074, 1e-12);
    near(r.dkAvg, 4.687, 1e-12);
    near(r.twinTerm, Math.log(4 + Math.sqrt(15)), 1e-12);
    near(r.coaxTerm, Math.log(3.2), 1e-12);
    near(r.zViaOhm, 42.9356, 1e-6);
    near(r.zDiffOhm, 85.8712, 1e-6);
    near(r.dkEff, 8.31477, 1e-6);
    near(r.zTwinOhm, 114.3734, 1e-6);
    // t′ = √8.31477 / 299.792458 mm/ns = 9.61843 ps/mm
    near(r.delayPsMm, 9.61843, 1e-6);
    near(delayPsPerMm(r.dkEff), r.delayPsMm, 1e-12);
    // Target 100 Ω ± 10 % is 90 … 110 Ω: 85.87 Ω is below it (−14.13 %).
    eq(`${TARGET_OHM}/${TARGET_TOL_PCT}/${ANISOTROPY_PCT}`, '100/10/18');
    near(r.target.minOhm, 90, 1e-12);
    near(r.target.maxOhm, 110, 1e-12);
    near(r.target.deviationPct, -14.128827, 1e-7);
    eq(r.target.status, 'low');
    eq(r.target.pass, false);
    eq(r.warnings.join(), 'dfv_low');
    // The round opening for 100 Ω: A = 0.25 · exp((50 · √4.687 / 60)² / 2.063437) = 0.25 · exp(1.577432) = 1.21059 mm,
    // larger than the pitch: two such openings would merge.
    near(r.fit.openingMm, 1.21059, 1e-5);
    near(roundOpeningFor(100, 0.25, r.twinTerm, r.dkAvg), r.fit.openingMm, 1e-12);
    eq(r.fit.fits, false);
    eq(r.fit.gapMm, null);
    // Nothing optional was given.
    eq(r.stub, null);
    eq(r.through, null);
    eq(r.openingMm, 0.8);
    eq(r.bMm, 0.8);
    eq(r.wMm, 0.8);
    eq(r.totalAlongMm, null);
    eq(r.ratio, 1);
    eq(r.ratioBand, 'close');
    eq(r.aboveTwin, false);
    eq(SHAPES.join(), 'round,oval,shared');
    // Shape, anisotropy, target and tolerance take their defaults when left out.
    near(diffVia({ drillMm: 0.25, pitchMm: 1, openingMm: 0.8, dkZ: 4.3 }).zDiffOhm, r.zDiffOhm, 1e-12);
    near(calc({ anisotropyPct: null, targetOhm: undefined, tolPct: null }).target.maxOhm, 110, 1e-12);
  }],

  ['diffvia: inductance and capacitance per length, and what the rounded constants do', () => {
    // L′ = 5.08 nH/in · K = 0.2 nH/mm · 2.063437 = 0.412687 nH/mm
    // C′ = 1.41 pF/in · Dkavg / G = (1.41 / 25.4) · 4.687 / 1.1631508 = 0.2236888 pF/mm
    const r = calc();
    eq(`${L_NH_PER_INCH}/${C_PF_PER_INCH}/${MM_PER_INCH}`, '5.08/1.41/25.4');
    near(r.lNhMm, 0.2 * r.twinTerm, 1e-12);
    eq(r.lNhMm.toFixed(6), '0.412687');
    near(r.cPfMm, ((1.41 / 25.4) * 4.687) / 1.1631508, 1e-7);
    near(r.cPfMm, 0.2236888, 1e-6);
    eq(r.cPfMm.toFixed(5), '0.22369');
    // √(L′/C′) = √(0.412687 nH / 0.2236888 pF) = 42.95 Ω: 0.04 % above the 60-based 42.9356 Ω,
    // because 5.08 and 1.41 are rounded (μ0/2π and 2π·ε0). The impedance reported is the 60-based one.
    near(r.zLcOhm, Math.sqrt((r.lNhMm * 1e-9) / (r.cPfMm * 1e-12)), 1e-12);
    eq(r.zLcOhm.toFixed(2), '42.95');
    near(r.zLcOhm / r.zViaOhm, 1.000394, 1e-6);
    near(r.zDiffOhm, 2 * r.zViaOhm, 1e-15);
    // The same small factor whatever the geometry and the material.
    for (const x of [oval(), shared(), diffVia(PAPER), calc({ dkZ: 1, anisotropyPct: 0, openingMm: 0.3 })]) near(x.zLcOhm / x.zViaOhm, 1.000394, 1e-6);
    // The paper's pair: L′ = 0.2 · 1.376719 = 0.275344 nH/mm (6.994 nH/in).
    near(diffVia(PAPER).lNhMm * 25.4, 5.08 * 1.3767187, 1e-7);
  }],

  ['diffvia: identities of the model hold for any valid pair', () => {
    let seen = 0;
    for (const d of [0.1, 0.25, 0.4]) {
      for (const s of [0.5, 1, 2.5]) {
        for (const dkZ of [1, 3.65, 4.5]) {
          for (const ani of [0, 18, 30]) {
            for (const o of [{ shape: 'round', openingMm: 1.4 * d }, { shape: 'round', openingMm: 3 * d }, { shape: 'oval', alongMm: 2 * d, acrossMm: 2.6 * d },
              { shape: 'oval', alongMm: 3 * d, acrossMm: 1.2 * d }, { shape: 'shared', alongMm: s + 3 * d, acrossMm: 2.5 * d }]) {
              const r = diffVia({ drillMm: d, pitchMm: s, dkZ, anisotropyPct: ani, ...o });
              if (!r.ok) continue; // a pitch that does not exceed the drill
              seen++;
              const where = JSON.stringify({ d, s, dkZ, ani, ...o });
              // Zvia = (60 / √Dkeff) · K: the definition of the effective dielectric constant.
              near(r.zViaOhm, (60 / Math.sqrt(r.dkEff)) * r.twinTerm, 1e-12, where);
              near(r.zDiffOhm, 2 * r.zViaOhm, 1e-15, where);
              near(r.dkEff, (r.dkAvg * r.twinTerm) / r.coaxTerm, 1e-12, where);
              near(r.dkAvg, dkZ * (1 + ani / 200), 1e-12, where);
              near(r.zTwinOhm, (120 / Math.sqrt(r.dkAvg)) * Math.acosh(s / d), 1e-12, where);
              // Below the twin-rod limit exactly when G < K; the planes then slow the pair down (Dkeff > Dkavg).
              eq(r.zDiffOhm < r.zTwinOhm, r.coaxTerm < r.twinTerm, where);
              eq(r.dkEff > r.dkAvg, r.coaxTerm < r.twinTerm, where);
              eq(r.aboveTwin, r.coaxTerm >= r.twinTerm, where);
              // The round opening found for the target gives the target.
              const back = diffVia({ drillMm: d, pitchMm: s, dkZ, anisotropyPct: ani, shape: 'round', openingMm: r.fit.openingMm });
              near(back.zDiffOhm, 100, 1e-9, where);
              ok(finiteAll(r), where);
            }
          }
        }
      }
    }
    ok(seen > 300, `expected the grid to be valid, got ${seen}`);
    // A larger opening raises Zdiff and lowers Dkeff; the twin-rod limit does not see the opening.
    const steps = [0.3, 0.5, 0.8, 1.2, 2].map((a) => calc({ openingMm: a }));
    for (let i = 1; i < steps.length; i++) {
      ok(steps[i].zDiffOhm > steps[i - 1].zDiffOhm && steps[i].dkEff < steps[i - 1].dkEff, `opening ${steps[i].openingMm}`);
      eq(steps[i].zTwinOhm, steps[0].zTwinOhm);
    }
    // A larger pitch and a smaller drill raise it too; a higher Dk lowers it: Z ∝ 1 / √Dkavg.
    ok(calc({ pitchMm: 1.27 }).zDiffOhm > calc().zDiffOhm && calc({ drillMm: 0.2 }).zDiffOhm > calc().zDiffOhm);
    near(calc({ dkZ: 4 * 4.3 }).zDiffOhm, calc().zDiffOhm / 2, 1e-12);
    near(calc({ anisotropyPct: 0 }).zDiffOhm / calc().zDiffOhm, Math.sqrt(1.09), 1e-12);
    near(calc({ dkZ: 3 }).dkEff / 3, calc({ dkZ: 4.5 }).dkEff / 4.5, 1e-12, 'Dkeff / Dkavg is geometry alone');
  }],

  ['diffvia: the three opening shapes', () => {
    // Round A is an oval with W′ = b = A.
    const round = calc({ openingMm: 0.7 });
    const same = oval({ alongMm: 0.7, acrossMm: 0.7 });
    eq(same.zDiffOhm, round.zDiffOhm);
    eq(same.dkEff, round.dkEff);
    eq(`${same.bMm}/${same.wMm}/${same.openingMm}/${round.openingMm}`, '0.7/0.7/null/0.7');
    // Only the sum W′ + b enters: 0.8 × 1.1 is the round opening of 0.95 mm.
    near(oval().zDiffOhm, calc({ openingMm: 0.95 }).zDiffOhm, 1e-12);
    // G = ln(1.9 / 0.5) = 1.335001; Zvia = 27.71424 · √(2.063437 · 1.335001) = 45.9981 Ω
    near(oval().coaxTerm, Math.log(3.8), 1e-12);
    near(oval().zViaOhm, 45.9981, 1e-6);
    near(oval().zDiffOhm, 91.9963, 1e-6);
    eq(oval().target.pass, true, '92 Ω is inside 90 … 110 Ω');
    eq(oval().warnings.join(), '');
    near(oval().ratio, 1.375, 1e-12);
    // b and W′ may be swapped without changing the impedance; the ratio is the larger over the smaller.
    eq(oval({ alongMm: 0.6, acrossMm: 0.9 }).zDiffOhm, oval({ alongMm: 0.9, acrossMm: 0.6 }).zDiffOhm);
    near(oval({ alongMm: 0.9, acrossMm: 0.6 }).ratio, 1.5, 1e-12);
    // A shared opening of total length B is a per-via oval with b = B / 2 and the same W′.
    const one = shared();
    eq(one.totalAlongMm, 1.8);
    eq(one.bMm, 0.9);
    eq(one.wMm, 0.9);
    eq(one.openingMm, null);
    eq(one.zDiffOhm, oval({ alongMm: 0.9, acrossMm: 0.9 }).zDiffOhm);
    eq(shared({ alongMm: 2.4, acrossMm: 0.7 }).zDiffOhm, oval({ alongMm: 1.2, acrossMm: 0.7 }).zDiffOhm);
    // G = ln(1.8 / 0.5) = 1.280934; Zdiff = 2 · 27.71424 · √(2.063437 · 1.280934) = 90.1141 Ω
    near(one.zDiffOhm, 90.1141, 1e-6);
    eq(one.ratio, 1);
    // The test board gives the same with its mean opening of 63 mil in all three shapes
    // (the round one would overlap at a pitch of 59 mil: this is the model, not a layout).
    const p = diffVia(PAPER).zDiffOhm;
    near(diffVia({ ...PAPER, shape: 'round', openingMm: 63 * MIL }).zDiffOhm, p, 1e-12);
    near(diffVia({ ...PAPER, shape: 'shared', alongMm: 106 * MIL, acrossMm: 73 * MIL }).zDiffOhm, p, 1e-12);
    // The dimensions of another shape are not looked at.
    eq(calc({ alongMm: -1, acrossMm: NaN }).ok, true);
    eq(oval({ openingMm: -1 }).ok, true);
  }],

  ['diffvia: stub resonance, Nyquist frequency, the stub rule and the delay through the via', () => {
    // f0 = c / (4 · ℓ · √Dkeff) = 299.792458 / (4 · 6.84 · √6.15) = 4.418 GHz (the source reports 4.42 GHz for its 269.3 mil stub).
    eq(C_MM_PER_NS, 299.792458);
    near(stubResonanceGHz(6.84, 6.15), 4.41842, 1e-6);
    eq(stubResonanceGHz(6.84, 6.15).toFixed(2), '4.42');
    near(stubResonanceGHz(269.3 * MIL, 6.15), 4.4181, 1e-4);
    // The rule: 300 mil per Gbit/s, 7.62 mm at 1 Gbit/s and 0.762 mm at 10 Gbit/s.
    eq(STUB_MM_PER_GBPS, 7.62);
    eq(stubRuleMm(1), 7.62);
    near(stubRuleMm(10), 0.762, 1e-12);
    near(stubRuleMm(25), 0.3048, 1e-12);
    // The default pair with a 1 mm stub: f0 = 299.792458 / (4 · 1 · √8.31477) = 25.992 GHz.
    const s = calc({ stubMm: 1 });
    near(s.stub.f0GHz, 25.9917, 1e-5);
    eq(s.stub.lengthMm, 1);
    eq(`${s.stub.bitRateGbps}/${s.stub.nyquistGHz}/${s.stub.f0OverNyquist}/${s.stub.ruleMm}/${s.stub.pass}`, 'null/null/null/null/null');
    ok(!s.warnings.includes('dfv_stubLong'), 'no rule without a bit rate');
    // With 10 Gbit/s: Nyquist 5 GHz, f0 / fN = 5.198, rule 0.762 mm: a 1 mm stub is too long.
    const both = calc({ stubMm: 1, bitRateGbps: 10 });
    eq(both.stub.nyquistGHz, 5);
    near(both.stub.f0OverNyquist, 5.19834, 1e-5);
    near(both.stub.ruleMm, 0.762, 1e-12);
    eq(both.stub.pass, false);
    ok(both.warnings.includes('dfv_stubLong'), 'warning');
    // Exactly on the rule and below it: passes.
    eq(calc({ stubMm: 0.762, bitRateGbps: 10 }).stub.pass, true);
    eq(calc({ stubMm: 7.62 / 3, bitRateGbps: 3 }).stub.pass, true);
    eq(calc({ stubMm: 0.5, bitRateGbps: 10 }).stub.pass, true);
    ok(!calc({ stubMm: 0.5, bitRateGbps: 10 }).warnings.includes('dfv_stubLong'));
    eq(calc({ stubMm: 0.7621, bitRateGbps: 10 }).stub.pass, false);
    // A bit rate alone gives the Nyquist frequency and the longest stub.
    const rate = calc({ bitRateGbps: 25 });
    eq(`${rate.stub.lengthMm}/${rate.stub.f0GHz}/${rate.stub.pass}`, 'null/null/null');
    eq(rate.stub.nyquistGHz, 12.5);
    near(rate.stub.ruleMm, 0.3048, 1e-12);
    // Through delay: 1.6 mm · 9.61843 ps/mm = 15.3895 ps.
    const t = calc({ lengthMm: 1.6 });
    eq(t.stub, null);
    near(t.through.delayPs, 15.3895, 1e-5);
    eq(t.through.lengthMm, 1.6);
    // Empty optional fields (undefined, null, NaN) are "not given".
    const none = calc({ stubMm: NaN, bitRateGbps: null, lengthMm: undefined });
    eq(none.stub, null);
    eq(none.through, null);
    // The stub of the test board with its own Dkeff: 299.792458 / (4 · 6.84 · √6.754312) = 4.2161 GHz.
    near(diffVia({ ...PAPER, stubMm: 6.84 }).stub.f0GHz, 4.21613, 1e-5);
  }],

  ['diffvia: the target check and the round opening that would meet it', () => {
    // 85.87 Ω against 85 Ω ± 10 % (76.5 … 93.5 Ω): inside, +1.025 %.
    const r = calc({ targetOhm: 85 });
    eq(r.target.pass, true);
    eq(r.target.status, 'ok');
    near(r.target.deviationPct, 1.024910, 1e-6);
    near(r.target.minOhm, 76.5, 1e-12);
    eq(r.warnings.join(), '');
    // A = 0.25 · exp((42.5 · √4.687 / 60)² / 2.063437) = 0.25 · exp(1.139670) = 0.781434 mm: fits, 0.218566 mm of copper between.
    near(r.fit.openingMm, 0.781434, 1e-6);
    eq(r.fit.fits, true);
    near(r.fit.gapMm, 0.218566, 1e-5);
    // 60 Ω ± 10 % (54 … 66 Ω): above.
    const hi = calc({ targetOhm: 60 });
    eq(hi.target.status, 'high');
    eq(hi.target.pass, false);
    eq(hi.warnings.join(), 'dfv_high');
    ok(hi.target.deviationPct > 43 && hi.target.deviationPct < 43.2);
    // On the limits the check passes; a tolerance of zero leaves the target alone.
    const z = calc().zDiffOhm;
    eq(calc({ targetOhm: z / 1.1 }).target.pass, true, 'upper limit');
    eq(calc({ targetOhm: z / 0.9 }).target.pass, true, 'lower limit');
    eq(calc({ targetOhm: z / 1.1001 }).target.status, 'high');
    eq(calc({ targetOhm: z / 0.8999 }).target.status, 'low');
    eq(calc({ targetOhm: z, tolPct: 0 }).target.pass, true);
    eq(calc({ targetOhm: z * 1.0001, tolPct: 0 }).target.status, 'low');
    near(calc({ tolPct: 5 }).target.minOhm, 95, 1e-12);
    // A fitting opening exactly as wide as the pitch does not fit; a target far out of reach has no opening at all.
    eq(calc({ targetOhm: 2 * viaImpedance(4.687, calc().twinTerm, Math.log(4)) }).fit.fits, false, 'A = s');
    const far = calc({ targetOhm: 1e5 });
    eq(far.ok, true);
    eq(far.fit.openingMm, null);
    eq(far.fit.fits, false);
    // For the test board 100 Ω would need 5.2911 mm (208 mil) openings at a pitch of 59 mil.
    near(diffVia(PAPER).fit.openingMm, 5.29114, 1e-5);
  }],

  ['diffvia: geometry that cannot be built is refused', () => {
    // s ≤ d: the barrels touch.
    eq(err(calc({ pitchMm: 0.25 })), 'dfv_touch');
    eq(err(calc({ pitchMm: 0.2 })), 'dfv_touch');
    eq(calc({ pitchMm: 0.2501, openingMm: 0.26 }).ok, true);
    eq(err(oval({ pitchMm: 0.1 })), 'dfv_touch');
    // An opening dimension ≤ d: the plane touches the barrel (G ≤ 0).
    eq(err(calc({ openingMm: 0.25 })), 'dfv_opening');
    eq(err(calc({ openingMm: 0.1 })), 'dfv_opening');
    eq(calc({ openingMm: 0.2501 }).ok, true);
    eq(err(oval({ alongMm: 0.25 })), 'dfv_opening');
    eq(err(oval({ acrossMm: 0.2 })), 'dfv_opening');
    eq(err(oval({ alongMm: 0.2, acrossMm: 2 })), 'dfv_opening', 'a wide opening does not make up for a short one');
    eq(err(calc({ drillMm: 1, pitchMm: 1 })), 'dfv_touch,dfv_opening', 'both are named');
    // Shared: the total length must hold both barrels, B > s + d = 1.25 mm; W′ must clear the barrel.
    eq(err(shared({ alongMm: 1.25 })), 'dfv_shared');
    eq(err(shared({ alongMm: 0.9 })), 'dfv_shared');
    eq(shared({ alongMm: 1.2501 }).ok, true);
    eq(err(shared({ acrossMm: 0.25 })), 'dfv_opening');
    eq(err(shared({ alongMm: 1, acrossMm: 0.2 })), 'dfv_opening,dfv_shared');
    eq(err(shared({ pitchMm: 0.2 })), 'dfv_touch');
    eq(err(shared({ pitchMm: 0.2, alongMm: 0.4 })), 'dfv_touch,dfv_shared');
  }],

  ['diffvia: warnings for openings that overlap, long ovals and results above the twin-rod limit', () => {
    const has = (r, key) => r.ok && r.warnings.includes(key);
    // Separate openings that reach each other: round A ≥ s, oval b ≥ s. A shared opening cannot overlap itself.
    ok(has(calc({ openingMm: 1 }), 'dfv_overlap') && has(calc({ openingMm: 1.4 }), 'dfv_overlap'), 'round');
    ok(!has(calc({ openingMm: 0.99 }), 'dfv_overlap') && !has(calc(), 'dfv_overlap'), 'round with a web left');
    ok(has(oval({ alongMm: 1 }), 'dfv_overlap') && has(oval({ alongMm: 1.2, acrossMm: 1.2 }), 'dfv_overlap'), 'oval');
    ok(!has(oval({ alongMm: 0.9, acrossMm: 1.3 }), 'dfv_overlap'), 'W′ may be larger than the pitch');
    ok(!has(shared({ alongMm: 5, acrossMm: 4 }), 'dfv_overlap'), 'shared');
    // Ratio above 1.5 : 1: outside what was compared with a field solver; between 1.2 and 1.5 a note only.
    const long = oval({ alongMm: 0.8, acrossMm: 1.25 }); // 1.5625 : 1
    ok(has(long, 'dfv_ratio'));
    eq(long.ratioBand, 'out');
    eq(oval({ alongMm: 0.6, acrossMm: 0.9 }).ratioBand, 'info', '1.5 : 1');
    ok(!has(oval({ alongMm: 0.6, acrossMm: 0.9 }), 'dfv_ratio'));
    eq(oval({ alongMm: 0.8, acrossMm: 0.96 }).ratioBand, 'close', '1.2 : 1');
    eq(oval({ alongMm: 0.8, acrossMm: 0.97 }).ratioBand, 'info');
    eq(oval({ alongMm: 0.9, acrossMm: 0.55 }).ratioBand, 'out', 'the longer side may be b');
    // In a shared opening the ratio is that of the half each via sees: 2.4 × 0.8 mm is 1.5 : 1.
    near(shared({ alongMm: 2.4, acrossMm: 0.8 }).ratio, 1.5, 1e-12);
    ok(has(shared({ alongMm: 3, acrossMm: 0.8 }), 'dfv_ratio'));
    // G ≥ K: more than the pair would have with no plane at all. K = 2.063437 needs (W′ + b) / 2d ≥ 7.873.
    const big = shared({ alongMm: 4, acrossMm: 2 }); // G = ln(4 / 0.5) = 2.0794
    ok(has(big, 'dfv_overTwin') && big.aboveTwin && big.zDiffOhm > big.zTwinOhm, 'above the limit');
    ok(!has(shared({ alongMm: 3.8, acrossMm: 2 }), 'dfv_overTwin'), 'G = ln 7.8 = 2.054 is still below K');
    ok(!has(calc(), 'dfv_overTwin') && !has(oval(), 'dfv_ratio'));
  }],

  ['diffvia: invalid input is reported, not calculated', () => {
    eq(err(diffVia(undefined)), 'dfv_positive');
    eq(err(calc({ shape: 'square' })), 'dfv_positive');
    for (const o of [{ drillMm: 0 }, { drillMm: -0.25 }, { drillMm: NaN }, { drillMm: undefined }, { drillMm: '0.25' }, { drillMm: Infinity },
      { pitchMm: 0 }, { pitchMm: -1 }, { pitchMm: NaN }, { pitchMm: undefined }, { pitchMm: Infinity },
      { openingMm: 0 }, { openingMm: -0.8 }, { openingMm: NaN }, { openingMm: undefined }, { openingMm: Infinity }, { openingMm: '0.8' }]) {
      eq(err(calc(o)), 'dfv_positive', JSON.stringify(o));
    }
    for (const o of [{ alongMm: 0 }, { alongMm: NaN }, { alongMm: undefined }, { acrossMm: -1 }, { acrossMm: undefined }, { acrossMm: Infinity }]) {
      eq(err(oval(o)), 'dfv_positive', `oval ${JSON.stringify(o)}`);
      eq(err(shared(o)), 'dfv_positive', `shared ${JSON.stringify(o)}`);
    }
    // Dk below 1 or a negative anisotropy; exactly 1 and exactly 0 are fine.
    for (const o of [{ dkZ: 0.99 }, { dkZ: 0 }, { dkZ: -4 }, { dkZ: NaN }, { dkZ: undefined }, { dkZ: '4.3' }, { dkZ: Infinity },
      { anisotropyPct: -1 }, { anisotropyPct: NaN }, { anisotropyPct: Infinity }, { anisotropyPct: '18' }]) {
      eq(err(calc(o)), 'dfv_dk', JSON.stringify(o));
    }
    eq(calc({ dkZ: 1, anisotropyPct: 0 }).dkAvg, 1);
    // Target and tolerance.
    for (const o of [{ targetOhm: 0 }, { targetOhm: -100 }, { targetOhm: NaN }, { targetOhm: Infinity }, { targetOhm: '100' },
      { tolPct: -1 }, { tolPct: 100 }, { tolPct: 250 }, { tolPct: NaN }, { tolPct: Infinity }]) {
      eq(err(calc(o)), 'dfv_target', JSON.stringify(o));
    }
    eq(calc({ tolPct: 0 }).ok, true);
    eq(calc({ tolPct: 99.9 }).ok, true);
    // Optional values that are given must make sense.
    for (const o of [{ stubMm: 0 }, { stubMm: -1 }, { stubMm: Infinity }, { stubMm: '1' }, { bitRateGbps: 0 }, { bitRateGbps: -10 }, { bitRateGbps: Infinity },
      { lengthMm: 0 }, { lengthMm: -1.6 }, { lengthMm: '1.6' }]) {
      eq(err(calc(o)), 'dfv_optional', JSON.stringify(o));
    }
    // Numbers that overflow or lose their meaning.
    eq(err(calc({ pitchMm: 1e300, drillMm: 1e-300, openingMm: 1 })), 'dfv_range', 's / d overflows');
    eq(err(calc({ dkZ: 1e308, anisotropyPct: 200 })), 'dfv_range', 'Dkxy overflows');
    eq(err(calc({ bitRateGbps: 5e-324 })), 'dfv_range', 'the stub rule overflows');
    eq(err(calc({ lengthMm: 1e308, dkZ: 1e300 })), 'dfv_range', 'the delay overflows');
  }],

  ['diffvia: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 0.3, 1, 3, 1e9, 1e30, 1e300, NaN, Infinity, -Infinity, undefined, null];
    const keys = ['drillMm', 'pitchMm', 'openingMm', 'alongMm', 'acrossMm', 'dkZ', 'anisotropyPct', 'targetOhm', 'tolPct', 'stubMm', 'bitRateGbps', 'lengthMm'];
    const starts = { round: base, oval: { ...base, shape: 'oval', alongMm: 0.8, acrossMm: 1.1 }, shared: { ...base, shape: 'shared', alongMm: 1.8, acrossMm: 0.9 } };
    let good = 0;
    for (const shape of SHAPES) {
      for (const extra of [{}, { stubMm: 1, bitRateGbps: 10, lengthMm: 1.6 }]) {
        for (const k of keys) {
          for (const x of odd) {
            const r = diffVia({ ...starts[shape], ...extra, [k]: x });
            const where = `${shape} ${k} = ${x}`;
            if (r.ok) {
              good++;
              ok(finiteAll(r), `${where}: a number is not finite`);
              ok(r.zViaOhm > 0 && r.zDiffOhm > 0 && r.dkEff > 0 && r.zTwinOhm > 0 && r.delayPsMm > 0 && r.lNhMm > 0 && r.cPfMm > 0, `${where}: a result is not positive`);
              ok(r.target.minOhm <= r.target.ohm && r.target.ohm <= r.target.maxOhm && ['low', 'ok', 'high'].includes(r.target.status), `${where}: target`);
              ok(r.fit.openingMm === null || r.fit.openingMm >= r.drillMm, `${where}: the fitting opening cannot be smaller than the barrel`);
              ok(r.warnings.every((w) => typeof w === 'string'), `${where}: warnings`);
            } else {
              ok(Array.isArray(r.errors) && r.errors.length > 0 && r.errors.every((e) => typeof e === 'string'), `${where}: no error key`);
            }
          }
        }
      }
    }
    ok(good > 300, `some of the odd values are still valid inputs (${good})`);
  }],

  ['diffvia page: every shape, example and option renders steps whose numbers give the result', () => {
    const sets = [
      {}, { ap: 'oval' }, { ap: 'shared' }, { ex: 'bga08', ...EXAMPLES.bga08 }, { ex: 'paper', ...EXAMPLES.paper }, { ...EXAMPLES.paper, ap: 'round' }, { ...EXAMPLES.paper, ap: 'shared' },
      { ...EXAMPLES.bga08, ap: 'oval' }, { ...EXAMPLES.bga08, ap: 'shared' }, { ex: 'own' },
      { a: 0.26 }, { a: 0.2500001 }, { a: 1.2 }, { a: 5 }, { s: 0.3, a: 0.28 }, { d: 0.1, s: 0.5, a: 0.35 }, { d: 8, d_u: 'mil', s: 40, s_u: 'mil', a: 30, a_u: 'mil' },
      { er: 1, ani: 0 }, { er: '3.0', ani: 30 }, { zt: 85 }, { zt: 90, tol: 5 }, { zt: 60 }, { zt: 1000 }, { zt: 1e5 }, { tol: 0 },
      { stub: 6.84 }, { br: 10 }, { stub: 6.84, br: 10 }, { stub: 0.5, br: 10, len: 1.6 }, { len: 2.4 }, { stub: 30, stub_u: 'mil', br: 25, len: 100, len_u: 'mil' },
      { ap: 'oval', ow: 0.8, oh: 1.25 }, { ap: 'oval', ow: 1.0, oh: 0.5 }, { ap: 'shared', sl: 10, sh: 6 }, { ap: 'shared', sl: 1.3, sh: 0.3 },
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
        if (/<mi>(frac|sqrt|text|cdot|times|approx|quad|le|ge|pm|to)<\/mi>/.test(html)) problems.push(`${where}: unparsed command in a formula`);
        if (steps.length < 15) problems.push(`${where}: only ${steps.length} steps`);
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
    ok(checked > 1000, `expected the steps to be evaluated, got ${checked}`);
  }],

  ['diffvia page: headline values, checks, notes, messages and units', () => inMetric(() => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults: 85.87 Ω, Dkeff 8.315, below the target of 100 Ω ± 10 %.
      const d = show();
      near(d.r.zDiffOhm, 85.8712, 1e-6);
      ok(d.html.includes('hero-value">85.87 <span class="u">Ω</span>') && d.html.includes('hero-value">8.315</div>'), 'impedance and Dkeff as heroes');
      ok(d.html.includes('estimate for a board with many planes · Zvia = 42.94 Ω · −14.13% against the target'), 'what the headline value is');
      ok(d.html.includes('delay 9.618 ps/mm'), 'delay under Dkeff');
      const text = visible(d.html);
      ok(text.includes('Differential impedance Zdiff 85.871 Ω') && text.includes('Odd-mode impedance Zvia (per via) 42.936 Ω'), 'rows');
      ok(text.includes('−14.13% · target 100 Ω ± 10%: 90 Ω … 110 Ω'), 'deviation');
      ok(text.includes('twin-rod line Ztwin 114.37 Ω') && text.includes('Dkxy 5.074') && text.includes('Dkavg 4.687') && text.includes('Dkeff 8.3148'), 'limit and dielectric constants');
      ok(text.includes('0.4127 nH/mm · 10.48 nH/in') && text.includes('0.2237 pF/mm · 5.682 pF/in') && text.includes('9.618 ps/mm · 244.3 ps/in'), 'per length, per mm and per inch');
      ok(text.includes('lies between the two values: 85.87 Ω (many planes) and 114.4 Ω (twin-rod line with no plane at all)'), 'few planes lie in between');
      // The check fails, with advice; the opening for the target is larger than the pitch.
      ok(d.html.includes('class="msg warn"') && text.includes('below the target range (90 Ω … 110 Ω)') && text.includes('enlarge the plane opening'), 'low');
      ok(d.html.includes('class="fail"') && text.includes('Zdiff within the target range: 90 Ω … 110 Ω') && text.includes('Zdiff = 85.87 Ω (−14.13%)'), 'check row');
      ok(!d.html.includes('class="msg ok"') && !d.html.includes('class="msg error"') && !d.html.includes('class="pass"'), 'no other verdict');
      ok(text.includes('Round opening diameter for 100 Ω (At) 1.211 mm · 47.66 mil') && text.includes('not smaller than the via pitch (1 mm): two separate openings would merge'), 'opening for the target');
      ok(text.includes('whose mean is 1.211 mm gives the same impedance'), 'what the model sees of the opening');
      // Validity: every point of the brief is on the page.
      for (const s of ['many closely spaced planes', 'Pads are not modelled', 'Ground return vias next to the pair', '3-D field solver for Dk = 1', 'about 5 % at 1.4 : 1',
        'about 7.5 % at 1.5 : 1', '26-layer board up to about 13 GHz', 'first approximation', 'Saturn PCB Toolkit uses the same equations']) ok(text.includes(s), `note: ${s}`);
      for (const s of ['IEEE Trans. CPMT, 2011 (doi 10.1109/TCPMT.2010.2103313)', 'The Poor Man’s PCB Via Modeling Methodology', 'M. A. R. Gunston']) ok(text.includes(s), `source: ${s}`);
      ok(!text.includes('Aspect ratio of the opening') && !text.includes('Stub and delay') && !text.includes('Nyquist'), 'no rows that do not apply');
      // The origin box says why L is that of two rods and C that of a coaxial line.
      const box = visible(d.html.match(/<details class="block origin">([\s\S]*?)<\/details>/)[1]);
      ok(box.includes('the planes do not shield it') && box.includes('twin-rod line') && box.includes('outer conductor of a coaxial line') && box.includes('Validity:'), 'origin');
      // A target that is met: 85 Ω.
      const hit = show({ zt: 85 });
      ok(hit.html.includes('class="msg ok"') && hit.html.includes('class="pass"') && !hit.html.includes('class="msg warn"'), 'pass');
      ok(visible(hit.html).includes('Zdiff = 85.87 Ω; inside the target range 85 Ω ± 10% (76.5 Ω … 93.5 Ω)') && visible(hit.html).includes('+1.025%'), 'ok message');
      ok(visible(hit.html).includes('(At) 0.7814 mm · 30.77 mil') && visible(hit.html).includes('fit inside the via pitch (1 mm): a copper web of 0.2186 mm is left'), 'the opening fits');
      ok(visible(show({ zt: 60 }).html).includes('above the target range (54 Ω … 66 Ω)') && visible(show({ zt: 60 }).html).includes('reduce the plane opening'), 'high');
      ok(visible(show({ zt: 1e5 }).html).includes('absurdly large'), 'no opening for an absurd target');
      // Oval and shared openings: their own rows, the note between 1.2 and 1.5, the warning above.
      const o = show({ ap: 'oval' });
      near(o.r.zDiffOhm, 91.9963, 1e-6);
      ok(visible(o.html).includes('(larger : smaller dimension) 1.38 : 1') && visible(o.html).includes('The aspect ratio of the opening is 1.38 : 1.') && !o.html.includes('class="msg warn"'), 'information line');
      const long = show({ ap: 'oval', ow: 0.8, oh: 1.25 });
      ok(visible(long.html).includes('The aspect ratio of the opening is 1.56 : 1, above 1.5 : 1.') && !visible(long.html).includes('The aspect ratio of the opening is 1.56 : 1. In'), 'warning instead of the note');
      near(show({ ap: 'shared' }).r.zDiffOhm, 90.1141, 1e-6);
      ok(!visible(show({ ap: 'shared' }).html).includes('The aspect ratio of the opening is'), '1 : 1 needs no note');
      ok(visible(show({ a: 1 }).html).includes('touch or overlap (A = 1 mm, via pitch 1 mm)') && visible(show({ ap: 'oval', ow: 1.1, oh: 1.2 }).html).includes('(b = 1.1 mm, via pitch 1 mm)'), 'overlap');
      const over = visible(show({ ap: 'shared', sl: 4, sh: 2 }).html);
      ok(over.includes('gives more than the twin-rod limit (114.4 Ω)') && over.includes('treat the result as capped at 114.4 Ω') && !over.includes('lies between the two values'), 'above the twin-rod limit');
      // Stub, bit rate and length: each row as far as its input is given.
      const st = show({ stub: 1 });
      near(st.r.stub.f0GHz, 25.9917, 1e-5);
      ok(visible(st.html).includes('Quarter-wave resonance of the stub f0 25.99 GHz') && !visible(st.html).includes('Nyquist frequency fN') && !st.html.includes('7.62 mm / bit rate)'), 'resonance alone');
      const full = show({ stub: 1, br: 10, len: 1.6 });
      const ft = visible(full.html);
      ok(ft.includes('Nyquist frequency fN (half the bit rate) 5 GHz · 10 Gbit/s') && ft.includes('f0 / fN 5.2') && ft.includes('(7.62 mm / bit rate) 0.762 mm · 30 mil'), 'Nyquist and rule');
      ok(ft.includes('Delay through the via 15.39 ps · 1.6 mm · 62.99 mil'), 'through delay');
      ok(ft.includes('The stub is 1 mm, longer than the 0.762 mm the rule of 7.62 mm / bit rate allows at 10 Gbit/s') && ft.includes('Stub ≤ 0.762 mm (rule: 7.62 mm / bit rate)'), 'stub rule');
      eq((full.html.match(/class="fail"/g) ?? []).length, 2, 'target and stub both fail');
      ok(show({ stub: 0.5, br: 10, zt: 85 }).html.includes('class="pass"') && !show({ stub: 0.5, br: 10, zt: 85 }).html.includes('class="fail"'), 'both pass');
      ok(visible(show({ br: 25 }).html).includes('12.5 GHz · 25 Gbit/s') && visible(show({ br: 25 }).html).includes('0.3048 mm · 12 mil'), 'a bit rate alone');
      near(show({ stub: 269.3, stub_u: 'mil' }).r.stub.lengthMm, 6.84022, 1e-9);
      // Engine errors reach the page as messages, with the generic drawing.
      for (const [set, part] of [[{ s: 0.2 }, 'the two barrels touch'], [{ a: 0.2 }, 'the plane touches the barrel'], [{ ap: 'shared', sl: 1.2 }, 'does not contain both barrels'],
        [{ er: 0.5 }, 'must be 1 or more'], [{ zt: 0 }, 'target impedance must be greater than zero'], [{ stub: -1 }, 'when given'], [{ d: '' }, 'numbers greater than zero']]) {
        const bad = show(set);
        eq(bad.r.ok, false, JSON.stringify(set));
        ok(bad.html.includes('class="msg error"') && !bad.html.includes('hero-value') && visible(bad.html).includes(part) && bad.svg.includes('<svg'), `${JSON.stringify(set)}: message, no result`);
      }
      // The form: keys, defaults, units, chips.
      eq(fields.map((x) => x.key).join(), 'ex,d,s,ap,a,ow,oh,sl,sh,er,ani,zt,tol,stub,br,len');
      eq(fields.filter((x) => x.optional).map((x) => x.key).join(), 'stub,br,len');
      const def = inputs().v;
      eq(`${def.ex}/${def.d}/${def.s}/${def.ap}/${def.a}/${def.ow}/${def.oh}/${def.sl}/${def.sh}/${def.er}/${def.ani}/${def.zt}/${def.tol}`, 'bga10/0.25/1/round/0.8/0.8/1.1/1.8/0.9/4.3/18/100/10');
      for (const k of ['d', 's', 'a', 'ow', 'oh', 'sl', 'sh', 'stub', 'len']) {
        eq(field(k).units.join(), 'mm,mil', k);
        eq(field(k).pref, 'length', k);
      }
      eq(field('er').presets.map((x) => x.label).join(), '3.0,3.65,4.0,4.3,4.5');
      eq(field('zt').presets.map((x) => x.value).join(), '85,90,100');
      eq(`${field('er').min}/${field('ani').valid}/${field('ani').max}/${field('tol').valid}`, '1/nonneg/30/nonneg');
      eq(field('ap').options.map((x) => x.value).join(), SHAPES.join());
      // Each shape shows its own opening fields.
      const shown = (set) => page.sections.filter((s) => !s.show || s.show(inputs(set).v)).flatMap((s) => s.fields)
        .filter((f) => !f.show || f.show(inputs(set).v)).map((f) => f.key).join();
      eq(shown({}), 'ex,d,s,ap,a,er,ani,zt,tol,stub,br,len');
      eq(shown({ ap: 'oval' }), 'ex,d,s,ap,ow,oh,er,ani,zt,tol,stub,br,len');
      eq(shown({ ap: 'shared' }), 'ex,d,s,ap,sl,sh,er,ani,zt,tol,stub,br,len');
    } finally {
      setLang(before);
    }
  })],

  ['diffvia page: the examples, the test board of the source, links and mil', () => inMetric(() => {
    const before = getLang();
    setLang('en');
    try {
      // The examples of the selector; the first one is the page as it opens.
      eq(Object.keys(EXAMPLES).join(), 'bga10,bga08,paper,own');
      eq(EXAMPLES.own, undefined);
      eq(field('ex').default, 'bga10');
      for (const [k, val] of Object.entries(EXAMPLES.bga10)) eq(String(field(k).default), String(val), `default of ${k}`);
      eq(show({ ex: 'bga10', ...EXAMPLES.bga10 }).r.zDiffOhm, show().r.zDiffOhm);
      // 0.8 mm pitch: d 0.2 mm, A 0.65 mm: K = cosh⁻¹ 4, G = ln 3.25 = 1.178655; Zdiff = 2 · 27.71424 · √(2.063437 · 1.178655) = 86.4416 Ω
      const b08 = show({ ex: 'bga08', ...EXAMPLES.bga08 });
      eq(`${b08.r.drillMm}/${b08.r.pitchMm}/${b08.r.openingMm}/${b08.r.shape}`, '0.2/0.8/0.65/round');
      near(b08.r.zDiffOhm, 86.4416, 1e-6);
      // The test board: 28 / 59 / 53 × 73 mil, Dkz 3.65, 18 % → 63.568 Ω, Zvia 31.784 Ω, Dkeff 6.754 (Saturn shows the same three).
      const p = show({ ex: 'paper', ...EXAMPLES.paper });
      eq(p.r.shape, 'oval');
      near(p.r.drillMm, 0.7112, 1e-12);
      near(p.r.pitchMm, 1.4986, 1e-12);
      near(p.r.bMm, 1.3462, 1e-12);
      near(p.r.wMm, 1.8542, 1e-12);
      near(p.r.dkXy, 4.307, 1e-12);
      near(p.r.dkAvg, 3.9785, 1e-12);
      near(p.r.zViaOhm, 31.783808, 1e-7);
      near(p.r.zDiffOhm, 63.567615, 1e-7);
      near(p.r.dkEff, 6.7543118, 1e-7);
      near(p.r.zTwinOhm, 82.826019, 1e-7);
      const text = visible(p.html);
      ok(p.html.includes('hero-value">63.57 <span class="u">Ω</span>') && p.html.includes('hero-value">6.754</div>'), 'heroes');
      ok(text.includes('Zdiff 63.568 Ω') && text.includes('(per via) 31.784 Ω') && text.includes('Dkeff 6.7543') && text.includes('Ztwin 82.826 Ω'), 'rows as Saturn shows them');
      ok(text.includes('Dkxy 4.307') && text.includes('Dkavg 3.9785'), 'dielectric constants');
      // An example sets geometry and material in every shape, and nothing else.
      for (const [name, set] of Object.entries(EXAMPLES)) {
        if (!set) continue;
        ok(!['zt', 'tol', 'stub', 'br', 'len', 'ex'].some((k) => k in set), `${name}: target and optional fields are left alone`);
        for (const k of ['d', 's', 'ap', 'a', 'ow', 'oh', 'sl', 'sh', 'er', 'ani']) ok(k in set, `${name} sets ${k}`);
        for (const ap of SHAPES) {
          const r = show({ ...set, ap }).r;
          eq(r.ok, true, `${name}/${ap}`);
          ok(!r.warnings.some((w) => ['dfv_overlap', 'dfv_ratio', 'dfv_overTwin'].includes(w)), `${name}/${ap}: ${r.warnings.join()}`);
        }
      }
      // The other shapes of the test board: a shared opening of twice the length gives the same result;
      // the round one is 53 mil, as wide as the oval is along the pair (63 mil, the mean, would overlap at a pitch of 59 mil).
      // Round 53 mil: G = ln(53 / 28) = 0.638087; Zdiff = 2 · 30.0810 · √(1.376719 · 0.638087) = 56.3877 Ω
      near(show({ ...EXAMPLES.paper, ap: 'shared' }).r.zDiffOhm, p.r.zDiffOhm, 1e-12);
      near(show({ ...EXAMPLES.paper, ap: 'round' }).r.zDiffOhm, 56.3877, 1e-6);
      near(show({ ...EXAMPLES.paper, ap: 'round' }).r.openingMm, 53 * MIL, 1e-12);
      // A link gives exactly what its parameters say: the test board in mil …
      const open = (query) => {
        const out = renderStatic(page, query);
        return { ok: out.ok, keys: out.inputs.map((x) => x.key).join(), text: visible(out.resultHtml), out };
      };
      const link = open('ex=paper&d=28&d_u=mil&s=59&s_u=mil&ap=oval&ow=53&ow_u=mil&oh=73&oh_u=mil&er=3.65');
      eq(link.ok, true);
      eq(link.keys, 'ex,d,s,ap,ow,oh,er,ani,zt,tol');
      ok(link.text.includes('Zdiff 63.568 Ω') && link.text.includes('(per via) 31.784 Ω') && link.text.includes('Dkeff 6.7543'), link.text.slice(0, 200));
      ok(link.out.diagramHtml.includes('b = 1.35 mm') && link.out.diagramHtml.includes('W′ = 1.85 mm'), 'the drawing follows');
      eq(link.out.inputs.find((x) => x.key === 'd').unit, 'mil');
      // … while an example is applied by choosing it in the form, never by a link that only names it.
      const named = open('ex=paper');
      eq(named.ok, true);
      ok(named.text.includes('Zdiff 85.871 Ω'), 'ex=paper alone leaves the default values');
      eq(open('').keys, 'ex,d,s,ap,a,er,ani,zt,tol');
      ok(open('ap=shared&sl=2&sh=1&stub=20&stub_u=mil&br=10').text.includes('Stub ≤ 0.762 mm'), 'shared opening with a stub in mil');
      eq(open('s=0.2').ok, false);
      // Units: the same pair entered in mil; a length of the optional section too.
      const mil = show({ d: 10, d_u: 'mil', s: 40, s_u: 'mil', a: 32, a_u: 'mil' });
      near(mil.r.drillMm, 0.254, 1e-12);
      near(mil.r.zDiffOhm, diffVia({ drillMm: 10, pitchMm: 40, openingMm: 32, dkZ: 4.3 }).zDiffOhm, 1e-12);
      near(show({ len: 63, len_u: 'mil' }).r.through.lengthMm, 1.6002, 1e-12);
      // Readers who prefer mil get the lengths in mil, with mm beside them; the steps stay in mm.
      try {
        setPref('units', 'imperial');
        const imp = show({ zt: 85, stub: 1, br: 10 });
        const it = visible(imp.html);
        ok(it.includes('(At) 30.77 mil · 0.7814 mm') && it.includes('fit inside the via pitch (39.37 mil): a copper web of 8.605 mil is left'), 'imperial opening');
        ok(it.includes('The stub is 39.4 mil, longer than the 30 mil') && it.includes('39.37 mil · 1 mm'), 'imperial stub');
        ok(imp.svg.includes('>s = 39.4 mil<') && imp.svg.includes('>A = 31.5 mil<') && imp.svg.includes('>d = 9.84 mil<'), 'imperial drawing');
        eq(imp.steps.find((s) => s.label === 'dfv_sFit').res, '\\text{0.78143 mm}', 'the steps stay in mm');
        ok(imp.html.includes('hero-value">85.87 <span class="u">Ω</span>'), 'the impedance has no length unit');
      } finally {
        setPref('units', 'metric');
      }
    } finally {
      setLang(before);
    }
  })],

  ['diffvia page: the result reads in Turkish as well', () => inMetric(() => {
    const before = getLang();
    setLang('tr');
    try {
      const d = show();
      const text = visible(d.html);
      ok(d.html.includes('hero-value">85,87 <span class="u">Ω</span>') && d.html.includes('hero-value">8,315</div>'), 'heroes with a decimal comma');
      ok(text.includes('çok düzlemli kart için tahmin · Zvia = 42,94 Ω · hedefe göre −%14,13'), 'hero line, percent sign in front');
      ok(text.includes('Diferansiyel empedans Zdiff 85,871 Ω') && text.includes('Tek mod (odd-mode) empedansı Zvia (via başına) 42,936 Ω'), 'rows');
      ok(text.includes('−%14,13 · hedef 100 Ω ± %10: 90 Ω … 110 Ω') && text.includes('iki telli hat Ztwin 114,37 Ω'), 'deviation and limit');
      ok(text.includes('hedef aralığının (90 Ω … 110 Ω) altında') && text.includes('düzlem açıklığını büyütün'), 'low');
      ok(text.includes('1,211 mm · 47,66 mil') && text.includes('iki ayrı açıklık birleşir'), 'opening for the target');
      ok(text.includes('iki değerin arasında kalır: 85,87 Ω (çok düzlem) ile 114,4 Ω'), 'few planes');
      for (const s of ['Padler hesaba katılmaz', 'toprak dönüş viaları', '3 boyutlu alan çözücü', '26 katmanlı tek bir kartta', 'ilk yaklaşım', 'Saturn PCB Toolkit’in diferansiyel via hesabı']) ok(text.includes(s), `note: ${s}`);
      ok(text.includes('Bu formül nereden geliyor?') && text.includes('düzlemler onu perdelemez') && text.includes('koaksiyel bir hattın dış iletkeni'), 'origin');
      const p = show({ ex: 'paper', ...EXAMPLES.paper });
      ok(visible(p.html).includes('Zdiff 63,568 Ω') && visible(p.html).includes('Dkeff 6,7543') && visible(p.html).includes('en-boy oranı 1,38 : 1'), 'test board');
      ok(visible(show({ zt: 85 }).html).includes('hedef 85 Ω ± %10 aralığının (76,5 Ω … 93,5 Ω) içinde'), 'ok');
      ok(visible(show({ stub: 1, br: 10 }).html).includes('Saplama 1 mm; 10 Gbit/s için 7,62 mm / bit hızı kuralının verdiği 0,762 mm sınırından uzun'), 'stub');
      ok(visible(show({ s: 0.2 }).html).includes('iki via gövdesi birbirine değer') && visible(show({ a: 0.2 }).html).includes('düzlem via gövdesine değer'), 'errors');
      ok(d.svg.includes('üstten görünüm · bir düzlem katmanı · ölçekli') && d.svg.includes('aria-label="Bir düzlem katmanının üstten görünümü'), 'drawing');
      ok(d.svg.includes('>s = 1 mm<') && d.svg.includes('>A = 0,8 mm<') && d.svg.includes('>d = 0,25 mm<') && d.svg.includes('Zdiff = 85,87 Ω · Dkeff = 8,315'), 'labels');
      // The step values carry the comma as well, and still evaluate (checked for every set above).
      eq(d.steps.find((s) => s.label === 'dfv_zvia').res, '\\text{42,936 Ω}');
    } finally {
      setLang(before);
    }
  })],

  ['diffvia page: the drawing is to scale, differs by shape, and is clean for extreme or invalid inputs', () => inMetric(() => {
    const before = getLang();
    setLang('en');
    try {
      // Round: two circles; opening / drill = 0.8 / 0.25 and pitch / opening = 1 / 0.8 as drawn (to a tenth of a pixel).
      const d = show().svg;
      const [l, r] = roundOpenings(d);
      const [vl, vr] = barrels(d);
      eq(roundOpenings(d).length, 2);
      eq(ovalOpenings(d).length, 0);
      near(l[2] / vl[2], 3.2, 5e-3);
      near((r[0] - l[0]) / (2 * l[2]), 1.25, 2e-3);
      eq(`${vl[0]}/${vr[0]}/${vl[1]}`, `${l[0]}/${r[0]}/${l[1]}`, 'the barrels sit in the middle of their openings');
      ok(d.includes('>s = 1 mm<') && d.includes('>A = 0.8 mm<') && d.includes('>d = 0.25 mm<') && d.includes('Zdiff = 85.87 Ω · Dkeff = 8.315'), 'dimensions and result');
      ok(d.includes('aria-label="Top view of one plane layer') && d.includes('top view · one plane layer · to scale') && d.includes('copper plane') && d.includes('plane opening (antipad)'), 'labels');
      ok(!d.includes('W′'), 'a round opening has one dimension');
      // Oval: two rounded rectangles, b × W′ = 0.8 × 1.1.
      const o = show({ ap: 'oval' }).svg;
      eq(roundOpenings(o).length, 0);
      eq(ovalOpenings(o).length, 2);
      const [ol, or] = ovalOpenings(o);
      near(ol[2] / ol[3], 0.8 / 1.1, 2e-3);
      near(ol[4], ol[2] / 2, 2e-3, 'rounded by half the shorter side');
      near((or[0] - ol[0]) / ol[2], 1 / 0.8, 2e-3);
      ok(o.includes('>b = 0.8 mm<') && o.includes('>W′ = 1.1 mm<') && o.includes('>s = 1 mm<') && !o.includes('>A = '), 'dimensions');
      // Shared: one long oval, B × W′ = 1.8 × 0.9, around both barrels.
      const s = show({ ap: 'shared' }).svg;
      eq(roundOpenings(s).length, 0);
      eq(ovalOpenings(s).length, 1);
      const [one] = ovalOpenings(s);
      const [sl, sr] = barrels(s);
      near(one[2] / one[3], 2, 2e-3);
      ok(one[0] < sl[0] - sl[2] && one[0] + one[2] > sr[0] + sr[2], 'both barrels are inside');
      near((sr[0] - sl[0]) / one[2], 1 / 1.8, 2e-3);
      ok(s.includes('>B = 1.8 mm<') && s.includes('>W′ = 0.9 mm<'), 'dimensions');
      // The test board: 53 × 73 mil ovals 6 mil apart at a pitch of 59 mil.
      const p = show(EXAMPLES.paper).svg;
      const [pl, pr] = ovalOpenings(p);
      near(pl[2] / pl[3], 53 / 73, 3e-3);
      near((pr[0] - (pl[0] + pl[2])) / pl[2], 6 / 53, 3e-2);
      ok(p.includes('to scale') && p.includes('>b = 1.35 mm<') && p.includes('>d = 0.711 mm<'), 'labels');
      // Openings that overlap are drawn overlapping.
      const [al, ar] = roundOpenings(show({ a: 1.4 }).svg);
      ok(al[0] + al[2] > ar[0] - ar[2], 'overlap');
      // Extreme proportions keep the small shapes visible and say that the drawing is not to scale.
      for (const set of [{ s: 100 }, { d: 0.001, a: 0.5 }, { a: 500 }, { ap: 'oval', ow: 0.3, oh: 60 }, { ap: 'shared', sl: 400, sh: 0.3 }]) {
        const x = show(set);
        eq(x.r.ok, true, JSON.stringify(set));
        ok(x.svg.includes('not to scale'), `${JSON.stringify(set)}: not to scale`);
        const [b1, b2] = barrels(x.svg);
        ok(b1[2] >= 2.5 && b2[0] - b1[0] >= 2 * b1[2] + 3 - 0.11, `${JSON.stringify(set)}: the barrels stay visible and apart`);
      }
      // Invalid input: the sketch of the chosen shape, with symbols only.
      const sk = show({ s: 0.2 }).svg;
      ok(sk.includes('>s</text>') && sk.includes('>d</text>') && sk.includes('>A</text>') && sk.includes('Zvia = √(L′ / C′)') && roundOpenings(sk).length === 2, 'round sketch');
      const sko = show({ ap: 'oval', ow: 0 }).svg;
      ok(sko.includes('>b</text>') && sko.includes('>W′</text>') && ovalOpenings(sko).length === 2, 'oval sketch');
      const sks = show({ ap: 'shared', sl: 1 }).svg;
      ok(sks.includes('>B</text>') && sks.includes('>W′</text>') && ovalOpenings(sks).length === 1, 'shared sketch');
      eq(page.diagram({ ap: 'nonsense' }, {}, undefined).includes('>A</text>'), true, 'an unknown shape falls back to round');
    } finally {
      setLang(before);
    }
    const sets = [
      {}, { ap: 'oval' }, { ap: 'shared' }, EXAMPLES.bga08, EXAMPLES.paper, { ...EXAMPLES.paper, ap: 'round' }, { ...EXAMPLES.paper, ap: 'shared' },
      { a: 0.26 }, { a: 0.99 }, { a: 1 }, { a: 1.4 }, { a: 5 }, { a: 500 }, { a: 1e9 }, { s: 0.2501, a: 0.26 }, { s: 3 }, { s: 100 }, { s: 1e9 }, { d: 0.001 }, { d: 1e-9, a: 1e-8, s: 1e-7 },
      { d: 0.79, a: 0.8 }, { d: 0.9, s: 1, a: 0.95 }, { d: 1e150, s: 3e150, a: 2e150 }, { d: 1e-150, s: 3e-150, a: 2e-150 },
      { ap: 'oval', ow: 0.3, oh: 60 }, { ap: 'oval', ow: 60, oh: 0.3 }, { ap: 'oval', ow: 0.26, oh: 0.26 }, { ap: 'oval', ow: 1.2, oh: 1.2 }, { ap: 'oval', ow: 1e6, oh: 1e-3, d: 1e-4 },
      { ap: 'shared', sl: 1.26, sh: 0.26 }, { ap: 'shared', sl: 400, sh: 0.3 }, { ap: 'shared', sl: 1.3, sh: 90 }, { ap: 'shared', sl: 4, sh: 2 }, { ap: 'shared', s: 50, sl: 51, sh: 0.5 },
      { zt: 85 }, { stub: 1, br: 10, len: 1.6 }, { d: 10, d_u: 'mil', s: 40, s_u: 'mil', a: 32, a_u: 'mil' },
      // Invalid input: the drawing falls back to symbols.
      { s: 0.2 }, { a: 0.2 }, { d: 0 }, { d: '', s: '' }, { ap: 'oval', ow: 0.2 }, { ap: 'oval', oh: '' }, { ap: 'shared', sl: 1.25 }, { ap: 'shared', sh: -1 }, { er: 0.5 }, { ani: -1 }, { zt: 0 },
      { stub: -1 }, { d: 1e300, s: 1e-300 }, { s: 1e300, d: 1e-300 },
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
        if (!/aria-label="[^"]{40,}"/.test(out.svg)) problems.push(`${lang} ${id}: no description`);
        if (roundOpenings(out.svg).length + 2 * ovalOpenings(out.svg).length < 2 || barrels(out.svg).length !== 2) problems.push(`${lang} ${id}: openings or barrels missing`);
        if (!out.r.ok && / = \d/.test(out.svg.replace(/<[^>]*>/g, ' '))) problems.push(`${lang} ${id}: a value without a result`);
        if (out.r.ok && !/>s = [\d.,e+−]+ mm</.test(out.svg)) problems.push(`${lang} ${id}: the pitch is not labelled with its value`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
  })],

  ['diffvia page: the plot offers impedance, twin-rod limit, Dkeff and delay against geometry and material', () => inMetric(() => {
    eq(page.plot.x.join(), 's,d,a,ow,oh,sl,sh,er,ani');
    eq(page.plot.y.map((o) => o.key).join(), 'zdiff,ztwin,dkeff,delay');
    eq(page.plot.y.map((o) => o.unit).join(), 'Ω,Ω,,ps/mm');
    for (const o of page.plot.y) {
      ok(typeof o.get === 'function' && typeof (typeof o.unit === 'function' ? o.unit() : o.unit) === 'string', `${o.key}: get and unit`);
      ok(dictionaries.tr[o.label] && dictionaries.en[o.label] && !/[{}]/.test(dictionaries.en[o.label]) && !/[{}]/.test(dictionaries.tr[o.label]), `${o.key}: label ${o.label}`);
    }
    for (const k of page.plot.x) eq(field(k).type, 'number', k);
    // Each shape offers its own opening dimensions; every output exists in every shape.
    const { v, u } = inputs();
    const res = page.compute(v, u);
    eq(plotInputs(page, v).map((f) => f.key).join(), 's,d,a,er,ani');
    eq(plotInputs(page, inputs({ ap: 'oval' }).v).map((f) => f.key).join(), 's,d,ow,oh,er,ani');
    eq(plotInputs(page, inputs({ ap: 'shared' }).v).map((f) => f.key).join(), 's,d,sl,sh,er,ani');
    eq(plotOutputs(page, res, v, u).map((o) => o.key).join(), 'zdiff,ztwin,dkeff,delay');
    const out = (key) => page.plot.y.find((o) => o.key === key);
    const ys = (key, xs, o, from = { v, u }) => sweep(page, from.v, from.u, field(key), xs, out(o)).map((p) => p[1]);
    // A larger opening raises Zdiff and lowers Dkeff; the twin-rod limit does not move; the fitting opening hits 100 Ω.
    const za = ys('a', [0.2, 0.5, 0.8, 1.2105846778], 'zdiff');
    ok(Number.isNaN(za[0]) && za[1] < za[2] && za[2] < za[3], `Zdiff against the opening: ${za}`);
    near(za[2], 85.8712, 1e-6);
    near(za[3], 100, 1e-9);
    const da = ys('a', [0.5, 0.8, 1.2], 'dkeff');
    ok(da[0] > da[1] && da[1] > da[2], `Dkeff against the opening: ${da}`);
    eq(new Set(ys('a', [0.5, 0.8, 1.2], 'ztwin')).size, 1);
    // A pitch that does not exceed the drill is a gap; beyond it both impedances rise.
    const zs = ys('s', [0.2, 0.25, 0.5, 1, 2], 'zdiff');
    ok(Number.isNaN(zs[0]) && Number.isNaN(zs[1]) && zs[2] < zs[3] && zs[3] < zs[4], `Zdiff against the pitch: ${zs}`);
    const ts = ys('s', [0.5, 1, 2], 'ztwin');
    ok(ts[0] < ts[1] && ts[1] < ts[2]);
    near(ts[1], 114.3734, 1e-6);
    // A drill as large as the opening is a gap; a smaller drill raises the impedance.
    const zd = ys('d', [0.1, 0.25, 0.5, 0.8], 'zdiff');
    ok(zd[0] > zd[1] && zd[1] > zd[2] && Number.isNaN(zd[3]), `Zdiff against the drill: ${zd}`);
    // Z ∝ 1 / √Dk: four times the Dk halves it; the delay follows √Dkeff.
    const ze = ys('er', [4.3, 17.2], 'zdiff');
    near(ze[1], ze[0] / 2, 1e-12);
    const te = ys('er', [4.3, 17.2], 'delay');
    near(te[0], 9.61843, 1e-6);
    near(te[1], 2 * te[0], 1e-12);
    near(ys('ani', [0, 18], 'zdiff')[0] / ys('ani', [0, 18], 'zdiff')[1], Math.sqrt(1.09), 1e-12);
    // Oval and shared openings are swept through their own fields.
    const ov = inputs({ ap: 'oval' });
    const zo = ys('oh', [0.2, 0.8, 1.1, 1.4], 'zdiff', ov);
    ok(Number.isNaN(zo[0]) && zo[1] < zo[2] && zo[2] < zo[3]);
    near(zo[2], 91.9963, 1e-6);
    const sh = inputs({ ap: 'shared' });
    const zl = ys('sl', [1.25, 1.8, 2.4], 'zdiff', sh);
    ok(Number.isNaN(zl[0]) && zl[1] < zl[2]);
    near(zl[1], 90.1141, 1e-6);
  })],

  ['diffvia page: Turkish and English strings match, and every key the page uses exists', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    // dv_ belongs to the voltage divider page: this page uses dfv_, so neither overwrites the other.
    ok(tr.every((k) => /^(dfv_|ok_dfv_|warn_dfv_|err_dfv_)/.test(k)), 'all keys carry the dfv_ prefix, so no other page is overwritten');
    eq(page.id, 'diffvia');
    // Every message key the engine can return has a text.
    for (const k of ['dfv_positive', 'dfv_touch', 'dfv_opening', 'dfv_shared', 'dfv_dk', 'dfv_target', 'dfv_optional', 'dfv_range']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['dfv_overlap', 'dfv_ratio', 'dfv_overTwin', 'dfv_low', 'dfv_high', 'dfv_stubLong']) ok(en.has(`warn_${k}`), `warn_${k}`);
    ok(en.has('ok_dfv_target'), 'ok_dfv_target');
    // Labels, hints, notes and option labels of the form.
    const has = (k) => k === undefined || (k in dictionaries.tr && k in dictionaries.en);
    for (const s of page.sections) {
      ok(has(s.title) && has(s.note), `section ${s.title}`);
      ok(en.has(s.title), `section ${s.title}: own string`);
      for (const f of s.fields) {
        for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).map((o) => o.label)]) ok(has(k), `${f.key}: ${k}`);
        ok([f.label, f.hint, f.info, ...(f.options ?? []).map((o) => o.label)].every((k) => k === undefined || en.has(k)), `${f.key}: own strings`);
      }
    }
    // Field keys are unique and short (they become URL parameters); option values are lowercase ASCII.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[a-z]{1,6}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => /^[a-z0-9]+$/.test(o.value))), 'option values');
    ok(fields.every((f) => !f.options || f.options.some((o) => o.value === String(f.default))), 'every default is one of the options');
    // The sources are the three of the brief, as plain text.
    const refs = show().html.match(/<p class="refs">([\s\S]*?)<\/p>/)[1];
    eq(refs.split(' · ').length, 3);
    ok(refs.includes('Simonovich, E. Bogatin, Y. Cao') && refs.includes('design note, 2011') && refs.includes('elliptic coaxial line'), refs);
    // No untranslated key shows up in a rendered result or drawing (a key would appear as dfv_… text),
    // and no placeholder is left unfilled.
    inBothLanguages((lang) => {
      for (const set of [{}, { ap: 'oval' }, { ap: 'shared' }, EXAMPLES.paper, { zt: 85 }, { zt: 60 }, { zt: 1e5 }, { a: 1.4 }, { ap: 'oval', ow: 1.1, oh: 2 }, { ap: 'shared', sl: 4, sh: 2 },
        { stub: 1 }, { br: 10 }, { stub: 1, br: 10, len: 1.6 }, { stub: 0.5, br: 10 }, { s: 0.2 }, { a: 0.2 }, { d: 1, s: 1 }, { ap: 'shared', sl: 1, sh: 0.2 }, { er: 0.5 }, { zt: 0 }, { stub: -1 },
        { d: 1e300, s: 1e-300 }, { s: 1e300, d: 1e-300, a: 1 }]) {
        const { html, svg } = show(set);
        const shown = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?dfv_[A-Za-z0-9]+/.test(shown), `${lang} ${JSON.stringify(set)}: an untranslated key is shown`);
        ok(!/\{[a-zA-Z]+\}/.test(shown.replace(/<[^>]*>/g, ' ')), `${lang} ${JSON.stringify(set)}: an unfilled placeholder`);
        ok(!/NaN|undefined|Infinity/.test(html.replace(/<[^>]*>/g, ' ')), `${lang} ${JSON.stringify(set)}: NaN/undefined`);
      }
    });
  }],
];
