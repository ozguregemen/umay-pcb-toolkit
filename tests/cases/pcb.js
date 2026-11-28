import { near, eq, ok } from '../assert.js';
import { LOCATIONS, spacingTable, columnOf, categoryCode, locationOf, minimumSpacingMm, maxVoltageForSpacing, bandIndex } from '../../src/engine/spacing.js';
import { thicknessToMil, tempToC, riseToC, currentToA, toMm } from '../../src/engine/units.js';
import { calculateVia, viaInductanceNh, viaCapacitancePf } from '../../src/engine/via.js';
import {
  ipc2221WidthMil, ipc2221CurrentA, ipc2221RiseC, ipc2152BaseAreaMil2, copperModifier, boardModifier,
  planeModifier, calculateTraceWidth,
} from '../../src/engine/trace-width.js';
import { calculatePadstack } from '../../src/engine/padstack.js';
import { onderdonkCurrent, onderdonkTime, preeceCurrent, calculateFusing } from '../../src/engine/fusing.js';

export const cases = [
  ['trace IPC-2221: 1 A, 10 °C, 1 oz external ≈ 11.83 mil', () => {
    near(ipc2221WidthMil(1, 10, 1.378, true), 11.825, 1e-3);
    // NBS free-air data point (Jouppi): 36 mil² carries ≈ 0.89 A at 10 °C on the internal curve
    near(ipc2221CurrentA(36, 10, false), 0.887, 2e-3);
    near(ipc2221RiseC(1, 16.2948, true), 10, 1e-3);
  }],

  ['trace IPC-2152: baseline fit 10 A / 20 °C ≈ 513 mil²', () => {
    near(ipc2152BaseAreaMil2(10, 20), 513.0, 1e-3);
    near(copperModifier(1, 10), 0.8396, 1e-3); // −0.0318·ln10 + 0.9128
    near(copperModifier(3, 10), 1, 1e-12);
    near(boardModifier(70), 1, 2e-3); // baseline board 0.070"
    near(planeModifier(100), 0.7154, 1e-4);
    eq(planeModifier(500), 1);
  }],

  ['trace: width → current → rise round trips (both standards)', () => {
    for (const standard of ['ipc2152', 'ipc2221']) {
      const base = { standard, isExternal: true, thicknessMil: 1.378, boardMm: 1.6, planeMm: 0.2 };
      const w = calculateTraceWidth({ ...base, mode: 'width', currentA: 3, deltaTC: 20 });
      const i = calculateTraceWidth({ ...base, mode: 'current', widthMil: w.widthMil, deltaTC: 20 });
      const r = calculateTraceWidth({ ...base, mode: 'rise', widthMil: w.widthMil, currentA: 3 });
      near(i.currentA, 3, 1e-6, standard);
      near(r.deltaTC, 20, 1e-6, standard);
    }
  }],

  ['trace: plane and margin behave physically', () => {
    const base = { standard: 'ipc2152', mode: 'width', currentA: 5, deltaTC: 10, thicknessMil: 1.378, boardMm: 1.6 };
    const noPlane = calculateTraceWidth(base).widthMil;
    ok(calculateTraceWidth({ ...base, planeMm: 0.2 }).widthMil < noPlane, 'plane narrows the trace');
    near(calculateTraceWidth({ ...base, marginPct: 20 }).widthMil, calculateTraceWidth({ ...base, currentA: 6 }).widthMil, 1e-12);
    const minW = calculateTraceWidth({ ...base, currentA: 0.01, minWidthMil: 4 });
    eq(minW.widthMil, 4);
    ok(minW.warnings.includes('minWidthApplied'), 'min width warning');
    // IPC-2152 needs far less width than IPC-2221 internal at moderate current
    ok(calculateTraceWidth(base).compare.ipc2221Int > noPlane, 'IPC-2221 internal is more conservative');
  }],

  ['trace: etch factor, plating and AC resistance', () => {
    const base = { standard: 'ipc2221', mode: 'width', isExternal: true, currentA: 1, deltaTC: 10, thicknessMil: 1.378 };
    // 1:1 etch adds the full thickness to the drawn width (trapezoid area = t·(W − t))
    near(calculateTraceWidth({ ...base, etch: '1:1' }).widthMil, 11.825 + 1.378, 1e-3);
    near(calculateTraceWidth({ ...base, etch: '2:1' }).widthMil, 11.825 + 0.689, 1e-3);
    // Plating adds thickness: same area over 1.378 + 0.787 mil
    near(calculateTraceWidth({ ...base, platingMil: 20 / 25.4 }).widthMil, 16.2948 / (1.378 + 20 / 25.4), 1e-3);
    const r = calculateTraceWidth({ ...base, lengthM: 0.1, fHz: 1e3 });
    near(r.dc.acFactor, 1.0082, 1e-3); // δ ≫ t → ≈ 1 + t/(2δ) (δ ≈ 2.1 mm at 1 kHz)
    const hf = calculateTraceWidth({ ...base, lengthM: 0.1, fHz: 1e9 });
    ok(hf.dc.acFactor > 15 && hf.dc.acFactor < 19, `HF factor ${hf.dc.acFactor}`); // ≈ t/δ
    near(calculateTraceWidth(base).currentDensity, 1 / (16.2948 * 6.4516e-4), 1e-3);
  }],

  ['via: stub quarter-wave resonance', () => {
    // 1 mm stub in εr 4 → c / (4 · 0.001 · 2) = 37.47 GHz
    const r = calculateVia({ drillMm: 0.3, lengthMm: 1.6, platingUm: 25, stubMm: 1, er: 4 });
    near(r.stub.quarterWaveHz, 37.474e9, 1e-4);
  }],

  ['trace: DC analysis at ambient + ΔT', () => {
    const r = calculateTraceWidth({
      standard: 'ipc2221', mode: 'width', isExternal: true, currentA: 1, deltaTC: 10,
      thicknessMil: 1.378, ambientC: 25, lengthM: 0.05,
    });
    near(r.dc.conductorC, 35, 1e-12);
    near(r.dc.resistanceOhm, 0.086828, 2e-3);
  }],

  ['padstack: IPC-2221 land = a + 2b + c', () => {
    // Via 0.3 mm ±0.075, level B: a = 0.375; ext = 0.375 + 0.1 + 0.25 = 0.725 mm
    const v = calculatePadstack({ kind: 'via', holeMm: 0.3, tolMm: 0.075, level: 'B', drillAllowMm: 0.1 });
    near(v.landExt, 0.725, 1e-12);
    // Internal uses the drilled hole: a = 0.375 + 0.1, b = 0.025 → 0.475 + 0.05 + 0.25
    near(v.landInt, 0.775, 1e-12);
    // IPC-2222 example: 1.0 mm lead, level B → min hole 1.2 mm
    const c = calculatePadstack({ kind: 'round', leadMm: 1.0, tolMm: 0.05, level: 'B', padMm: 2.0 });
    near(c.minHole, 1.2, 1e-12);
    ok(c.check.class3Ext, 'class 3 ok with 2.0 mm pad');
  }],

  ['padstack: heavy copper adds 0.05 mm per oz above 1', () => {
    const a = calculatePadstack({ kind: 'via', holeMm: 0.3, tolMm: 0, level: 'B', copperOz: 1 });
    const b = calculatePadstack({ kind: 'via', holeMm: 0.3, tolMm: 0, level: 'B', copperOz: 3 });
    near(b.landExt - a.landExt, 0.1, 1e-12);
  }],

  ['via: 0.3 mm drill, 1.6 mm, 25 µm — DC', () => {
    // A = π(0.175² − 0.15²) mm² = 0.025525 mm²; R = 1.724e-8 · 1.6e-3 / 2.5525e-8 = 1.0806 mΩ
    const r = calculateVia({ drillMm: 0.3, lengthMm: 1.6, platingUm: 25, currentA: 1 });
    ok(r.ok, 'ok');
    near(r.aspectRatio, 5.3333, 1e-4);
    near(r.resistanceOhm, 1.08065e-3, 1e-4);
    near(r.thermalResistanceKW, 164.95, 1e-3); // L/(380·A)
    near(r.capacityA, 1.902, 2e-3); // 0.048 · 10^0.44 · 39.56^0.725
  }],

  ['via: parallel vias divide R and R_th, multiply capacity', () => {
    const one = calculateVia({ drillMm: 0.3, lengthMm: 1.6, platingUm: 25, currentA: 4 });
    const four = calculateVia({ drillMm: 0.3, lengthMm: 1.6, platingUm: 25, currentA: 4, count: 4 });
    near(four.totalResistanceOhm, one.resistanceOhm / 4, 1e-12);
    near(four.totalCapacityA, one.capacityA * 4, 1e-12);
    eq(one.viasForCurrent, 3);
    ok(one.warnings.includes('overCapacity') && !four.warnings.includes('overCapacity'), 'capacity warning');
  }],

  ['via: H. Johnson parasitic examples (1.2 nH, 0.5 pF)', () => {
    // L: h = 0.063", d = 0.016" → 5.08·0.063·(ln(15.75)+1) = 1.20 nH
    near(viaInductanceNh(0.063 * 25.4, 0.016 * 25.4), 1.2026, 1e-3);
    // C: T = 0.063", D1 = 0.028", D2 = 0.050", εr = 4.4 → 1.41·4.4·0.063·0.028/0.022 = 0.497 pF
    near(viaCapacitancePf(0.063 * 25.4, 0.028 * 25.4, 0.05 * 25.4, 4.4), 0.49745, 1e-3);
  }],

  ['fusing: Onderdonk and Preece for 10 mil × 1 oz', () => {
    // A = 13.78 mil² = 0.0088903 mm² = 17.545 cmil; k = log10(1 + 1058/259) = 0.70629
    const a = 13.78 * 6.4516e-4;
    near(onderdonkCurrent(a, 1, 25), 2.5669, 1e-3); // 17.545 · √(0.70629/33)
    near(onderdonkTime(a, 2.5669, 25), 1, 1e-3);
    near(preeceCurrent(a), 2.7768, 1e-3); // 10244 · (4.1887e-3 in)^1.5
    near(calculateFusing({ areaMm2: a }).i2t, 6.589, 1e-3);
  }],

  ['units: conversions', () => {
    near(thicknessToMil(1, 'oz'), 1.378);
    near(thicknessToMil(35, 'um'), 1.37795);
    near(thicknessToMil(0.0254, 'mm'), 1);
    near(tempToC(77, 'F'), 25);
    near(tempToC(300, 'K'), 26.85);
    near(riseToC(18, 'F'), 10);
    near(currentToA(500, 'mA'), 0.5);
    near(toMm(100, 'mil'), 2.54);
  }],

  ['spacing: IPC-2221B Table 6-1', () => {
    eq(minimumSpacingMm(230, 'ext', 'b'), 1.25);
    eq(minimumSpacingMm(15, 'ext', 'b'), 0.1);
    eq(minimumSpacingMm(15.5, 'ext', 'b'), 0.1);
    eq(minimumSpacingMm(30.5, 'ext', 'b'), 0.6);
    eq(minimumSpacingMm(20, 'lead', 'b'), 0.25); // A6
    eq(minimumSpacingMm(500, 'ext', 'b'), 2.5);
    // > 500 V: d(301–500 V) + c·(V − 500)
    near(minimumSpacingMm(600, 'inner', 'b'), 0.5, 1e-12); // 0.25 + 100·0.0025 (IPC-2221 §6.3 example)
    near(minimumSpacingMm(600, 'ext', 'b'), 3.0, 1e-12); // 2.5 + 100·0.005
    near(minimumSpacingMm(1000, 'lead', 'b'), 3.025, 1e-12); // 1.5 + 500·0.00305
    near(minimumSpacingMm(1000, 'exthi', 'b'), 25, 1e-12);
    eq(bandIndex(170), 5);
    eq(bandIndex(600), -1);
    eq(spacingTable('b').columns.map((c) => c.code).join(), 'B1,B2,B3,B4,A5,A6,A7');
  }],

  ['spacing: IPC-2221C Table 6-1 (as transcribed in KiCad) and what it changed', () => {
    const c = spacingTable('c');
    const b = spacingTable('b');
    eq(c.columns.map((x) => x.code).join(), 'B1,B2,B3,B4,B5,A6,A7,A8');
    eq(c.name, 'IPC-2221C');
    // Revision c is the default.
    eq(minimumSpacingMm(48, 'ext'), 0.64);
    eq(minimumSpacingMm(48, 'ext', 'c'), 0.64);
    eq(minimumSpacingMm(325, 'ext'), 2.5);
    near(minimumSpacingMm(600, 'ext'), 3.0, 1e-12);
    // Internal conductors are unchanged; external uncoated ones only in the 0.6 → 0.64 mm rounding.
    for (let i = 0; i < c.bands.length; i++) {
      eq(c.bands[i].valuesMm[0], b.bands[i].valuesMm[0], `B1 row ${i}`);
      for (const col of [1, 2]) {
        const [x, y] = [c.bands[i].valuesMm[col], b.bands[i].valuesMm[col]];
        ok(x === y || (x === 0.64 && y === 0.6), `column ${col} row ${i}: ${x} against ${y}`);
      }
    }
    // Permanent polymer coating (B4): larger in every row.
    eq(c.bands.map((r) => r.valuesMm[3]).join(), '0.075,0.075,0.3,0.3,0.8,0.8,0.8,0.8,1.6');
    eq(b.bands.map((r) => r.valuesMm[3]).join(), '0.05,0.05,0.13,0.13,0.4,0.4,0.4,0.4,0.8');
    eq(minimumSpacingMm(325, 'poly'), 1.6);
    eq(minimumSpacingMm(325, 'poly', 'b'), 0.8);
    // Conformal coating over conductors: A5 became B5.
    eq(categoryCode('b', 'conf'), 'A5');
    eq(categoryCode('c', 'conf'), 'B5');
    eq(minimumSpacingMm(10, 'conf'), 0.075);
    eq(minimumSpacingMm(10, 'conf', 'b'), 0.13);
    // The lead categories swapped their numbers, and A8 is new.
    eq(`${categoryCode('b', 'lead')}/${categoryCode('c', 'lead')}`, 'A6/A7');
    eq(`${categoryCode('b', 'leadconf')}/${categoryCode('c', 'leadconf')}`, 'A7/A6');
    eq(locationOf('b', 'A6'), 'lead');
    eq(locationOf('c', 'A6'), 'leadconf');
    eq(minimumSpacingMm(20, 'lead'), 0.25);
    eq(minimumSpacingMm(280, 'leadconf'), 0.4);
    eq(minimumSpacingMm(280, 'leadconf', 'b'), 0.8);
    eq(categoryCode('c', 'leadhi'), 'A8');
    eq(categoryCode('b', 'leadhi'), null);
    eq(locationOf('b', 'A8'), null);
    eq(columnOf('b', 'leadhi'), -1);
    eq(minimumSpacingMm(40, 'leadhi'), 0.8);
    near(minimumSpacingMm(1000, 'leadhi'), 3 + 500 * 0.0061, 1e-12);
    let threw = false;
    try { minimumSpacingMm(40, 'leadhi', 'b'); } catch { threw = true; }
    ok(threw, 'IPC-2221B has no category for uncoated leads above 3050 m');
    // Every column of both tables: the spacing never shrinks as the voltage rises.
    for (const tbl of [b, c]) {
      eq(tbl.perVolt.length, tbl.columns.length);
      tbl.columns.forEach((col, j) => {
        for (let i = 1; i < tbl.bands.length; i++) {
          ok(tbl.bands[i].valuesMm[j] >= tbl.bands[i - 1].valuesMm[j], `${tbl.name} ${col.code} row ${i}`);
        }
        ok(LOCATIONS.includes(col.location) && tbl.perVolt[j] > 0, `${tbl.name} ${col.code}`);
      });
    }
  }],

  ['spacing: inverse (spacing → max voltage)', () => {
    eq(maxVoltageForSpacing(0.6, 'ext', 'b'), 150);
    eq(maxVoltageForSpacing(1.25, 'ext', 'b'), 300);
    near(maxVoltageForSpacing(3, 'ext', 'b'), 600, 1e-12);
    near(maxVoltageForSpacing(0.5, 'inner', 'b'), 600, 1e-12);
    eq(maxVoltageForSpacing(0.05, 'ext', 'b'), 0);
    // Revision c: 0.6 mm no longer reaches the 31–150 V rows (0.64 mm).
    eq(maxVoltageForSpacing(0.6, 'ext'), 30);
    eq(maxVoltageForSpacing(0.64, 'ext'), 150);
    near(maxVoltageForSpacing(3, 'ext'), 600, 1e-12);
    eq(maxVoltageForSpacing(0.8, 'poly'), 300);
    eq(maxVoltageForSpacing(0.8, 'poly', 'b'), 500);
    // Round trip: the spacing for the returned voltage never exceeds the given one.
    for (const rev of ['b', 'c']) {
      for (const { location } of spacingTable(rev).columns) {
        for (const d of [0.1, 0.4, 0.8, 1.5, 5]) {
          const vmax = maxVoltageForSpacing(d, location, rev);
          if (vmax > 0) ok(minimumSpacingMm(vmax, location, rev) <= d + 1e-9, `${rev} ${location} ${d}`);
        }
      }
    }
  }],
];
