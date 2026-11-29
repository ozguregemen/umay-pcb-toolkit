// Radiated-emission estimate of the EMC helpers: radiated() and radLimit() in
// src/engine/emc.js, and the mode "rad" of src/pages/emc.js.
// Expected values are worked out by hand in the comments. The pinned example is
// a published one: 8 µA of common-mode current per conductor on a 1 m cable at
// 30 MHz gives 100 µV/m at 3 m (B. Adamczyk, In Compliance Magazine, 2020).

import { near, eq, ok } from '../assert.js';
import { radiated, radLimit, dbMicrovolt, RAD_LIMITS, RAD_LOOP, RAD_CABLE, C0, stitching, slot, lcFilter } from '../../src/engine/emc.js';
import { registerStrings, setLang, getLang, dictionaries } from '../../src/i18n.js';
import { stepsTrace, parseNumber, renderStatic } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/emc.js';

registerStrings(page.strings);

// The default cable: 50 MHz, clamp reading 5 µA, 1 m, measured at 3 m above a reflecting ground, FCC Class B.
const cable = (o = {}) => radiated({ source: 'cable', fHz: 50e6, currentA: 5e-6, lengthM: 1, distanceM: 3, reflection: true, limit: 'fccb', ...o });
// A loop: 100 MHz, 20 mA, 1 cm², the same site and limit.
const loop = (o = {}) => radiated({ source: 'loop', fHz: 100e6, currentA: 20e-3, areaM2: 1e-4, distanceM: 3, reflection: true, limit: 'fccb', ...o });
const uv = (r) => r.fieldVm * 1e6; // µV/m
const err = (r) => (r.ok ? 'ok' : r.errors.join());
const MHZ = 1e6;

/** True when no number anywhere in the result is NaN or infinite. */
function finiteAll(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(finiteAll);
  return true;
}

// ---- Page helpers: field values as the form would hold them ----
const fields = page.sections.flatMap((s) => s.fields);
const field = (key) => fields.find((f) => f.key === key);
const RAD_KEYS = ['rxs', 'rf', 'ric', 'rxl', 'rid', 'ra', 'rxd', 'rg', 'rlim'];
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
/** Render one set of inputs of the radiated-emission mode: result, HTML, the recorded steps and the drawing. */
function show(set) {
  const { v, u } = inputs({ mode: 'rad', ...set });
  const r = page.compute(v, u);
  const seen = [];
  stepsTrace.record = (items) => seen.push(...items);
  let html;
  try { html = page.render(r, v, u); } finally { stepsTrace.record = null; }
  return { r, html, steps: seen, svg: page.diagram(v, u, r.ok === false ? undefined : r) };
}
function inLang(lang, fn) {
  const before = getLang();
  setLang(lang);
  try { return fn(); } finally { setLang(before); }
}
function inBothLanguages(fn) {
  for (const l of ['tr', 'en']) inLang(l, () => fn(l));
}
const visible = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const count = (html, part) => html.split(part).length - 1;
/** The fields the form shows for a set of values. */
const shown = (set) => {
  const { v } = inputs(set);
  return page.sections.filter((s) => !s.show || s.show(v)).flatMap((s) => s.fields).filter((f) => !f.show || f.show(v)).map((f) => f.key).join();
};

/** Problems of a drawing: a missing number, a comma in geometry, a shape of negative size or outside the drawing. */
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

export const cases = [
  ['emc radiated: the published check, 8 µA per conductor on a 1 m cable at 30 MHz gives 100 µV/m at 3 m', () => {
    // A clamp around the whole cable reads I = 2·I_C = 16 µA, so I_C = 8 µA.
    // E = 1.257e-6 · 8e-6 A · 30e6 Hz · 1 m / 3 m = 1.0056e-4 V/m = 100.56 µV/m (free space)
    // 20·log10(100.56) = 40.0485 dBµV/m; FCC Class B at 30 MHz: 100 µV/m = 40 dBµV/m → margin −0.0485 dB: fails by a hair.
    const r = cable({ fHz: 30e6, currentA: 16e-6, reflection: false });
    eq(r.ok, true);
    eq(r.source, 'cable');
    near(r.icA, 8e-6, 1e-12);
    near(uv(r), 100.56, 1e-12);
    eq(uv(r).toFixed(2), '100.56');
    near(r.levelDb, 40.04851, 1e-6);
    eq(r.levelDb.toFixed(2), '40.05');
    eq(r.factor, 1);
    eq(r.reflection, false);
    eq(r.freeVm, r.fieldVm);
    eq(r.limitId, 'fccb');
    eq(r.limit.tableUv, 100);
    eq(r.limit.tableDistanceM, 3);
    eq(r.limit.converted, false);
    near(r.limit.fieldVm, 100e-6, 1e-12);
    near(r.limit.levelDb, 40, 1e-12);
    near(r.limit.marginDb, -0.048505, 1e-4);
    eq(r.limit.marginDb.toFixed(2), '-0.05');
    eq(r.limit.pass, false);
    eq(r.warnings.join(), 'em_rOverCable');
    // The largest clamp reading that still meets the limit: 16 µA · 100 / 100.56 = 15.911 µA, 7.955 µA per conductor.
    near(r.limit.maxCurrentA, 15.9109e-6, 1e-5);
    near(r.limit.maxIcA, 7.95545e-6, 1e-5);
    // The constants are the published ones; with the clamp reading the constant is half: 0.6285e-6.
    eq(RAD_CABLE, 1.257e-6);
    eq(RAD_LOOP, 1.316e-14);
    near(r.fieldVm, (0.6285e-6 * 16e-6 * 30e6 * 1) / 3, 1e-12);
    // With exactly 100 µV/m (I_C = 7.955 µA) the limit is met.
    eq(cable({ fHz: 30e6, currentA: 15.9e-6, reflection: false }).limit.pass, true);
  }],

  ['emc radiated: the default cable (50 MHz, clamp 5 µA, 1 m, 3 m, ground reflection, FCC Class B)', () => {
    // I_C = 2.5 µA. Free space: 1.257e-6 · 2.5e-6 · 50e6 · 1 / 3 = 5.2375e-5 V/m = 52.375 µV/m.
    // With the reflection: 104.75 µV/m = 20·log10(104.75) = 40.4031 dBµV/m.
    // Limit 100 µV/m (40.00 dBµV/m): margin 20·log10(100 / 104.75) = −0.4031 dB.
    const r = cable();
    eq(r.ok, true);
    near(r.icA, 2.5e-6, 1e-12);
    near(r.freeVm * 1e6, 52.375, 1e-12);
    near(uv(r), 104.75, 1e-12);
    eq(r.factor, 2);
    near(r.levelDb, 40.40308, 1e-6);
    eq(r.levelDb.toFixed(2), '40.40');
    near(r.freeDb, 34.38248, 1e-6);
    near(r.limit.fieldVm * 1e6, 100, 1e-12);
    near(r.limit.levelDb, 40, 1e-12);
    near(r.limit.marginDb, -0.403081, 1e-5);
    eq(r.limit.marginDb.toFixed(2), '-0.40');
    eq(r.limit.pass, false);
    // Largest clamp current: 5 µA · 100 / 104.75 = 4.7733 µA (2.3866 µA per conductor).
    near(r.limit.maxCurrentA, 4.77327e-6, 1e-6);
    eq((r.limit.maxCurrentA * 1e6).toFixed(3), '4.773');
    near(r.limit.maxIcA, r.limit.maxCurrentA / 2, 1e-15);
    // λ = 299 792 458 / 50e6 = 5.99585 m; λ/4 = 1.49896 m; λ/(2π) = 0.95427 m: a 1 m cable is short, 3 m is in the far field.
    eq(C0, 299792458);
    near(r.lambda, 5.99584916, 1e-9);
    near(r.quarterM, 1.49896229, 1e-9);
    near(r.nearM, 0.95426903, 1e-8);
    near(r.tenthM, 0.599584916, 1e-9);
    eq(`${r.lambda.toFixed(3)}/${r.quarterM.toFixed(3)}/${r.nearM.toFixed(3)}`, '5.996/1.499/0.954');
    eq(r.short, true);
    eq(r.farField, true);
    eq(r.warnings.join(), 'em_rOverCable', 'no length or near-field warning');
    // The current that meets the limit gives the limit; a little less passes, a little more fails.
    near(cable({ currentA: r.limit.maxCurrentA }).limit.marginDb, 0, 1e-9);
    eq(cable({ currentA: 4.77e-6 }).limit.pass, true);
    eq(cable({ currentA: 4.78e-6 }).limit.pass, false);
    ok(cable({ currentA: 4.77e-6 }).limit.marginDb > 0 && cable({ currentA: 4.78e-6 }).limit.marginDb < 0, 'positive margin = below the limit');
    eq(cable({ currentA: 4.77e-6 }).warnings.join(), '');
    // Source, reflection and limit take their defaults when left out.
    const bare = radiated({ fHz: 50e6, currentA: 5e-6, lengthM: 1, distanceM: 3 });
    eq(`${bare.source}/${bare.reflection}/${bare.limitId}/${bare.limit}`, 'cable/true/none/null');
    eq(bare.fieldVm, r.fieldVm);
    ok(finiteAll(r) && finiteAll(bare), 'finite');
  }],

  ['emc radiated: a small loop (100 MHz, 20 mA, 1 cm², 3 m)', () => {
    // Free space: 1.316e-14 · 0.02 A · (1e8 Hz)² · 1e-4 m² / 3 m = 8.7733e-5 V/m = 87.73 µV/m.
    // With the reflection: 175.47 µV/m = 44.884 dBµV/m. FCC Class B at 100 MHz: 150 µV/m = 43.522 dBµV/m → margin −1.362 dB.
    const r = loop();
    eq(r.ok, true);
    eq(r.source, 'loop');
    near(r.freeVm * 1e6, 87.7333, 1e-6);
    near(uv(r), 175.4667, 1e-6);
    eq(uv(r).toFixed(2), '175.47');
    eq(r.levelDb.toFixed(2), '44.88');
    near(r.levelDb, 44.88389, 1e-6);
    eq(r.limit.tableUv, 150);
    eq(r.limit.levelDb.toFixed(2), '43.52');
    near(r.limit.marginDb, -1.362067, 1e-5);
    eq(r.limit.marginDb.toFixed(2), '-1.36');
    eq(r.limit.pass, false);
    // Largest current 20 mA · 150 / 175.47 = 17.10 mA; largest area at 20 mA: 1 cm² · 150 / 175.47 = 0.855 cm².
    near(r.limit.maxCurrentA, 17.09726e-3, 1e-6);
    eq((r.limit.maxCurrentA * 1e3).toFixed(2), '17.10');
    near(r.limit.maxAreaM2, 0.8548632e-4, 1e-6);
    eq((r.limit.maxAreaM2 * 1e4).toFixed(3), '0.855');
    eq(r.limit.maxIcA, undefined);
    eq(r.icA, undefined, 'a loop has no per-conductor current');
    // Free space.
    const free = loop({ reflection: false });
    eq((free.fieldVm * 1e6).toFixed(2), '87.73');
    eq(free.fieldVm, r.freeVm);
    eq(free.limit.pass, true, '87.73 µV/m is below 150 µV/m');
    near(free.limit.marginDb, 4.658533, 1e-5); // 20·log10(150 / 87.7333)
    // √A = 10 mm against λ/10 = 0.2998 m: electrically small.
    near(r.sideM, 0.01, 1e-12);
    near(r.tenthM, 0.2997925, 1e-6);
    eq(r.short, true);
    eq(r.warnings.join(), 'em_rOverLoop');
    // Both inverse results give the limit back.
    near(loop({ currentA: r.limit.maxCurrentA }).limit.marginDb, 0, 1e-9);
    near(loop({ areaM2: r.limit.maxAreaM2 }).limit.marginDb, 0, 1e-9);
    ok(finiteAll(r), 'finite');
  }],

  ['emc radiated: limit tables, their bands and the band edges', () => {
    const at = (id, mhz) => radLimit(id, mhz * MHZ);
    // FCC 47 CFR 15.109(a), Class B at 3 m, and (b), Class A at 10 m, in µV/m.
    eq([60, 100, 500, 2000].map((f) => at('fccb', f).uv).join(), '100,150,200,500');
    eq([60, 100, 500, 2000].map((f) => at('fcca', f).uv).join(), '90,150,210,300');
    eq(`${at('fccb', 60).distanceM}/${at('fcca', 60).distanceM}/${at('c32b', 60).distanceM}/${at('c32a', 60).distanceM}`, '3/10/10/10');
    // At a band edge the lower (tighter) limit applies (15.109(c)); 30 MHz belongs to the first band.
    eq([30, 88, 88.001, 216, 216.001, 960, 960.001, 40000].map((f) => at('fccb', f).uv).join(), '100,100,150,150,200,200,500,500');
    eq([30, 88, 88.001, 216, 216.001, 960, 960.001].map((f) => at('fcca', f).uv).join(), '90,90,150,150,210,210,300');
    eq(`${at('fccb', 100).fromHz}/${at('fccb', 100).toHz}/${at('fccb', 2000).fromHz}/${at('fccb', 2000).toHz}`, '88000000/216000000/960000000/null');
    near(at('fccb', 100).db, 43.52183, 1e-6); // 20·log10(150)
    eq(at('fccb', 60).db, 40);
    // CISPR 32 / EN 55032 at 10 m in dBµV/m: Class B 30 and 37, Class A 40 and 47.
    eq([100, 500].map((f) => at('c32b', f).db).join(), '30,37');
    eq([100, 500].map((f) => at('c32a', f).db).join(), '40,47');
    near(at('c32b', 100).uv, 31.62278, 1e-6); // 10^(30/20)
    near(at('c32b', 500).uv, 70.79458, 1e-6); // 10^(37/20)
    eq(at('c32a', 100).uv, 100);
    near(at('c32a', 500).uv, 223.8721, 1e-6);
    eq([30, 230, 230.001, 1000].map((f) => at('c32b', f).db).join(), '30,30,37,37');
    eq([30, 230, 230.001, 1000].map((f) => at('c32a', f).db).join(), '40,40,47,47');
    eq(`${at('fccb', 60).unit}/${at('c32b', 60).unit}`, 'uV/dB');
    // No value below 30 MHz in any table, none above 1 GHz for CISPR.
    for (const id of Object.keys(RAD_LIMITS)) {
      eq(at(id, 29.999), null, `${id} below 30 MHz`);
      eq(at(id, 0.15), null, `${id} at 150 kHz`);
      eq(radLimit(id, NaN), null);
      eq(radLimit(id, -1), null);
    }
    eq(at('c32b', 1000.001), null);
    eq(at('c32a', 2000), null);
    eq(Object.keys(RAD_LIMITS).join(), 'fccb,fcca,c32b,c32a');
    // Unknown tables: no limit (also for names every object has).
    for (const id of ['none', '', undefined, null, 'vde', 'toString', 'constructor']) eq(radLimit(id, 100 * MHZ), null, String(id));
    near(dbMicrovolt(100e-6), 40, 1e-12);
    near(dbMicrovolt(1e-6), 0, 1e-9);
  }],

  ['emc radiated: the limit is converted to the measurement distance with 20 dB per decade', () => {
    // FCC Class B at 100 MHz is 150 µV/m at 3 m; at 10 m: 150 · 3 / 10 = 45 µV/m = 33.06 dBµV/m.
    const far = loop({ distanceM: 10 });
    eq(far.limit.converted, true);
    eq(far.limit.tableUv, 150);
    eq(far.limit.tableDistanceM, 3);
    near(far.limit.fieldVm * 1e6, 45, 1e-12);
    eq(far.limit.levelDb.toFixed(2), '33.06');
    near(far.limit.levelDb, 43.52183 - 20 * Math.log10(10 / 3), 1e-6);
    // CISPR 32 Class B at 100 MHz is 30 dBµV/m (31.62 µV/m) at 10 m; at 3 m: 31.62 · 10 / 3 = 105.4 µV/m = 40.46 dBµV/m.
    const near3 = loop({ limit: 'c32b' });
    eq(near3.limit.converted, true);
    eq(near3.limit.tableDb, 30);
    eq(near3.limit.unit, 'dB');
    near(near3.limit.tableUv, 31.62278, 1e-6);
    near(near3.limit.fieldVm * 1e6, 105.4093, 1e-6);
    eq((near3.limit.fieldVm * 1e6).toFixed(1), '105.4');
    eq(near3.limit.levelDb.toFixed(2), '40.46');
    // At the distance of the table nothing is converted.
    eq(loop().limit.converted, false);
    eq(loop({ limit: 'c32b', distanceM: 10 }).limit.converted, false);
    near(loop({ limit: 'c32b', distanceM: 10 }).limit.levelDb, 30, 1e-12);
    eq(loop({ limit: 'fcca', distanceM: 10 }).limit.fieldVm * 1e6, 150);
    // A decade of distance is 20 dB, on the limit and on the field alike: the margin does not depend on the distance.
    near(loop({ distanceM: 30 }).limit.levelDb, loop().limit.levelDb - 20, 1e-9);
    near(loop({ distanceM: 30 }).levelDb, loop().levelDb - 20, 1e-9);
    for (const d of [1, 10, 30]) {
      near(loop({ distanceM: d }).limit.marginDb, loop().limit.marginDb, 1e-9, `margin at ${d} m`);
      near(cable({ distanceM: d, limit: 'c32a' }).limit.maxCurrentA, cable({ limit: 'c32a' }).limit.maxCurrentA, 1e-12, `largest current at ${d} m`);
    }
    // FCC Class A (90 µV/m at 10 m) seen at 3 m is 300 µV/m: the default cable passes it by 20·log10(300 / 104.75) = 9.14 dB.
    const a = cable({ limit: 'fcca' });
    near(a.limit.fieldVm * 1e6, 300, 1e-12);
    near(a.limit.marginDb, 9.139344, 1e-5);
    eq(a.limit.pass, true);
    eq(a.warnings.join(), '');
  }],

  ['emc radiated: warnings for a long cable, a large loop and the near field; no verdict outside the tables or without a limit', () => {
    const has = (r, key) => r.ok && r.warnings.includes(key);
    // A 1 m cable at 100 MHz: λ/4 = 0.749 m, the cable is longer.
    const long = cable({ fHz: 100e6 });
    eq(long.quarterM.toFixed(3), '0.749');
    eq(long.short, false);
    ok(has(long, 'em_rLong'), 'length warning');
    ok(!has(cable(), 'em_rLong') && !has(cable({ lengthM: 1.49 }), 'em_rLong') && has(cable({ lengthM: 1.5 }), 'em_rLong'), 'λ/4 at 50 MHz is 1.499 m');
    eq(cable({ lengthM: C0 / 50e6 / 4 }).short, true, 'exactly λ/4 is still short');
    // d = 1 m at 30 MHz: λ/(2π) = 1.59 m, the antenna is in the near field.
    const close = cable({ fHz: 30e6, distanceM: 1 });
    eq(close.nearM.toFixed(2), '1.59');
    eq(close.farField, false);
    ok(has(close, 'em_rNear'), 'near-field warning');
    ok(!has(cable({ fHz: 30e6, distanceM: 1.6 }), 'em_rNear') && !has(cable(), 'em_rNear'), 'far field');
    // A loop whose side √A exceeds λ/10: 30 × 30 cm at 300 MHz (λ/10 = 99.9 mm).
    const big = loop({ fHz: 300e6, areaM2: 0.09 });
    near(big.sideM, 0.3, 1e-12);
    eq(big.short, false);
    ok(has(big, 'em_rLoopBig') && !has(big, 'em_rLong'), 'loop warning');
    ok(!has(loop(), 'em_rLoopBig') && !has(cable({ fHz: 100e6 }), 'em_rLoopBig'), 'each source has its own warning');
    // 20 MHz is below every table: the field is given, there is no limit, margin or pass/fail.
    const low = cable({ fHz: 20e6 });
    eq(low.ok, true);
    eq(low.limit, null);
    eq(low.limitId, 'fccb');
    ok(has(low, 'em_rNoLimit') && !has(low, 'em_rOverCable'), 'no verdict');
    near(uv(low), 41.9, 1e-9); // 104.75 · 20 / 50
    // CISPR ends at 1 GHz, FCC goes on.
    ok(has(cable({ fHz: 2e9, lengthM: 0.03, limit: 'c32b' }), 'em_rNoLimit'), 'CISPR above 1 GHz');
    eq(cable({ fHz: 2e9, lengthM: 0.03 }).limit.tableUv, 500);
    // Without a limit there is nothing to check, and nothing to warn about.
    const none = cable({ limit: 'none' });
    eq(none.limit, null);
    eq(none.limitId, 'none');
    eq(none.warnings.join(), '');
    eq(cable({ fHz: 20e6, limit: 'none' }).warnings.join(), '', 'no table, no missing limit');
    // Several warnings at once.
    eq(cable({ fHz: 20e6, lengthM: 5, distanceM: 1 }).warnings.join(), 'em_rLong,em_rNear,em_rNoLimit');
    eq(loop({ fHz: 900e6, areaM2: 0.01, distanceM: 0.04 }).warnings.join(), 'em_rOverLoop,em_rLoopBig,em_rNear');
  }],

  ['emc radiated: the field scales as f·L·I/d for the cable and f²·A·I/d for the loop; the reflection doubles it', () => {
    const c = cable({ limit: 'none' });
    const l = loop({ limit: 'none' });
    const ratio = (a, b) => a.fieldVm / b.fieldVm;
    near(ratio(cable({ fHz: 100e6 }), c), 2, 1e-12, 'cable: 2·f');
    near(ratio(cable({ lengthM: 3 }), c), 3, 1e-12, 'cable: 3·L');
    near(ratio(cable({ currentA: 50e-6 }), c), 10, 1e-12, 'cable: 10·I');
    near(ratio(cable({ distanceM: 10 }), c), 0.3, 1e-12, 'cable: d 3 → 10 m');
    near(ratio(loop({ fHz: 200e6 }), l), 4, 1e-12, 'loop: 2·f');
    near(ratio(loop({ areaM2: 5e-4 }), l), 5, 1e-12, 'loop: 5·A');
    near(ratio(loop({ currentA: 2e-3 }), l), 0.1, 1e-12, 'loop: I / 10');
    near(ratio(loop({ distanceM: 30 }), l), 0.1, 1e-12, 'loop: d 3 → 30 m');
    // Twice the frequency: +6.02 dB for the cable, +12.04 dB for the loop.
    near(cable({ fHz: 100e6 }).levelDb - c.levelDb, 20 * Math.log10(2), 1e-9);
    near(loop({ fHz: 200e6 }).levelDb - l.levelDb, 40 * Math.log10(2), 1e-9);
    // The reflection is a factor of exactly two, 6.02 dB, for both sources.
    eq(c.fieldVm, 2 * cable({ reflection: false }).fieldVm);
    eq(l.fieldVm, 2 * loop({ reflection: false }).fieldVm);
    near(c.levelDb - c.freeDb, 6.0206, 1e-5);
    eq(cable({ reflection: false }).levelDb, c.freeDb);
    // The formulas as written, in SI units.
    near(c.freeVm, (1.257e-6 * 2.5e-6 * 50e6 * 1) / 3, 1e-14);
    near(l.freeVm, (1.316e-14 * 0.02 * 1e8 * 1e8 * 1e-4) / 3, 1e-14);
    // The cable does not look at the area, the loop not at the length.
    eq(cable({ areaM2: 5 }).fieldVm, c.fieldVm);
    eq(loop({ lengthM: 5 }).fieldVm, l.fieldVm);
  }],

  ['emc radiated: invalid input is reported, and absurd numbers never give NaN or Infinity', () => {
    eq(err(radiated(undefined)), 'em_rPositive');
    eq(err(radiated({})), 'em_rPositive');
    const bad = [0, -1, NaN, Infinity, -Infinity, undefined, null, '5'];
    for (const k of ['fHz', 'currentA', 'lengthM', 'distanceM']) for (const x of bad) eq(err(cable({ [k]: x })), 'em_rPositive', `cable ${k} = ${x}`);
    for (const k of ['fHz', 'currentA', 'areaM2', 'distanceM']) for (const x of bad) eq(err(loop({ [k]: x })), 'em_rPositive', `loop ${k} = ${x}`);
    // The size of the other source is not looked at.
    eq(cable({ areaM2: NaN }).ok, true);
    eq(loop({ lengthM: -1 }).ok, true);
    // An unknown source is the cable, an unknown limit no limit.
    eq(cable({ source: 'dipole' }).source, 'cable');
    for (const id of ['vde', '', undefined, null, 'toString']) {
      eq(cable({ limit: id }).limitId, 'none', String(id));
      eq(cable({ limit: id }).limit, null, String(id));
      eq(cable({ limit: id }).warnings.join(), '', String(id));
    }
    // Numbers that overflow or vanish.
    eq(err(cable({ currentA: 1e300, fHz: 1e300 })), 'em_rRange', 'the field overflows');
    eq(err(loop({ fHz: 1e200 })), 'em_rRange', 'f² overflows');
    eq(err(cable({ fHz: 5e-324 })), 'em_rRange', 'the wavelength overflows');
    eq(err(cable({ currentA: 5e-324, lengthM: 1e-300 })), 'em_rRange', 'the field vanishes');
    eq(err(cable({ currentA: 1e-320 })), 'em_rRange', 'the ratio to the limit overflows');
    const odd = [0, -1, 5e-324, 1e-300, 1e-30, 1e-9, 0.3, 1, 3, 1e9, 1e30, 1e300, NaN, Infinity, -Infinity, undefined, null];
    let good = 0;
    for (const [make, keys] of [[cable, ['fHz', 'currentA', 'lengthM', 'distanceM']], [loop, ['fHz', 'currentA', 'areaM2', 'distanceM']]]) {
      for (const limit of ['fccb', 'fcca', 'c32b', 'c32a', 'none']) {
        for (const reflection of [true, false]) {
          for (const k of keys) {
            for (const x of odd) {
              const r = make({ limit, reflection, [k]: x });
              const where = `${make === cable ? 'cable' : 'loop'} ${limit} ${k} = ${x}`;
              if (r.ok) {
                good++;
                ok(finiteAll(r), `${where}: a number is not finite`);
                ok(r.fieldVm > 0 && r.freeVm > 0 && r.lambda > 0 && r.nearM > 0, `${where}: a result is not positive`);
                ok(r.limit === null || (r.limit.fieldVm > 0 && r.limit.maxCurrentA > 0 && typeof r.limit.pass === 'boolean'), `${where}: limit`);
                ok(r.limit === null || r.limit.pass === (r.limit.marginDb >= 0), `${where}: pass and margin disagree`);
                ok(Array.isArray(r.warnings) && r.warnings.every((w) => typeof w === 'string'), `${where}: warnings`);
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

  ['emc page (radiated): every source, limit and option renders steps whose numbers give the result', () => {
    const sets = [
      {}, { rg: 'no' }, { rlim: 'fcca' }, { rlim: 'c32b' }, { rlim: 'c32a' }, { rlim: 'none' },
      { rxs: 'loop' }, { rxs: 'loop', rf: 100 }, { rxs: 'loop', rf: 100, rg: 'no' }, { rxs: 'loop', rf: 100, rlim: 'fcca' }, { rxs: 'loop', rf: 100, rlim: 'c32b' }, { rxs: 'loop', rf: 100, rlim: 'c32a' },
      { rxs: 'loop', rf: 100, rxd: 10 }, { rxs: 'loop', rlim: 'none' }, { rxs: 'loop', rg: 'no', rlim: 'none' },
      { rf: 30, ric: 16, rg: 'no' }, { rf: 100 }, { rf: 30, rxd: 1 }, { rf: 20 }, { rf: 20, rxl: 5, rxd: 1 }, { rf: 88 }, { rf: 230, rlim: 'c32b', rxl: 0.3 },
      { rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm' }, { rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm', rlim: 'c32b' }, { rf: 500, rxl: 10, rxl_u: 'cm', rxd: 10 }, { rf: 150, rf_u: 'kHz', rxl: 30 },
      { ric: 0.2, ric_u: 'mA', rxl: 250, rxl_u: 'mm' }, { ric: 0.01 }, { ric: 2 }, { rxd: 10, rlim: 'fcca' }, { rxd: 10, rlim: 'c32a' }, { rxd: 30 }, { rxd: 10, rg: 'no', rlim: 'c32b' },
      { rxs: 'loop', rid: 300, rid_u: 'uA', ra: 25, ra_u: 'mm2', rf: 250 }, { rxs: 'loop', rid: 1.5, rid_u: 'A', ra: 40, rf: 900, rlim: 'c32a', rxd: 10 }, { rxs: 'loop', ra: 2000, rf: 300 },
      { rxs: 'loop', rf: 1.2, rf_u: 'GHz' }, { rxs: 'loop', rf: 25 }, { rxs: 'loop', rf: 100, rid: 2 },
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
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (/<mi>(frac|sqrt|text|cdot|times|approx|quad|le|ge|pm|to)<\/mi>/.test(html)) problems.push(`${where}: unparsed command in a formula`);
        if ((html.match(/<math>/g) ?? []).length !== (html.match(/<\/math>/g) ?? []).length) problems.push(`${where}: unbalanced <math>`);
        const min = r.limit ? 12 : 6;
        if (steps.length < min) problems.push(`${where}: only ${steps.length} steps`);
        for (const s of steps) {
          if (!s.num || !s.res) continue;
          let calcd;
          let shownValue;
          try { calcd = evaluate(s.num); shownValue = evaluate(s.res); } catch (e) { problems.push(`${where}: cannot evaluate ${s.num} (${e.message})`); continue; }
          checked++;
          // Tighter than the general check: 0.5 %, and no power of ten apart.
          if (!agrees(calcd, shownValue, 0.005) || (shownValue !== 0 && Math.abs(calcd / shownValue - 1) > 0.005)) problems.push(`${where}: ${s.num} → ${calcd}, shown ${s.res}`);
        }
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    ok(checked > 600, `expected the steps to be evaluated, got ${checked}`);
  }],

  ['emc page (radiated): the steps show the published constants, the clamp reading halved, the reflection and the limit', () => inLang('en', () => {
    const step = (x, label) => x.steps.find((s) => s.label === label);
    // Cable: I_C = I / 2 keeps the published constant 1.257·10⁻⁶ visible.
    const d = show();
    eq(step(d, 'em_rSIc').sym, 'I_C = \\frac{I}{2}');
    eq(step(d, 'em_rSIc').res, '\\text{2.5 µA}');
    eq(step(d, 'em_rSFree').sym, 'E_0 = 1.257 \\cdot 10^{−6} \\cdot \\frac{I_C \\cdot f \\cdot L}{d}');
    eq(step(d, 'em_rSFree').num, '1.257 \\cdot 10^{−6} \\cdot \\frac{\\text{2.5 µA} \\cdot \\text{50 MHz} \\cdot \\text{1 m}}{\\text{3 m}}');
    eq(step(d, 'em_rSFree').res, '\\text{52.375 µV/m}');
    eq(step(d, 'em_rSRefl').sym, 'E = 2 \\cdot E_0');
    eq(step(d, 'em_rSRefl').res, '\\text{104.75 µV/m}');
    eq(step(d, 'em_rSLevel').res, '\\text{40.403 dBµV/m}');
    eq(step(d, 'em_rSMargin').res, '\\text{−0.4031 dB}');
    eq(step(d, 'em_rSImax').res, '\\text{4.7733 µA}');
    eq(step(d, 'em_rSIcmax').res, '\\text{2.3866 µA}');
    eq(step(d, 'em_lambdaF').res, '\\text{5.9958 m}');
    eq(step(d, 'em_rSQuarter').res, '\\text{1.499 m}');
    eq(step(d, 'em_rSNear').res, '\\text{0.95427 m}');
    ok(step(d, 'em_rSCmp').sym.includes('> E_{lim}') && step(d, 'em_rSShort').sym.includes('\\le') && step(d, 'em_rSFar').sym.includes('\\ge'), 'comparisons');
    eq(step(d, 'em_rSLimD'), undefined, 'the limit is defined at 3 m: nothing to convert');
    const table = d.steps.find((s) => s.labelRaw);
    eq(table.labelRaw, 'Limit from the table: FCC Class B, 30 MHz – 88 MHz, at 3 m');
    eq(`${table.sym} = ${table.res}`, 'E_{lim} = \\text{100 µV/m}');
    // Without the reflection the field is E at once.
    const free = show({ rg: 'no' });
    eq(step(free, 'em_rSRefl'), undefined);
    ok(step(free, 'em_rSField').sym.startsWith('E = 1.257'), 'E, not E_0');
    eq(step(free, 'em_rSFree'), undefined);
    // Loop: 1.316·10⁻¹⁴ with f squared and the area in the unit it was entered in.
    const l = show({ rxs: 'loop', rf: 100 });
    eq(step(l, 'em_rSFree').sym, 'E_0 = 1.316 \\cdot 10^{−14} \\cdot \\frac{I \\cdot f^{2} \\cdot A}{d}');
    eq(step(l, 'em_rSFree').num, '1.316 \\cdot 10^{−14} \\cdot \\frac{\\text{20 mA} \\cdot {(\\text{100 MHz})}^{2} \\cdot \\text{1 cm²}}{\\text{3 m}}');
    eq(step(l, 'em_rSFree').res, '\\text{87.733 µV/m}');
    eq(step(l, 'em_rSIc'), undefined);
    eq(step(l, 'em_rSIdmax').res, '\\text{17.097 mA}');
    eq(step(l, 'em_rSAmax').res, '\\text{0.85486 cm²}');
    eq(step(l, 'em_rSSide').res, '\\text{10 mm}');
    eq(step(show({ rxs: 'loop', rf: 100, ra: 100, ra_u: 'mm2' }), 'em_rSAmax').res, '\\text{85.486 mm²}');
    // A limit defined at another distance is converted, with a note that says how.
    const conv = show({ rxs: 'loop', rf: 100, rxd: 10 });
    eq(step(conv, 'em_rSLimD').sym, 'E_{lim} = E_{tab} \\cdot \\frac{d_{tab}}{d}');
    eq(step(conv, 'em_rSLimD').num, '\\text{150 µV/m} \\cdot \\frac{\\text{3 m}}{\\text{10 m}}');
    eq(step(conv, 'em_rSLimD').res, '\\text{45 µV/m}');
    eq(step(conv, 'em_rSLimD').note, 'em_rStepDist');
    eq(step(conv, 'em_rSLimDb').res, '\\text{33.064 dBµV/m}');
    ok(visible(conv.html).includes('every decade of distance is 20 dB') && visible(conv.html).includes('FCC 15.31(f)(1)'), 'the conversion is explained');
    ok(!visible(d.html).includes('every decade of distance is 20 dB. FCC 15.31'), 'no conversion note without a conversion');
    // CISPR states its limit in dBµV/m: it becomes a field strength first.
    const c = show({ rxs: 'loop', rf: 100, rlim: 'c32b' });
    const ctab = c.steps.find((s) => s.labelRaw);
    eq(ctab.labelRaw, 'Limit from the table: CISPR 32 Class B, 30 MHz – 230 MHz, at 10 m');
    eq(`${ctab.sym} = ${ctab.res}`, 'L_{tab} = \\text{30 dBµV/m}');
    eq(step(c, 'em_rSLimUv').num, '10^{\\frac{30}{20}} \\cdot \\text{1 µV/m}');
    eq(step(c, 'em_rSLimUv').res, '\\text{31.623 µV/m}');
    eq(step(c, 'em_rSLimD').res, '\\text{105.41 µV/m}');
    eq(step(c, 'em_rSLimDb').res, '\\text{40.458 dBµV/m}');
    // At 10 m the CISPR limit needs no conversion and no second level.
    const c10 = show({ rxs: 'loop', rf: 100, rlim: 'c32b', rxd: 10 });
    eq(step(c10, 'em_rSLimD'), undefined);
    eq(step(c10, 'em_rSLimDb'), undefined);
    eq(c10.steps.find((s) => s.labelRaw).sym, 'L_{lim}');
    // Above 960 MHz the FCC band has no upper end.
    eq(show({ rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm' }).steps.find((s) => s.labelRaw).labelRaw, 'Limit from the table: FCC Class B, above 960 MHz, at 3 m');
    // No limit: no limit steps at all.
    for (const set of [{ rlim: 'none' }, { rf: 20 }]) {
      const x = show(set);
      ok(!x.steps.some((s) => s.labelRaw || ['em_rSMargin', 'em_rSCmp', 'em_rSImax', 'em_rSLimDb'].includes(s.label)), JSON.stringify(set));
    }
  })],

  ['emc page (radiated): headline values, rows, checks, messages and notes', () => inLang('en', () => {
    // Defaults: 40.40 dBµV/m (104.75 µV/m) against 40.00 dBµV/m: fails by 0.40 dB.
    const d = show();
    near(d.r.fieldVm * 1e6, 104.75, 1e-12);
    const text = visible(d.html);
    ok(d.html.includes('hero-value">40.40 <span class="u">dBµV/m</span>') && d.html.includes('hero-value">−0.40 <span class="u">dB</span>'), 'level and margin as heroes');
    ok(text.includes('104.75 µV/m · at 3 m · with ground reflection') && text.includes('limit 40.00 dBµV/m (100 µV/m) · FCC Class B'), 'what the headline values are');
    ok(text.includes('Field strength 40.40 dBµV/m · 104.75 µV/m') && text.includes('Field strength in free space (no reflection) 34.38 dBµV/m · 52.375 µV/m'), 'field rows');
    ok(text.includes('Limit at this frequency and distance 40.00 dBµV/m · 100 µV/m') && text.includes('Limit as the table states it 100 µV/m at 3 m · 30 MHz – 88 MHz · FCC Class B'), 'limit rows');
    ok(text.includes('Margin (limit − field strength) −0.40 dB'), 'margin row');
    ok(text.includes('Largest clamp current that meets the limit 4.773 µA') && text.includes('The same per conductor, I_C 2.387 µA') && text.includes('I_C = I / 2 2.5 µA'), 'currents');
    ok(text.includes('Wavelength at this frequency λ 5.996 m') && text.includes('Quarter wavelength λ/4 1.499 m') && text.includes('Far-field boundary λ/(2π) 0.9543 m'), 'wavelength rows');
    // The verdict: one failed check, a warning that says by how much and what current would do.
    eq(count(d.html, 'class="fail"'), 1, 'the limit check fails');
    eq(count(d.html, 'class="pass"'), 2, 'short cable and far field');
    eq(count(d.html, 'class="warn"') + count(d.html, 'class="na"'), 0);
    ok(d.html.includes('class="msg warn"') && !d.html.includes('class="msg ok"') && !d.html.includes('class="msg error"'), 'one kind of message');
    ok(text.includes('The estimated field strength is 0.40 dB above the limit: 40.40 dBµV/m (104.75 µV/m), limit 40.00 dBµV/m (100 µV/m).') && text.includes('must not exceed 4.773 µA'), 'warning');
    ok(text.includes('Field strength does not exceed the limit: 40.00 dBµV/m (100 µV/m)') && text.includes('E = 40.40 dBµV/m · margin −0.40 dB'), 'check row');
    ok(text.includes('The cable is electrically short: L ≤ λ/4 = 1.499 m') && text.includes('in the far field: d ≥ λ/(2π) = 0.9543 m'), 'validity checks');
    // Notes: every point of the brief.
    for (const s of ['an estimate of the maximum field strength', 'within a factor of a few', 'electrically short structures in the far field', 'rarely straight', 'uniform current',
      'with a spectrum analyser, at the frequency of interest', 'A broadband reading', 'quasi-peak detector and a bandwidth of 120 kHz', 'Between 30 MHz and 1 GHz',
      'the widely published ones; they are taken from secondary sources and not from the standard itself', 'the lower (stricter) limit applies (FCC 15.109(c))', '20 dB per decade of distance',
      'no limit below 30 MHz', 'the CISPR 32 values end at 1 GHz', 'a current clamp around the whole cable reads I = 2·I_C']) ok(text.includes(s), `note: ${s}`);
    for (const s of ['C. R. Paul, Introduction to Electromagnetic Compatibility, 2nd ed.', 'H. W. Ott, Electromagnetic Compatibility Engineering', 'B. Adamczyk, In Compliance Magazine, 2020', 'FCC 47 CFR 15.109', 'CISPR 32 / EN 55032']) ok(text.includes(s), `source: ${s}`);
    // The published check through the page: 100.56 µV/m, 40.05 dBµV/m, margin −0.05 dB, fails.
    const pub = show({ rf: 30, ric: 16, rg: 'no' });
    const pt = visible(pub.html);
    ok(pub.html.includes('hero-value">40.05 <span class="u">dBµV/m</span>') && pub.html.includes('hero-value">−0.05 <span class="u">dB</span>'), 'published check: heroes');
    ok(pt.includes('100.56 µV/m · at 3 m · in free space') && pt.includes('Field strength 40.05 dBµV/m · 100.56 µV/m') && !pt.includes('no reflection'), 'published check: field');
    eq(count(pub.html, 'class="fail"'), 1);
    ok(pt.includes('I_C = I / 2 8 µA') && pt.includes('15.91 µA'), 'published check: currents');
    // A clamp reading of 2 µA: 41.9 µV/m = 32.44 dBµV/m, 7.56 dB below the limit.
    const good = show({ ric: 2 });
    const gt = visible(good.html);
    ok(good.html.includes('hero-value">+7.56 <span class="u">dB</span>') && good.html.includes('class="msg ok"') && !good.html.includes('class="msg warn"'), 'pass');
    eq(count(good.html, 'class="pass"'), 3);
    eq(count(good.html, 'class="fail"'), 0);
    ok(gt.includes('The estimated field strength is 7.56 dB below the limit: 32.44 dBµV/m (41.9 µV/m), limit 40.00 dBµV/m (100 µV/m).') && gt.includes('This is an estimate'), 'ok message');
    ok(gt.includes('Margin (limit − field strength) +7.56 dB') && gt.includes('margin +7.56 dB'), 'positive margin carries its sign');
    // Loop at 100 MHz: 175.47 µV/m = 44.88 dBµV/m against 150 µV/m = 43.52 dBµV/m.
    const l = show({ rxs: 'loop', rf: 100 });
    const lt = visible(l.html);
    ok(l.html.includes('hero-value">44.88 <span class="u">dBµV/m</span>') && l.html.includes('hero-value">−1.36 <span class="u">dB</span>'), 'loop: heroes');
    ok(lt.includes('Field strength 44.88 dBµV/m · 175.47 µV/m') && lt.includes('(no reflection) 38.86 dBµV/m · 87.733 µV/m') && lt.includes('43.52 dBµV/m · 150 µV/m'), 'loop: field and limit');
    ok(lt.includes('Largest loop current that meets the limit 17.1 mA') && lt.includes('Largest loop area that meets the limit at this current 0.8549 cm²'), 'loop: inverse');
    ok(lt.includes('the loop current must not exceed 17.1 mA, or the loop area 0.8549 cm²'), 'loop: warning');
    ok(lt.includes('The loop is electrically small: √A ≤ λ/10 = 0.2998 m') && lt.includes('√A = 10 mm') && lt.includes('Side of the loop √A 10 mm'), 'loop: validity');
    ok(lt.includes('Wavelength at this frequency λ 2.998 m') && lt.includes('Quarter wavelength λ/4 0.7495 m') && lt.includes('A tenth of the wavelength λ/10 0.2998 m') && lt.includes('Far-field boundary λ/(2π) 0.4771 m'), 'loop: wavelength rows');
    ok(!lt.includes('clamp') && !lt.includes('I_C') && !lt.includes('rarely straight') && lt.includes('The loop current is the component of the current at this frequency'), 'loop: no cable texts');
    ok(visible(show({ rxs: 'loop', rf: 100, ra: 100, ra_u: 'mm2' }).html).includes('at this current 85.49 mm²'), 'the area keeps its unit');
    ok(visible(show({ rxs: 'loop', rf: 100, rg: 'no' }).html).includes('Field strength 38.86 dBµV/m · 87.733 µV/m'), 'loop in free space');
    // Limits at another distance.
    const far = visible(show({ rxs: 'loop', rf: 100, rxd: 10 }).html);
    ok(far.includes('Limit at this frequency and distance 33.06 dBµV/m · 45 µV/m') && far.includes('Limit as the table states it 150 µV/m at 3 m · 88 MHz – 216 MHz · FCC Class B'), 'FCC B at 10 m');
    const cis = visible(show({ rxs: 'loop', rf: 100, rlim: 'c32b' }).html);
    ok(cis.includes('Limit at this frequency and distance 40.46 dBµV/m · 105.41 µV/m') && cis.includes('Limit as the table states it 30 dBµV/m at 10 m · 30 MHz – 230 MHz · CISPR 32 Class B'), 'CISPR B at 3 m');
    ok(visible(show({ rf: 500, rxl: 10, rxl_u: 'cm', rlim: 'c32a', rxd: 10 }).html).includes('47 dBµV/m at 10 m · 230 MHz – 1 GHz · CISPR 32 Class A'), 'CISPR A upper band');
    ok(visible(show({ rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm' }).html).includes('500 µV/m at 3 m · above 960 MHz · FCC Class B'), 'FCC above 960 MHz');
    ok(visible(show({ rf: 88 }).html).includes('100 µV/m at 3 m · 30 MHz – 88 MHz'), 'the lower limit at the band edge');
  })],

  ['emc page (radiated): validity warnings, no verdict outside the tables, no check without a limit, errors', () => inLang('en', () => {
    // A 1 m cable at 100 MHz is longer than λ/4 = 0.7495 m.
    const long = show({ rf: 100 });
    const lt = visible(long.html);
    ok(lt.includes('The cable (1 m) is longer than a quarter wavelength (λ/4 = 0.7495 m).') && lt.includes('the estimate is too high') && lt.includes('Do not extrapolate'), 'length warning');
    eq(count(long.html, 'class="warn"'), 1, 'the validity check is marked');
    ok(long.steps.find((s) => s.label === 'em_rSShort').sym.includes('> \\frac{λ}{4}'), 'comparison step');
    // 1 m away at 30 MHz is inside λ/(2π) = 1.59 m.
    const close = show({ rf: 30, rxd: 1 });
    ok(visible(close.html).includes('The measurement distance (1 m) is shorter than the far-field boundary (λ/(2π) = 1.59 m)') && visible(close.html).includes('near field'), 'near-field warning');
    eq(count(close.html, 'class="warn"'), 1);
    ok(close.steps.find((s) => s.label === 'em_rSFar').sym.includes('< \\frac{λ}{2π}'), 'comparison step');
    // A loop of 2000 cm² at 300 MHz: √A = 447.2 mm against λ/10 = 99.93 mm.
    const big = visible(show({ rxs: 'loop', ra: 2000, rf: 300 }).html);
    ok(big.includes('The side of the loop (√A = 0.4472 m) is larger than a tenth of the wavelength (λ/10 = 99.93 mm).') && big.includes('do not rely on the result'), 'loop warning');
    // 20 MHz: the field, no limit, no margin, no pass or fail.
    const low = show({ rf: 20 });
    const wt = visible(low.html);
    eq(low.r.limit, null);
    ok(low.html.includes('hero-value">32.44 <span class="u">dBµV/m</span>') && count(low.html, 'class="hero"') === 1, 'the field alone');
    ok(wt.includes('The FCC Class B table has no limit at 20 MHz (the table covers 30 MHz and above). The field strength is shown without a comparison.'), 'no limit at this frequency');
    ok(wt.includes('Limit at this frequency and distance no limit in the table for this frequency') && wt.includes('No limit for this frequency: nothing was compared'), 'row and check say so');
    eq(count(low.html, 'class="na"'), 1);
    eq(count(low.html, 'class="fail"') + count(low.html, 'class="msg ok"'), 0, 'no verdict');
    ok(!wt.includes('Margin') && !wt.includes('Largest clamp current'), 'no margin, no inverse');
    const cis = visible(show({ rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm', rlim: 'c32b' }).html);
    ok(cis.includes('The CISPR 32 Class B table has no limit at 2 GHz (the table covers 30 MHz – 1 GHz).'), 'CISPR above 1 GHz');
    // No limit chosen: no check of the limit at all, no message.
    const none = show({ rlim: 'none' });
    const nt = visible(none.html);
    eq(count(none.html, 'class="hero"'), 1);
    eq(count(none.html, 'class="pass"'), 2, 'only the two validity checks');
    eq(count(none.html, 'class="fail"') + count(none.html, 'class="na"') + count(none.html, 'class="msg '), 0, 'no check, no message');
    ok(!nt.includes('Margin') && !nt.includes('Limit at this frequency') && !nt.includes('does not exceed the limit') && nt.includes('Field strength 40.40 dBµV/m · 104.75 µV/m'), 'the field alone');
    // Errors of the engine reach the page as a message, with the sketch of the chosen source.
    for (const [set, symbols] of [[{ rf: 0 }, ['I', 'L', 'd', 'E']], [{ ric: '' }, ['I', 'L', 'd', 'E']], [{ rxd: -3 }, ['I', 'L']], [{ rxs: 'loop', ra: 0 }, ['I', 'A', 'd', 'E']], [{ rxs: 'loop', rid: 'x' }, ['A']]]) {
      const bad = show(set);
      eq(bad.r.ok, false, JSON.stringify(set));
      ok(bad.html.includes('class="msg error"') && !bad.html.includes('hero-value') && visible(bad.html).includes('must be numbers greater than zero'), `${JSON.stringify(set)}: message, no result`);
      for (const s of symbols) ok(bad.svg.includes(`>${s}</text>`), `${JSON.stringify(set)}: symbol ${s} in the sketch`);
      ok(!/ = \d/.test(visible(bad.svg)), `${JSON.stringify(set)}: no value without a result`);
    }
    ok(visible(show({ rf: 1e300, ric: 1e300 }).html).includes('leaves the number range'), 'overflow');
    // A hidden field of the other source does not matter.
    eq(show({ ra: '' }).r.ok, true);
    eq(show({ rxs: 'loop', rxl: '', ric: 0 }).r.ok, true);
  })],

  ['emc page (radiated): the result reads in Turkish as well', () => inLang('tr', () => {
    const d = show();
    const text = visible(d.html);
    ok(d.html.includes('hero-value">40,40 <span class="u">dBµV/m</span>') && d.html.includes('hero-value">−0,40 <span class="u">dB</span>'), 'heroes with a decimal comma');
    ok(text.includes('Alan şiddeti (en büyük değerin tahmini)') && text.includes('104,75 µV/m · 3 m mesafede · zemin yansımasıyla') && text.includes('sınır 40,00 dBµV/m (100 µV/m) · FCC B sınıfı'), 'hero lines');
    ok(text.includes('Tahmin edilen alan şiddeti sınırın 0,40 dB üstünde: 40,40 dBµV/m (104,75 µV/m), sınır 40,00 dBµV/m (100 µV/m).') && text.includes('kıskaçla ölçülen ortak mod akım en çok 4,773 µA olmalı'), 'warning');
    ok(text.includes('Alan şiddeti 40,40 dBµV/m · 104,75 µV/m') && text.includes('Bu frekans ve mesafede sınır 40,00 dBµV/m · 100 µV/m') && text.includes('Pay (sınır − alan şiddeti) −0,40 dB'), 'rows');
    ok(text.includes('Sınırı tutturan en büyük kıskaç akımı 4,773 µA') && text.includes('Sınırın tablodaki değeri 100 µV/m · 3 m mesafede · 30 MHz – 88 MHz · FCC B sınıfı'), 'inverse and table');
    ok(text.includes('Bu frekansta dalga boyu λ 5,996 m') && text.includes('Çeyrek dalga boyu λ/4 1,499 m') && text.includes('Uzak alan sınırı λ/(2π) 0,9543 m'), 'wavelength');
    ok(text.includes('Kablo elektriksel olarak kısa: L ≤ λ/4 = 1,499 m') && text.includes('Ölçüm noktası uzak alanda: d ≥ λ/(2π) = 0,9543 m'), 'checks');
    for (const s of ['en büyük alan şiddetinin bir tahminidir', 'birkaç katı içinde', 'Gerçek kablo nadiren düzdür', 'spektrum analizörüyle, ilgilenilen frekansta', 'yarı tepe (quasi-peak) dedektörü ve 120 kHz',
      'standardın kendisinden değil, ikincil kaynaklardan alınmıştır', 'düşük (sıkı) olan sınır geçerlidir', 'mesafenin her on katı için 20 dB', 'akım kıskacı kablonun tamamında I = 2·I_C okur', '1,257·10⁻⁶']) ok(text.includes(s), `note: ${s}`);
    // The terms of the form.
    const labels = fields.filter((f) => RAD_KEYS.includes(f.key)).flatMap((f) => [f.label, ...(f.options ?? []).map((o) => o.label)]).map((k) => dictionaries.tr[k]).join(' | ');
    for (const s of ['Kaynak', 'Kablo (ortak mod akım)', 'Akım döngüsü', 'akım kıskacı', 'Kablo uzunluğu', 'Döngü akımı', 'Döngü alanı', 'Ölçüm mesafesi', 'Zemin yansıması', 'Karşılaştırılacak sınır', 'B sınıfı']) ok(labels.includes(s), `form: ${s}`);
    eq(dictionaries.tr.em_rad, 'Yayılan emisyon');
    // Steps carry the comma too (and still evaluate: checked for every set above).
    eq(d.steps.find((s) => s.label === 'em_rSFree').sym, 'E_0 = 1,257 \\cdot 10^{−6} \\cdot \\frac{I_C \\cdot f \\cdot L}{d}');
    eq(d.steps.find((s) => s.label === 'em_rSRefl').res, '\\text{104,75 µV/m}');
    eq(d.steps.find((s) => s.labelRaw).labelRaw, 'Tablodaki sınır: FCC B sınıfı, 30 MHz – 88 MHz, 3 m mesafede');
    // Loop, warnings, no limit and errors.
    const l = visible(show({ rxs: 'loop', rf: 100 }).html);
    ok(l.includes('Alan şiddeti 44,88 dBµV/m · 175,47 µV/m') && l.includes('döngü akımı en çok 17,1 mA ya da döngü alanı en çok 0,8549 cm² olmalı') && l.includes('Döngü elektriksel olarak küçük: √A ≤ λ/10 = 0,2998 m'), 'loop');
    ok(visible(show({ ric: 2 }).html).includes('Tahmin edilen alan şiddeti sınırın 7,56 dB altında') && show({ ric: 2 }).html.includes('hero-value">+7,56 <span class="u">dB</span>'), 'pass');
    ok(visible(show({ rf: 100 }).html).includes('Kablo (1 m) çeyrek dalga boyundan (λ/4 = 0,7495 m) uzun.') && visible(show({ rf: 100 }).html).includes('Sonucu daha uzun kablolara uzatmayın'), 'length');
    ok(visible(show({ rf: 30, rxd: 1 }).html).includes('Ölçüm mesafesi (1 m) uzak alan sınırından (λ/(2π) = 1,59 m) kısa: ölçüm noktası yakın alanda kalır'), 'near field');
    ok(visible(show({ rf: 20 }).html).includes('FCC B sınıfı tablosunda 20 MHz için sınır yok (tablonun kapsadığı aralık: 30 MHz ve üstü)'), 'no limit');
    ok(visible(show({ rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm' }).html).includes('500 µV/m · 3 m mesafede · 960 MHz üstü · FCC B sınıfı'), 'open band');
    ok(visible(show({ rf: 0 }).html).includes('sıfırdan büyük birer sayı olmalı'), 'error');
    // The drawing.
    ok(d.svg.includes('şematik gösterim · ölçekli değil') && d.svg.includes('akım kıskacı') && d.svg.includes('ölçüm anteni') && d.svg.includes('yansıyan dalga') && d.svg.includes('iletken zemin'), 'drawing labels');
    ok(d.svg.includes('>I = 5 µA<') && d.svg.includes('>L = 1 m<') && d.svg.includes('>d = 3 m<') && d.svg.includes('>E = 40,4 dBµV/m<'), 'drawing values');
    ok(d.svg.includes('aria-label="Cihazdan çıkan kablo') && show({ rxs: 'loop' }).svg.includes('aria-label="Kart üzerindeki akım döngüsü'), 'description');
  })],

  ['emc page (radiated): the drawing is a labelled sketch for each source, says that it is not to scale and is clean for any input', () => {
    inLang('en', () => {
      // Cable: device, clamp, cable of length L, current, antenna at d, both waves above the ground.
      const c = show().svg;
      for (const s of ['schematic sketch · not to scale', '>device<', '>current clamp<', '>measuring antenna<', '>direct wave<', '>reflected wave<', '>conducting ground<']) ok(c.includes(s), `cable: ${s}`);
      for (const s of ['>I = 5 µA<', '>L = 1 m<', '>d = 3 m<', '>E = 40.4 dBµV/m<']) ok(c.includes(s), `cable: ${s}`);
      ok(c.includes('aria-label="A cable leaving the device, the current clamp around the cable and the antenna at the measurement distance; schematic sketch, not to scale"'), 'description');
      ok(c.includes('class="wave2"') && c.includes('class="cu plane"') && !c.includes('>A = ') && !c.includes('>board<'), 'reflection drawn, no loop');
      // Without the reflection: no ground, no reflected wave.
      const f = show({ rg: 'no' }).svg;
      ok(!f.includes('class="wave2"') && !f.includes('class="cu plane"') && !f.includes('reflected wave') && f.includes('>free space<') && f.includes('>E = 34.4 dBµV/m<'), 'free space');
      // Loop: board, loop with its area and current.
      const l = show({ rxs: 'loop', rf: 100 }).svg;
      for (const s of ['schematic sketch · not to scale', '>board<', '>current loop<', '>measuring antenna<', '>I = 20 mA<', '>A = 1 cm²<', '>d = 3 m<', '>E = 44.9 dBµV/m<']) ok(l.includes(s), `loop: ${s}`);
      ok(!l.includes('current clamp') && !l.includes('>L = ') && !l.includes('>device<') && l.includes('aria-label="A current loop on the board'), 'no cable parts');
      ok(show({ rxs: 'loop', ra: 25, ra_u: 'mm2', rid: 300, rid_u: 'uA' }).svg.includes('>A = 25 mm²<') && show({ rxs: 'loop', rid: 300, rid_u: 'uA' }).svg.includes('>I = 300 µA<'), 'units of the loop');
      ok(show({ rxl: 25, rxl_u: 'cm', rxd: 10, ric: 0.2, ric_u: 'mA' }).svg.includes('>L = 0.25 m<') && show({ rxl: 30, rxl_u: 'mm' }).svg.includes('>L = 30 mm<') && show({ rxd: 10 }).svg.includes('>d = 10 m<'), 'units of the cable');
      // The drawing is the same sketch whatever the values: it is not to scale.
      eq(show({ rxl: 100, rxd: 30 }).svg.replace(/>[^<]*</g, '><'), c.replace(/>[^<]*</g, '><'), 'geometry does not follow the values');
      // Invalid input: symbols only.
      const sk = show({ rf: 0 }).svg;
      ok(sk.includes('>I</text>') && sk.includes('>L</text>') && sk.includes('>d</text>') && sk.includes('>E</text>') && sk.includes('not to scale'), 'cable sketch');
      const skl = show({ rxs: 'loop', ra: -1 }).svg;
      ok(skl.includes('>I</text>') && skl.includes('>A</text>') && skl.includes('>d</text>') && !skl.includes('>L</text>'), 'loop sketch');
      // A result that belongs to another source or mode is not written into the drawing.
      const { v, u } = inputs({ mode: 'rad', rxs: 'loop' });
      ok(page.diagram(v, u, show().r).includes('>A</text>'), 'cable result, loop drawing');
      ok(page.diagram(v, u, undefined).includes('>A</text>'), 'no result');
    });
    const sets = [
      {}, { rg: 'no' }, { rxs: 'loop' }, { rxs: 'loop', rg: 'no' }, { rlim: 'none' }, { rlim: 'c32a' }, { rf: 20 }, { rf: 100 }, { rf: 30, rxd: 1 },
      { rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm' }, { ric: 0.2, ric_u: 'mA', rxl: 250, rxl_u: 'mm' }, { rxd: 0.001 }, { rxd: 1e6 }, { rxl: 1e-9 }, { rxl: 1e9 }, { ric: 1e-9 }, { ric: 1e9, ric_u: 'mA' },
      { rf: 1e-3, rf_u: 'kHz' }, { rf: 1e6, rf_u: 'GHz' }, { rxs: 'loop', ra: 1e-9, ra_u: 'mm2' }, { rxs: 'loop', ra: 1e9 }, { rxs: 'loop', rid: 1e-9, rid_u: 'uA' }, { rxs: 'loop', rid: 1e9, rid_u: 'A' },
      { rxs: 'loop', rf: 900, rlim: 'c32b', rxd: 10 }, { rf: 1e150, ric: 1e-150 }, { rxd: 1e150, rxl: 1e150 },
      // Invalid input: the drawing falls back to symbols.
      { rf: 0 }, { rf: '' }, { ric: -1 }, { rxl: 0 }, { rxd: '' }, { rxs: 'loop', ra: 0 }, { rxs: 'loop', rid: '' }, { rf: 1e300, ric: 1e300 }, { rxs: 'loop', rf: 1e200 }, { rxs: 'nonsense' }, { rg: 'maybe' }, { rlim: 'vde' },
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
        const n = geometryCount(out.svg);
        if (counts.has(id) && counts.get(id) !== n) problems.push(`${id}: geometry differs between TR and EN`);
        counts.set(id, n);
        if (!/aria-label="[^"]{40,}"/.test(out.svg)) problems.push(`${lang} ${id}: no description`);
        if (!/class="title"[^>]*>[^<]*(not to scale|ölçekli değil)</.test(out.svg)) problems.push(`${lang} ${id}: does not say that it is not to scale`);
        if (/\bem_[A-Za-z0-9]+/.test(out.svg)) problems.push(`${lang} ${id}: a raw key in the drawing`);
        if (!out.r.ok && / = \d/.test(visible(out.svg))) problems.push(`${lang} ${id}: a value without a result`);
        if (out.r.ok && !/>d = [^<]+ (km|m|mm|µm|nm|pm|fm)</.test(out.svg)) problems.push(`${lang} ${id}: the distance is not labelled with its value`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
  }],

  ['emc page (radiated): the form, its keys and units, links, and the other three modes as they were', () => inLang('en', () => {
    // The mode is the fourth and last; the page still opens on the stitching vias.
    eq(field('mode').options.map((o) => o.value).join(), 'via,slot,lc,rad');
    eq(field('mode').default, 'via');
    // Field keys: rs, rl and rd belong to the LC filter, so source, length and distance are rxs, rxl and rxd.
    eq(fields.map((f) => f.key).join(), 'mode,fsrc,tr,fclk,harm,f,er,rule,edge,len,eeff,fs,tgt,l,c,rs,rl,fx,damp,rd,cd,rxs,rf,ric,rxl,rid,ra,rxd,rg,rlim');
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    eq(page.sections[page.sections.length - 1].fields.map((f) => f.key).join(), RAD_KEYS.join());
    eq(field('rxs').options.map((o) => o.value).join(), 'cable,loop');
    eq(field('rg').options.map((o) => o.value).join(), 'yes,no');
    eq(field('rlim').options.map((o) => o.value).join(), 'fccb,fcca,c32b,c32a,none');
    eq(field('rlim').options.slice(0, 4).map((o) => o.value).join(), Object.keys(RAD_LIMITS).join(), 'every table of the engine can be chosen');
    eq(`${field('rf').units}|${field('ric').units}|${field('rxl').units}|${field('rid').units}|${field('ra').units}|${field('rxd').units}`, 'MHz,GHz,kHz|uA,mA|m,cm,mm|mA,uA,A|cm2,mm2|m');
    const def = inputs().v;
    eq(`${def.rxs}/${def.rf}/${def.ric}/${def.rxl}/${def.rid}/${def.ra}/${def.rxd}/${def.rg}/${def.rlim}`, 'cable/50/5/1/20/1/3/yes/fccb');
    eq(field('rxd').presets.map((p) => `${p.label}=${p.value}`).join(), '3 m=3,10 m=10');
    // URL-safe keys, option values and unit names; no option changes other fields.
    for (const f of fields.filter((x) => RAD_KEYS.includes(x.key))) {
      ok(/^[a-z]{1,6}$/.test(f.key), `key ${f.key}`);
      ok((f.options ?? []).every((o) => /^[a-z0-9]+$/.test(o.value) && o.set === undefined), `options of ${f.key}`);
      ok((f.units ?? []).every((x) => /^[A-Za-z0-9]+$/.test(x)), `units of ${f.key}`);
      ok(!f.options || f.options.some((o) => o.value === String(f.default)), `default of ${f.key}`);
      ok(f.optional === undefined && f.pref === undefined, `${f.key}: required, no length preference`);
    }
    // Each mode shows its own fields; the source decides between cable and loop.
    eq(shown({ mode: 'rad' }), 'mode,rxs,rf,ric,rxl,rxd,rg,rlim');
    eq(shown({ mode: 'rad', rxs: 'loop' }), 'mode,rxs,rf,rid,ra,rxd,rg,rlim');
    eq(shown({}), 'mode,fsrc,tr,er,rule,edge');
    eq(shown({ mode: 'slot' }), 'mode,len,eeff,fs,tgt');
    eq(shown({ mode: 'lc' }), 'mode,l,c,rs,rl,fx,damp');
    eq(shown({ rxs: 'loop', rg: 'no', rlim: 'none' }), 'mode,fsrc,tr,er,rule,edge', 'the new fields do not show up in another mode');
    // A link gives what its parameters say.
    const open = (query) => {
      const out = renderStatic(page, query);
      return { ok: out.ok, keys: out.inputs.map((x) => x.key).join(), text: visible(out.resultHtml), out };
    };
    const first = open('mode=rad');
    eq(first.ok, true);
    eq(first.keys, 'mode,rxs,rf,ric,rxl,rxd,rg,rlim');
    ok(first.text.includes('Field strength 40.40 dBµV/m · 104.75 µV/m') && first.out.diagramHtml.includes('>I = 5 µA<'), 'defaults');
    const pub = open('mode=rad&rxs=cable&rf=30&rf_u=MHz&ric=16&ric_u=uA&rxl=1&rxl_u=m&rxd=3&rg=no&rlim=fccb');
    ok(pub.ok && pub.text.includes('Field strength 40.05 dBµV/m · 100.56 µV/m') && pub.text.includes('−0.05 dB'), 'the published check as a link');
    const lp = open('mode=rad&rxs=loop&rf=100&rid=20&rid_u=mA&ra=1&ra_u=cm2&rxd=3&rg=yes&rlim=fccb');
    eq(lp.keys, 'mode,rxs,rf,rid,ra,rxd,rg,rlim');
    ok(lp.ok && lp.text.includes('Field strength 44.88 dBµV/m · 175.47 µV/m') && lp.out.diagramHtml.includes('>A = 1 cm²<'), 'loop as a link');
    eq(lp.out.inputs.find((x) => x.key === 'ra').unit, 'cm²');
    ok(open('mode=rad&rxs=loop&rf=0.1&rf_u=GHz&rid=20000&rid_u=uA&ra=100&ra_u=mm2').text.includes('175.47 µV/m'), 'the same loop in GHz, µA and mm²');
    ok(open('mode=rad&ric=0.005&ric_u=mA&rxl=100&rxl_u=cm&rf=50000&rf_u=kHz').text.includes('104.75 µV/m'), 'the same cable in mA, cm and kHz');
    ok(open('mode=rad&rxd=10&rlim=c32a').text.includes('40 dBµV/m at 10 m · 30 MHz – 230 MHz · CISPR 32 Class A'), 'CISPR Class A at 10 m');
    eq(open('mode=rad&rf=0').ok, false);
    eq(open('mode=rad&rxs=loop&ra=').ok, false);
    eq(open('mode=rad&ra=').ok, true, 'an empty field of the other source is not looked at');
    // The other modes are untouched by the new fields.
    const via = show({ mode: 'via' });
    eq(via.r.mode, 'via');
    near(via.r.pitch, stitching({ fHz: 0.35 / 1e-9, er: 4.3, divisor: 20, edgeM: 0.1 }).pitch, 1e-12);
    ok(via.html.includes('hero-value">20.7 <span class="u">mm</span>') && via.svg.includes('<svg'), 'stitching vias');
    eq(show({ mode: 'via', rxs: 'loop', rf: 1, rg: 'no', rlim: 'none' }).html, via.html, 'the new fields do not reach the via result');
    const sl = show({ mode: 'slot' });
    near(sl.r.fRes, slot({ lengthM: 0.03, erEff: 1, fHz: 1e9, targetDb: 20 }).fRes, 1e-12);
    ok(sl.r.mode === 'slot' && sl.html.includes('class="block steps"') && sl.svg.includes('<svg'), 'slot');
    const lc = show({ mode: 'lc' });
    near(lc.r.f0, lcFilter({ l: 1e-6, c: 10e-6, rs: 0.05, fx: 1e6 }).f0, 1e-12);
    ok(lc.r.mode === 'lc' && lc.html.includes('class="block steps"') && lc.svg.includes('<svg'), 'LC filter');
    for (const m of ['via', 'slot', 'lc']) ok(!/dBµV|µV\/m/.test(visible(show({ mode: m }).html)), `${m}: no field strength`);
    eq(open('').keys, 'mode,fsrc,tr,er,rule,edge');
    eq(open('').ok, true);
  })],

  ['emc page (radiated): Turkish and English strings match, and no key or placeholder reaches the screen', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(ok_|warn_|err_)?em_/.test(k)), 'every key carries the em_ prefix of the page');
    // Every message key the engine can return has a text.
    for (const k of ['em_rPositive', 'em_rRange']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['em_rOverCable', 'em_rOverLoop', 'em_rLong', 'em_rLoopBig', 'em_rNear', 'em_rNoLimit']) ok(en.has(`warn_${k}`), `warn_${k}`);
    ok(en.has('ok_em_rUnder'), 'ok_em_rUnder');
    // Labels, info texts and option labels of the new section are the page's own strings.
    const section = page.sections[page.sections.length - 1];
    ok(en.has(section.title), 'section title');
    for (const f of section.fields) {
      for (const k of [f.label, f.info, ...(f.options ?? []).map((o) => o.label)]) ok(k === undefined || (en.has(k) && k in dictionaries.tr && k in dictionaries.en), `${f.key}: ${k}`);
    }
    // No untranslated key and no unfilled placeholder in any result or drawing.
    const sets = [{}, { rg: 'no' }, { rlim: 'fcca' }, { rlim: 'c32b' }, { rlim: 'c32a' }, { rlim: 'none' }, { ric: 2 }, { rf: 20 }, { rf: 100 }, { rf: 30, rxd: 1 }, { rf: 20, rxl: 5, rxd: 1 },
      { rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm' }, { rf: 2, rf_u: 'GHz', rxl: 3, rxl_u: 'cm', rlim: 'c32b' }, { rxs: 'loop' }, { rxs: 'loop', rf: 100 }, { rxs: 'loop', rf: 100, rlim: 'c32b' },
      { rxs: 'loop', ra: 2000, rf: 300 }, { rxs: 'loop', rf: 20 }, { rxs: 'loop', rlim: 'none', rg: 'no' }, { rxs: 'loop', rf: 900, ra: 100, rxd: 0.04 }, { rf: 0 }, { rxs: 'loop', ra: '' }, { rf: 1e300, ric: 1e300 }];
    inBothLanguages((lang) => {
      for (const set of sets) {
        const { html, svg } = show(set);
        const all = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?em_[A-Za-z0-9]+/.test(all), `${lang} ${JSON.stringify(set)}: an untranslated key is shown`);
        ok(!/\{[a-zA-Z]+\}/.test(visible(all)), `${lang} ${JSON.stringify(set)}: an unfilled placeholder`);
        ok(!/NaN|undefined|Infinity/.test(visible(all)), `${lang} ${JSON.stringify(set)}: NaN/undefined`);
      }
    });
  }],
];
