// CAN bit timing (classical CAN). Frequencies in Hz, bit rates in bit/s, times
// in s, the cable delay in s/m, lengths in m; tolerances, errors and the sample
// point are plain fractions (0.0125 = 1.25 %). Segment lengths are whole numbers
// of time quanta.
//
// Bit structure (Bosch, "The Configuration of the CAN Bit Timing"). The
// controller divides its clock f_sys by the baud rate prescaler BRP; one period
// of the divided clock is the time quantum
//     tq = BRP / f_sys
// A bit lasts NBT quanta, 8 … 25 of them, in four segments:
//     NBT = Sync_Seg + Prop_Seg + Phase_Seg1 + Phase_Seg2,   Sync_Seg = 1
//     bit rate = f_sys / (BRP · NBT)
// and it is sampled at the end of Phase_Seg1:
//     sample point = (1 + Prop_Seg + Phase_Seg1) / NBT
// Ranges (the smallest programmable ranges the protocol asks for): Prop_Seg
// 1 … 8, Phase_Seg1 1 … 8, Phase_Seg2 1 … 8 and not shorter than the
// information processing time IPT of the controller (0 … 2 tq, depending on the
// implementation), SJW 1 … 4 and not longer than either phase segment. The
// widest jump is always taken:
//     SJW = min(4, Phase_Seg1, Phase_Seg2)
//
// Segment limits (`seg`). The Bosch paper calls its table of ranges the minimum
// the protocol requires, and says that most implementations are programmed with
// the sum of Prop_Seg and Phase_Seg1 as one number, TSEG1 (four bits of the
// second register byte: 1 … 16 tq). NXP AN1798 says the same: the segments are
// programmed individually or as two values. A controller that is given the sum
// does not know its two parts, so the part the propagation takes may be longer
// than 8 tq:
//   sep  Prop_Seg 1 … 8, Phase_Seg1 1 … 8 (the default: the table of ranges)
//   sum  Prop_Seg 1 … 15, Phase_Seg1 1 … 8, Prop_Seg + Phase_Seg1 ≤ 16
// "sum" is how this tool reads that register layout; it is not a range the
// sources tabulate. Phase_Seg2, SJW, the two conditions below and their limit
// are the same under both. For a bit time that has a split under "sep", "sum"
// allows no larger tolerance: every split with Prop_Seg > 8 has one with
// Prop_Seg = 8 whose phase segments are at least as long. What it adds are the
// bit times whose propagation time needs more than 8 quanta.
//
// Propagation (Bosch; NXP AN1798, equations 8 and 9). While two nodes arbitrate,
// and in the acknowledge slot, a transmitter has to see the bit of the node at
// the far end before it samples: Prop_Seg covers the way there and back.
//     t_prop = 2 · (L · t_cable + t_node)
//     Prop_Seg ≥ ⌈t_prop / tq⌉
// L is the bus length between the two most distant nodes, t_cable the delay of
// the cable per metre and t_node the delay of one node: the transmitter path
// plus the receiver path of its bus interface.
//
// Oscillator tolerance a configuration allows (Bosch, section 4; NXP AN1798,
// equations 10 and 11). df is the relative tolerance of the clock of every
// node; both conditions must hold:
//     I:   df ≤ min(Phase_Seg1, Phase_Seg2) / (2 · (13 · NBT − Phase_Seg2))
//     II:  df ≤ SJW / (20 · NBT)
// II: bit stuffing leaves at most 10 bit times between two edges a node can
// resynchronise on, and what two clocks at opposite ends of the tolerance drift
// apart in that time must not be more than one jump. I: after an error flag the
// 13th bit after the last resynchronisation must still be sampled correctly.
// The Bosch paper names the tolerance of Prop_Seg = 1 with Phase_Seg1 =
// Phase_Seg2 = SJW = 4 (10 quanta), 4/252 = 1.58 %, as the largest possible
// one. The two conditions give more for one split of the 492 there are: 12
// quanta with Prop_Seg = 1 and Phase_Seg1 = Phase_Seg2 = 5 (I: 5/302 = 1.656 %,
// II: 4/240 = 1.667 %). Whether a constraint outside the two conditions stands
// behind the value of the paper cannot be settled from the sources, so it is
// honoured as an upper limit; the price is 0.07 percentage points in that one
// split:
//     df = min(I, II, DF_MAX),   DF_MAX = 4/252
// A configuration whose bit rate is not exactly the target has that much less
// to give (TI SPRAC35):
//     usable tolerance = df − |bit rate error|
//
// Search (TI SPRAC35: there is no formula for the best bit time, so every one
// is tried). For every NBT from 8 to 25:
//     BRP = round(f_sys / (rate · NBT)), kept inside 1 … BRPmax
// then the actual rate and its error, the quanta Prop_Seg needs, and the
// segments, by one of two rules:
//   tol  of all splits of the NBT − 1 quanta inside the ranges, with Prop_Seg
//        long enough, the one with the largest df. Ties: the longest Prop_Seg,
//        then equal phase segments before unequal ones, then the longer
//        Phase_Seg2.
//   sp   a target sample point: Phase_Seg2 = round(NBT · (1 − target)), kept
//        inside max(IPT, 1) … 8 (a half rounds up); the rest before the sample
//        point goes to Prop_Seg as far as it needs it or Phase_Seg1 cannot hold
//        it:  Prop_Seg = max(needed, NBT − 1 − Phase_Seg2 − 8).
// A bit time is of no use when the propagation time does not fit (more quanta
// than Prop_Seg can have, 8 or 15, or no room left for both phase segments),
// when a target sample point would need more than 16 quanta before it, or when
// its bit rate is so far off that no tolerance is left (usable tolerance ≤ 0).
// The others are ranked, and the first is the result:
//   1. a bit rate that is exactly the target before one that is not: a rate
//      offset is paid by every link of the network;
//   2. "sp" only: the sample point closest to the target;
//   3. the largest usable tolerance (Bosch: where several configurations are
//      possible, the one that allows the highest oscillator tolerance);
//   4. the larger NBT.
//
// Registers of controllers with the classic two-byte layout (Bosch, section 7):
//     BTR0 = (SJW − 1) · 64 + (BRP − 1)
//     BTR1 = (Phase_Seg2 − 1) · 16 + (Prop_Seg + Phase_Seg1 − 1)
// They exist for BRP ≤ 64, Prop_Seg + Phase_Seg1 ≤ 16 and Phase_Seg2 ≤ 8.
//
// Not modelled: the data phase of CAN FD, ringing and edge quality on the bus,
// jitter of a PLL clock, different delays per node.
//
// Sources: F. Hartwich, A. Bassemir (Robert Bosch GmbH), "The Configuration of
// the CAN Bit Timing", 6th International CAN Conference, 1999; NXP (Freescale)
// AN1798, "CAN Bit Timing Requirements"; TI SPRAC35, "Calculator for CAN Bit
// Timing Parameters".

/** Time quanta in one bit: 8 … 25. */
export const NBT_MIN = 8;
export const NBT_MAX = 25;
/** Longest Prop_Seg, Phase_Seg1 and Phase_Seg2 (tq); the shortest is 1. */
export const SEG_MAX = 8;
/** Longest resynchronisation jump width (tq). */
export const SJW_MAX = 4;
/** Information processing time of the controller (tq). */
export const IPT_VALUES = [0, 1, 2];
/** How the segments are chosen: the largest oscillator tolerance, or a target sample point. */
export const MODES = ['tol', 'sp'];
/** Delay of a cable in which a signal travels at two thirds of the speed of light (s/m). */
export const CABLE_DELAY = 5e-9;
/** Largest values the classic two-byte register layout holds. */
export const REG_MAX = { brp: 64, tseg1: 16, tseg2: 8 };
/**
 * What the controller is given for the quanta between Sync_Seg and the sample point: 'sep', Prop_Seg and
 * Phase_Seg1 as two numbers of 1 … 8 tq each; 'sum', their sum as one number, TSEG1 = 1 … 16 tq.
 */
export const SEGS = ['sep', 'sum'];
/** Longest Prop_Seg (tq) under each: its own range, or what TSEG1 = 16 leaves next to a Phase_Seg1 of 1 tq. */
export const PROP_MAX = { sep: SEG_MAX, sum: REG_MAX.tseg1 - 1 };
/**
 * Upper limit of the oscillator tolerance: 4 / (2 · (13 · 10 − 4)) = 4/252, the value of Prop_Seg = 1 with
 * Phase_Seg1 = Phase_Seg2 = SJW = 4 at NBT = 10, which the Bosch paper prints as 1.58 % and calls the
 * largest possible oscillator tolerance.
 */
export const DF_MAX = 4 / 252;

/**
 * A deviation below one part in 10⁹ is rounding noise of the arithmetic, not a difference: a
 * quotient that close to a whole number is that number, and a value that close to a limit is on it.
 */
const EXACT = 1e-9;

const finite = (...xs) => xs.every((x) => typeof x === 'number' && Number.isFinite(x));
const pos = (...xs) => xs.every((x) => finite(x) && x > 0);
const nonneg = (...xs) => xs.every((x) => finite(x) && x >= 0);

/** x rounded up to a whole number; a value within the rounding noise of a whole number is that number. */
export function roundUp(x) {
  const whole = Math.round(x);
  return Math.abs(x - whole) <= EXACT * Math.max(1, Math.abs(whole)) ? whole : Math.ceil(x);
}

/** x rounded to the nearest whole number, a half upwards (also a half that rounding noise put just below it). */
const roundHalfUp = (x) => Math.floor(x + 0.5 + EXACT);

/**
 * The time Prop_Seg has to cover.
 * @param {number} lenM    bus length between the two most distant nodes (m)
 * @param {number} tCable  delay of the cable (s/m)
 * @param {number} tNode   delay of one node, transmitter plus receiver path (s)
 * @returns {{tBus: number, tProp: number}} tBus: one way along the cable; tProp = 2 · (tBus + tNode)
 */
export function propagation(lenM, tCable, tNode) {
  const tBus = lenM * tCable;
  return { tBus, tProp: 2 * (tBus + tNode) };
}

/**
 * The oscillator tolerance a set of segments allows.
 * @param {number} nbt  quanta in the bit
 * @param {number} ps1  Phase_Seg1 (tq)
 * @param {number} ps2  Phase_Seg2 (tq)
 * @param {number} [sjw]  resynchronisation jump width; left out: min(4, ps1, ps2)
 * @returns {{df1: number, df2: number, df: number, capped: boolean}} conditions I and II as they are
 *   calculated; df, the smallest of the two and DF_MAX; capped: DF_MAX is what limits
 */
export function tolerance(nbt, ps1, ps2, sjw = Math.min(SJW_MAX, ps1, ps2)) {
  const df1 = Math.min(ps1, ps2) / (2 * (13 * nbt - ps2));
  const df2 = sjw / (20 * nbt);
  const both = Math.min(df1, df2);
  return { df1, df2, df: Math.min(both, DF_MAX), capped: both > DF_MAX };
}

/** One way to divide a bit, with what follows from it. */
function split(nbt, prop, ps1, ps2) {
  const sjw = Math.min(SJW_MAX, ps1, ps2);
  return { prop, ps1, ps2, sjw, tseg1: prop + ps1, sp: (1 + prop + ps1) / nbt, ...tolerance(nbt, ps1, ps2, sjw) };
}

/** Order of the "tol" rule: larger df, then longer Prop_Seg, then equal phase segments, then longer Phase_Seg2. */
function better(a, b) {
  if (a.df !== b.df) return a.df > b.df;
  if (a.prop !== b.prop) return a.prop > b.prop;
  const equalA = a.ps1 === a.ps2;
  if (equalA !== (b.ps1 === b.ps2)) return equalA;
  return a.ps2 > b.ps2;
}

/**
 * Segments for the largest oscillator tolerance.
 * @param {number} nbt   quanta in the bit, 8 … 25
 * @param {number} need  quanta the propagation time takes, ⌈t_prop / tq⌉ (0 for none)
 * @param {0|1|2} [ipt]  information processing time (tq)
 * @param {'sep'|'sum'} [seg]  segment limits
 * @returns {object} { ok: true, prop, ps1, ps2, sjw, tseg1, sp, df1, df2, df, capped, tried } — `tried` is
 *   the number of splits compared — or { ok: false, reason }: 'prop' when Prop_Seg would be longer than
 *   it can be (8 tq, or 15 tq with TSEG1 as one number), 'room' when nothing is left for the two phase
 *   segments.
 */
export function segmentsForTolerance(nbt, need, ipt = 2, seg = 'sep') {
  const propMax = PROP_MAX[seg];
  if (need > propMax) return { ok: false, reason: 'prop' };
  let best = null;
  let tried = 0;
  for (let prop = Math.max(1, need); prop <= propMax; prop++) {
    for (let ps2 = Math.max(1, ipt); ps2 <= SEG_MAX; ps2++) {
      const ps1 = nbt - 1 - prop - ps2;
      if (ps1 < 1 || ps1 > SEG_MAX || prop + ps1 > REG_MAX.tseg1) continue;
      tried++;
      const s = split(nbt, prop, ps1, ps2);
      if (!best || better(s, best)) best = s;
    }
  }
  return best ? { ok: true, ...best, tried } : { ok: false, reason: 'room' };
}

/**
 * Segments for a target sample point.
 * @param {number} nbt     quanta in the bit, 8 … 25
 * @param {number} need    quanta the propagation time takes
 * @param {0|1|2} ipt      information processing time (tq)
 * @param {number} target  sample point as a fraction of the bit, 0 < target ≤ 1
 * @param {'sep'|'sum'} [seg]  segment limits
 * @returns {object} as segmentsForTolerance, with `ps2Ideal` = NBT · (1 − target) before rounding and
 *   without `tried`; { ok: false, reason } with 'prop', 'room' (no quantum left for Phase_Seg1) or
 *   'span' (Prop_Seg + Phase_Seg1 would be longer than 16 tq; `tseg1` says how long).
 */
export function segmentsForSample(nbt, need, ipt, target, seg = 'sep') {
  const ps2Ideal = nbt * (1 - target);
  const ps2 = Math.min(Math.max(roundHalfUp(ps2Ideal), Math.max(1, ipt)), SEG_MAX);
  const tseg1 = nbt - 1 - ps2;
  if (need > PROP_MAX[seg]) return { ok: false, reason: 'prop' };
  // 16 quanta are the most under either limit: two segments of 8, or the one number TSEG1.
  if (tseg1 > REG_MAX.tseg1) return { ok: false, reason: 'span', tseg1 };
  // What Phase_Seg1 cannot hold goes to Prop_Seg: with separate fields that is 8 tq at most, as it needs no more than 8.
  const prop = Math.max(1, need, tseg1 - SEG_MAX);
  const ps1 = tseg1 - prop;
  if (ps1 < 1) return { ok: false, reason: 'room' };
  return { ok: true, ...split(nbt, prop, ps1, ps2), ps2Ideal };
}

/**
 * The two bytes of the classic register layout, or null when a value does not fit into it.
 * @returns {{btr0: number, btr1: number} | null}
 */
export function registers({ brp, sjw, prop, ps1, ps2 }) {
  if (![brp, sjw, prop, ps1, ps2].every((x) => Number.isInteger(x) && x >= 1)) return null;
  if (brp > REG_MAX.brp || sjw > SJW_MAX || prop + ps1 > REG_MAX.tseg1 || ps2 > REG_MAX.tseg2) return null;
  return { btr0: (sjw - 1) * 64 + (brp - 1), btr1: (ps2 - 1) * 16 + (prop + ps1 - 1) };
}

/** One bit time: its prescaler, its rate, and the segments chosen for it. */
function configuration(p, nbt, mode) {
  const { fHz, rate, tProp, ipt, brpMax, seg } = p;
  const ideal = fHz / (rate * nbt); // the prescaler that would give the rate exactly
  const whole = Math.round(ideal);
  const brp = Math.min(Math.max(whole, 1), brpMax);
  const tq = brp / fHz;
  const actual = fHz / (brp * nbt);
  // A prescaler that is a whole number but for rounding noise gives the rate without error.
  const exact = brp === whole && Math.abs(ideal - whole) <= EXACT * whole;
  const row = {
    nbt, ideal, brp, brpLimit: whole < 1 ? 'low' : whole > brpMax ? 'high' : null, tq, tBit: nbt * tq, actual, err: exact ? 0 : actual / rate - 1, exact,
    quanta: tProp / tq, need: roundUp(tProp / tq),
    valid: false, reason: null,
    prop: null, ps1: null, ps2: null, sjw: null, tseg1: null, sp: null, df1: null, df2: null, df: null, capped: null, usable: null, win1: null, win2: null,
    tried: null, ps2Ideal: null,
  };
  // A prescaler below 1 does not exist: the clock has fewer than NBT/2 periods in a bit.
  if (row.brpLimit === 'low') return { ...row, reason: 'brpLow' };
  // A rate as far off as the largest tolerance there is, or further, is of no use, whatever the segments.
  const offRate = row.brpLimit === 'high' ? 'brpHigh' : 'rate';
  if (!(Math.abs(row.err) < DF_MAX)) return { ...row, reason: offRate };
  const s = mode === 'sp' ? segmentsForSample(nbt, row.need, ipt, p.sp, seg) : segmentsForTolerance(nbt, row.need, ipt, seg);
  if (!s.ok) return { ...row, reason: s.reason, tseg1: s.tseg1 ?? null };
  const usable = s.df - Math.abs(row.err);
  const full = {
    ...row, ...s, usable,
    // The time the two conditions look at: what the clock has to hold its tolerance over.
    win1: (13 * nbt - s.ps2) * tq, win2: 10 * nbt * tq,
  };
  delete full.ok; // that the segments were found; whether the bit time is of use is `valid`
  // … and so is one that takes all the tolerance these segments allow.
  if (!(usable > 0)) return { ...full, reason: offRate };
  return { ...full, valid: true };
}

/** Every bit time from 8 to 25 quanta, in that order. */
function search(p, mode) {
  const rows = [];
  for (let nbt = NBT_MIN; nbt <= NBT_MAX; nbt++) rows.push(configuration(p, nbt, mode));
  return rows;
}

/** A difference between two sample points or two tolerances (both fractions of 1) below this is none. */
const SAME = 1e-12;

/**
 * The valid configurations of a list, best first: an exact bit rate before one that is not; with a
 * target sample point (mode 'sp') the sample point closest to it; then the larger usable tolerance;
 * then the larger NBT.
 * @param {object[]} rows  entries with { valid, exact, sp, usable, nbt }
 * @param {'tol'|'sp'} [mode]
 * @param {number} [target]  target sample point as a fraction (mode 'sp')
 */
export function ranking(rows, mode = 'tol', target = null) {
  // Distances that differ by rounding noise only are the same distance: they are compared in steps of SAME.
  const off = (x) => (mode === 'sp' ? Math.round(Math.abs(x.sp - target) / SAME) : 0);
  return rows.filter((x) => x.valid)
    .sort((a, b) => (Number(b.exact) - Number(a.exact)) || (off(a) - off(b)) || (b.usable - a.usable) || (b.nbt - a.nbt));
}

/**
 * Whether configuration a comes strictly before b by what the ranking of the mode values, and by which
 * of its rules: 'exact' (the bit rate), 'sp' (the distance to the target sample point) or 'tol' (the
 * usable tolerance). The larger NBT only breaks ties and does not count. null: a is not ahead.
 */
function ahead(a, b, mode, target) {
  if (a.exact !== b.exact) return a.exact ? 'exact' : null;
  if (mode === 'sp') {
    const closer = Math.abs(b.sp - target) - Math.abs(a.sp - target);
    if (Math.abs(closer) > SAME) return closer > 0 ? 'sp' : null;
  }
  return a.usable - b.usable > SAME ? 'tol' : null;
}

/** Why no bit time is of use. */
function whyNone(p, rows) {
  // Bit times whose rate would do: a prescaler exists and the error is below what any configuration allows.
  const rateOk = rows.filter((x) => x.brpLimit !== 'low' && Math.abs(x.err) < DF_MAX);
  if (!rateOk.length) {
    if (p.fHz < NBT_MIN * p.rate * (1 - EXACT)) return 'clock'; // fewer than 8 clock periods in a bit
    if (rows.every((x) => x.brpLimit === 'high')) return 'brp'; // even 25 quanta need a prescaler above the largest one
    return 'rate'; // f_sys / rate is not close enough to a product BRP · NBT
  }
  // The rate can be made. With a target sample point, the target may be what stands in the way.
  if (p.mode === 'sp' && search(p, 'tol').some((x) => x.valid)) return 'sp';
  // Otherwise the propagation time does not fit; or every rate that can be made takes all the tolerance of its segments.
  return rateOk.some((x) => x.reason !== 'rate' && x.reason !== 'brpHigh') ? 'prop' : 'rate';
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
 * @param {number} p.fHz        clock that feeds the baud rate prescaler, f_sys (Hz)
 * @param {number} p.rate       target bit rate (bit/s)
 * @param {number} [p.lenM]     bus length between the two most distant nodes (m), default 0
 * @param {number} [p.tCable]   delay of the cable (s/m), default 5 ns/m
 * @param {number} [p.tNode]    delay of one node, transmitter plus receiver path (s), default 0
 * @param {0|1|2} [p.ipt]       information processing time of the controller (tq), default 2
 * @param {number} [p.brpMax]   largest prescaler, a whole number, default 64
 * @param {'sep'|'sum'} [p.seg] segment limits: Prop_Seg and Phase_Seg1 up to 8 tq each (default), or
 *   their sum TSEG1 up to 16 tq with a Prop_Seg of up to 15 tq
 * @param {'tol'|'sp'} [p.mode] rule for the segments, default 'tol'
 * @param {number} [p.sp]       target sample point as a fraction (mode 'sp'), 0 < sp ≤ 1
 * @param {number} [p.tol]      tolerance of this node's clock as a fraction; left out: not checked
 * @returns {{ok: false, errors: string[]} | object} errors and warnings are message keys.
 *   rows: one entry per NBT from 8 to 25, { nbt, ideal, brp, brpLimit, tq, tBit, actual, err, exact,
 *   quanta, need, valid, reason, prop, ps1, ps2, sjw, tseg1, sp, df1, df2, df, capped, usable, win1, win2,
 *   tried, ps2Ideal }. `reason` of an entry that is not valid: 'brpLow', 'brpHigh', 'rate', 'prop', 'room'
 *   or 'span'; what could not be calculated is null. ranked: the valid entries, best first; best: the
 *   first of them, or null with `none` saying why there is none ('clock', 'brp', 'rate', 'prop', 'sp').
 *   Inputs that are numbers but allow no configuration are not an error: ok stays true.
 *   Further: tBus, tProp, tBit (1 / rate) and propShare = tProp / tBit, with `long` when that is above
 *   one half; nearest: the entry whose rate is closest to the target; exactAny: some entry is exact
 *   (the result is exact whenever a valid entry is); spMiss: the result misses the target sample
 *   point by more than the rounding of Phase_Seg2 (mode 'sp'); reg: { btr0, btr1 } or null; tolOk: tol
 *   against the usable tolerance, null without a tolerance or a configuration.
 *   With seg 'sep' the same inputs are also worked out under 'sum'. alt: the result there (an entry as
 *   in rows) when it is worth telling, else null; altOnly: there is no configuration here but one
 *   there; altBetter: both exist and the one there comes strictly before this one in the ranking of the
 *   mode; altWhy: 'only', or the rule that puts it ahead: 'exact', 'sp' or 'tol'.
 */
export function canbit(p) {
  const fail = (error) => ({ ok: false, errors: [error] });
  if (!p) return fail('cn_positive');
  const mode = p.mode ?? 'tol';
  const ipt = p.ipt ?? 2;
  const seg = p.seg ?? 'sep';
  if (!MODES.includes(mode) || !IPT_VALUES.includes(ipt) || !SEGS.includes(seg)) return fail('cn_option');
  const { fHz, rate } = p;
  if (!pos(fHz, rate)) return fail('cn_positive');
  const brpMax = p.brpMax ?? REG_MAX.brp;
  if (!Number.isInteger(brpMax) || brpMax < 1) return fail('cn_brpmax');
  const lenM = p.lenM ?? 0;
  const tCable = p.tCable ?? CABLE_DELAY;
  const tNode = p.tNode ?? 0;
  if (!nonneg(lenM, tCable, tNode)) return fail('cn_delay');
  const sp = mode === 'sp' ? p.sp : null;
  if (mode === 'sp' && !(finite(sp) && sp > 0 && sp <= 1)) return fail('cn_sp');
  const tol = p.tol ?? null;
  if (tol !== null && (!nonneg(tol) || tol >= 1)) return fail('cn_tol');

  const { tBus, tProp } = propagation(lenM, tCable, tNode);
  const tBit = 1 / rate;
  const q = { fHz, rate, tProp, ipt, brpMax, mode, sp, seg };
  if (!finite(tProp, tBit, fHz / rate, tProp * fHz)) return fail('cn_range');
  const rows = search(q, mode);
  const ranked = ranking(rows, mode, sp);
  const best = ranked[0] ?? null;
  const none = best ? null : whyNone(q, rows);

  // With separate fields: what a controller that is given TSEG1 as one number could do with the same inputs.
  // It is told when it is the only configuration, or one the ranking puts strictly before the result.
  let alt = null;
  let altWhy = null;
  if (seg === 'sep') {
    const other = ranking(search({ ...q, seg: 'sum' }, mode), mode, sp)[0] ?? null;
    altWhy = !other ? null : best ? ahead(other, best, mode, sp) : 'only';
    if (altWhy) alt = other;
  }

  // The rate closest to the target among the bit times a prescaler exists for.
  const nearest = rows.filter((x) => x.brpLimit !== 'low').reduce((a, x) => (!a || Math.abs(x.err) < Math.abs(a.err) ? x : a), null);
  const exactAny = rows.some((x) => x.exact);
  // "sp": rounding Phase_Seg2 to whole quanta moves the sample point by half a quantum at most. A result
  // further from the target than that has a Phase_Seg2 at the end of its range.
  const spMiss = mode === 'sp' && !!best && Math.abs(best.sp - sp) > 0.5 / best.nbt + EXACT;

  const warnings = [];
  // TI SPRAC35: a propagation time above half the bit time means a bus too long for the bit rate.
  const long = tProp > 0.5 * tBit * (1 + EXACT);
  if (long && none !== 'prop') warnings.push('cn_long');
  // TI SPRAC35: the clock cannot make the bit rate exactly. Rarer: it can, but no bit time that does is valid.
  if (best && !best.exact) warnings.push(exactAny ? 'cn_inexact' : 'cn_noExact');
  if (spMiss) warnings.push('cn_spOff');
  // NXP AN1798: with Phase_Seg1 = 1 only one sample per bit can be taken.
  if (best && best.ps1 === 1) warnings.push('cn_ps1');
  // The clock of this node against what the configuration allows; a limit met exactly still passes.
  const tolOk = best && tol !== null ? tol <= best.usable * (1 + EXACT) : null;
  if (tolOk === false) warnings.push('cn_tolHigh');

  const r = {
    ok: true,
    fHz, rate, lenM, tCable, tNode, ipt, brpMax, seg, mode, sp, tol,
    tBus, tProp, tBit,
    propShare: tProp / tBit,
    long,
    rows, ranked, best, none,
    nearest, exactAny, spMiss,
    alt, altOnly: altWhy === 'only', altBetter: !!alt && altWhy !== 'only', altWhy,
    reg: best ? registers(best) : null,
    tolOk,
    warnings,
  };
  return allFinite(r) ? r : fail('cn_range');
}
