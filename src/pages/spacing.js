import { REVISIONS, LOCATIONS, spacingTable, columnOf, categoryCode, locationOf, minimumSpacingMm, maxVoltageForSpacing, bandIndex } from '../engine/spacing.js';
import { toMm, fromMm } from '../engine/units.js';
import { hero, block, steps, messages, rows, invalid } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fixed, fmt, esc } from '../ui/format.js';
import { t } from '../i18n.js';
import { isImperial } from '../prefs.js';
import { svg, rect, path, text, dimH } from '../ui/svg.js';
import { fabCheck } from '../ui/fabcheck.js';

const strings = {
  tr: {
    sp_modeSpacing: 'Gerilim → min. aralık',
    sp_modeVoltage: 'Aralık → izin verilen gerilim',
    sp_voltage: 'İletkenler arası gerilim',
    sp_voltageHint: 'DC veya AC tepe değeri (230 V AC ≈ 325 V tepe)',
    sp_voltageInfo: 'IPC-2221 tablo değerleri iletkenler arasındaki DC ya da AC tepe gerilimine göre verilir. Şebeke gerilimi için RMS değil tepe değeri girin; geçici aşırı gerilimleri de hesaba katın.',
    sp_spacing: 'Mevcut iletken aralığı',
    sp_rev: 'Standart revizyonu',
    sp_revC: 'IPC-2221C (2023)',
    sp_revB: 'IPC-2221B (2012)',
    sp_revInfo: 'IPC-2221C Aralık 2023’te yayımlandı ve tabloyu değiştirdi: polimer kaplı dış iletkenlerin (B4) değerleri büyüdü, konformal kaplamalı iletkenler B5 oldu, bacak kategorileri yeniden numaralandı ve 3050 m üzerindeki kaplamasız bacaklar için A8 eklendi. Sözleşmeniz ya da üretim çiziminiz hangi revizyonu anıyorsa onu seçin.',
    sp_category: 'Kategori',
    sp_categoryInfo: 'B: çıplak kart (montaj öncesi) iletkenleri; A: montajlı kart üzerindeki bileşen bacakları/terminalleri. Kaplamalı kategoriler, kaplamanın aralığı tamamen örttüğünü varsayar. Bazı kodlar revizyonla değişti; listede önce IPC-2221C kodu, ayraç içinde IPC-2221B kodu yazılıdır. IPC-2221C, 3050 m üzeri kategorilere vakumu da katar.',
    sp_optInner: 'B1 — İç katman iletkenleri',
    sp_optExt: 'B2 — Dış, kaplamasız, deniz seviyesi – 3050 m',
    sp_optExthi: 'B3 — Dış, kaplamasız, 3050 m üzeri',
    sp_optPoly: 'B4 — Dış, kalıcı polimer kaplamalı',
    sp_optConf: 'B5 (2221B’de A5) — Dış, konformal kaplamalı',
    sp_optLeadconf: 'A6 (2221B’de A7) — Bileşen bacağı/terminali, konformal kaplamalı',
    sp_optLead: 'A7 (2221B’de A6) — Bileşen bacağı/terminali, kaplamasız, 3050 m’ye kadar',
    sp_optLeadhi: 'A8 (yalnız 2221C) — Bileşen bacağı/terminali, kaplamasız, 3050 m üzeri',
    sp_locInner: 'İç katman iletkenleri',
    sp_locExt: 'Dış, kaplamasız, deniz seviyesi – 3050 m',
    sp_locExthi: 'Dış, kaplamasız, 3050 m üzeri',
    sp_locPoly: 'Dış, kalıcı polimer kaplamalı',
    sp_locConf: 'Dış, konformal kaplamalı',
    sp_locLeadconf: 'Bileşen bacağı/terminali, konformal kaplamalı',
    sp_locLead: 'Bileşen bacağı/terminali, kaplamasız, 3050 m’ye kadar',
    sp_locLeadhi: 'Bileşen bacağı/terminali, kaplamasız, 3050 m üzeri',
    sp_minSpacing: 'Minimum aralık',
    sp_maxVoltage: 'İzin verilen en yüksek gerilim',
    sp_tableTitle: 'IPC-2221 Tablo 6-1 (mm)',
    sp_band: 'Gerilim (V)',
    sp_perVolt: '> 500 V (mm/V)',
    sp_usedRow: 'Kullanılan satır',
    sp_otherRev: 'Öteki revizyonda aynı kategori',
    sp_otherNone: 'bu kategori yok',
    sp_rowOver500: '> 500 V doğrusal kural',
    sp_nextRow: 'Bir üst satır',
    sp_firstRow: 'Tablonun ilk satırı',
    sp_d500: '301–500 V satırındaki tablo değeri',
    sp_coef: 'Kategorinin 500 V üzeri katsayısı (tablonun son satırı, mm/V)',
    sp_stepLookup: 'Hesaplanmaz, tablodan okunur: gerilimi içeren satır ile kategori sütununun kesiştiği değer.',
    sp_stepSearch: 'Formülle değil, tabloda aranarak bulunur: bu kategoride tablo değeri mevcut aralığı aşmayan en yüksek gerilimli satır.',
    sp_dgLead: 'bileşen bacağı',
    sp_dgPolymer: 'kalıcı polimer kaplama',
    sp_dgConformal: 'konformal kaplama',
    sp_dgInternal: 'iç katman (laminat içinde)',
    sp_dgAltitude: '3050 m üzeri: seyrek hava',
    sp_dgBetween: 'iletkenler arasında',
    sp_noteC: '500 V üzerinde aralık = 301–500 V satırındaki değer + kategori katsayısı (mm/V) × (V − 500); ör. B1, 600 V: 0,25 + 100 × 0,0025 = 0,50 mm. Standart, tablo sınırları arasında kalan gerilimler (ör. 15,5 V) için kural vermez; güvenli tarafta kalmak için bir üst satır kullanılır. Değerler IPC-2221C (Aralık 2023) tablosundandır: KiCad PCB Calculator’ın kaynak kodundaki aktarımdan alınmış, standardın kendi metniyle karşılaştırılmamıştır.',
    sp_noteB: '500 V üzerinde aralık = 301–500 V satırındaki değer + kategori katsayısı (mm/V) × (V − 500); ör. B1, 600 V: 0,25 + 100 × 0,0025 = 0,50 mm. Standart, tablo sınırları arasında kalan gerilimler (ör. 15,5 V) için kural vermez; güvenli tarafta kalmak için bir üst satır kullanılır. Değerler IPC-2221B (2012) tablosundandır ve ikincil kaynaklardan doğrulanmıştır; standardın kendi metniyle karşılaştırılmamıştır.',
    warn_spacingCoating: 'Konformal kaplamalı kategoriler, kaplamanın iletkenlerin tamamını örttüğünü ve kusursuz uygulandığını varsayar.',
    warn_spacingRevB: 'IPC-2221B eski revizyondur; güncel tablo IPC-2221C’dir. Kaplamalı kategorilerde iki revizyonun değerleri farklıdır; aşağıdaki satır öteki revizyonun değerini gösterir.',
    warn_spacingMains: 'IPC-2221 Tablo 6-1 fonksiyonel yalıtım içindir. Şebeke bağlantılı ve dokunulabilir devrelerde güvenlik için IEC 62368-1 / IEC 60664-1 creepage ve clearance değerleri esas alınmalıdır; bunlar genellikle çok daha büyüktür.',
    warn_spacingBelowTable: 'Bu aralık tablonun ilk satırındaki değerin altında; bu kategori için yetersiz.',
    err_spacingNoCat: 'IPC-2221B’de 3050 m üzerindeki kaplamasız bacaklar için ayrı bir kategori yoktur; A8, IPC-2221C ile geldi. Revizyonu IPC-2221C yapın ya da başka bir kategori seçin.',
  },
  en: {
    sp_modeSpacing: 'Voltage → min. spacing',
    sp_modeVoltage: 'Spacing → allowed voltage',
    sp_voltage: 'Voltage between conductors',
    sp_voltageHint: 'DC or AC peak (230 V AC ≈ 325 V peak)',
    sp_voltageInfo: 'IPC-2221 values are given for the DC or AC-peak voltage between conductors. For mains enter the peak, not RMS, and consider transient overvoltages.',
    sp_spacing: 'Available conductor spacing',
    sp_rev: 'Revision of the standard',
    sp_revC: 'IPC-2221C (2023)',
    sp_revB: 'IPC-2221B (2012)',
    sp_revInfo: 'IPC-2221C was published in December 2023 and revised the table: the values for polymer-coated external conductors (B4) grew, conformally coated conductors became B5, the lead categories were renumbered and A8 was added for uncoated leads above 3050 m. Select the revision your contract or fabrication drawing refers to.',
    sp_category: 'Category',
    sp_categoryInfo: 'B: bare-board conductors; A: component leads/terminations on the assembly. Coated categories assume the coating fully covers the gap. Some codes changed with the revision; the list gives the IPC-2221C code first and the IPC-2221B code in brackets. IPC-2221C extends the categories above 3050 m to a vacuum.',
    sp_optInner: 'B1 — Internal conductors',
    sp_optExt: 'B2 — External, uncoated, sea level to 3050 m',
    sp_optExthi: 'B3 — External, uncoated, over 3050 m',
    sp_optPoly: 'B4 — External, permanent polymer coating',
    sp_optConf: 'B5 (A5 in 2221B) — External, conformal coating',
    sp_optLeadconf: 'A6 (A7 in 2221B) — Component lead/termination, conformal coating',
    sp_optLead: 'A7 (A6 in 2221B) — Component lead/termination, uncoated, up to 3050 m',
    sp_optLeadhi: 'A8 (2221C only) — Component lead/termination, uncoated, over 3050 m',
    sp_locInner: 'Internal conductors',
    sp_locExt: 'External, uncoated, sea level to 3050 m',
    sp_locExthi: 'External, uncoated, over 3050 m',
    sp_locPoly: 'External, permanent polymer coating',
    sp_locConf: 'External, conformal coating',
    sp_locLeadconf: 'Component lead/termination, conformal coating',
    sp_locLead: 'Component lead/termination, uncoated, up to 3050 m',
    sp_locLeadhi: 'Component lead/termination, uncoated, over 3050 m',
    sp_minSpacing: 'Minimum spacing',
    sp_maxVoltage: 'Highest allowed voltage',
    sp_tableTitle: 'IPC-2221 Table 6-1 (mm)',
    sp_band: 'Voltage (V)',
    sp_perVolt: '> 500 V (mm/V)',
    sp_usedRow: 'Row used',
    sp_otherRev: 'Same category in the other revision',
    sp_otherNone: 'no such category',
    sp_rowOver500: '> 500 V linear rule',
    sp_nextRow: 'Next row up',
    sp_firstRow: 'First row of the table',
    sp_d500: 'Table value of the 301–500 V row',
    sp_coef: 'Coefficient of the category above 500 V (last table row, mm/V)',
    sp_stepLookup: 'Read from the table, not calculated: the row whose range contains the voltage, in the column of the category.',
    sp_stepSearch: 'Found by searching the table, not by a formula: the highest-voltage row of this category whose table value does not exceed the available spacing.',
    sp_dgLead: 'component lead',
    sp_dgPolymer: 'permanent polymer coating',
    sp_dgConformal: 'conformal coating',
    sp_dgInternal: 'internal layer (inside laminate)',
    sp_dgAltitude: 'above 3050 m: thin air',
    sp_dgBetween: 'between conductors',
    sp_noteC: 'Above 500 V, spacing = the 301–500 V value + category coefficient (mm/V) × (V − 500); e.g. B1 at 600 V: 0.25 + 100 × 0.0025 = 0.50 mm. The standard gives no rule for voltages between the printed band limits (e.g. 15.5 V); the next band up is used to stay conservative. Values are those of the IPC-2221C table (December 2023), taken from the transcription in the source code of KiCad’s PCB Calculator and not compared with the text of the standard itself.',
    sp_noteB: 'Above 500 V, spacing = the 301–500 V value + category coefficient (mm/V) × (V − 500); e.g. B1 at 600 V: 0.25 + 100 × 0.0025 = 0.50 mm. The standard gives no rule for voltages between the printed band limits (e.g. 15.5 V); the next band up is used to stay conservative. Values are those of the IPC-2221B table (2012), checked against secondary sources and not compared with the text of the standard itself.',
    warn_spacingCoating: 'The conformally coated categories assume the coating covers all conductors and is applied without defects.',
    warn_spacingRevB: 'IPC-2221B is the earlier revision; the current table is IPC-2221C. The two revisions differ in the coated categories; the row below gives the value of the other revision.',
    warn_spacingMains: 'IPC-2221 Table 6-1 covers functional insulation. For mains-connected or user-accessible circuits, safety creepage and clearance per IEC 62368-1 / IEC 60664-1 apply and are usually much larger.',
    warn_spacingBelowTable: 'This spacing is below the first row of the table; insufficient for this category.',
    err_spacingNoCat: 'IPC-2221B has no separate category for uncoated leads above 3050 m; A8 came with IPC-2221C. Switch the revision to IPC-2221C or select another category.',
  },
};

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const optKey = (loc) => `sp_opt${cap(loc)}`;
const locKey = (loc) => `sp_loc${cap(loc)}`;
const otherOf = (rev) => (rev === 'c' ? 'b' : 'c');
/** "B2 — External, uncoated, …" with the code of the revision. */
const categoryLabel = (rev, loc) => `${categoryCode(rev, loc)} — ${t(locKey(loc))}`;

const REFS = {
  c: ['IPC-2221C, Table 6-1', 'KiCad PCB Calculator: panel_electrical_spacing_ipc2221.cpp (the table values)'],
  b: ['IPC-2221B §6.3, Table 6-1'],
};

function table(tbl, activeRow, activeCol) {
  const head = `<tr><th scope="col">${esc(t('sp_band'))}</th>${tbl.columns.map((c, j) =>
    `<th scope="col"${j === activeCol ? ' class="on-col"' : ''}>${c.code}</th>`).join('')}</tr>`;
  const cell = (x, i, j) => {
    const cls = i === activeRow && j === activeCol ? 'hit' : j === activeCol ? 'on-col' : '';
    return `<td${cls ? ` class="${cls}"` : ''}>${fmt(x)}</td>`;
  };
  const body = tbl.bands.map((b, i) => `
    <tr${i === activeRow ? ' class="on-row"' : ''}>
      <th scope="row">${b.from === 0 ? 0 : b.from + 1}–${b.to}</th>
      ${b.valuesMm.map((x, j) => cell(x, i, j)).join('')}
    </tr>`).join('');
  const over = `<tr${activeRow === -2 ? ' class="on-row"' : ''}><th scope="row">${esc(t('sp_perVolt'))}</th>${tbl.perVolt.map((x, j) => cell(x, activeRow === -2 ? -2 : -9, j)).join('')}</tr>`;
  return `<div class="table-scroll"><table class="grid"><caption>${esc(t(`sp_rev${tbl.rev.toUpperCase()}`))}</caption><thead>${head}</thead><tbody>${body}${over}</tbody></table></div>`;
}

const mmMil = (mm) => (isImperial()
  ? `${fixed(fromMm(mm, 'mil'), 1)} <span class="u">mil</span>`
  : `${fixed(mm, 2)} <span class="u">mm</span>`);
const mmMilSub = (mm) => (isImperial() ? `${fixed(mm, 3)} mm` : `${fixed(fromMm(mm, 'mil'), 1)} mil`);
const rowOf = (tbl, i) => `${tbl.bands[i].from === 0 ? 0 : tbl.bands[i].from + 1}–${tbl.bands[i].to} V`;

/**
 * Calculation steps. Up to 500 V the value is read from Table 6-1 (no formula);
 * above it the linear rule applies. The table and its coefficient are in mm,
 * so the steps use mm (the result is repeated in mil for imperial readers).
 */
function worked(r, v, tbl) {
  const q = (mm) => tx(`${fmt(Number(mm.toFixed(6)), 12)} mm`);
  const V = (x) => tx(`${fmt(x, 4)} V`);
  const mil = (mm) => (isImperial() ? ` = ${tx(`${fixed(fromMm(mm, 'mil'), 1)} mil`)}` : '');
  const { bands } = tbl;
  const last = bands.length - 1;
  const d500 = bands[last].valuesMm[r.col];
  const c = tx(`${fmt(tbl.perVolt[r.col])} mm/V`);
  const cell = (i) => `d_{tab}(${tx(rowOf(tbl, i))}, ${tx(r.code)})`;
  const at500 = { label: 'sp_d500', sym: `d_{500} = ${cell(last)}`, res: q(d500) };
  const linear = r.band === -2;
  let list;
  if (r.mode === 'voltage') {
    const d = q(r.dMm);
    if (linear) {
      list = [at500, { label: 'sp_maxVoltage', sym: 'V_{max} = \\text{500 V} + \\frac{d − d_{500}}{c}',
        num: `${V(500)} + \\frac{${d} − ${q(d500)}}{${c}}`, res: V(r.vmax) }];
    } else if (r.band < 0) {
      // Below the first row: nothing in the table is allowed.
      list = [
        { label: 'sp_firstRow', sym: cell(0), res: `${q(bands[0].valuesMm[r.col])} > ${d}` },
        { label: 'sp_maxVoltage', sym: 'V_{max}', res: V(0), note: 'sp_stepSearch' },
      ];
    } else {
      list = [
        { label: 'sp_usedRow', sym: cell(r.band), res: `${q(bands[r.band].valuesMm[r.col])} ≤ ${d}` },
        r.band < last && { label: 'sp_nextRow', sym: cell(r.band + 1), res: `${q(bands[r.band + 1].valuesMm[r.col])} > ${d}` },
        { label: 'sp_maxVoltage', sym: 'V_{max}', res: V(r.vmax), note: 'sp_stepSearch' },
      ];
    }
  } else if (linear) {
    list = [at500, { label: 'sp_minSpacing', sym: 'd = d_{500} + c \\cdot (V − \\text{500 V})',
      num: `${q(d500)} + ${c} \\cdot (${V(Math.abs(v.V))} − ${V(500)})`, res: q(r.mm) + mil(r.mm) }];
  } else {
    const b = bands[r.band];
    list = [
      { label: 'sp_usedRow', sym: `${V(b.from)} < V = ${V(Math.abs(v.V))} ≤ ${V(b.to)}` },
      { label: 'sp_minSpacing', sym: `d = ${cell(r.band)}`, res: q(r.mm) + mil(r.mm), note: 'sp_stepLookup' },
    ];
  }
  return steps(list, { note: r.rev === 'b' ? 'sp_noteB' : 'sp_noteC', refs: REFS[r.rev],
    where: [r.mode === 'voltage' ? ['d', 'sp_spacing', 'd'] : ['V', 'sp_voltage', 'V'], ['d_{tab}', 'sp_tableTitle'], linear && ['c', 'sp_coef']] });
}

/**
 * Live cross-section: what the category means physically, and the spacing
 * between two conductors at the voltage. The gap grows on a log scale so a
 * larger voltage visibly needs more room (not to scale).
 */
function diagram(v, u, r) {
  const loc = v.loc;
  const solved = r && r.ok !== false;
  const mm = solved ? (r.mode === 'voltage' ? r.dMm : r.mm) : NaN;
  const volts = solved ? (r.mode === 'voltage' ? r.vmax : Math.abs(v.V)) : NaN;
  const gap = Number.isFinite(mm) && mm > 0 ? Math.max(36, Math.min(220, 70 + 55 * Math.log10(mm / 0.1))) : 90;
  const cx = 220;
  const x1 = cx - gap / 2;
  const x2 = cx + gap / 2;
  const internal = loc === 'inner';
  const lead = loc === 'lead' || loc === 'leadconf' || loc === 'leadhi';
  const coated = loc === 'poly' || loc === 'conf' || loc === 'leadconf';
  const high = loc === 'exthi' || loc === 'leadhi';
  const surf = internal ? 110 : 112; // conductor bottom y
  const cH = 12;
  let body = '';
  // 1) Board
  body += internal
    ? rect(30, 70, 380, 90, 'diel') + rect(30, 66, 380, 4, 'cu') + rect(30, 160, 380, 4, 'cu')
    : rect(30, 112, 380, 56, 'diel') + text(40, 160, 'FR-4', { cls: 'lbl', anchor: 'start' });
  // 2) Component bodies and leads
  if (lead) {
    body += rect(x1 - 92, surf - 58, 56, 26, 'soft', ' rx="3"') + rect(x2 + 36, surf - 58, 56, 26, 'soft', ' rx="3"')
      + path(`M${x1 - 36},${surf - 45}H${x1 - 22}V${surf - cH}H${x1 - 4}`, 'wire') + path(`M${x2 + 36},${surf - 45}H${x2 + 22}V${surf - cH}H${x2 + 4}`, 'wire')
      + text(x1 - 64, surf - 41, 'IC', { cls: 'lbl' }) + text(x2 + 64, surf - 41, 'IC', { cls: 'lbl' });
  }
  // 3) Coating over the conductors
  if (coated) {
    const top = lead ? surf - 66 : surf - cH - 9;
    body += path(`M30,${surf}V${top + 8}Q30,${top} 38,${top}H402Q410,${top} 410,${top + 8}V${surf}Z`, 'zone');
  }
  // 4) Conductors (traces or pads)
  body += rect(x1 - 70, surf - cH, 70, cH, 'cu') + rect(x2, surf - cH, 70, cH, 'cu');
  // 5) Labels
  if (coated) body += text(404, (lead ? surf - 72 : surf - cH - 14), t(loc === 'poly' ? 'sp_dgPolymer' : 'sp_dgConformal'), { cls: 'lbl', anchor: 'end' });
  if (lead) body += text(36, surf - 72, t('sp_dgLead'), { cls: 'lbl', anchor: 'start' });
  if (internal) body += text(404, 84, t('sp_dgInternal'), { cls: 'lbl', anchor: 'end' });
  if (high) body += text(404, 28, t('sp_dgAltitude'), { cls: 'lbl', anchor: 'end' });
  const signY = internal ? surf + 16 : surf + 18;
  body += text(x1 - 35, signY, '+', { cls: 'val', size: 15 }) + text(x2 + 35, signY, '−', { cls: 'val', size: 15 });
  // 6) The spacing
  const dimY = lead ? surf - 26 : surf - cH - (coated ? 22 : 16);
  body += dimH(x1, x2, dimY, Number.isFinite(mm) ? `d ≥ ${isImperial() ? `${fixed(fromMm(mm, 'mil'), 1)} mil` : `${fixed(mm, 2)} mm`}` : 'd', { cls: 'val', extFrom: surf - cH });
  if (Number.isFinite(volts)) body += text(cx, 196, `${fmt(volts, 4)} V ${t('sp_dgBetween')}`, { cls: 'title' });
  return svg(440, 205, body, solved ? categoryLabel(r.rev, loc) : t(optKey(loc)), { wide: true });
}

export default {
  diagram,
  id: 'spacing',
  strings,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'mode', type: 'choice', label: 'mode', default: 'spacing',
          options: [{ value: 'spacing', label: 'sp_modeSpacing' }, { value: 'voltage', label: 'sp_modeVoltage' }] },
        { key: 'rev', type: 'choice', label: 'sp_rev', default: 'c', info: 'sp_revInfo',
          options: REVISIONS.map((x) => ({ value: x, label: `sp_rev${x.toUpperCase()}` })) },
        { key: 'loc', type: 'select', label: 'sp_category', default: 'ext', info: 'sp_categoryInfo',
          options: LOCATIONS.map((x) => ({ value: x, label: optKey(x) })) },
      ],
    },
    {
      title: 'sectionInputs',
      fields: [
        { key: 'V', type: 'number', label: 'sp_voltage', default: 48, units: ['V'], hint: 'sp_voltageHint', info: 'sp_voltageInfo',
          show: (v) => v.mode === 'spacing',
          presets: [3.3, 12, 24, 48, 325, 400].map((x) => ({ label: `${x} V`, value: x })) },
        { key: 'd', type: 'number', label: 'sp_spacing', default: 0.5, units: ['mm', 'mil'], pref: 'length',
          show: (v) => v.mode === 'voltage' },
      ],
    },
  ],

  /**
   * Links and saved calculations made before the revision selector existed name
   * the category by its IPC-2221B code (cat=A5). They keep their meaning: the
   * same category, in the revision they were made with.
   */
  legacy(params) {
    const old = params.get('cat');
    if (old === null) return params;
    params.delete('cat');
    const loc = locationOf('b', old);
    if (loc && !params.has('loc')) params.set('loc', loc);
    if (!params.has('rev')) params.set('rev', 'b');
    return params;
  },

  compute(v, u) {
    const rev = REVISIONS.includes(v.rev) ? v.rev : 'c';
    const col = columnOf(rev, v.loc);
    if (col < 0) return { ok: false, errors: ['spacingNoCat'] };
    const code = categoryCode(rev, v.loc);
    const warnings = [];
    if (rev === 'b') warnings.push('spacingRevB');
    if (v.loc === 'conf' || v.loc === 'leadconf') warnings.push('spacingCoating');
    // The same category in the other revision, for comparison (null when it has none).
    const otherRev = otherOf(rev);
    const otherCode = categoryCode(otherRev, v.loc);
    if (v.mode === 'voltage') {
      const dMm = toMm(v.d, u.d);
      const vmax = maxVoltageForSpacing(dMm, v.loc, rev);
      if (vmax === 0) warnings.push('spacingBelowTable');
      if (vmax > 60) warnings.push('spacingMains');
      const other = { rev: otherRev, code: otherCode, vmax: otherCode ? maxVoltageForSpacing(dMm, v.loc, otherRev) : null };
      return { ok: true, mode: 'voltage', rev, code, col, dMm, vmax, band: vmax > 500 ? -2 : bandIndex(vmax), other, warnings };
    }
    const mm = minimumSpacingMm(v.V, v.loc, rev);
    if (Math.abs(v.V) > 60) warnings.push('spacingMains');
    const b = bandIndex(v.V);
    const other = { rev: otherRev, code: otherCode, mm: otherCode ? minimumSpacingMm(v.V, v.loc, otherRev) : null };
    return { ok: true, mode: 'spacing', rev, code, col, mm, band: b === -1 ? -2 : b, other, warnings };
  },

  render(r, v) {
    if (!r.ok) return invalid(r.errors);
    const tbl = spacingTable(r.rev);
    const label = esc(`${categoryLabel(r.rev, v.loc)} · ${tbl.name}`);
    // band −1: voltage mode with a spacing below the first row (no row applies).
    const rowLabel = r.band === -2 ? t('sp_rowOver500') : r.band < 0 ? '—' : rowOf(tbl, r.band);
    const main = r.mode === 'voltage'
      ? hero('sp_maxVoltage', `${fmt(r.vmax, 4)} <span class="u">V</span>`, label)
      : hero('sp_minSpacing', mmMil(r.mm), `${mmMilSub(r.mm)} · ${label}`);
    const otherName = t(`sp_rev${r.other.rev.toUpperCase()}`);
    const otherValue = r.other.code === null
      ? `${esc(otherName)}: ${esc(t('sp_otherNone'))}`
      : `${esc(otherName)}, ${esc(r.other.code)}: ${r.mode === 'voltage' ? `${fmt(r.other.vmax, 4)} V` : `${fmt(Number(r.other.mm.toFixed(6)), 6)} mm`}`;
    return main
      + messages('warn', r.warnings)
      + worked(r, v, tbl)
      + rows([
        ['sp_usedRow', esc(r.mode === 'voltage' && r.vmax === 0 ? '—' : rowLabel)],
        ['sp_otherRev', otherValue],
      ])
      + block('sp_tableTitle', table(tbl, r.band, r.col))
      // Fab check: the spacing against the fabricator's minimum gap (inner = internal layers).
      + fabCheck({ spaceMm: r.mode === 'voltage' ? r.dMm : r.mm, oz: 1, inner: v.loc === 'inner' }, { note: `${t('fab_n1oz')} ${t('fab_nSpacing')}` });
  },
};
