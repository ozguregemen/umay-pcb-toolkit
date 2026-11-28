// Mechanical helper (src/engine/mechanical.js, src/pages/mechanical.js): the
// mounting hole of a metric screw, the clearance hole of an inch screw and the
// drill finder. Expected values are worked out by hand in the comments.

import { near, eq, ok } from '../assert.js';
import {
  mountingHole, inchHole, drillFinder, drillsFor, drillNeighbours, fractionName, numberedMajorIn, hexCornersMm, ringTooSmall, metricScrew, inchScrew,
  METRIC_SCREWS, INCH_SCREWS, GAUGE_DRILLS, FITS, HEADS, RING_MIN_MM, METRIC_STEPS_MM, METRIC_STEP_MM, STEP_MIN_MM, DIAMETER_MAX_MM, NEIGHBOURS, MM_PER_IN,
} from '../../src/engine/mechanical.js';
import { toMm } from '../../src/engine/units.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { getPref, setPref } from '../../src/prefs.js';
import { stepsTrace, parseNumber, renderStatic } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page, { REFS } from '../../src/pages/mechanical.js';

registerStrings(page.strings);

// ---- The data of the brief, typed here a second time (not read from the engine) ----

// size: [coarse pitch, hole fine, medium, coarse, cap head dk, pan head dk, washer, nut s, nut e min], mm
const TABLE = {
  'M1.6': [0.35, 1.7, 1.8, 2.0, 3.0, 3.2, 4, 3.2, 3.41],
  M2: [0.4, 2.2, 2.4, 2.6, 3.8, 4, 5, 4, 4.32],
  'M2.5': [0.45, 2.7, 2.9, 3.1, 4.5, 5, 6, 5, 5.45],
  M3: [0.5, 3.2, 3.4, 3.6, 5.5, 6, 7, 5.5, 6.01],
  M4: [0.7, 4.3, 4.5, 4.8, 7, 8, 9, 7, 7.66],
  M5: [0.8, 5.3, 5.5, 5.8, 8.5, 10, 10, 8, 8.79],
  M6: [1, 6.4, 6.6, 7.0, 10, 12, 12, 10, 11.05],
  M8: [1.25, 8.4, 9.0, 10.0, 13, 16, 16, 13, 14.38],
  M10: [1.5, 10.5, 11.0, 12.0, 16, 20, 20, 16, 17.77],
};
// key: [name, major diameter (in), UNC, UNF]
const INCH = {
  n0: ['#0', 0.060, null, 80], n1: ['#1', 0.073, 64, 72], n2: ['#2', 0.086, 56, 64], n3: ['#3', 0.099, 48, 56], n4: ['#4', 0.112, 40, 48],
  n5: ['#5', 0.125, 40, 44], n6: ['#6', 0.138, 32, 40], n8: ['#8', 0.164, 32, 36], n10: ['#10', 0.190, 24, 32], n12: ['#12', 0.216, 24, 28],
  q14: ['1/4', 0.250, 20, 28],
};
const GAUGE_NUMBERS = `80=0.0135, 79=0.0145, 78=0.016, 77=0.018, 76=0.020, 75=0.021, 74=0.0225, 73=0.024, 72=0.025, 71=0.026, 70=0.028, 69=0.0292, 68=0.031,
  67=0.032, 66=0.033, 65=0.035, 64=0.036, 63=0.037, 62=0.038, 61=0.039, 60=0.040, 59=0.041, 58=0.042, 57=0.043, 56=0.0465, 55=0.052, 54=0.055, 53=0.0595,
  52=0.0635, 51=0.067, 50=0.070, 49=0.073, 48=0.076, 47=0.0785, 46=0.081, 45=0.082, 44=0.086, 43=0.089, 42=0.0935, 41=0.096, 40=0.098, 39=0.0995, 38=0.1015,
  37=0.104, 36=0.1065, 35=0.110, 34=0.111, 33=0.113, 32=0.116, 31=0.120, 30=0.1285, 29=0.136, 28=0.1405, 27=0.144, 26=0.147, 25=0.1495, 24=0.152, 23=0.154,
  22=0.157, 21=0.159, 20=0.161, 19=0.166, 18=0.1695, 17=0.173, 16=0.177, 15=0.180, 14=0.182, 13=0.185, 12=0.189, 11=0.191, 10=0.1935, 9=0.196, 8=0.199,
  7=0.201, 6=0.204, 5=0.2055, 4=0.209, 3=0.213, 2=0.221, 1=0.228`;
const GAUGE_LETTERS = `A=0.234, B=0.238, C=0.242, D=0.246, E=0.250, F=0.257, G=0.261, H=0.266, I=0.272, J=0.277, K=0.281, L=0.290, M=0.295, N=0.302,
  O=0.316, P=0.323, Q=0.332, R=0.339, S=0.348, T=0.358, U=0.368, V=0.377, W=0.386, X=0.397, Y=0.404, Z=0.413`;
const pairs = (list) => list.split(',').map((x) => x.trim().split('='));
const GAUGE = [...pairs(GAUGE_NUMBERS).map(([k, v]) => [`#${k}`, Number(v)]), ...pairs(GAUGE_LETTERS).map(([k, v]) => [k, Number(v)])];
const BRIEF_REFS = [
  'ISO 273 (DIN EN 20273), clearance holes for bolts and screws',
  'ISO 4762, DIN 7985, DIN 125 / ISO 7089, ISO 4032: head, washer and nut dimensions (as tabulated by fasteners.eu)',
  'ISO 262: coarse pitches',
  'Unified Thread Standard: major diameter = 0.060 in + 0.013 in × number',
  'Number and letter gauge drill sizes (as tabulated in Wikipedia, Drill bit sizes)',
];

// ---- Engine helpers ----
const hole = (o = {}) => mountingHole({ size: 'M3', fit: 'medium', head: 'washer', marginMm: 0.5, ...o });
const inch = (o = {}) => inchHole({ size: 'n4', clearanceMm: 0.3, ...o });
const find = (diameterMm, stepMm = 0.05) => drillFinder({ diameterMm, stepMm });
const err = (r) => (r.ok ? 'ok' : r.errors.join());
/** A drill as "name@mm" (a metric drill has no name of its own). */
const id = (c) => (c ? `${c.name ?? 'metric'}@${Number(c.mm.toFixed(6))}` : 'none');
const rowId = (row) => row.drills.map((c) => c.name ?? Number(c.mm.toFixed(6))).join('=');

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
  return { r, v, u, html, steps: seen, svg: page.diagram(v, u, r.ok === false ? undefined : r) };
}
function inBothLanguages(fn) {
  const before = getLang();
  try {
    for (const l of ['tr', 'en']) { setLang(l); fn(l); }
  } finally {
    setLang(before);
  }
}
/** Runs fn in English with metric display units, whatever the reader of the browser runner prefers; both are put back. */
function inEnglishMetric(fn) {
  const units = getPref('units');
  const lang = getLang();
  try {
    if (units !== 'metric') setPref('units', 'metric');
    setLang('en');
    return fn();
  } finally {
    if (getPref('units') !== units) setPref('units', units);
    setLang(lang);
  }
}
const visible = (html) => html.replace(/<[^>]*>/g, ' ');
const plain = (html) => html.replace(/<math>[\s\S]*?<\/math>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ')
  .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const RAW_KEY = /(?<![A-Za-z0-9_])(?:ok_|warn_|err_)?mc_[A-Za-z0-9]+/;

/** Problems of a diagram: a missing number, a comma in geometry, a shape of negative size or outside the drawing. */
function svgProblems(svgText) {
  const bad = [];
  if (/NaN|undefined|Infinity/.test(svgText)) bad.push('NaN/undefined/Infinity');
  const [, , , W, H] = svgText.match(/viewBox="(\S+) (\S+) (\S+) (\S+)"/).map(Number);
  if (!(W > 0 && H > 0)) bad.push('viewBox');
  for (const [, tag, attrs] of svgText.matchAll(/<(rect|circle|text)\b([^>]*)>/g)) {
    const a = Object.fromEntries([...attrs.matchAll(/\s(x|y|cx|cy|r|width|height)="([^"]*)"/g)].map(([, k, val]) => [k, val]));
    for (const [k, val] of Object.entries(a)) if (!/^-?\d+(\.\d+)?$/.test(val)) bad.push(`${tag} ${k}="${val}"`);
    if (tag === 'circle') {
      const [x, y, rad] = [a.cx, a.cy, a.r].map(Number);
      if (!(rad > 0) || x - rad < 0 || y - rad < 0 || x + rad > W || y + rad > H) bad.push(`circle ${x},${y} r ${rad}`);
    }
    if (tag === 'text' && !(Number(a.x) >= 0 && Number(a.x) <= W && Number(a.y) >= 0 && Number(a.y) <= H)) bad.push(`text at ${a.x},${a.y}`);
  }
  for (const [, val] of svgText.matchAll(/\s(?:d|points)="([^"]*)"/g)) {
    const nums = (val.match(/-?\d+(\.\d+)?(e[-+]?\d+)?/gi) ?? []).map(Number);
    if (nums.some((x) => !Number.isFinite(x) || x < -0.5 || x > Math.max(W, H) + 0.5)) bad.push(`path outside the drawing: ${val.slice(0, 40)}`);
    if (/\d,\d+,\d/.test(val.replace(/[A-Za-z]/g, ' '))) bad.push(`comma in ${val.slice(0, 40)}`);
  }
  for (const [, val] of svgText.matchAll(/\spoints="([^"]*)"/g)) {
    if (val.trim().split(/\s+/).some((p) => !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(p))) bad.push(`points="${val.slice(0, 40)}"`);
  }
  return bad;
}
const geometryCount = (svgText) => [...svgText.matchAll(/\s(?:d|points|transform|x|y|cx|cy|r|width|height)="([^"]*)"/g)]
  .reduce((n, [, val]) => n + (val.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).length, 0);
/** The circles of a drawing, without the dots of the label leaders: [[class, r], …] in drawing order. */
const circlesOf = (svgText) => [...svgText.matchAll(/<circle class="([^"]+)" cx="118" cy="120" r="([\d.]+)"/g)].map((m) => [m[1], Number(m[2])]);
const labelsOf = (svgText) => [...svgText.matchAll(/<text class="(?:val|sym)"[^>]*>([^<]*)</g)].map((m) => m[1]);

// Every combination of the screw mode, every inch size and a spread of diameters for the drill finder.
const SCREW_SETS = METRIC_SCREWS.flatMap((s) => FITS.flatMap((fit) => HEADS.map((hd) => ({ sz: s.size, fit, hd }))));
const INCH_SETS = INCH_SCREWS.flatMap((s) => [{}, { cl: 0 }, { cl: 12, cl_u: 'mil' }, { cl: 0.015, cl_u: 'in' }].map((x) => ({ mode: 'inch', usz: s.key, ...x })));
const DRILL_SETS = [
  { d: 3.2 }, { d: 1 }, { d: 0.125, d_u: 'in' }, { d: 11 }, { d: 0.2 }, { d: 0.01 }, { d: 0.3429 }, { d: 10.4902 }, { d: 6.35 }, { d: 6.3 }, { d: 3.26 }, { d: 5.94 },
  { d: 125, d_u: 'mil' }, { d: 0.413, d_u: 'in' }, { d: 1.5, d_u: 'in' }, { d: 25.4 }, { d: 40 }, { d: 0.05 }, { d: 0.396875 }, { d: 999 }, { d: 3.1875 }, { d: 2.7183 },
].flatMap((x) => ['0.05', '0.1'].map((step) => ({ mode: 'drill', step, ...x })));

export const cases = [
  ['mechanical: the metric table — every row as given, holes grow from fine to coarse', () => {
    eq(METRIC_SCREWS.map((s) => s.size).join(), Object.keys(TABLE).join());
    eq(METRIC_SCREWS.map((s) => s.size).join(), 'M1.6,M2,M2.5,M3,M4,M5,M6,M8,M10');
    for (const s of METRIC_SCREWS) {
      const [pitch, fine, medium, coarse, cap, pan, washer, nutS, nutE] = TABLE[s.size];
      eq([s.pitchMm, s.holeMm.fine, s.holeMm.medium, s.holeMm.coarse, s.capMm, s.panMm, s.washerMm, s.nutSMm, s.nutEMinMm].join(' '),
        [pitch, fine, medium, coarse, cap, pan, washer, nutS, nutE].join(' '), s.size);
      // The nominal diameter is the number in the size.
      eq(s.dMm, Number(s.size.slice(1)), s.size);
      ok(s.dMm < s.holeMm.fine && s.holeMm.fine < s.holeMm.medium && s.holeMm.medium < s.holeMm.coarse, `${s.size}: d < fine < medium < coarse`);
      // Everything that sits on the board is wider than the largest hole, and a nut is wider across its corners than across its flats.
      ok(Math.min(s.capMm, s.panMm, s.washerMm, s.nutSMm) > s.holeMm.coarse, `${s.size}: the seat covers the hole`);
      ok(s.nutEMinMm > s.nutSMm, `${s.size}: e > s`);
      eq(metricScrew(s.size), s);
    }
    eq(metricScrew('M7'), undefined);
    eq(FITS.join(), 'fine,medium,coarse');
    eq(HEADS.join(), 'cap,pan,washer,nut,none');
    eq(RING_MIN_MM, 0.5);
    eq(MM_PER_IN, 25.4);
  }],

  ['mechanical: M3 in the medium hole — clearance, play, seat, keep-out and bearing ring', () => {
    // Cap screw: D = 3.4; c = 3.4 − 3 = 0.4; play 0.2; d_s = 5.5; d_k = 5.5 + 2·0.5 = 6.5; ring (5.5 − 3.4)/2 = 1.05
    const cap = hole({ head: 'cap' });
    eq(cap.ok, true);
    eq(cap.mode, 'screw');
    eq(`${cap.size}/${cap.fit}/${cap.head}/${cap.dMm}/${cap.pitchMm}`, 'M3/medium/cap/3/0.5');
    eq(cap.holeMm, 3.4);
    eq(`${cap.holesMm.fine}/${cap.holesMm.medium}/${cap.holesMm.coarse}`, '3.2/3.4/3.6', 'the other two fits come with it');
    near(cap.clearanceMm, 0.4, 1e-12);
    near(cap.playMm, 0.2, 1e-12);
    eq(cap.seat.dMm, 5.5);
    eq(cap.seat.fromTable, true);
    near(cap.keepoutMm, 6.5, 1e-12);
    near(cap.ringMm, 1.05, 1e-12);
    eq(cap.warnings.length, 0);
    // Coarse: D = 3.6; ring (5.5 − 3.6)/2 = 0.95
    const coarse = hole({ head: 'cap', fit: 'coarse' });
    eq(coarse.holeMm, 3.6);
    near(coarse.ringMm, 0.95, 1e-12);
    near(coarse.clearanceMm, 0.6, 1e-12);
    near(coarse.playMm, 0.3, 1e-12);
    // The default part is a washer: d_s = 7; d_k = 8; ring (7 − 3.4)/2 = 1.8
    const d = hole();
    eq(d.seat.dMm, 7);
    near(d.keepoutMm, 8, 1e-12);
    near(d.ringMm, 1.8, 1e-12);
    eq(d.marginMm, 0.5);
    // Pan head: d_s = 6; d_k = 7; ring 1.3. Fine: D = 3.2, c = 0.2.
    near(hole({ head: 'pan' }).keepoutMm, 7, 1e-12);
    near(hole({ head: 'pan' }).ringMm, 1.3, 1e-12);
    eq(hole({ fit: 'fine' }).holeMm, 3.2);
    near(hole({ fit: 'fine' }).clearanceMm, 0.2, 1e-12);
    // The engine's own defaults: medium hole, washer, no margin (the keep-out is the seat itself).
    const bare = mountingHole({ size: 'M3' });
    eq(`${bare.fit}/${bare.head}/${bare.holeMm}/${bare.keepoutMm}`, 'medium/washer/3.4/7');
    near(hole({ marginMm: 2 }).keepoutMm, 11, 1e-12);
    // Nothing on the board: the hole only, and the margin is not looked at.
    const none = hole({ head: 'none', marginMm: NaN });
    eq(none.ok, true);
    eq(none.holeMm, 3.4);
    eq(`${none.seat}/${none.keepoutMm}/${none.ringMm}/${none.marginMm}`, 'null/null/null/null');
    // The inch drills at or above D = 3.4 mm: 3.4/25.4·64 = 8.57 → 9/64 in = 3.571875 mm; #29 = 0.136 in = 3.4544 mm.
    eq(id(d.drills.frac.above), '9/64@3.571875');
    eq(id(d.drills.gauge.above), '#29@3.4544');
    eq(d.drills.metric.above.exact, true, 'the hole itself is a metric size');
  }],

  ['mechanical: a hexagon nut seats on the circle through its corners', () => {
    // s = 5.5 mm: d_s = 2·5.5/√3 = 11/1.7320508 = 6.350853 mm (the table's e min is 6.01)
    near(hexCornersMm(5.5), 6.350853, 1e-6);
    const nut = hole({ head: 'nut' });
    near(nut.seat.dMm, 6.350853, 1e-6);
    eq(nut.seat.fromTable, false);
    eq(nut.seat.acrossFlatsMm, 5.5);
    eq(nut.seat.acrossCornersMinMm, 6.01);
    // d_k = 6.350853 + 1 = 7.350853; ring (6.350853 − 3.4)/2 = 1.475426
    near(nut.keepoutMm, 7.350853, 1e-6);
    near(nut.ringMm, 1.475426, 1e-6);
    // A hexagon of width 1 across the flats is 1.1547 across the corners; the corners of a real nut are rounded,
    // so the e min of the standard is a little smaller in every row (within 9 %).
    near(hexCornersMm(1), 1.1547005, 1e-6);
    for (const s of METRIC_SCREWS) {
      const r = hole({ size: s.size, head: 'nut' });
      ok(r.seat.dMm > s.nutEMinMm && r.seat.dMm < 1.09 * s.nutEMinMm, `${s.size}: ${r.seat.dMm} against e min ${s.nutEMinMm}`);
    }
  }],

  ['mechanical: other sizes, and the two warnings', () => {
    // M2.5, fine, washer: D = 2.7; d_s = 6; d_k = 7; ring (6 − 2.7)/2 = 1.65
    const a = hole({ size: 'M2.5', fit: 'fine' });
    eq(a.holeMm, 2.7);
    eq(a.seat.dMm, 6);
    near(a.keepoutMm, 7, 1e-12);
    near(a.ringMm, 1.65, 1e-12);
    eq(a.warnings.length, 0);
    // M1.6, coarse, cap: ring (3.0 − 2.0)/2 = 0.5, exactly the limit: not below it, so only the coarse warning.
    const edge = hole({ size: 'M1.6', fit: 'coarse', head: 'cap' });
    near(edge.ringMm, 0.5, 1e-12);
    eq(edge.warnings.join(), 'mc_coarse');
    // M2, coarse, cap: ring (3.8 − 2.6)/2 = 0.6
    near(hole({ size: 'M2', fit: 'coarse', head: 'cap' }).ringMm, 0.6, 1e-12);
    // The limit itself: below 0.5 mm warns, 0.5 mm does not (rounding noise does not count).
    eq(ringTooSmall(0.5), false);
    eq(ringTooSmall(0.5 - 1e-13), false);
    eq(ringTooSmall(0.499), true);
    eq(ringTooSmall(0), true);
    eq(ringTooSmall(-0.2), true);
    // With the table as it is no combination is below the limit; the smallest ring is the M1.6 case above.
    let smallest = Infinity;
    for (const s of METRIC_SCREWS) {
      for (const fit of FITS) {
        for (const head of HEADS) {
          const r = hole({ size: s.size, fit, head });
          eq(r.ok, true, `${s.size} ${fit} ${head}`);
          eq(r.warnings.includes('mc_coarse'), fit === 'coarse', `${s.size} ${fit} ${head}: the coarse series always warns, the others never`);
          eq(r.warnings.includes('mc_ringLow'), false, `${s.size} ${fit} ${head}`);
          if (head === 'none') continue;
          smallest = Math.min(smallest, r.ringMm);
          near(r.ringMm, (r.seat.dMm - r.holeMm) / 2, 1e-12);
          near(r.keepoutMm, r.seat.dMm + 1, 1e-12);
          near(r.clearanceMm, 2 * r.playMm, 1e-12);
        }
      }
    }
    near(smallest, 0.5, 1e-12);
  }],

  ['mechanical: inch screws — major diameter by rule, threads per inch and the hole', () => {
    eq(INCH_SCREWS.map((s) => s.key).join(), 'n0,n1,n2,n3,n4,n5,n6,n8,n10,n12,q14');
    eq(INCH_SCREWS.map((s) => s.key).join(), Object.keys(INCH).join());
    for (const s of INCH_SCREWS) {
      const [name, major, unc, unf] = INCH[s.key];
      eq(`${s.name} ${s.majorIn} ${s.unc} ${s.unf}`, `${name} ${major} ${unc} ${unf}`, s.key);
      // Numbered sizes: 0.060 in + 0.013 in · number.
      if (s.number !== null) near(s.majorIn, 0.06 + 0.013 * s.number, 1e-12, s.key);
      eq(inchScrew(s.key), s);
    }
    eq(numberedMajorIn(4), 0.112);
    eq(numberedMajorIn(10), 0.19);
    eq(numberedMajorIn(0), 0.06);
    // #4 with 0.3 mm: d = 0.112 in = 2.8448 mm; pitch 25.4/40 = 0.635 and 25.4/48 = 0.529167 mm
    const r = inch();
    eq(r.ok, true);
    eq(r.mode, 'inch');
    eq(`${r.name}/${r.number}/${r.majorIn}/${r.unc}/${r.unf}`, '#4/4/0.112/40/48');
    near(r.majorMm, 2.8448, 1e-12);
    near(r.pitchUncMm, 0.635, 1e-12);
    near(r.pitchUnfMm, 0.529167, 1e-6);
    // D = 2.8448 + 0.3 = 3.1448 mm = 3.1448/25.4 = 0.123811 in
    near(r.holeMm, 3.1448, 1e-12);
    near(r.holeIn, 0.123811, 1e-6);
    // At or above D: 3.1448/0.05 = 62.9 → 63 · 0.05 = 3.15 mm; 0.123811·64 = 7.92 → 8/64 = 1/8 in = 3.175 mm; #30 = 0.1285 in = 3.2639 mm
    eq(id(r.drills.metric.above), 'metric@3.15');
    eq(r.drills.metric.above.count, 63);
    eq(id(r.drills.frac.above), '1/8@3.175');
    eq(id(r.drills.gauge.above), '#30@3.2639');
    eq(r.drills.gauge.above.inch, 0.1285);
    eq(id(r.drills.nearestAbove), 'metric@3.15');
    eq(r.warnings.length, 0);
    // With a 0.1 mm step the metric drill is 3.2 mm.
    eq(id(inch({ stepMm: 0.1 }).drills.metric.above), 'metric@3.2');
    // #0 has no coarse series; UNF 80 → 25.4/80 = 0.3175 mm.
    const zero = inch({ size: 'n0' });
    eq(zero.unc, null);
    eq(zero.pitchUncMm, null);
    eq(zero.unf, 80);
    near(zero.pitchUnfMm, 0.3175, 1e-12);
    near(zero.majorMm, 1.524, 1e-12);
    // #10 = 0.190 in = 4.826 mm; 1/4 in = 0.250 in = 6.35 mm, 20 / 28.
    eq(inch({ size: 'n10' }).majorIn, 0.19);
    near(inch({ size: 'n10' }).majorMm, 4.826, 1e-12);
    const q = inch({ size: 'q14' });
    eq(`${q.name}/${q.number}/${q.majorIn}/${q.unc}/${q.unf}`, '1/4/null/0.25/20/28');
    near(q.majorMm, 6.35, 1e-12);
    near(q.pitchUncMm, 1.27, 1e-12);
    // No clearance: the hole is the major diameter. #5 = 0.125 in is the 1/8 in drill exactly.
    const tight = inch({ size: 'n5', clearanceMm: 0 });
    near(tight.holeMm, 3.175, 1e-12);
    eq(tight.drills.frac.above.exact, true);
    eq(tight.drills.frac.above.name, '1/8');
    // The engine's default clearance is none; the page's default is 0.3 mm.
    near(inchHole({ size: 'n4' }).holeMm, 2.8448, 1e-12);
  }],

  ['mechanical: the number and letter gauge table', () => {
    eq(GAUGE_DRILLS.length, 106);
    eq(GAUGE_DRILLS.filter((g) => g.kind === 'number').length, 80);
    eq(GAUGE_DRILLS.filter((g) => g.kind === 'letter').length, 26);
    eq(GAUGE.length, 106);
    GAUGE.forEach(([name, inchSize], i) => {
      const g = GAUGE_DRILLS[i];
      eq(g.name, name, `position ${i}`);
      eq(g.inch, inchSize, name);
      near(g.mm, inchSize * 25.4, 1e-12, name);
      if (i) ok(g.inch > GAUGE_DRILLS[i - 1].inch, `${name} is larger than ${GAUGE_DRILLS[i - 1].name}`);
    });
    // #80 smallest … #1, then A … Z.
    eq(GAUGE_DRILLS.map((g) => g.name).join(' '), [...Array.from({ length: 80 }, (_, i) => `#${80 - i}`), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].join(' '));
    const at = (name) => GAUGE_DRILLS.find((g) => g.name === name).inch;
    eq(`${at('#80')}/${at('#1')}/${at('A')}/${at('Z')}`, '0.0135/0.228/0.234/0.413');
    eq(`${at('#30')}/${at('#31')}/${at('#60')}/${at('#61')}/${at('E')}`, '0.1285/0.12/0.04/0.039/0.25');
    near(GAUGE_DRILLS[105].mm, 10.4902, 1e-12);
    near(GAUGE_DRILLS[0].mm, 0.3429, 1e-12);
  }],

  ['mechanical: drills around 3.2 mm, 1.0 mm, 0.125 in and 11 mm', () => {
    // 3.2 mm: metric 64 · 0.05 = 3.20 exactly; 3.2/25.4·64 = 8.06 → 1/8 in = 3.175 mm (−0.025) and 9/64 in = 3.571875 mm (+0.371875);
    // gauge #31 = 0.120 in = 3.048 mm below, #30 = 0.1285 in = 3.2639 mm above.
    const a = find(3.2);
    eq(a.ok, true);
    eq(a.mode, 'drill');
    eq(a.metric.below, a.metric.above, 'an exact match is both');
    eq(a.metric.below.exact, true);
    eq(a.metric.below.mm, 3.2);
    eq(a.metric.below.count, 64);
    eq(a.metric.below.diffMm, 0);
    eq(id(a.frac.below), '1/8@3.175');
    near(a.frac.below.diffMm, -0.025, 1e-9);
    eq(a.frac.below.inch, 0.125);
    eq(id(a.frac.above), '9/64@3.571875');
    near(a.frac.above.diffMm, 0.371875, 1e-9);
    eq(id(a.gauge.below), '#31@3.048');
    eq(a.gauge.below.inch, 0.12);
    eq(id(a.gauge.above), '#30@3.2639');
    near(a.gauge.above.diffMm, 0.0639, 1e-9);
    eq(id(a.nearest), 'metric@3.2');
    eq(id(a.nearestAbove), 'metric@3.2');
    eq(id(a.nearestBelow), 'metric@3.2');
    // The nearest drill that is not the exact one: 1/8 in (0.025 away; #30 is 0.0639 away).
    eq(id(a.nearestOther), '1/8@3.175');
    eq(a.candidates.length, 5, 'the exact metric drill counts once');
    near(a.diameterIn, 0.1259843, 1e-6);
    // 1.0 mm: #61 = 0.039 in = 0.9906 mm, #60 = 0.040 in = 1.016 mm; 1/25.4·64 = 2.52 → 1/32 in = 0.79375 mm, 3/64 in = 1.190625 mm.
    const b = find(1);
    eq(id(b.gauge.below), '#61@0.9906');
    eq(id(b.gauge.above), '#60@1.016');
    eq(id(b.frac.below), '1/32@0.79375');
    eq(id(b.frac.above), '3/64@1.190625');
    eq(b.metric.below.exact, true);
    eq(id(b.nearestOther), '#61@0.9906');
    // 0.125 in = 3.175 mm: 1/8 in exactly; metric 3.15 and 3.20, both 0.025 away: of two equally near drills the larger.
    const c = find(toMm(0.125, 'in'));
    eq(c.frac.below, c.frac.above);
    eq(c.frac.below.exact, true);
    eq(c.frac.below.name, '1/8');
    eq(id(c.metric.below), 'metric@3.15');
    eq(id(c.metric.above), 'metric@3.2');
    eq(id(c.nearest), '1/8@3.175');
    eq(id(c.nearestOther), 'metric@3.2');
    // 11 mm: above Z (0.413 in = 10.4902 mm) the gauge has no drill; below it is Z.
    const d = find(11);
    eq(d.gauge.above, null);
    eq(id(d.gauge.below), 'Z@10.4902');
    eq(id(d.frac.below), '27/64@10.715625');
    eq(id(d.frac.above), '7/16@11.1125');
    ok(finiteAll(d), 'no NaN where a side has no drill');
    // Below #80 (0.3429 mm) and below 1/64 in (0.396875 mm) there is nothing on the lower side; below one step neither.
    const e = find(0.2);
    eq(e.gauge.below, null);
    eq(id(e.gauge.above), '#80@0.3429');
    eq(e.frac.below, null);
    eq(id(e.frac.above), '1/64@0.396875');
    eq(e.metric.below.exact, true);
    const f = find(0.01, 0.1);
    eq(`${f.metric.below}/${f.frac.below}/${f.gauge.below}/${f.nearestBelow}`, 'null/null/null/null');
    eq(id(f.metric.above), 'metric@0.1');
    eq(id(f.nearest), 'metric@0.1');
    // The step: 3.25 mm is a drill of the 0.05 mm series; in the 0.1 mm series it lies between 3.2 and 3.3.
    eq(find(3.25).metric.below.exact, true);
    eq(`${id(find(3.25, 0.1).metric.below)} ${id(find(3.25, 0.1).metric.above)}`, 'metric@3.2 metric@3.3');
    eq(METRIC_STEPS_MM.join(), '0.05,0.1');
    eq(METRIC_STEP_MM, 0.05);
    eq(id(drillsFor(3.1448).metric.above), 'metric@3.15', 'the default step is 0.05 mm');
    // Fractions are reduced, with whole inches in front.
    eq([1, 2, 3, 8, 9, 16, 27, 28, 32, 64, 72, 96, 127].map(fractionName).join(), '1/64,1/32,3/64,1/8,9/64,1/4,27/64,7/16,1/2,1,1 1/8,1 1/2,1 63/64');
  }],

  ['mechanical: floating point — every metric step, every 64th and every gauge size is found as an exact match', () => {
    // 0.05 mm steps up to 20 mm, however the number was made.
    for (let k = 1; k <= 400; k++) {
      const size = Number((k * 0.05).toFixed(2));
      for (const d of [k * 0.05, k / 20, size, (k * 5) / 100, 0.05 * k * 1.0000000000001]) {
        const m = drillsFor(d, 0.05).metric;
        ok(m.below && m.below === m.above && m.below.exact && m.below.count === k && m.below.diffMm === 0, `${d} mm is the ${size} mm drill`);
        eq(m.below.mm, size, `${d}: the size is a tidy number`);
      }
    }
    // 0.1 mm steps.
    for (let k = 1; k <= 200; k++) {
      const m = drillsFor(k * 0.1, 0.1).metric;
      ok(m.below === m.above && m.below.exact && m.below.count === k, `${k * 0.1} mm in 0.1 mm steps`);
      eq(m.below.mm, Number((k * 0.1).toFixed(1)));
    }
    // Every 64th up to 2 in, entered in inches or as its mm value.
    for (let n = 1; n <= 128; n++) {
      for (const d of [toMm(n / 64, 'in'), n * 0.396875, (n * 25.4) / 64, toMm((n / 64) * 1000, 'mil')]) {
        const f = drillsFor(d, 0.05).frac;
        ok(f.below && f.below === f.above && f.below.exact && f.below.count === n, `${n}/64 in (${d} mm)`);
        eq(f.below.name, fractionName(n));
        eq(f.below.inch, n / 64);
      }
    }
    // Every gauge drill, entered in inches, mil or mm.
    for (const g of GAUGE_DRILLS) {
      for (const d of [g.mm, toMm(g.inch, 'in'), toMm(g.inch * 1000, 'mil'), Number((g.inch * 25.4).toFixed(5))]) {
        const x = drillsFor(d, 0.05).gauge;
        ok(x.below && x.below === x.above && x.below.exact && x.below.name === g.name, `${g.name} (${d} mm)`);
      }
    }
    // A diameter that is really off the size is not an exact match: one micrometre above and below 3.2 mm.
    const up = drillsFor(3.201, 0.05).metric;
    eq(`${id(up.below)} ${id(up.above)} ${up.below.exact}`, 'metric@3.2 metric@3.25 false');
    near(up.below.diffMm, -0.001, 1e-6);
    const down = drillsFor(3.199, 0.05).metric;
    eq(`${id(down.below)} ${id(down.above)} ${down.above.exact}`, 'metric@3.15 metric@3.2 false');
    const hair = drillsFor(3.2 + 1e-6, 0.05).metric;
    eq(`${id(hair.below)} ${id(hair.above)}`, 'metric@3.2 metric@3.25');
    // Above and below are consistent everywhere: below ≤ d ≤ above, and next to each other in their system.
    for (let i = 1; i <= 2400; i++) {
      const d = i * 0.00517;
      const r = drillsFor(d, 0.05);
      for (const sys of [r.metric, r.frac, r.gauge]) {
        if (sys.below) ok(sys.below.mm <= d * (1 + 1e-9) && sys.below.diffMm <= 0, `${d}: below`);
        if (sys.above) ok(sys.above.mm >= d * (1 - 1e-9) && sys.above.diffMm >= 0, `${d}: above`);
      }
      if (r.metric.below) ok(r.metric.above.count - r.metric.below.count <= 1, `${d}: metric neighbours`);
      if (r.frac.below) ok(r.frac.above.count - r.frac.below.count <= 1, `${d}: fractional neighbours`);
      if (r.gauge.below && r.gauge.above) {
        const names = GAUGE_DRILLS.map((g) => g.name);
        ok(names.indexOf(r.gauge.above.name) - names.indexOf(r.gauge.below.name) <= 1, `${d}: gauge neighbours`);
      }
      ok(Math.abs(r.nearest.diffMm) <= Math.abs(r.nearestAbove.diffMm) + 1e-12, `${d}: nearest`);
      ok(r.candidates.every((c) => Math.abs(c.diffMm) >= Math.abs(r.nearest.diffMm) - 1e-12), `${d}: nothing is nearer than the nearest`);
    }
  }],

  ['mechanical: the nearest drill, ties, and the neighbour rows of all systems', () => {
    // 3.1875 mm lies midway between 1/8 in (3.175) and 3.20 mm: of two equally near drills the larger is taken.
    const tie = find(3.1875);
    near(tie.frac.below.diffMm, -0.0125, 1e-9);
    near(tie.metric.above.diffMm, 0.0125, 1e-9);
    eq(id(tie.nearest), 'metric@3.2');
    eq(id(tie.nearestBelow), '1/8@3.175');
    eq(id(tie.nearestAbove), 'metric@3.2');
    // 3.26 mm with 0.1 mm steps: #30 (3.2639, +0.0039) is nearer than 3.3 (+0.04) and 3.2 (−0.06).
    eq(id(find(3.26, 0.1).nearest), '#30@3.2639');
    // 5.94 mm with 0.1 mm steps: the letter drill A = 0.234 in = 5.9436 mm.
    const letter = find(5.94, 0.1).nearest;
    eq(`${letter.name}/${letter.kind}/${letter.system}`, 'A/letter/gauge');
    // Rows around 3.2 mm: below 3.05, 3.10, 3.15, 1/8 in (3.175); the exact 3.20; above 3.25, #30 (3.2639), 3.30, 3.35.
    // (#31 = 3.048 mm would be the fifth below.)
    const nb = find(3.2).neighbours;
    eq(NEIGHBOURS, 4);
    eq(nb.below.map(rowId).join(' '), '3.05 3.1 3.15 1/8');
    eq(rowId(nb.exact), '3.2');
    eq(nb.exact.exact, true);
    eq(nb.above.map(rowId).join(' '), '3.25 #30 3.3 3.35');
    ok(nb.below.every((r) => r.diffMm < 0 && !r.exact) && nb.above.every((r) => r.diffMm > 0 && !r.exact), 'signs');
    // 6.35 mm = 1/4 in = E share one row; so do 1/4 in and E above 6.3 mm.
    const q = find(6.35).neighbours;
    eq(rowId(q.exact), '6.35=1/4=E');
    eq(q.exact.drills.map((c) => c.system).join(), 'metric,frac,gauge');
    eq(q.below.map(rowId).join(' '), '6.2 D 6.25 6.3');
    eq(q.above.map(rowId).join(' '), '6.4 6.45 6.5 F');
    eq(find(6.3, 0.1).neighbours.above.map(rowId).join(' '), '1/4=E 6.4 6.5 F');
    // Without an exact drill there is no exact row; at the lower end there are no rows below.
    const off = find(3.26).neighbours;
    eq(off.exact, null);
    eq(off.below.map(rowId).join(' '), '3.15 1/8 3.2 3.25');
    eq(off.above.map(rowId).join(' '), '#30 3.3 3.35 3.4');
    const low = find(0.01).neighbours;
    eq(`${low.below.length}/${low.exact}`, '0/null');
    eq(low.above.map(rowId).join(' '), '0.05 0.1 0.15 0.2');
    // Rows are sorted, and their number can be chosen.
    for (const d of [0.3, 1, 3.2, 6.35, 10.6, 25.4, 300]) {
      const x = drillNeighbours(d, 0.05);
      const sizes = [...x.below, ...(x.exact ? [x.exact] : []), ...x.above].map((r) => r.mm);
      ok(sizes.every((mm, i) => !i || mm > sizes[i - 1]), `${d}: sorted`);
      ok(x.below.length <= 4 && x.above.length === 4, `${d}: four rows`);
    }
    eq(drillNeighbours(3.2, 0.05, 2).below.map(rowId).join(' '), '3.15 1/8');
    eq(drillNeighbours(3.2, 0.05, 2).above.map(rowId).join(' '), '3.25 #30');
  }],

  ['mechanical: invalid input is reported, not calculated', () => {
    // Screw: unknown size, series or part; a margin that is not zero or more.
    for (const p of [undefined, null, {}, { size: 'M7' }, { size: 'toString' }, { size: 'm3' }, { size: 3 }, { size: 'M3', fit: 'loose' }, { size: 'M3', fit: 'toString' },
      { size: 'M3', head: 'hex' }, { size: 'M3', head: 'constructor' }]) eq(err(mountingHole(p)), 'mc_option', JSON.stringify(p));
    for (const marginMm of [-0.1, NaN, Infinity, -Infinity, '0.5', null]) eq(err(hole({ marginMm })), 'mc_nonneg', String(marginMm));
    eq(err(hole({ marginMm: DIAMETER_MAX_MM + 1 })), 'mc_range');
    eq(hole({ marginMm: DIAMETER_MAX_MM }).ok, true);
    eq(hole({ marginMm: 0 }).ok, true);
    eq(hole({ head: 'none', marginMm: -5 }).ok, true, 'without a seat the margin is not used');
    // Inch: unknown size, a clearance that is not zero or more, a bad step.
    for (const p of [undefined, null, {}, { size: 'n7' }, { size: 'n9' }, { size: '#4' }, { size: 'valueOf' }]) eq(err(inchHole(p)), 'mc_option', JSON.stringify(p));
    for (const clearanceMm of [-0.1, NaN, Infinity, '0.3', null]) eq(err(inch({ clearanceMm })), 'mc_nonneg', String(clearanceMm));
    eq(err(inch({ clearanceMm: 1e9 })), 'mc_range');
    eq(inch({ clearanceMm: 0 }).ok, true);
    for (const stepMm of [0, -0.05, NaN, Infinity, 0.0001, '0.05']) eq(err(inch({ stepMm })), 'mc_step', String(stepMm));
    // Drill: the diameter must be greater than zero, the step at least 0.001 mm.
    for (const p of [undefined, null, {}, { diameterMm: 0 }, { diameterMm: -1 }, { diameterMm: NaN }, { diameterMm: Infinity }, { diameterMm: '3.2' }]) eq(err(drillFinder(p)), 'mc_positive', JSON.stringify(p));
    for (const stepMm of [0, -0.05, NaN, Infinity, 0.0001, '0.05', null]) eq(err(drillFinder({ diameterMm: 3.2, stepMm })), 'mc_step', String(stepMm));
    eq(STEP_MIN_MM, 0.001);
    eq(drillFinder({ diameterMm: 3.2, stepMm: 0.001 }).ok, true);
    eq(DIAMETER_MAX_MM, 1000);
    eq(err(find(1000.01)), 'mc_range');
    eq(find(1000).ok, true);
    eq(err(drillFinder({ diameterMm: 3.2, stepMm: 2000 })), 'mc_range');
    eq(drillFinder({ diameterMm: 3.2 }).stepMm, 0.05, 'the default step');
  }],

  ['mechanical: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 1e-3, 0.999, 1000, 1e9, 1e30, 1e300, NaN, Infinity, -Infinity, undefined, null];
    let good = 0;
    const check = (r, where) => {
      if (r.ok) {
        good++;
        ok(finiteAll(r), `${where}: a number is not finite`);
      } else {
        ok(Array.isArray(r.errors) && r.errors.length > 0 && r.errors.every((e) => typeof e === 'string'), `${where}: no error key`);
      }
    };
    for (const x of odd) {
      for (const s of METRIC_SCREWS) for (const head of HEADS) check(hole({ size: s.size, head, marginMm: x }), `${s.size} ${head} margin ${x}`);
      for (const s of INCH_SCREWS) {
        check(inch({ size: s.key, clearanceMm: x }), `${s.key} clearance ${x}`);
        check(inch({ size: s.key, stepMm: x }), `${s.key} step ${x}`);
      }
      for (const y of odd) check(drillFinder({ diameterMm: x, stepMm: y }), `drill ${x} step ${y}`);
      check(drillFinder({ diameterMm: x }), `drill ${x}`);
    }
    ok(good > 150, `some of the odd values are still valid inputs (${good})`);
    // The smallest and the largest diameter that are accepted.
    const tiny = find(1e-300);
    eq(tiny.ok, true);
    eq(`${tiny.metric.below}/${tiny.frac.below}/${tiny.gauge.below}`, 'null/null/null');
    eq(id(tiny.nearest), 'metric@0.05');
    const big = find(1000);
    eq(big.gauge.above, null);
    eq(big.metric.below.exact, true);
    eq(big.metric.below.count, 20000);
    eq(big.neighbours.above.length, 4);
  }],

  ['mechanical page: fields, options, defaults and links', () => {
    eq(page.id, 'mechanical');
    eq(fields.map((f) => f.key).join(), 'mode,sz,fit,hd,kc,usz,cl,d,step');
    const def = Object.fromEntries(fields.map((f) => [f.key, f.default]));
    eq(`${def.mode}/${def.sz}/${def.fit}/${def.hd}/${def.kc}/${def.usz}/${def.cl}/${def.d}/${def.step}`, 'screw/M3/medium/washer/0.5/n4/0.3/3.2/0.05');
    const values = (key) => field(key).options.map((o) => o.value).join();
    eq(values('mode'), 'screw,inch,drill');
    eq(values('sz'), 'M1.6,M2,M2.5,M3,M4,M5,M6,M8,M10');
    eq(values('fit'), FITS.join());
    eq(values('hd'), HEADS.join());
    eq(values('usz'), 'n0,n1,n2,n3,n4,n5,n6,n8,n10,n12,q14');
    eq(field('usz').options.map((o) => o.label).join(), '#0,#1,#2,#3,#4,#5,#6,#8,#10,#12,1/4 in');
    eq(field('sz').options.map((o) => o.label).join(), values('sz'));
    ok([...field('sz').options, ...field('usz').options].every((o) => o.raw === true), 'size names are not translated');
    eq(values('step'), METRIC_STEPS_MM.join());
    eq(`${field('mode').type}/${field('sz').type}/${field('fit').type}/${field('hd').type}/${field('usz').type}/${field('step').type}`, 'choice/select/choice/select/select/choice');
    eq(`${field('kc').units}/${field('cl').units}/${field('d').units}`, 'mm,mil/mm,mil,in/mm,in,mil');
    eq(`${field('kc').valid}/${field('cl').valid}/${field('d').valid}`, 'nonneg/nonneg/undefined', 'margin and clearance may be zero, the diameter may not');
    // Keys and option values go into the address: letters, digits, dot, underscore and hyphen only.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[a-z]{1,6}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => typeof o.value === 'string' && /^[A-Za-z0-9._-]+$/.test(o.value))), 'option values');
    ok(fields.every((f) => (f.options ?? []).some((o) => o.value === String(f.default)) || f.type === 'number'), 'every default is one of the options');
    // No option sets other fields, so a link gives exactly what its parameters say.
    ok(fields.every((f) => (f.options ?? []).every((o) => !('set' in o))), 'no option carries a set');
    // Each mode shows its own fields; the margin goes away when nothing sits on the board.
    const shown = (set) => page.sections.filter((s) => !s.show || s.show(inputs(set).v)).flatMap((s) => s.fields)
      .filter((f) => !f.show || f.show(inputs(set).v)).map((f) => f.key).join();
    eq(shown({}), 'mode,sz,fit,hd,kc');
    eq(shown({ hd: 'none' }), 'mode,sz,fit,hd');
    eq(shown({ mode: 'inch' }), 'mode,usz,cl');
    eq(shown({ mode: 'drill' }), 'mode,d,step');
    inEnglishMetric(() => {
      const open = (query) => {
        const out = renderStatic(page, query);
        return { ok: out.ok, keys: out.inputs.map((x) => x.key).join(), text: plain(out.resultHtml), out };
      };
      const d = open('');
      eq(d.ok, true);
      eq(d.keys, 'mode,sz,fit,hd,kc');
      ok(d.text.includes('3.4 mm') && d.text.includes('Keep-out diameter (dk) 8 mm'), d.text.slice(0, 200));
      ok(d.out.diagramHtml.startsWith('<div class="diagram-wrap">') && d.out.diagramHtml.includes('<svg'), 'the drawing comes apart');
      ok(d.out.inputs.every((x) => x.label && !x.error), 'labels, no errors');
      // Links: the parameters, nothing else.
      const a = open('sz=M2.5&fit=fine');
      ok(a.text.includes('Clearance hole diameter (D) 2.7 mm') && a.text.includes('Keep-out diameter (dk) 7 mm'), a.text.slice(0, 200));
      const b = open('mode=inch&usz=n10&cl=12&cl_u=mil');
      eq(b.keys, 'mode,usz,cl');
      // #10 = 4.826 mm + 12 mil (0.3048 mm) = 5.1308 mm
      ok(b.text.includes('Hole diameter (D) 5.1308 mm'), b.text.slice(0, 200));
      const c = open('mode=drill&d=0.125&d_u=in&step=0.1');
      eq(c.keys, 'mode,d,step');
      ok(c.text.includes('Wanted diameter (d) 3.175 mm') && c.text.includes('Metric (step 0.1 mm)'), c.text.slice(0, 200));
      // Changing the mode by a link leaves the other fields at their defaults.
      ok(open('mode=drill').text.includes('Wanted diameter (d) 3.2 mm'));
      ok(open('mode=inch').text.includes('#4 · 0.112 in · 2.8448 mm'));
      // An option the form does not have falls back to the default; a field error stops the calculation.
      ok(open('sz=M7&fit=tight&hd=rivet').text.includes('Clearance hole diameter (D) 3.4 mm'));
      eq(open('kc=-1').ok, false);
      eq(open('kc=0').ok, true);
      eq(open('mode=inch&cl=0').ok, true);
      eq(open('mode=drill&d=0').ok, false);
      eq(open('hd=none&kc=abc').ok, true, 'a hidden field is not validated');
    });
  }],

  ['mechanical page: every size, series, part, inch size and diameter renders steps whose numbers give the result', () => {
    const optionSets = fields.flatMap((f) => (f.options ?? []).map((o) => ({ [f.key]: o.value })));
    const sets = [
      {}, ...optionSets, ...SCREW_SETS, ...INCH_SETS, ...DRILL_SETS,
      { kc: 0 }, { kc: 20, kc_u: 'mil' }, { hd: 'nut', kc: 39.37, kc_u: 'mil' }, { sz: 'M10', fit: 'coarse', hd: 'nut', kc: 2 }, { sz: 'M1.6', fit: 'coarse', hd: 'cap', kc: 0.25 },
      { mode: 'inch', cl: 5 }, { mode: 'inch', usz: 'q14', cl: 4.2 }, { mode: 'inch', usz: 'q14', cl: 100 },
    ];
    const problems = [];
    let checked = 0;
    let lookups = 0;
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        let out;
        try { out = show(set); } catch (e) { problems.push(`${where} threw ${e.message}`); continue; }
        const { r, html, steps, svg } = out;
        if (!r.ok) { problems.push(`${where}: ${r.errors.join()}`); continue; }
        if (/NaN|undefined|Infinity|\[object/.test(visible(html))) problems.push(`${where}: NaN/undefined in the result`);
        if (/\{[a-zA-Z]+\}/.test(visible(html))) problems.push(`${where}: an unfilled placeholder`);
        if (RAW_KEY.test(visible(html))) problems.push(`${where}: an untranslated key ${visible(html).match(RAW_KEY)[0]}`);
        if (!html.includes('class="block steps"') || !html.includes('class="refs"')) problems.push(`${where}: no steps or sources`);
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (/<mi>(frac|sqrt|text|cdot|times)<\/mi>/.test(html)) problems.push(`${where}: an unparsed command`);
        if (!/class="hero-value">[^<]*\S/.test(html)) problems.push(`${where}: no headline value`);
        if (!svg?.startsWith('<svg') || /NaN|undefined|Infinity/.test(svg)) problems.push(`${where}: drawing`);
        // The shortest list is the hole alone: hole, clearance, play and the three steps of the inch drills.
        if (steps.length < 6) problems.push(`${where}: only ${steps.length} steps`);
        for (const s of steps) {
          if (!s.label || !s.sym) problems.push(`${where}: a step without label or formula`);
          if (!s.num) {
            // No arithmetic: a value read from a table, or a statement; either way the step says why.
            lookups++;
            if (!s.note) problems.push(`${where}: step ${s.label} has neither numbers nor a note`);
            continue;
          }
          if (s.sym.includes('d_{tab}') || s.num.includes('d_{tab}')) problems.push(`${where}: step ${s.label} writes a table value as arithmetic`);
          if (!s.res) { problems.push(`${where}: step ${s.label} has no result`); continue; }
          let calc;
          let shown;
          try { calc = evaluate(s.num); shown = evaluate(s.res); } catch (e) { problems.push(`${where}: the checker cannot read ${s.num} = ${s.res} (${e.message})`); continue; }
          checked++;
          // Tighter than the general check: 0.5 %, and no power of ten apart.
          if (!agrees(calc, shown, 0.005) || (shown !== 0 && Math.abs(calc / shown - 1) > 0.005)) problems.push(`${where}: ${s.num} → ${calc}, shown ${s.res}`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    ok(checked > 3000, `expected the steps to be evaluated, got ${checked}`);
    ok(lookups > 800, `expected the table values to be written as lookups, got ${lookups}`);
  }],

  ['mechanical page: the steps of each mode, one by one', () => inEnglishMetric(() => {
    const labels = (set) => show(set).steps.map((s) => s.label).join();
    const step = (set, label) => show(set).steps.find((s) => s.label === label);
    // Screw: the hole and the seat are read from the table (no arithmetic), the rest is calculated.
    eq(labels({}), 'mc_sHole,mc_clear,mc_play,mc_sSeat,mc_sKeepout,mc_sRing,mc_sFracN,mc_sFracUp,mc_sGaugeUp');
    const h = step({}, 'mc_sHole');
    ok(!h.num && h.note === 'mc_stepLookup' && h.sym.includes('d_{tab}') && h.sym.includes('M3') && h.res.includes('3.4 mm'), 'the hole is a lookup');
    const seat = step({}, 'mc_sSeat');
    ok(!seat.num && seat.note === 'mc_stepSeat' && seat.res.includes('7 mm'), 'the seat is a lookup');
    near(evaluate(step({}, 'mc_sKeepout').num), 0.008, 1e-9, 'keep-out 7 mm + 2 · 0.5 mm, in metres');
    near(evaluate(step({}, 'mc_sRing').num), 0.0018, 1e-9, 'ring');
    near(evaluate(step({}, 'mc_clear').num), 0.0004, 1e-9, 'clearance');
    // A nut: s is read, the corner circle is calculated: 2 · 5.5 mm / √3 = 6.350853 mm.
    eq(labels({ hd: 'nut' }), 'mc_sHole,mc_clear,mc_play,mc_sNutS,mc_sSeat,mc_sKeepout,mc_sRing,mc_sFracN,mc_sFracUp,mc_sGaugeUp');
    ok(!step({ hd: 'nut' }, 'mc_sNutS').num && step({ hd: 'nut' }, 'mc_sNutS').res.includes('5.5 mm'), 's is a lookup');
    near(evaluate(step({ hd: 'nut' }, 'mc_sSeat').num), 0.006350853, 1e-6);
    ok(step({ hd: 'nut' }, 'mc_sSeat').res.includes('6.350853 mm'), 'six decimals');
    // Nothing on the board: no seat, keep-out or ring.
    eq(labels({ hd: 'none' }), 'mc_sHole,mc_clear,mc_play,mc_sFracN,mc_sFracUp,mc_sGaugeUp');
    // A margin entered in mil is converted first: 20 mil · 0.0254 mm/mil = 0.508 mm.
    ok(labels({ kc: 20, kc_u: 'mil' }).includes('mc_sSeat,mc_sMargin,mc_sKeepout'), 'conversion step');
    near(evaluate(step({ kc: 20, kc_u: 'mil' }, 'mc_sMargin').num), 0.000508, 1e-9);
    // M10: the hole is above Z, and the step says so instead of naming a drill.
    const noGauge = step({ sz: 'M10' }, 'mc_sGaugeUp');
    ok(!noGauge.num && !noGauge.res && noGauge.note === 'mc_stepNoGaugeUp' && noGauge.sym.includes('10.4902 mm'), 'no gauge drill above Z');
    // Inch: the rule for numbered sizes, both pitches, the hole in both units, then the three drills.
    eq(labels({ mode: 'inch' }), 'mc_sMajor,mc_sMajorMm,mc_sPitchUnc,mc_sPitchUnf,mc_sHoleInch,mc_sHoleIn,mc_sMetricN,mc_sMetricUp,mc_sFracN,mc_sFracUp,mc_sGaugeUp');
    const major = step({ mode: 'inch' }, 'mc_sMajor');
    near(evaluate(major.num), 0.112, 1e-12, '0.060 in + 0.013 in · 4');
    ok(major.sym.includes('0.060 in') && major.sym.includes('0.013 in') && major.sym.includes('N'), 'the rule in symbols');
    near(evaluate(step({ mode: 'inch' }, 'mc_sHoleInch').num), 0.0031448, 1e-9);
    near(evaluate(step({ mode: 'inch' }, 'mc_sMetricUp').num), 0.00315, 1e-9, '63 · 0.05 mm');
    near(evaluate(step({ mode: 'inch' }, 'mc_sFracUp').num), 0.003175, 1e-9, '8/64 · 25.4 mm');
    ok(step({ mode: 'inch' }, 'mc_sFracUp').res.includes('1/8 in'), 'the fraction is named');
    ok(step({ mode: 'inch' }, 'mc_sGaugeUp').sym.includes('#30') && !step({ mode: 'inch' }, 'mc_sGaugeUp').num, 'the gauge drill is a lookup');
    // #0 has no UNC pitch; 1/4 in needs no rule; a clearance in mil or inch is converted.
    ok(!labels({ mode: 'inch', usz: 'n0' }).includes('mc_sPitchUnc'), '#0');
    const quarter = step({ mode: 'inch', usz: 'q14' }, 'mc_sMajor');
    ok(!quarter.num && quarter.note === 'mc_stepQuarter' && quarter.res.includes('0.25 in'), '1/4 in');
    near(evaluate(step({ mode: 'inch', cl: 12, cl_u: 'mil' }, 'mc_sClear').num), 0.0003048, 1e-9);
    near(evaluate(step({ mode: 'inch', cl: 0.012, cl_u: 'in' }, 'mc_sClear').num), 0.0003048, 1e-9);
    ok(!labels({ mode: 'inch' }).includes('mc_sClear'), 'no conversion for mm');
    // Drill: an exact metric match is one step, otherwise the drill below and the one above.
    eq(labels({ mode: 'drill' }), 'mc_sMetricN,mc_sMetricEq,mc_sFracN,mc_sFracDown,mc_sFracUp,mc_sGaugeDown,mc_sGaugeUp,mc_sNearest');
    eq(labels({ mode: 'drill', d: 0.125, d_u: 'in' }), 'mc_sDia,mc_sMetricN,mc_sMetricDown,mc_sMetricUp,mc_sFracN,mc_sFracEq,mc_sGaugeDown,mc_sGaugeUp,mc_sNearest');
    eq(labels({ mode: 'drill', d: 6.35 }), 'mc_sMetricN,mc_sMetricEq,mc_sFracN,mc_sFracEq,mc_sGaugeEq,mc_sNearest');
    near(evaluate(step({ mode: 'drill' }, 'mc_sMetricN').num), 64, 1e-9);
    near(evaluate(step({ mode: 'drill' }, 'mc_sFracDown').num), 0.003175, 1e-9);
    near(evaluate(step({ mode: 'drill', d: 3.3 }, 'mc_sNearest').num), 0, 1e-12);
    near(evaluate(step({ mode: 'drill', d: 3.26, step: '0.1' }, 'mc_sNearest').num), 0.0000039, 1e-6, '#30 is 0.0039 mm above 3.26 mm');
    // Where a side has no drill the step gives the reason.
    const low = show({ mode: 'drill', d: 0.01 }).steps;
    eq(low.filter((s) => !s.num).map((s) => s.note).join(), 'mc_stepNoMetricDown,mc_stepNoFracDown,mc_stepNoGaugeDown,mc_stepGaugeUp');
    eq(step({ mode: 'drill', d: 11 }, 'mc_sGaugeUp').note, 'mc_stepNoGaugeUp');
  })],

  ['mechanical page: headline values, rows, warnings, units and sources', () => inEnglishMetric(() => {
    const hero = (html) => [...html.matchAll(/class="hero-(?:value|sub)">([\s\S]*?)<\/div>/g)].map((h) => h[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim());
    // Defaults: M3, medium, washer, 0.5 mm margin.
    const d = show();
    eq(d.r.holeMm, 3.4);
    eq(hero(d.html).join(' | '), '3.4 mm | M3, Medium series · Fine: 3.2 mm · Coarse: 3.6 mm | 8 mm | seating diameter 7 mm + 2 × 0.5 mm');
    const dt = plain(d.html);
    for (const s of ['ISO 273 holes: fine / medium / coarse 3.2 / 3.4 / 3.6 mm', 'Nominal screw diameter (d) · pitch (P) 3 mm · 0.5 mm', 'Diametral clearance, D − d 0.4 mm · 0.015748 in',
      'Radial play, (D − d) / 2 0.2 mm', 'Seating diameter (ds) 7 mm · 0.27559 in · Plain washer (DIN 125 / ISO 7089)', 'Keep-out diameter (dk) 8 mm', 'Bearing ring, (ds − D) / 2 1.8 mm',
      'First fractional inch drill not below D 9/64 in · 3.5719 mm · 0.14063 in · difference +0.172 mm', 'First number / letter drill not below D #29 · 3.4544 mm · 0.136 in · difference +0.0544 mm']) {
      ok(dt.includes(s), `default result: ${s}`);
    }
    ok(!d.html.includes('class="msg warn"') && !d.html.includes('class="msg error"'), 'no warning by default');
    // Every other option of the screw mode.
    eq(hero(show({ hd: 'cap' }).html)[2], '6.5 mm');
    ok(plain(show({ hd: 'cap' }).html).includes('Bearing ring, (ds − D) / 2 1.05 mm'), 'cap: ring 1.05');
    eq(hero(show({ hd: 'pan' }).html)[2], '7 mm');
    const nut = show({ hd: 'nut' });
    eq(hero(nut.html)[2], '7.3509 mm');
    ok(plain(nut.html).includes('Seating diameter (ds) 6.3509 mm · 0.25003 in · circle through the corners of the hexagon, s = 5.5 mm · e min in the table: 6.01 mm'), 'nut: the corner circle next to e min');
    const none = show({ hd: 'none', kc: '' });
    eq(none.r.ok, true);
    eq(hero(none.html).length, 2, 'one headline value without a seat');
    ok(!plain(none.html).includes('Seating diameter (ds)') && !plain(none.html).includes('Keep-out') && !plain(none.html).includes('Bearing ring,'), 'no seating results');
    // The coarse series warns about the play; the ring warning names the limit.
    const coarse = show({ fit: 'coarse', hd: 'cap' });
    eq(hero(coarse.html)[0], '3.6 mm');
    ok(coarse.html.includes('class="msg warn"') && plain(coarse.html).includes('In the coarse series the screw has 0.6 mm of diametral clearance in its hole (0.3 mm each way)') && plain(coarse.html).includes('Position it by other features'), 'coarse warning');
    ok(plain(coarse.html).includes('Bearing ring, (ds − D) / 2 0.95 mm'), 'coarse: ring 0.95');
    const edge = show({ sz: 'M1.6', fit: 'coarse', hd: 'cap' });
    ok(plain(edge.html).includes('Bearing ring, (ds − D) / 2 0.5 mm') && !plain(edge.html).includes('barely covers'), 'on the limit: no ring warning');
    // No row of the table is below the limit, so the ring warning is shown here with a result that is (0.4 mm).
    const low = plain(page.render({ ...edge.r, ringMm: 0.4, warnings: ['mc_ringLow'] }, edge.v, edge.u));
    ok(low.includes('The bearing ring is 0.4 mm, below the limit of 0.5 mm: the part barely covers the hole. Use a washer or a closer hole series'), 'ring warning');
    // M10: nothing in the gauge above Z. A margin in mil: 7 mm + 2 · 0.508 mm = 8.016 mm.
    ok(plain(show({ sz: 'M10' }).html).includes('First number / letter drill not below D none: the largest letter drill is Z (0.413 in)'), 'no gauge drill for M10');
    near(show({ kc: 20, kc_u: 'mil' }).r.keepoutMm, 8.016, 1e-9);
    eq(show({ kc: 0 }).r.keepoutMm, 7);
    eq(hero(show({ sz: 'M2.5', fit: 'fine' }).html).filter((_, i) => i % 2 === 0).join(' | '), '2.7 mm | 7 mm');
    // Inch: #4 with 0.3 mm.
    const i = show({ mode: 'inch' });
    eq(hero(i.html).join(' | '), '3.1448 mm | #4 · major diameter 2.8448 mm + clearance 0.3 mm · 0.12381 in | 3.15 mm | metric · 0.12402 in · difference +0.0052 mm');
    const it = plain(i.html);
    for (const s of ['Major diameter of the screw (d) #4 · 0.112 in · 2.8448 mm', 'Threads per inch: UNC / UNF 40 / 48', 'Pitch: UNC / UNF 0.635 / 0.5292 mm',
      'First metric drill not below D (step 0.05 mm) 3.15 mm · 0.12402 in · difference +0.0052 mm · nearest', 'First fractional inch drill not below D 1/8 in · 3.175 mm · 0.125 in · difference +0.0302 mm',
      'First number / letter drill not below D #30 · 3.2639 mm · 0.1285 in · difference +0.119 mm', 'close / normal / loose', 'the public tables disagree with each other', 'You enter the clearance']) {
      ok(it.includes(s), `inch result: ${s}`);
    }
    ok(plain(show({ mode: 'inch', usz: 'n0' }).html).includes('Threads per inch: UNC / UNF – / 80 · size #0 has no coarse (UNC) series'), '#0');
    const q = plain(show({ mode: 'inch', usz: 'q14' }).html);
    ok(q.includes('1/4 in · 0.250 in · 6.35 mm') && q.includes('Threads per inch: UNC / UNF 20 / 28'), '1/4 in');
    // 12 mil and 0.012 in are 0.3048 mm: D = 3.1496 mm = 0.124 in.
    near(show({ mode: 'inch', cl: 12, cl_u: 'mil' }).r.holeMm, 3.1496, 1e-9);
    near(show({ mode: 'inch', cl: 0.012, cl_u: 'in' }).r.holeIn, 0.124, 1e-9);
    near(show({ mode: 'inch', cl: 0 }).r.holeMm, 2.8448, 1e-12);
    // Drill: 3.2 mm is a metric drill; the nearest other drill is 1/8 in.
    const f = show({ mode: 'drill' });
    eq(hero(f.html).join(' | '), '3.2 mm | metric · 0.12598 in · exact match | 3.2 mm | metric · 0.12598 in · exact match');
    const ft = plain(f.html);
    for (const s of ['Wanted diameter (d) 3.2 mm · 0.12598 in', 'Metric: largest drill not above d 3.2 mm · 0.12598 in · exact match · nearest',
      'Fractional inch: largest drill not above d 1/8 in · 3.175 mm · 0.125 in · difference −0.025 mm', 'Fractional inch: smallest drill not below d 9/64 in · 3.5719 mm · 0.14063 in · difference +0.372 mm',
      'Number / letter: largest drill not above d #31 · 3.048 mm · 0.12 in · difference −0.152 mm', 'Number / letter: smallest drill not below d #30 · 3.2639 mm · 0.1285 in · difference +0.0639 mm',
      'Nearest drill that is not an exact match 1/8 in · 3.175 mm · 0.125 in · difference −0.025 mm']) {
      ok(ft.includes(s), `drill result: ${s}`);
    }
    // The rows of the nearest drill are set in bold.
    eq((f.html.match(/<tr class="strong"><th scope="row">Metric: /g) ?? []).length, 2, 'both metric rows are the nearest');
    eq((f.html.match(/<tr class="strong">/g) ?? []).length, 2);
    // 0.125 in: the fraction is the headline; 3.26 mm with 0.1 mm steps: a number drill; 5.94 mm: a letter drill.
    const e = show({ mode: 'drill', d: 0.125, d_u: 'in' });
    ok(e.html.includes('class="hero-value">1/8 <span class="u">in</span>'), 'fraction as headline');
    eq(hero(e.html)[1], 'fractional inch · 3.175 mm · 0.125 in · exact match');
    eq(hero(show({ mode: 'drill', d: 3.26, step: '0.1' }).html).slice(0, 2).join(' | '), '#30 | number · 3.2639 mm · 0.1285 in · difference +0.0039 mm');
    eq(hero(show({ mode: 'drill', d: 5.94, step: '0.1' }).html).slice(0, 2).join(' | '), 'A | letter · 5.9436 mm · 0.234 in · difference +0.0036 mm');
    // 3.26 mm: the nearest drill (#30, 3.2639 mm) is above, so both headlines name it.
    // 3.21 mm: the nearest is 3.2 mm below; the nearest that is not below is 3.25 mm.
    eq(hero(show({ mode: 'drill', d: 3.26 }).html).filter((_, k) => k % 2 === 0).join(' | '), '#30 | #30');
    eq(hero(show({ mode: 'drill', d: 3.21 }).html).filter((_, k) => k % 2 === 0).join(' | '), '3.2 mm | 3.25 mm');
    // Sides without a drill say why.
    ok(plain(show({ mode: 'drill', d: 11 }).html).includes('Number / letter: smallest drill not below d none: the largest letter drill is Z (0.413 in)'), 'above Z');
    const tiny = plain(show({ mode: 'drill', d: 0.01 }).html);
    for (const s of ['none: the diameter is below one step (0.05 mm)', 'none: the diameter is below 1/64 in (0.39688 mm)', 'none: the smallest number drill is #80 (0.0135 in)']) ok(tiny.includes(s), s);
    ok(plain(show({ mode: 'drill', d: 3.25, step: '0.1' }).html).includes('Metric: largest drill not above d 3.2 mm') , 'the step is used');
    // Engine errors reach the page as messages, with a drawing of symbols.
    for (const [set, text] of [[{ mode: 'drill', d: 5000 }, 'up to 1000 mm'], [{ kc: -1 }, 'zero or more'], [{ mode: 'drill', d: 0 }, 'greater than zero'], [{ mode: 'drill', step: 'x' }, 'at least 0.001 mm'], [{ sz: 'M7' }, 'Unknown screw size']]) {
      const bad = show(set);
      eq(bad.r.ok, false, JSON.stringify(set));
      ok(bad.html.includes('class="msg error"') && plain(bad.html).includes(text) && bad.svg.startsWith('<svg'), `${JSON.stringify(set)}: ${plain(bad.html)}`);
    }
    // Sources: each mode cites what it uses, in the words of the brief; the gauge table everywhere.
    eq([...new Set([...REFS.screw, ...REFS.inch, ...REFS.drill])].sort().join('|'), [...BRIEF_REFS].sort().join('|'));
    eq(REFS.screw.join('|'), [BRIEF_REFS[0], BRIEF_REFS[1], BRIEF_REFS[2], BRIEF_REFS[4]].join('|'));
    eq(REFS.inch.join('|'), [BRIEF_REFS[3], BRIEF_REFS[4]].join('|'));
    eq(REFS.drill.join('|'), BRIEF_REFS[4]);
    for (const mode of ['screw', 'inch', 'drill']) {
      const html = show({ mode }).html;
      const refs = html.match(/<p class="refs">([\s\S]*?)<\/p>/)[1];
      eq(refs, REFS[mode].join(' · '), `${mode}: sources with the steps`);
      // The notes: the finished hole and the drill systems in every mode, the screw notes in the screw mode.
      const text = plain(html);
      ok(text.includes('A board drawing gives the finished hole diameter') && text.includes('Number and letter drills are defined by a table'), `${mode}: notes`);
      eq(text.includes('Countersunk screws are not covered') && text.includes('exposed copper'), mode === 'screw', `${mode}: screw notes`);
      eq(text.includes('close / normal / loose'), mode === 'inch', `${mode}: inch note`);
      eq((html.match(/<p class="note">/g) ?? []).length, { screw: 4, inch: 3, drill: 2 }[mode], `${mode}: number of notes`);
    }
    // Readers who prefer mil get the lengths in mil first; drills keep their own names.
    setPref('units', 'imperial');
    try {
      const imp = show();
      eq(hero(imp.html).join(' | '), '133.9 mil | M3, Medium series · Fine: 126 mil · Coarse: 141.7 mil | 315 mil | seating diameter 275.6 mil + 2 × 19.69 mil');
      ok(plain(imp.html).includes('Keep-out diameter (dk) 315 mil · 8 mm · 0.31496 in') && plain(imp.html).includes('9/64 in · 3.5719 mm · 0.14063 in · difference +6.77 mil'), 'mil first');
      ok(imp.svg.includes('>D = 133.9 mil · hole<'), 'drawing in mil');
      for (const set of [{ mode: 'inch' }, { mode: 'drill' }, { hd: 'nut', fit: 'coarse' }]) ok(!/NaN|undefined/.test(visible(show(set).html)), JSON.stringify(set));
    } finally {
      setPref('units', 'metric');
    }
  })],

  ['mechanical page: the tables mark the active row and column', () => inEnglishMetric(() => {
    const table = (html) => html.match(/<div class="table-scroll"><table class="grid">[\s\S]*?<\/table><\/div>/)?.[0] ?? '';
    const bodyRows = (tbl) => [...tbl.split('<tbody>')[1].matchAll(/<tr( class="on-row")?><th scope="row">([^<]*)<\/th>([\s\S]*?)<\/tr>/g)].map((m) => ({ on: !!m[1], name: m[2], cells: m[3] }));
    const cellsOf = (row) => [...row.cells.matchAll(/<td(?: class="([^"]*)")?>([^<]*)<\/td>/g)].map((m) => ({ cls: m[1] ?? '', text: m[2] }));
    // Screw: all nine sizes; the row of the size and the column of the series, the hole where they cross.
    for (const s of METRIC_SCREWS) {
      for (const fit of FITS) {
        const tbl = table(show({ sz: s.size, fit }).html);
        const rowsOf = bodyRows(tbl);
        eq(rowsOf.map((r) => r.name).join(), METRIC_SCREWS.map((x) => x.size).join(), 'all sizes');
        eq(rowsOf.filter((r) => r.on).map((r) => r.name).join(), s.size, 'one active row');
        const col = 1 + FITS.indexOf(fit); // after the pitch
        const heads = [...tbl.matchAll(/<th scope="col"( class="on-col")?>([^<]*)<\/th>/g)];
        eq(heads.length, 10);
        eq(heads.filter((h) => h[1]).map((h) => h[2]).join(), `Hole: ${fit}`, 'one active column');
        for (const r of rowsOf) {
          const cells = cellsOf(r);
          eq(cells.length, 9);
          eq(cells.map((c, k) => (c.cls ? `${k}:${c.cls}` : '')).filter(Boolean).join(), `${col}:${r.on ? 'hit' : 'on-col'}`, `${s.size} ${fit}: marks in row ${r.name}`);
          // The cells are the table of the brief.
          eq(cells.map((c) => Number(c.text)).join(' '), TABLE[r.name].join(' '), `row ${r.name}`);
        }
        eq((tbl.match(/class="hit"/g) ?? []).length, 1);
        ok(tbl.includes(`<td class="hit">${s.holeMm[fit]}</td>`), `${s.size} ${fit}: the marked cell is the hole`);
      }
    }
    // Inch: all eleven sizes, the row of the size.
    for (const s of INCH_SCREWS) {
      const rowsOf = bodyRows(table(show({ mode: 'inch', usz: s.key }).html));
      eq(rowsOf.map((r) => r.name).join(), '#0,#1,#2,#3,#4,#5,#6,#8,#10,#12,1/4 in');
      eq(rowsOf.filter((r) => r.on).length, 1);
      const on = rowsOf.find((r) => r.on);
      eq(on.name, s.number === null ? '1/4 in' : s.name);
      const [name, major, unc, unf] = INCH[s.key];
      const cells = cellsOf(on).map((c) => c.text);
      eq(Number(cells[0]), major, name);
      near(Number(cells[1]), major * 25.4, 1e-4, `${name} in mm`);
      eq(`${cells[2]}/${cells[3]}`, `${unc ?? '–'}/${unf}`, `${name}: threads per inch`);
      near(Number(cells[5]), 25.4 / unf, 1e-3, `${name}: UNF pitch`);
      eq(cellsOf(on)[0].cls, 'hit');
    }
    // Drill: four rows below, the wanted diameter, four rows above, sorted.
    const near32 = bodyRows(table(show({ mode: 'drill' }).html));
    eq(near32.map((r) => r.name).join(' | '), '3.05 mm | 3.1 mm | 3.15 mm | 1/8 in | 3.2 mm · wanted diameter d | 3.25 mm | #30 | 3.3 mm | 3.35 mm');
    eq(near32.map((r) => (r.on ? 1 : 0)).join(''), '000010000');
    eq(cellsOf(near32[4]).map((c) => `${c.cls}:${c.text}`).join(' '), ':metric hit:3.2 :0.12598 :0');
    eq(cellsOf(near32[3]).map((c) => c.text).join(' '), 'fractional inch 3.175 0.125 −0.025');
    eq(cellsOf(near32[6]).map((c) => c.text).join(' '), 'number 3.2639 0.1285 +0.0639');
    for (const set of [{ d: 3.26 }, { d: 6.35 }, { d: 0.01 }, { d: 11 }, { d: 999 }, { d: 0.3, step: '0.1' }]) {
      const rowsOf = bodyRows(table(show({ mode: 'drill', ...set }).html));
      eq(rowsOf.filter((r) => r.on).length, 1, `${JSON.stringify(set)}: the wanted diameter is marked once`);
      const sizes = rowsOf.map((r) => Number(cellsOf(r)[1].text));
      ok(sizes.every((mm, k) => !k || mm >= sizes[k - 1]), `${JSON.stringify(set)}: sorted (${sizes.join()})`);
      const at = rowsOf.findIndex((r) => r.on);
      ok(at <= 4 && rowsOf.length - 1 - at === 4, `${JSON.stringify(set)}: up to four below, four above`);
      eq(cellsOf(rowsOf[at])[1].cls, 'hit');
    }
    // Without an exact drill the wanted diameter has a row of its own; drills of one size share a row.
    const off = bodyRows(table(show({ mode: 'drill', d: 3.26 }).html));
    eq(off[4].name, 'wanted diameter d');
    eq(cellsOf(off[4]).map((c) => c.text).join(' '), '– 3.26 0.12835 0');
    eq(bodyRows(table(show({ mode: 'drill', d: 6.35 }).html))[4].name, '6.35 mm = 1/4 in = E · wanted diameter d');
    ok(table(show({ mode: 'drill', d: 6.35 }).html).includes('metric / fractional inch / letter'), 'the systems of a shared row');
  })],

  ['mechanical page: drawings are to scale and stay clean in TR and EN', () => inEnglishMetric(() => {
    const sets = [
      {}, ...SCREW_SETS.filter((_, k) => k % 7 === 0), { hd: 'nut' }, { hd: 'none' }, { kc: 0 }, { kc: 1000 }, { kc: 1e-9 }, { sz: 'M10', hd: 'nut', kc: 250, kc_u: 'mil' },
      ...INCH_SETS.filter((_, k) => k % 5 === 0), { mode: 'inch', cl: 0 }, { mode: 'inch', cl: 1000 }, { mode: 'inch', usz: 'n0', cl: 1e-9 }, { mode: 'inch', usz: 'q14', cl: 39, cl_u: 'in' },
      ...DRILL_SETS, { mode: 'drill', d: 1e-9 }, { mode: 'drill', d: 1000 }, { mode: 'drill', d: 39.37, d_u: 'in' }, { mode: 'drill', d: 1e-300 },
      // Invalid input: the drawing falls back to symbols.
      { kc: -1 }, { kc: '' }, { kc: 'x', hd: 'nut' }, { kc: 1e9 }, { sz: 'M7' }, { sz: 'M7', fit: 'x', hd: 'y' }, { mode: 'inch', cl: -1 }, { mode: 'inch', cl: '' }, { mode: 'inch', usz: 'zz' },
      { mode: 'inch', usz: 'q14', cl: 1e12 }, { mode: 'drill', d: 0 }, { mode: 'drill', d: '' }, { mode: 'drill', d: -3 }, { mode: 'drill', d: 1e9 }, { mode: 'drill', step: 'x' }, { mode: 'x' },
    ];
    const problems = [];
    const counts = new Map();
    inBothLanguages((lang) => {
      for (const set of sets) {
        const key = JSON.stringify(set);
        let out;
        try { out = show(set); } catch (e) { problems.push(`${lang} ${key} threw ${e.message}`); continue; }
        if (!out.svg?.startsWith('<svg')) { problems.push(`${lang} ${key} drew nothing`); continue; }
        for (const p of svgProblems(out.svg)) problems.push(`${lang} ${key}: ${p}`);
        const count = geometryCount(out.svg);
        if (counts.has(key) && counts.get(key) !== count) problems.push(`${key}: geometry differs between TR and EN`);
        counts.set(key, count);
        const mode = set.mode === 'inch' || set.mode === 'drill' ? set.mode : 'screw';
        const aria = page.strings[lang][{ screw: 'mc_dgAriaScrew', inch: 'mc_dgAriaInch', drill: 'mc_dgAriaDrill' }[mode]];
        if (!out.svg.includes(`aria-label="${aria}"`)) problems.push(`${lang} ${key}: aria-label`);
        // Live values only with a result; without one every circle is named by its symbol.
        if (out.r.ok !== out.svg.includes('class="val"')) problems.push(`${lang} ${key}: live values do not follow the result`);
        if (out.r.ok === out.svg.includes('class="sym"')) problems.push(`${lang} ${key}: symbols do not follow the result`);
        if (RAW_KEY.test(out.svg)) problems.push(`${lang} ${key}: an untranslated key`);
        const labels = labelsOf(out.svg);
        if (labels.length !== circlesOf(out.svg).filter(([cls]) => cls !== 'leader').length + (out.svg.includes('<polygon') ? 1 : 0)) problems.push(`${lang} ${key}: a circle without a label`);
        if (labels.some((s) => s.length > 40)) problems.push(`${lang} ${key}: a label is too long for the drawing (${labels.join(' | ')})`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);

    /** The radii are in the ratio of the diameters (drawn to 0.1 px). */
    const toScale = (svgText, classes, diameters, label) => {
      const cs = circlesOf(svgText).filter(([cls]) => cls !== 'leader' || classes.includes('leader'));
      eq(cs.map(([cls]) => cls).join(), classes.join(), `${label}: circles`);
      const scale = cs[0][1] / diameters[0];
      cs.forEach(([, r], k) => ok(Math.abs(r - diameters[k] * scale) <= 0.07, `${label}: circle ${k} has r ${r}, to scale ${diameters[k] * scale}`));
      eq(cs[0][1], 94, `${label}: the largest circle fills the drawing`);
    };
    // Screw: keep-out 8 (dashed), seat 7, hole 3.4, screw 3.
    const d = show();
    toScale(d.svg, ['dim', 'soft', 'hole', 'zone'], [8, 7, 3.4, 3], 'default');
    eq(labelsOf(d.svg).join(' | '), 'dk = 8 mm · keep-out | ds = 7 mm · washer | D = 3.4 mm · hole | d = 3 mm · screw M3');
    ok(!d.svg.includes('<polygon'), 'a washer is round');
    setLang('tr');
    eq(labelsOf(show().svg).join(' | '), 'dk = 8 mm · yasak bölge | ds = 7 mm · pul | D = 3,4 mm · delik | d = 3 mm · vida M3');
    eq(labelsOf(show({ mode: 'drill' }).svg).join(' | '), '3,25 mm · üstteki matkap | d = 3,2 mm · aranan çap, tam eşleşme | 1/8 in · alttaki matkap');
    setLang('en');
    toScale(show({ hd: 'cap', sz: 'M6', fit: 'coarse', kc: 2 }).svg, ['dim', 'soft', 'hole', 'zone'], [14, 10, 7, 6], 'M6 cap');
    // A nut is a hexagon with its corners on the seating circle (d_s = 6.3509): six points, the first at radius r.
    const nut = show({ hd: 'nut' });
    toScale(nut.svg, ['dim', 'leader', 'hole', 'zone'], [7.350853, 6.350853, 3.4, 3], 'nut');
    const pts = nut.svg.match(/<polygon class="soft" points="([^"]*)"/)[1].split(' ').map((p) => p.split(',').map(Number));
    eq(pts.length, 6);
    const rSeat = circlesOf(nut.svg)[1][1];
    for (const [x, y] of pts) near(Math.hypot(x - 118, y - 120), rSeat, 2e-3, 'a corner on the seating circle');
    ok(labelsOf(nut.svg)[1] === 'ds = 6.3509 mm · nut corners', labelsOf(nut.svg)[1]);
    // Nothing on the board: the hole and the screw only.
    const none = show({ hd: 'none' });
    toScale(none.svg, ['hole', 'zone'], [3.4, 3], 'none');
    eq(labelsOf(none.svg).join(' | '), 'D = 3.4 mm · hole | d = 3 mm · screw M3');
    // Inch: the hole 3.1448 and the major diameter 2.8448.
    const i = show({ mode: 'inch' });
    toScale(i.svg, ['hole', 'zone'], [3.1448, 2.8448], 'inch');
    eq(labelsOf(i.svg).join(' | '), 'D = 3.1448 mm · hole | d = 2.8448 mm · screw #4');
    ok(labelsOf(show({ mode: 'inch', usz: 'q14' }).svg)[1] === 'd = 6.35 mm · screw 1/4 in', '1/4 in');
    // Drill: the next larger drill 3.25, the wanted 3.2 (dashed), the next smaller 1/8 in = 3.175.
    const f = show({ mode: 'drill' });
    toScale(f.svg, ['soft', 'dim', 'hole'], [3.25, 3.2, 3.175], 'drill 3.2');
    eq(labelsOf(f.svg).join(' | '), '3.25 mm · drill above | d = 3.2 mm · wanted, exact match | 1/8 in · drill below');
    const g = show({ mode: 'drill', d: 3.26 });
    toScale(g.svg, ['soft', 'dim', 'hole'], [3.2639, 3.26, 3.25], 'drill 3.26');
    eq(labelsOf(g.svg).join(' | '), '#30 · drill above | d = 3.26 mm · wanted diameter | 3.25 mm · drill below');
    toScale(show({ mode: 'drill', d: 0.01 }).svg, ['soft', 'dim'], [0.05, 0.01], 'nothing below');
    ok(labelsOf(show({ mode: 'drill', d: 6.3, step: '0.1' }).svg)[0] === '1/4 in = E · drill above', 'two drills of one size');
    // Without a result: the choices still show, by symbol.
    eq(labelsOf(show({ kc: -1, hd: 'cap' }).svg).join(' | '), 'dk · keep-out | ds · cap head | D · hole | d · screw M3');
    eq(labelsOf(show({ mode: 'inch', usz: 'n10', cl: -1 }).svg).join(' | '), 'D · hole | d · screw #10');
    eq(labelsOf(show({ mode: 'drill', d: 0 }).svg).join(' | '), 'D↑ · drill above | d · wanted diameter | D↓ · drill below');
    ok(!/ = /.test(show({ mode: 'drill', d: 0 }).svg.replace(/aria-label="[^"]*"/, '')), 'no value without a result');
  })],

  ['mechanical page: Turkish and English strings match, and every key the page uses exists', () => inEnglishMetric(() => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(mc_|ok_mc_|warn_mc_|err_mc_)/.test(k)), 'all keys carry the mc_ prefix, so no other page is overwritten');
    // Every message key the engine can return has a text.
    for (const k of ['mc_option', 'mc_nonneg', 'mc_positive', 'mc_step', 'mc_range']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['mc_ringLow', 'mc_coarse']) ok(en.has(`warn_${k}`), `warn_${k}`);
    // The same placeholders in both languages.
    const holes = (s) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join();
    for (const k of tr) eq(holes(page.strings.tr[k]), holes(page.strings.en[k]), `placeholders of ${k}`);
    // Labels, info texts and option labels of the form.
    const used = new Set();
    for (const s of page.sections) {
      ok(s.title === 'sectionSetup' || en.has(s.title), `section ${s.title}`);
      if (s.title !== 'sectionSetup') used.add(s.title);
      for (const f of s.fields) {
        for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).filter((o) => !o.raw).map((o) => o.label)]) {
          ok(k === undefined || en.has(k), `${f.key}: ${k}`);
          if (k) used.add(k);
        }
      }
    }
    // Turkish wording of the app: "adım (pitch)", plain words for the parts.
    ok(!Object.values(page.strings.tr).some((s) => /hatve/i.test(s)), 'no "hatve" in the Turkish strings');
    eq(page.strings.tr.mc_tPitch, 'Adım (pitch)');
    for (const word of ['vida', 'delik', 'matkap', 'pul', 'somun', 'başlı', 'boşluğu', 'Adım (pitch)']) ok(Object.values(page.strings.tr).some((s) => s.includes(word)), `Turkish: ${word}`);
    // The numbers written in the texts are the ones the engine uses.
    for (const l of ['tr', 'en']) {
      const sep = l === 'tr' ? ',' : '.';
      const s = page.strings[l];
      const num = (x) => String(x).replace('.', sep);
      ok(s.mc_stepNoGaugeUp.includes(`${num(GAUGE_DRILLS[105].inch)} in`) && s.mc_stepNoGaugeUp.includes('Z'), `${l}: the largest gauge drill`);
      ok(s.mc_stepNoGaugeDown.includes(`${num(GAUGE_DRILLS[0].inch)} in`) && s.mc_stepNoGaugeDown.includes('#80'), `${l}: the smallest gauge drill`);
      ok(s.err_mc_step.includes(`${num(STEP_MIN_MM)} mm`), `${l}: the smallest step`);
      ok(s.err_mc_range.includes(`${DIAMETER_MAX_MM} mm`), `${l}: the largest diameter`);
      eq(`${s.mc_step005}|${s.mc_step01}`, METRIC_STEPS_MM.map((x) => `${num(x)} mm`).join('|'), `${l}: the step options`);
      ok(METRIC_STEPS_MM.every((x) => s.mc_stepInfo.includes(`${num(x)} mm`)), `${l}: the steps in the info text`);
    }
    // No untranslated key and no unfilled placeholder shows up in a rendered result or drawing,
    // and every string of the page is used by some result, drawing or form element.
    const edge = show({ sz: 'M1.6', fit: 'coarse', hd: 'cap' });
    const sets = [{}, { hd: 'cap' }, { hd: 'pan' }, { hd: 'nut', fit: 'coarse' }, { hd: 'none', fit: 'fine' }, { sz: 'M10', kc: 20, kc_u: 'mil' }, { kc: -1 }, { sz: 'M7' },
      { mode: 'inch' }, { mode: 'inch', usz: 'n0', cl: 12, cl_u: 'mil' }, { mode: 'inch', usz: 'q14', cl: 9 }, { mode: 'inch', cl: -1 },
      { mode: 'drill' }, { mode: 'drill', d: 3.26 }, { mode: 'drill', d: 0.125, d_u: 'in' }, { mode: 'drill', d: 6.35 }, { mode: 'drill', d: 5.94, step: '0.1' }, { mode: 'drill', d: 11 }, { mode: 'drill', d: 0.01 },
      { mode: 'drill', d: 0 }, { mode: 'drill', d: 5000 }, { mode: 'drill', step: 'x' }];
    inBothLanguages((lang) => {
      const dict = page.strings[lang];
      const outputs = sets.map((set) => [JSON.stringify(set), show(set)]).map(([key, out]) => [key, `${out.html} ${out.svg}`]);
      // The ring warning cannot come from the table (see the engine test); it is rendered from a result that has it.
      outputs.push(['ring warning', page.render({ ...edge.r, ringMm: 0.4, warnings: ['mc_ringLow', 'mc_coarse'] }, edge.v, edge.u)]);
      for (const [key, both] of outputs) {
        const shown = both.replace(/data-hl="[^"]*"/g, '');
        ok(!RAW_KEY.test(shown), `${lang} ${key}: an untranslated key is shown (${shown.match(RAW_KEY)?.[0]})`);
        ok(!/\{[a-zA-Z]+\}/.test(visible(shown)), `${lang} ${key}: an unfilled placeholder is shown`);
        // A string counts as used when the text before its first placeholder appears (as HTML or as SVG text).
        const text = shown.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        for (const k of tr) if (!used.has(k) && text.includes(dict[k].split('{')[0])) used.add(k);
      }
    });
    eq(tr.filter((k) => !used.has(k)).join(), '', 'strings that nothing shows');
  })],
];
