// IPC-7351 land pattern (src/engine/landpattern.js, src/pages/landpattern.js).
// Expected values are worked out by hand in the comments.

import { near, eq, ok } from '../assert.js';
import {
  landPattern, filletGoals, heelSpan, roundTo, rss,
  FAMILIES, FAMILY_KEYS, DENSITIES, CONVENTIONS, OWN_ROUND_MM, FINE_PITCH_MM, FAB_TOL_MM, PLACE_TOL_MM, GAP_MIN_MM,
} from '../../src/engine/landpattern.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { getPref, setPref } from '../../src/prefs.js';
import { stepsTrace, parseNumber } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/landpattern.js';

registerStrings(page.strings);

// The example parts of the brief (typical dimensions, mm). F = 0.1, P = 0.05 and the nominal level are the defaults.
const R0603 = { family: 'chip', density: 'nominal', lMinMm: 1.5, lMaxMm: 1.7, tMinMm: 0.1, tMaxMm: 0.4, wMinMm: 0.7, wMaxMm: 0.9 };
const C0402 = { family: 'chips', density: 'nominal', lMinMm: 0.95, lMaxMm: 1.05, tMinMm: 0.15, tMaxMm: 0.35, wMinMm: 0.45, wMaxMm: 0.55 };
const SOIC8 = { family: 'gull', density: 'nominal', lMinMm: 5.8, lMaxMm: 6.2, tMinMm: 0.4, tMaxMm: 1.27, wMinMm: 0.31, wMaxMm: 0.51, pitchMm: 1.27 };
const QFN32 = { family: 'qfn', density: 'nominal', lMinMm: 4.9, lMaxMm: 5.1, tMinMm: 0.3, tMaxMm: 0.5, wMinMm: 0.18, wMaxMm: 0.3, pitchMm: 0.5 };
const calc = (part, o = {}) => landPattern({ ...part, ...o });
const err = (r) => (r.ok ? 'ok' : r.errors.join());

/** A value pinned to six decimals: within half a unit of the last digit (and a little). */
function six(actual, expected, label = '') {
  ok(Math.abs(actual - expected) <= 6e-7, `${label} expected ${expected}, got ${actual}`);
}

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
const visible = (html) => html.replace(/<[^>]*>/g, ' ');
const EXAMPLES = Object.fromEntries(field('ex').options.map((o) => [o.value, o.set]));
const exampleSets = Object.values(EXAMPLES).filter(Boolean);

/** Problems of a diagram: a missing number, a comma in geometry, a shape of negative size or outside the drawing. */
function svgProblems(svgText) {
  const bad = [];
  if (/NaN|undefined|Infinity/.test(svgText)) bad.push('NaN/undefined/Infinity');
  const [, , , W, H] = svgText.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
  if (!(W > 0 && H > 0)) bad.push('viewBox');
  for (const [, tag, attrs] of svgText.matchAll(/<(rect|circle|text)\b([^>]*)>/g)) {
    const a = Object.fromEntries([...attrs.matchAll(/\s(x|y|cx|cy|r|width|height)="([^"]*)"/g)].map(([, k, val]) => [k, val]));
    for (const [k, val] of Object.entries(a)) if (!/^-?\d+(\.\d+)?$/.test(val)) bad.push(`${tag} ${k}="${val}"`);
    if (tag === 'rect') {
      const [x, y, w, h] = [a.x, a.y, a.width, a.height].map(Number);
      if (w < 0 || h < 0 || x < 0 || y < 0 || x + w > W + 0.5 || y + h > H + 0.5) bad.push(`rect ${x},${y} ${w}×${h}`);
    }
    if (tag === 'text' && !(Number(a.x) >= 0 && Number(a.x) <= W && Number(a.y) >= 0 && Number(a.y) <= H)) bad.push(`text at ${a.x},${a.y}`);
  }
  for (const [, val] of svgText.matchAll(/\s(?:d|points)="([^"]*)"/g)) {
    const nums = (val.match(/-?\d+(\.\d+)?(e[-+]?\d+)?/gi) ?? []).map(Number);
    if (nums.some((x) => !Number.isFinite(x) || x < -0.5 || x > Math.max(W, H) + 0.5)) bad.push(`path outside the drawing: ${val.slice(0, 40)}`);
    if (/\d,\d+,\d/.test(val.replace(/[A-Za-z]/g, ' '))) bad.push(`comma in ${val.slice(0, 40)}`);
  }
  return bad;
}
const geometryCount = (svgText) => [...svgText.matchAll(/\s(?:d|points|transform|x|y|cx|cy|r|width|height)="([^"]*)"/g)]
  .reduce((n, [, val]) => n + (val.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).length, 0);
/** The two lands of a drawing (without the swatch of the legend): [[x, y, w, h], [x, y, w, h]]. */
const landRects = (svgText) => [...svgText.matchAll(/<rect class="cu" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
  .map((m) => m.slice(1).map(Number)).slice(0, 2);

// The fillet goal table of the brief: [toe, heel, side, courtyard] per level, and the round-off step (mm).
const TABLE = {
  chip: { round: 0.05, least: [0.15, 0, -0.05, 0.1], nominal: [0.35, 0, 0, 0.25], most: [0.55, 0, 0.05, 0.5] },
  chips: { round: 0.02, least: [0.10, 0, -0.05, 0.1], nominal: [0.20, 0, 0, 0.15], most: [0.30, 0, 0.05, 0.2] },
  gull: { round: 0.05, least: [0.15, 0.25, 0.01, 0.1], nominal: [0.35, 0.35, 0.03, 0.25], most: [0.55, 0.45, 0.05, 0.5] },
  gullf: { round: 0.05, least: [0.15, 0.25, -0.04, 0.1], nominal: [0.35, 0.35, -0.02, 0.25], most: [0.55, 0.45, 0.01, 0.5] },
  qfn: { round: 0.05, least: [0.20, 0, -0.04, 0.1], nominal: [0.30, 0, -0.04, 0.25], most: [0.40, 0, -0.04, 0.5] },
};

export const cases = [
  ['landpattern: 0603 chip resistor with the defaults — the hand check, and KiCad’s R_0603_1608Metric', () => {
    // L 1.5–1.7, T 0.1–0.4, W 0.7–0.9; chip, nominal: J_T 0.35, J_H 0, J_S 0; F 0.1, P 0.05; S range centred.
    const r = calc(R0603);
    eq(r.ok, true);
    eq(`${r.family}/${r.density}/${r.sBy}/${r.convention}/${r.rounded}`, 'chip/nominal/t/center/true');
    eq(CONVENTIONS.join(), 'center,ipc', 'the centred range is the default');
    eq(`${r.goals.toeMm}/${r.goals.heelMm}/${r.goals.sideMm}/${r.goals.courtyardMm}/${r.roundMm}`, '0.35/0/0/0.25/0.05');
    eq(`${r.fabTolMm}/${r.placeTolMm}/${r.gapMinMm}`, '0.1/0.05/0.2', 'defaults');
    eq(`${FAB_TOL_MM}/${PLACE_TOL_MM}/${GAP_MIN_MM}/${FINE_PITCH_MM}/${OWN_ROUND_MM}`, '0.1/0.05/0.2/0.625/0.05');
    // C_L = 0.2, C_T = 0.3, C_W = 0.2 (without binary noise).
    eq(`${r.cLMm}/${r.cTMm}/${r.cWMm}`, '0.2/0.3/0.2');
    // Z_max = 1.5 + 2·0.35 + √(0.2² + 0.1² + 0.05²) = 2.2 + √0.0525 = 2.2 + 0.229129 = 2.429129 → 49·0.05 = 2.45
    six(r.rssLMm, 0.229129);
    six(r.zRawMm, 2.429129);
    eq(r.zMm, 2.45);
    // X_max = 0.7 + 0 + √0.0525 = 0.929129 → 19·0.05 = 0.95
    six(r.xRawMm, 0.929129);
    eq(r.xMm, 0.95);
    // S_min = 1.5 − 2·0.4 = 0.7; S_max,wc = 1.7 − 2·0.1 = 1.5; C_S = √(0.2² + 2·0.3²) = √0.22 = 0.469042
    eq(r.sMinMm, 0.7);
    eq(r.sMaxWcMm, 1.5);
    six(r.cSMm, 0.469042);
    // S_max = 1.5 − ((1.5 − 0.7) − 0.469042)/2 = 1.5 − 0.165479 = 1.334521
    six(r.sMaxMm, 1.334521);
    // The statistical range sits in the middle of the worst-case range: 0.165479 is left on either side.
    six(r.sMaxMm - r.cSMm - r.sMinMm, 0.165479);
    six(r.sMaxWcMm - r.sMaxMm, 0.165479);
    // G_min = 1.334521 − 0 − √(0.22 + 0.0125) = 1.334521 − 0.482183 = 0.852338 → 17·0.05 = 0.85
    six(r.rssSMm, 0.482183);
    six(r.gRawMm, 0.852338);
    eq(r.gMm, 0.85);
    // Y = (2.45 − 0.85)/2 = 0.80; C = (2.45 + 0.85)/2 = 1.65: KiCad draws lands of 0.80 × 0.95 at ±0.825.
    eq(r.yMm, 0.8);
    eq(r.cMm, 1.65);
    eq(r.cMm / 2, 0.825);
    // From the unrounded values: (2.429129 − 0.852338)/2 = 0.788395; (2.429129 + 0.852338)/2 = 1.6407335
    six(r.yRawMm, 0.788395);
    six(r.cRawMm, 1.6407335);
    eq(r.gapOk, true);
    eq(r.gapStatus, 'ok');
    eq(r.warnings.length, 0);
    eq(r.pitchMm, null);
    eq(r.pitchGapMm, null);
    eq(r.pitchStatus, null);
    // Nominal part for the drawing: L 1.6, W 0.8, S (0.7 + 1.5)/2 = 1.1, T (1.6 − 1.1)/2 = 0.25 = (0.1 + 0.4)/2
    near(r.lNomMm, 1.6, 1e-12);
    near(r.wNomMm, 0.8, 1e-12);
    near(r.sNomMm, 1.1, 1e-12);
    near(r.tNomMm, 0.25, 1e-12);
  }],

  ['landpattern: the “Smin + CS” convention on the same 0603 — longer lands, smaller gap', () => {
    // S_max = 0.7 + 0.469042 = 1.169042; G_min = 1.169042 − 0 − 0.482183 = 0.686859 → 14·0.05 = 0.70
    const r = calc(R0603, { convention: 'ipc' });
    eq(r.convention, 'ipc');
    six(r.cSMm, 0.469042);
    six(r.sMaxMm, 1.169042);
    six(r.gRawMm, 0.686859);
    eq(r.gMm, 0.7);
    // Z and X do not depend on S.
    six(r.zRawMm, 2.429129);
    eq(r.zMm, 2.45);
    eq(r.xMm, 0.95);
    // Y = (2.45 − 0.70)/2 = 0.875; C = (2.45 + 0.70)/2 = 1.575
    eq(r.yMm, 0.875);
    eq(r.cMm, 1.575);
    // From the unrounded values: (2.429129 − 0.686859)/2 = 0.871135; (2.429129 + 0.686859)/2 = 1.557994
    six(r.yRawMm, 0.871135);
    six(r.cRawMm, 1.557994);
    // The land reaches the inner end of the longest terminal (S_min = 0.7 = G): the heel there is 0.
    eq(r.fillets.heelAtSMinMm, 0);
    // Against the default: the same Z and X, lands 0.075 longer, the gap 0.15 smaller.
    const d = calc(R0603);
    near(r.yMm - d.yMm, 0.075, 1e-9);
    near(d.gMm - r.gMm, 0.15, 1e-9);
    eq(`${r.zMm}/${r.xMm}`, `${d.zMm}/${d.xMm}`);
    eq(calc(R0603, { convention: 'center' }).gMm, d.gMm, 'naming the default changes nothing');
    eq(calc(R0603, { convention: undefined }).convention, 'center');
    // The pieces are public as well, with the same default.
    const s = heelSpan({ lMinMm: 1.5, lMaxMm: 1.7, tMinMm: 0.1, tMaxMm: 0.4 });
    six(s.sMaxMm, 1.334521, 'centred is the default');
    six(heelSpan({ lMinMm: 1.5, lMaxMm: 1.7, tMinMm: 0.1, tMaxMm: 0.4, convention: 'center' }).sMaxMm, 1.334521);
    six(heelSpan({ lMinMm: 1.5, lMaxMm: 1.7, tMinMm: 0.1, tMaxMm: 0.4, convention: 'ipc' }).sMaxMm, 1.169042);
    eq(`${s.sMinMm}/${s.sMaxWcMm}/${s.cLMm}/${s.cTMm}`, '0.7/1.5/0.2/0.3');
    six(rss(0.2, 0.1, 0.05), 0.229129);
    eq(rss(3, 4), 5);
  }],

  ['landpattern: SOIC-8 gull-wing leads, both conventions', () => {
    // L 5.8–6.2 (lead span), T 0.4–1.27 (foot), W 0.31–0.51; gull, nominal: J_T 0.35, J_H 0.35, J_S 0.03.
    const r = calc(SOIC8);
    eq(`${r.goals.toeMm}/${r.goals.heelMm}/${r.goals.sideMm}/${r.roundMm}`, '0.35/0.35/0.03/0.05');
    // Z_max = 5.8 + 0.7 + √(0.4² + 0.0125) = 6.5 + √0.1725 = 6.5 + 0.415331 = 6.915331 → 138·0.05 = 6.90
    six(r.zRawMm, 6.915331);
    eq(r.zMm, 6.9);
    // X_max = 0.31 + 0.06 + √(0.2² + 0.0125) = 0.37 + 0.229129 = 0.599129 → 0.60
    six(r.xRawMm, 0.599129);
    eq(r.xMm, 0.6);
    // S_min = 5.8 − 2.54 = 3.26; S_max,wc = 6.2 − 0.8 = 5.4; C_T = 0.87; C_S = √(0.16 + 2·0.7569) = √1.6738 = 1.293754
    eq(r.sMinMm, 3.26);
    eq(r.sMaxWcMm, 5.4);
    eq(r.cTMm, 0.87);
    six(r.cSMm, 1.293754);
    // Default (centred): S_max = 5.4 − ((5.4 − 3.26) − 1.293754)/2 = 5.4 − 0.423123 = 4.976877
    // G_min = 4.976877 − 0.7 − √(1.6738 + 0.0125) = 4.276877 − 1.298576 = 2.978301 → 3.00
    eq(r.convention, 'center');
    six(r.sMaxMm, 4.976877);
    six(r.rssSMm, 1.298576);
    six(r.gRawMm, 2.978301);
    eq(r.gMm, 3);
    // Y = (6.90 − 3.00)/2 = 1.95; C = 4.95: KiCad’s SOIC-8_3.9x4.9mm_P1.27mm has lands of 1.95 × 0.60 at ±2.475.
    eq(r.yMm, 1.95);
    eq(r.cMm, 4.95);
    eq(r.cMm / 2, 2.475);
    // “Smin + CS”: S_max = 3.26 + 1.293754 = 4.553754; G_min = 4.553754 − 0.7 − 1.298576 = 2.555178 → 2.55
    const k = calc(SOIC8, { convention: 'ipc' });
    six(k.sMaxMm, 4.553754);
    six(k.gRawMm, 2.555178);
    eq(k.gMm, 2.55);
    // Y = (6.90 − 2.55)/2 = 2.175; C = (6.90 + 2.55)/2 = 4.725
    eq(k.yMm, 2.175);
    eq(k.cMm, 4.725);
    eq(`${k.zMm}/${k.xMm}`, '6.9/0.6', 'Z and X are the same');
    // Pitch 1.27: 1.27 − 0.60 = 0.67 of copper gap between neighbouring lands; no body is known, so no courtyard rectangle.
    eq(r.pitchGapMm, 0.67);
    eq(r.pitchStatus, 'ok');
    eq(r.courtyard, null);
    eq(r.hasBody, false);
    eq(r.warnings.length, 0);
  }],

  ['landpattern: QFN-32 no-lead terminals, and the 0402 chip with its 0.02 mm step', () => {
    // L 4.9–5.1 (body), T 0.3–0.5, W 0.18–0.30; qfn, nominal: J_T 0.30, J_H 0, J_S −0.04.
    const r = calc(QFN32);
    // Z_max = 4.9 + 0.6 + 0.229129 = 5.729129 → 115·0.05 = 5.75
    six(r.zRawMm, 5.729129);
    eq(r.zMm, 5.75);
    // X_max = 0.18 − 0.08 + √(0.12² + 0.0125) = 0.10 + √0.0269 = 0.10 + 0.164012 = 0.264012 → 5·0.05 = 0.25
    six(r.xRawMm, 0.264012);
    eq(r.xMm, 0.25);
    // S_min = 4.9 − 1.0 = 3.9; S_max,wc = 5.1 − 0.6 = 4.5; C_S = √(0.04 + 2·0.04) = √0.12 = 0.346410
    eq(r.sMinMm, 3.9);
    eq(r.sMaxWcMm, 4.5);
    six(r.cSMm, 0.346410);
    // Default (centred): S_max = 4.5 − ((4.5 − 3.9) − 0.346410)/2 = 4.5 − 0.126795 = 4.373205
    // G_min = 4.373205 − √(0.12 + 0.0125) = 4.373205 − 0.364005 = 4.009200 → 80·0.05 = 4.00
    six(r.sMaxMm, 4.373205);
    six(r.gRawMm, 4.0091996);
    eq(r.gMm, 4);
    // Y = (5.75 − 4.00)/2 = 0.875; C = 4.875
    eq(r.yMm, 0.875);
    eq(r.cMm, 4.875);
    // “Smin + CS”: S_max = 3.9 + 0.346410 = 4.246410; G_min = 4.246410 − 0.364005 = 3.882405 → 78·0.05 = 3.90
    const i = calc(QFN32, { convention: 'ipc' });
    six(i.sMaxMm, 4.246410);
    six(i.gRawMm, 3.882405);
    eq(i.gMm, 3.9);
    // Y = (5.75 − 3.90)/2 = 0.925; C = 4.825
    eq(i.yMm, 0.925);
    eq(i.cMm, 4.825);
    eq(`${i.zMm}/${i.xMm}`, '5.75/0.25');
    // Pitch 0.5: 0.5 − 0.25 = 0.25 ≥ 0.2. The land is narrower than the widest terminal: (0.25 − 0.30)/2 = −0.025.
    eq(r.pitchGapMm, 0.25);
    eq(r.pitchStatus, 'ok');
    eq(r.fillets.sideAtWMaxMm, -0.025);
    eq(r.warnings.join(), 'lp_sideNeg');

    // 0402: L 0.95–1.05, T 0.15–0.35, W 0.45–0.55; chips, nominal: J_T 0.20, J_S 0, step 0.02.
    const c = calc(C0402);
    eq(c.roundMm, 0.02);
    // Z_max = 0.95 + 0.4 + √(0.01 + 0.0125) = 1.35 + 0.15 = 1.5 → 1.50; X_max = 0.45 + 0.15 = 0.6 → 0.60
    six(c.zRawMm, 1.5);
    eq(c.zMm, 1.5);
    six(c.xRawMm, 0.6);
    eq(c.xMm, 0.6);
    // S_min = 0.95 − 0.7 = 0.25; S_max,wc = 1.05 − 0.3 = 0.75; C_S = √(0.01 + 2·0.04) = 0.3
    eq(c.sMinMm, 0.25);
    eq(c.sMaxWcMm, 0.75);
    six(c.cSMm, 0.3);
    // Default (centred): S_max = 0.75 − ((0.75 − 0.25) − 0.3)/2 = 0.65
    // G_min = 0.65 − √(0.09 + 0.0125) = 0.65 − 0.320156 = 0.329844 → 16·0.02 = 0.32
    six(c.sMaxMm, 0.65);
    six(c.gRawMm, 0.329844);
    eq(c.gMm, 0.32);
    // Y = (1.50 − 0.32)/2 = 0.59; C = 0.91
    eq(c.yMm, 0.59);
    eq(c.cMm, 0.91);
    eq(c.gapOk, true, 'the example passes its own limit of 0.2 mm');
    eq(c.warnings.length, 0);
    // “Smin + CS”: S_max = 0.55; G_min = 0.55 − 0.320156 = 0.229844 → 11·0.02 = 0.22 (0.25 with a 0.05 step)
    const ci = calc(C0402, { convention: 'ipc' });
    six(ci.sMaxMm, 0.55);
    six(ci.gRawMm, 0.229844);
    eq(ci.gMm, 0.22);
    // Y = (1.50 − 0.22)/2 = 0.64; C = 0.86; the gap is only just above the limit of 0.2 mm.
    eq(ci.yMm, 0.64);
    eq(ci.cMm, 0.86);
    eq(ci.gapOk, true);
  }],

  ['landpattern: every family and density level returns the table values', () => {
    eq(Object.keys(FAMILIES).join(), 'chip,chips,gull,gullf,qfn');
    eq(FAMILY_KEYS.join(), 'chip,chips,gull,gullf,qfn,own');
    eq(DENSITIES.join(), 'least,nominal,most');
    let pairs = 0;
    for (const [family, row] of Object.entries(TABLE)) {
      for (const density of DENSITIES) {
        pairs++;
        const where = `${family}/${density}`;
        const [toe, heel, side, cy] = row[density];
        const g = filletGoals(family, density);
        eq(`${g.toeMm}/${g.heelMm}/${g.sideMm}/${g.courtyardMm}/${g.roundMm}`, `${toe}/${heel}/${side}/${cy}/${row.round}`, where);
        eq(g.body, family === 'chip' || family === 'chips', `${where}: only chips have a body that is known`);
        // The calculator uses exactly these goals in its three equations.
        const r = calc(R0603, { family, density });
        eq(r.ok, true, where);
        eq(`${r.goals.toeMm}/${r.goals.heelMm}/${r.goals.sideMm}/${r.goals.courtyardMm}/${r.roundMm}`, `${toe}/${heel}/${side}/${cy}/${row.round}`, where);
        six(r.zRawMm, 1.5 + 2 * toe + 0.229129, `${where} Z`);
        six(r.gRawMm, 1.334521 - 2 * heel - 0.482183, `${where} G`);
        six(calc(R0603, { family, density, convention: 'ipc' }).gRawMm, 1.169042 - 2 * heel - 0.482183, `${where} G, Smin + CS`);
        six(r.xRawMm, 0.7 + 2 * side + 0.229129, `${where} X`);
        eq(r.zMm, roundTo(r.zRawMm, row.round), where);
        eq(r.courtyard !== null, g.body, where);
      }
    }
    eq(pairs, 15);
    // A higher level never gives a smaller land.
    for (const family of Object.keys(TABLE)) {
      const [c, b, a] = DENSITIES.map((density) => calc(R0603, { family, density }));
      ok(c.zRawMm < b.zRawMm && b.zRawMm < a.zRawMm, `${family}: Z grows with the level`);
      ok(c.gRawMm >= b.gRawMm && b.gRawMm >= a.gRawMm, `${family}: G shrinks with the level`);
      ok(c.xRawMm <= b.xRawMm && b.xRawMm <= a.xRawMm, `${family}: X grows with the level`);
    }
    // Unknown keys give nothing (also names that exist on every object).
    eq(filletGoals('chip', 'huge'), null);
    eq(filletGoals('sot', 'nominal'), null);
    eq(filletGoals('toString', 'nominal'), null);
    eq(filletGoals('chip', 'toString'), null);
  }],

  ['landpattern: S entered directly', () => {
    // S 0.7–1.5 as entered: C_S = 0.8; G_min = 1.5 − 0 − √(0.64 + 0.0125) = 1.5 − 0.807775 = 0.692225 → 0.70
    const r = calc(R0603, { sBy: 's', sMinMm: 0.7, sMaxMm: 1.5 });
    eq(r.ok, true);
    eq(r.sBy, 's');
    eq(r.convention, null, 'no convention applies');
    eq(r.cSMm, 0.8);
    eq(r.sMaxMm, 1.5);
    eq(r.sMaxWcMm, 1.5, 'the largest S is the one entered');
    six(r.gRawMm, 0.692225);
    eq(r.gMm, 0.7);
    eq(r.yMm, 0.875);
    eq(r.cMm, 1.575);
    eq(`${r.tMinMm}/${r.tMaxMm}/${r.cTMm}`, 'null/null/null', 'T is not used');
    // The convention and the T fields are not looked at.
    for (const convention of CONVENTIONS) eq(calc(R0603, { sBy: 's', sMinMm: 0.7, sMaxMm: 1.5, convention, tMinMm: NaN, tMaxMm: -1 }).gMm, 0.7, convention);
    // A narrower range: S 0.8–1.2 → C_S = 0.4; G_min = 1.2 − √(0.16 + 0.0125) = 1.2 − 0.415331 = 0.784669 → 0.80
    const n = calc(R0603, { sBy: 's', sMinMm: 0.8, sMaxMm: 1.2 });
    six(n.gRawMm, 0.784669);
    eq(n.gMm, 0.8);
    // Heel at the two ends of the range entered: (0.8 − 0.8)/2 = 0 and (1.2 − 0.8)/2 = 0.2
    eq(n.fillets.heelAtSMinMm, 0);
    eq(n.fillets.heelAtSMaxMm, 0.2);
    // Nominal terminal for the drawing: S (0.8 + 1.2)/2 = 1.0 → T = (1.6 − 1.0)/2 = 0.3
    near(n.tNomMm, 0.3, 1e-12);
    // S without tolerance: G_min = 1.0 − √0.0125 = 0.888197
    six(calc(R0603, { sBy: 's', sMinMm: 1, sMaxMm: 1 }).gRawMm, 0.888197);
  }],

  ['landpattern: fillet goals entered by hand', () => {
    // J_T 0.2, J_H 0.1, J_S −0.02 on the 0603: Z = 1.5 + 0.4 + 0.229129 = 2.129129 → 2.15
    // G = 1.334521 − 0.2 − 0.482183 = 0.652338 → 0.65; X = 0.7 − 0.04 + 0.229129 = 0.889129 → 0.90
    const r = calc(R0603, { family: 'own', toeMm: 0.2, heelMm: 0.1, sideMm: -0.02, courtyardMm: 0.3 });
    eq(r.ok, true);
    eq(r.density, null, 'no level applies');
    eq(r.roundMm, 0.05);
    eq(`${r.goals.toeMm}/${r.goals.heelMm}/${r.goals.sideMm}/${r.goals.courtyardMm}`, '0.2/0.1/-0.02/0.3');
    six(r.zRawMm, 2.129129);
    six(r.gRawMm, 0.652338);
    six(r.xRawMm, 0.889129);
    eq(`${r.zMm}/${r.gMm}/${r.xMm}`, '2.15/0.65/0.9');
    // Y = (2.15 − 0.65)/2 = 0.75; C = 1.4
    eq(r.yMm, 0.75);
    eq(r.cMm, 1.4);
    eq(r.courtyard, null, 'the body is not known');
    // “Smin + CS”: G = 1.169042 − 0.2 − 0.482183 = 0.486859 → 0.50; Y = (2.15 − 0.50)/2 = 0.825; C = 1.325
    const i = calc(R0603, { family: 'own', toeMm: 0.2, heelMm: 0.1, sideMm: -0.02, courtyardMm: 0.3, convention: 'ipc' });
    six(i.gRawMm, 0.486859);
    eq(`${i.gMm}/${i.yMm}/${i.cMm}`, '0.5/0.825/1.325');
    // The level is ignored, and the hand-entered goals are ignored by the table families.
    eq(calc(R0603, { family: 'own', density: 'no such level', toeMm: 0.2, heelMm: 0.1, sideMm: -0.02, courtyardMm: 0.3 }).zMm, 2.15);
    eq(calc(R0603, { toeMm: 9, heelMm: 9, sideMm: 9, courtyardMm: 9 }).zMm, 2.45);
    // With the nominal chip goals the result is that of the chip family.
    const same = calc(R0603, { family: 'own', toeMm: 0.35, heelMm: 0, sideMm: 0, courtyardMm: 0.25 });
    eq(`${same.zMm}/${same.gMm}/${same.xMm}`, '2.45/0.85/0.95');
    // A negative toe goal is legitimate: Z = 1.5 − 0.6 + 0.229129 = 1.129129 → 1.15; the land ends inside the terminal.
    const neg = calc(R0603, { family: 'own', toeMm: -0.3, heelMm: 0, sideMm: 0, courtyardMm: 0.25 });
    six(neg.zRawMm, 1.129129);
    eq(neg.zMm, 1.15);
    eq(neg.yMm, 0.15, '(1.15 − 0.85)/2');
    eq(neg.fillets.toeAtLMaxMm, -0.275);
    eq(neg.fillets.toeAtLMinMm, -0.175);
    eq(neg.warnings.join(), 'lp_toeNeg');
  }],

  ['landpattern: rounding to the nearest step, and rounding switched off', () => {
    eq(roundTo(2.429129, 0.05), 2.45);
    eq(roundTo(0.686859, 0.05), 0.7);
    eq(roundTo(0.264012, 0.05), 0.25);
    eq(roundTo(6.915331, 0.05), 6.9);
    eq(roundTo(0.229844, 0.02), 0.22);
    eq(roundTo(0.229844, 0.05), 0.25);
    // A value already on the grid stays, without binary noise; a tie goes up.
    eq(roundTo(0.7, 0.05), 0.7);
    eq(roundTo(1.5, 0.02), 1.5);
    eq(roundTo(0.125, 0.05), 0.15);
    eq(roundTo(0.03, 0.02), 0.04);
    // Negative values (overlapping lands) round the same way; zero is never −0.
    eq(roundTo(-0.45, 0.05), -0.45);
    eq(roundTo(-0.4321, 0.05), -0.45);
    ok(Object.is(roundTo(-0.01, 0.05), 0), 'no negative zero');
    // No step, no rounding.
    eq(roundTo(1.2345, 0), 1.2345);
    eq(roundTo(1.2345, NaN), 1.2345);
    eq(roundTo(1.2345, -0.05), 1.2345);

    // Switched off: Z, G and X are the unrounded values, Y and C follow from them.
    const r = calc(R0603, { round: false });
    eq(r.rounded, false);
    eq(r.zMm, r.zRawMm);
    eq(r.gMm, r.gRawMm);
    eq(r.xMm, r.xRawMm);
    six(r.zMm, 2.429129);
    six(r.gMm, 0.852338);
    six(r.xMm, 0.929129);
    six(r.yMm, 0.788395);
    six(r.cMm, 1.6407335);
    // “Smin + CS” without rounding: G 0.686859, Y (2.429129 − 0.686859)/2 = 0.871135, C 1.557994.
    const i = calc(R0603, { round: false, convention: 'ipc' });
    six(i.gMm, 0.686859);
    six(i.yMm, 0.871135);
    six(i.cMm, 1.557994);
    // The unrounded values are reported in both cases.
    const on = calc(R0603);
    eq(on.zRawMm, r.zRawMm);
    eq(on.gRawMm, r.gRawMm);
    eq(on.xRawMm, r.xRawMm);
    six(on.yRawMm, r.yMm);
    six(on.cRawMm, r.cMm);
    // Each of Z, G, X is within half a step of its unrounded value.
    for (const part of [R0603, C0402, SOIC8, QFN32]) {
      for (const convention of CONVENTIONS) {
        const x = calc(part, { convention });
        for (const k of ['z', 'g', 'x']) {
          ok(Math.abs(x[`${k}Mm`] - x[`${k}RawMm`]) <= x.roundMm / 2 + 1e-9, `${part.family}/${convention} ${k}`);
          near(x[`${k}Mm`] / x.roundMm, Math.round(x[`${k}Mm`] / x.roundMm), 1e-9, `${part.family}/${convention} ${k} is a multiple of the step`);
        }
      }
    }
  }],

  ['landpattern: the fillet that results at the extreme parts, the courtyard and the pitch gap', () => {
    // 0603 with the defaults: Z 2.45, G 0.85, X 0.95.
    const d = calc(R0603);
    const f = d.fillets;
    eq(f.toeAtLMaxMm, 0.375, '(2.45 − 1.7)/2');
    eq(f.toeAtLMinMm, 0.475, '(2.45 − 1.5)/2');
    // With the centred range the heel at the smallest S is negative; there is no warning for the heel.
    eq(f.heelAtSMinMm, -0.075, '(0.7 − 0.85)/2');
    eq(f.heelAtSMaxMm, 0.325, '(1.5 − 0.85)/2, worst case');
    eq(f.sideAtWMaxMm, 0.025, '(0.95 − 0.9)/2');
    eq(f.sideAtWMinMm, 0.125, '(0.95 − 0.7)/2');
    eq(d.warnings.length, 0);
    // “Smin + CS” (G 0.70): the land ends at the heel of the longest terminal.
    const k = calc(R0603, { convention: 'ipc' });
    eq(k.fillets.heelAtSMinMm, 0, '(0.7 − 0.70)/2');
    eq(k.fillets.heelAtSMaxMm, 0.4, '(1.5 − 0.70)/2, worst case');
    eq(`${k.fillets.toeAtLMaxMm}/${k.fillets.sideAtWMaxMm}`, '0.375/0.025', 'toe and side do not depend on S');
    eq(k.warnings.length, 0);
    // SOIC-8 with the defaults: Z 6.90, G 3.00, X 0.60.
    const s = calc(SOIC8).fillets;
    eq(s.toeAtLMaxMm, 0.35, '(6.9 − 6.2)/2');
    eq(s.toeAtLMinMm, 0.55, '(6.9 − 5.8)/2');
    eq(s.heelAtSMinMm, 0.13, '(3.26 − 3.00)/2');
    eq(s.heelAtSMaxMm, 1.2, '(5.4 − 3.00)/2');
    eq(s.sideAtWMaxMm, 0.045, '(0.6 − 0.51)/2');
    eq(s.sideAtWMinMm, 0.145, '(0.6 − 0.31)/2');
    // “Smin + CS” (G 2.55): (3.26 − 2.55)/2 = 0.355 and (5.4 − 2.55)/2 = 1.425.
    const si = calc(SOIC8, { convention: 'ipc' }).fillets;
    eq(`${si.heelAtSMinMm}/${si.heelAtSMaxMm}`, '0.355/1.425');

    // Courtyard of a chip: (max(Z, L_max) + 2·cy) × (max(X, W_max) + 2·cy).
    const c = calc(R0603).courtyard;
    eq(c.lengthMm, 2.95, '2.45 + 2·0.25');
    eq(c.widthMm, 1.45, '0.95 + 2·0.25');
    const c4 = calc(C0402).courtyard;
    eq(c4.lengthMm, 1.8, '1.50 + 2·0.15');
    eq(c4.widthMm, 0.9, '0.60 + 2·0.15');
    // Least level: X = 0.7 − 0.1 + 0.229129 = 0.829129 → 0.85 is narrower than the body (0.9), so the body counts.
    const least = calc(R0603, { density: 'least' });
    eq(least.xMm, 0.85);
    eq(least.zMm, 2.05, '1.5 + 0.3 + 0.229129 = 2.029129');
    eq(least.courtyard.lengthMm, 2.25, '2.05 + 2·0.1');
    eq(least.courtyard.widthMm, 1.1, '0.9 + 2·0.1');
    for (const part of [SOIC8, QFN32]) eq(calc(part).courtyard, null, part.family);

    // Pitch: e − X.
    eq(calc(R0603).pitchGapMm, null, 'no pitch, no gap');
    eq(calc(R0603, { pitchMm: NaN }).pitchMm, null, 'an empty field is "not given"');
    eq(calc(R0603, { pitchMm: null }).pitchMm, null);
    eq(calc(SOIC8).pitchGapMm, 0.67);
    eq(calc(QFN32, { pitchMm: 0.65 }).pitchGapMm, 0.4);
  }],

  ['landpattern: checks — gap between the lands, pitch gap, negative toe and side fillets', () => {
    // Long terminals on the 0603: T 0.6–0.7 → S_min = 0.1, S_max,wc = 0.5, C_S = √(0.04 + 2·0.01) = 0.244949
    // S_max = 0.5 − ((0.5 − 0.1) − 0.244949)/2 = 0.422474; G_min = 0.422474 − √(0.06 + 0.0125) = 0.422474 − 0.269258 = 0.153216 → 0.15 < 0.2
    const small = calc(R0603, { tMinMm: 0.6, tMaxMm: 0.7 });
    eq(small.ok, true, 'a failed check is still a result');
    six(small.cSMm, 0.244949);
    six(small.sMaxMm, 0.422474);
    six(small.gRawMm, 0.153216);
    eq(small.gMm, 0.15);
    eq(small.gapStatus, 'small');
    eq(small.gapOk, false);
    eq(small.yMm, 1.15, '(2.45 − 0.15)/2');
    // The limit is an input: 0.15 mm passes exactly on the limit, and so does 0.
    eq(calc(R0603, { tMinMm: 0.6, tMaxMm: 0.7, gapMinMm: 0.15 }).gapStatus, 'ok');
    eq(calc(R0603, { tMinMm: 0.6, tMaxMm: 0.7, gapMinMm: 0 }).gapOk, true);
    eq(calc(R0603, { gapMinMm: 0.85 }).gapStatus, 'ok', 'G = 0.85 on a limit of 0.85');
    eq(calc(R0603, { gapMinMm: 0.86 }).gapStatus, 'small');
    // The convention decides for T 0.4–0.7 (S_min = 0.1, S_max,wc = 0.9, C_S = 0.469042):
    // “Smin + CS”: G_min = 0.569042 − 0.482183 = 0.086859 → 0.10 fails; centred: G_min = 0.734521 − 0.482183 = 0.252338 → 0.25 passes.
    const tight = calc(R0603, { tMinMm: 0.4, tMaxMm: 0.7, convention: 'ipc' });
    six(tight.gRawMm, 0.086859);
    eq(tight.gMm, 0.1);
    eq(tight.gapStatus, 'small');
    eq(tight.yMm, 1.175, '(2.45 − 0.10)/2');
    const centred = calc(R0603, { tMinMm: 0.4, tMaxMm: 0.7 });
    six(centred.gRawMm, 0.252338);
    eq(centred.gMm, 0.25);
    eq(centred.gapStatus, 'ok');

    // Lands that overlap: S 0.5–0.6 with the heel goal of the most level (0.45):
    // G_min = 0.6 − 0.9 − √(0.01 + 0.0125) = −0.3 − 0.15 = −0.45; Z = 5.8 + 1.1 + 0.415331 = 7.315331 → 7.30
    const none = calc(SOIC8, { density: 'most', sBy: 's', sMinMm: 0.5, sMaxMm: 0.6 });
    eq(none.ok, true);
    six(none.gRawMm, -0.45);
    eq(none.gMm, -0.45);
    eq(none.zMm, 7.3);
    eq(none.gapStatus, 'none');
    eq(none.gapOk, false);
    eq(none.yMm, 3.875, '(7.30 + 0.45)/2');
    eq(none.cMm, 3.425, '(7.30 − 0.45)/2');
    eq(none.fillets.heelAtSMinMm, 0.475, '(0.5 + 0.45)/2');
    eq(calc(SOIC8, { density: 'most', sBy: 's', sMinMm: 0.5, sMaxMm: 0.6, gapMinMm: 0 }).gapStatus, 'none', 'G ≤ 0 fails whatever the limit');

    // Pitch gap of the QFN (X = 0.25): 0.4 → 0.15 < 0.2; 0.45 → 0.2 passes; 0.25 and below → the lands touch.
    eq(calc(QFN32, { pitchMm: 0.4 }).pitchGapMm, 0.15);
    eq(calc(QFN32, { pitchMm: 0.4 }).pitchStatus, 'small');
    eq(calc(QFN32, { pitchMm: 0.4 }).warnings.join(), 'lp_pitchGap,lp_sideNeg');
    eq(calc(QFN32, { pitchMm: 0.45 }).pitchStatus, 'ok');
    eq(calc(QFN32, { pitchMm: 0.25 }).pitchStatus, 'none');
    eq(calc(QFN32, { pitchMm: 0.25 }).pitchGapMm, 0);
    eq(calc(QFN32, { pitchMm: 0.2 }).pitchGapMm, -0.05);
    eq(calc(QFN32, { pitchMm: 0.2 }).warnings.join(), 'lp_pitchOverlap,lp_sideNeg');
    eq(calc(QFN32, { pitchMm: 0.4, gapMinMm: 0.15 }).pitchStatus, 'ok', 'the same limit as for G');
    eq(calc(QFN32, { pitchMm: 0.4 }).gapOk, true, 'the pitch gap is a warning, not the verdict');

    // Gull-wing goals change at 0.625 mm of pitch: a hint when the family does not match the pitch.
    const tssop = { ...SOIC8, wMinMm: 0.19, wMaxMm: 0.3 };
    ok(!calc(tssop, { pitchMm: 0.65 }).warnings.includes('lp_famPitch'), 'gull at 0.65');
    ok(calc(tssop, { pitchMm: 0.625 }).warnings.includes('lp_famPitch'), 'gull at 0.625');
    ok(calc(tssop, { pitchMm: 0.5 }).warnings.includes('lp_famPitch'), 'gull at 0.5');
    ok(!calc(tssop, { family: 'gullf', pitchMm: 0.5 }).warnings.includes('lp_famPitch'), 'gullf at 0.5');
    ok(!calc(tssop, { family: 'gullf', pitchMm: 0.625 }).warnings.includes('lp_famPitch'), 'gullf at 0.625');
    ok(calc(tssop, { family: 'gullf', pitchMm: 0.65 }).warnings.includes('lp_famPitch'), 'gullf at 0.65');
    ok(!calc(tssop, { pitchMm: undefined }).warnings.includes('lp_famPitch'), 'no pitch, no hint');
    ok(!calc(QFN32, { pitchMm: 0.4 }).warnings.includes('lp_famPitch'), 'other families are not split by pitch');

    // Side fillet at the widest terminal: the least level of the chip gives (0.85 − 0.9)/2 = −0.025; nominal +0.025.
    const least = calc(R0603, { density: 'least' });
    eq(least.fillets.sideAtWMaxMm, -0.025);
    eq(least.warnings.join(), 'lp_sideNeg');
    eq(calc(R0603).warnings.join(), '');
    // A side fillet of exactly 0 is not negative: gullf nominal on the 0603 → X = 0.7 − 0.04 + 0.229129 = 0.889129 → 0.90.
    const flat = calc(R0603, { family: 'gullf' });
    eq(flat.fillets.sideAtWMaxMm, 0);
    eq(flat.warnings.join(), '');
  }],

  ['landpattern: invalid input is reported, not calculated', () => {
    eq(err(landPattern(undefined)), 'lp_missing');
    eq(err(landPattern(null)), 'lp_missing');
    eq(err(landPattern({})), 'lp_missing');
    for (const o of [{ family: 'sot' }, { family: undefined }, { family: 'toString' }, { density: 'huge' }, { density: undefined }, { density: 'toString' },
      { sBy: 'x' }, { convention: 'kicad' }]) {
      eq(err(calc(R0603, o)), 'lp_missing', JSON.stringify(o));
    }
    // Missing or impossible dimensions.
    for (const k of ['lMinMm', 'lMaxMm', 'tMinMm', 'tMaxMm', 'wMinMm', 'wMaxMm']) {
      for (const x of [undefined, null, NaN, 0, -1, Infinity, '1.5']) eq(err(calc(R0603, { [k]: x })), 'lp_missing', `${k} = ${x}`);
    }
    for (const k of ['sMinMm', 'sMaxMm']) {
      for (const x of [undefined, NaN, 0, -1]) eq(err(calc(R0603, { sBy: 's', sMinMm: 0.7, sMaxMm: 1.5, [k]: x })), 'lp_missing', `${k} = ${x}`);
    }
    // Tolerances and the smallest gap: zero is allowed, a negative or infinite value is not; left out, the default is used.
    for (const k of ['fabTolMm', 'placeTolMm', 'gapMinMm']) {
      for (const x of [-0.1, Infinity, '0.1']) eq(err(calc(R0603, { [k]: x })), 'lp_missing', `${k} = ${x}`);
      eq(calc(R0603, { [k]: 0 }).ok, true, `${k} = 0`);
      eq(calc(R0603, { [k]: undefined }).zMm, 2.45, `${k} left out`);
    }
    // F = P = 0: only the tolerance of the part is left. Z = 1.5 + 0.7 + 0.2 = 2.4: the largest part gets exactly the toe goal.
    const exact = calc(R0603, { fabTolMm: 0, placeTolMm: 0 });
    six(exact.zRawMm, 2.4);
    six((exact.zRawMm - 1.7) / 2, 0.35);
    // A pitch that is given must be positive.
    for (const x of [0, -1.27, Infinity, '1.27']) eq(err(calc(SOIC8, { pitchMm: x })), 'lp_missing', `pitch ${x}`);

    // A maximum below its minimum.
    eq(err(calc(R0603, { lMaxMm: 1.4 })), 'lp_order');
    eq(err(calc(R0603, { wMaxMm: 0.6 })), 'lp_order');
    eq(err(calc(R0603, { tMaxMm: 0.05 })), 'lp_order');
    eq(err(calc(R0603, { sBy: 's', sMinMm: 1.2, sMaxMm: 0.8 })), 'lp_order');
    // Minimum = maximum is a part without tolerance, not an error.
    const tight = calc(R0603, { lMaxMm: 1.5, wMaxMm: 0.7, tMaxMm: 0.1 });
    eq(tight.ok, true);
    eq(`${tight.cLMm}/${tight.cWMm}/${tight.cTMm}/${tight.cSMm}`, '0/0/0/0');

    // T too long for L: S_min = 1.5 − 2·0.75 = 0, and below.
    eq(err(calc(R0603, { tMaxMm: 0.75 })), 'lp_tLong');
    eq(err(calc(R0603, { tMaxMm: 0.9 })), 'lp_tLong');
    eq(calc(R0603, { tMaxMm: 0.74 }).ok, true);
    // S entered directly must be shorter than L.
    eq(err(calc(R0603, { sBy: 's', sMinMm: 1.5, sMaxMm: 1.6 })), 'lp_sLong');
    eq(err(calc(R0603, { sBy: 's', sMinMm: 0.7, sMaxMm: 1.7 })), 'lp_sLong');
    eq(calc(R0603, { sBy: 's', sMinMm: 0.7, sMaxMm: 1.69 }).ok, true);

    // Hand-entered goals: every one must be a number, the courtyard excess not negative.
    const own = { family: 'own', toeMm: 0.35, heelMm: 0, sideMm: 0, courtyardMm: 0.25 };
    eq(calc(R0603, own).ok, true);
    for (const k of ['toeMm', 'heelMm', 'sideMm', 'courtyardMm']) {
      for (const x of [undefined, null, NaN, Infinity, '0.1']) eq(err(calc(R0603, { ...own, [k]: x })), 'lp_own', `${k} = ${x}`);
    }
    eq(err(calc(R0603, { ...own, courtyardMm: -0.1 })), 'lp_own');
    eq(calc(R0603, { ...own, courtyardMm: 0 }).ok, true);

    // Goals that leave no land: Z ≤ 0, X ≤ 0, Y ≤ 0 (G beyond Z) or C ≤ 0 (the lands would cross).
    eq(err(calc(R0603, { ...own, toeMm: -1 })), 'lp_noLand', 'Z = 1.5 − 2 + 0.229 < 0');
    eq(err(calc(R0603, { ...own, sideMm: -0.5 })), 'lp_noLand', 'X = 0.7 − 1 + 0.229 < 0');
    eq(err(calc(R0603, { ...own, heelMm: -3 })), 'lp_noLand', 'G = 1.335 + 6 − 0.482 = 6.85 > Z');
    eq(err(calc(R0603, { ...own, heelMm: 3 })), 'lp_noLand', 'G = 1.335 − 6 − 0.482 = −5.15, beyond −Z');

    // Numbers that overflow are an error as well.
    eq(err(calc(R0603, { lMinMm: 1e300, lMaxMm: 1e300 })), 'lp_range');
    eq(err(calc(R0603, { wMinMm: 1e300, wMaxMm: 1e300 })), 'lp_range');
    eq(err(calc(R0603, { lMinMm: 1e300, lMaxMm: 1e300, round: false })), 'lp_range');
  }],

  ['landpattern: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 1e9, 1e30, 1e300, NaN, Infinity, -Infinity, undefined, null];
    const keys = ['lMinMm', 'lMaxMm', 'tMinMm', 'tMaxMm', 'sMinMm', 'sMaxMm', 'wMinMm', 'wMaxMm', 'pitchMm', 'fabTolMm', 'placeTolMm',
      'toeMm', 'heelMm', 'sideMm', 'courtyardMm', 'gapMinMm'];
    let good = 0;
    // S from L and T in both conventions, and S entered directly (where the convention is not used).
    const modes = [...CONVENTIONS.map((convention) => ({ sBy: 't', convention })), { sBy: 's' }];
    for (const family of FAMILY_KEYS) {
      for (const mode of modes) {
        for (const round of [true, false]) {
          const start = { ...SOIC8, family, ...mode, round, sMinMm: 3.3, sMaxMm: 5.4, toeMm: 0.3, heelMm: 0.2, sideMm: -0.02, courtyardMm: 0.25 };
          for (const k of keys) {
            for (const x of odd) {
              const r = landPattern({ ...start, [k]: x });
              const where = `${family}/${mode.sBy}/${mode.convention ?? '-'}/${round} ${k} = ${x}`;
              if (r.ok) {
                good++;
                ok(finiteAll(r), `${where}: a number is not finite`);
                ok(r.zMm > 0 && r.xMm > 0 && r.yMm > 0 && r.cMm > 0, `${where}: a land without size`);
                ok(['ok', 'small', 'none'].includes(r.gapStatus), `${where}: gap status`);
              } else {
                ok(Array.isArray(r.errors) && r.errors.length > 0 && r.errors.every((e) => typeof e === 'string'), `${where}: no error key`);
              }
            }
          }
        }
      }
    }
    ok(good > 300, `some of the odd values are still valid inputs (${good})`);
  }],

  ['landpattern page: defaults, examples and every option render steps whose numbers give the result', () => {
    const overlap = { fam: 'gull', den: 'most', lmin: 5.8, lmax: 6.2, sby: 's', smin: 0.5, smax: 0.6, wmin: 0.31, wmax: 0.51 };
    const sets = [
      {}, { scv: 'ipc' }, { rnd: 'no' }, { rnd: 'no', scv: 'ipc' }, { sby: 's' }, { sby: 's', smin: 0.8, smax: 1.2 }, { sby: 's', rnd: 'no' },
      { den: 'least' }, { den: 'most' }, { fam: 'chips' }, { fam: 'gull' }, { fam: 'gullf' }, { fam: 'qfn' }, { fam: 'qfn', den: 'least', rnd: 'no' },
      { fam: 'own' }, { fam: 'own', jt: 0.2, jh: 0.1, js: -0.02, cy: 0.3 }, { fam: 'own', jt: -0.3 }, { fam: 'own', js: -0.1, rnd: 'no' },
      { e: 1.2 }, { f: 0, p: 0 }, { f: 0.2, p: 0.1 }, { gmin: 0.5 }, { tmin: 0.4, tmax: 0.7 }, { tmin: 0.4, tmax: 0.7, scv: 'ipc' }, { tmin: 0.6, tmax: 0.7 },
      overlap, { ...overlap, rnd: 'no' },
      { lmin: 59, lmin_u: 'mil', lmax: 67, lmax_u: 'mil', tmin: 4, tmin_u: 'mil', tmax: 16, tmax_u: 'mil', wmin: 28, wmin_u: 'mil', wmax: 35, wmax_u: 'mil', f: 4, f_u: 'mil', p: 2, p_u: 'mil' },
      ...exampleSets,
      ...exampleSets.map((s) => ({ ...s, scv: 'ipc' })),
      ...exampleSets.map((s) => ({ ...s, rnd: 'no', den: 'most' })),
      ...exampleSets.map((s) => ({ ...s, rnd: 'no', den: 'least', scv: 'ipc' })),
      ...exampleSets.map((s) => ({ ...s, sby: 's', den: 'least' })),
      { ...EXAMPLES.qfn32, e: 0.4 }, { ...EXAMPLES.soic8, fam: 'gullf', e: 0.5 },
    ];
    const problems = [];
    let checked = 0;
    let skipped = 0;
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        const { r, html, steps } = show(set);
        if (!r.ok) { problems.push(`${where}: ${r.errors.join()}`); continue; }
        if (/NaN|undefined|Infinity/.test(visible(html))) problems.push(`${where}: NaN/undefined in the result`);
        if (/\{[a-zA-Z]+\}/.test(visible(html))) problems.push(`${where}: an unfilled placeholder`);
        if (!html.includes('class="block steps"') || !html.includes('class="refs"')) problems.push(`${where}: no steps or sources`);
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (steps.length < 11) problems.push(`${where}: only ${steps.length} steps`);
        for (const s of steps) {
          if (!s.num || !s.res) { problems.push(`${where}: step ${s.label} has no numbers`); continue; }
          let calcd;
          let shown;
          try { calcd = evaluate(s.num); shown = evaluate(s.res); } catch { skipped++; continue; }
          checked++;
          // Tighter than the general check: 0.5 %, and no power of ten apart.
          if (!agrees(calcd, shown, 0.005) || (shown !== 0 && Math.abs(calcd / shown - 1) > 0.005)) problems.push(`${where}: ${s.num} → ${calcd}, shown ${s.res}`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    eq(skipped, 0, 'every step can be evaluated');
    ok(checked > 1000, `expected the steps to be evaluated, got ${checked}`);
  }],

  ['landpattern page: headline values, messages, units and examples', () => inMetric(() => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults are the 0603 example with the centred S range: land 0.95 × 0.80 mm, centres 1.65 mm apart.
      const d = show();
      eq(d.r.ok, true);
      eq(d.r.convention, 'center');
      eq(`${d.r.xMm}/${d.r.yMm}/${d.r.cMm}`, '0.95/0.8/1.65');
      ok(/hero-value">0\.95 × 0\.8 <span class="u">mm<\/span>/.test(d.html), 'land size as the first hero');
      ok(/hero-value">1\.65 <span class="u">mm<\/span>/.test(d.html), 'centre spacing as the second hero');
      ok(d.html.includes('land centres at ±0.825 mm'), 'half the centre spacing');
      ok(d.html.includes('class="msg ok"') && !d.html.includes('class="msg error"') && !d.html.includes('class="msg warn"'), 'pass message only');
      // Rounded and unrounded values, goals, courtyard, fillets at the extreme parts.
      for (const want of ['2.45 mm · unrounded 2.4291 mm', '0.85 mm · unrounded 0.85234 mm', '0.95 mm · unrounded 0.92913 mm', '0.8 mm · unrounded 0.7884 mm',
        '0.35 / 0 / 0 mm · Chip, 0603 (1608) and larger, Nominal (B)', '2.95 × 1.45 mm', '0.7 … 1.335 mm · worst-case largest 1.5 mm',
        '0.375 … 0.475 mm', '−0.075 … 0.325 mm', '0.025 … 0.125 mm']) {
        ok(visible(d.html).includes(want), `the result shows "${want}"`);
      }
      ok(!d.html.includes('e − X'), 'no pitch row without a pitch');
      // Rounding off: the values are the unrounded ones and say so.
      const raw = show({ rnd: 'no' });
      ok(visible(raw.html).includes('2.4291 mm · not rounded') && !visible(raw.html).includes('Round-off step'), 'not rounded');
      // “Smin + CS”: 0.95 × 0.875 at ±0.7875, the gap 0.70.
      const k = show({ scv: 'ipc' });
      eq(`${k.r.convention}/${k.r.xMm}/${k.r.yMm}/${k.r.cMm}/${k.r.gMm}`, 'ipc/0.95/0.875/1.575/0.7');
      ok(/hero-value">0\.95 × 0\.875 <span/.test(k.html) && k.html.includes('land centres at ±0.7875 mm'), 'Smin + CS');
      for (const want of ['0.7 mm · unrounded 0.68686 mm', '0.875 mm · unrounded 0.87113 mm', '0.7 … 1.169 mm · worst-case largest 1.5 mm', '0 … 0.4 mm']) {
        ok(visible(k.html).includes(want), `Smin + CS shows "${want}"`);
      }
      // The land position typed into the CAD tool keeps every digit: C/2 = 4.875/2 = 2.4375.
      ok(visible(show(EXAMPLES.qfn32).html).includes('land centres at ±2.4375 mm'), 'half the centre spacing, unrounded');
      // The steps carry the numbers of the hand check to six decimals, and the rounding as a whole number of steps.
      const step = (out, label) => out.steps.find((s) => s.label === label);
      for (const [label, res] of [['lp_sStol', '0.469042 mm'], ['lp_sSmax', '1.334521 mm'], ['lp_rZ', '2.429129 mm'], ['lp_rG', '0.852338 mm'], ['lp_rX', '0.929129 mm'],
        ['lp_sZr', '2.45 mm'], ['lp_sGr', '0.85 mm'], ['lp_sXr', '0.95 mm'], ['lp_sY', '0.8 mm'], ['lp_sC', '1.65 mm']]) {
        eq(step(d, label).res, `\\text{${res}}`, label);
      }
      eq(step(d, 'lp_sZr').num, '\\text{0.05 mm} \\cdot 49', '2.429129 / 0.05 = 48.583 → 49');
      eq(step(d, 'lp_sGr').num, '\\text{0.05 mm} \\cdot 17', '0.852338 / 0.05 = 17.047 → 17');
      ok(step(d, 'lp_sZr').sym.endsWith('[\\text{48.583}]') && step(d, 'lp_sGr').sym.endsWith('[\\text{17.047}]') && step(d, 'lp_sXr').sym.endsWith('[\\text{18.583}]'), 'quotients');
      eq(step(d, 'lp_sSmax').note, 'lp_stepCenter', 'the centred range is explained');
      eq(step(show(EXAMPLES.c0402), 'lp_sGr').num, '\\text{0.02 mm} \\cdot 16', '0402: 0.329844 / 0.02 = 16.49 → 16');
      eq(step(k, 'lp_sSmax').res, '\\text{1.169042 mm}');
      eq(step(k, 'lp_rG').res, '\\text{0.686859 mm}');
      eq(step(k, 'lp_sGr').num, '\\text{0.05 mm} \\cdot 14', '0.686859 / 0.05 = 13.737 → 14');
      eq(step(show({ ...EXAMPLES.c0402, scv: 'ipc' }), 'lp_sGr').num, '\\text{0.02 mm} \\cdot 11', '0402: 0.229844 / 0.02 = 11.49 → 11');
      ok(!step(raw, 'lp_sZr') && step(raw, 'lp_sY').sym.includes('Z_{max} − G_{min}'), 'no rounding steps when it is switched off');
      // A negative goal goes into the equation in parentheses, with a real minus sign.
      ok(step(show(EXAMPLES.qfn32), 'lp_rX').num.includes('2 \\cdot (\\text{−0.04 mm})'), 'negative side goal');
      // Readers who prefer mil get the headline in mil and the mm value beside it.
      try {
        setPref('units', 'imperial');
        const imp = show();
        ok(/hero-value">37\.4 × 31\.5 <span class="u">mil<\/span>/.test(imp.html) && imp.html.includes('0.95 mm × 0.8 mm'), 'imperial hero');
        ok(imp.svg.includes('>Z = 96.5 mil<') && visible(imp.html).includes('96.46 mil · 2.45 mm · unrounded 2.4291 mm'), 'imperial drawing and row');
        eq(step(imp, 'lp_sZr').res, '\\text{2.45 mm}', 'the steps stay in mm');
      } finally {
        setPref('units', 'metric');
      }
      // Turkish numbers carry a decimal comma.
      setLang('tr');
      ok(/hero-value">0,95 × 0,8 <span class="u">mm<\/span>/.test(show().html), 'Turkish hero');
      ok(visible(show().html).includes('2,45 mm · yuvarlanmamış 2,4291 mm'), 'Turkish row');
      setLang('en');

      // The gap between the lands is the verdict: T 0.6–0.7 leaves G = 0.15 mm.
      const small = show({ tmin: 0.6, tmax: 0.7 });
      eq(small.r.gMm, 0.15);
      eq(small.r.gapStatus, 'small');
      ok(small.html.includes('class="msg error"') && small.html.includes('below the smallest allowed gap') && small.html.includes('recommended in the datasheet'), 'gap message');
      ok(!small.html.includes('class="msg ok"') && small.html.includes('class="fail"'), 'fail, and no pass message');
      const none = show({ fam: 'gull', den: 'most', lmin: 5.8, lmax: 6.2, sby: 's', smin: 0.5, smax: 0.6, wmin: 0.31, wmax: 0.51 });
      eq(none.r.gapStatus, 'none');
      ok(none.html.includes('touch or overlap') && none.html.includes('−0.45 mm'), 'overlap message with a real minus sign');
      ok(show({ gmin: 0.85 }).html.includes('class="msg ok"') && show({ gmin: 0.9 }).html.includes('class="msg error"'), 'the limit is an input');
      // The convention can decide the verdict: T 0.4–0.7 passes with the centred range (G 0.25) and fails with “Smin + CS” (G 0.10).
      eq(`${show({ tmin: 0.4, tmax: 0.7 }).r.gapStatus}/${show({ tmin: 0.4, tmax: 0.7, scv: 'ipc' }).r.gapStatus}`, 'ok/small');
      // Warnings.
      const fine = show({ ...EXAMPLES.qfn32, e: 0.4 });
      ok(fine.html.includes('class="msg warn"') && fine.html.includes('commonly narrowed') && fine.html.includes('e − X = 0.15 mm'), 'pitch gap warning');
      ok(fine.html.includes('class="msg ok"'), 'the pitch gap does not change the verdict');
      ok(show({ ...EXAMPLES.qfn32, e: 0.2 }).html.includes('neighbouring lands touch'), 'lands that touch');
      ok(show(EXAMPLES.qfn32).html.includes('narrower than the terminal'), 'negative side fillet');
      ok(show({ fam: 'own', jt: -0.3 }).html.includes('no toe fillet forms'), 'negative toe fillet');
      ok(show({ ...EXAMPLES.soic8, e: 0.5 }).html.includes('fine-pitch goals apply at 0.625 mm'), 'family and pitch');
      ok(visible(show(EXAMPLES.soic8).html).includes('0.67 mm'), 'pitch gap row');
      ok(!show(EXAMPLES.soic8).html.includes('class="msg warn"'), 'the SOIC example has no warning');

      // Engine errors reach the page as messages, with the generic drawing.
      for (const [set, text] of [[{ lmin: '' }, 'must be greater than zero'], [{ lmax: 1 }, 'cannot be smaller than its minimum'], [{ tmax: 0.8 }, 'too long for the overall length'],
        [{ sby: 's', smax: 1.7 }, 'must be smaller than the overall length'], [{ fam: 'own', jt: '' }, 'goals must be numbers'], [{ fam: 'own', js: -0.5 }, 'leave no land'],
        [{ lmin: 1e300, lmax: 1e300 }, 'number range']]) {
        const wrong = show(set);
        eq(wrong.r.ok, false, JSON.stringify(set));
        ok(wrong.html.includes('class="msg error"') && wrong.html.includes(text), `${JSON.stringify(set)}: ${text}`);
        ok(wrong.svg.includes('<svg') && !wrong.svg.includes('class="val"'), `${JSON.stringify(set)}: drawing with symbols`);
        ok(!wrong.html.includes('class="block steps"') && !wrong.html.includes('class="block origin"'), 'no steps for an error');
      }

      // Units: 59.0551 mil is 1.5 mm; every length field offers mm and mil.
      near(show({ lmin: 59.0551, lmin_u: 'mil' }).r.lMinMm, 1.5, 1e-6);
      near(show({ f: 4, f_u: 'mil' }).r.fabTolMm, 0.1016, 1e-9);
      ok(fields.filter((f) => f.type === 'number').every((f) => f.units.join() === 'mm,mil' && f.pref === 'length'), 'mm with a mil alternative');

      // The field keys are fixed: lessons link to them.
      eq(fields.map((f) => f.key).join(), 'ex,fam,den,lmin,lmax,sby,tmin,tmax,smin,smax,wmin,wmax,e,f,p,scv,rnd,jt,jh,js,cy,gmin');
      const values = (key) => field(key).options.map((o) => o.value).join();
      eq(values('ex'), 'none,r0603,c0402,soic8,qfn32');
      eq(values('fam'), FAMILY_KEYS.join());
      eq(values('den'), DENSITIES.join());
      eq(values('sby'), 't,s');
      eq(values('scv'), CONVENTIONS.join(), 'the default first');
      eq(values('scv'), 'center,ipc');
      eq(values('rnd'), 'yes,no');
      const def = Object.fromEntries(fields.map((f) => [f.key, f.default]));
      eq(`${def.ex}/${def.fam}/${def.den}/${def.sby}/${def.scv}/${def.rnd}`, 'none/chip/nominal/t/center/yes');
      eq(`${def.f}/${def.p}/${def.gmin}/${def.e}`, '0.1/0.05/0.2/', 'F, P, the smallest gap; no pitch');
      eq(`${def.jt}/${def.jh}/${def.js}/${def.cy}`, '0.35/0/0/0.25', 'hand-entered goals start from the nominal chip');
      // The defaults are the 0603 example.
      for (const [k, val] of Object.entries(EXAMPLES.r0603)) eq(String(def[k]), String(val), `default of ${k}`);
      // Hidden fields: T or S, the convention only with T, the goals only when entered by hand, no level then.
      const shown = (key, v) => !field(key).show || field(key).show(v);
      eq(['tmin', 'tmax', 'scv'].map((k) => `${shown(k, { sby: 't' })}${shown(k, { sby: 's' })}`).join(), 'truefalse,truefalse,truefalse');
      eq(['smin', 'smax'].map((k) => `${shown(k, { sby: 't' })}${shown(k, { sby: 's' })}`).join(), 'falsetrue,falsetrue');
      eq(['jt', 'jh', 'js', 'cy'].map((k) => `${shown(k, { fam: 'own' })}${shown(k, { fam: 'chip' })}`).join(), 'truefalse,truefalse,truefalse,truefalse');
      eq(`${shown('den', { fam: 'own' })}${shown('den', { fam: 'gull' })}`, 'falsetrue');
      const ownSection = page.sections.find((s) => s.fields.some((f) => f.key === 'jt'));
      eq(`${ownSection.show({ fam: 'own' })}${ownSection.show({ fam: 'qfn' })}`, 'truefalse');
      // Negative goals can be typed; tolerances may be zero; the pitch is optional.
      eq(['jt', 'jh', 'js'].map((k) => field(k).valid).join(), 'any,any,any');
      eq(['cy', 'f', 'p', 'gmin'].map((k) => field(k).valid).join(), 'nonneg,nonneg,nonneg,nonneg');
      eq(field('e').optional, true);

      // Examples: the values of the brief, S derived from L and T, and the other choices left alone.
      const want = {
        r0603: { fam: 'chip', lmin: 1.5, lmax: 1.7, tmin: 0.1, tmax: 0.4, wmin: 0.7, wmax: 0.9, e: '', smin: 0.7, smax: 1.5 },
        c0402: { fam: 'chips', lmin: 0.95, lmax: 1.05, tmin: 0.15, tmax: 0.35, wmin: 0.45, wmax: 0.55, e: '', smin: 0.25, smax: 0.75 },
        soic8: { fam: 'gull', lmin: 5.8, lmax: 6.2, tmin: 0.4, tmax: 1.27, wmin: 0.31, wmax: 0.51, e: 1.27, smin: 3.26, smax: 5.4 },
        qfn32: { fam: 'qfn', lmin: 4.9, lmax: 5.1, tmin: 0.3, tmax: 0.5, wmin: 0.18, wmax: 0.3, e: 0.5, smin: 3.9, smax: 4.5 },
      };
      eq(EXAMPLES.none, undefined);
      for (const [name, part] of Object.entries(want)) {
        const set = EXAMPLES[name];
        eq(JSON.stringify(Object.keys(set).sort()), JSON.stringify([...Object.keys(part), 'sby'].sort()), `${name}: fields set`);
        for (const [k, val] of Object.entries(part)) eq(set[k], val, `${name}.${k}`);
        eq(set.sby, 't', `${name}: S from L and T`);
        for (const k of Object.keys(set)) ok(field(k), `${name}: ${k} is a field`);
      }
      const land = (set) => { const { r } = show(set); return `${r.xMm} × ${r.yMm} @ ${r.cMm}`; };
      // With the defaults (centred S range) …
      eq(land(EXAMPLES.r0603), '0.95 × 0.8 @ 1.65', 'KiCad’s R_0603_1608Metric');
      eq(land(EXAMPLES.c0402), '0.6 × 0.59 @ 0.91');
      eq(land(EXAMPLES.soic8), '0.6 × 1.95 @ 4.95', 'KiCad’s SOIC-8');
      eq(land(EXAMPLES.qfn32), '0.25 × 0.875 @ 4.875');
      // … and with “Smin + CS”.
      const ipc = (set) => land({ ...set, scv: 'ipc' });
      eq(ipc(EXAMPLES.r0603), '0.95 × 0.875 @ 1.575');
      eq(ipc(EXAMPLES.c0402), '0.6 × 0.64 @ 0.86');
      eq(ipc(EXAMPLES.soic8), '0.6 × 2.175 @ 4.725');
      eq(ipc(EXAMPLES.qfn32), '0.25 × 0.925 @ 4.825');
      // Every example passes its own check with the default limit, in both conventions.
      for (const [name, set] of Object.entries(EXAMPLES)) {
        if (set) for (const scv of CONVENTIONS) eq(show({ ...set, scv }).r.gapOk, true, `${name}/${scv}`);
      }
      // An example leaves the convention, the level, the tolerances, the rounding and the limit as they are.
      for (const set of exampleSets) ok(!['scv', 'den', 'f', 'p', 'rnd', 'gmin'].some((k) => k in set), 'the other choices are left alone');
      // Entered directly, the S fields of an example hold the worst-case range of the same part: G = 1.5 − 0.807775 → 0.70.
      eq(show({ ...EXAMPLES.r0603, sby: 's' }).r.gMm, 0.7);
      // Fillet goals by hand start from the nominal chip: the same land as the default.
      eq(land({ fam: 'own' }), '0.95 × 0.8 @ 1.65');
    } finally {
      setLang(before);
    }
  })],

  ['landpattern page: one origin box after the steps, the sources and the notes, in TR and EN', () => {
    const sets = [{}, { scv: 'ipc' }, { sby: 's' }, { rnd: 'no' }, { fam: 'own' }, { tmin: 0.4, tmax: 0.7 }, { tmin: 0.6, tmax: 0.7 }, ...exampleSets];
    const text = (html) => html.replace(/<math>[\s\S]*?<\/math>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        const { html } = show(set);
        const boxes = [...html.matchAll(/<details class="block origin">([\s\S]*?)<\/details>/g)];
        eq(boxes.length, 1, `${where}: origin boxes`);
        ok(html.indexOf('<details class="block origin">') > html.indexOf('class="block steps"'), `${where}: after the steps`);
        const body = boxes[0][1];
        ok((body.match(/<p>/g) ?? []).length >= 2, `${where}: paragraphs`);
        ok((body.match(/<div class="origin-eq">/g) ?? []).length >= 1, `${where}: a formula line`);
        const words = text(body).split(' ').length;
        ok(words >= 35 && words <= 260, `${where}: ${words} words`);
        // The method and the source of the equations and goals, by name.
        ok(body.includes('IPC-7351B, Generic Requirements for Surface Mount Design and Land Pattern Standard'), `${where}: the standard`);
        ok(body.includes('ipc_pad_size_calculators.py, ipc_definitions.yaml, ipc7351B_smd_two_terminal_chip.yaml'), `${where}: the generator files`);
        // The steps cite the same sources.
        const stepsBlock = html.split('class="block steps"')[1].split('</details>')[0];
        ok(stepsBlock.includes('class="refs"') && stepsBlock.includes('IPC-7351B') && stepsBlock.includes('ipc_definitions.yaml'), `${where}: sources of the steps`);
        // The notes: datasheet first, what is not covered, process values, where the table comes from, what the defaults reproduce.
        const notes = lang === 'tr'
          ? ['önerilen bir pad deseni varsa o önceliklidir', 'BGA', 'termal padler kapsam dışındadır', 'dizgi firmanıza sorun', 'karşılaştırılmamıştır',
            'R_0603_1608Metric (0,80 × 0,95 mm; uzunluk Y × genişlik X, merkezler ±0,825 mm’de)', 'SOIC-8_3.9x4.9mm_P1.27mm (1,95 × 0,60 mm, ±2,475 mm’de)']
          : ['recommended in the datasheet of the part takes priority', 'BGAs', 'thermal pads are not covered', 'ask your fabricator and your assembler', 'has not been compared with the text of IPC-7351B',
            'R_0603_1608Metric (0.80 × 0.95 mm, length Y × width X, centres at ±0.825 mm)', 'SOIC-8_3.9x4.9mm_P1.27mm (1.95 × 0.60 mm at ±2.475 mm)'];
        for (const n of notes) ok(html.includes(n), `${where}: note "${n}"`);
        eq((html.split('<h2>')[html.split('<h2>').length - 1].match(/<p class="note">/g) ?? []).length, 5, `${where}: five notes in the last block`);
      }
    });
    // The English sources are the strings of the brief.
    eq(page.strings.en.lp_ref1, 'IPC-7351B, Generic Requirements for Surface Mount Design and Land Pattern Standard (the method)');
    eq(page.strings.en.lp_ref2, 'KiCad footprint generator: ipc_pad_size_calculators.py, ipc_definitions.yaml, ipc7351B_smd_two_terminal_chip.yaml (equations and fillet goals as used for the KiCad library)');
    // The default option follows KiCad and says so; the info text tells what to expect from each choice.
    eq(field('scv').info, 'lp_scvInfo');
    eq(field('scv').options.map((o) => o.label).join(), 'lp_scvCenter,lp_scvIpc');
    eq(page.strings.tr.lp_scvCenter, 'Ortalanmış (KiCad kütüphanesi)');
    eq(page.strings.en.lp_scvCenter, 'Centred (KiCad library)');
    const info = { tr: page.strings.tr.lp_scvInfo, en: page.strings.en.lp_scvInfo };
    ok(info.en.includes('KiCad’s footprint generator') && info.tr.includes('KiCad’in footprint üreteci'), 'the info text names KiCad’s generator');
    ok(info.en.includes('reproduces the footprints of the KiCad library') && info.tr.includes('KiCad kütüphanesindeki footprint’lerle aynı çıkar'), 'centred: the library footprints');
    ok(info.en.includes('the lands reach the inner end of the longest terminal, that is, longer lands and a smaller gap')
      && info.tr.includes('padler en uzun ucun iç kenarına kadar uzanır, yani padler uzar ve aradaki aralık küçülür'), 'Smin + CS: longer lands, smaller gap');
  }],

  ['landpattern page: with the default settings the result is the KiCad library footprint the notes name', () => inMetric(() => {
    // The sentence of the notes block (lp_n5) names two footprints of the KiCad library with their land size and position.
    // Both are recomputed here from the page as it loads, so the sentence cannot go stale:
    //   defaults                      → R_0603_1608Metric          0.80 × 0.95 mm lands at ±0.825 mm
    //   example soic8, other defaults → SOIC-8_3.9x4.9mm_P1.27mm   1.95 × 0.60 mm lands at ±2.475 mm
    // (land length Y × land width X, as KiCad writes the pad size of a horizontal part; position = C / 2.)
    const claims = [
      ['R_0603_1608Metric', {}, '0.80', '0.95', '0.825'],
      ['SOIC-8_3.9x4.9mm_P1.27mm', EXAMPLES.soic8, '1.95', '0.60', '2.475'],
    ];
    // "Default settings" are what the form shows when it loads: centred S range, nominal level, F 0.1, P 0.05, rounding on.
    const def = Object.fromEntries(fields.map((f) => [f.key, f.default]));
    eq(`${def.fam}/${def.den}/${def.sby}/${def.scv}/${def.rnd}/${def.f}/${def.p}`, 'chip/nominal/t/center/yes/0.1/0.05');
    eq(`${def.lmin}/${def.lmax}/${def.tmin}/${def.tmax}/${def.wmin}/${def.wmax}`, '1.5/1.7/0.1/0.4/0.7/0.9', 'the default part is the 0603 example');
    for (const k of ['scv', 'den', 'f', 'p', 'rnd']) ok(!(k in EXAMPLES.soic8), `the SOIC-8 example keeps the default ${k}`);
    inBothLanguages((lang) => {
      const note = page.strings[lang].lp_n5;
      const comma = (s) => (lang === 'tr' ? s.replace('.', ',') : s);
      const num = (s) => Number(s.replace(',', '.'));
      for (const [name, set, y, x, half] of claims) {
        const where = `${lang} ${name}`;
        const { r, html } = show(set);
        eq(r.ok, true, where);
        // The result of the page, to the digits the sentence prints.
        eq(`${r.yMm.toFixed(2)} × ${r.xMm.toFixed(2)} @ ±${(r.cMm / 2).toFixed(3)}`, `${y} × ${x} @ ±${half}`, where);
        eq(r.yMm, Number(y), `${where}: land length, exactly`);
        eq(r.xMm, Number(x), `${where}: land width, exactly`);
        eq(r.cMm / 2, Number(half), `${where}: land position, exactly`);
        // The sentence: the name, then "(Y × X mm …, ±C/2 mm …)", read back as numbers.
        const at = note.indexOf(`${name} (`);
        ok(at >= 0, `${where}: named in the note`);
        const m = /^\(([\d.,]+) × ([\d.,]+) mm[^()±]*±([\d.,]+) mm[^()]*\)/.exec(note.slice(at + name.length + 1));
        ok(m, `${where}: the note gives size and position`);
        eq(`${m[1]} × ${m[2]} @ ±${m[3]}`, `${comma(y)} × ${comma(x)} @ ±${comma(half)}`, `${where}: the digits of the note`);
        eq(`${num(m[1])}/${num(m[2])}/${num(m[3])}`, `${r.yMm}/${r.xMm}/${r.cMm / 2}`, `${where}: the note against the result`);
        // The sentence is on the page, whatever is calculated.
        ok(html.includes(note), `${where}: the note is shown`);
        // The headline of the page says the same: land X × Y, centres at ±C/2.
        const heroes = [...html.matchAll(/class="hero-(?:value|sub)">([\s\S]*?)<\/div>/g)].map((h) => h[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim());
        ok(heroes.some((h) => h.startsWith(`${comma(String(r.xMm))} × ${comma(String(r.yMm))} mm`)), `${where}: land size in the headline (${heroes.join(' | ')})`);
        ok(heroes.some((h) => h.includes(`±${comma(String(r.cMm / 2))} mm`)), `${where}: land position in the headline`);
      }
      // No other footprint is claimed.
      eq((note.match(/\(/g) ?? []).length, 2, `${lang}: two footprints`);
      ok(/varsayılan ayarlarla|default settings/i.test(note), `${lang}: the sentence is about the default settings`);
    });
    // With “Smin + CS” the same parts give other lands: the claim holds for the default convention only.
    eq(show({ scv: 'ipc' }).r.yMm, 0.875);
    eq(show({ ...EXAMPLES.soic8, scv: 'ipc' }).r.yMm, 2.175);
  })],

  ['landpattern page: diagrams are to scale and stay clean for failing, extreme or invalid inputs', () => inMetric(() => {
    const overlap = { fam: 'gull', den: 'most', lmin: 5.8, lmax: 6.2, sby: 's', smin: 0.5, smax: 0.6, wmin: 0.31, wmax: 0.51 };
    const sets = [
      {}, { scv: 'ipc' }, { rnd: 'no' }, { sby: 's' }, { den: 'least' }, { den: 'most' }, { fam: 'chips' }, { fam: 'gull' }, { fam: 'gullf' }, { fam: 'qfn' }, { fam: 'own' },
      ...exampleSets, ...exampleSets.map((s) => ({ ...s, scv: 'ipc' })), { tmin: 0.4, tmax: 0.7 }, { tmin: 0.6, tmax: 0.7 }, overlap, { fam: 'own', jt: -0.3 }, { fam: 'own', jt: -0.5, js: -0.3 }, { fam: 'own', jh: 0.6 }, { fam: 'own', jt: 50, js: 50 },
      { lmin: 1000, lmax: 1001, tmin: 1, tmax: 2 }, { lmin: 1e6, lmax: 1e6, tmin: 1, tmax: 1, wmin: 1e-3, wmax: 1e-3 }, { wmin: 500, wmax: 600 }, { wmin: 1e6, wmax: 1e6 },
      { lmin: 1e-3, lmax: 2e-3, tmin: 1e-4, tmax: 2e-4, wmin: 1e-3, wmax: 1e-3, f: 0, p: 0, rnd: 'no' }, { f: 1e4, p: 1e4 }, { f: 0, p: 0 }, { e: 0.1 }, { gmin: 1e9 },
      { lmin: 1.5, lmax: 1.5, tmin: 0.7499, tmax: 0.7499, rnd: 'no' }, { lmin: 1e150, lmax: 1e150, wmin: 1e-150, wmax: 1e-150, tmin: 1e149, tmax: 1e149, rnd: 'no' },
      // Invalid input: the drawing falls back to symbols.
      { lmin: '' }, { lmin: 0 }, { lmax: 1 }, { tmax: 5 }, { wmin: -1 }, { sby: 's', smin: '', smax: '' }, { sby: 's', smax: 9 }, { fam: 'own', jt: '' }, { fam: 'own', jt: -9 },
      { fam: 'qfn', lmin: '' }, { fam: 'gull', wmax: 0 }, { fam: 'chips', tmin: 9 }, { lmin: 1e300, lmax: 1e300 }, { lmin: '', lmax: '', tmin: '', tmax: '', wmin: '', wmax: '' },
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
        if (!out.svg.includes(`aria-label="${page.strings[lang].lp_dgAria}"`)) problems.push(`${lang} ${id}: aria-label`);
        if (landRects(out.svg).length !== 2) problems.push(`${lang} ${id}: two lands`);
        // Live values only with a result; every dimension is named either way.
        if (out.r.ok !== out.svg.includes('class="val"')) problems.push(`${lang} ${id}: live values do not follow the result`);
        for (const sym of ['Z', 'G', 'C', 'X', 'Y']) {
          if (!new RegExp(`>(?:[^<]*· )?${sym}(?: = [^<]+)?<`).test(out.svg)) problems.push(`${lang} ${id}: ${sym} is not dimensioned`);
        }
        if (out.r.ok && out.svg.includes('class="badt"') === out.r.gapOk) problems.push(`${lang} ${id}: the colour of G does not follow the check`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);

    const before = getLang();
    try {
      // The dimensions carry the values of the result.
      setLang('en');
      const d = show();
      for (const label of ['Z = 2.45 mm', 'G = 0.85 mm', 'C = 1.65 mm', 'X = 0.95 mm', 'Y = 0.8 mm']) ok(d.svg.includes(`>${label}<`), label);
      setLang('tr');
      for (const label of ['Z = 2,45 mm', 'G = 0,85 mm', 'C = 1,65 mm', 'X = 0,95 mm', 'Y = 0,8 mm']) ok(show().svg.includes(`>${label}<`), label);
      setLang('en');
      // To scale: the default lands are 0.80 long and 0.95 wide, 0.85 apart, 2.45 over all (drawn to 0.1 px).
      const [a, b] = landRects(d.svg);
      const scale = (b[0] + b[2] - a[0]) / 2.45;
      near(a[2] / scale, 0.8, 0.01, 'Y');
      near(a[3] / scale, 0.95, 0.01, 'X');
      near((b[0] - (a[0] + a[2])) / scale, 0.85, 0.01, 'G');
      near(b[2], a[2], 1e-9, 'both lands have the same length');
      near((a[0] + b[0] + b[2]) / 2, 190, 1e-3, 'the pattern is centred');
      eq(a[1], b[1], 'the lands are on one line');
      // A longer land draws longer: “Smin + CS” lengthens the lands (0.875) and closes the gap (0.70).
      const ipc = show({ scv: 'ipc' });
      for (const label of ['Z = 2.45 mm', 'G = 0.7 mm', 'C = 1.575 mm', 'X = 0.95 mm', 'Y = 0.875 mm']) ok(ipc.svg.includes(`>${label}<`), `Smin + CS: ${label}`);
      const [ka, kb] = landRects(ipc.svg);
      near(ka[2] / a[2], 0.875 / 0.8, 0.01);
      near((kb[0] - (ka[0] + ka[2])) / (b[0] - (a[0] + a[2])), 0.7 / 0.85, 0.01);
      // A chip shows its body, a no-lead part its body edges, a leaded part its feet only.
      ok(d.svg.includes('body (nominal)') && !d.svg.includes('body edge'), 'chip');
      ok(show(EXAMPLES.qfn32).svg.includes('body edge (nominal)'), 'QFN');
      ok(!show(EXAMPLES.soic8).svg.includes('body'), 'SOIC');
      eq((show(EXAMPLES.soic8).svg.match(/class="soft faded"/g) ?? []).length, 2, 'two terminals');
      // Overlapping lands are said in words, with the negative gap.
      const o = show(overlap);
      ok(o.svg.includes('the lands overlap · G = −0.45 mm') && o.svg.includes('class="badt"'), 'overlap');
      // Without a result the drawing shows the example of the chosen terminal type, with symbols only.
      const gen = show({ fam: 'qfn', lmin: '' });
      ok(gen.svg.includes('body edge (nominal)') && gen.svg.includes('>Z<') && !/ = /.test(gen.svg.replace(/aria-label="[^"]*"/, '')), 'symbols only');
    } finally {
      setLang(before);
    }
  })],

  ['landpattern page: Turkish and English strings match, and every key the page uses exists', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(lp_|ok_lp_|warn_lp_|err_lp_)/.test(k)), 'all keys carry the lp_ prefix, so no other page is overwritten');
    eq(page.id, 'landpattern');
    // Every message key the engine can return has a text, and so has the verdict.
    for (const k of ['lp_missing', 'lp_order', 'lp_tLong', 'lp_sLong', 'lp_own', 'lp_noLand', 'lp_range', 'lp_gapSmall', 'lp_gapNone']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['lp_pitchGap', 'lp_pitchOverlap', 'lp_famPitch', 'lp_toeNeg', 'lp_sideNeg']) ok(en.has(`warn_${k}`), `warn_${k}`);
    ok(en.has('ok_lp_gap'), 'ok_lp_gap');
    // The same placeholders in both languages.
    const holes = (s) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join();
    for (const k of tr) eq(holes(page.strings.tr[k]), holes(page.strings.en[k]), `placeholders of ${k}`);
    // Labels, hints, notes and option labels of the form.
    for (const s of page.sections) {
      ok(s.title === 'sectionSetup' || en.has(s.title), `section ${s.title}`);
      ok(!s.note || en.has(s.note), `note ${s.note}`);
      for (const f of s.fields) {
        for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).map((o) => o.label), ...(f.presets ?? []).map((x) => x.label)]) {
          ok(k === undefined || en.has(k), `${f.key}: ${k}`);
        }
      }
    }
    // Turkish wording of the app: "adım (pitch)", not "hatve".
    ok(!Object.values(page.strings.tr).some((s) => /hatve/i.test(s)), 'no "hatve" in the Turkish strings');
    eq(page.strings.tr.lp_e, 'Adım, pitch (e)');
    eq(page.strings.tr.lp_exSoic8, 'SOIC-8, adım 1,27 mm');
    ok(page.strings.tr.warn_lp_pitchOverlap.includes('adımdan (e = {e}) küçük değil') && page.strings.tr.warn_lp_pitchGap.includes('İnce adımlı parçalarda'), 'pitch warnings');
    // Field keys are unique and short (they become URL parameters); option values are lowercase ASCII.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[a-z]{1,6}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => /^[a-z0-9]+$/.test(o.value))), 'option values');
    // No untranslated key shows up in a rendered result or drawing (a key would appear as lp_… text),
    // and every string of the page is used by some result, drawing or form element.
    const used = new Set(['lp_secPart', 'lp_secTol', 'lp_secOwn', 'lp_secCheck']);
    for (const f of fields) for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).map((o) => o.label)]) if (k) used.add(k);
    const overlap = { fam: 'gull', den: 'most', lmin: 5.8, lmax: 6.2, sby: 's', smin: 0.5, smax: 0.6, wmin: 0.31, wmax: 0.51 };
    const sets = [{}, { scv: 'ipc' }, { rnd: 'no' }, { sby: 's' }, { fam: 'own', jt: -0.3 }, { tmin: 0.6, tmax: 0.7 }, overlap, { ...overlap, lmin: '' },
      ...exampleSets, { ...EXAMPLES.qfn32, e: 0.4 }, { ...EXAMPLES.qfn32, e: 0.2 }, { ...EXAMPLES.soic8, e: 0.5 }, { ...EXAMPLES.qfn32, lmin: '' },
      { lmin: '' }, { lmax: 1 }, { tmax: 0.8 }, { sby: 's', smax: 1.7 }, { fam: 'own', jt: '' }, { fam: 'own', js: -0.5 }, { lmin: 1e300, lmax: 1e300 }];
    inBothLanguages((lang) => {
      const dict = page.strings[lang];
      for (const set of sets) {
        const { html, svg } = show(set);
        const shown = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?lp_[A-Za-z0-9]+/.test(shown), `${lang} ${JSON.stringify(set)}: an untranslated key is shown`);
        // A string counts as used when the text before its first placeholder appears (as HTML or as SVG text).
        const plain = shown.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        for (const k of tr) if (!used.has(k) && plain.includes(dict[k].split('{')[0])) used.add(k);
      }
    });
    eq(tr.filter((k) => !used.has(k)).join(), '', 'strings that nothing shows');
  }],
];
