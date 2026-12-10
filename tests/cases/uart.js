// UART baud rate and error budget (src/engine/uart.js, src/pages/uart.js).
// Expected values are the rows of the tables the page cites, with the
// arithmetic in the comments: the Microchip ATmega8A "Examples of Baud Rate
// Setting", the TI TL16C550C "Programming Baud Generator" tables and the
// Microchip table of the asynchronous operational range. Independent checks:
// the best setting is found again by trying every divider, and the receiver
// limits by stepping a receiver through a frame one sample at a time.

import { near, eq, ok } from '../assert.js';
import {
  uart, bestDivider, rxLimits, linkRatios, standardRates, frameBits,
  SAMPLES, DIV_STEPS, DATA_BITS, PARITIES, STANDARD_RATES, BAUD_CLOCKS_HZ, HIGHLIGHT_ERR, VOTE, RX_RECOMMENDED,
} from '../../src/engine/uart.js';
import { registerStrings, setLang, getLang } from '../../src/i18n.js';
import { stepsTrace, parseNumber, renderStatic } from '../../src/ui/calculator.js';
import { evaluate, agrees } from './arith.js';
import page from '../../src/pages/uart.js';

registerStrings(page.strings);

// Microchip ATmega8A, "Examples of Baud Rate Setting": [f_OSC, baud rate, U2X, UBRR, error in % as printed].
const MICROCHIP = [
  [16e6, 9600, 0, 103, 0.2], [16e6, 9600, 1, 207, 0.2], [16e6, 115200, 0, 8, -3.5], [16e6, 115200, 1, 16, 2.1],
  [16e6, 57600, 0, 16, 2.1], [16e6, 57600, 1, 34, -0.8], [16e6, 38400, 0, 25, 0.2], [16e6, 250000, 0, 3, 0.0],
  [8e6, 9600, 0, 51, 0.2], [8e6, 115200, 0, 3, 8.5], [8e6, 115200, 1, 8, -3.5], [8e6, 38400, 0, 12, 0.2],
  [20e6, 115200, 0, 10, -1.4], [20e6, 115200, 1, 21, -1.4], [20e6, 9600, 0, 129, 0.2],
  [11.0592e6, 9600, 0, 71, 0.0], [11.0592e6, 115200, 0, 5, 0.0], [11.0592e6, 115200, 1, 11, 0.0], [1.8432e6, 115200, 0, 0, 0.0],
  [1e6, 9600, 0, 6, -7.0], [1e6, 9600, 1, 12, 0.2], [1e6, 38400, 0, 1, -18.6], [1e6, 14400, 0, 3, 8.5],
  // Rows whose target is above the highest rate of the clock (f_OSC / 16): the tables give UBRR = 0, the closest match there is.
  [3.6864e6, 250000, 0, 0, -7.8], [7.3728e6, 500000, 0, 0, -7.8], [14.7456e6, 1000000, 0, 0, -7.8],
  // … and one that is the highest rate itself.
  [4e6, 500000, 1, 0, 0.0],
];
// The three rows of that table whose target lies above f_OSC / 16.
const ABOVE = MICROCHIP.filter(([fclkHz, baud, u2x]) => baud > fclkHz / (u2x ? 8 : 16));
// TI TL16C550C (SLLS177), "Programming Baud Generator": [XIN, baud rate, divisor, size of the error in % as printed, decimals printed].
// A row the table leaves without an error is exact (0).
const TI = [
  [1.8432e6, 110, 1047, 0.026, 3], [1.8432e6, 134.5, 857, 0.058, 3], [1.8432e6, 2000, 58, 0.69, 2], [1.8432e6, 9600, 12, 0, 3],
  [1.8432e6, 38400, 3, 0, 3], [1.8432e6, 56000, 2, 2.86, 2],
  [3.072e6, 110, 1745, 0.026, 3], [3.072e6, 1800, 107, 0.312, 3], [3.072e6, 3600, 53, 0.628, 3], [3.072e6, 7200, 27, 1.23, 2], [3.072e6, 9600, 20, 0, 3],
];
// Microchip megaAVR datasheets, "Asynchronous Operational Range": [D, R_slow in %, R_fast in %, recommended maximum receiver error in %].
const RX_TABLE = {
  16: [[5, 93.20, 106.67, 3.0], [6, 94.12, 105.79, 2.5], [7, 94.81, 105.11, 2.0], [8, 95.36, 104.58, 2.0], [9, 95.81, 104.14, 1.5], [10, 96.17, 103.78, 1.5]],
  8: [[5, 94.12, 105.66, 2.5], [6, 94.92, 104.92, 2.0], [7, 95.52, 104.35, 1.5], [8, 96.00, 103.90, 1.5], [9, 96.39, 103.53, 1.5], [10, 96.70, 103.23, 1.0]],
};
// The tinyAVR 1-series: BAUD = 64 … 65535 in steps of 1/64.
const TINY = { k: 64, nmax: 65535 / 64 };

const err = (r) => (r.ok ? 'ok' : r.errors.join());

/** True when no number anywhere in the result is NaN or infinite. */
function finiteAll(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(finiteAll);
  return true;
}

// ---- Independent references ----

/** The setting with the smallest error, found by trying every divider from 1 to the largest one (the smaller M on a tie). */
function bruteBest(fclkHz, baud, s, k, mMax) {
  let best = null;
  for (let m = k; m <= mMax; m++) {
    const e = Math.abs((fclkHz * k) / (s * m) / baud - 1);
    if (best === null || e < best.e) best = { m, e };
  }
  return best;
}

/**
 * A receiver stepped through a frame one sample at a time. Time is counted in
 * bit times of the incoming data; a receiver sample period is ratio/S of them
 * (ratio = incoming rate over receiver rate). The receiver's first sample of
 * the start bit comes `late` sample periods after the start edge (0 … 1).
 * Returns the time of sample `j` (1 … S) of the stop bit.
 */
function stopSampleTime(s, d, ratio, late, j) {
  const step = ratio / s;
  let time = late * step;
  let bit = 0;
  let n = 1;
  while (!(bit === d + 1 && n === j)) {
    time += step;
    n++;
    if (n > s) { n = 1; bit++; }
  }
  return time;
}

/** The ratio at which `accepts(ratio)` changes, between lo and hi. */
function edgeOf(accepts, lo, hi) {
  let a = lo;
  let b = hi;
  const atLo = accepts(a);
  for (let i = 0; i < 80; i++) {
    const mid = (a + b) / 2;
    if (accepts(mid) === atLo) a = mid; else b = mid;
  }
  return (a + b) / 2;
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
/** The x of the middle-sample ticks of one row of the drawing ('rx': first row, 'tx': second). */
const tickXs = (svgText, which) => [...svgText.matchAll(/<path class="wire(?: good| bad)?" d="((?:M[\d.]+,[\d.]+V[\d.]+)+)"/g)][which === 'rx' ? 0 : 1][1]
  .split('M').filter(Boolean).map((p) => Number(p.split(',')[0]));

export const cases = [
  ['uart: Microchip ATmega8A, "Examples of Baud Rate Setting": UBRR and error of every row', () => {
    for (const [fclkHz, baud, u2x, ubrr, errPct] of MICROCHIP) {
      const s = u2x ? 8 : 16;
      const where = `${fclkHz / 1e6} MHz, ${baud} baud, U2X = ${u2x}`;
      // The ATmega register holds 12 bits: UBRR = 0 … 4095, DIV = UBRR + 1 up to 4096.
      const r = uart({ fclkHz, baud, s, nmax: 4096 });
      eq(err(r), 'ok', where);
      eq(r.reg, ubrr, `${where}: UBRR`);
      eq(r.m, ubrr + 1, `${where}: DIV = UBRR + 1`);
      eq(r.div, ubrr + 1, where);
      // The datasheet's formulas: BAUD = f_OSC / (16·(UBRR + 1)), with U2X f_OSC / (8·(UBRR + 1)); Error = (closest match / baud rate − 1)·100 %.
      near(r.actual, fclkHz / (s * (ubrr + 1)), 1e-12, `${where}: rate`);
      ok(Math.abs(r.err - (fclkHz / (s * (ubrr + 1)) / baud - 1)) < 1e-12, `${where}: error formula`);
      ok(Math.abs(r.err * 100 - errPct) <= 0.05, `${where}: ${(r.err * 100).toFixed(3)} % against ${errPct} % in the table`);
      if (errPct === 0) eq(r.err, 0, `${where}: exact`);
      // What the tables print in bold: below 0.5 %.
      eq(r.highlight, Math.abs(errPct) < 0.5, `${where}: highlight`);
      // A target above f_OSC / S is the only case in which the divider is at its limit; it is said so.
      eq(r.limit, baud > fclkHz / s ? 'high' : null, `${where}: limit`);
      eq(r.warnings.includes('ua_baudHigh'), baud > fclkHz / s, `${where}: warning`);
    }
    eq(MICROCHIP.length, 27);
    eq(ABOVE.length, 3);
    // A few rows by hand.
    // 16 MHz, 9600: 16e6/(16·9600) = 104.17 → DIV 104: 16e6/1664 = 9615.385 baud, +0.160 %
    const a = uart({ fclkHz: 16e6, baud: 9600 });
    near(a.actual, 9615.385, 1e-6);
    near(a.err, 0.0016026, 1e-4);
    // 1 MHz, 38400: 1e6/(16·38400) = 1.628 → DIV 1: 62500 baud (+62.8 %), DIV 2: 31250 baud (−18.62 %)
    const b = uart({ fclkHz: 1e6, baud: 38400 });
    eq(b.m, 2);
    near(b.actual, 31250, 1e-12);
    near(b.err, -0.186198, 1e-5);
    near(b.other.err, 0.627604, 1e-5);
    // 1 MHz, 9600: 1e6/(16·9600) = 6.510 → DIV 6: 10416.7 baud (+8.51 %), DIV 7: 8928.57 baud (−6.994 %)
    const c = uart({ fclkHz: 1e6, baud: 9600 });
    eq(c.m, 7);
    near(c.actual, 8928.571, 1e-6);
    near(c.err, -0.069940, 1e-5);
    // 20 MHz, 115200 with U2X: 20e6/(8·115200) = 21.70 → DIV 22: 113636.4 baud, −1.357 %
    const d = uart({ fclkHz: 20e6, baud: 115200, s: 8 });
    eq(d.m, 22);
    near(d.actual, 113636.36, 1e-7);
    near(d.err, -0.013573, 1e-4);
  }],

  ['uart: 16 MHz and 115200 baud, the worked example in normal and in double-speed mode', () => {
    // x = 16 MHz / (16 · 115200) = 16e6 / 1843200 = 8.680556
    // DIV = 8: 16e6 / 128 = 125000 baud, +8.507 %;  DIV = 9: 16e6 / 144 = 111111.1 baud, 111111.1/115200 − 1 = −3.549 %
    const r = uart({ fclkHz: 16e6, baud: 115200 });
    eq(r.ok, true);
    eq(`${r.s}/${r.k}/${r.dataBits}/${r.parity}/${r.d}`, '16/1/8/none/8', 'defaults: 16 samples, integer divider, 8N1');
    near(r.idealM, 8.680556, 1e-6);
    eq(r.ideal, r.idealM, 'integer divider: M is DIV');
    eq(r.m, 9);
    eq(r.div, 9);
    eq(`${r.divInt}/${r.divFrac}`, '9/0');
    eq(r.reg, 8, 'DIV − 1, what an ATmega takes as UBRR');
    near(r.actual, 111111.111, 1e-8);
    near(r.err, -0.0354938, 1e-6);
    near(r.err * 100, -3.549, 2e-4);
    near(r.bitS, 9e-6, 1e-12, 'a bit lasts 16 · 9 clock periods of 62.5 ns');
    eq(r.other.m, 8, 'the neighbour that was not taken');
    near(r.other.actual, 125000, 1e-12);
    near(r.other.err, 0.0850694, 1e-6);
    eq(r.roundingDiffers, false, '8.68 rounds to 9 as well');
    near(r.maxBaud, 1e6, 1e-12, 'DIV = 1: 16 MHz / 16');
    eq(r.minBaud, null);
    eq(r.nmax, null);
    eq(r.mMax, null);
    eq(r.highlight, false);
    eq(`${r.t1}/${r.t2}`, '0/0');
    eq(r.warnings.length, 0);
    eq(r.fclkHz, 16e6);
    eq(r.baud, 115200);
    // Double speed: x = 16e6 / (8 · 115200) = 17.3611;  DIV = 17: 16e6 / 136 = 117647.1 baud, +2.124 %;  DIV = 18: 111111.1 baud, −3.549 %
    const d = uart({ fclkHz: 16e6, baud: 115200, s: 8 });
    eq(d.m, 17);
    eq(d.reg, 16);
    near(d.actual, 117647.059, 1e-8);
    near(d.err, 0.02124183, 1e-6);
    near(d.err * 100, 2.124, 2e-4);
    eq(d.other.m, 18);
    near(d.other.err, r.err, 1e-12, 'DIV = 18 at 8 samples is DIV = 9 at 16');
    near(d.maxBaud, 2e6, 1e-12);
    // The limit of the ATmega register does not change the setting; it adds the lowest rate: 16e6 / (16 · 4096) = 244.14 baud.
    const lim = uart({ fclkHz: 16e6, baud: 115200, nmax: 4096 });
    eq(lim.m, 9);
    eq(lim.mMax, 4096);
    near(lim.minBaud, 244.140625, 1e-12);
    eq(`${SAMPLES}|${DIV_STEPS}|${DATA_BITS}|${PARITIES}`, '16,8|1,8,16,32,64|5,6,7,8,9|none,even,odd');
    eq(HIGHLIGHT_ERR, 0.005);
    // The function on its own gives the same setting.
    const b = bestDivider({ fclkHz: 16e6, baud: 115200 });
    eq(`${b.ok}/${b.m}/${b.other.m}/${b.rounded}`, 'true/9/8/9');
    eq(b.actual, r.actual);
    eq(b.err, r.err);
  }],

  ['uart: TI TL16C550C, "Programming Baud Generator": divisor and error of the two tables', () => {
    for (const [fclkHz, baud, divisor, errPct, decimals] of TI) {
      const where = `${fclkHz / 1e6} MHz, ${baud} baud`;
      // divisor = XIN / (baud rate · 16), 1 … 2¹⁶ − 1
      const r = uart({ fclkHz, baud, s: 16, nmax: 65535 });
      eq(err(r), 'ok', where);
      eq(r.m, divisor, `${where}: divisor`);
      eq(r.mMax, 65535);
      near(r.actual, fclkHz / (16 * divisor), 1e-12, where);
      // The tables give the size of the error only, to three or to two decimals.
      const tol = decimals === 3 ? 0.001 : 0.005;
      ok(Math.abs(Math.abs(r.err) * 100 - errPct) <= tol, `${where}: ${(Math.abs(r.err) * 100).toFixed(4)} % against ${errPct} %`);
      if (errPct === 0) eq(r.err, 0, `${where}: exact`);
    }
    eq(TI.length, 11);
    // 110 baud from 1.8432 MHz: 1843200/(16·110) = 1047.27 → 1047: 1843200/16752 = 110.0287 baud, +0.026 %
    const a = uart({ fclkHz: 1.8432e6, baud: 110, nmax: 65535 });
    near(a.actual, 110.02865, 1e-7);
    near(a.err, 2.6048e-4, 1e-4);
    // 134.5 baud: 1843200/(16·134.5) = 856.506. 856 is 0.0591 % fast, 857 is 0.0577 % slow: the table's 857 is the closer rate, by a hair.
    const b = uart({ fclkHz: 1.8432e6, baud: 134.5, nmax: 65535 });
    eq(b.m, 857);
    near(b.err, -5.769e-4, 1e-3);
    near(b.other.err, 5.906e-4, 1e-3);
    // 56000 baud: 1843200/(16·56000) = 2.057 → 2: 57600 baud, +2.857 %
    near(uart({ fclkHz: 1.8432e6, baud: 56000, nmax: 65535 }).err, 0.02857143, 1e-6);
    // The largest divisor gives the lowest rate: 1843200/(16·65535) = 1.7578 baud.
    near(a.minBaud, 1.757839, 1e-6);
    eq(uart({ fclkHz: 1.8432e6, baud: 1.76, nmax: 65535 }).m, 65455);
    // Below it the divisor stays at 65535: 1.7 baud gets 1.7578 baud, +3.40 %, and the warning.
    const lowest = uart({ fclkHz: 1.8432e6, baud: 1.7, nmax: 65535 });
    eq(`${lowest.ok}/${lowest.m}/${lowest.limit}/${lowest.other}`, 'true/65535/low/null');
    near(lowest.err, 1.757839 / 1.7 - 1, 1e-5);
    ok(lowest.warnings.includes('ua_baudLow'), 'warning');
  }],

  ['uart: fractional baud rate generator of the tinyAVR 1-series (k = 64)', () => {
    // BAUD = 64 · f_CLK_PER / (S · f_BAUD) = 64 · 20e6 / (16 · 9600) = 8333.33
    // BAUD = 8333: f_BAUD = 64 · 20e6 / (16 · 8333) = 80e6 / 8333 = 9600.384 baud, +40.0 ppm;  8334: 9599.232 baud, −80.0 ppm
    const r = uart({ fclkHz: 20e6, baud: 9600, s: 16, ...TINY });
    eq(err(r), 'ok');
    eq(r.k, 64);
    near(r.idealM, 8333.3333, 1e-8);
    near(r.ideal, 130.208333, 1e-8, 'the ideal DIV is the same as for an integer divider');
    eq(r.m, 8333);
    near(r.actual, 80e6 / 8333, 1e-12);
    near(r.actual, 9600.384, 1e-7);
    near(r.err, 4.00016e-5, 1e-5);
    eq(r.other.m, 8334);
    near(r.other.err, -7.99936e-5, 1e-5);
    // DIV = 8333/64 = 130.203125 = 130 + 13/64: the six least significant bits of BAUD are the fraction.
    eq(r.div, 130.203125);
    eq(`${r.divInt}/${r.divFrac}`, '130/13');
    eq(r.divInt * 64 + r.divFrac, r.m);
    eq(r.m % 64, 13, 'the six low bits');
    eq(r.reg, null, 'DIV − 1 is the register of an integer divider only');
    eq(r.mMax, 65535);
    near(r.maxBaud, 1.25e6, 1e-12, 'BAUD = 64');
    near(r.minBaud, 80e6 / 65535, 1e-12, 'BAUD = 65535');
    eq(r.highlight, true);
    // The clock and rate of the integer example: 64 · 16e6 / (16 · 115200) = 555.56 → 556 = 8 + 44/64: 64e6 / 556 = 115107.9 baud, −0.0799 %.
    const a = uart({ fclkHz: 16e6, baud: 115200, ...TINY });
    eq(a.m, 556);
    eq(a.div, 8.6875);
    eq(`${a.divInt}/${a.divFrac}`, '8/44');
    near(a.actual, 115107.914, 1e-8);
    near(a.err, -7.99361e-4, 1e-5);
    ok(Math.abs(a.err) < Math.abs(uart({ fclkHz: 16e6, baud: 115200 }).err) / 40, 'against −3.549 % with the integer divider');
    // Double speed: 64 · 16e6 / (8 · 115200) = 1111.11 → 1111: 128e6 / 1111 = 115211.5 baud, +100 ppm.
    const d = uart({ fclkHz: 16e6, baud: 115200, s: 8, ...TINY });
    eq(d.m, 1111);
    near(d.err, 1.0001e-4, 1e-4);
    // The ends of the register: BAUD = 64 is 1 Mbaud at 16 MHz, BAUD = 65535 is 64e6/65535 = 976.577 baud.
    eq(uart({ fclkHz: 16e6, baud: 1e6, ...TINY }).m, 64);
    eq(uart({ fclkHz: 16e6, baud: 64e6 / 65535, ...TINY }).m, 65535);
    eq(`${uart({ fclkHz: 16e6, baud: 1e6, ...TINY }).limit}/${uart({ fclkHz: 16e6, baud: 64e6 / 65535, ...TINY }).limit}`, 'null/null', 'the ends themselves are inside');
    // Beyond the ends the register stays at its end: 1.0001 Mbaud gets BAUD = 64 (−0.01 %), 900 baud gets BAUD = 65535 (976.577 baud, +8.51 %).
    const high = uart({ fclkHz: 16e6, baud: 1000100, ...TINY });
    eq(`${high.ok}/${high.m}/${high.div}/${high.limit}/${high.warnings.join()}`, 'true/64/1/high/ua_baudHigh');
    near(high.err, 1e6 / 1000100 - 1, 1e-9);
    const low = uart({ fclkHz: 16e6, baud: 900, ...TINY });
    eq(`${low.ok}/${low.m}/${low.limit}`, 'true/65535/low');
    eq(`${low.divInt}/${low.divFrac}`, '1023/63', 'DIV = 1023 + 63/64');
    near(low.actual, 976.5774, 1e-7);
    near(low.minBaud, 976.5774, 1e-7);
    near(low.err, 976.5774 / 900 - 1, 1e-6);
    near(low.ideal, 16e6 / (16 * 900), 1e-12, 'the DIV it would need: 1111.1 against 1023.98');
    ok(low.warnings.includes('ua_baudLow'), 'warning');
    // Every step count: M is a whole number of steps, DIV = M / k, and finer steps never give a larger error.
    let last = Infinity;
    for (const k of DIV_STEPS) {
      const x = uart({ fclkHz: 16e6, baud: 115200, k });
      ok(Number.isInteger(x.m) && x.m >= k, `k = ${k}: M`);
      eq(x.div, x.m / k, `k = ${k}: DIV`);
      eq(x.reg === null, k > 1, `k = ${k}: register value`);
      ok(Math.abs(x.err) <= last + 1e-15, `k = ${k}: the steps of a coarser divider are steps of the finer one`);
      last = Math.abs(x.err);
    }
  }],

  ['uart: the setting is chosen by its error, not by rounding the ideal divider', () => {
    // x = 2.24 MHz / (16 · 100000) = 1.4. DIV = 1: 140000 baud, +40 %. DIV = 2: 70000 baud, −30 %.
    // Rounding 1.4 gives 1; the rate that is closer to the target is that of DIV = 2.
    const r = uart({ fclkHz: 2.24e6, baud: 100000 });
    near(r.idealM, 1.4, 1e-12);
    eq(Math.round(r.idealM), 1);
    eq(r.m, 2);
    near(r.actual, 70000, 1e-12);
    near(r.err, -0.3, 1e-12);
    eq(r.other.m, 1);
    near(r.other.err, 0.4, 1e-12);
    eq(r.roundingDiffers, true);
    eq(bestDivider({ fclkHz: 2.24e6, baud: 100000 }).rounded, 1);
    // Between two dividers a and a + 1 the errors are equal at their harmonic mean 2·a·(a + 1)/(2·a + 1),
    // which lies below a + 0.5: in between, rounding goes down and the closer rate is up.
    for (const a of [1, 2, 3, 5, 10, 50, 400]) {
      const tie = (2 * a * (a + 1)) / (2 * a + 1);
      const at = (x) => uart({ fclkHz: x * 16 * 9600, baud: 9600 });
      const mid = at((tie + a + 0.5) / 2);
      eq(mid.m, a + 1, `a = ${a}: between the tie and a + 0.5`);
      eq(mid.roundingDiffers, true, `a = ${a}`);
      eq(mid.other.m, a, `a = ${a}`);
      ok(Math.abs(mid.err) < Math.abs(mid.other.err), `a = ${a}: smaller error`);
      const below = at(tie - (tie - a) * 0.02);
      eq(below.m, a, `a = ${a}: just below the tie`);
      eq(below.roundingDiffers, false);
      const above = at(a + 0.5 + 0.4 * 0.5);
      eq(above.m, a + 1, `a = ${a}: above a + 0.5`);
      eq(above.roundingDiffers, false);
    }
    // Against trying every divider, for integer and fractional generators.
    let count = 0;
    let outside = 0;
    for (const fclkHz of [1e6, 1.8432e6, 3.579545e6, 4e6, 7.3728e6, 8e6, 12e6, 16e6, 18.432e6, 20e6, 25e6]) {
      for (const baud of [110, 134.5, 300, 1200, 2400, 9600, 14400, 19200, 31250, 38400, 57600, 76800, 115200, 230400, 250000, 500000, 1e6]) {
        for (const s of SAMPLES) {
          for (const [k, nmax] of [[1, 4096], [8, 512], [16, 256]]) {
            const where = `${fclkHz} Hz, ${baud} baud, S = ${s}, k = ${k}`;
            const got = bestDivider({ fclkHz, baud, s, k, nmax });
            const x = (fclkHz * k) / (s * baud);
            // The search covers a target outside the range as well: the divider at the end next to it is the closest there is.
            const want = bruteBest(fclkHz, baud, s, k, nmax * k);
            eq(got.ok, true, where);
            eq(got.m, want.m, where);
            near(Math.abs(got.err), want.e, 1e-9, where);
            eq(got.limit, x < k ? 'high' : x > nmax * k ? 'low' : null, `${where}: limit`);
            if (got.limit) {
              outside++;
              eq(got.m, got.limit === 'high' ? k : nmax * k, `${where}: the end of the range`);
              eq(got.other, null, `${where}: no second neighbour at a limit`);
              ok(got.limit === 'high' ? got.err < 0 : got.err > 0, `${where}: the nearest rate is on the near side of the target`);
            }
            ok(got.other === null || Math.abs(got.err) <= Math.abs(got.other.err), `${where}: not worse than its neighbour`);
            ok(got.other === null || Math.abs(got.other.m - got.m) === 1, `${where}: neighbours`);
            // The rate of the setting, by the formula of the generator.
            near(got.actual, (fclkHz * k) / (s * got.m), 1e-12, where);
            count++;
          }
        }
      }
    }
    ok(count > 1000 && outside > 100, `settings compared with the search over every divider (${count}, ${outside} of them outside the range)`);
    // An ideal divider within one part in 10⁹ of a whole number is that number: no error, no second neighbour.
    const noise = uart({ fclkHz: 16e6 * (1 + 2e-10), baud: 1e6 });
    eq(`${noise.m}/${noise.err}/${noise.other}`, '1/0/null');
    eq(`${uart({ fclkHz: 144 * 9600 * (1 - 4e-10), baud: 9600 }).m}/${uart({ fclkHz: 144 * 9600 * (1 - 4e-10), baud: 9600 }).err}`, '9/0');
    // … and further away it is not: 1e-8 above 1 is DIV = 1 with that error, and DIV = 2 as the other neighbour.
    const off = uart({ fclkHz: 16e6 * (1 + 1e-8), baud: 1e6 });
    eq(`${off.m}/${off.other.m}`, '1/2');
    near(off.err, 1e-8, 1e-6);
    // The ends of the range within that noise are the ends, without a warning; beyond the noise the target is outside the range.
    const onEnd = uart({ fclkHz: 16e6 * (1 - 5e-10), baud: 1e6 });
    eq(`${onEnd.m}/${onEnd.err}/${onEnd.limit}/${onEnd.warnings.length}`, '1/0/null/0');
    const pastEnd = uart({ fclkHz: 16e6 * (1 - 1e-8), baud: 1e6 });
    eq(`${pastEnd.m}/${pastEnd.limit}/${pastEnd.warnings.join()}`, '1/high/ua_baudHigh');
    near(pastEnd.err, -1e-8, 1e-6);
    const onLow = uart({ fclkHz: 16e6, baud: 244.140625 * (1 - 5e-10), nmax: 4096 });
    eq(`${onLow.m}/${onLow.err}/${onLow.limit}`, '4096/0/null');
    const pastLow = uart({ fclkHz: 16e6, baud: 244.140625 * (1 - 1e-8), nmax: 4096 });
    eq(`${pastLow.m}/${pastLow.limit}/${pastLow.warnings.join()}`, '4096/low/ua_baudLow');
    near(pastLow.err, 1e-8, 1e-6);
    // A target that a divider meets exactly is found again without error, whatever the rounding of the division.
    for (const m of [1, 2, 3, 7, 13, 100, 999, 4096]) {
      for (const fclkHz of [1e6, 11059200, 16e6, 3579545]) {
        const exact = uart({ fclkHz, baud: fclkHz / (16 * m), nmax: 4096 });
        eq(exact.m, m, `${fclkHz} / (16 · ${m})`);
        eq(exact.err, 0, `${fclkHz} / (16 · ${m}): no error`);
        eq(exact.other, null, 'a whole number has no second neighbour');
      }
    }
  }],

  ['uart: receiver limits and recommended errors of the datasheet table, all twelve rows', () => {
    for (const s of SAMPLES) {
      for (const [d, slow, fast, rec] of RX_TABLE[s]) {
        const lim = rxLimits(s, d);
        const where = `S = ${s}, D = ${d}`;
        eq((lim.slow * 100).toFixed(2), slow.toFixed(2), `${where}: R_slow`);
        eq((lim.fast * 100).toFixed(2), fast.toFixed(2), `${where}: R_fast`);
        near(lim.rec * 100, rec, 1e-12, `${where}: recommended maximum receiver error`);
        eq(lim.rec, RX_RECOMMENDED[s][d], `${where}: from the table, not from a formula`);
        eq(`${lim.sF}/${lim.sM}`, s === 16 ? '8/9' : '4/5', `${where}: first and middle voting sample`);
        // The formulas of the datasheet, written out here once more.
        near(lim.slow, (s * (d + 1)) / (s * (d + 1) + lim.sF - 1), 1e-15, where);
        near(lim.fast, (s * (d + 2)) / (s * (d + 1) + lim.sM), 1e-15, where);
        ok(lim.slow < 1 && lim.fast > 1, where);
        // The recommendation leaves room for both ends: twice its value fits inside the smaller of the two distances.
        ok(lim.rec * 2 <= Math.min(1 - lim.slow, lim.fast - 1) + 1e-12, `${where}: twice the recommendation fits`);
      }
    }
    // By hand, 8 data bits at 16 samples: 16·9/(16·9 + 8 − 1) = 144/151 = 0.95364; 16·10/(16·9 + 9) = 160/153 = 1.04575
    near(rxLimits(16, 8).slow, 144 / 151, 1e-15);
    near(rxLimits(16, 8).fast, 160 / 153, 1e-15);
    // … and at 8 samples: 8·9/(72 + 3) = 72/75 = 0.96 exactly; 80/77 = 1.03896
    near(rxLimits(8, 8).slow, 0.96, 1e-15);
    near(rxLimits(8, 8).fast, 80 / 77, 1e-15);
    eq(JSON.stringify(VOTE), '{"8":{"sF":4,"sM":5},"16":{"sF":8,"sM":9}}');
    // A longer frame and fewer samples both narrow the range.
    for (const s of SAMPLES) {
      for (let d = 6; d <= 10; d++) {
        ok(rxLimits(s, d).slow > rxLimits(s, d - 1).slow && rxLimits(s, d).fast < rxLimits(s, d - 1).fast, `S = ${s}: D = ${d} against ${d - 1}`);
      }
    }
    for (let d = 5; d <= 10; d++) ok(rxLimits(8, d).slow > rxLimits(16, d).slow && rxLimits(8, d).fast < rxLimits(16, d).fast, `D = ${d}: 8 samples against 16`);
    // D counts the parity bit; the table ends at 9 data bits with parity.
    eq(`${frameBits(8, 'none')}/${frameBits(8, 'even')}/${frameBits(7, 'odd')}/${frameBits(5, 'none')}/${frameBits(9, 'odd')}`, '8/9/8/5/10');
    eq(uart({ fclkHz: 16e6, baud: 9600, dataBits: 9, parity: 'even' }).rx.d, 10);
    eq(uart({ fclkHz: 16e6, baud: 9600, dataBits: 7, parity: 'even' }).rx.fast, rxLimits(16, 8).fast, '7E1 is as long as 8N1');
    eq(uart({ fclkHz: 16e6, baud: 9600, s: 8, dataBits: 5 }).rx.rec, 0.025);
    for (const [s, d] of [[4, 8], [32, 8], [16, 4], [16, 11], [16, 8.5], [8, NaN], [undefined, 8]]) eq(rxLimits(s, d), null, `S = ${s}, D = ${d}`);
  }],

  ['uart: the receiver limits are a count of samples up to the stop bit', () => {
    // The receiver sees the start edge up to one sample period late and counts its own samples from there.
    // Slow sender: the first voting sample of the stop bit must not come before that bit begins (edge seen at once).
    // Fast sender: the middle voting sample of the stop bit must not come after that bit ends (edge seen a full period late).
    for (const s of SAMPLES) {
      const { sF, sM } = VOTE[s];
      for (let d = 5; d <= 10; d++) {
        const lim = rxLimits(s, d);
        const where = `S = ${s}, D = ${d}`;
        const slow = edgeOf((ratio) => stopSampleTime(s, d, ratio, 0, sF) >= d + 1, 0.8, 1);
        const fast = edgeOf((ratio) => stopSampleTime(s, d, ratio, 1, sM) <= d + 2, 1, 1.2);
        near(slow, lim.slow, 1e-9, `${where}: slow limit by stepping`);
        near(fast, lim.fast, 1e-9, `${where}: fast limit by stepping`);
        // At equal rates the three voting samples of every bit lie well inside it, for any phase of the edge.
        for (const late of [0, 0.5, 1]) {
          for (const j of [sF, sM, sF + 2]) {
            const time = stopSampleTime(s, d, 1, late, j);
            ok(time > d + 1.3 && time < d + 1.8, `${where}: sample ${j} of the stop bit at ${time}`);
          }
        }
        // Just inside the range both conditions hold for every phase of the edge; just outside one of them fails.
        for (const late of [0, 0.25, 0.5, 0.75, 1]) {
          ok(stopSampleTime(s, d, lim.slow * 1.0001, late, sF) >= d + 1, `${where}: inside the slow limit, phase ${late}`);
          ok(stopSampleTime(s, d, lim.fast * 0.9999, late, sM) <= d + 2, `${where}: inside the fast limit, phase ${late}`);
        }
        ok(stopSampleTime(s, d, lim.slow * 0.9999, 0, sF) < d + 1, `${where}: outside the slow limit`);
        ok(stopSampleTime(s, d, lim.fast * 1.0001, 1, sM) > d + 2, `${where}: outside the fast limit`);
      }
    }
  }],

  ['uart: link budget with exact ratios, in both directions', () => {
    // 16 MHz / 115200: g = 111111.1/115200 − 1 = −3.5494 %.
    const g = 16e6 / 144 / 115200 - 1;
    // No tolerances. This device receives at 1/(1 + g) = 115200/111111.1 = 1.0368 of its own rate; the other end at 1 + g = 0.964506.
    const r = uart({ fclkHz: 16e6, baud: 115200 });
    near(r.link.rx.min, 1.0368, 1e-12);
    eq(r.link.rx.max, r.link.rx.min, 'one value without tolerances');
    near(r.link.tx.min, 0.9645062, 1e-7);
    eq(r.link.tx.max, r.link.tx.min);
    // Limits for 8 bits at 16 samples: 0.953642 … 1.045752. Both directions pass: 1.045752 − 1.0368 = 0.008952; 0.964506 − 0.953642 = 0.010864.
    eq(`${r.link.rx.ok}/${r.link.tx.ok}`, 'true/true');
    near(r.link.rx.margin, 160 / 153 - 1.0368, 1e-9);
    near(r.link.rx.margin, 0.0089516, 1e-5);
    eq(r.link.rx.margin, r.link.rx.marginFast, 'the fast limit is the near one');
    near(r.link.tx.margin, 0.0108638, 1e-5);
    eq(r.link.tx.margin, r.link.tx.marginSlow);
    near(r.mismatch, 0.0368, 1e-9, 'the larger of the two mismatches');
    // The other end off by ±1 %:
    //   this device receives 0.99 · 1.0368 = 1.026432 … 1.01 · 1.0368 = 1.047168, above 1.045752: too fast
    //   the other end receives 0.964506/1.01 = 0.954957 … 0.964506/0.99 = 0.974249: inside 0.953642 … 1.045752
    // One direction fails, the other passes.
    const o = uart({ fclkHz: 16e6, baud: 115200, tolOther: 0.01 });
    near(o.link.rx.min, 1.026432, 1e-9);
    near(o.link.rx.max, 1.047168, 1e-9);
    near(o.link.tx.min, 0.9549566, 1e-7);
    near(o.link.tx.max, 0.9742487, 1e-7);
    eq(`${o.link.rx.slowOk}/${o.link.rx.fastOk}/${o.link.rx.ok}`, 'true/false/false');
    eq(`${o.link.tx.slowOk}/${o.link.tx.fastOk}/${o.link.tx.ok}`, 'true/true/true');
    near(o.link.rx.margin, 160 / 153 - 1.047168, 1e-9);
    ok(o.link.rx.margin < 0 && o.link.tx.margin > 0, 'negative outside');
    eq(o.warnings.join(), 'ua_rxFail');
    near(o.mismatch, 0.047168, 1e-9);
    // … because the range is not symmetric about 1: a ratio r fails one way and 1/r passes the other for 1.045752 < r < 1/0.953642 = 1.048611.
    const lim = rxLimits(16, 8);
    ok(1 / lim.slow > lim.fast, '1/R_slow = 1.0486 is above R_fast = 1.0458');
    // With its own clock off by ±0.5 % as well, the other direction goes too: 0.964506 · 0.995 / 1.01 = 0.950182 < 0.953642.
    const both = uart({ fclkHz: 16e6, baud: 115200, tol: 0.005, tolOther: 0.01 });
    near(both.link.tx.min, 0.9501818, 1e-7);
    near(both.link.tx.max, (1 + g) * 1.005 / 0.99, 1e-12);
    near(both.link.rx.min, 0.99 / ((1 + g) * 1.005), 1e-12);
    near(both.link.rx.max, 1.01 / ((1 + g) * 0.995), 1e-12);
    eq(both.warnings.join(), 'ua_rxFail,ua_txFail');
    // The formulas, against every corner of the two tolerances and the middle.
    for (const err0 of [g, 0, 0.0212418, -0.0699, 0.0016, 4e-5]) {
      for (const [t1, t2] of [[0, 0], [0.01, 0], [0, 0.02], [0.005, 0.015], [50e-6, 100e-6], [0.02, 0.02], [0.1, 0.3]]) {
        const x = linkRatios(err0, t1, t2);
        const where = `g = ${err0}, t1 = ${t1}, t2 = ${t2}`;
        near(x.rx.min, (1 - t2) / ((1 + err0) * (1 + t1)), 1e-14, where);
        near(x.rx.max, (1 + t2) / ((1 + err0) * (1 - t1)), 1e-14, where);
        near(x.tx.min, ((1 + err0) * (1 - t1)) / (1 + t2), 1e-14, where);
        near(x.tx.max, ((1 + err0) * (1 + t1)) / (1 - t2), 1e-14, where);
        // The two directions are each other's reciprocal.
        near(x.rx.min * x.tx.max, 1, 1e-14, where);
        near(x.rx.max * x.tx.min, 1, 1e-14, where);
        const seenRx = [];
        const seenTx = [];
        for (const c of [-t1, 0, t1]) {
          for (const e of [-t2, 0, t2]) {
            const own = (1 + err0) * (1 + c);
            const other = 1 + e;
            seenRx.push(other / own);
            seenTx.push(own / other);
          }
        }
        near(Math.min(...seenRx), x.rx.min, 1e-14, `${where}: smallest corner`);
        near(Math.max(...seenRx), x.rx.max, 1e-14, `${where}: largest corner`);
        near(Math.min(...seenTx), x.tx.min, 1e-14, where);
        near(Math.max(...seenTx), x.tx.max, 1e-14, where);
      }
    }
    // Exact, not first order: with g = +2.124 %, t1 = t2 = 2 % the largest ratio is 1.02/(1.021242 · 0.98) = 1.019167, not 1 + 0.02 − 0.02124 + 0.02 = 1.01876.
    const exact = uart({ fclkHz: 16e6, baud: 115200, s: 8, tol: 0.02, tolOther: 0.02 });
    near(exact.link.rx.max, 1.02 / (1.0212418 * 0.98), 1e-7);
    near(exact.link.rx.max, 1.019167, 1e-6);
    ok(Math.abs(exact.link.rx.max - 1.01876) > 4e-4, 'differs from the sum of the percentages');
    // The other end is judged with the limits of this device: same S and D.
    const p = uart({ fclkHz: 16e6, baud: 115200, s: 8, dataBits: 9, parity: 'odd', tolOther: 0.03 });
    eq(p.rx.d, 10);
    eq(`${p.link.rx.ok}/${p.link.tx.ok}`, 'false/false');
    const g8 = 16e6 / 136 / 115200 - 1; // +2.1242 %
    near(p.link.tx.marginSlow, (1 + g8) / 1.03 - rxLimits(8, 10).slow, 1e-9);
    near(p.link.tx.marginFast, rxLimits(8, 10).fast - (1 + g8) / 0.97, 1e-9);
    ok(p.link.tx.marginSlow > 0 && p.link.tx.marginFast < 0, '1.0528 is above R_fast = 1.0323 for 10 bits at 8 samples');
    // A ratio exactly on a limit still passes: no divider error and the other end slow by exactly 1 − R_slow.
    const edge = uart({ fclkHz: 11059200, baud: 115200, tolOther: 1 - 144 / 151 });
    eq(edge.err, 0);
    eq(edge.link.rx.slowOk, true);
    near(edge.link.rx.marginSlow, 0, 1e-12);
    eq(uart({ fclkHz: 11059200, baud: 115200, tolOther: 1 - 144 / 151 + 1e-6 }).link.rx.slowOk, false);
  }],

  ['uart: the datasheet hints: the 0.5 % of the tables and the recommended receiver error', () => {
    // 16 MHz / 115200: |g| = 3.549 % against ±2.0 % for 8 bits at 16 samples: above the recommendation, although both directions pass.
    const r = uart({ fclkHz: 16e6, baud: 115200 });
    near(r.ownWorst, 0.0354938, 1e-6);
    eq(r.rx.rec, 0.02);
    eq(r.recOk, false);
    eq(r.highlight, false);
    eq(`${r.link.rx.ok}/${r.link.tx.ok}`, 'true/true');
    eq(r.warnings.length, 0, 'a hint is not a warning');
    // The clock tolerance adds to the divider error: 16 MHz / 9600 is +0.160 %.
    const a = uart({ fclkHz: 16e6, baud: 9600, tol: 0.018 });
    near(a.ownWorst, 0.0016026 + 0.018, 1e-5);
    eq(a.recOk, true, '1.96 % ≤ 2 %');
    eq(uart({ fclkHz: 16e6, baud: 9600, tol: 0.019 }).recOk, false, '2.06 % > 2 %');
    eq(a.highlight, true, 'the highlight looks at the divider alone');
    // … and a negative divider error counts with its size: 16 MHz / 2400 is −0.080 %.
    near(uart({ fclkHz: 16e6, baud: 2400, tol: 0.01 }).ownWorst, 0.000799 + 0.01, 1e-4);
    // No divider error: the tolerance alone, up to the recommendation itself.
    eq(uart({ fclkHz: 11059200, baud: 115200, tol: 0.02 }).recOk, true);
    eq(uart({ fclkHz: 11059200, baud: 115200, tol: 0.0201 }).recOk, false);
    // The recommendation depends on the frame and on the samples per bit: ±3 % for 5 bits at 16 samples, ±1 % for 10 bits at 8.
    eq(uart({ fclkHz: 11059200, baud: 115200, dataBits: 5, tol: 0.03 }).recOk, true);
    eq(uart({ fclkHz: 11059200, baud: 115200, s: 8, dataBits: 9, parity: 'even', tol: 0.011 }).recOk, false);
    eq(uart({ fclkHz: 11059200, baud: 115200, s: 8, dataBits: 9, parity: 'even', tol: 0.01 }).recOk, true);
    // The other end's error is not part of this hint.
    eq(uart({ fclkHz: 11059200, baud: 115200, tolOther: 0.04 }).recOk, true);
    // The highlight: below 0.5 %. 16 MHz / 57600 (+2.12 %) is not; with double speed (−0.79 %) neither; 20 MHz / 9600 (+0.16 %) is.
    eq(uart({ fclkHz: 16e6, baud: 57600 }).highlight, false);
    eq(uart({ fclkHz: 16e6, baud: 57600, s: 8 }).highlight, false);
    eq(uart({ fclkHz: 20e6, baud: 9600 }).highlight, true);
    // 0.49 % and 0.51 % by construction: DIV = 1, f_clk = 16 · baud · (1 + error).
    eq(uart({ fclkHz: 16 * 9600 * 1.0049, baud: 9600 }).highlight, true);
    eq(uart({ fclkHz: 16 * 9600 * 1.0051, baud: 9600 }).highlight, false);
  }],

  ['uart: the table of standard baud rates for 16 MHz and for 11.0592 MHz', () => {
    eq(STANDARD_RATES.join(), '1200,2400,4800,9600,19200,38400,57600,115200,230400,460800,921600,1000000');
    // 16 MHz, 16 samples: DIV = 1e6/baud rounded to the closer rate.
    //   1200: 833.33 → 833, 1e6/833 = 1200.480 (+0.040 %)      2400: 416.67 → 417, 2398.082 (−0.080 %)
    //   4800: 208.33 → 208, 4807.692 (+0.160 %)                9600 … 38400: 104, 52, 26 (+0.160 %)
    //   57600: 17.36 → 17 (+2.124 %)   115200: 9 (−3.549 %)    230400: 4.34 → 4, 250000 (+8.507 %)
    //   460800: 2.17 → 2, 500000 (+8.507 %)   921600: 1.085 → 1, 1 Mbaud (+8.507 %)   1000000: 1 (0)
    const t16 = standardRates({ fclkHz: 16e6 });
    eq(t16.map((x) => x.baud).join(), STANDARD_RATES.join());
    eq(t16.map((x) => x.m).join(), '833,417,208,104,52,26,17,9,4,2,1,1');
    eq(t16.map((x) => (x.err * 100).toFixed(3)).join(), '0.040,-0.080,0.160,0.160,0.160,0.160,2.124,-3.549,8.507,8.507,8.507,0.000');
    eq(t16.map((x) => (x.highlight ? 'h' : '-')).join(''), 'hhhhhh-----h', 'the rows below 0.5 %');
    ok(t16.every((x) => x.limit === null && x.div === x.m), 'all can be made');
    eq(Object.keys(t16[0]).join(), 'baud,m,div,actual,err,highlight,limit');
    near(t16[0].actual, 1200.4802, 1e-7);
    near(t16[8].actual, 250000, 1e-12);
    // The page's result carries the same table.
    eq(JSON.stringify(uart({ fclkHz: 16e6, baud: 115200 }).table), JSON.stringify(t16));
    eq(JSON.stringify(uart({ fclkHz: 16e6, baud: 300 }).table), JSON.stringify(t16), 'it does not depend on the target');
    // Every row is the calculator's own answer for that rate.
    for (const row of t16) {
      const one = uart({ fclkHz: 16e6, baud: row.baud });
      eq(`${one.m}/${one.actual}/${one.err}/${one.highlight}`, `${row.m}/${row.actual}/${row.err}/${row.highlight}`, `${row.baud}`);
    }
    // 11.0592 MHz = 6 · 16 · 115200 Hz: 691200/baud is a whole number up to 230400.
    //   460800: 1.5 → DIV 1 is 691200 baud (+50 %), DIV 2 is 345600 baud (−25 %): 2, a setting inside the range.
    //   921600 and 1 Mbaud are above 691200 baud, the highest rate: DIV stays at 1, −25 % and −30.88 %, marked as at the limit.
    const t11 = standardRates({ fclkHz: 11059200 });
    eq(t11.map((x) => x.m).join(), '576,288,144,72,36,18,12,6,3,2,1,1');
    eq(t11.map((x) => x.limit ?? '-').join(), '-,-,-,-,-,-,-,-,-,-,high,high');
    eq(t11.slice(0, 9).every((x) => x.err === 0 && x.highlight), true, 'nine rates without error');
    near(t11[9].err, -0.25, 1e-12);
    eq(t11[9].highlight, false);
    near(t11[10].actual, 691200, 1e-12);
    near(t11[10].err, 691200 / 921600 - 1, 1e-12);
    near(t11[10].err, -0.25, 1e-12, 'the same −25 % as the row above, but for another reason');
    near(t11[11].err, -0.3088, 1e-12);
    eq(`${t11[10].highlight}/${t11[11].highlight}`, 'false/false');
    // Double speed moves the highest rate to 1.3824 Mbaud: 921600 → 1.5 → 2 (−25 %).
    // 1 Mbaud → 1.3824: DIV 1 is 1.3824 Mbaud (+38.24 %), DIV 2 is 691200 baud (−30.88 %); the closer rate is DIV 2, although 1.38 rounds to 1.
    const t11d = standardRates({ fclkHz: 11059200, s: 8 });
    eq(t11d.map((x) => x.m).join(), '1152,576,288,144,72,36,24,12,6,3,2,2');
    near(t11d[11].err, -0.3088, 1e-12);
    // An 8-bit divider at 16 MHz cannot go below 16e6/(16·255) = 3921.57 baud: 1200 and 2400 get that rate, +226.8 % and +63.4 %.
    const t8 = standardRates({ fclkHz: 16e6, nmax: 255 });
    eq(t8.map((x) => x.m).join(), '255,255,208,104,52,26,17,9,4,2,1,1');
    eq(t8.map((x) => x.limit ?? '-').join(), 'low,low,-,-,-,-,-,-,-,-,-,-');
    near(t8[0].actual, 3921.5686, 1e-7);
    near(t8[0].err, 3921.5686 / 1200 - 1, 1e-6);
    near(t8[1].err, 0.633987, 1e-5);
    // A target just outside the range can still be a close match: a 1.8432 MHz clock that runs 0.2 % slow gives
    // 114969.6 baud with DIV = 1, −0.2 % from 115200: below 0.5 %, so highlighted, and marked as at the limit.
    const close = standardRates({ fclkHz: 1.8432e6 * 0.998 })[7];
    eq(`${close.m}/${close.limit}/${close.highlight}`, '1/high/true');
    near(close.err, -0.002, 1e-9);
    // A fractional divider: M in steps of 1/64, the error of every rate below 0.5 % here.
    const tf = standardRates({ fclkHz: 16e6, ...TINY });
    eq(tf.map((x) => x.m).join(), '53333,26667,13333,6667,3333,1667,1111,556,278,139,69,64');
    ok(tf.every((x) => x.limit === null), '1200 baud is above the 976.6 baud of BAUD = 65535');
    ok(tf.slice(0, 10).every((x) => x.highlight), 'up to 460800 baud');
    near(tf[10].err, 64 / (0.9216 * 69) - 1, 1e-12, '921600: 69.44 → 69, +0.64 %');
    eq(tf[10].highlight, false);
    // The clocks of the Microchip tables that divide down exactly: multiples of 16 · 115200 Hz, without error up to 115200 baud.
    eq(BAUD_CLOCKS_HZ.join(), '1843200,3686400,7372800,11059200,14745600,18432000');
    for (const fclkHz of BAUD_CLOCKS_HZ) {
      ok(Number.isInteger(fclkHz / (16 * 115200)), `${fclkHz}: a multiple of 1.8432 MHz`);
      for (const s of SAMPLES) {
        for (const row of standardRates({ fclkHz, s }).filter((x) => x.baud <= 115200)) eq(row.err, 0, `${fclkHz} Hz, S = ${s}, ${row.baud} baud`);
      }
    }
  }],

  ['uart: a target the clock cannot make gets the nearest rate, the divider at its limit and a warning', () => {
    // Microchip ATmega8A tables: 3.6864 MHz, 250 k → UBRR = 0, −7.8 %. The highest rate of that clock is
    // 3.6864 MHz / 16 = 230400 baud; the target would need DIV = 0.9216. 230400/250000 − 1 = −7.84 %.
    const a = uart({ fclkHz: 3.6864e6, baud: 250000, nmax: 4096 });
    eq(a.ok, true);
    eq(`${a.m}/${a.div}/${a.reg}/${a.limit}`, '1/1/0/high');
    near(a.actual, 230400, 1e-12);
    near(a.maxBaud, 230400, 1e-12);
    near(a.err, -0.0784, 1e-12);
    near(a.ideal, 0.9216, 1e-12, 'the divider the target would need');
    eq(a.other, null, 'no second neighbour: there is no divider below 1');
    eq(a.roundingDiffers, false);
    eq(a.highlight, false);
    // The error is carried into the checks like any other: 7.84 % against ±2 %, and both directions outside 0.9536 … 1.0458.
    near(a.ownWorst, 0.0784, 1e-12);
    eq(a.recOk, false);
    near(a.link.rx.min, 1 / 0.9216, 1e-12);
    near(a.link.tx.min, 0.9216, 1e-12);
    eq(`${a.link.rx.ok}/${a.link.tx.ok}`, 'false/false');
    eq(a.warnings.join(), 'ua_baudHigh,ua_rxFail,ua_txFail', 'the limit first, then what follows from it');
    // The three rows of the tables with a target above f_OSC / 16, by the tables' own numbers.
    for (const [fclkHz, baud, , ubrr, errPct] of ABOVE) {
      const r = uart({ fclkHz, baud, nmax: 4096 });
      const where = `${fclkHz / 1e6} MHz, ${baud} baud`;
      eq(`${r.ok}/${r.reg}/${r.limit}`, `true/${ubrr}/high`, where);
      near(r.actual, fclkHz / 16, 1e-12, `${where}: the highest rate`);
      near(r.err, -0.0784, 1e-12, `${where}: 0.9216 − 1`);
      ok(Math.abs(r.err * 100 - errPct) <= 0.05, `${where}: ${errPct} % in the table`);
    }
    // 4 MHz, 0.5 M with U2X: 4 MHz / 8 = 500000 baud is the highest rate itself: UBRR = 0, 0.0 %, inside the range.
    const top = uart({ fclkHz: 4e6, baud: 500000, s: 8, nmax: 4096 });
    eq(`${top.reg}/${top.err}/${top.limit}/${top.warnings.length}`, '0/0/null/0');
    // However far above: 16 MHz / 16 = 1 Mbaud for a target of 2 Mbaud, −50 %.
    const high = uart({ fclkHz: 16e6, baud: 2e6 });
    eq(`${high.ok}/${high.m}/${high.limit}`, 'true/1/high');
    near(high.actual, 1e6, 1e-12);
    near(high.err, -0.5, 1e-12);
    near(high.ideal, 0.5, 1e-12);
    eq(high.minBaud, null);
    eq(uart({ fclkHz: 16e6, baud: 1000001 }).limit, 'high');
    eq(uart({ fclkHz: 16e6, baud: 1e6 }).limit, null, 'the highest rate itself is DIV = 1, inside the range');
    eq(uart({ fclkHz: 16e6, baud: 2e6, s: 8 }).limit, null, 'double speed doubles the highest rate');
    eq(uart({ fclkHz: 16e6, baud: 2000001, s: 8 }).limit, 'high');
    // Microchip, 1.8432 MHz: 115.2k is UBRR = 0, the highest rate of that clock; twice that rate needs double speed.
    eq(`${uart({ fclkHz: 1.8432e6, baud: 115200 }).reg}/${uart({ fclkHz: 1.8432e6, baud: 115200 }).limit}`, '0/null');
    const twice = uart({ fclkHz: 1.8432e6, baud: 230400 });
    eq(`${twice.reg}/${twice.limit}`, '0/high');
    near(twice.err, -0.5, 1e-12);
    eq(`${uart({ fclkHz: 1.8432e6, baud: 230400, s: 8 }).reg}/${uart({ fclkHz: 1.8432e6, baud: 230400, s: 8 }).limit}`, '0/null');
    // A setting inside the range that happens to be DIV = 1 is not at a limit: 16 MHz, 921600 baud → 1.085 → DIV = 1, +8.51 %.
    const inside = uart({ fclkHz: 16e6, baud: 921600 });
    eq(`${inside.m}/${inside.limit}/${inside.other.m}`, '1/null/2');
    // Below the rate of the largest divider: 16 MHz / (16 · 4096) = 244.140625 baud for a target of 100 baud, +144.14 %.
    const low = uart({ fclkHz: 16e6, baud: 100, nmax: 4096 });
    eq(low.ok, true);
    eq(`${low.m}/${low.div}/${low.reg}/${low.limit}`, '4096/4096/4095/low');
    near(low.actual, 244.140625, 1e-12);
    near(low.minBaud, 244.140625, 1e-12);
    near(low.maxBaud, 1e6, 1e-12);
    near(low.err, 1.44140625, 1e-12);
    near(low.ideal, 10000, 1e-12, 'the divider the target would need');
    eq(low.nmax, 4096);
    eq(low.other, null);
    eq(low.warnings.join(), 'ua_baudLow,ua_rxFail,ua_txFail');
    // Just below the lowest rate the error is small and the link still passes; the warning stays.
    const justLow = uart({ fclkHz: 16e6, baud: 244.14, nmax: 4096 });
    eq(`${justLow.m}/${justLow.limit}/${justLow.warnings.join()}`, '4096/low/ua_baudLow');
    near(justLow.err, 244.140625 / 244.14 - 1, 1e-9);
    eq(`${uart({ fclkHz: 16e6, baud: 244.140625, nmax: 4096 }).m}/${uart({ fclkHz: 16e6, baud: 244.140625, nmax: 4096 }).limit}`, '4096/null', 'the lowest rate itself');
    eq(uart({ fclkHz: 16e6, baud: 244.2, nmax: 4096 }).m, 4095, '4095.01: the closer rate is that of 4095');
    eq(`${uart({ fclkHz: 16e6, baud: 100 }).m}/${uart({ fclkHz: 16e6, baud: 100 }).limit}`, '10000/null', 'without a largest divider any rate below f_clk / S can be made');
    // A largest divider that is not a whole number: DIV ≤ 2.5 means M ≤ 2 for an integer divider and M ≤ 20 in steps of 1/8.
    // 400000 baud needs DIV = 2.5: the integer divider stays at 2 (500000 baud, +25 %), the fractional one makes it exactly.
    eq(uart({ fclkHz: 16e6, baud: 500000, nmax: 2.5 }).mMax, 2);
    const whole = uart({ fclkHz: 16e6, baud: 400000, nmax: 2.5 });
    eq(`${whole.m}/${whole.limit}`, '2/low');
    near(whole.err, 0.25, 1e-12);
    const eighth = uart({ fclkHz: 16e6, baud: 400000, k: 8, nmax: 2.5 });
    eq(`${eighth.m}/${eighth.mMax}/${eighth.limit}/${eighth.err}`, '20/20/null/0');
    // The largest divider 1 leaves a single rate: every other target gets it, from above or from below.
    eq(`${uart({ fclkHz: 16e6, baud: 1e6, nmax: 1 }).m}/${uart({ fclkHz: 16e6, baud: 1e6, nmax: 1 }).limit}`, '1/null');
    eq(uart({ fclkHz: 16e6, baud: 999000, nmax: 1 }).limit, 'low');
    eq(uart({ fclkHz: 16e6, baud: 1001000, nmax: 1 }).limit, 'high');
    // A largest divider below 1 leaves no setting at all: that stays an error.
    eq(err(uart({ fclkHz: 16e6, baud: 1e6, nmax: 0.99 })), 'ua_nmax');
    eq(err(uart({ fclkHz: 16e6, baud: 1e6, k: 64, nmax: 0.5 })), 'ua_nmax');
    // The function on its own reports the same.
    const b = bestDivider({ fclkHz: 16e6, baud: 2e6 });
    eq(`${b.ok}/${b.m}/${b.limit}/${b.maxBaud}/${b.x}/${b.rounded}/${b.other}`, 'true/1/high/1000000/0.5/1/null');
    const c = bestDivider({ fclkHz: 16e6, baud: 100, nmax: 4096 });
    eq(`${c.ok}/${c.m}/${c.limit}/${c.minBaud}`, 'true/4096/low/244.140625');
  }],

  ['uart: invalid input is reported, not calculated', () => {
    const base = { fclkHz: 16e6, baud: 115200 };
    eq(err(uart(undefined)), 'ua_positive');
    eq(err(uart(null)), 'ua_positive');
    eq(err(uart({})), 'ua_positive');
    for (const o of [{ fclkHz: 0 }, { fclkHz: -16e6 }, { fclkHz: NaN }, { fclkHz: Infinity }, { fclkHz: undefined }, { fclkHz: '16e6' },
      { baud: 0 }, { baud: -9600 }, { baud: NaN }, { baud: Infinity }, { baud: undefined }, { nmax: 0 }, { nmax: -1 }, { nmax: NaN }, { nmax: Infinity }]) {
      eq(err(uart({ ...base, ...o })), 'ua_positive', JSON.stringify(o));
    }
    for (const o of [{ s: 4 }, { s: 32 }, { s: '16' }, { s: NaN }, { k: 0 }, { k: 2 }, { k: 128 }, { k: 1.5 }, { dataBits: 4 }, { dataBits: 10 }, { dataBits: 8.5 }, { dataBits: '8' },
      { parity: 'mark' }, { parity: '' }, { parity: 1 }]) {
      eq(err(uart({ ...base, ...o })), 'ua_option', JSON.stringify(o));
    }
    for (const o of [{ tol: -0.01 }, { tol: 1 }, { tol: 1.5 }, { tol: NaN }, { tol: Infinity }, { tolOther: -1e-9 }, { tolOther: 1 }, { tolOther: NaN }]) {
      eq(err(uart({ ...base, ...o })), 'ua_tol', JSON.stringify(o));
    }
    // Left out, null or zero: no limit, no tolerance.
    for (const o of [{ nmax: null }, { nmax: undefined }, { tol: null }, { tol: undefined }, { tol: 0 }, { tolOther: null }, { tolOther: 0 }, { s: undefined }, { k: undefined }, { dataBits: undefined }, { parity: undefined }]) {
      eq(err(uart({ ...base, ...o })), 'ok', JSON.stringify(o));
    }
    eq(err(uart({ ...base, tol: 0.999, tolOther: 0.999 })), 'ok', 'below 100 % a tolerance is calculated, however large');
    // An unknown option is named before a number is.
    eq(err(uart({ fclkHz: 0, baud: 0, s: 4 })), 'ua_option');
    eq(err(uart({ fclkHz: 0, baud: 115200, tol: 5 })), 'ua_positive');
    // An error is a list of one key and nothing of a result.
    const bad = uart({ ...base, baud: -1 });
    eq(JSON.stringify(bad), '{"ok":false,"errors":["ua_positive"]}');
  }],

  ['uart: absurd numbers never give NaN or Infinity', () => {
    const odd = [0, -1, 1e-300, 5e-324, 1e-30, 1e-9, 0.5, 1, 1e9, 1e30, 1e300, 1.7e308, NaN, Infinity, -Infinity, undefined, null];
    const keys = ['fclkHz', 'baud', 'nmax', 'tol', 'tolOther'];
    let good = 0;
    let bad = 0;
    let limited = 0;
    for (const s of SAMPLES) {
      for (const k of DIV_STEPS) {
        for (const [dataBits, parity] of [[8, 'none'], [5, 'none'], [9, 'odd']]) {
          const start = { fclkHz: 16e6, baud: 115200, s, k, dataBits, parity, nmax: 4096, tol: 0.001, tolOther: 0.01 };
          eq(err(uart(start)), 'ok', `S = ${s}, k = ${k}`);
          for (const key of keys) {
            for (const x of odd) {
              const r = uart({ ...start, [key]: x });
              const where = `S = ${s}, k = ${k}, ${dataBits}${parity}: ${key} = ${x}`;
              if (r.ok) {
                good++;
                if (r.limit) limited++;
                ok(finiteAll(r), `${where}: a number is not finite`);
                ok(Number.isInteger(r.m) && r.m >= k && r.div >= 1, `${where}: the divider`);
                ok(r.actual > 0 && r.err > -1, `${where}: the rate`);
                ok(r.link.rx.min <= r.link.rx.max && r.link.tx.min <= r.link.tx.max, `${where}: ranges`);
                ok(r.table.length === STANDARD_RATES.length, `${where}: table`);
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
    }
    // A clock or a rate far off the other one is a valid input with the divider at its limit; what is refused is what is no
    // number, not positive, no tolerance, or so far off that the ratios overflow.
    ok(good > 900 && bad > 1300 && limited > 300, `odd values are partly valid inputs, partly refused (${good} / ${bad}, ${limited} at a limit)`);
    // Far ends that are still numbers: a divider of 5.4e293 and a rate of 1e-300 baud.
    const big = uart({ fclkHz: 1e300, baud: 115200 });
    eq(big.ok, true);
    ok(big.m > 1e290 && Math.abs(big.err) < 1e-9 && finiteAll(big), 'a huge clock');
    const slow = uart({ fclkHz: 16e6, baud: 1e-300 });
    ok(slow.ok && slow.m > 1e300 && finiteAll(slow), 'a rate close to nothing');
    eq(err(uart({ fclkHz: 16e6, baud: 5e-324 })), 'ua_range', 'the divider itself overflows');
    eq(err(uart({ fclkHz: 1.7e308, baud: 115200, k: 64 })), 'ua_range');
    // A target a thousand times above the highest rate is still a result: DIV = 1, −99.9 %, ratios of 1000 and 0.001.
    const far = uart({ fclkHz: 16e6, baud: 1e9 });
    eq(`${far.ok}/${far.m}/${far.limit}`, 'true/1/high');
    near(far.err, -0.999, 1e-12);
    near(far.link.rx.min, 1000, 1e-9);
    ok(finiteAll(far), 'finite');
    // … but a rate that is −100 % of its target in double precision has no ratio to give.
    eq(err(uart({ fclkHz: 1e-300, baud: 115200 })), 'ua_range');
    eq(err(uart({ fclkHz: 16e6, baud: 1e300 })), 'ua_range');
  }],

  ['uart page: every option, unit and example renders steps whose numbers give the result', () => {
    const sets = [];
    for (const s of ['16', '8']) {
      for (const div of ['1', '8', '16', '32', '64']) {
        sets.push({ s, div }, { s, div, f: 11.0592, baud: 9600 }, { s, div, f: 1.8432, baud: 110, nmax: 65535 },
          { s, div, f: 32.768, f_u: 'kHz', baud: 300, data: '7', par: 'even' },
          { s, div, f: 20, baud: 250000, data: '9', par: 'odd', tol: 2, oth: 1.5 },
          { s, div, f: 7372800, f_u: 'Hz', baud: 57600, tol: 30, tol_u: 'ppm', oth: 100, oth_u: 'ppm' },
          { s, div, f: 3.579545, baud: 31250, data: '5', tol: 0.5 });
      }
    }
    for (const data of ['5', '6', '7', '8', '9']) for (const par of ['none', 'even', 'odd']) sets.push({ data, par }, { data, par, s: '8', oth: 3 });
    sets.push({ f: 2.24, baud: 100000 }, { f: 1, baud: 38400 }, { baud: 1000000 }, { baud: 1200 }, { baud: 134.5, f: 1.8432 }, { f: 20, baud: 9600, div: '64', nmax: 1023.984375 },
      { oth: 1 }, { tol: 0.5, oth: 1 }, { tol: 2 }, { tol: 99, oth: 99 }, { tol: 1, tol_u: 'ppm' }, { nmax: 4096 }, { nmax: 9, baud: 115200 },
      // Targets the clock cannot make, above and below, with an integer and a fractional divider; rates far from the target
      // and tolerances close to 100 %, where 1 − x has few digits left.
      { f: 3.6864, baud: 250000, nmax: 4096 }, { baud: 2000000 }, { baud: 100, nmax: 4096 }, { baud: 2000000, div: '64', nmax: 1023.984375 }, { baud: 900, div: '64', nmax: 1023.984375 },
      { f: 11.0592, baud: 921600, tol: 1, oth: 2 }, { f: 32.768, f_u: 'kHz', baud: 1000000 }, { baud: 1, nmax: 2, s: '8' }, { tol: 99.97, oth: 99.2 }, { oth: 99.999 },
      ...Object.values(EXAMPLES).filter(Boolean));
    const problems = [];
    let checked = 0;
    inBothLanguages((lang) => {
      for (const set of sets) {
        const where = `${lang} ${JSON.stringify(set)}`;
        const { r, html, steps } = show(set);
        if (!r.ok) { problems.push(`${where}: ${r.errors.join()}`); continue; }
        const text = plainText(html);
        if (/NaN|undefined|Infinity/.test(text)) problems.push(`${where}: NaN/undefined in the result`);
        if (!html.includes('class="block steps"') || !html.includes('class="refs"')) problems.push(`${where}: no steps or sources`);
        if (!html.includes('class="hero-value"') || !html.includes('class="kv"') || !html.includes('class="checks"')) problems.push(`${where}: headline values, table or checks missing`);
        if (!html.includes('class="block origin"')) problems.push(`${where}: no derivation`);
        if ((html.match(/<table class="grid">/g) ?? []).length !== 1 || (html.match(/<tr/g) ?? []).length < 13) problems.push(`${where}: no table of standard rates`);
        if (/<m(i|n|text)>[^<]*(NaN|undefined|Infinity|—)[^<]*</.test(html)) problems.push(`${where}: a missing value in a step`);
        if (/\{[a-zA-Z]+\}/.test(plainText(html.replace(/<math>[\s\S]*?<\/math>/g, ' ')))) problems.push(`${where}: an unfilled placeholder`);
        // A divider at its limit is said to be so under the headline value and in the rows; the table tags its own rows.
        if ((r.limit !== null) !== html.includes(` · ${page.strings[lang].ua_limit}`)) problems.push(`${where}: the divider at its limit is not marked as it should be`);
        if ((r.limit !== null) !== r.warnings.some((w) => w === 'ua_baudHigh' || w === 'ua_baudLow')) problems.push(`${where}: limit without its warning`);
        if ((html.match(/<span class="badge">/g) ?? []).length !== r.table.filter((x) => x.limit).length) problems.push(`${where}: the tags of the table`);
        const tol = r.t1 > 0 || r.t2 > 0;
        // The ideal value; with two neighbours the rate and the error of each and the choice, otherwise the rate and its error;
        // register value, the two limits, the recommendation, the worst error of this end; the ratios of the two directions.
        const want = 1 + (r.other ? 5 : 2) + 5 + (tol ? 4 : 2);
        if (steps.length !== want) problems.push(`${where}: ${steps.length} steps, expected ${want}`);
        if (steps.filter((x) => /^r_{(rx|tx)(,(min|max))?} =/.test(x.sym)).length !== (tol ? 4 : 2)) problems.push(`${where}: the link ratios are not shown`);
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
    ok(checked > 1800, `expected the steps to be evaluated, got ${checked}`);
  }],

  ['uart page: the default is the Microchip example; headline values, checks, examples and messages', () => {
    const before = getLang();
    setLang('en');
    try {
      // Defaults: 16 MHz, 115200 baud, 16 samples, integer divider, 8N1, no tolerances.
      const d = show();
      eq(`${d.r.fclkHz}/${d.r.baud}/${d.r.s}/${d.r.k}/${d.r.dataBits}/${d.r.parity}/${d.r.nmax}/${d.r.t1}/${d.r.t2}`, '16000000/115200/16/1/8/none/null/0/0');
      eq(d.r.m, 9);
      ok(d.html.includes('hero-value">111111 <span class="u">bit/s</span>') && d.html.includes('hero-value">−3.55%</div>'), 'rate and error as heroes');
      ok(d.html.includes('DIV = 9 (8 in a register that stores the divisor minus one)') && d.html.includes('target 115200 bit/s'), 'the setting under the rate');
      const text = plainText(d.html);
      ok(text.includes('Divider DIV 9') && text.includes('Actual baud rate 111111.1 bit/s') && text.includes('Baud rate error −3.549%') && text.includes('Ideal divider fclk / (S · f0) 8.680556'), 'result rows');
      ok(text.includes('Bit time 9 µs · target 8.6806 µs') && text.includes('DIV = 8 → 125000 bit/s (+8.51%)') && text.includes('Highest baud rate with this clock (DIV = 1) 1000000 bit/s'), 'bit time, the other neighbour, the highest rate');
      ok(!text.includes('Lowest baud rate') && !text.includes('rounding the ideal value would have given'), 'no limit, no remark on rounding');
      // Checks: the two hints caution, the two directions pass.
      eq((d.html.match(/<li class="warn">/g) ?? []).length, 2, 'two cautions');
      eq((d.html.match(/<li class="pass">/g) ?? []).length, 2, 'two passes');
      ok(!d.html.includes('class="fail"') && !d.html.includes('class="msg warn"') && !d.html.includes('class="msg error"'), 'nothing fails, no message');
      ok(text.includes('3.549% ≥ 0.5%') && text.includes('3.549% > 2% · S = 16, D = 8'), 'the two hints with their numbers');
      ok(text.includes('95.36% ≤ 103.68% ≤ 104.58% · margin 0.9%') && text.includes('95.36% ≤ 96.45% ≤ 104.58% · margin 1.1%'), 'the two directions with their margins');
      ok(text.includes('The other end receiving (a receiver of the same kind is assumed: S = 16, D = 8): rate of this device / rate of the other end'), 'the assumption about the other receiver, in the check itself');
      ok(text.includes('Slowest incoming rate accepted, Rslow 95.36%') && text.includes('Fastest incoming rate accepted, Rfast 104.58%') && text.includes('Recommended maximum receiver error (datasheet table) ±2%'), 'receiver limits');
      ok(text.includes('1 start bit + 8 data bits + stop bit · D = 8') && text.includes('Largest mismatch between the two ends 3.68%'), 'frame and mismatch');
      // What is assumed is said: the kind of receiver at the other end, the two tolerances taken as 0, the ideal signal.
      ok(text.includes('taken to be of the same kind as this one: 16 samples per bit, D = 8'), 'the other receiver');
      ok(text.includes('The clock tolerance of this device is taken as 0') && text.includes('The error of the other end is taken as 0'), 'tolerances taken as zero');
      ok(text.includes('Maxim application note 2141 budgets') && text.includes('±3.3 %') && text.includes('±2 % on a difficult one'), 'the standing note with its source');
      ok(text.includes('Not included: jitter of the clocks') && text.includes('glitch filter') && text.includes('automatic baud rate detection'), 'what is not modelled');
      for (const name of ['ATmega324PB', 'ATmega8A', 'megaAVR', 'tinyAVR 1-series', 'TL16C550C', 'SLLS177', 'Maxim application note 2141']) ok(d.html.includes(name), `source: ${name}`);
      ok(d.html.indexOf('class="checks"') < d.html.indexOf('class="block steps"') && d.html.indexOf('class="block steps"') < d.html.indexOf('class="block origin"'), 'checks, steps, derivation');
      // The steps name the rule: closest rate, not the rounded divider.
      ok(text.includes('Of the two neighbours, the one with the smaller error is taken: the one whose rate is closer to the target') && text.includes('Read from the table in the datasheet, not calculated'), 'step notes');
      // … with the rate and the error of both neighbours, and the comparison that decides.
      eq(d.steps.map((x) => x.sym.split(' = ')[0]).slice(0, 7).join(' · '), 'x · f_{8} · ε_{8} · f_{9} · ε_{9} · {|ε_{9}|} < {|ε_{8}|} \\to DIV · DIV − 1');
      eq(show(EXAMPLES.x11).steps.map((x) => x.sym.split(' = ')[0]).slice(0, 4).join(' · '), 'x · f_{baud} · ε · DIV − 1', 'a whole divider: its rate and its error only');
      eq(show(EXAMPLES.frac).steps[5].sym, '{|ε_{556}|} < {|ε_{555}|} \\to M = 556, \\quad ε = ε_{556}', 'a fractional divider compares two values of M');

      // The examples reproduce their sources.
      eq(Object.keys(EXAMPLES).join(), 'none,m16,m8,x11,ti,frac');
      for (const set of Object.values(EXAMPLES)) if (set) eq(Object.keys(set).join(), 'f,f_u,baud,s,div,nmax,data,par,tol,oth', 'an example sets every field');
      const m16 = show(EXAMPLES.m16);
      eq(`${m16.r.m}/${m16.r.reg}/${m16.r.nmax}`, '9/8/4096');
      ok(plainText(m16.html).includes('Lowest baud rate (DIV = DIVmax) 244.1406 bit/s'), 'with the register limit of the ATmega');
      const m8 = show(EXAMPLES.m8);
      eq(`${m8.r.s}/${m8.r.m}/${m8.r.reg}`, '8/17/16');
      ok(m8.html.includes('hero-value">117647 <span class="u">bit/s</span>') && m8.html.includes('hero-value">+2.12%</div>') && plainText(m8.html).includes('2.124% > 1.5% · S = 8, D = 8'), 'double speed');
      const x11 = show(EXAMPLES.x11);
      eq(`${x11.r.fclkHz}/${x11.r.m}/${x11.r.reg}/${x11.r.err}`, '11059200/6/5/0');
      ok(x11.html.includes('hero-value">115200 <span class="u">bit/s</span>') && x11.html.includes('hero-value">0%</div>'), 'no error');
      ok(plainText(x11.html).includes('A whole number: this setting gives the target rate without error') && !plainText(x11.html).includes('The other neighbouring setting'), 'a whole divider has no neighbour');
      eq((x11.html.match(/<li class="pass">/g) ?? []).length, 4, 'everything passes');
      ok(!plainText(x11.html).includes('At the chosen rate the divider error is not below'), 'no hint about other clocks');
      const ti = show(EXAMPLES.ti);
      eq(`${ti.r.fclkHz}/${ti.r.baud}/${ti.r.m}/${ti.r.err}/${ti.r.mMax}`, '1843200/9600/12/0/65535');
      ok(plainText(ti.html).includes('Divider DIV 12') && plainText(ti.html).includes('Lowest baud rate (DIV = DIVmax) 1.757839 bit/s'), 'TL16C550C');
      const fr = show(EXAMPLES.frac);
      eq(`${fr.r.k}/${fr.r.m}/${fr.r.divInt}/${fr.r.divFrac}/${fr.r.mMax}`, '64/556/8/44/65535');
      ok(fr.html.includes('hero-value">115108 <span class="u">bit/s</span>') && fr.html.includes('hero-value">−0.0799%</div>'), 'fractional divider');
      ok(fr.html.includes('M = 556 · DIV = 8 + 44/64 = 8.6875') && fr.html.includes('−799 ppm · target 115200 bit/s'), 'M, whole part and fraction, and the error in ppm');
      const frText = plainText(fr.html);
      ok(frText.includes('Divider setting M (DIV = M / 64) 556') && frText.includes('Divider DIV 8 + 44/64 = 8.6875') && !frText.includes('UBRR on an ATmega'), 'rows of a fractional divider');
      ok(frText.includes('Baud rate error −0.07994% (−799 ppm)') && frText.includes('M = 555 → 115315.3 bit/s (+0.1%)'), 'error with ppm, the other neighbour');
      // An example does not depend on what was entered before it.
      eq(JSON.stringify(show({ tol: 5, oth: 5, data: '9', par: 'odd', div: '32', nmax: 7, s: '8', baud: 300, ...EXAMPLES.m16 }).r), JSON.stringify(m16.r));
      eq(JSON.stringify(show({ f: 9, f_u: 'Hz', tol: 1, tol_u: 'ppm', ...EXAMPLES.ti }).r), JSON.stringify(ti.r));

      // Units: the clock in MHz, kHz or Hz; the tolerances in percent or ppm.
      eq(show({ f: 16000, f_u: 'kHz' }).r.fclkHz, 16e6);
      eq(show({ f: 16000000, f_u: 'Hz' }).r.fclkHz, 16e6);
      eq(show({ f: 33.3 }).r.fclkHz, 33.3e6, 'no rounding noise from the unit factor');
      eq(show({ f: 33.3 }).r.fclkHz, 33300000);
      near(show({ tol: 0.5 }).r.t1, 0.005, 1e-12);
      near(show({ tol: 50, tol_u: 'ppm' }).r.t1, 50e-6, 1e-12);
      near(show({ oth: 2 }).r.t2, 0.02, 1e-12);
      near(show({ oth: 100, oth_u: 'ppm' }).r.t2, 1e-4, 1e-12);
      eq(`${show({ tol: 0 }).r.t1}/${show({ oth: '' }).r.t2}`, '0/0', 'empty or zero');
      // The other end off by ±1 %: this device cannot receive, the other end can.
      const one = show({ oth: 1 });
      eq(one.r.warnings.join(), 'ua_rxFail');
      eq((one.html.match(/<li class="fail">/g) ?? []).length, 1, 'one direction fails');
      const oneText = plainText(one.html);
      ok(one.html.includes('class="msg warn"') && oneText.includes('This device cannot receive reliably what the other end sends') && oneText.includes('102.64% … 104.72%, while the receiver accepts 95.36% … 104.58%'), 'the warning with its numbers');
      ok(oneText.includes('95.36% ≤ 102.64% … 104.72% > 104.58% · margin −0.14%') && oneText.includes('95.36% ≤ 95.50% … 97.42% ≤ 104.58% · margin 0.13%'), 'both lines of the check');
      ok(!oneText.includes('The error of the other end is taken as 0') && oneText.includes('The clock tolerance of this device is taken as 0'), 'only the tolerance that is missing is named');
      ok(!oneText.includes('The other end cannot receive'), 'the other direction has no warning');
      // Both directions out.
      const two = show({ tol: 0.5, oth: 1 });
      eq((two.html.match(/<li class="fail">/g) ?? []).length, 2);
      ok(plainText(two.html).includes('The other end cannot receive reliably what this device sends (assuming a receiver of the same kind)'), 'second warning');
      ok(!plainText(two.html).includes('is taken as 0'), 'no tolerance is assumed any more');
      // The hint about the recommendation follows the clock tolerance.
      ok(plainText(show({ baud: 9600, tol: 1.8 }).html).includes('1.96% ≤ 2% · S = 16, D = 8') && plainText(show({ baud: 9600, tol: 1.9 }).html).includes('2.06% > 2%'), 'recommended receiver error');
      // A setting the rounded divider would have missed says so.
      ok(plainText(show({ f: 2.24, baud: 100000 }).html).includes('DIV = 1 → 140000 bit/s (+40%) · rounding the ideal value would have given this setting'), 'rounding against the closest match');
      // A parity bit is named in the frame.
      ok(plainText(show({ data: '7', par: 'even' }).html).includes('1 start bit + 7 data bits + parity bit (even) + stop bit · D = 8'), 'frame with parity');
      // A small error is given in ppm as well, a large one is not.
      ok(show({ f: 20, baud: 9600, div: '64' }).html.includes('+40 ppm · target 9600 bit/s') && !d.html.includes('ppm ·'), 'ppm for a small error');

      // A target the clock cannot make: the nearest rate, a warning that names it, and the checks for that rate.
      // Microchip: 3.6864 MHz, 250 k → UBRR = 0, −7.8 %.
      const above = show({ f: 3.6864, baud: 250000, nmax: 4096 });
      eq(`${above.r.ok}/${above.r.m}/${above.r.limit}`, 'true/1/high');
      ok(above.html.includes('hero-value">230400 <span class="u">bit/s</span>') && above.html.includes('hero-value">−7.84%</div>'), 'the highest rate and its error as heroes');
      ok(above.html.includes('DIV = 1 (0 in a register that stores the divisor minus one) · at the limit'), 'the divider under the rate, marked');
      const aboveText = plainText(above.html);
      ok(above.html.includes('class="msg warn"') && !above.html.includes('class="msg error"'), 'a warning, not an error');
      ok(aboveText.includes('The target baud rate is above the highest rate this clock can make: the divider cannot go below 1 (the target would need 0.9216) and is at its limit.')
        && aboveText.includes('The highest baud rate with this clock and number of samples is 230400 bit/s (fclk / S)'), 'the warning with the divider the target would need and the highest rate');
      eq((above.html.match(/<ul class="msg warn">[\s\S]*?<\/ul>/)[0].match(/<li>/g) ?? []).length, 3, 'three warnings: the limit and the two directions it breaks');
      ok(aboveText.includes('the ratio of the incoming rate to the rate of this device is 108.51%, while the receiver accepts 95.36% … 104.58%')
        && aboveText.includes('the ratio of the rate of this device to the rate of the other end is 92.16%, while the receiver accepts'), 'without tolerances the warnings name one ratio, not a range');
      ok(aboveText.includes('7.84% ≥ 0.5%') && aboveText.includes('7.84% > 2% · S = 16, D = 8'), 'the hints for that rate');
      eq((above.html.match(/<li class="fail">/g) ?? []).length, 2, 'both directions fail');
      ok(aboveText.includes('95.36% ≤ 108.51% > 104.58%') && aboveText.includes('95.36% > 92.16% ≤ 104.58%'), 'with their ratios');
      ok(aboveText.includes('Divider DIV 1 · at the limit') && aboveText.includes('Ideal divider fclk / (S · f0) 0.9216') && !aboveText.includes('The other neighbouring setting'), 'the rows: at the limit, no other neighbour');
      ok(plainText(d.html).includes('The other neighbouring setting DIV = 8 → 125000 bit/s (+8.51%)'), 'the row that is absent at a limit is there for a setting between two neighbours');
      ok(aboveText.includes('Below the lower end of the divider (DIV is at least 1)') && !aboveText.includes('A whole number: this setting gives the target rate without error'), 'the step says why DIV = 1');
      eq(above.steps.map((x) => x.sym.split(' = ')[0]).slice(0, 4).join(' · '), 'x · f_{baud} · ε · DIV − 1', 'the rate and its error, nothing to compare');
      ok(above.svg.includes('8N1 · S = 16') && /class="badt"[^>]*>This device receiving/.test(above.svg), 'the drawing shows that rate');
      // However far above, and the same below the rate of the largest divider.
      const high = show({ baud: 2000000 });
      eq(`${high.r.ok}/${high.r.limit}`, 'true/high');
      ok(high.html.includes('hero-value">1000000 <span class="u">bit/s</span>') && high.html.includes('hero-value">−50%</div>')
        && plainText(high.html).includes('The highest baud rate with this clock and number of samples is 1000000 bit/s (fclk / S)') && plainText(high.html).includes('the target would need 0.5'), 'far above');
      const low = show({ baud: 100, nmax: 4096 });
      eq(`${low.r.ok}/${low.r.m}/${low.r.limit}`, 'true/4096/low');
      const lowText = plainText(low.html);
      ok(low.html.includes('hero-value">244.141 <span class="u">bit/s</span>') && low.html.includes('DIV = 4096 (4095 in a register that stores the divisor minus one) · at the limit'), 'the lowest rate');
      ok(lowText.includes('The target baud rate is below the lowest rate this setting can make: the divider it needs (10000) is above the largest divider value (4096), and the divider is at its limit.')
        && lowText.includes('The lowest baud rate with this setting is 244.1406 bit/s'), 'the warning below the lowest rate');
      ok(lowText.includes('Above the largest divider value: the divider is put at that end'), 'the step says why DIV = 4096');
      // A fractional divider at its upper end: BAUD = 65535.
      const fracLow = show({ baud: 900, div: '64', nmax: 1023.984375 });
      ok(fracLow.html.includes('M = 65535 · DIV = 1023 + 63/64 = 1023.98438 · at the limit') && plainText(fracLow.html).includes('is above the largest divider value (1023.98438)'), 'fractional, at the limit');
      // The ends of the range themselves are inside it: no warning, no mark.
      const top = show({ baud: 1000000 });
      ok(top.r.limit === null && !top.html.includes('· at the limit') && !top.html.includes('class="badge"') && !top.html.includes('class="msg warn"'), 'the highest rate itself');
      ok(!show({ baud: 244.140625, nmax: 4096 }).html.includes('class="msg warn"'), 'the lowest rate itself');
      // What stays an error.
      const bad = show({ tol: 150 });
      eq(bad.r.ok, false);
      ok(bad.html.includes('class="msg error"') && plainText(bad.html).includes('A tolerance must be 0 % or more and below 100 %') && bad.svg.includes('<svg'), 'a tolerance out of range: an error, and the drawing stays');
      ok(!/\{[a-z]+\}/.test(aboveText + plainText(high.html) + lowText + plainText(fracLow.html)), 'no unfilled placeholder in a message');
    } finally {
      setLang(before);
    }
  }],

  ['uart page: the table of standard baud rates marks what the Microchip tables highlight', () => {
    const before = getLang();
    setLang('en');
    try {
      const rowsOf = (html) => [...html.match(/<table class="grid">[\s\S]*?<\/table>/)[0].matchAll(/<tr( class="on-row")?>([\s\S]*?)<\/tr>/g)]
        .map(([, on, cells]) => ({
          on: !!on,
          bold: /<th scope="row" style="font-weight:700/.test(cells),
          tags: (cells.match(/<span class="badge">/g) ?? []).length,
          // The text of each cell; the mark of a divider at its limit is a small tag inside the cell.
          cells: [...cells.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => c[1].replace(/<[^>]*>/g, '')),
        }));
      // 16 MHz: target, error, DIV, DIV − 1 (the UBRR of the Microchip tables), actual rate.
      const d = show();
      const rows = rowsOf(d.html);
      eq(rows.length, 13, 'a heading and twelve rates');
      eq(rows[0].cells.join('|'), 'Target (bit/s)|Error|DIV|DIV − 1|Actual (bit/s)');
      eq(rows[4].cells.join('|'), '9600|+0.16% ✓|104|103|9615.38');
      eq(rows[8].cells.join('|'), '115200|−3.55%|9|8|111111');
      eq(rows[7].cells.join('|'), '57600|+2.12%|17|16|58823.5');
      eq(rows[12].cells.join('|'), '1000000|0% ✓|1|0|1000000');
      eq(rows.slice(1).map((x) => (x.on ? 'h' : '-')).join(''), 'hhhhhh-----h', 'the highlighted rows');
      ok(rows.slice(1).every((x) => x.on === x.cells[1].endsWith('✓')), 'shaded rows carry the mark as well');
      eq(rows.map((x) => (x.bold ? 'b' : '-')).join(''), '--------b----', 'the target rate in bold');
      ok(plainText(d.html).includes('Standard baud rates (16 MHz, S = 16)') && plainText(d.html).includes('Shaded rows marked ✓: error below 0.5%'), 'title and legend');
      ok(rows.every((x) => x.tags === 0), '16 MHz makes every standard rate: no divider at a limit');
      ok(plainText(d.html).includes('“at the limit”: this clock and divider cannot make the target; the row shows the nearest rate, that of the divider at its limit.'), 'the legend explains the tag');
      // The hint about clocks that divide down exactly appears while the chosen rate is not highlighted.
      const hint = 'Clock frequencies that are whole multiples of the standard baud rates make the divider a whole number: 1.8432 · 3.6864 · 7.3728 · 11.0592 · 14.7456 · 18.432 MHz';
      ok(plainText(d.html).includes(hint), 'hint at 16 MHz / 115200');
      ok(!plainText(show({ baud: 9600 }).html).includes(hint), 'no hint at 16 MHz / 9600');
      // Nor with the divider at a limit: another crystal of that list does not bring 2 Mbaud into reach, the warning says what does.
      ok(!plainText(show({ baud: 2000000 }).html).includes('Clock frequencies that are whole multiples') && !plainText(show({ baud: 100, nmax: 4096 }).html).includes('Clock frequencies that are whole multiples'), 'no hint at a limit');
      ok(plainText(show({ f: 11.0592, baud: 460800 }).html).includes('Clock frequencies that are whole multiples'), 'the hint stays for a far-off setting inside the range (DIV = 2, −25 %)');
      // A target that is not a standard rate has no bold row.
      ok(rowsOf(show({ baud: 250000 }).html).every((x) => !x.bold), '250000 baud is not in the table');
      // 11.0592 MHz: nine exact rows and one far off inside the range (DIV = 2, −25 %). 921600 and 1 Mbaud are above the
      // highest rate, 691200 baud: every row has a value, and those two carry the tag in the DIV cell. One of them is −25 %
      // as well: the tag tells the two kinds of −25 % apart.
      const x = rowsOf(show({ f: 11.0592 }).html);
      eq(x[8].cells.join('|'), '115200|0% ✓|6|5|115200');
      eq(x[10].cells.join('|'), '460800|−25%|2|1|345600');
      eq(x[11].cells.join('|'), '921600|−25%|1 at the limit|0|691200');
      eq(x[12].cells.join('|'), '1000000|−30.9%|1 at the limit|0|691200');
      eq(x.map((r) => r.tags).join(''), '0000000000011', 'the tag on the two rows the clock cannot make, and only there');
      eq(x.slice(1).map((r) => (r.on ? 'h' : '-')).join(''), 'hhhhhhhhh---');
      ok(x.every((r) => r.cells.every((c) => c !== '–' && c !== '')), 'no empty cell');
      // Microchip, 3.6864 MHz: 230400 is the highest rate (DIV = 1, exact, no tag); the three rates above it are at the limit.
      const m = rowsOf(show({ f: 3.6864, baud: 250000, nmax: 4096 }).html);
      eq(m[9].cells.join('|'), '230400|0% ✓|1|0|230400');
      eq(m[10].cells.join('|'), '460800|−50%|1 at the limit|0|230400');
      eq(m.map((r) => r.tags).join(''), '0000000000111');
      ok(m.every((r) => !r.bold), '250000 baud is not a row of the table');
      // Below the lowest rate the tag is there too: an 8-bit divider at 16 MHz stays at DIV = 255 for 1200 and 2400 baud.
      const low = rowsOf(show({ nmax: 255 }).html);
      eq(low[1].cells.join('|'), '1200|+227%|255 at the limit|254|3921.57');
      eq(low[2].cells.join('|'), '2400|+63.4%|255 at the limit|254|3921.57');
      eq(low.map((r) => r.tags).join(''), '0110000000000');
      // A rate just outside the range can be below 0.5 %: tag and ✓ together.
      const near1 = rowsOf(show({ f: 1839.5136, f_u: 'kHz' }).html);
      eq(near1[8].cells.join('|'), '115200|−0.2% ✓|1 at the limit|0|114970');
      ok(near1[8].on && near1[8].tags === 1, 'highlighted and tagged');
      // A fractional divider shows M and DIV; the tag sits in the DIV cell.
      const f = rowsOf(show({ div: '64' }).html);
      eq(f[0].cells.join('|'), 'Target (bit/s)|Error|M|DIV|Actual (bit/s)');
      eq(f[8].cells.join('|'), '115200|−0.0799% ✓|556|8.6875|115108');
      const fl = rowsOf(show({ div: '64', nmax: 16 }).html);
      eq(fl[7].cells.join('|'), '57600|+8.51%|1024|16 at the limit|62500', 'DIV ≤ 16: nothing below 16 MHz / (16 · 16) = 62500 baud');
      eq(fl[8].cells.join('|'), '115200|−0.0799% ✓|556|8.6875|115108');
      eq(fl.map((r) => r.tags).join(''), '0111111100000');
      // Double speed and another clock are in the title.
      ok(plainText(show({ f: 7.3728, s: '8' }).html).includes('Standard baud rates (7.3728 MHz, S = 8)'), 'title follows the inputs');
    } finally {
      setLang(before);
    }
  }],

  ['uart page: the URL parameters are the field keys, and a link opens the calculation it describes', () => {
    // The parameters lesson links are written with.
    eq(fields.map((f) => f.key).join(), 'ex,f,baud,s,div,nmax,data,par,tol,oth');
    const opts = (k) => fields.find((f) => f.key === k).options.map((o) => o.value).join();
    eq(`${opts('s')}|${opts('div')}|${opts('data')}|${opts('par')}|${opts('ex')}`, '16,8|1,8,16,32,64|5,6,7,8,9|none,even,odd|none,m16,m8,x11,ti,frac');
    const dflt = (k) => String(fields.find((f) => f.key === k).default);
    eq(`${dflt('f')}/${dflt('baud')}/${dflt('s')}/${dflt('div')}/${dflt('data')}/${dflt('par')}/${dflt('ex')}`, '16/115200/16/1/8/none/none');
    eq(`${dflt('nmax')}|${dflt('tol')}|${dflt('oth')}`, '||', 'optional fields start empty');
    // Units: the clock in MHz first, the rate in bit/s, the tolerances in percent first and in ppm.
    const field = (k) => fields.find((f) => f.key === k);
    eq(field('f').units.join(), 'MHz,kHz,Hz');
    eq(field('baud').units.join(), 'bit/s');
    for (const k of ['tol', 'oth']) eq(`${field(k).units.join()}/${field(k).optional}/${field(k).valid}/${field(k).max}`, 'pct,ppm/true/nonneg/undefined', k);
    eq(`${field('nmax').optional}/${field('nmax').min}/${field('nmax').units}`, 'true/1/undefined');
    ok(fields.every((f) => !f.show), 'every field is always shown');
    eq(field('baud').presets.map((p) => p.value).join(), '9600,19200,38400,57600,115200,230400,460800,921600', 'the common rates as presets');
    eq(field('f').presets.map((p) => `${p.value} ${p.unit}`).join(), '8 MHz,11.0592 MHz,16 MHz,20 MHz');
    eq(field('tol').presets.map((p) => `${p.value} ${p.unit}`).join(), '50 ppm,0.5 pct,1 pct,2 pct');
    eq(field('oth').presets.map((p) => `${p.value} ${p.unit}`).join(), '0.5 pct,1 pct,2 pct');
    // Preset labels with a decimal follow the language.
    inBothLanguages((lang) => {
      eq(field('f').presets[1].label, lang === 'tr' ? '11,0592 MHz' : '11.0592 MHz', `${lang}: clock preset`);
      eq(field('tol').presets.map((p) => p.label).join(' | '), lang === 'tr' ? '±50 ppm | ±0,5 % | ±1 % | ±2 %' : '±50 ppm | ±0.5 % | ±1 % | ±2 %', `${lang}: tolerance presets`);
    });

    const before = getLang();
    setLang('en');
    try {
      const open = (query) => {
        const out = renderStatic(page, query);
        const got = Object.fromEntries(out.inputs.map((x) => [x.key, `${x.value}${x.unit ? ` ${x.unit}` : ''}`]));
        return { ...out, got, text: plainText(out.resultHtml) };
      };
      // No parameters: the Microchip example.
      const none = open('');
      eq(none.ok, true);
      eq(`${none.got.f}|${none.got.baud}|${none.got.s}|${none.got.div}|${none.got.data}|${none.got.par}`, '16 MHz|115200 bit/s|16 (normal)|Integer divider (k = 1)|8|None');
      ok(!('nmax' in none.got) && !('tol' in none.got) && !('oth' in none.got), 'empty optional fields are not listed');
      ok(none.text.includes('111111 bit/s') && none.text.includes('−3.55%') && none.text.includes('DIV = 9'), 'result of the default');
      ok(none.diagramHtml.includes('<svg') && none.diagramHtml.includes('8N1 · S = 16'), 'with its drawing');
      // One link per example.
      const m16 = open('f=16&f_u=MHz&baud=115200&s=16&div=1&nmax=4096&data=8&par=none');
      eq(m16.ok, true);
      eq(`${m16.got.f}|${m16.got.nmax}`, '16 MHz|4096');
      ok(m16.text.includes('111111.1 bit/s') && m16.text.includes('−3.549%') && m16.text.includes('244.1406 bit/s'), 'Microchip 16 MHz by link');
      const m8 = open('f=16&baud=115200&s=8&nmax=4096');
      ok(m8.ok && m8.got.s === '8 (double speed)' && m8.text.includes('117647.1 bit/s') && m8.text.includes('+2.124%') && m8.text.includes('DIV = 17'), 'double speed by link');
      const x11 = open('f=11.0592&baud=115200&nmax=4096');
      ok(x11.ok && x11.got.f === '11.0592 MHz' && x11.text.includes('Divider DIV 6') && x11.text.includes('Baud rate error 0%'), '11.0592 MHz by link');
      const ti = open('f=1.8432&baud=9600&nmax=65535');
      ok(ti.ok && ti.text.includes('Divider DIV 12') && ti.text.includes('Actual baud rate 9600 bit/s'), 'TL16C550C by link');
      const frac = open('f=16&baud=115200&div=64&nmax=1023.984375');
      ok(frac.ok && frac.got.div === 'Fractional divider: steps of 1/64' && frac.got.nmax === '1023.984375' && frac.text.includes('8 + 44/64 = 8.6875') && frac.text.includes('−799 ppm'), 'fractional divider by link');
      // The example list in a link selects the entry only; the values travel as parameters.
      eq(open('ex=ti').got.ex, 'TI TL16C550C: 1.8432 MHz, 9600 bit/s');
      ok(open('ex=ti').text.includes('111111 bit/s'), 'ex alone changes no value');
      // Units, frame and tolerances by link; a value put in comes back as it was written.
      const sent = { f: '7372.8', f_u: 'kHz', baud: '57600', s: '8', div: '16', nmax: '300', data: '7', par: 'odd', tol: '50', tol_u: 'ppm', oth: '1.5', oth_u: 'pct' };
      const back = open(new URLSearchParams(sent).toString());
      eq(back.ok, true);
      eq(`${back.got.f}|${back.got.baud}|${back.got.s}|${back.got.div}|${back.got.nmax}|${back.got.data}|${back.got.par}|${back.got.tol}|${back.got.oth}`,
        '7372.8 kHz|57600 bit/s|8 (double speed)|Fractional divider: steps of 1/16|300|7|Odd|50 ppm|1.5 %');
      const same = uart({ fclkHz: 7372800, baud: 57600, s: 8, k: 16, nmax: 300, dataBits: 7, parity: 'odd', tol: 50e-6, tolOther: 0.015 });
      eq(JSON.stringify(page.compute(...Object.values(inputs({ ...sent })))), JSON.stringify(same), 'the page passes the engine what the link says');
      ok(back.text.includes('1 start bit + 7 data bits + parity bit (odd) + stop bit · D = 8') && back.text.includes('Standard baud rates (7.3728 MHz, S = 8)'), 'frame and clock of the link');
      // Without a unit a tolerance is in percent, the clock in MHz.
      ok(open('oth=1').text.includes('102.64% … 104.72%') && open('oth=1').got.oth === '1 %', 'percent by default');
      eq(open('oth=1&oth_u=ppm').got.oth, '1 ppm');
      eq(open('tol=100&tol_u=ppm').text.includes('3.559% > 2%'), true, '100 ppm on top of 3.549 %');
      // A value that is not an option falls back to the default; an invalid number is an invalid input, not a wrong result.
      eq(open('s=4&div=3&data=12&par=mark&ex=nothing').ok, true);
      eq(open('s=4&div=3&data=12&par=mark').text.includes('111111 bit/s'), true);
      const broken = open('baud=abc');
      eq(broken.ok, false);
      ok(broken.inputs.find((x) => x.key === 'baud').error.length > 0, 'the field carries its error');
      eq(open('f=0').ok, false, 'no clock');
      eq(open('f=-16').ok, false);
      eq(open('nmax=0.5').ok, false, 'a largest divider below 1');
      ok(open('nmax=0.5').inputs.find((x) => x.key === 'nmax').error.length > 0, 'refused by the field');
      eq(open('tol=-1').ok, false, 'a negative tolerance');
      eq(open('tol=150').ok, false, 'a tolerance of 150 %');
      eq(open('tol=150&tol_u=ppm').ok, true, '150 ppm is fine');
      // A rate above f_clk / S is not an invalid input: the link opens the nearest rate with its warning.
      const above = open('f=3.6864&baud=250000&nmax=4096');
      eq(above.ok, true, 'Microchip: 3.6864 MHz, 250 k');
      eq(`${above.got.f}|${above.got.baud}|${above.got.nmax}`, '3.6864 MHz|250000 bit/s|4096');
      ok(above.text.includes('230400 bit/s') && above.text.includes('−7.84%') && above.text.includes('DIV = 1 (0 in a register that stores the divisor minus one) · at the limit'), 'UBRR = 0, −7.8 %');
      ok(above.text.includes('The target baud rate is above the highest rate this clock can make') && above.resultHtml.includes('class="msg warn"'), 'with the warning');
      eq(open('baud=2000000').ok, true, 'however far above');
      ok(open('baud=2000000').text.includes('The highest baud rate with this clock and number of samples is 1000000 bit/s'), 'with the highest rate in the warning');
      ok(!open('baud=2000000&s=8').resultHtml.includes('class="msg warn"') && open('baud=2000000&s=8').text.includes('2000000 bit/s'), 'double speed reaches it');
      ok(open('baud=100&nmax=4096').ok && open('baud=100&nmax=4096').text.includes('The lowest baud rate with this setting is 244.1406 bit/s'), 'below the lowest rate');
    } finally {
      setLang(before);
    }
  }],

  ['uart page: the drawing shows the frame with the receiver’s samples and stays clean for extreme or invalid inputs', () => {
    const sets = [
      {}, { s: '8' }, { data: '5' }, { data: '9', par: 'odd' }, { data: '7', par: 'even' }, { s: '8', data: '9', par: 'even' }, { div: '64' }, { f: 11.0592 },
      { oth: 1 }, { tol: 0.5, oth: 1 }, { tol: 2, oth: 2 }, { f: 2.24, baud: 100000 }, { f: 1, baud: 38400 }, { tol: 99, oth: 99 }, { tol: 99 }, { oth: 99 }, { oth: 99.99, data: '5' },
      { tol: 1e-9, tol_u: 'ppm' }, { f: 1e12, baud: 1 }, { f: 1e-3, f_u: 'Hz', baud: 1e-6 }, { baud: 1e-9 }, { f: 16, baud: 1000000 }, { nmax: 1, baud: 1000000 }, { nmax: 1e9 },
      // A target the clock cannot make: the frame of the nearest rate, however far that is.
      { baud: 2000000 }, { baud: 100, nmax: 4096 }, { f: 3.6864, baud: 250000, nmax: 4096 }, { f: 32.768, f_u: 'kHz', baud: 1000000 }, { baud: 1, nmax: 2 },
      // Invalid input: the frame is drawn as the form describes it, without numbers.
      { f: '' }, { f: 'abc' }, { baud: '' }, { baud: 0 }, { f: -1 }, { nmax: 0.5 }, { tol: -1 }, { tol: 150 }, { oth: 100 },
      { baud: '', data: '9', par: 'even', s: '8' }, { f: '', data: 'x', par: 'y', s: 'z' },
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
        if ((out.svg.match(/<polyline class="wave"/g) ?? []).length !== 1) problems.push(`${lang} ${id}: the frame is one line`);
        const live = /class="(okt|badt)"/.test(out.svg);
        if (out.r.ok !== live) problems.push(`${lang} ${id}: the rows carry numbers ${live ? 'without' : 'only with'} a result`);
        if (out.r.ok && (out.svg.match(/class="(okt|badt)"/g) ?? []).length !== 2) problems.push(`${lang} ${id}: two rows`);
        if (!out.r.ok && /zone-ok|zone-bad|good|bad/.test(out.svg)) problems.push(`${lang} ${id}: an invalid result is not judged`);
        if (/\{[a-z]+\}|ua_[A-Za-z]/.test(out.svg)) problems.push(`${lang} ${id}: a raw key or placeholder`);
      }
    });
    ok(problems.length === 0, `\n${[...new Set(problems)].slice(0, 12).join('\n')}`);
    const before = getLang();
    setLang('en');
    try {
      // 8N1 at 16 samples: start bit, eight data bits, stop bit; ten bits, each with its three voting samples in both rows.
      const d = show();
      for (const s of ['>8N1 · S = 16<', '>start<', '>stop<', '>0<', '>7<', '>This device receiving · slip at the stop bit +0.35 bit<', '>The other end receiving · slip at the stop bit −0.34 bit<',
        '>the three voting samples (numbers 8, 9 and 10 of 16)<', '>incoming frame and the receiver’s samples<']) ok(d.svg.includes(s), `default: ${s}`);
      ok(!d.svg.includes('>8<') && !d.svg.includes('>parity<'), 'eight data bits, no parity');
      eq((d.svg.match(/class="zone-ok"/g) ?? []).length, 20, 'ten bits in two rows');
      ok(!d.svg.includes('zone-bad') && !d.svg.includes('badt'), 'both directions pass');
      ok(d.svg.includes(page.strings.en.ua_dgAria), 'described for a screen reader');
      // The frame: idle high, start bit low, data 1-0-1-0-1-0-1-0, stop bit high. Ten bits of 34.2 between x = 62 and x = 404.
      const wave = d.svg.match(/<polyline class="wave" points="([^"]*)"/)[1].split(' ').map((p) => p.split(',').map(Number));
      eq(wave[0].join(), '30,46');
      eq(wave[1].join(), '62,46', 'idle high up to the start edge');
      eq(wave[2].join(), '62,68', 'the start bit is low');
      eq(wave.slice(2, 22).filter((_, i) => i % 2 === 0).map((p) => (p[1] === 46 ? 1 : 0)).join(''), '0101010101', 'start, 1-0-1-0-1-0-1-0, stop');
      eq(wave[21].join(), '404,46', 'the stop bit ends high');
      // The slip: the middle sample of the stop bit sits 9 + 8.5/16 = 9.531 bit times after the edge;
      // at a ratio of 1.0368 that is 9.531 · 0.0368 = +0.351 bit, at 0.964506 it is 9.531 · (−0.035494) = −0.338 bit.
      const rx = tickXs(d.svg, 'rx');
      const tx = tickXs(d.svg, 'tx');
      eq(`${rx.length}/${tx.length}`, '10/10');
      near(rx[0], 62 + (8.5 / 16) * 1.0368 * 34.2, 2e-3, 'first sample point, this device receiving');
      near(rx[9], 62 + 9.53125 * 1.0368 * 34.2, 5e-4, 'the stop bit, late');
      near(tx[9], 62 + 9.53125 * 0.9645062 * 34.2, 5e-4, 'the stop bit, early');
      ok(rx.every((x, i) => i === 0 || x > rx[i - 1]) && rx[9] - rx[8] > 34.2 && tx[9] - tx[8] < 34.2, 'the spacing follows the ratio');
      ok(rx[9] > 369.8 && rx[9] < 404 && tx[9] > 369.8 && tx[9] < 404, 'both still inside the stop bit');
      // A parity bit is drawn with its value: 1-0-1-0-1-0-1 has four ones, so even parity is 0 and odd parity is 1.
      const even = show({ data: '7', par: 'even' }).svg;
      ok(even.includes('>7E1 · S = 16<') && even.includes('>parity<') && !even.includes('>7<'), '7E1');
      const levels = (svgText) => svgText.match(/<polyline class="wave" points="([^"]*)"/)[1].split(' ').slice(2, -1).filter((_, i) => i % 2 === 0).map((p) => (p.endsWith(',46') ? 1 : 0)).join('');
      eq(levels(even), '0101010101', 'start, seven data bits, parity 0, stop');
      eq(levels(show({ data: '7', par: 'odd' }).svg), '0101010111', 'odd parity is 1');
      eq(levels(show({ data: '8', par: 'even' }).svg), '01010101001', 'eight data bits: four ones, even parity 0');
      eq(levels(show({ data: '5' }).svg), '0101011', 'five data bits');
      ok(show({ data: '9', par: 'odd' }).svg.includes('>9O1 · S = 16<') && show({ data: '9', par: 'odd' }).svg.includes('>8<'), '9O1');
      eq((show({ data: '9', par: 'odd' }).svg.match(/class="zone-ok"/g) ?? []).length, 24, 'twelve bits in two rows');
      // Eight samples per bit: samples 4, 5 and 6.
      ok(show({ s: '8' }).svg.includes('numbers 4, 5 and 6 of 8') && show({ s: '8' }).svg.includes('8N1 · S = 8'), 'double speed');
      // A direction that fails is drawn in the colour of a failure, the other one is not.
      const one = show({ oth: 1 }).svg;
      eq(`${(one.match(/class="zone-bad"/g) ?? []).length}/${(one.match(/class="zone-ok"/g) ?? []).length}`, '10/10');
      ok(/class="badt"[^>]*>This device receiving/.test(one) && /class="okt"[^>]*>The other end receiving/.test(one), 'which row');
      ok(one.includes('<path class="wire bad"') && one.includes('<path class="wire good"'), 'ticks');
      // The row shows the end of the range that is nearer to its limit: 1.047168 here, 9.531 · 0.047168 = +0.45 bit.
      ok(one.includes('slip at the stop bit +0.45 bit'), 'the worse end of the range');
      // No divider error and no tolerance: no slip.
      ok(show({ f: 11.0592 }).svg.includes('slip at the stop bit 0 bit'), 'equal rates');
      // Without a result the frame is still the one the form describes.
      const bad = show({ baud: '', data: '9', par: 'even', s: '8' });
      eq(bad.r.ok, false);
      ok(bad.svg.includes('>9E1 · S = 8<') && bad.svg.includes('>This device receiving<') && bad.svg.includes('>The other end receiving<') && !bad.svg.includes('slip'), 'names only');
      eq((bad.svg.match(/class="zone"/g) ?? []).length, 2 * 12 + 1, 'the samples at equal rates, and the legend');
      ok(show({ f: '', data: 'x', par: 'y', s: 'z' }).svg.includes('>8N1 · S = 16<'), 'values that are no options fall back');
      // Rates far apart: samples that would lie beyond the drawing are left out.
      ok((show({ oth: 99 }).svg.match(/class="zone-bad"/g) ?? []).length < 20, 'fewer marks');
    } finally {
      setLang(before);
    }
  }],

  ['uart page: Turkish and English strings match, and every key the page uses exists', () => {
    const tr = Object.keys(page.strings.tr);
    const en = new Set(Object.keys(page.strings.en));
    eq(tr.filter((k) => !en.has(k)).join(), '', 'only in tr');
    eq([...en].filter((k) => !tr.includes(k)).join(), '', 'only in en');
    ok(tr.every((k) => page.strings.tr[k] && page.strings.en[k]), 'no empty string');
    ok(tr.every((k) => /^(ua_|ok_ua_|warn_ua_|err_ua_)/.test(k)), 'all keys carry the ua_ prefix, so no other page is overwritten');
    // The same placeholders in both languages.
    const holes = (s) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join();
    eq(tr.filter((k) => holes(page.strings.tr[k]) !== holes(page.strings.en[k])).join(), '', 'placeholders differ');
    // Every message key the engine can return has a text.
    for (const k of ['ua_positive', 'ua_option', 'ua_nmax', 'ua_tol', 'ua_range']) ok(en.has(`err_${k}`), `err_${k}`);
    for (const k of ['ua_baudHigh', 'ua_baudLow', 'ua_rxFail', 'ua_txFail']) ok(en.has(`warn_${k}`), `warn_${k}`);
    // A target the clock cannot make is a warning now, not an error.
    ok(!en.has('err_ua_baudHigh') && !en.has('err_ua_baudLow'), 'no error text for a rate out of range');
    // Labels, info texts and options of the form.
    for (const s of page.sections) {
      ok(s.title === 'sectionSetup' || en.has(s.title), `section ${s.title}`);
      for (const f of s.fields) {
        for (const k of [f.label, f.hint, f.info, ...(f.options ?? []).filter((o) => !o.raw).map((o) => o.label)]) ok(k === undefined || en.has(k), `${f.key}: ${k}`);
      }
    }
    // Field keys are unique and short (they become URL parameters); option values are plain ASCII.
    eq(new Set(fields.map((f) => f.key)).size, fields.length, 'unique keys');
    ok(fields.every((f) => /^[a-z0-9]{1,7}$/.test(f.key)), 'short keys');
    ok(fields.every((f) => (f.options ?? []).every((o) => /^[A-Za-z0-9]+$/.test(o.value))), 'option values');
    // The plot: outputs with a label, inputs that are number fields.
    for (const o of page.plot.y) ok(en.has(o.label), `plot label ${o.label}`);
    for (const k of page.plot.x) eq(fields.find((f) => f.key === k)?.type, 'number', `plot input ${k}`);
    // Decimal comma in the Turkish texts that carry numbers, a point in the English ones.
    ok(page.strings.en.ua_exX11.includes('11.0592 MHz') && page.strings.tr.ua_exX11.includes('11,0592 MHz'), 'example names');
    ok(page.strings.en.ua_nmaxInfo.includes('1023.984375') && page.strings.tr.ua_nmaxInfo.includes('1023,984375'), '65535 / 64');
    ok(page.strings.en.ua_noteIdeal.includes('±3.3 %') && page.strings.tr.ua_noteIdeal.includes('±%3,3'), 'the standing note');
    ok(page.strings.en.ua_tolInfo.includes('100 ppm = 0.01 %') && page.strings.tr.ua_tolInfo.includes('100 ppm = %0,01'), 'ppm against percent');
    // The terms of the brief in the Turkish page.
    for (const [key, word] of [['ua_baud', 'baud hızı'], ['ua_div8', 'Kesirli bölücü'], ['ua_s', 'Bit başına örnek sayısı'], ['ua_s8', 'çift hız'], ['ua_data', 'Veri biti'], ['ua_par', 'Eşlik biti'],
      ['ua_dgStart', 'başlangıç'], ['ua_dgStop', 'bitiş'], ['ua_secFrame', 'Çerçeve'], ['ua_tol', 'saat toleransı'], ['ua_secTol', 'Hata bütçesi'], ['ua_rMismatch', 'fark']]) {
      ok(page.strings.tr[key].includes(word), `${key}: ${word}`);
    }
    // No untranslated key and no unfilled placeholder shows up in a rendered result or drawing.
    inBothLanguages((lang) => {
      for (const set of [
        {}, { s: '8', div: '64', nmax: 1023.984375 }, { f: 11.0592 }, { oth: 1 }, { tol: 0.5, oth: 1 }, { tol: 50, tol_u: 'ppm', oth: 2, data: '7', par: 'even' }, { f: 2.24, baud: 100000 },
        { baud: 2000000 }, { baud: 100, nmax: 4096 }, { tol: 150 }, { baud: '' }, ...Object.values(EXAMPLES).filter(Boolean),
      ]) {
        const { html, svg } = show(set);
        const shown = `${html} ${svg}`.replace(/data-hl="[^"]*"/g, '');
        ok(!/\b(ok_|warn_|err_)?ua_[A-Za-z0-9]+/.test(shown), `${lang} ${JSON.stringify(set)}: an untranslated key is shown (${shown.match(/\b(ok_|warn_|err_)?ua_[A-Za-z0-9]+/)?.[0]})`);
        ok(!/\{[a-z]+\}/.test(plainText(html.replace(/<math>[\s\S]*?<\/math>/g, ' '))), `${lang} ${JSON.stringify(set)}: an unfilled placeholder`);
      }
      // Turkish numbers carry a decimal comma and the percent sign in front, also in the drawing; English ones a point.
      const d = show();
      const text = plainText(d.html);
      ok(d.html.includes(lang === 'tr' ? 'hero-value">−%3,55</div>' : 'hero-value">−3.55%</div>'), `${lang}: the error as a headline value`);
      ok(text.includes(lang === 'tr' ? '%95,36 ≤ %103,68 ≤ %104,58 · kalan pay %0,9' : '95.36% ≤ 103.68% ≤ 104.58% · margin 0.9%'), `${lang}: the check`);
      ok(text.includes(lang === 'tr' ? '111111,1 bit/s' : '111111.1 bit/s') && text.includes(lang === 'tr' ? '8,680556' : '8.680556'), `${lang}: numbers`);
      ok(d.svg.includes(lang === 'tr' ? 'bitiş bitinde kayma +0,35 bit' : 'slip at the stop bit +0.35 bit'), `${lang}: the drawing`);
      ok(text.includes(lang === 'tr' ? '1,8432 · 3,6864 · 7,3728 · 11,0592 · 14,7456 · 18,432 MHz' : '1.8432 · 3.6864 · 7.3728 · 11.0592 · 14.7456 · 18.432 MHz'), `${lang}: the list of clocks`);
      // The warning and the notes in both languages.
      const one = plainText(show({ oth: 1 }).html);
      ok(one.includes(lang === 'tr' ? 'Bu cihaz karşı ucun gönderdiğini güvenle alamaz' : 'This device cannot receive reliably what the other end sends'), `${lang}: warning`);
      ok(text.includes(lang === 'tr' ? 'Maxim’in 2141 numaralı uygulama notu' : 'Maxim application note 2141 budgets'), `${lang}: standing note`);
      ok(text.includes(lang === 'tr' ? 'Karşı ucun alıcısı bu cihazınkiyle aynı türden kabul edilir' : 'The receiver of the other end is taken to be of the same kind'), `${lang}: assumption`);
      eq(page.strings[lang].ua_hErr, lang === 'tr' ? 'Baud hızı hatası' : 'Baud rate error', `${lang}: label`);
      // A target the clock cannot make: the warning, the mark under the headline value and the tag in the table.
      const lim = show({ f: 3.6864, baud: 250000, nmax: 4096 });
      const limText = plainText(lim.html);
      ok(limText.includes(lang === 'tr' ? 'Hedef baud hızı bu saatin verebildiği en yüksek hızın üstünde: bölücü 1’in altına inemez (hedef için 0,9216 gerekirdi) ve sınırında alındı.'
        : 'The target baud rate is above the highest rate this clock can make: the divider cannot go below 1 (the target would need 0.9216) and is at its limit.'), `${lang}: warning above the highest rate`);
      ok(limText.includes(lang === 'tr' ? 'en yüksek baud hızı 230400 bit/s olur' : 'is 230400 bit/s (fclk / S)'), `${lang}: the highest rate`);
      ok(lim.html.includes(lang === 'tr' ? 'DIV = 1 (bir eksiğini saklayan yazmaçta 0) · sınırda' : 'DIV = 1 (0 in a register that stores the divisor minus one) · at the limit'), `${lang}: mark under the rate`);
      ok(lim.html.includes(`<td>1 <span class="badge">${lang === 'tr' ? 'sınırda' : 'at the limit'}</span></td>`), `${lang}: tag in the DIV cell of the table`);
      ok(lim.html.includes(lang === 'tr' ? 'hero-value">−%7,84</div>' : 'hero-value">−7.84%</div>'), `${lang}: −7.84 %`);
      ok(plainText(show({ baud: 100, nmax: 4096 }).html).includes(lang === 'tr' ? 'Hedef baud hızı bu ayarla elde edilebilen en düşük hızın altında: gereken bölücü (10000) en büyük bölücü değerini (4096) aşıyor'
        : 'The target baud rate is below the lowest rate this setting can make: the divider it needs (10000) is above the largest divider value (4096)'), `${lang}: warning below the lowest rate`);
    });
  }],
];
