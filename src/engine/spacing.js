// Minimum electrical conductor spacing — IPC-2221, Table 6-1, in two revisions.
// Voltage = DC or AC-peak voltage between the two conductors.
//
// The table has one row per voltage band and one column per conductor
// category. A category says where the conductor is and what covers it; its
// code changed between the revisions (A5 became B5, A6 and A7 swapped, A8 is
// new), so the calculator names a category by what it is ("location") and
// looks the code up per revision.
//
//   revision 'b': IPC-2221B (2012), columns B1–B4, A5–A7. Values checked
//                 against several secondary sources.
//   revision 'c': IPC-2221C (December 2023), columns B1–B5, A6–A8. Values as
//                 transcribed in the source of KiCad's PCB Calculator
//                 (panel_electrical_spacing_ipc2221.cpp); not compared with
//                 the text of the standard.

/** Revisions, the current one first. */
export const REVISIONS = ['c', 'b'];

/** What a category describes, independent of its code. */
export const LOCATIONS = ['inner', 'ext', 'exthi', 'poly', 'conf', 'leadconf', 'lead', 'leadhi'];

// Upper bound of each voltage band (V); the same in both revisions.
const BAND_TO = [15, 30, 50, 100, 150, 170, 250, 300, 500];

const DATA = {
  b: {
    name: 'IPC-2221B',
    // B1 internal · B2 external uncoated to 3050 m · B3 external uncoated above 3050 m ·
    // B4 external, permanent polymer coating · A5 external, conformal coating over the assembly ·
    // A6 component lead/termination, uncoated · A7 component lead/termination, conformal coating.
    columns: [['B1', 'inner'], ['B2', 'ext'], ['B3', 'exthi'], ['B4', 'poly'], ['A5', 'conf'], ['A6', 'lead'], ['A7', 'leadconf']],
    rows: [
      [0.05, 0.1, 0.1, 0.05, 0.13, 0.13, 0.13],
      [0.05, 0.1, 0.1, 0.05, 0.13, 0.25, 0.13],
      [0.1, 0.6, 0.6, 0.13, 0.13, 0.4, 0.13],
      [0.1, 0.6, 1.5, 0.13, 0.13, 0.5, 0.13],
      [0.2, 0.6, 3.2, 0.4, 0.4, 0.8, 0.4],
      [0.2, 1.25, 3.2, 0.4, 0.4, 0.8, 0.4],
      [0.2, 1.25, 6.4, 0.4, 0.4, 0.8, 0.4],
      [0.2, 1.25, 12.5, 0.4, 0.4, 0.8, 0.8],
      [0.25, 2.5, 12.5, 0.8, 0.8, 1.5, 0.8],
    ],
    // Above 500 V: mm per volt over 500 V, added to the 301–500 V row
    // (e.g. B1 at 600 V = 0.25 + 100 × 0.0025 = 0.50 mm).
    perVolt: [0.0025, 0.005, 0.025, 0.00305, 0.00305, 0.00305, 0.00305],
  },
  c: {
    name: 'IPC-2221C',
    // B1 internal · B2 external uncoated to 3050 m · B3 external uncoated above 3050 m or in a vacuum ·
    // B4 external, permanent polymer coating · B5 external, conformal coating ·
    // A6 component lead/termination, conformal coating · A7 component lead/termination, uncoated, to 3050 m ·
    // A8 component lead/termination, uncoated, above 3050 m or in a vacuum.
    columns: [['B1', 'inner'], ['B2', 'ext'], ['B3', 'exthi'], ['B4', 'poly'], ['B5', 'conf'], ['A6', 'leadconf'], ['A7', 'lead'], ['A8', 'leadhi']],
    rows: [
      [0.05, 0.1, 0.1, 0.075, 0.075, 0.13, 0.13, 0.13],
      [0.05, 0.1, 0.1, 0.075, 0.075, 0.13, 0.25, 0.25],
      [0.1, 0.64, 0.64, 0.3, 0.13, 0.13, 0.4, 0.8],
      [0.1, 0.64, 1.5, 0.3, 0.13, 0.13, 0.5, 1],
      [0.2, 0.64, 3.2, 0.8, 0.4, 0.4, 0.8, 1.6],
      [0.2, 1.25, 3.2, 0.8, 0.4, 0.4, 0.8, 1.6],
      [0.2, 1.25, 6.4, 0.8, 0.4, 0.4, 0.8, 1.6],
      [0.2, 1.25, 12.5, 0.8, 0.4, 0.4, 0.8, 1.6],
      [0.25, 2.5, 12.5, 1.6, 0.8, 0.8, 1.5, 3],
    ],
    perVolt: [0.0025, 0.005, 0.025, 0.00305, 0.00305, 0.00305, 0.00305, 0.0061],
  },
};

function dataOf(rev) {
  const d = DATA[rev];
  if (!d) throw new Error(`Unknown revision: ${rev}`);
  return d;
}

/**
 * The table of one revision.
 * @returns {{rev, name, columns: {code, location}[], bands: {from, to, valuesMm}[], perVolt: number[]}}
 */
export function spacingTable(rev = 'c') {
  const d = dataOf(rev);
  return {
    rev,
    name: d.name,
    columns: d.columns.map(([code, location]) => ({ code, location })),
    bands: d.rows.map((valuesMm, i) => ({ from: i === 0 ? 0 : BAND_TO[i - 1], to: BAND_TO[i], valuesMm: [...valuesMm] })),
    perVolt: [...d.perVolt],
  };
}

/** Column index of a location in a revision; −1 when the revision has no such category. */
export function columnOf(rev, location) {
  return dataOf(rev).columns.findIndex(([, loc]) => loc === location);
}

/** Category code (e.g. 'B2') of a location in a revision, or null when the revision has none. */
export function categoryCode(rev, location) {
  const i = columnOf(rev, location);
  return i < 0 ? null : dataOf(rev).columns[i][0];
}

/** Location of a category code in a revision, or null for an unknown code. */
export function locationOf(rev, code) {
  const col = dataOf(rev).columns.find(([c]) => c === code);
  return col ? col[1] : null;
}

function idxOf(rev, location) {
  const idx = columnOf(rev, location);
  if (idx < 0) throw new Error(`No category for ${location} in revision ${rev}`);
  return idx;
}

/**
 * Minimum spacing in mm. Voltages between the integer limits of the printed
 * bands (e.g. 15.5 V) belong to the next band up (conservative reading).
 */
export function minimumSpacingMm(voltage, location, rev = 'c') {
  const d = dataOf(rev);
  const idx = idxOf(rev, location);
  const at500 = d.rows[d.rows.length - 1][idx];
  const v = Math.abs(voltage);
  if (!(v > 0)) return 0;
  // Above 500 V: the 301–500 V value plus the per-volt coefficient for each volt over 500.
  if (v > 500) return at500 + d.perVolt[idx] * (v - 500);
  for (let i = 0; i < BAND_TO.length; i++) if (v <= BAND_TO[i]) return d.rows[i][idx];
  return at500;
}

/** Highest voltage (V) allowed for a given spacing (mm); 0 if below the first row. */
export function maxVoltageForSpacing(spacingMm, location, rev = 'c') {
  const d = dataOf(rev);
  const idx = idxOf(rev, location);
  const at500 = d.rows[d.rows.length - 1][idx];
  if (!(spacingMm > 0)) return 0;
  if (spacingMm > at500) return 500 + (spacingMm - at500) / d.perVolt[idx];
  let vmax = 0;
  for (let i = 0; i < BAND_TO.length; i++) if (d.rows[i][idx] <= spacingMm + 1e-12) vmax = BAND_TO[i];
  return vmax;
}

/** Index of the table row used for `voltage` (−1 above 500 V or ≤ 0). */
export function bandIndex(voltage) {
  const v = Math.abs(voltage);
  if (!(v > 0) || v > 500) return -1;
  return BAND_TO.findIndex((to) => v <= to);
}
