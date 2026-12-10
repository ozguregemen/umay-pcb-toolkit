// UART baud rate and error budget. Frequencies in Hz, baud rates in bit/s;
// errors, tolerances and ratios of two rates are plain fractions (0.02 = 2 %).
//
// Baud rate generator. The UART gives every bit S ticks (16, or 8 in "double
// speed" mode) of a clock that is divided by DIV:
//     f_baud = f_clk / (S · DIV)
// DIV = M / k with a whole number M ≥ k, so DIV ≥ 1. k is the number of divider
// steps per unit: 1 for a plain integer divider, 8, 16, 32 or 64 for a
// fractional one. DIV may have an upper limit nmax, which gives M ≤ nmax·k.
//   Microchip ATmega324PB:  BAUD = f_OSC / (16·(UBRRn + 1)), double speed f_OSC / (8·(UBRRn + 1)),
//                           UBRRn = 0 … 4095                  →  k = 1, DIV = UBRRn + 1, nmax = 4096
//   TI TL16C550C:           divisor = XIN / (baud rate · 16), divisor = 1 … 2¹⁶ − 1
//                                                             →  k = 1, DIV = divisor, nmax = 65535
//   Microchip tinyAVR 1-series:  f_BAUD = 64·f_CLK_PER / (S·BAUD), BAUD = 64 … 65535, its six
//                           least significant bits being the fraction
//                                                             →  k = 64, M = BAUD, nmax = 65535/64
// The ideal setting x = f_clk·k / (S·f_target) is seldom a whole number. The
// setting taken is the one of its two neighbours ⌊x⌋ and ⌈x⌉ whose baud rate is
// closer to the target (the "closest match" of the Microchip tables). That is
// not always the rounded value of x, because the rate goes with 1/M: for
// x = 1.4, M = 1 is 40 % fast and M = 2 only 30 % slow. The error of a setting:
//     ε = f_baud / f_target − 1          (Microchip ATmega8A, "Examples of Baud Rate Setting")
// A target above f_clk/S (DIV would be below 1), or below the rate of the
// largest divider, cannot be made. The closest match is then the divider at
// that limit, as the Microchip tables have it (ATmega8A: 3.6864 MHz, 250 k →
// UBRR = 0, −7.8 %): the result is that of the nearest rate, with a warning.
//
// What a receiver accepts (Microchip megaAVR datasheets, "Asynchronous
// Operational Range"; tinyAVR 1-series datasheet, "Error Tolerance"): the rate
// of the incoming data, as a ratio to the receiver's own baud rate, between
//     R_slow = S·(D + 1) / (S·(D + 1) + S_F − 1)
//     R_fast = S·(D + 2) / (S·(D + 1) + S_M)
// D = data bits + parity bit (5 … 10). S_F and S_M are the first and the middle
// of the three samples the receiver takes its majority vote from: 8 and 9 of
// 16, 4 and 5 of 8. Read as a count of sample periods (the tests step a
// receiver through a frame to confirm this reading): the receiver synchronises
// on the start edge and counts its own samples from there. The first voting
// sample of the stop bit comes S·(D + 1) + S_F − 1 periods after the first
// sample of the start bit: a slow sender's stop bit, D + 1 of its bit times
// after the edge, must have begun by then. The middle voting sample comes up to
// S·(D + 1) + S_M periods after the edge (the edge is seen up to one period
// late): a fast sender's stop bit, which ends D + 2 bit times after the edge,
// must not have ended by then. The "recommended maximum receiver error" is a
// rounded column of the same datasheet table, given on the assumption that
// receiver and transmitter share the maximum total error equally; it is stored
// here as a table, not calculated.
//
// Link budget, with exact ratios (no first-order approximation). This device
// runs at f_target·(1 + ε)·(1 + c) with |c| ≤ t1, its clock tolerance; the
// other end at f_target·(1 + e) with |e| ≤ t2, its total error. Incoming rate
// over the receiver's rate:
//     this device receives     (1 + e) / ((1 + ε)·(1 + c))    from (1 − t2)/((1 + ε)·(1 + t1))  to (1 + t2)/((1 + ε)·(1 − t1))
//     the other end receives   (1 + ε)·(1 + c) / (1 + e)      from (1 + ε)·(1 − t1)/(1 + t2)    to (1 + ε)·(1 + t1)/(1 − t2)
// A direction passes when its whole range lies inside R_slow … R_fast. The
// other end is taken as a receiver of the same kind: the same S and D.
//
// Sources: Microchip ATmega324PB datasheet, "Internal Clock Generation – The
// Baud Rate Generator"; Microchip ATmega8A datasheet, "Examples of Baud Rate
// Setting"; Microchip megaAVR datasheets, "Asynchronous Operational Range";
// Microchip tinyAVR 1-series datasheet (ATtiny212/214/412/414), "The Fractional
// Baud Rate Generator" and "Error Tolerance"; TI TL16C550C datasheet (SLLS177),
// "Programming Baud Generator".

/** Samples per bit: 16, or 8 in double-speed mode. */
export const SAMPLES = [16, 8];
/** Divider steps per unit: 1 is an integer divider, the others are fractional ones. */
export const DIV_STEPS = [1, 8, 16, 32, 64];
export const DATA_BITS = [5, 6, 7, 8, 9];
export const PARITIES = ['none', 'even', 'odd'];
/** The baud rates of the table of standard rates. */
export const STANDARD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600, 1000000];
/** Clock frequencies of the Microchip tables that are multiples of 16 · 115200 Hz (Hz). */
export const BAUD_CLOCKS_HZ = [1843200, 3686400, 7372800, 11059200, 14745600, 18432000];
/** The Microchip tables highlight a setting whose error is below this. */
export const HIGHLIGHT_ERR = 0.005;
/** First and middle sample of the majority vote, by samples per bit. */
export const VOTE = { 16: { sF: 8, sM: 9 }, 8: { sF: 4, sM: 5 } };
/** "Recommended maximum receiver error" of the datasheet table, by samples per bit and D: a lookup, not a formula. */
export const RX_RECOMMENDED = {
  16: { 5: 0.03, 6: 0.025, 7: 0.02, 8: 0.02, 9: 0.015, 10: 0.015 },
  8: { 5: 0.025, 6: 0.02, 7: 0.015, 8: 0.015, 9: 0.015, 10: 0.01 },
};

/**
 * A deviation below one part in 10⁹ is rounding noise of the arithmetic, not a difference: an ideal
 * divider that close to a whole number is that number, and a value that close to a limit is on it.
 */
const EXACT = 1e-9;

const finite = (...xs) => xs.every((x) => typeof x === 'number' && Number.isFinite(x));
const pos = (...xs) => xs.every((x) => finite(x) && x > 0);
const nonneg = (...xs) => xs.every((x) => finite(x) && x >= 0);

/** D of the receiver formulas: data bits plus the parity bit. */
export const frameBits = (dataBits, parity) => dataBits + (parity === 'none' ? 0 : 1);

/**
 * The range of incoming rates a receiver accepts, as ratios to its own baud
 * rate, and the datasheet's recommended maximum receiver error.
 * @param {16|8} s  samples per bit
 * @param {number} d  data bits + parity bit, 5 … 10
 * @returns {{s, d, sF, sM, slow, fast, rec} | null} null for an S or D the datasheet table does not have
 */
export function rxLimits(s, d) {
  const vote = VOTE[s];
  if (!vote || !Number.isInteger(d) || d < 5 || d > 10) return null;
  const toStop = s * (d + 1); // samples from the start of the start bit to the start of the stop bit
  return {
    s,
    d,
    sF: vote.sF,
    sM: vote.sM,
    slow: toStop / (toStop + vote.sF - 1),
    fast: (s * (d + 2)) / (toStop + vote.sM),
    rec: RX_RECOMMENDED[s][d],
  };
}

/** One divider setting M: the rate it gives and its error against the target. */
function setting(fclkHz, baud, s, k, m) {
  const actual = (fclkHz * k) / (s * m);
  return { m, div: m / k, actual, err: actual / baud - 1 };
}

/**
 * The divider setting whose baud rate is closest to the target.
 * @param {object} p
 * @param {number} p.fclkHz   clock frequency (Hz)
 * @param {number} p.baud     target baud rate (bit/s)
 * @param {16|8} [p.s]        samples per bit
 * @param {number} [p.k]      divider steps per unit (1: integer divider)
 * @param {number|null} [p.nmax]  largest DIV; null for no limit
 * @returns {object} { ok: true, x, mMax, maxBaud, minBaud, m, div, actual, err, other, rounded, limit }.
 *   x is the ideal M, `other` the neighbour that was not taken (null when x is a whole number or the
 *   divider is at a limit), `rounded` the M that rounding x would give. maxBaud and minBaud are the
 *   rates of DIV = 1 and of the largest divider (null without one). `limit` is 'high' for a target
 *   above maxBaud (the divider is at its smallest value), 'low' for one below minBaud (at its
 *   largest), otherwise null. { ok: false, error: 'ua_range', … } only when the numbers overflow.
 */
export function bestDivider({ fclkHz, baud, s = 16, k = 1, nmax = null }) {
  const mMax = nmax === null ? Infinity : Math.floor(nmax * k);
  const x = (fclkHz * k) / (s * baud);
  const range = {
    x,
    mMax: Number.isFinite(mMax) ? mMax : null,
    maxBaud: fclkHz / s, // DIV = 1
    minBaud: Number.isFinite(mMax) ? (fclkHz * k) / (s * mMax) : null, // DIV = nmax
  };
  if (!finite(x) || !(mMax >= k)) return { ok: false, error: 'ua_range', ...range };
  // A target outside what the divider can make gets the end of the range next to it, as in the
  // Microchip tables (3.6864 MHz, 250 k: UBRR = 0, −7.8 %): the closest match there is.
  const limit = x < k * (1 - EXACT) ? 'high' : x > mMax * (1 + EXACT) ? 'low' : null;
  if (limit) {
    const end = limit === 'high' ? k : mMax;
    return { ok: true, ...range, ...setting(fclkHz, baud, s, k, end), other: null, rounded: end, limit };
  }
  const rounded = Math.min(Math.max(Math.round(x), k), mMax);
  // A whole number but for rounding noise, or an end of the range within that noise: that divider,
  // without error and without a second neighbour.
  if (x < k || x > mMax || Math.abs(x - rounded) <= EXACT * rounded) {
    return { ok: true, ...range, ...setting(fclkHz, baud, s, k, rounded), err: 0, other: null, rounded, limit };
  }
  // Otherwise the two neighbours, both inside the range, compared by the size of their error and not
  // by rounding x; the smaller divider on a tie.
  const lo = setting(fclkHz, baud, s, k, Math.floor(x));
  const hi = setting(fclkHz, baud, s, k, Math.ceil(x));
  const best = Math.abs(hi.err) < Math.abs(lo.err) ? hi : lo;
  return { ok: true, ...range, ...best, other: best === lo ? hi : lo, rounded, limit };
}

/**
 * Extremes of incoming rate over receiver rate for the two directions of a link.
 * @param {number} err  divider error of this device (signed fraction)
 * @param {number} t1   clock tolerance of this device (fraction, 0 ≤ t1 < 1)
 * @param {number} t2   total error of the other end (fraction, 0 ≤ t2 < 1)
 * @returns {{rx: {min, max}, tx: {min, max}}} rx: this device receives; tx: the other end receives
 */
export function linkRatios(err, t1 = 0, t2 = 0) {
  const own = 1 + err;
  return {
    rx: { min: (1 - t2) / (own * (1 + t1)), max: (1 + t2) / (own * (1 - t1)) },
    tx: { min: (own * (1 - t1)) / (1 + t2), max: (own * (1 + t1)) / (1 - t2) },
  };
}

/** A range of ratios against the limits of the receiver; `margin` is the distance to the nearer limit, negative outside. */
function judge(range, lim) {
  const marginSlow = range.min - lim.slow;
  const marginFast = lim.fast - range.max;
  const slowOk = marginSlow >= -EXACT;
  const fastOk = marginFast >= -EXACT;
  return { min: range.min, max: range.max, slowOk, fastOk, ok: slowOk && fastOk, marginSlow, marginFast, margin: Math.min(marginSlow, marginFast) };
}

/**
 * The standard baud rates with this clock and divider: one row per rate of
 * STANDARD_RATES, { baud, m, div, actual, err, highlight, limit }. `limit` marks
 * a rate the divider cannot make ('high': above f_clk/S, 'low': below the rate
 * of the largest divider); the row then holds the nearest rate, that of the
 * divider at its limit. The numbers are null only when they overflow.
 */
export function standardRates({ fclkHz, s = 16, k = 1, nmax = null }) {
  return STANDARD_RATES.map((baud) => {
    const d = bestDivider({ fclkHz, baud, s, k, nmax });
    if (!d.ok) return { baud, m: null, div: null, actual: null, err: null, highlight: false, limit: null };
    return { baud, m: d.m, div: d.div, actual: d.actual, err: d.err, highlight: Math.abs(d.err) < HIGHLIGHT_ERR, limit: d.limit };
  });
}

/** True when every number in a (nested) result is finite; null marks "not applicable". */
function allFinite(x) {
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.values(x).every(allFinite);
  return true;
}

/**
 * The calculator.
 * @param {object} p
 * @param {number} p.fclkHz            clock frequency of the baud rate generator (Hz)
 * @param {number} p.baud              target baud rate (bit/s)
 * @param {16|8} [p.s]                 samples per bit, default 16
 * @param {1|8|16|32|64} [p.k]         divider steps per unit, default 1 (integer divider)
 * @param {number} [p.nmax]            largest DIV; left out: no limit
 * @param {5|6|7|8|9} [p.dataBits]     default 8
 * @param {'none'|'even'|'odd'} [p.parity]  default 'none'
 * @param {number} [p.tol]             clock tolerance of this device as a fraction (t1), default 0
 * @param {number} [p.tolOther]        total error of the other end as a fraction (t2), default 0
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys. A target
 *   the clock cannot make is not an error: the divider goes to its limit (`limit`: 'high' or 'low'),
 *   the result is that of the nearest rate, and the warning ua_baudHigh or ua_baudLow says so.
 */
export function uart(p) {
  const fail = (error) => ({ ok: false, errors: [error] });
  if (!p) return fail('ua_positive');
  const s = p.s ?? 16;
  const k = p.k ?? 1;
  const dataBits = p.dataBits ?? 8;
  const parity = p.parity ?? 'none';
  if (!SAMPLES.includes(s) || !DIV_STEPS.includes(k) || !DATA_BITS.includes(dataBits) || !PARITIES.includes(parity)) return fail('ua_option');
  const { fclkHz, baud } = p;
  const nmax = p.nmax ?? null;
  if (!pos(fclkHz, baud) || (nmax !== null && !pos(nmax))) return fail('ua_positive');
  if (nmax !== null && nmax < 1) return fail('ua_nmax');
  const t1 = p.tol ?? 0;
  const t2 = p.tolOther ?? 0;
  if (!nonneg(t1, t2) || t1 >= 1 || t2 >= 1) return fail('ua_tol');

  const set = bestDivider({ fclkHz, baud, s, k, nmax });
  if (!set.ok) return fail(set.error);

  const d = frameBits(dataBits, parity);
  const rx = rxLimits(s, d);
  const ratios = linkRatios(set.err, t1, t2);
  const link = { rx: judge(ratios.rx, rx), tx: judge(ratios.tx, rx) };
  // The datasheet's simple rule for one end: its own error against the recommended maximum.
  const ownWorst = Math.abs(set.err) + t1;
  const warnings = [];
  // The target lies outside what the divider can make: the result is that of the nearest rate.
  if (set.limit === 'high') warnings.push('ua_baudHigh');
  if (set.limit === 'low') warnings.push('ua_baudLow');
  if (!link.rx.ok) warnings.push('ua_rxFail');
  if (!link.tx.ok) warnings.push('ua_txFail');

  const divInt = Math.floor(set.m / k);
  const r = {
    ok: true,
    fclkHz,
    baud,
    s,
    k,
    nmax,
    mMax: set.mMax,
    idealM: set.x,
    ideal: set.x / k,
    m: set.m,
    div: set.div,
    divInt,
    divFrac: set.m - divInt * k, // in steps of 1/k
    reg: k === 1 ? set.m - 1 : null, // "DIV − 1", for UARTs that store the divisor minus one
    actual: set.actual,
    err: set.err,
    bitS: 1 / set.actual,
    other: set.other,
    limit: set.limit, // 'high' / 'low': the target is outside the range and the divider is at that end of it
    roundingDiffers: set.rounded !== set.m,
    maxBaud: set.maxBaud,
    minBaud: set.minBaud,
    highlight: Math.abs(set.err) < HIGHLIGHT_ERR,
    dataBits,
    parity,
    d,
    rx,
    t1,
    t2,
    ownWorst,
    recOk: ownWorst <= rx.rec * (1 + EXACT),
    link,
    mismatch: Math.max(link.rx.max - 1, 1 - link.rx.min, link.tx.max - 1, 1 - link.tx.min),
    table: standardRates({ fclkHz, s, k, nmax }),
    warnings,
  };
  return allFinite(r) ? r : fail('ua_range');
}
