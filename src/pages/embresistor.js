import { embResistor, STANDARD_SHEETS, SHEET_TOL_PCT, DIM_TOL_MM, MIN_FEATURE_MM, SQUARES_MIN, SQUARES_MAX } from '../engine/embresistor.js';
import { toMm, lengthUnits, MM_PER_MIL } from '../engine/units.js';
import { heroes, rows, block, steps, origin, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, si, siHtml, esc } from '../ui/format.js';
import { t, locale } from '../i18n.js';
import { isImperial } from '../prefs.js';
import { svg, rect, path, text, dimH, dimV, arrow } from '../ui/svg.js';

const strings = {
  tr: {
    eb_solveR: 'Direnç R',
    eb_solveL: 'Uzunluk L',
    eb_secEl: 'Direnç elemanı',
    eb_rs: 'Tabaka direnci Rs (Ω/kare)',
    eb_rsInfo: 'Direnç katmanının bir karesinin direnci; karenin kenarı ne olursa olsun aynıdır. Katmanın malzemesine ve kalınlığına bağlıdır, malzeme tedarikçisi verir. Düğmelerdeki 10, 25, 50, 100 ve 250 Ω/kare, yaygın bir ürün ailesinin standart değerleridir; başka malzemelerde başka değerler bulunur.',
    eb_l: 'Uzunluk L',
    eb_lInfo: 'Akım yönündeki ölçü: iki bakır sonlandırmanın (pad) birbirine bakan kenarları arasındaki uzaklık.',
    eb_w: 'Genişlik W',
    eb_wInfo: 'Direnç elemanının akıma dik ölçüsü.',
    eb_rt: 'Hedef direnç Rt',
    eb_secTol: 'Toleranslar',
    eb_rst: 'Tabaka direnci toleransı (±)',
    eb_dt: 'Boyut toleransı (±)',
    eb_dtInfo: 'Üretimden sonra L ve W’nin nominal değerden en çok ne kadar sapabileceği. Aynı ± değer iki ölçüye de uygulanır.',
    eb_tolNote: 'Varsayılan toleranslar yalnızca başlangıç değerleridir; bir standardın ya da üreticinin değeri değildir. Tabaka direnci toleransını malzeme tedarikçinizden, boyut toleransını PCB üreticinizden alın.',
    eb_secPow: 'Güç ve sıcaklık',
    eb_pw: 'Elemanda harcanan güç P',
    eb_pd: 'İzin verilen güç yoğunluğu',
    eb_pdHint: 'Malzemeye ve karta bağlıdır, bu yüzden varsayılanı yoktur: malzeme tedarikçisinin verdiği değeri girin. Boş bırakılırsa yalnızca güç yoğunluğu hesaplanır.',
    eb_tcr: 'Direncin sıcaklık katsayısı TCR',
    eb_dT: 'Sıcaklık değişimi ΔT',
    eb_dTHint: 'TCR ve ΔT birlikte girilirse sıcaklık değiştikten sonraki direnç hesaplanır. İkisi de negatif olabilir.',

    eb_r: 'Direnç R',
    eb_lOut: 'Gereken uzunluk L',
    eb_n: 'Kare sayısı N',
    eb_uN: 'kare',
    eb_uSq: 'Ω/kare',
    eb_heroTol: '{min} … {max} · en kötü durum',
    eb_heroFor: '{r} için · {other}',
    eb_area: 'Eleman alanı A',
    eb_blkTol: 'Tolerans penceresi',
    eb_tolRange: 'En kötü durum: en küçük … en büyük direnç',
    eb_tolWc: 'En kötü durum sapması',
    eb_tolRss: 'İstatistiksel tolerans (RSS)',
    eb_tolParts: 'Katkılar: tabaka direnci / uzunluk / genişlik',
    eb_dom: 'En büyük katkı {who} toleransından geliyor (±{p}).',
    eb_domTie: 'En büyük katkı {who} toleranslarından geliyor (her biri ±{p}).',
    eb_whoSheet: 'tabaka direnci',
    eb_whoLength: 'uzunluk',
    eb_whoWidth: 'genişlik',
    eb_and: 've',
    eb_blkPow: 'Güç',
    eb_pdens: 'Güç yoğunluğu P / A',
    eb_amin: 'Bu güç için en küçük eleman alanı',
    eb_pmax: 'Bu alanın taşıyabileceği en büyük güç',
    eb_cDensity: 'Güç yoğunluğu ≤ {lim}',
    eb_pdNote: 'Güç yoğunluğu için bir sınır girilmedi. İzin verilen değer malzemeye, kartın yapısına ve ısının nasıl atıldığına bağlıdır; malzeme tedarikçisinden alın.',
    eb_blkTemp: 'Sıcaklık',
    eb_rT: 'Sıcaklık değişiminden sonraki direnç R(T)',
    eb_rTSub: '{v} · ΔT = {dt} için {p}',
    eb_tempNote: 'Doğrusal bir yaklaşımdır: TCR’nin bu sıcaklık aralığında sabit kaldığı varsayılır. TCR’yi malzeme tedarikçisinden alın.',
    eb_blkNotes: 'Notlar',
    eb_note1: 'Formül, akımın L boyunca aktığı düz, dikdörtgen bir eleman içindir. Kıvrımlı (serpantin) elemanlarda köşeler tam kare saymaz.',
    eb_note2: 'Gerçek uzunluğu, sonlandırmaların direnç katmanına bindirmesi ve bakırın aşındırılması belirler; çizimdeki L ile üretilen L aynı olmayabilir.',
    eb_note3: 'Düğmelerdeki 10, 25, 50, 100 ve 250 Ω/kare, yaygın bir ürün ailesinin standart tabaka dirençleridir; başka malzemeler başka değerler sunar.',
    eb_note4: 'Tolerans ve güç sınırlarını malzeme tedarikçisi ile PCB üreticisi verir; bu sayfadaki varsayılanlar onların yerini tutmaz.',

    warn_eb_small: 'En küçük ölçü {v}: {lim} değerinin altındaki bir direnç elemanını aşındırmak zordur ve küçük bir boyut sapması bile direnci çok değiştirir. PCB üreticinize üretebildiği en küçük eleman ölçüsünü sorun.',
    warn_eb_fewSq: 'Kare sayısı {n}; {lim} değerinin altında. Bu kadar kısa bir elemanda direnci büyük ölçüde sonlandırmalar (pad geçişi ve bindirme) belirler; hesaplanan değer yalnızca yaklaşıktır. Daha düşük bir tabaka direnci seçerek elemanı uzatın.',
    warn_eb_manySq: 'Kare sayısı {n}; {lim} değerinin üstünde. Bu kadar uzun bir eleman pratikte kıvrımlı (serpantin) çizilir; köşeler tam kare saymadığı için düz eleman formülü orada geçerli olmaz. Daha yüksek bir tabaka direnci seçin ya da serpantini köşeleriyle birlikte hesaplayın.',
    warn_eb_dimTol: 'Boyut toleransı tek başına direnci {dim} artırabiliyor; bu, tabaka direnci toleransından ({rs}) büyük. Elemanı genişletin ve kare sayısını korumak için uzunluğu aynı oranda artırın: aynı boyut sapması o zaman daha az etkiler.',
    warn_eb_minZero: 'Boyut toleransı uzunluktan küçük değil: en kötü durumda iki sonlandırma birbirine değer, bu yüzden alt sınır 0 Ω alındı. Elemanı uzatın ya da boyut toleransını kontrol edin.',
    warn_eb_density: 'Güç yoğunluğu {pd}; izin verilen {lim} değerinin üstünde. Bu güç için eleman alanı en az {amin} olmalı (şimdi {a}): kare sayısını koruyarak L ve W’yi birlikte büyütün.',
    ok_eb_density: 'Güç yoğunluğu {pd}; izin verilen {lim} değerini aşmıyor.',
    warn_eb_tempOne: 'Sıcaklık hesabı için TCR ve ΔT birlikte girilmelidir; sıcaklıktaki direnç hesaplanmadı.',
    err_eb_positive: 'Tabaka direnci, genişlik ve uzunluk (ya da hedef direnç) sıfırdan büyük birer sayı olmalı.',
    err_eb_tol: 'Tabaka direnci toleransı %0 ile %100 arasında (%100 hariç), boyut toleransı sıfır ya da pozitif bir sayı olmalı.',
    err_eb_wTol: 'Boyut toleransı genişlikten küçük olmalı: W − d sıfır ya da negatif olduğunda en kötü durumda eleman tümüyle aşınır ve direncin üst sınırı kalmaz. Elemanı genişletin ya da boyut toleransını kontrol edin.',
    err_eb_power: 'Güç ve izin verilen güç yoğunluğu, girildiyse, sıfırdan büyük birer sayı olmalı.',
    err_eb_temp: 'TCR ve sıcaklık değişimi, girildiyse, birer sayı olmalı.',
    err_eb_range: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor ya da anlamını yitiriyor (ör. sıcaklıktaki direnç sıfırın altına iniyor); girdileri kontrol edin.',

    eb_sCheckR: 'Kontrol: bu uzunlukla direnç',
    eb_sRmax: 'En büyük direnç (en kötü durum)',
    eb_sRmin: 'En küçük direnç (en kötü durum)',
    eb_stepWcMax: 'Tabaka direnci en yüksek, eleman en uzun ve en dar iken.',
    eb_stepWcMin: 'Tabaka direnci en düşük, eleman en kısa ve en geniş iken.',
    eb_stepMinZero: 'Boyut toleransı uzunluktan küçük olmadığı için alt sınır sıfır alınır.',
    eb_sUp: 'Yukarı sapma',
    eb_sDown: 'Aşağı sapma',
    eb_sDim: 'Yalnızca boyut toleransının etkisi',
    eb_stepDim: 'Tabaka direnci tam değerinde, eleman en uzun ve en dar iken.',
    eb_sCheck: 'İzin verilen değerle karşılaştırma',
    eb_stepTcr: 'TCR, ppm/°C olarak girilir; 10⁻⁶ çarpanı ppm’i orana çevirir.',
    eb_stepsNote: 'En kötü durum, tabaka direncinin ve iki ölçünün aynı anda en olumsuz uçta olduğunu varsayar. İstatistiksel değer (RSS), birbirinden bağımsız sapmaların kareleri toplamının kareköküdür ve üretimdeki gerçek dağılıma daha yakındır.',
    eb_plWc: 'En kötü durumda yukarı sapma',
    eb_orgIdea: 'Özdirenci ρ, kalınlığı t olan bir filmde akım L boyunca akar ve t · W kesitinden geçer. Her iletkende olduğu gibi direnç uzunlukla artar, kesitle azalır:',
    eb_orgSheet: 'ρ / t yalnızca katmana aittir, elemanın çizimine bağlı değildir: buna tabaka direnci denir ve Ω/kare ile verilir. Geriye çizimden gelen L / W oranı, yani kare sayısı kalır. L = W olan bir karenin direnci, kenarı ne olursa olsun Rs’dir:',
    eb_orgLimits: 'Geçerlilik: film her yerde aynı kalınlıkta ve aynı özdirençte olmalı, akım eleman boyunca düz akmalıdır. Köşelerde, sonlandırmaların hemen yanında ve çok kısa elemanlarda akım düzgün dağılmaz; formül orada yalnızca yaklaşık sonuç verir.',

    eb_dgAria: 'İki bakır sonlandırma arasındaki direnç elemanının üstten görünümü: L ve W ölçüleri işaretli, eleman karelere bölünmüş',
    eb_dgTitle: 'üstten görünüm · ölçekli',
    eb_dgTitleNts: 'üstten görünüm · ölçekli değil',
    eb_dgCu: 'bakır sonlandırma (pad)',
    eb_dgEl: 'direnç elemanı',
    eb_dgSq: 'kare sınırı',
    eb_dgStep: 'çizgi başına {n} kare',
  },
  en: {
    eb_solveR: 'Resistance R',
    eb_solveL: 'Length L',
    eb_secEl: 'Resistor element',
    eb_rs: 'Sheet resistance Rs (Ω/sq)',
    eb_rsInfo: 'Resistance of one square of the resistive layer; it is the same whatever the size of the square. It depends on the material and the thickness of the layer and is given by the material supplier. The chips 10, 25, 50, 100 and 250 Ω/sq are the standard values of one common product family; other materials offer other values.',
    eb_l: 'Length L',
    eb_lInfo: 'The dimension along the current: the distance between the facing edges of the two copper terminations (pads).',
    eb_w: 'Width W',
    eb_wInfo: 'The dimension of the resistor element across the current.',
    eb_rt: 'Target resistance Rt',
    eb_secTol: 'Tolerances',
    eb_rst: 'Sheet resistance tolerance (±)',
    eb_dt: 'Dimensional tolerance (±)',
    eb_dtInfo: 'How far L and W may each deviate from nominal after fabrication. The same ± value is applied to both dimensions.',
    eb_tolNote: 'The default tolerances are starting values only, not the values of a standard or of a manufacturer. Take the sheet resistance tolerance from your material supplier and the dimensional tolerance from your fabricator.',
    eb_secPow: 'Power and temperature',
    eb_pw: 'Power dissipated in the element P',
    eb_pd: 'Allowed power density',
    eb_pdHint: 'It depends on the material and the board, so there is no default: enter the value your material supplier gives. Left empty, only the power density is calculated.',
    eb_tcr: 'Temperature coefficient of resistance TCR',
    eb_dT: 'Temperature change ΔT',
    eb_dTHint: 'With both TCR and ΔT given, the resistance after the temperature change is calculated. Either may be negative.',

    eb_r: 'Resistance R',
    eb_lOut: 'Required length L',
    eb_n: 'Number of squares N',
    eb_uN: 'squares',
    eb_uSq: 'Ω/sq',
    eb_heroTol: '{min} … {max} · worst case',
    eb_heroFor: 'for {r} · {other}',
    eb_area: 'Element area A',
    eb_blkTol: 'Tolerance window',
    eb_tolRange: 'Worst case: smallest … largest resistance',
    eb_tolWc: 'Worst-case deviation',
    eb_tolRss: 'Statistical tolerance (RSS)',
    eb_tolParts: 'Contributions: sheet resistance / length / width',
    eb_dom: 'The largest contribution is the {who} tolerance (±{p}).',
    eb_domTie: 'The largest contributions are the {who} tolerances (±{p} each).',
    eb_whoSheet: 'sheet resistance',
    eb_whoLength: 'length',
    eb_whoWidth: 'width',
    eb_and: 'and',
    eb_blkPow: 'Power',
    eb_pdens: 'Power density P / A',
    eb_amin: 'Smallest element area for this power',
    eb_pmax: 'Largest power this area can carry',
    eb_cDensity: 'Power density ≤ {lim}',
    eb_pdNote: 'No limit was entered for the power density. The allowed value depends on the material, the board construction and how the heat is removed; take it from the material supplier.',
    eb_blkTemp: 'Temperature',
    eb_rT: 'Resistance after the temperature change R(T)',
    eb_rTSub: '{v} · {p} for ΔT = {dt}',
    eb_tempNote: 'A linear approximation: TCR is assumed constant over this temperature range. Take TCR from the material supplier.',
    eb_blkNotes: 'Notes',
    eb_note1: 'The formula is for a straight rectangular element with the current along L. In a serpentine the corners do not count as full squares.',
    eb_note2: 'The real length is set by the overlap of the terminations on the resistive layer and by the etch of the copper; the L that is drawn and the L that is made may differ.',
    eb_note3: 'The chips 10, 25, 50, 100 and 250 Ω/sq are the standard sheet resistivities of one common product family; other materials offer other values.',
    eb_note4: 'Tolerances and power limits come from the material supplier and the fabricator; the defaults on this page do not replace them.',

    warn_eb_small: 'The smallest dimension is {v}: a resistor element below {lim} is hard to etch, and even a small dimensional error changes the resistance a lot. Ask your fabricator for the smallest element size they can make.',
    warn_eb_fewSq: 'The number of squares is {n}, below {lim}. In an element this short the terminations (pad transition and overlap) largely set the resistance; the calculated value is approximate only. Choose a lower sheet resistance and make the element longer.',
    warn_eb_manySq: 'The number of squares is {n}, above {lim}. An element this long is drawn as a serpentine in practice; its corners do not count as full squares, so the formula for a straight element no longer applies. Choose a higher sheet resistance, or calculate the serpentine with its corners.',
    warn_eb_dimTol: 'The dimensional tolerance alone can raise the resistance by {dim}, more than the sheet resistance tolerance ({rs}). Make the element wider and lengthen it by the same factor to keep the number of squares: the same dimensional error then matters less.',
    warn_eb_minZero: 'The dimensional tolerance is not smaller than the length: in the worst case the two terminations touch, so the lower limit was taken as 0 Ω. Make the element longer or check the dimensional tolerance.',
    warn_eb_density: 'The power density is {pd}, above the allowed {lim}. For this power the element area must be at least {amin} (now {a}): enlarge L and W together, keeping the number of squares.',
    ok_eb_density: 'The power density is {pd}; it does not exceed the allowed {lim}.',
    warn_eb_tempOne: 'The temperature calculation needs both TCR and ΔT; the resistance at temperature was not calculated.',
    err_eb_positive: 'Sheet resistance, width and length (or the target resistance) must be numbers greater than zero.',
    err_eb_tol: 'The sheet resistance tolerance must be between 0 % and 100 % (100 % excluded), the dimensional tolerance zero or a positive number.',
    err_eb_wTol: 'The dimensional tolerance must be smaller than the width: with W − d zero or negative the element is etched away completely in the worst case and the resistance has no upper limit. Make the element wider or check the dimensional tolerance.',
    err_eb_power: 'The power and the allowed power density, when given, must be numbers greater than zero.',
    err_eb_temp: 'TCR and the temperature change, when given, must be numbers.',
    err_eb_range: 'With these values the result leaves the number range or stops making sense (e.g. a resistance at temperature below zero); check the inputs.',

    eb_sCheckR: 'Check: resistance with this length',
    eb_sRmax: 'Largest resistance (worst case)',
    eb_sRmin: 'Smallest resistance (worst case)',
    eb_stepWcMax: 'Sheet resistance at its highest, element at its longest and narrowest.',
    eb_stepWcMin: 'Sheet resistance at its lowest, element at its shortest and widest.',
    eb_stepMinZero: 'The dimensional tolerance is not smaller than the length, so the lower limit is taken as zero.',
    eb_sUp: 'Upward deviation',
    eb_sDown: 'Downward deviation',
    eb_sDim: 'Effect of the dimensional tolerance alone',
    eb_stepDim: 'Sheet resistance at its nominal value, element at its longest and narrowest.',
    eb_sCheck: 'Comparison with the allowed value',
    eb_stepTcr: 'TCR is entered in ppm/°C; the factor 10⁻⁶ turns ppm into a ratio.',
    eb_stepsNote: 'The worst case assumes that the sheet resistance and both dimensions sit at their least favourable extreme at once. The statistical value (RSS) is the root of the sum of the squares of independent deviations and is closer to the real spread in production.',
    eb_plWc: 'Worst-case upward deviation',
    eb_orgIdea: 'In a film of resistivity ρ and thickness t the current flows along L and passes through the cross-section t · W. As in any conductor, the resistance grows with the length and falls with the cross-section:',
    eb_orgSheet: 'ρ / t belongs to the layer alone and does not depend on how the element is drawn: it is called the sheet resistance and is given in Ω/sq. What remains is the ratio L / W from the drawing, the number of squares. A square with L = W has the resistance Rs whatever its size:',
    eb_orgLimits: 'Validity: the film must have the same thickness and resistivity everywhere, and the current must flow straight along the element. In corners, right next to the terminations and in very short elements the current is not evenly spread; there the formula is approximate only.',

    eb_dgAria: 'Top view of the resistor element between its two copper terminations, with L and W dimensioned and the element divided into its squares',
    eb_dgTitle: 'top view · to scale',
    eb_dgTitleNts: 'top view · not to scale',
    eb_dgCu: 'copper termination (pad)',
    eb_dgEl: 'resistor element',
    eb_dgSq: 'square boundary',
    eb_dgStep: '{n} squares per line',
  },
};

const LEN = ['mm', 'mil'];

// Display. Negative values (a downward deviation, a negative TCR) carry a real minus sign.
const n = (x, sig = 4) => fmt(x, sig).replace('-', '−');
const mmT = (x, sig = 4) => `${n(x, sig)} mm`;
const milT = (x, sig = 4) => `${n(x / MM_PER_MIL, sig)} mil`;
const both = (x) => (isImperial() ? `${milT(x)} · ${mmT(x)}` : `${mmT(x)} · ${milT(x)}`);
const short = (x) => (isImperial() ? milT(x, 3) : mmT(x, 3));
const otherT = (x) => (isImperial() ? mmT(x) : milT(x));
const inUnit = (x) => n(isImperial() ? x / MM_PER_MIL : x);
const unitHtml = () => `<span class="u">${isImperial() ? 'mil' : 'mm'}</span>`;
const ohmT = (x, sig = 4) => si(x, 'Ω', sig);
const mm2T = (x) => `${n(x)} mm²`;
const densT = (x) => `${n(x)} mW/mm²`;
/** A percentage in the current locale (13.29% / %13,29); `signed` adds the plus sign. */
const pctT = (x, signed = false) => new Intl.NumberFormat(locale(), {
  style: 'percent', maximumSignificantDigits: 4, useGrouping: false, signDisplay: signed ? 'exceptZero' : 'auto',
}).format(x / 100).replace('-', '−');

// ---------------------------------------------------------------------------
// Diagram: top view of the element between its two copper terminations
// ---------------------------------------------------------------------------

const clamp = (x, lo, hi) => (x > hi ? hi : x >= lo ? x : lo);
const n1 = (x) => Math.round(x * 10) / 10;
/** Squares per division line: every square up to 50, then every 2nd, 5th, 10th … */
const LINE_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const MAX_LINES = 50;
/** Without a result: the default element (two squares), labelled with symbols. */
const SKETCH = { lengthMm: 1, widthMm: 0.5, squares: 2 };

function draw(d, live) {
  const CX = 196; // centre of the element
  const CY = 98;
  const MAXW = 240; // room for the length
  const MAXH = 80; // room for the width
  const MINPX = 6; // up to 40 squares (or 1/13 of one) are drawn to scale
  const PADW = 28; // drawn length of a termination (not an input)
  const STUB = 16;
  // To scale; with extreme proportions the smaller side is kept visible.
  const s = Math.min(MAXW / d.lengthMm, MAXH / d.widthMm);
  const toScale = d.lengthMm * s >= MINPX && d.widthMm * s >= MINPX;
  const wEl = clamp(d.lengthMm * s, MINPX, MAXW);
  const hEl = clamp(d.widthMm * s, MINPX, MAXH);
  const x0 = CX - wEl / 2;
  const x1 = CX + wEl / 2;
  const yT = CY - hEl / 2;
  const yB = CY + hEl / 2;
  const cls = live ? 'val' : 'sym';
  const lbl = (sym, mm) => (live ? `${sym} = ${short(mm)}` : sym);
  const pass = live ? d.power?.pass : null;
  const fill = pass === true ? 'zone-ok' : pass === false ? 'zone-bad' : 'zone';
  const element = (x, y, w, h) => rect(x, y, w, h, fill) + (fill === 'zone' ? rect(x, y, w, h, 'line') : '');

  // Terminations with a piece of trace, then the element between them.
  const stubH = Math.min(hEl, 10);
  let b = rect(x0 - PADW - STUB, CY - stubH / 2, STUB, stubH, 'cu') + rect(x1 + PADW, CY - stubH / 2, STUB, stubH, 'cu')
    + rect(x0 - PADW, yT, PADW, hEl, 'cu') + rect(x1, yT, PADW, hEl, 'cu')
    + element(x0, yT, wEl, hEl);

  // The squares: a line after every whole square (or every 2nd, 5th … when there are many);
  // what is left after the last line is the partial square of a fractional N.
  const N = d.squares;
  const sqW = wEl / N; // drawn length of one square
  const step = LINE_STEPS.find((k) => N / k <= MAX_LINES);
  let lines = '';
  if (step) for (let k = step; k < N - 1e-9; k += step) lines += `M${n1(x0 + k * sqW)},${n1(yT)}V${n1(yB)}`;
  if (lines) b += path(lines, 'leader');
  if (step === 1 && sqW >= 16 && hEl >= 16) {
    const whole = Math.floor(N + 1e-9);
    for (let k = 1; k <= whole; k++) b += text(x0 + (k - 0.5) * sqW, CY + 4, String(k));
    const rest = N - whole;
    if (rest > 1e-6 && rest * sqW >= 22) b += text(x0 + (whole + rest / 2) * sqW, CY + 4, n(rest, 2));
  }

  // Direction of the current, and the two dimensions.
  const xDim = x1 + PADW + STUB + 12;
  b += arrow(CX - 22, yT - 12, CX + 22, yT - 12, { cls: 'flow', headCls: 'arrow flow' })
    + text(CX - 28, yT - 8, 'I', { cls: 'sym', anchor: 'end' })
    + dimH(x0, x1, yB + 16, lbl('L', d.lengthMm), { below: true, extFrom: yB + 2, cls })
    + dimV(yT, yB, xDim, lbl('W', d.widthMm), { extFrom: x1 + PADW + 2, cls });

  // Caption, the result in one line, legend.
  b += text(8, 14, t(toScale ? 'eb_dgTitle' : 'eb_dgTitleNts'), { cls: 'title', anchor: 'start' })
    + text(8, 184, live ? `N = L / W = ${n(N)} · R = Rs · N = ${ohmT(d.resistanceOhm)}` : 'N = L / W · R = Rs · N', { cls, anchor: 'start' })
    + rect(8, 195, 11, 10, 'cu') + text(24, 204, t('eb_dgCu'), { anchor: 'start' })
    + element(170, 195, 11, 10) + text(186, 204, t('eb_dgEl'), { anchor: 'start' });
  if (lines) b += path('M300,200H314', 'leader') + text(320, 204, step === 1 ? t('eb_dgSq') : t('eb_dgStep', { n: String(step) }), { anchor: 'start' });
  const out = svg(480, 214, b, t('eb_dgAria'), { wide: true });
  return /NaN|Infinity|undefined/.test(out) ? null : out;
}

function diagram(v, u, r) {
  return (r && draw(r, true)) || draw(SKETCH, false);
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

const REFS = [
  'Sheet resistance: R = Rs · L / W (definition; resistivity over film thickness)',
  'Ohmega Technologies, OhmegaPly design guide (standard sheet resistivities)',
];

// The engine works in mm, so the steps use mm whatever unit a length was entered in.
const nq = (x, sig = 4) => tx(n(x, sig));
const mmq = (x) => tx(mmT(x));
const ohmq = (x, sig = 4) => tx(ohmT(x, sig));
const pq = (x) => tx(`${n(x)} %`);
const sq = (s) => `{(${s})}^{2}`;
/** A value that may be negative, in parentheses when it is. */
const par = (x, q) => (x < 0 ? `(${q})` : q);

function ebSteps(r) {
  const byLength = r.solve === 'l';
  const tol = r.tol;
  const Rs = tx(`${n(r.sheetOhm)} ${t('eb_uSq')}`);
  const L = mmq(r.lengthMm);
  const W = mmq(r.widthMm);
  const d = mmq(r.dimTolMm);
  const p = pq(r.sheetTolPct);
  const N = nq(r.squares);
  const R = ohmq(r.resistanceOhm);
  const R6 = ohmq(r.resistanceOhm, 6); // deviations are small differences: more digits
  const A = tx(mm2T(r.areaMm2));
  const pw = r.power;
  const hasP = !!pw && pw.powerW !== null;
  const hasLim = !!pw && pw.limitMwMm2 !== null;
  const P = hasP ? tx(si(pw.powerW, 'W')) : '';
  const lim = hasLim ? tx(densT(pw.limitMwMm2)) : '';
  const tmp = r.temp;
  return steps([
    byLength && { label: 'eb_lOut', sym: 'L = \\frac{R_t \\cdot W}{R_s}', num: `\\frac{${ohmq(r.targetOhm)} \\cdot ${W}}{${Rs}}`, res: L },
    { label: 'eb_n', sym: 'N = \\frac{L}{W}', num: `\\frac{${L}}{${W}}`, res: N },
    byLength
      ? { label: 'eb_sCheckR', sym: 'R = R_s \\cdot N', num: `${Rs} \\cdot ${N}`, res: R }
      : { label: 'eb_r', sym: 'R = R_s \\cdot \\frac{L}{W}', num: `${Rs} \\cdot \\frac{${L}}{${W}}`, res: R },
    { label: 'eb_area', sym: 'A = L \\cdot W', num: `${L} \\cdot ${W}`, res: A },
    { label: 'eb_sRmax', sym: 'R_{max} = R_s \\cdot (1 + p) \\cdot \\frac{L + d}{W − d}',
      num: `${Rs} \\cdot (1 + ${p}) \\cdot \\frac{${L} + ${d}}{${W} − ${d}}`, res: ohmq(tol.maxOhm), note: 'eb_stepWcMax' },
    tol.minZero
      ? { label: 'eb_sRmin', sym: `R_{min} = ${ohmq(0)}`, note: 'eb_stepMinZero' }
      : { label: 'eb_sRmin', sym: 'R_{min} = R_s \\cdot (1 − p) \\cdot \\frac{L − d}{W + d}',
        num: `${Rs} \\cdot (1 − ${p}) \\cdot \\frac{${L} − ${d}}{${W} + ${d}}`, res: ohmq(tol.minOhm), note: 'eb_stepWcMin' },
    { label: 'eb_sUp', sym: '\\frac{R_{max}}{R} − 1', num: `\\frac{${ohmq(tol.maxOhm, 6)}}{${R6}} − 1`, res: pq(tol.maxPct) },
    { label: 'eb_sDown', sym: '\\frac{R_{min}}{R} − 1', num: `\\frac{${ohmq(tol.minOhm, 6)}}{${R6}} − 1`, res: pq(tol.minPct) },
    { label: 'eb_tolRss', sym: `\\sqrt{p^{2} + ${sq('\\frac{d}{L}')} + ${sq('\\frac{d}{W}')}}`,
      num: `\\sqrt{${sq(p)} + ${sq(`\\frac{${d}}{${L}}`)} + ${sq(`\\frac{${d}}{${W}}`)}}`, res: pq(tol.rssPct) },
    { label: 'eb_sDim', sym: '\\frac{L + d}{L} \\cdot \\frac{W}{W − d} − 1',
      num: `\\frac{${L} + ${d}}{${L}} \\cdot \\frac{${W}}{${W} − ${d}} − 1`, res: pq(tol.dimPct), note: 'eb_stepDim' },
    hasP && { label: 'eb_pdens', sym: 'P_A = \\frac{P}{A}', num: `\\frac{${P}}{${A}}`, res: tx(densT(pw.densityMwMm2)) },
    hasP && hasLim && { label: 'eb_sCheck', sym: `P_A = ${tx(densT(pw.densityMwMm2))} ${pw.pass ? '\\le' : '>'} P_{A,max} = ${lim}` },
    hasP && hasLim && { label: 'eb_amin', sym: 'A_{min} = \\frac{P}{P_{A,max}}', num: `\\frac{${P}}{${lim}}`, res: tx(mm2T(pw.minAreaMm2)) },
    hasLim && { label: 'eb_pmax', sym: 'P_{max} = P_{A,max} \\cdot A', num: `${lim} \\cdot ${A}`, res: tx(si(pw.maxPowerW, 'W')) },
    tmp && { label: 'eb_rT', sym: 'R_T = R \\cdot (1 + TCR \\cdot ΔT \\cdot 10^{−6})',
      num: `${R} \\cdot (1 + ${par(tmp.tcrPpm, nq(tmp.tcrPpm))} \\cdot ${par(tmp.deltaC, tx(`${n(tmp.deltaC)} °C`))} \\cdot 10^{−6})`,
      res: ohmq(tmp.resistanceOhm, 6), note: 'eb_stepTcr' },
  ], {
    note: 'eb_stepsNote',
    refs: REFS,
    where: [
      ['R_s', 'eb_rs', 'rs'],
      byLength ? ['R_t', 'eb_rt', 'rt'] : ['L', 'eb_l', 'l'],
      ['W', 'eb_w', 'w'],
      ['p', 'eb_rst', 'rst'],
      ['d', 'eb_dt', 'dt'],
      hasP && ['P', 'eb_pw', 'pw'],
      hasLim && ['P_{A,max}', 'eb_pd', 'pd'],
      tmp && ['TCR', 'eb_tcr', 'tcr'],
      tmp && ['ΔT', 'eb_dT', 'dT'],
    ],
  });
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const note = (key) => `<p class="note">${esc(t(key))}</p>`;
const WHO = { sheet: 'eb_whoSheet', length: 'eb_whoLength', width: 'eb_whoWidth' };

/** One sentence naming the largest contribution to the tolerance (several when they are equal). */
function dominantText(tol) {
  const names = tol.dominant.map((k) => t(WHO[k]));
  if (!names.length) return '';
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} ${t('eb_and')} ${names[names.length - 1]}`;
  const share = { sheet: tol.sheetPct, length: tol.lengthPct, width: tol.widthPct }[tol.dominant[0]];
  return t(names.length === 1 ? 'eb_dom' : 'eb_domTie', { who, p: pctT(share) });
}

function render(r) {
  if (!r.ok) return invalid(r.errors);
  const tol = r.tol;
  const pw = r.power;
  const hasP = !!pw && pw.powerW !== null;
  const hasLim = !!pw && pw.limitMwMm2 !== null;
  const density = hasP && hasLim ? { pd: densT(pw.densityMwMm2), lim: densT(pw.limitMwMm2), amin: mm2T(pw.minAreaMm2), a: mm2T(r.areaMm2) } : {};
  const verdict = pw?.pass === true ? messages('ok', ['eb_density'], { eb_density: density }) : '';
  const warn = messages('warn', r.warnings, {
    eb_small: { v: short(Math.min(r.lengthMm, r.widthMm)), lim: short(MIN_FEATURE_MM) },
    eb_fewSq: { n: n(r.squares, 3), lim: n(SQUARES_MIN) },
    eb_manySq: { n: n(r.squares, 3), lim: n(SQUARES_MAX) },
    eb_dimTol: { dim: pctT(tol.dimPct), rs: `±${pctT(tol.sheetPct)}` },
    eb_density: density,
  });
  const dom = dominantText(tol);
  const tmp = r.temp;
  return heroes([
    r.solve === 'l'
      ? ['eb_lOut', `${esc(inUnit(r.lengthMm))} ${unitHtml()}`, esc(t('eb_heroFor', { r: ohmT(r.resistanceOhm), other: otherT(r.lengthMm) }))]
      : ['eb_r', siHtml(r.resistanceOhm, 'Ω'), esc(t('eb_heroTol', { min: ohmT(tol.minOhm), max: ohmT(tol.maxOhm) }))],
    ['eb_n', `${esc(n(r.squares))} <span class="u">${esc(t('eb_uN'))}</span>`, 'N = L / W'],
  ])
    + verdict + warn
    + ebSteps(r)
    // Where R = Rs·L/W comes from: resistivity over thickness belongs to the layer, L/W to the drawing.
    + origin([
      'eb_orgIdea',
      { tex: 'R = ρ \\cdot \\frac{L}{t \\cdot W}' },
      'eb_orgSheet',
      { tex: 'R_s = \\frac{ρ}{t} \\to R = R_s \\cdot \\frac{L}{W} = R_s \\cdot N' },
      'eb_orgLimits',
    ], { refs: REFS })
    + block('results', rows([
      ['eb_r', esc(ohmT(r.resistanceOhm, 5)), true],
      ['eb_l', esc(both(r.lengthMm)), r.solve === 'l'],
      ['eb_w', esc(both(r.widthMm))],
      ['eb_n', esc(n(r.squares))],
      ['eb_area', esc(mm2T(r.areaMm2))],
    ]))
    + block('eb_blkTol', rows([
      ['eb_tolRange', esc(`${ohmT(tol.minOhm, 5)} … ${ohmT(tol.maxOhm, 5)}`), true],
      ['eb_tolWc', esc(`${pctT(tol.minPct, true)} … ${pctT(tol.maxPct, true)}`)],
      ['eb_tolRss', esc(`±${pctT(tol.rssPct)}`)],
      ['eb_tolParts', esc(`±${pctT(tol.sheetPct)} / ±${pctT(tol.lengthPct)} / ±${pctT(tol.widthPct)}`)],
    ]) + (dom ? `<p class="note">${esc(dom)}</p>` : ''))
    + (pw ? block('eb_blkPow', rows([
      hasP && ['eb_pdens', esc(densT(pw.densityMwMm2)), true],
      hasLim && ['eb_pd', esc(densT(pw.limitMwMm2))],
      hasP && hasLim && ['eb_amin', esc(mm2T(pw.minAreaMm2))],
      hasLim && ['eb_pmax', esc(si(pw.maxPowerW, 'W'))],
    ]) + (hasP && hasLim
      ? checks([[pw.pass, esc(t('eb_cDensity', { lim: densT(pw.limitMwMm2) })), esc(`P / A = ${densT(pw.densityMwMm2)}`)]])
      : '') + (hasLim ? '' : note('eb_pdNote'))) : '')
    + (tmp ? block('eb_blkTemp', rows([
      ['eb_rT', esc(t('eb_rTSub', { v: ohmT(tmp.resistanceOhm, 6), dt: `${n(tmp.deltaC)} °C`, p: pctT(tmp.changePct, true) })), true],
    ]) + note('eb_tempNote')) : '')
    + block('eb_blkNotes', note('eb_note1') + note('eb_note2') + note('eb_note3') + note('eb_note4'));
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const findsLength = (v) => v.solve === 'l';
const lenField = (key, label, def, extra = {}) => ({ key, type: 'number', label, default: def, units: LEN, pref: 'length', ...extra });

export default {
  id: 'embresistor',
  strings,
  // Parameter plot (ui/sweep.js): results that can be drawn against one input.
  // The answer of the mode comes first: the resistance, or the length for a target
  // (where the resistance is an input and the target takes the place of the length).
  plot: {
    x: ['l', 'rt', 'w', 'rs'],
    y: [
      { key: 'r', label: 'eb_r', unit: 'Ω', get: (r) => (r.solve === 'l' ? NaN : r.resistanceOhm) },
      { key: 'len', label: 'eb_lOut', unit: () => (isImperial() ? 'mil' : 'mm'), get: (r) => (r.solve !== 'l' ? NaN : isImperial() ? r.lengthMm / MM_PER_MIL : r.lengthMm) },
      { key: 'n', label: 'eb_n', unit: '', get: (r) => r.squares },
      { key: 'rmax', label: 'eb_sRmax', unit: 'Ω', get: (r) => r.tol.maxOhm },
      { key: 'rmin', label: 'eb_sRmin', unit: 'Ω', get: (r) => r.tol.minOhm },
      { key: 'wc', label: 'eb_plWc', unit: '%', get: (r) => r.tol.maxPct },
      { key: 'rss', label: 'eb_tolRss', unit: '%', get: (r) => r.tol.rssPct },
    ],
  },
  diagram,
  render,
  sections: [
    {
      title: 'eb_secEl',
      fields: [
        { key: 'solve', type: 'choice', label: 'mode', default: 'r',
          options: [{ value: 'r', label: 'eb_solveR' }, { value: 'l', label: 'eb_solveL' }] },
        // The unit (Ω per square) is part of the label: it is written differently in Turkish and English.
        { key: 'rs', type: 'number', label: 'eb_rs', default: 100, info: 'eb_rsInfo',
          presets: STANDARD_SHEETS.map((x) => ({ label: String(x), value: x })) },
        { key: 'rt', type: 'number', label: 'eb_rt', default: 200, units: ['ohm'], si: true, show: findsLength },
        lenField('l', 'eb_l', 1, { info: 'eb_lInfo', show: (v) => !findsLength(v) }),
        lenField('w', 'eb_w', 0.5, { info: 'eb_wInfo' }),
      ],
    },
    {
      title: 'eb_secTol',
      note: 'eb_tolNote',
      fields: [
        { key: 'rst', type: 'number', label: 'eb_rst', default: SHEET_TOL_PCT, units: ['pct'], valid: 'nonneg', max: 50 },
        lenField('dt', 'eb_dt', DIM_TOL_MM, { valid: 'nonneg', info: 'eb_dtInfo' }),
      ],
    },
    {
      title: 'eb_secPow',
      optional: true,
      collapsible: true,
      fields: [
        { key: 'pw', type: 'number', label: 'eb_pw', default: '', units: ['mW', 'W'], optional: true },
        { key: 'pd', type: 'number', label: 'eb_pd', default: '', units: ['mW/mm²'], optional: true, hint: 'eb_pdHint' },
        { key: 'tcr', type: 'number', label: 'eb_tcr', default: '', units: ['ppm/°C'], optional: true, valid: 'any' },
        { key: 'dT', type: 'number', label: 'eb_dT', default: '', units: ['C'], optional: true, valid: 'any', hint: 'eb_dTHint' },
      ],
    },
  ],

  compute(v, u) {
    // A required length left empty stays NaN and is reported as an error;
    // an optional field left empty is NaN too and is passed on as "not given".
    const mm = (k) => (lengthUnits.includes(u?.[k]) ? toMm(v[k], u[k]) : NaN);
    const opt = (x) => (Number.isFinite(x) ? x : undefined);
    return embResistor({
      solve: v.solve,
      sheetOhm: v.rs,
      lengthMm: mm('l'),
      widthMm: mm('w'),
      targetOhm: v.rt,
      sheetTolPct: v.rst,
      dimTolMm: mm('dt'),
      // An embedded resistor dissipates milliwatts: mW unless watts are chosen.
      powerW: Number.isFinite(v.pw) ? v.pw * (u?.pw === 'W' ? 1 : 1e-3) : undefined,
      limitMwMm2: opt(v.pd),
      tcrPpm: opt(v.tcr),
      deltaC: opt(v.dT),
    });
  },
};
