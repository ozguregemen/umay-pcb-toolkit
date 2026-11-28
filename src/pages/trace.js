import { calculateTraceWidth } from '../engine/trace-width.js';
import { thicknessToMil, currentToA, riseToC, tempToC, toMm, MM_PER_MIL } from '../engine/units.js';
import { hero, rows, block, steps, origin, messages, invalid } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, fixed, si, esc } from '../ui/format.js';
import { t } from '../i18n.js';
import { isImperial } from '../prefs.js';
import { svg, rect, circle, path, poly, text, dimH, dimV, arrow } from '../ui/svg.js';
import { fabCheck } from '../ui/fabcheck.js';

const strings = {
  tr: {
    tw_modeWidth: 'Genişlik',
    tw_modeCurrent: 'Akım kapasitesi',
    tw_modeRise: 'Sıcaklık artışı',
    tw_std: 'Standart',
    tw_stdInfo: 'IPC-2152 (2009) yeni ve daha gerçekçi ölçümlere dayanır; IPC-2221 grafikleri 1956 tarihli NBS verisidir ve iç katmanlar için aşırı muhafazakârdır. Yeni tasarımlarda IPC-2152 önerilir.',
    tw_layerInfo: 'Yalnızca IPC-2221 için: iç katman k = 0,024 (dış katmanın yarısı). IPC-2152 temel grafiği iç ve dış katmana birlikte uygulanır.',
    tw_I: 'Akım',
    tw_dT: 'İzin verilen sıcaklık artışı',
    tw_dTInfo: 'İz sıcaklığının ortamın üzerine çıkmasına izin verilen miktar. Genel tasarımda 10–20 °C yaygındır; iz sıcaklığı (ortam + ΔT) malzemenin çalışma sıcaklığının (MOT/RTI) altında kalmalıdır.',
    tw_W: 'İz genişliği',
    tw_t: 'Bakır kalınlığı',
    tw_tInfo: 'Dış katmanda kaplama sonrası gerçek kalınlık daha büyüktür (ör. 1 oz folyo + kaplama ≈ 48 µm). Muhafazakâr sonuç için folyo kalınlığını kullanın.',
    tw_margin: 'Akım tasarım payı',
    tw_classNote: 'IPC sınıfı (1, 2, 3) bu hesabın girdisi değildir: akım taşıma kapasitesi sınıfa göre değişmez. Sınıf, bitmiş kartta kabul edilen kusuru değiştirir; izole kusurlarda genişlik Sınıf 1’de %30’a, Sınıf 2–3’te %20’ye kadar azalabilir. Sınıfa göre sınırlar:',
    tw_marginInfo: 'Hesap bu oranda fazla akım için yapılır (ör. %20 → 1,2 × I). Yük belirsizliği, üretim toleransı (IPC-6012 izole kusurlarda genişliğin Sınıf 2–3’te %20’ye, Sınıf 1’de %30’a kadar azalmasına izin verir) ve yaşlanma için pay bırakır. IPC sınıfı akım taşıma hesabının kendisini değiştirmez.',
    tw_minW: 'Üreticinin minimum iz genişliği',
    sectionIpc2152: 'IPC-2152 düzeltmeleri',
    tw_board: 'Kart kalınlığı',
    tw_boardInfo: 'İnce kartlar ısıyı daha az yayar ve daha geniş iz gerektirir. Temel grafik 1,78 mm (0,070") karta göredir.',
    tw_plane: 'Yakında bakır düzlem',
    tw_planeNo: 'Yok (muhafazakâr)',
    tw_planeYes: 'Var',
    tw_planeInfo: 'İzin altında veya üstünde katı bir bakır düzlem ısıyı yayar ve sıcaklık artışını belirgin biçimde azaltır. Düzlem izin altında, tüm uzunluk boyunca ve yeterince geniş olmalıdır.',
    tw_planeDist: 'İz ile düzlem arası mesafe',
    tw_width: 'Gereken iz genişliği',
    tw_current: 'İzin verilen akım',
    tw_rise: 'Sıcaklık artışı',
    tw_calcWidth: 'Hesaplanan genişlik',
    tw_solved: 'Bu denklem aranan büyüklük için kapalı biçimde çözülemez; sayısal olarak çözülür. Bulunan değer yerine konunca A₀ geri elde edilir.',
    tw_area: 'Kesit alanı',
    tw_oz: 'Eşdeğer bakır ağırlığı',
    tw_designCurrent: 'Hesaba esas akım',
    tw_baseArea: 'Temel grafik alanı (3 oz, 1,78 mm, düzlemsiz)',
    tw_modCopper: 'Bakır kalınlığı düzeltmesi',
    tw_modBoard: 'Kart kalınlığı düzeltmesi',
    tw_modPlane: 'Düzlem düzeltmesi',
    tw_modTotal: 'Toplam düzeltme',
    tw_compare: 'Aynı akım ve ΔT için karşılaştırma',
    tw_cmp2152: 'IPC-2152 (bu ayarlarla)',
    tw_cmp2221e: 'IPC-2221 dış katman',
    tw_cmp2221i: 'IPC-2221 iç katman',
    tw_resistance: 'Direnç',
    tw_dcHint: 'DC analiz, ortam + ΔT sıcaklığındaki bakır özdirenciyle yapılır.',
    tw_note2152: 'IPC-2152 temel grafiğinin kapalı form uydurması (J. Olson, smps.us) ve düzeltme grafiklerinin eğri uydurmaları kullanılır; grafik okuma doğruluğu ±%10 mertebesindedir. Grafikler durgun hava içindir; zorlamalı hava ek soğutma sağlar ama standartta sayısallaştırılmamıştır. 25 mm’den yakın paralel izler birbirini ısıtır: birlikte değerlendirin.',
    tw_note2221: 'IPC-2221 grafikleri %10 düşürülmüş değerlerdir; 0,8 mm ve daha ince kartlarda veya ≥ 108 µm bakırda ayrıca %15 düşürme önerilir. İç katman eğrisi aslında serbest hava verisidir ve iç katmanlar için aşırı muhafazakârdır.',
    err_current: 'Akım sıfırdan büyük olmalı.',
    err_tempRise: 'Sıcaklık artışı sıfırdan büyük olmalı.',
    err_thickness: 'Kalınlık sıfırdan büyük olmalı.',
    err_width: 'Genişlik sıfırdan büyük olmalı.',
    err_etchWidth: 'Genişlik, aşındırma kaybından büyük olmalı.',
    tw_plating: 'Kaplama kalınlığı (dış katman)',
    tw_platingInfo: 'Dış katmanda folyonun üzerine kaplanan bakır (tipik 20–25 µm). İç katmanlar için 0 bırakın; muhafazakâr sonuç için de 0 kullanılabilir.',
    tw_etch: 'Aşındırma faktörü',
    tw_etchInfo: 'Aşındırma izin kenarlarını da yer; kesit dikdörtgen değil yamuktur. 2:1, her kenarda kalınlığın yarısı kadar, 1:1 kalınlık kadar kayıp demektir. Kalın bakırda etkisi büyüktür.',
    tw_etchNone: 'Yok (dikdörtgen kesit)',
    tw_undercut: 'Aşındırma kaybı (kenar başına)',
    tw_density: 'Akım yoğunluğu',
    tw_freq: 'Frekans (AC direnç için)',
    tw_freqInfo: 'Girilirse deri kalınlığı ve yaklaşık AC direnç hesaplanır. Düzlem üzerindeki izde akım düzleme bakan yüzeyde toplanır.',
    tw_skin: 'Deri kalınlığı',
    tw_rac: 'AC direnç (yaklaşık)',
    warn_minWidthApplied: 'Hesaplanan genişlik üreticinin minimumunun altında; minimum genişlik kullanıldı.',
    warn_ipc2152CurrentRange: 'Akım IPC-2152 eğri uydurmasının doğrulandığı aralığın (≈ 26 A) üzerinde.',
    warn_ipc2152TempRange: 'IPC-2152 uydurması 2–100 °C sıcaklık artışı içindir.',
    warn_ipc2152CopperRange: 'Bakır kalınlığı düzeltmesi 0,5–3 oz için tanımlı; en yakın uç değer kullanıldı.',
    warn_ipc2152BoardRange: 'Kart kalınlığı düzeltmesi 0,72–2,36 mm için tanımlı.',
    warn_ipc2152PlaneRange: 'Düzlem düzeltmesi 0,14–2,4 mm mesafe için tanımlı.',
    warn_ipc2221CurrentRange: 'Akım IPC-2221 grafiklerinin kapsamını (35 A) aşıyor.',
    warn_ipc2221TempRange: 'IPC-2221 grafikleri 10–100 °C sıcaklık artışı için geçerlidir.',
    warn_ipc2221ThicknessRange: 'IPC-2221 grafikleri 0,5–3 oz bakır için geçerlidir.',
    warn_ipc2221WidthRange: 'Genişlik IPC-2221 grafiklerinin kapsamını (400 mil) aşıyor.',
    warn_ipc2221ExtraDerate: 'IPC-2221: 0,8 mm ve daha ince kartta veya ≥ 108 µm bakırda akımı ayrıca %15 düşürün.',
    tw_dgAria: 'İz kesiti: genişlik W (aşındırmayla yamuk), bakır kalınlığı t ve kaplama, dielektrik, varsa d mesafesindeki düzlem ve ısının düzleme ya da karta yayılışı; akım I ve sıcaklık artışı ΔT',
    tw_dgScale: 'kesit ölçekli',
    tw_dgScaleExag: 'ölçekli · t büyütülmüş',
    tw_dgNoScale: 'ölçeksiz',
    tw_dgHeatPlane: 'ısı düzleme geçip yayılır',
    tw_dgHeatBoard: 'ısı karta yayılır',
    tw_dgHeatInt: 'ısı laminata yayılır',
    tw_dgPlane: 'düzlem',
    tw_dgBoard: 'kart',
    tw_dgExt: 'dış katman',
    tw_dgInt: 'iç katman',
    tw_dgEtch: 'aşındırma',
    tw_dgPlate: 'kaplama',
    tw_orgIdea: 'İki standart da türetme değil, ölçülen sıcaklık artışına uydurulmuş eğrilerdir. Arkalarında bir ısı dengesi vardır: kararlı durumda izde üretilen ısı, izin karta ve havaya aktardığı ısıya eşittir (θ: ortama ısıl direnç).',
    tw_orgExp: 'θ sabit olsaydı akım √(A·ΔT) ile artardı. Oysa geniş iz kartın daha büyük bir bölümünü ısıtır; soğutma genişlikle aynı oranda artsaydı akım A ile artardı. Ölçümler ikisinin arasında kalır: kesirli üsler buradan gelir.',
    tw_org2221: 'IPC-2221, 1956 tarihli NBS ölçümlerine dayanan grafiklere tek bir üs yasası uydurur (A mil², ΔT °C); k dış katmanda 0,048’dir, iç katmanda yarıya indirilir. Kapsam: 35 A’e kadar, ΔT 10–100 °C, 0,5–3 oz, 400 mil’e kadar genişlik.',
    tw_org2152: 'IPC-2152 (2009) daha yeni bir ölçüm programıdır. Temel grafiği A₀ kesitini 3 oz bakır, 1,78 mm kart, durgun hava ve düzlemsiz durum için verir; düzeltme grafikleri bunu uyarlar. Adımlardaki A₀ formülü bu grafiğe uydurulmuştur; I’nın üssünün ΔT’ye bağlı olması bundandır. Kapsam: ΔT 2–100 °C, yaklaşık 26 A’e kadar, 0,5–3 oz.',
    tw_orgLimits: 'Kararlı durum ve durgun havada tek başına bir iz için geçerlidir. Kısa darbelerde kullanılmaz (eritme akımı hesabına bakın); yoğun bir kartta ısıl benzetimin yerini tutmaz.',
  },
  en: {
    tw_modeWidth: 'Width',
    tw_modeCurrent: 'Current capacity',
    tw_modeRise: 'Temperature rise',
    tw_std: 'Standard',
    tw_stdInfo: 'IPC-2152 (2009) is based on newer, more realistic measurements; the IPC-2221 charts are 1956 NBS data and very conservative for internal layers. IPC-2152 is recommended for new designs.',
    tw_layerInfo: 'IPC-2221 only: internal k = 0.024 (half of external). The IPC-2152 baseline chart applies to internal and external conductors alike.',
    tw_I: 'Current',
    tw_dT: 'Allowed temperature rise',
    tw_dTInfo: 'How far the trace may heat above ambient. 10–20 °C is common for general design; trace temperature (ambient + ΔT) must stay below the material’s operating limit (MOT/RTI).',
    tw_W: 'Trace width',
    tw_t: 'Copper thickness',
    tw_tInfo: 'On outer layers the finished thickness is larger after plating (e.g. 1 oz foil + plating ≈ 48 µm). Use the foil thickness for a conservative result.',
    tw_margin: 'Current design margin',
    tw_classNote: 'The IPC class (1, 2, 3) is not an input of this calculation: current-carrying capacity does not depend on it. The class changes the defects accepted on the finished board; isolated defects may reduce the width by up to 30 % in Class 1 and 20 % in Class 2–3. Limits per class:',
    tw_marginInfo: 'The calculation uses this much extra current (e.g. 20 % → 1.2 × I). Covers load uncertainty, fabrication tolerance (IPC-6012 accepts isolated defects that reduce the width by up to 20 % in Class 2–3 and 30 % in Class 1) and ageing. The IPC class does not change the current-capacity calculation itself.',
    tw_minW: 'Fabricator minimum trace width',
    sectionIpc2152: 'IPC-2152 modifiers',
    tw_board: 'Board thickness',
    tw_boardInfo: 'Thin boards spread less heat and need wider traces. The baseline chart is for a 1.78 mm (0.070") board.',
    tw_plane: 'Nearby copper plane',
    tw_planeNo: 'None (conservative)',
    tw_planeYes: 'Present',
    tw_planeInfo: 'A solid copper plane above or below the trace spreads heat and markedly lowers the rise. The plane must run under the whole trace and be reasonably large.',
    tw_planeDist: 'Distance trace to plane',
    tw_width: 'Required trace width',
    tw_current: 'Allowed current',
    tw_rise: 'Temperature rise',
    tw_calcWidth: 'Calculated width',
    tw_solved: 'This equation cannot be solved in closed form for the unknown; it is solved numerically. Putting the solution back in returns A₀.',
    tw_area: 'Cross-section area',
    tw_oz: 'Equivalent copper weight',
    tw_designCurrent: 'Design current used',
    tw_baseArea: 'Baseline chart area (3 oz, 1.78 mm, no plane)',
    tw_modCopper: 'Copper thickness modifier',
    tw_modBoard: 'Board thickness modifier',
    tw_modPlane: 'Plane modifier',
    tw_modTotal: 'Total modifier',
    tw_compare: 'Comparison for the same current and ΔT',
    tw_cmp2152: 'IPC-2152 (these settings)',
    tw_cmp2221e: 'IPC-2221 external',
    tw_cmp2221i: 'IPC-2221 internal',
    tw_resistance: 'Resistance',
    tw_dcHint: 'DC analysis uses copper resistivity at ambient + ΔT.',
    tw_note2152: 'Uses a closed-form fit of the IPC-2152 baseline chart (J. Olson, smps.us) and curve fits of the modifier charts; chart-reading accuracy is about ±10 %. The charts are for still air; forced air cools further but is not quantified in the standard. Parallel traces closer than 25 mm heat each other: evaluate them together.',
    tw_note2221: 'The IPC-2221 charts are already derated by 10 %; a further 15 % is advised for boards 0.8 mm or thinner or copper ≥ 108 µm. The internal curve is actually free-air data and very conservative for internal layers.',
    err_current: 'Current must be greater than zero.',
    err_tempRise: 'Temperature rise must be greater than zero.',
    err_thickness: 'Thickness must be greater than zero.',
    err_width: 'Width must be greater than zero.',
    err_etchWidth: 'Width must be larger than the etch loss.',
    tw_plating: 'Plating thickness (outer layer)',
    tw_platingInfo: 'Copper plated on top of the foil on outer layers (typically 20–25 µm). Leave 0 for inner layers; 0 is also the conservative choice.',
    tw_etch: 'Etch factor',
    tw_etchInfo: 'Etching also eats the trace sides, so the cross-section is a trapezoid, not a rectangle. 2:1 means half the thickness lost per side, 1:1 the full thickness. It matters most with heavy copper.',
    tw_etchNone: 'None (rectangular section)',
    tw_undercut: 'Etch loss (per side)',
    tw_density: 'Current density',
    tw_freq: 'Frequency (for AC resistance)',
    tw_freqInfo: 'When given, skin depth and an approximate AC resistance are computed. On a trace over a plane the current gathers on the surface facing the plane.',
    tw_skin: 'Skin depth',
    tw_rac: 'AC resistance (approx.)',
    warn_minWidthApplied: 'The calculated width is below the fabricator minimum; the minimum is used.',
    warn_ipc2152CurrentRange: 'Current is above the range the IPC-2152 fit was checked for (≈ 26 A).',
    warn_ipc2152TempRange: 'The IPC-2152 fit covers 2–100 °C temperature rise.',
    warn_ipc2152CopperRange: 'The copper modifier is defined for 0.5–3 oz; the nearest end value is used.',
    warn_ipc2152BoardRange: 'The board-thickness modifier is defined for 0.72–2.36 mm.',
    warn_ipc2152PlaneRange: 'The plane modifier is defined for 0.14–2.4 mm distance.',
    warn_ipc2221CurrentRange: 'Current exceeds the IPC-2221 chart range (35 A).',
    warn_ipc2221TempRange: 'IPC-2221 charts are valid for 10–100 °C temperature rise.',
    warn_ipc2221ThicknessRange: 'IPC-2221 charts are valid for 0.5–3 oz copper.',
    warn_ipc2221WidthRange: 'Width exceeds the IPC-2221 chart range (400 mil).',
    warn_ipc2221ExtraDerate: 'IPC-2221: derate current a further 15 % for boards 0.8 mm or thinner or copper ≥ 108 µm.',
    tw_dgAria: 'Trace cross-section: width W (a trapezoid when etched), copper thickness t and plating, the dielectric, the optional plane at distance d and where the heat spreads; current I and temperature rise ΔT',
    tw_dgScale: 'cross-section to scale',
    tw_dgScaleExag: 'to scale · t exaggerated',
    tw_dgNoScale: 'not to scale',
    tw_dgHeatPlane: 'heat spreads in the plane',
    tw_dgHeatBoard: 'heat spreads into the board',
    tw_dgHeatInt: 'heat spreads into the laminate',
    tw_dgPlane: 'plane',
    tw_dgBoard: 'board',
    tw_dgExt: 'external layer',
    tw_dgInt: 'internal layer',
    tw_dgEtch: 'etch',
    tw_dgPlate: 'plating',
    tw_orgIdea: 'Both standards are fits to measured temperature rise, not derivations. Behind them is a heat balance: in steady state the heat generated in the trace equals the heat it passes to the board and the air (θ: thermal resistance to ambient).',
    tw_orgExp: 'With a fixed θ, current would grow as √(A·ΔT). But a wider trace heats more of the board; if cooling grew in step with the width, current would grow as A. Measurements lie in between: hence the fractional exponents.',
    tw_org2221: 'IPC-2221 fits one power law (A in mil², ΔT in °C) to charts based on 1956 NBS measurements; k is 0.048 on external layers and halved for internal ones. Range: up to 35 A, ΔT 10–100 °C, 0.5–3 oz, width up to 400 mil.',
    tw_org2152: 'IPC-2152 (2009) is a newer test programme. Its baseline chart gives the cross-section A₀ for 3 oz copper on a 1.78 mm board in still air without a plane; modifier charts adapt it. The A₀ formula in the steps is a fit of that chart, which is why its exponent of I depends on ΔT. Range: ΔT 2–100 °C, up to about 26 A, 0.5–3 oz.',
    tw_orgLimits: 'Valid for steady state and one isolated trace in still air. Not for short pulses (see the fusing-current calculator), and no substitute for a thermal simulation of a dense board.',
  },
};

const is2152 = (v) => v.std === 'ipc2152';
const W = (mil, d = 3) => (isImperial() ? `${fixed(mil, 2)} mil` : `${fixed(mil * MM_PER_MIL, d)} mm`);
const Wh = (mil) => (isImperial()
  ? `${fixed(mil, 2)} <span class="u">mil</span>`
  : `${fixed(mil * MM_PER_MIL, 3)} <span class="u">mm</span>`);
const Wsub = (mil) => (isImperial() ? `${fixed(mil * MM_PER_MIL, 3)} mm` : `${fixed(mil, 2)} mil`);

const lenTxt = (mm) => (isImperial() ? `${fmt(mm / MM_PER_MIL, 3)} mil` : `${fmt(mm, 3)} mm`);

/**
 * Calculation steps. Both standards are empirical fits in mil² and °C, so the
 * steps show those units; the width is also given in the reader's unit.
 * IPC-2152 cannot be inverted in closed form: for "current" and "rise" the
 * equation is solved numerically and the last step puts the solution back in.
 */
function worked(r, external) {
  const A = (x) => tx(`${fmt(x, 4)} mil²`);
  const mil = (x) => tx(`${fmt(x, 4)} mil`);
  const iDesign = r.currentA * r.margin;
  const I = tx(`${fmt(iDesign, 4)} A`);
  const dT = tx(`${fmt(r.deltaTC, 3)} °C`);
  const t = mil(r.totalThicknessMil);
  const etch = r.undercutMil > 0;
  const fromWidth = {
    label: 'tw_area', sym: etch ? 'A = (W − W_{etch}) \\cdot t' : 'A = W \\cdot t',
    num: `${etch ? `(${mil(r.widthMil)} − ${mil(r.undercutMil)})` : mil(r.widthMil)} \\cdot ${t}`, res: A(r.areaMil2),
  };
  const toWidth = (area) => ({
    label: 'tw_calcWidth', sym: etch ? 'W = \\frac{A}{t} + W_{etch}' : 'W = \\frac{A}{t}',
    num: `\\frac{${A(area)}}{${t}}${etch ? ` + ${mil(r.undercutMil)}` : ''}`,
    res: isImperial() ? mil(r.calcWidthMil) : `${mil(r.calcWidthMil)} = ${tx(W(r.calcWidthMil))}`,
  });
  const margin = r.margin > 1 && r.mode === 'current' && {
    label: 'tw_current', sym: 'I_{max} = \\frac{I}{1 + m}', num: `\\frac{${I}}{${fmt(r.margin, 3)}}`, res: tx(`${fmt(r.currentA, 4)} A`),
  };
  const where = [['I', 'tw_I', 'I'], ['ΔT', 'tw_dT', 'dT'], ['t', 'tw_t', 't'], r.mode !== 'width' && ['W', 'tw_W', 'W']];
  const needed = r.mode === 'width' ? (r.calcWidthMil - r.undercutMil) * r.totalThicknessMil : r.areaMil2;

  if (r.standard === 'ipc2221') {
    const k = fmt(external ? 0.048 : 0.024);
    const e1 = fmt(0.44);
    const e2 = fmt(0.725);
    const list = r.mode === 'width' ? [
      { label: 'tw_area', sym: `A = (\\frac{I}{k \\cdot ΔT^{${e1}}})^{\\frac{1}{${e2}}}`, num: `(\\frac{${I}}{${k} \\cdot {(${dT})}^{${e1}}})^{\\frac{1}{${e2}}}`, res: A(needed) },
      toWidth(needed),
    ] : r.mode === 'current' ? [
      fromWidth,
      { label: r.margin > 1 ? 'tw_designCurrent' : 'tw_current', sym: `I = k \\cdot ΔT^{${e1}} \\cdot A^{${e2}}`, num: `${k} \\cdot {(${dT})}^{${e1}} \\cdot {(${A(r.areaMil2)})}^{${e2}}`, res: I },
      margin,
    ] : [
      fromWidth,
      { label: 'tw_rise', sym: `ΔT = (\\frac{I}{k \\cdot A^{${e2}}})^{\\frac{1}{${e1}}}`, num: `(\\frac{${I}}{${k} \\cdot {(${A(r.areaMil2)})}^{${e2}}})^{\\frac{1}{${e1}}}`, res: dT },
    ];
    return steps(list, { note: 'tw_note2221', refs: ['IPC-2221B §6.2'], where });
  }

  const m = r.ipc2152.mods;
  const c = (x, sig = 4) => fmt(x, sig);
  const base = {
    label: 'tw_baseArea',
    sym: `A_0 = (${c(117.555, 6)} \\cdot ΔT^{−${c(0.913)}} + ${c(1.15)}) \\cdot I^{${c(0.84)} \\cdot ΔT^{−${c(0.108)}} + ${c(1.159)}}`,
    num: `(${c(117.555, 6)} \\cdot {(${dT})}^{−${c(0.913)}} + ${c(1.15)}) \\cdot {(${I})}^{${c(0.84)} \\cdot {(${dT})}^{−${c(0.108)}} + ${c(1.159)}}`,
    res: A(r.ipc2152.baseArea),
  };
  const mods = `${fixed(m.copper, 3)} \\cdot ${fixed(m.board, 3)} \\cdot ${fixed(m.plane, 3)}`;
  const list = r.mode === 'width' ? [
    base,
    { label: 'tw_area', sym: 'A = A_0 \\cdot M_{Cu} \\cdot M_{board} \\cdot M_{plane}', num: `${A(r.ipc2152.baseArea)} \\cdot ${mods}`, res: A(needed) },
    toWidth(needed),
  ] : [
    fromWidth,
    { label: 'tw_baseArea', sym: 'A_0 = \\frac{A}{M_{Cu} \\cdot M_{board} \\cdot M_{plane}}', num: `\\frac{${A(r.areaMil2)}}{${mods}}`, res: A(r.ipc2152.baseArea) },
    { ...base, label: r.mode === 'current' ? (r.margin > 1 ? 'tw_designCurrent' : 'tw_current') : 'tw_rise', note: 'tw_solved' },
    margin,
  ];
  return steps(list, { note: 'tw_note2152', where, refs: ['IPC-2152 (2009)', 'M. Jouppi, “The Value of IPC-2152”', 'J. Olson / L. Rozenblat, smps.us PCB trace calculator'] });
}

/**
 * Where the formula comes from: the heat balance both standards are fitted
 * around, then the origin and ranges of the standard shown.
 */
function whence(r) {
  const two = r.standard === 'ipc2152';
  return origin([
    'tw_orgIdea',
    { tex: 'I^{2} \\cdot \\frac{ρ}{A} = \\frac{ΔT}{θ} \\to I = \\sqrt{\\frac{A \\cdot ΔT}{ρ \\cdot θ}}' },
    'tw_orgExp',
    { tex: two ? 'A = A_0 \\cdot M_{Cu} \\cdot M_{board} \\cdot M_{plane}' : `I = k \\cdot ΔT^{${fmt(0.44)}} \\cdot A^{${fmt(0.725)}}` },
    two ? 'tw_org2152' : 'tw_org2221',
    'tw_orgLimits',
  ]);
}

/** Spread label baselines at least `gap` apart (order kept) inside [lo, hi]; sets `ty`. */
function spread(items, gap, lo, hi) {
  const s = [...items].sort((a, b) => a.y - b.y);
  s.forEach((it, i) => { it.ty = Math.max(it.y, i ? s[i - 1].ty + gap : lo); });
  for (let i = s.length - 1; i >= 0; i--) {
    const cap = i === s.length - 1 ? hi : s[i + 1].ty - gap;
    if (s[i].ty > cap) s[i].ty = cap;
  }
  return s;
}

/**
 * Live cross-section: the trace (etched trapezoid, foil + plating) on the
 * dielectric, the optional plane at distance d and where the heat goes. W, t
 * and d share one scale; the drawn width grows with the real width on a log
 * scale so wider traces look wider.
 */
function diagram(v, u, r) {
  const ok = !!r;
  const two = is2152(v);
  const plane = two && v.pl === 'yes';
  const internal = !two && v.layer === 'int';
  const mmOf = (k, def) => (Number.isFinite(v[k]) && v[k] > 0 ? toMm(v[k], u[k]) : def);
  const Wmm = ok ? r.widthMm : mmOf('W', 0.5);
  const tMm = ok ? r.totalThicknessMil * MM_PER_MIL : 0.035;
  const platMm = ok && v.plt > 0 ? Math.min(v.plt / 1000, tMm) : 0;
  const uMm = ok ? r.undercutMil * MM_PER_MIL : 0;
  const dMm = mmOf('pd', 0.2);
  const hMm = two ? mmOf('bt', NaN) : NaN;

  const cx = 210; const surf = 100; const BL = 16; const BR = 424; const yBreak = 186;
  let Wpx = Math.min(210, Math.max(36, 55 + 85 * Math.log10(Wmm / 0.1)));
  // A deep plane shrinks the whole section (W too) so d still fits to scale.
  if (plane && (dMm * Wpx) / Wmm > 58) Wpx = Math.max(30, (58 * Wmm) / dMm);
  const s = Wpx / Wmm;
  let scaled = true;
  let tpx = tMm * s;
  const exag = tpx < 3;
  if (tpx > 44) { tpx = 44; scaled = false; } else if (tpx < 3) tpx = 3;
  const upx = Math.min(tMm > 0 ? (uMm / tMm) * tpx : 0, Wpx / 2 - 3);
  const platePx = tMm > 0 ? (platMm / tMm) * tpx : 0;
  let dpx = dMm * s;
  if (plane && (dpx < 10 || dpx > 58.5)) { dpx = Math.max(10, Math.min(58, dpx)); scaled = false; }
  // The board must hold the plane (and stay visible).
  let hpx = Number.isFinite(hMm) ? hMm * s : Infinity;
  const hMin = plane ? dpx + 14 : 24;
  if (hpx < hMin) { hpx = hMin; scaled = false; }
  const yT = surf - tpx;
  const xl = cx - Wpx / 2;
  const xr = cx + Wpx / 2;
  const planeY = surf + dpx;

  // Board (with a break line when it continues below), plane, trace.
  let b = '';
  if (surf + hpx > yBreak) {
    const zz = [];
    for (let x = BR, i = 0; x > BL; x -= 12, i++) zz.push([x, yBreak + (i % 2 ? 3 : -3)]);
    zz.push([BL, yBreak]);
    b += poly([[BL, surf], [BR, surf], ...zz], 'diel') + poly(zz, 'dimline');
  } else b += rect(BL, surf, BR - BL, hpx, 'diel');
  if (internal) b += rect(BL, yT - 18, BR - BL, surf - yT + 18, 'diel');
  if (plane) b += rect(BL, planeY, BR - BL, 5, 'cu');
  b += poly([[xl, surf], [xr, surf], [xr - upx, yT], [xl + upx, yT]], 'cu');
  if (platePx > 0.8) {
    const ins = upx * ((tpx - platePx) / tpx);
    b += path(`M${Math.round((xl + ins) * 10) / 10},${Math.round((yT + platePx) * 10) / 10}H${Math.round((xr - ins) * 10) / 10}`, 'dim');
  }
  if (tpx >= 12 && Wpx >= 30) b += circle(cx, surf - tpx / 2, 4.5, 'term') + circle(cx, surf - tpx / 2, 1.6, 'node');

  // Heat: into the plane and along it, or fanning into the board.
  const flow = { cls: 'flow', headCls: 'arrow flow' };
  if (plane) {
    if (dpx >= 18) [-1, 0, 1].forEach((k) => { b += arrow(cx + (k * Wpx) / 3, surf + 3, cx + (k * Wpx) / 3, planeY - 3, flow); });
    b += arrow(xl - 2, planeY + 2.5, Math.max(BL + 8, xl - 70), planeY + 2.5, flow)
      + arrow(xr + 2, planeY + 2.5, Math.min(BR - 8, xr + 70), planeY + 2.5, flow)
      + text(BL + 6, planeY + 18, t('tw_dgHeatPlane'), { cls: 'lbl', anchor: 'start' });
  } else {
    [-1, 0, 1].forEach((k) => { b += arrow(cx + (k * Wpx) / 3, surf + 3, cx + k * (Wpx / 3 + 26), surf + 40, flow); });
    b += text(cx, surf + 56, t(internal ? 'tw_dgHeatInt' : 'tw_dgHeatBoard'), { cls: 'lbl' });
  }

  // Dimensions: W above (drawn width = trapezoid base), t and d on the right.
  const yW = (internal ? yT - 18 : yT) - 10;
  b += dimH(xl, xr, yW, ok ? `W = ${lenTxt(Wmm)}` : 'W', { cls: ok ? 'val' : 'sym', extFrom: surf });
  if (upx > 0.5) b += text(xl - 6, surf - 3, `${t('tw_dgEtch')} ${v.etch}`, { cls: 'lbl', anchor: 'end' });
  const xT = xr + 10;
  b += dimV(yT, surf, xT, '', { extFrom: xr });
  const um = (mm) => (isImperial() ? fmt(mm / MM_PER_MIL, 3) : fmt(mm * 1000, 3));
  const unit = isImperial() ? 'mil' : 'µm';
  const items = [{ y: (yT + surf) / 2 + 4, s: ok ? `t = ${um(tMm - platMm)} ${unit}` : 't', cls: ok ? 'val' : 'sym' }];
  if (platMm > 0) {
    const pl = `+ ${um(platMm)} ${unit}`;
    const plw = `${pl} ${t('tw_dgPlate')}`;
    items.push({ y: (yT + surf) / 2 + 18, s: plw.length * 6.7 < 436 - xT - 7 ? plw : pl, cls: 'val' });
  }
  if (plane) {
    b += dimV(surf, planeY, xT, '', { extFrom: xr });
    const dOk = Number.isFinite(v.pd) && v.pd > 0;
    items.push({ y: (surf + planeY) / 2 + 4, s: dOk ? `d = ${lenTxt(dMm)}` : 'd', cls: dOk ? 'val' : 'sym' });
  }
  // Labels that would sit on the plane move below it.
  let floor = -Infinity;
  for (const it of spread(items, 14, 24, yBreak - 4)) {
    let y = Math.max(it.ty, floor);
    if (plane && y + 3 > planeY - 1 && y - 11 < planeY + 6) y = planeY + 18;
    b += text(xT + 7, y, it.s, { cls: it.cls, anchor: 'start' });
    floor = y + 14;
  }
  if (plane) b += text(BL + 6, planeY - 4, t('tw_dgPlane'), { cls: 'lbl', anchor: 'start' });

  // Current and temperature rise (inputs and results).
  if (ok) {
    b += text(14, 20, `I = ${si(r.currentA, 'A', 3)}`, { cls: 'val', anchor: 'start' })
      + text(14, 36, `ΔT = ${fmt(r.deltaTC, 3)} °C`, { cls: 'val', anchor: 'start' });
    if (r.margin > 1) b += text(14, 51, `${t('tw_designCurrent')}: ×${fmt(r.margin, 3)}`, { cls: 'lbl', anchor: 'start' });
  }
  const info = two ? (Number.isFinite(hMm) ? `${t('tw_dgBoard')} ${lenTxt(hMm)}` : '') : t(internal ? 'tw_dgInt' : 'tw_dgExt');
  b += text(BL, 206, info, { cls: 'lbl', anchor: 'start' });
  b += text(BR, 206, t(!scaled ? 'tw_dgNoScale' : exag ? 'tw_dgScaleExag' : 'tw_dgScale'), { cls: 'title', anchor: 'end' });
  return svg(440, 212, b, t('tw_dgAria'), { wide: true });
}

export default {
  id: 'trace',
  strings,
  // Parameter plot (ui/sweep.js): results that can be drawn against one input.
  plot: {
    x: ['W', 'I', 'dT', 't', 'bt', 'pd', 'L', 'mg', 'plt', 'amb'],
    y: [
      { key: 'w', label: 'tw_width', unit: () => (isImperial() ? 'mil' : 'mm'), get: (r) => (r.mode !== 'width' ? NaN : isImperial() ? r.widthMil : r.widthMil * MM_PER_MIL) },
      { key: 'i', label: 'tw_current', unit: 'A', get: (r) => (r.mode === 'current' ? r.currentA : NaN) },
      { key: 'dt', label: 'tw_rise', unit: '°C', get: (r) => (r.mode === 'rise' ? r.deltaTC : NaN) },
      { key: 'vd', label: 'voltageDrop', unit: 'V', get: (r) => r.dc?.voltageDropV },
      { key: 'pl', label: 'powerLoss', unit: 'W', get: (r) => r.dc?.powerLossW },
    ],
  },
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'std', type: 'choice', label: 'tw_std', default: 'ipc2152', info: 'tw_stdInfo',
          options: [{ value: 'ipc2152', label: 'IPC-2152', raw: true }, { value: 'ipc2221', label: 'IPC-2221', raw: true }] },
        { key: 'mode', type: 'choice', label: 'mode', default: 'width',
          options: [{ value: 'width', label: 'tw_modeWidth' }, { value: 'current', label: 'tw_modeCurrent' }, { value: 'rise', label: 'tw_modeRise' }] },
        { key: 'layer', type: 'choice', label: 'layer', default: 'ext', info: 'tw_layerInfo', show: (v) => !is2152(v),
          options: [{ value: 'ext', label: 'external' }, { value: 'int', label: 'internal' }] },
      ],
    },
    {
      title: 'sectionInputs',
      fields: [
        { key: 'I', type: 'number', label: 'tw_I', default: 2, units: ['A', 'mA'], show: (v) => v.mode !== 'current' },
        { key: 'dT', type: 'number', label: 'tw_dT', default: 10, units: ['C', 'K', 'F'], info: 'tw_dTInfo', show: (v) => v.mode !== 'rise',
          presets: [10, 20, 30, 45].map((x) => ({ label: `${x} °C`, value: x, unit: 'C' })) },
        { key: 'W', type: 'number', label: 'tw_W', default: 0.5, units: ['mm', 'mil'], pref: 'length', show: (v) => v.mode !== 'width' },
        { key: 't', type: 'number', label: 'tw_t', default: 1, units: ['oz', 'um', 'mil', 'mm'], info: 'tw_tInfo',
          presets: [{ label: '½ oz', value: 0.5, unit: 'oz' }, { label: '1 oz', value: 1, unit: 'oz' }, { label: '2 oz', value: 2, unit: 'oz' }, { label: '3 oz', value: 3, unit: 'oz' }] },
        { key: 'plt', type: 'number', label: 'tw_plating', default: 0, units: ['um'], valid: 'nonneg', info: 'tw_platingInfo',
          presets: [0, 20, 25].map((x) => ({ label: `${x} µm`, value: x })) },
        { key: 'etch', type: 'select', label: 'tw_etch', default: 'none', info: 'tw_etchInfo',
          options: [{ value: 'none', label: 'tw_etchNone' }, { value: '2:1', label: '2:1', raw: true }, { value: '1:1', label: '1:1', raw: true }] },
        { key: 'mg', type: 'number', label: 'tw_margin', default: 0, units: ['pct'], valid: 'nonneg', info: 'tw_marginInfo',
          presets: [0, 10, 20, 30].map((x) => ({ label: `${x} %`, value: x })) },
        { key: 'mw', type: 'number', label: 'tw_minW', default: '', optional: true, units: ['mm', 'mil'], pref: 'length', show: (v) => v.mode === 'width' },
      ],
    },
    {
      title: 'sectionIpc2152',
      show: is2152,
      fields: [
        { key: 'bt', type: 'number', label: 'tw_board', default: 1.6, units: ['mm', 'mil'], info: 'tw_boardInfo',
          presets: [0.8, 1.0, 1.6, 2.0, 2.4].map((x) => ({ label: `${x} mm`, value: x, unit: 'mm' })) },
        { key: 'pl', type: 'choice', label: 'tw_plane', default: 'no', info: 'tw_planeInfo',
          options: [{ value: 'no', label: 'tw_planeNo' }, { value: 'yes', label: 'tw_planeYes' }] },
        { key: 'pd', type: 'number', label: 'tw_planeDist', default: 0.2, units: ['mm', 'mil'], pref: 'length', show: (v) => v.pl === 'yes' },
      ],
    },
    {
      title: 'sectionDc',
      collapsible: true,
      optional: true,
      fields: [
        { key: 'L', type: 'number', label: 'traceLength', default: 50, optional: true, units: ['mm', 'cm', 'm', 'mil', 'in'] },
        { key: 'amb', type: 'number', label: 'ambientTemp', default: 25, units: ['C', 'F', 'K'], valid: 'any' },
        { key: 'f', type: 'number', label: 'tw_freq', default: '', optional: true, units: ['kHz', 'MHz', 'GHz'], info: 'tw_freqInfo' },
      ],
    },
  ],

  diagram,

  compute(v, u) {
    const mm = (k) => (Number.isFinite(v[k]) ? toMm(v[k], u[k]) : NaN);
    return calculateTraceWidth({
      standard: v.std,
      mode: v.mode,
      isExternal: v.layer === 'ext',
      currentA: currentToA(v.I, u.I),
      deltaTC: riseToC(v.dT, u.dT),
      widthMil: mm('W') / MM_PER_MIL,
      thicknessMil: thicknessToMil(v.t, u.t),
      marginPct: v.mg,
      minWidthMil: mm('mw') / MM_PER_MIL,
      boardMm: is2152(v) ? mm('bt') : NaN,
      planeMm: is2152(v) && v.pl === 'yes' ? mm('pd') : NaN,
      ambientC: tempToC(v.amb, u.amb),
      lengthM: Number.isFinite(v.L) ? toMm(v.L, u.L) / 1000 : 0,
      platingMil: (v.plt || 0) / 25.4,
      etch: v.etch,
      fHz: Number.isFinite(v.f) ? v.f * ({ kHz: 1e3, MHz: 1e6, GHz: 1e9 }[u.f]) : 0,
    });
  },

  render(r, v, u) {
    if (!r.ok) return invalid(r.errors);
    let main;
    if (r.mode === 'width') main = hero('tw_width', Wh(r.widthMil), Wsub(r.widthMil));
    else if (r.mode === 'current') main = hero('tw_current', `${fmt(r.currentA, 4)} <span class="u">A</span>`, `ΔT = ${fmt(r.deltaTC)} °C`);
    else main = hero('tw_rise', `${fixed(r.deltaTC, 1)} <span class="u">°C</span>`, r.dc ? `${esc(t('conductorTemp'))} ≈ ${fixed(r.dc.conductorC, 1)} °C` : `${fmt(r.currentA, 4)} A · ${W(r.widthMil)}`);

    const details = rows([
      r.mode === 'width' && r.calcWidthMil !== r.widthMil && ['tw_calcWidth', W(r.calcWidthMil)],
      r.mode === 'rise' && ['traceWidth', W(r.widthMil)],
      r.margin > 1 && ['tw_designCurrent', `${fmt(r.currentA * r.margin, 4)} A (×${fmt(r.margin, 3)})`],
      ['tw_area', `${fmt(r.areaMil2, 4)} mil² · ${fmt(r.areaMil2 * 6.4516e-4, 3)} mm²`],
      ['tw_oz', `${fmt(r.copperOz, 3)} oz/ft² · ${fmt(r.totalThicknessMil * 25.4, 3)} µm`],
      r.undercutMil > 0 && ['tw_undercut', W(r.undercutMil)],
      ['tw_density', `${fmt(r.currentDensity, 3)} A/mm²`],
    ]);

    let mods = '';
    if (r.ipc2152) {
      const m = r.ipc2152.mods;
      mods = block('sectionIpc2152', rows([
        ['tw_baseArea', `${fmt(r.ipc2152.baseArea, 4)} mil²`],
        ['tw_modCopper', `×${fixed(m.copper, 3)}`],
        ['tw_modBoard', `×${fixed(m.board, 3)}`],
        ['tw_modPlane', `×${fixed(m.plane, 3)}`],
        ['tw_modTotal', `×${fixed(m.total, 3)}`, true],
      ]));
    }

    const c = r.compare;
    const compare = r.mode !== 'current'
      ? block('tw_compare', rows([
        ['tw_cmp2152', W(c.ipc2152)],
        ['tw_cmp2221e', W(c.ipc2221Ext)],
        ['tw_cmp2221i', W(c.ipc2221Int)],
      ]))
      : '';

    let dc = '';
    if (r.dc) {
      dc = block('sectionDc', rows([
        ['conductorTemp', `${fixed(r.dc.conductorC, 1)} °C`],
        ['tw_resistance', si(r.dc.resistanceOhm, 'Ω')],
        ['voltageDrop', si(r.dc.voltageDropV, 'V')],
        ['powerLoss', si(r.dc.powerLossW, 'W')],
        r.dc.skinUm !== undefined && ['tw_skin', `${fmt(r.dc.skinUm, 3)} µm`],
        r.dc.acResistanceOhm !== undefined && ['tw_rac', `${si(r.dc.acResistanceOhm, 'Ω')} (×${fixed(r.dc.acFactor, 2)})`],
      ]) + `<p class="note">${esc(t('tw_dcHint'))}</p>`);
    }

    // Fab check: the (final) width against the fabricator's minimum for this copper weight (foil, without plating).
    const fab = fabCheck({ traceMm: r.widthMil * MM_PER_MIL, oz: thicknessToMil(v.t, u.t) / 1.378, inner: v.std === 'ipc2221' && v.layer === 'int' });
    // The IPC class is not an input here: it changes what is accepted on the finished board, not the result.
    const cls = `<p class="note">${esc(t('tw_classNote'))} <a href="#/ipcref">${esc(t('tool_ipcref'))}</a></p>`;
    return main + messages('warn', r.warnings) + worked(r, v.layer === 'ext') + whence(r) + details + mods + compare + dc + cls + fab;
  },
};
