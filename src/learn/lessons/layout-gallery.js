import { figureFrom } from '../figures.js';
import { text, rect, path, polygon, circle, arrow, callout } from '../../ui/svg.js';

const S = {
  tr: {
    dcCap: 'Dekuplaj kondansatörü, üstten görünüş. Solda: pin önce besleme viasına bağlanmış, kondansatör uzun ve ince bir yan dalın ucunda; kırmızı alan hızlı akımın dolaştığı döngüdür. Sağda: pin → kondansatör padi → via; bakır kısa ve geniş, toprak viası kondansatörün öbür padinin dibinde, döngü (yeşil) küçük.',
    dcThin: 'uzun, ince iz',
    dcWide: 'kısa, geniş',
    dcBad: '✗ önce via, C yan dalda',
    dcGood: '✓ pin → C → via, kısa',
    psCap: 'Toprak düzlemi (açık bakır) ve içindeki yarık, üstten görünüş; kesikli çizgi dönüş akımıdır (görünsün diye izin yanına çizildi). Solda: iz yarığın üzerinden geçer; dönüş akımı yarığın ucundan dolanır ve kırmızı alan kadar bir döngü açılır. Sağda: iz yarığın ucundan dolaşır; dönüş akımı her yerde izin hemen altındadır.',
    sig: 'sinyal',
    slot: 'yarık',
    detour: 'dönüş akımı dolanır',
    under: 'dönüş izin altında',
    psBad: '✗ yarığın üzerinden',
    psGood: '✓ yarığın çevresinden',
    xtCap: 'Kristal ve iki yük kondansatörü, üstten görünüş. Solda: kristal uzakta, izler uzun ve eşit değil; öbür yüzdeki hızlı bir iz (kesikli) altlarından geçiyor ve kondansatörlerin toprağı uzun bir izle uzaktaki viaya gidiyor. Sağda: kristal ve kondansatörler pinlerin dibinde, toprak viası hemen yanlarında; yeşil bölgenin altında toprak kesintisiz, içinden başka iz geçmiyor.',
    xtal: 'kristal',
    fast: 'hızlı sinyal',
    solid: 'altında kesintisiz toprak',
    xtBad: '✗ uzak kristal, uzun izler',
    xtGood: '✓ kristal pinlerin dibinde',
    hlCap: 'İndirici (buck) regülatör, üstten görünüş. Solda: giriş kondansatörü CIN uzakta; CIN ile VIN ve GND pinlerinin çevrelediği sıcak döngü (kırmızı) büyük, geri besleme izi (FB) bobinin dibinden geçiyor. Sağda: CIN pinlerin tam karşısında, döngü (yeşil) küçük; FB izi çıkış kondansatöründen alınmış ve bobinden uzak dolaştırılmış.',
    hlBad: '✗ CIN uzakta, döngü büyük',
    hlGood: '✓ CIN pinde, döngü küçük',
    ppCap: 'Küçük bir çip parçanın (kesikli dış hat) padleri, üstten görünüş. Solda: sağdaki pad doğrudan döküme gömülü; ısı döküme kaçar (oklar), ince ize bağlı sol pad çok daha önce ısınır. Sağda: aynı pad döküme dört termal rölyef koluyla bağlı; iki pad benzer hızda ısınır.',
    ppThin: 'ince iz',
    pour: 'döküm',
    heat: 'ısı kaçar',
    relief: 'termal rölyef',
    ppBad: '✗ pad döküme gömülü',
    ppGood: '✓ termal rölyef',
    dpCap: 'Bir dönüşten sonra bir engelin (via) yanından geçip alıcıya giden diferansiyel çift, üstten görünüş. Solda: dönüşte iç iz kısa kalmış; izler vianın iki yanından ayrı dolaşıyor ve fark ancak uzak uçta, sıkışık bir kıvrımla kapatılıyor. Sağda: fark dönüşün hemen ardında iç ize eklenen tümseklerle kapatılmış; iki iz engelin aynı yanından, sabit aralıkla geçiyor.',
    dpSkew: 'fark burada',
    dpFar: 'telafi uzak uçta',
    dpSplit: 'çift ayrılıyor',
    dpBump: 'tümsek',
    dpKeep: 'çift birlikte',
    dpBad: '✗ ayrılan çift, geç telafi',
    dpGood: '✓ birlikte, telafi yerinde',
    kvCap: 'Şönt direnci (kesikli dış hat) ve padleri, üstten görünüş; akım I geniş bakırdan soldan sağa akar. Solda: ölçüm izleri akım taşıyan bakırdan, padlerin uzağından alınmış; kırmızıyla işaretli bakır parçalarının, padin ve lehimin direnci de ölçülür. Sağda: iki ince iz padlerin iç kenarlarından çıkar ve yükseltece çift olarak gider (Kelvin bağlantısı).',
    shunt: 'şönt',
    amp: 'yükselteç',
    kvExtra: '+ bakır, pad, lehim',
    kvIn: 'iç kenardan',
    kvBad: '✗ ölçüm bakırdan alınmış',
    kvGood: '✓ Kelvin bağlantısı',
    arCap: 'Tek ve kesintisiz toprak düzlemli bir kart, üstten görünüş; kesikli ok düzlemdeki dönüş akımıdır. Solda: gürültülü yük (kırmızı) güç girişinin karşı ucunda; dönüş akımı analog bölümün (yeşil) altından geçer. Sağda: yük güç girişinin yanında, analog bölüm öbür uçta; dönüş akımı kısa yoldan döner ve analog bölgeye uğramaz. Düzlem iki çizimde de bölünmemiştir.',
    ana: 'analog',
    load1: 'motor',
    load2: 'sürücüsü',
    ret: 'dönüş akımı',
    one: 'tek, kesintisiz GND düzlemi',
    arBad: '✗ dönüş, analogun altından',
    arGood: '✓ gürültülü ve sakin ayrı',
    tsCap: 'Konnektörden (J1) entegreye giden bir hat ve TVS diyotu, üstten görünüş; ok darbe akımının yoludur. Solda: TVS entegrenin dibinde, bir saplamanın ucunda ve toprağa uzun, ince bir izle bağlı; darbe bütün hattı kat eder. Sağda: hat konnektörün hemen ardında TVS’nin padinin üzerinden geçer, toprak viası padin dibindedir; seri direnç R ve entegre ondan sonra gelir.',
    surge: 'darbe',
    tsBad: '✗ TVS saplamada, GND uzun',
    tsGood: '✓ TVS hatta, via dibinde',
    nkCap: 'Yüksek akım yolu, üstten görünüş: koyu bakır üst katman, açık bakır öbür katman, sağda konnektörün (J1) delikli pini. Solda: geniş bakır ince bir ize ve tek bir viaya, pinde de ince bir girişe daralıyor (kırmızı). Sağda: genişlik yol boyunca aynı, katman değişiminde altı via var ve döküm pine tam genişlikte giriyor.',
    nk1b: 'ince iz, tek via',
    nk2b: 'ince pad girişi',
    nk1g: 'sabit genişlik, 6 via',
    nk2g: 'geniş pad girişi',
    nkBad: '✗ dar boğaz',
    nkGood: '✓ sabit kesit',
  },
  en: {
    dcCap: 'A decoupling capacitor, top view. Left: the pin goes to the supply via first and the capacitor hangs at the end of a long, thin side branch; the red area is the loop the fast current flows in. Right: pin → capacitor pad → via; short, wide copper, the ground via right at the capacitor’s other pad, and a small loop (green).',
    dcThin: 'long, thin trace',
    dcWide: 'short, wide',
    dcBad: '✗ via first, C on a branch',
    dcGood: '✓ pin → C → via, short',
    psCap: 'A ground plane (light copper) with a slot in it, top view; the dashed line is the return current (drawn beside the trace so that it shows). Left: the trace crosses the slot; the return current detours around the end of the slot and opens a loop the size of the red area. Right: the trace goes around the end of the slot; the return current stays right under it everywhere.',
    sig: 'signal',
    slot: 'slot',
    detour: 'return current detours',
    under: 'return under the trace',
    psBad: '✗ across the slot',
    psGood: '✓ around the slot',
    xtCap: 'A crystal and its two load capacitors, top view. Left: the crystal is far away and its traces are long and unequal; a fast trace on the other side (dashed) passes under them, and the capacitors’ ground runs through a long trace to a distant via. Right: crystal and capacitors right at the pins with the ground via next to them; under the green area the ground is unbroken and no other trace passes through.',
    xtal: 'crystal',
    fast: 'fast signal',
    solid: 'solid ground underneath',
    xtBad: '✗ far crystal, long traces',
    xtGood: '✓ crystal at the pins',
    hlCap: 'A buck regulator, top view. Left: the input capacitor CIN is far away; the hot loop enclosed by CIN and the VIN and GND pins (red) is large, and the feedback trace (FB) runs right along the inductor. Right: CIN directly across the pins, a small loop (green); the FB trace is taken from the output capacitor and routed away from the inductor.',
    hlBad: '✗ CIN far away, large loop',
    hlGood: '✓ CIN at pins, small loop',
    ppCap: 'The pads of a small chip part (dashed outline), top view. Left: the right-hand pad is flooded straight into the pour; heat escapes into the pour (arrows) and the left pad on its thin trace heats up much sooner. Right: the same pad joins the pour through four thermal relief spokes; both pads heat at a similar rate.',
    ppThin: 'thin trace',
    pour: 'pour',
    heat: 'heat escapes',
    relief: 'thermal relief',
    ppBad: '✗ pad sunk into the pour',
    ppGood: '✓ thermal relief',
    dpCap: 'A differential pair that turns a corner and then passes an obstacle (a via) on its way to the receiver, top view. Left: the inner trace is shorter after the corner; the traces go round the via on opposite sides and the difference is only made up at the far end, in a tight meander. Right: the difference is closed right after the corner with bumps on the inner trace; both traces pass the obstacle on the same side with a constant gap.',
    dpSkew: 'mismatch here',
    dpFar: 'tuned at the far end',
    dpSplit: 'the pair splits',
    dpBump: 'bump',
    dpKeep: 'kept together',
    dpBad: '✗ split pair, late tuning',
    dpGood: '✓ together, tuned in place',
    kvCap: 'A shunt resistor (dashed outline) and its pads, top view; the current I flows from left to right in the wide copper. Left: the sense traces tap the current-carrying copper away from the pads; the resistance of the copper sections marked in red, of the pad and of the solder joint is measured too. Right: two thin traces leave from the inner edges of the pads and run to the amplifier as a pair (Kelvin connection).',
    shunt: 'shunt',
    amp: 'amplifier',
    kvExtra: '+ copper, pad, solder',
    kvIn: 'inner edges',
    kvBad: '✗ sensed on power copper',
    kvGood: '✓ Kelvin connection',
    arCap: 'A board with one unbroken ground plane, top view; the dashed arrow is the return current in the plane. Left: the noisy load (red) is at the far end from the power entry; its return current flows under the analog section (green). Right: the load is next to the power entry and the analog section at the other end; the return current takes the short way and never visits the analog area. The plane is not split in either drawing.',
    ana: 'analog',
    load1: 'motor',
    load2: 'driver',
    ret: 'return current',
    one: 'one solid GND plane',
    arBad: '✗ return under the analog',
    arGood: '✓ noisy and quiet apart',
    tsCap: 'A line from the connector (J1) to the IC and its TVS diode, top view; the arrow is the path of the surge current. Left: the TVS sits at the IC, at the end of a stub, tied to ground by a long, thin trace; the surge travels the whole line. Right: right after the connector the line runs across the TVS pad, with the ground via at the pad; the series resistor R and the IC come after it.',
    surge: 'surge',
    tsBad: '✗ TVS on a stub, long GND',
    tsGood: '✓ TVS in line, via at pad',
    nkCap: 'A high-current path, top view: dark copper is the top layer, light copper the other layer, on the right the through-hole pin of the connector (J1). Left: the wide copper necks down to a thin trace and a single via, and to a thin entry at the pin (red). Right: the width stays the same along the path, six vias make the layer change and the pour enters the pin at full width.',
    nk1b: 'thin trace, one via',
    nk2b: 'thin pad entry',
    nk1g: 'constant width, 6 vias',
    nk2g: 'wide pad entry',
    nkBad: '✗ bottleneck',
    nkGood: '✓ constant cross-section',
  },
};

// ---------------------------------------------------------------------------
// Shared pieces. Every figure has two panels in local coordinates (200 wide):
// the wrong layout on the left, the right one on the right. All geometry is
// plain numbers; only the label strings depend on the language.
// ---------------------------------------------------------------------------

/** Current path (arrow) and return current in a plane (dashed arrow). */
const FLOW = { cls: 'flow', headCls: 'arrow flow' };
const RET = { cls: 'flow dash', headCls: 'arrow flow' };

/** Copper trace of stroke width w; dashed = on the other layer. */
const trace = (d, w, dashed = false) => `<path class="cutr${dashed ? ' dash' : ''}" style="stroke-width:${w}" d="${d}"/>`;
/** Via seen from above: copper pad with its hole. */
const via = (x, y, r = 5.5) => circle(x, y, r, 'cu') + circle(x, y, r * 0.4, 'hole');
/** Copper pad. */
const pad = (x, y, w, h) => rect(x, y, w, h, 'cu');
/** Small label and part name. */
const lbl = (x, y, s, anchor = 'middle') => text(x, y, s, { anchor, size: 10 });
const nm = (x, y, s, anchor = 'middle') => text(x, y, s, { cls: 'name', anchor, size: 11 });
/** Part outline with an optional name in its centre. */
const part = (x, y, w, h, name, size = 11) => rect(x, y, w, h, 'comp', ' rx="2"')
  + (name ? text(x + w / 2, y + h / 2 + 4, name, { cls: 'name', size }) : '');
/** Two-pad chip part; the pads are at the two ends of its long side. */
function chip(x, y, w, h) {
  const p = Math.round(Math.max(w, h) * 0.26);
  return rect(x, y, w, h, 'comp') + (h > w
    ? pad(x, y, w, p) + pad(x, y + h - p, w, p)
    : pad(x, y, p, h) + pad(x + w - p, y, p, h));
}

/** The figure: board area of height h per panel, the drawing and a verdict line below it. */
function two(h, caption, bad, good, vBad, vGood) {
  const panel = (x, body, verdict, ok) => `<g transform="translate(${x},0)">${
    rect(0, 6, 200, h, 'soft', ' rx="3"')}${body}${text(100, h + 22, verdict, { cls: ok ? 'okt' : 'badt' })}</g>`;
  return figureFrom(420, h + 32, caption, panel(6, bad, vBad, false) + panel(214, good, vGood, true));
}

// ---------------------------------------------------------------------------
// 1 · Decoupling capacitor behind the via
// ---------------------------------------------------------------------------

function decapVia(lang) {
  const s = S[lang] ?? S.en;
  const ic = part(10, 22, 50, 82) + nm(30, 67, 'IC')
    + lbl(56, 47, 'VDD', 'end') + lbl(56, 87, 'GND', 'end')
    + pad(60, 38, 12, 10) + pad(60, 78, 12, 10);
  // Pin → via first; the capacitor hangs on a thin branch with its own, distant ground via.
  const bad = polygon([[72, 43], [160, 43], [160, 106], [92, 83], [72, 83]], 'zone-bad') + ic
    + trace('M72,43H160V54', 2) + trace('M72,83H92', 2) + trace('M160,98V106', 2)
    + chip(150, 54, 20, 44) + nm(160, 80, 'C')
    + via(92, 43) + via(92, 83) + via(160, 106)
    + nm(92, 62, '3V3') + nm(92, 102, 'GND') + nm(168, 110, 'GND', 'start')
    + lbl(130, 32, s.dcThin);
  // Pin → capacitor pad → via, short and wide; ground via at the capacitor's other pad.
  const good = rect(72, 43, 26, 40, 'zone-ok') + ic
    + trace('M72,43H134', 8) + trace('M72,83H134', 8)
    + chip(88, 34, 20, 58) + nm(98, 67, 'C')
    + via(134, 43) + via(134, 83)
    + nm(144, 47, '3V3', 'start') + nm(144, 87, 'GND', 'start')
    + lbl(120, 28, s.dcWide);
  return two(114, s.dcCap, bad, good, s.dcBad, s.dcGood);
}

// ---------------------------------------------------------------------------
// 2 · Signal across a slot in its reference plane
// ---------------------------------------------------------------------------

function planeSlot(lang) {
  const s = S[lang] ?? S.en;
  const plane = rect(6, 14, 188, 96, 'cu plane');
  const slot = rect(94, 14, 12, 62, 'hole');
  const ends = pad(14, 35, 10, 10) + pad(176, 35, 10, 10);
  const labels = lbl(60, 33, s.sig) + lbl(110, 28, s.slot, 'start');
  // The return current (drawn 7 units beside the trace) has to go around the end of the slot.
  const bad = plane + rect(88, 40, 24, 44, 'zone-bad') + slot
    + trace('M20,40H180', 3) + ends
    + path('M170,47H112V84H88V47H44', 'flow dash') + arrow(44, 47, 30, 47, RET)
    + labels + lbl(100, 106, s.detour);
  // The trace goes around the end of the slot and the return current follows it.
  const good = plane + slot
    + trace('M20,40H72L84,52V76L96,88H104L116,76V52L128,40H180', 3) + ends
    + path('M170,47H130.9L123,54.9V78.9L106.9,95H93.1L77,78.9V54.9L69.1,47H44', 'flow dash') + arrow(44, 47, 30, 47, RET)
    + labels + lbl(100, 106, s.under);
  return two(110, s.psCap, bad, good, s.psBad, s.psGood);
}

// ---------------------------------------------------------------------------
// 3 · Crystal far from the microcontroller
// ---------------------------------------------------------------------------

function crystalFar(lang) {
  const s = S[lang] ?? S.en;
  const mcu = part(8, 36, 40, 64, 'MCU') + pad(48, 50, 10, 8) + pad(48, 66, 10, 8);
  /** Crystal with its two load capacitors; x is the left edge of the crystal. */
  const group = (x) => chip(x, 38, 16, 48)
    + trace(`M${x + 16},44H${x + 22}`, 4) + trace(`M${x + 16},80H${x + 22}`, 4)
    + chip(x + 22, 39, 22, 10) + chip(x + 22, 75, 22, 10);
  // Long, unequal traces; a fast trace on the other side under them; ground via far away.
  const bad = mcu
    + trace('M104,12V124', 3, true)
    + trace('M58,54H80V22H144V38', 2) + trace('M58,70H112L123,81H136', 2)
    + group(136)
    + trace('M180,44H188V80H180', 2) + trace('M188,80V112H84', 2) + via(84, 112)
    + nm(74, 116, 'GND', 'end') + lbl(150, 30, s.xtal, 'start') + lbl(110, 102, s.fast, 'start');
  // Everything at the pins, ground via between the capacitors, nothing else in the area.
  const good = rect(62, 30, 76, 64, 'zone-ok', ' rx="4"') + mcu
    + trace('M58,54H64L74,44', 3) + trace('M58,70H64L74,80', 3)
    + group(74)
    + trace('M118,44H126V80H118', 3) + via(126, 62)
    + nm(144, 66, 'GND', 'start') + lbl(82, 24, s.xtal) + lbl(100, 110, s.solid);
  return two(124, s.xtCap, bad, good, s.xtBad, s.xtGood);
}

// ---------------------------------------------------------------------------
// 4 · Switching regulator with a large hot loop
// ---------------------------------------------------------------------------

function hotLoop(lang) {
  const s = S[lang] ?? S.en;
  // Buck IC, switch node, inductor and output capacitor: the same in both panels.
  const stage = rect(74, 44, 44, 44, 'comp', ' rx="3"') + nm(96, 73, 'IC')
    + lbl(77, 56, 'VIN', 'start') + lbl(77, 84, 'GND', 'start') + lbl(115, 56, 'SW', 'end') + lbl(115, 84, 'FB', 'end')
    + pad(64, 48, 10, 8) + pad(64, 76, 10, 8) + pad(118, 48, 10, 8) + pad(118, 76, 10, 8)
    + trace('M128,52H138', 8)
    + rect(138, 38, 28, 28, 'comp', ' rx="3"') + pad(138, 44, 7, 16) + pad(159, 44, 7, 16) + nm(152, 56, 'L')
    + trace('M166,52H194', 5) + trace('M183,54V60', 6) + chip(176, 60, 14, 28)
    + trace('M183,88V100', 4) + via(183, 100)
    + lbl(180, 44, 'VOUT');
  /** Input capacitor with its supply stub and ground via; x is its left edge. */
  const cin = (x) => trace(`M${x + 8},46V16`, 5) + chip(x, 46, 16, 40)
    + trace(`M${x + 8},86V100`, 4) + via(x + 8, 100)
    + nm(x + 15, 26, 'VIN', 'start') + nm(x + 18, 104, 'GND', 'start');
  // CIN far from the pins: a large loop; the feedback trace hugs the inductor.
  const bad = rect(28, 52, 36, 28, 'zone-bad') + stage + cin(12)
    + trace('M28,52H64', 2) + trace('M28,80H64', 2)
    + trace('M128,80H132V72H171V54', 2)
    + nm(46, 46, 'CIN') + lbl(150, 84, 'FB');
  // CIN directly across VIN and GND; feedback taken at the output capacitor, away from L.
  const good = rect(46, 52, 23, 28, 'zone-ok') + stage + cin(38)
    + trace('M54,52H64', 8) + trace('M54,80H64', 8)
    + trace('M128,80H132V112H194V54', 2)
    + nm(22, 70, 'CIN') + lbl(160, 108, 'FB');
  return two(118, s.hlCap, bad, good, s.hlBad, s.hlGood);
}

// ---------------------------------------------------------------------------
// 5 · Small pad sunk into a copper pour
// ---------------------------------------------------------------------------

function padPour(lang) {
  const s = S[lang] ?? S.en;
  const pour = rect(96, 14, 98, 90, 'cu plane');
  const left = trace('M10,63H66', 2) + pad(66, 50, 22, 26);
  const outline = rect(80, 54, 40, 18, 'dim');
  const labels = lbl(40, 46, s.ppThin) + lbl(160, 30, s.pour);
  // Solid connection: the pour carries the heat away from this pad.
  const bad = pour + left + pad(112, 50, 22, 26) + outline
    + arrow(138, 54, 164, 40, FLOW) + arrow(140, 63, 170, 63, FLOW) + arrow(138, 72, 164, 86, FLOW)
    + labels + lbl(150, 100, s.heat);
  // The same pad in a cut-out of the pour, joined by four spokes.
  const good = pour + rect(104, 42, 38, 42, 'soft') + left + pad(112, 50, 22, 26)
    + trace('M123,42V50', 4) + trace('M123,76V84', 4) + trace('M134,63H142', 4) + trace('M104,63H112', 4)
    + outline + labels + lbl(150, 100, s.relief);
  return two(106, s.ppCap, bad, good, s.ppBad, s.ppGood);
}

// ---------------------------------------------------------------------------
// 6 · Differential pair that stops being a pair
// ---------------------------------------------------------------------------

function pairSplit(lang) {
  const s = S[lang] ?? S.en;
  // Driver (top), receiver (right) and the obstacle on the direct route.
  const ends = rect(18, 8, 24, 10, 'comp', ' rx="2"') + rect(184, 46, 12, 40, 'comp', ' rx="2"');
  const obstacle = via(140, 66, 8);
  // The traces pass the via on opposite sides; the corner's mismatch is tuned out at the far end.
  const bad = obstacle
    + trace('M26,18V58L38,70H116L128,82H152L164,70H184', 3)
    + trace('M34,18V54.7L41.3,62H116L128,50H152L164,62H167V52H171V62H175V52H179V62H184', 3)
    + ends
    + callout(32, 64, 16, 88, s.dpSkew, { anchor: 'start' })
    + lbl(194, 38, s.dpFar, 'end') + lbl(146, 102, s.dpSplit);
  // Bumps on the inner trace right after the corner; both traces jog past the via together.
  const good = obstacle
    + trace('M26,18V58L38,70H104L124,50H156L176,70H184', 3)
    + trace('M34,18V54.7L41.3,62H48L54,56H62L68,62H74L80,56H88L94,62H100.7L120.7,42H159.3L179.3,62H184', 3)
    + ends
    + lbl(71, 48, s.dpBump) + lbl(140, 100, s.dpKeep);
  return two(106, s.dpCap, bad, good, s.dpBad, s.dpGood);
}

// ---------------------------------------------------------------------------
// 7 · Current-sense resistor without Kelvin connection
// ---------------------------------------------------------------------------

function kelvin(lang) {
  const s = S[lang] ?? S.en;
  // High-current copper on both sides, the two pads, the amplifier below.
  const base = rect(6, 38, 60, 24, 'cu plane') + rect(134, 38, 60, 24, 'cu plane')
    + pad(64, 34, 22, 32) + pad(114, 34, 22, 32)
    + arrow(14, 30, 54, 30, FLOW) + arrow(146, 30, 186, 30, FLOW)
    + text(34, 24, 'I', { cls: 'sym' }) + nm(100, 28, s.shunt)
    + part(65, 88, 70, 20, s.amp);
  const body = rect(80, 38, 40, 24, 'dim');
  // Taps on the power copper: the marked copper sections are inside the measurement.
  const bad = base + body
    + trace('M20,62V98H65', 2) + trace('M180,62V98H135', 2)
    + path('M22,68H64M136,68H178', 'wire bad')
    + text(100, 81, s.kvExtra, { cls: 'badt', size: 10 });
  // Two thin traces from the inner pad edges, routed as a pair.
  const good = base
    + trace('M86,50H96V88', 2) + trace('M114,50H104V88', 2) + body
    + lbl(112, 80, s.kvIn, 'start');
  return two(110, s.kvCap, bad, good, s.kvBad, s.kvGood);
}

// ---------------------------------------------------------------------------
// 8 · Digital return current through the analog section
// ---------------------------------------------------------------------------

function analogReturn(lang) {
  const s = S[lang] ?? S.en;
  const plane = rect(6, 14, 188, 96, 'cu plane');
  const conn = part(8, 44, 30, 36, '12 V', 10);
  const analog = (x) => rect(x, 30, 52, 64, 'zone-ok', ' rx="4"') + nm(x + 26, 44, s.ana) + part(x + 12, 50, 28, 16, 'ADC', 10);
  const load = (x) => rect(x, 36, 50, 52, 'zone-bad', ' rx="4"') + nm(x + 25, 59, s.load1) + lbl(x + 25, 73, s.load2);
  // The load at the far end: its return current crosses the plane under the analog section.
  const bad = plane + analog(74) + load(142) + conn
    + trace('M38,52H56V22H167V36', 3)
    + path('M142,78H52', 'flow dash') + arrow(52, 78, 40, 78, RET)
    + lbl(100, 106, s.ret);
  // The load next to the power entry: a short loop on one side, the quiet section on the other.
  const good = plane + load(58) + analog(136) + conn
    + trace('M38,52H58', 3)
    + arrow(58, 78, 40, 78, RET)
    + lbl(100, 106, s.one);
  return two(110, s.arCap, bad, good, s.arBad, s.arGood);
}

// ---------------------------------------------------------------------------
// 9 · Protection device off the path
// ---------------------------------------------------------------------------

function tvsStub(lang) {
  const s = S[lang] ?? S.en;
  const ends = part(6, 36, 28, 44, 'J1') + pad(34, 54, 8, 8) + part(160, 36, 34, 44, 'IC') + pad(152, 54, 8, 8);
  // TVS at the IC on a stub, with a long thin trace to a distant ground via.
  const bad = ends + trace('M42,58H152', 3)
    + trace('M138,58V76', 2) + chip(131, 76, 14, 24) + trace('M138,100V108H70', 2) + via(70, 108)
    + arrow(48, 48, 144, 48, FLOW) + lbl(96, 42, s.surge)
    + nm(125, 92, 'TVS', 'end') + nm(60, 112, 'GND', 'end');
  // Connector → TVS on the line with its ground via at the pad → series resistor → IC.
  const good = ends + trace('M42,58H92', 3) + trace('M118,58H152', 3)
    + chip(50, 52, 14, 34) + trace('M57,86V98', 5) + via(57, 98)
    + chip(92, 52, 26, 12) + nm(105, 46, 'R')
    + arrow(44, 66, 44, 96, FLOW) + lbl(38, 98, s.surge, 'end')
    + nm(70, 78, 'TVS', 'start') + nm(67, 102, 'GND', 'start');
  return two(112, s.tsCap, bad, good, s.tsBad, s.tsGood);
}

// ---------------------------------------------------------------------------
// 10 · High-current path with a bottleneck
// ---------------------------------------------------------------------------

function neck(lang) {
  const s = S[lang] ?? S.en;
  // Through-hole connector pin (dashed: connector outline) and the current arrow.
  const pin = rect(164, 34, 30, 48, 'dim') + circle(178, 58, 9, 'cu') + circle(178, 58, 4, 'hole') + nm(179, 28, 'J1');
  const current = arrow(14, 34, 56, 34, FLOW) + text(35, 28, 'I', { cls: 'sym' });
  // Top copper (dark) necks down to a thin trace and one via; the other layer (light) enters the pin through a thin neck.
  const bad = rect(64, 40, 46, 36, 'zone-bad', ' rx="4"') + rect(150, 42, 20, 32, 'zone-bad', ' rx="4"')
    + rect(94, 44, 60, 28, 'cu plane') + rect(154, 56, 16, 4, 'cu plane')
    + rect(8, 44, 60, 28, 'cu') + trace('M68,58H100', 3) + via(100, 58)
    + pin + current
    + lbl(86, 90, s.nk1b) + lbl(192, 104, s.nk2b, 'end');
  // Constant width, six vias at the layer change, full-width entry into the pin.
  const good = rect(70, 44, 108, 28, 'cu plane') + rect(8, 44, 100, 28, 'cu')
    + [78, 89, 100].map((x) => via(x, 51.5, 4.5) + via(x, 64.5, 4.5)).join('')
    + pin + current
    + lbl(86, 90, s.nk1g) + lbl(192, 104, s.nk2g, 'end');
  return two(106, s.nkCap, bad, good, s.nkBad, s.nkGood);
}

export default {
  figures: {
    'decap-via': decapVia,
    'plane-slot': planeSlot,
    'crystal-far': crystalFar,
    'hot-loop': hotLoop,
    'pad-pour': padPour,
    'pair-split': pairSplit,
    kelvin,
    'analog-return': analogReturn,
    'tvs-stub': tvsStub,
    neck,
  },
  body: {
    tr: `
## Bu sayfa nasıl okunur?

Öğrenme yolu her kuralı ait olduğu derste anlatır; ama kendi kartınıza bakarken hangi dersi açacağınızı bilemeyebilirsiniz. Bu sayfa görsel bir dizindir: sık yapılan on yerleşim hatası, her biri doğrusuyla yan yana. Her çizimde **solda yanlış, sağda doğru** yerleşim vardır; kırmızı alan sorunu, yeşil alan çözümü, oklar akımın yolunu gösterir. Kartınızı ekranın yanına koyun, benzeyen deseni bulun ve altındaki bağlantıyla ilgili derse ya da hesaplayıcıya geçin.

## 1 · Dekuplaj kondansatörü vianın arkasında

[[fig:decap-via]]

Yanlış olanda pin önce besleme viasına bağlanmış, kondansatör ince bir yan dalın ucunda kalmıştır. Kondansatör pine ancak aralarındaki döngü üzerinden yardım edebilir: ince izin her milimetresi kabaca 0,5–1 nH ekler ve bu endüktans yüksek frekansta kondansatörü devre dışı bırakır. Sırayı **pin → kondansatör padi → via** yapın, bakırı kısa ve geniş tutun, toprak viasını kondansatörün öbür padinin dibine koyun.

**Ders:** [[lesson:pdn|Güç dağıtımı ve dekuplaj]] · [[calc:pdn|PDN ve dekuplaj]]

## 2 · Referans düzlemindeki yarığın üzerinden geçen sinyal

[[fig:plane-slot]]

İz, toprak düzlemindeki bir yarığın üzerinden geçiyor. Dönüş akımı izin tam altından akmak ister; yarıkta yolu kesilir, yarığın ucundan dolanır ve sinyal ile dönüşü arasında büyük bir döngü açılır: karışma ve ışıma artar, hat empedansı o noktada bozulur. İzi yarığın çevresinden dolaştırın ya da düzlemi bütün bırakın. Referans değişmek zorundaysa geçişin hemen yanına bir dikiş viası, iki düzlem farklı gerilimdeyse bir dikiş kondansatörü koyun.

**Ders:** [[lesson:signal-integrity|Sinyal bütünlüğü]] · [[lesson:grounding-emc|Topraklama ve dönüş yolu]]

## 3 · Mikrodenetleyiciden uzak kristal

[[fig:crystal-far]]

Kristal uzağa konmuş: izler uzun ve eşit değil, altlarından hızlı bir sinyal geçiyor, yük kondansatörlerinin toprağı uzun bir izle geri dönüyor. Osilatör düğümleri yüksek empedanslıdır; uzun izler kaçak kapasite ekleyip frekansı kaydırır ve komşu sinyalden gürültü toplar. Kristali ve iki kondansatörü osilatör pinlerinin dibine koyun, izleri kısa tutun, kondansatörlerin toprağını hemen orada bağlayın. Altlarındaki toprak kesintisiz olsun ve bu bölgeden başka iz geçmesin.

**Ders:** [[lesson:clock-sources|Saat kaynakları: kristal, osilatör ve doğruluk]] · [[lesson:placement-routing|Yerleşim ve yönlendirme stratejisi]] · [[calc:crystal|Kristal ve yük kondansatörleri]] [[calc:xtalgm|Osilatör kazanç payı]]

## 4 · Sıcak döngüsü büyük anahtarlamalı regülatör

[[fig:hot-loop]]

Giriş kondansatörü anahtardan uzakta; kondansatör → üst anahtar → alt anahtar (ya da diyot) → kondansatör döngüsü geniş bir alanı çevreliyor. Bu döngüdeki akım her anahtarlamada birkaç nanosaniyede açılıp kesilir: döngünün endüktansı gerilim sıçraması ve çınlama, alanı ise ışıma demektir. Giriş kondansatörünü entegrenin VIN ve GND pinlerinin tam karşısına koyun ve döngüyü parçaların izin verdiği kadar küçültün. Geri besleme izini çıkış kondansatöründen alın; bobinden ve anahtarlama düğümünden uzak geçirin.

**Ders:** [[lesson:power-layout|Güç kaynağı yerleşimi]] · [[calc:dcdc|DC-DC dönüştürücü]]

## 5 · Bakır döküme gömülmüş küçük pad

[[fig:pad-pour]]

0402 ya da 0603 bir parçanın bir padi termal rölyefsiz olarak döküme gömülmüş, öbürü ince bir ize bağlı. Fırında döküm ısıyı çeker; ince izli paddeki lehim önce erir ve yüzey gerilimi parçayı o uçtan çekip dikebilir (mezar taşı, tombstoning), geç ısınan pad ise soğuk lehim olur. Tamirde havya da dökümü ısıtmakta zorlanır. Döküme bağlanan pade termal rölyef kolları verin ya da iki pade benzer miktarda bakır bağlayın.

**Ders:** [[lesson:assembly-test|Montaj ve test için tasarım]] · [[lesson:footprints|Footprint ve kütüphane]]

## 6 · Çift olmaktan çıkan diferansiyel çift

[[fig:pair-split]]

İki iz bir engelin iki yanından dolaşıyor, biri daha uzun kalıyor ve fark uzak uçtaki bir kıvrımla kapatılıyor. İzlerin ayrıldığı yerde diferansiyel empedans yükselir ve iki iz farklı gürültü toplar; uzunluk farkı ise oluştuğu noktadan telafiye kadar bütün yol boyunca ortak mod gürültüsü olarak taşınır. İki izi engelin aynı yanından, yan yana ve simetrik geçirin; farkı oluştuğu yerde, kısa ize eklenen küçük tümseklerle kapatın.

**Ders:** [[lesson:highspeed-routing|Hızlı arayüzleri yönlendirmek]] · [[lesson:impedance|Kontrollü empedans]] · [[calc:impedance?mode=synth&st=diffMicrostrip&Z=90|90 Ω diferansiyel çift]]

## 7 · Kelvin bağlantısı olmayan şönt direnci

[[fig:kelvin]]

Ölçüm izleri padlerin dışından ya da akım taşıyan bakırın üzerinden alınmış; yükselteç şöntle birlikte bakırın, padin ve lehimin direncini de ölçüyor. Birkaç miliohmluk bir şöntte bu ek direnç kolayca yüzde birkaçlık hata yapar; bakırın direnci sıcaklıkla yaklaşık %0,4/°C arttığı için hata kart ısındıkça büyür. İki ince ölçüm izini padlerin iç kenarlarından çıkarın ve yükseltece kadar yan yana, çift olarak götürün; akım yolu ile ölçüm yolu yalnızca padde buluşsun.

**Ders:** [[lesson:analog-chain|Analog ölçüm zinciri]] · [[calc:shunt|Akım ölçüm şöntü]]

## 8 · Analog bölümün altından geçen dijital dönüş akımı

[[fig:analog-return]]

Gürültülü yük, dönüş akımı ADC ön katının altından geçecek biçimde yerleştirilmiş. Düzlemin direnci ve endüktansı sıfır değildir: bu akım toprakta küçük ama gerçek bir gerilim farkı yaratır ve ölçülen sinyalin referansı onunla birlikte oynar. Çözüm düzlemi bölmek değil, yerleşimdir: tek ve kesintisiz bir toprak düzlemi üzerinde gürültülü parçaları güç girişinin yanına, sakin bölümü öbür uca koyun; dönüş akımı analog bölgeye hiç uğramaz.

**Ders:** [[lesson:grounding-emc|Topraklama ve dönüş yolu]] · [[lesson:analog-chain|Analog ölçüm zinciri]]

## 9 · Yolun dışında kalan koruma elemanı

[[fig:tvs-stub]]

TVS diyotu konnektörden uzakta, bir saplamanın ucunda duruyor ve toprağa uzun, ince bir izle bağlı; darbe kartı boydan boya geçip korunan entegreye ulaşıyor. ESD akımı bir nanosaniyeden kısa sürede onlarca ampere çıkar: saplamanın ve toprak izinin her nanohenrisi kenetleme gerilimine onlarca volt ekler. Sıra konnektör → TVS → seri eleman → entegre olmalıdır: hat TVS’nin padinin üzerinden geçsin, toprak viası padin dibinde dursun, seri direnç ya da ferrit ondan sonra gelsin.

**Ders:** [[lesson:esd-protection|ESD ve koruma]] · [[calc:protection|Koruma elemanı seçimi]]

## 10 · Dar boğazlı yüksek akım yolu

[[fig:neck]]

Geniş döküm, katman değişiminde ince bir ize ve tek bir viaya, konnektör pininde de ince bir girişe daralıyor. Akımın tamamı bu dar kesitten geçer: direnç, gerilim düşümü ve ısınma orada toplanır; geri kalan bakırın genişliği bunu telafi etmez. Yol boyunca kesiti koruyun: sabit genişlik, sayısı akıma göre belirlenmiş vialar ve pade geniş bir giriş. Delikli pinde tam genişlikte giriş lehimlemeyi zorlaştırır; montajcı termal rölyef isterse akıma göre boyutlanmış az sayıda geniş kol kullanın.

**Ders:** [[lesson:trace-current|Akım taşıyan izler]] · [[calc:trace|İz genişliği ve akım]] [[calc:via|Via]] [[calc:dcdrop|Güç yolu gerilim düşümü]]

## Bu sayfa ne zaman açılır?

- **Yerleşim bittiğinde:** yönlendirmeye başlamadan 1, 3, 4, 8 ve 9’a bakın; bunlar yerleşim hatalarıdır ve sonradan hiçbir iz onları düzeltemez.
- **Yönlendirme bittiğinde:** 2, 5, 6, 7 ve 10’u kontrol edin; her düzlem katmanına tek başına bakın.
- **Bir desen kartınıza benziyorsa:** önce altındaki dersi okuyun, sonra hesaplayıcıya kendi sayılarınızı girin.

> [!RULE] Çizimlerin çoğu aynı soruyu sorar: akım nereden gidiyor, nereden dönüyor ve bu döngü ne kadar büyük?

Yayından önceki son tur için [[lesson:schematic-review|şematik inceleme]] ve [[lesson:dfm|üretime hazırlık]] listelerine geçin.
`,
    en: `
## How to read this page

The learning path explains each rule in the lesson where it belongs; but when you look at your own board you may not know which lesson to open. This page is the visual index: ten common layout mistakes, each drawn next to its fix. In every drawing **the wrong layout is on the left and the right one on the right**; a red area marks the problem, a green area the fix, and arrows show the path of the current. Hold your board next to the screen, find the pattern that looks like it and follow the link below it to the lesson or the calculator.

## 1 · Decoupling capacitor behind the via

[[fig:decap-via]]

In the wrong layout the pin goes to the supply via first and the capacitor hangs at the end of a thin side branch. A capacitor can help its pin only through the loop between them: every millimetre of thin trace adds roughly 0.5–1 nH, and at high frequency that inductance takes the capacitor out of the circuit. Make the order **pin → capacitor pad → via**, keep the copper short and wide, and put the ground via right at the capacitor’s other pad.

**Lesson:** [[lesson:pdn|Power distribution and decoupling]] · [[calc:pdn|PDN and decoupling]]

## 2 · A signal across a slot in its reference plane

[[fig:plane-slot]]

The trace runs across a slot in the ground plane. The return current wants to flow directly under the trace; at the slot its path is cut, it detours around the end of the slot, and a large loop opens between the signal and its return: crosstalk and radiation rise and the line impedance is disturbed at that point. Route the trace around the slot or keep the plane solid. If the reference has to change, put a stitching via right next to the crossing, or a stitching capacitor if the two planes are at different voltages.

**Lesson:** [[lesson:signal-integrity|Signal integrity]] · [[lesson:grounding-emc|Grounding and return paths]]

## 3 · Crystal far from the microcontroller

[[fig:crystal-far]]

The crystal is far away: its traces are long and unequal, a fast signal passes under them and the load capacitors’ ground returns through a long trace. The oscillator nodes are high-impedance; long traces add stray capacitance that pulls the frequency, and they pick up noise from the neighbouring signal. Put the crystal and both capacitors right at the oscillator pins, keep the traces short and connect the capacitors’ ground right there. Keep the ground under them unbroken and route nothing else through this area.

**Lesson:** [[lesson:clock-sources|Clock sources: crystals, oscillators and accuracy]] · [[lesson:placement-routing|Placement and routing strategy]] · [[calc:crystal|Crystal and load capacitors]] [[calc:xtalgm|Oscillator gain margin]]

## 4 · Switching regulator with a large hot loop

[[fig:hot-loop]]

The input capacitor is far from the switch; the loop capacitor → high-side switch → low-side switch (or diode) → capacitor encloses a large area. The current in this loop is switched on and off within a few nanoseconds in every cycle: the loop’s inductance means voltage spikes and ringing, its area means radiation. Put the input capacitor directly across the IC’s VIN and GND pins and make the loop as small as the parts allow. Take the feedback trace from the output capacitor and keep it away from the inductor and the switch node.

**Lesson:** [[lesson:power-layout|Power supply layout]] · [[calc:dcdc|DC-DC converter]]

## 5 · A small pad sunk into a copper pour

[[fig:pad-pour]]

One pad of an 0402 or 0603 part is flooded into a pour without thermal relief while the other sits on a thin trace. In the oven the pour draws the heat away; the solder on the thin-trace pad melts first and its surface tension can pull the part upright from that end (tombstoning), while the late pad ends up as a cold joint. During rework a soldering iron struggles to heat the pour, too. Give the pad in the pour thermal relief spokes, or connect a similar amount of copper to both pads.

**Lesson:** [[lesson:assembly-test|Design for assembly and test]] · [[lesson:footprints|Footprints and libraries]]

## 6 · A differential pair that stops being a pair

[[fig:pair-split]]

The two traces pass an obstacle on opposite sides, one ends up longer, and the difference is made up by a meander at the far end. Where the traces separate, the differential impedance rises and the two traces pick up different noise; the length mismatch travels as common-mode noise all the way from where it arises to where it is corrected. Take both traces past the obstacle on the same side, side by side and symmetric, and close the mismatch where it arises with small bumps on the shorter trace.

**Lesson:** [[lesson:highspeed-routing|Routing high-speed interfaces]] · [[lesson:impedance|Controlled impedance]] · [[calc:impedance?mode=synth&st=diffMicrostrip&Z=90|90 Ω differential pair]]

## 7 · Current-sense resistor without Kelvin connection

[[fig:kelvin]]

The sense traces leave from the outside of the pads or from the current-carrying copper, so the amplifier measures the copper, the pad and the solder joint along with the shunt. With a shunt of a few milliohms this extra resistance easily makes an error of several percent, and because the resistance of copper rises by about 0.4 %/°C, the error grows as the board warms up. Take two thin sense traces from the inner edges of the pads and route them side by side, as a pair, to the amplifier; the current path and the sense path meet only at the pad.

**Lesson:** [[lesson:analog-chain|Analog measurement chain]] · [[calc:shunt|Current-sense shunt]]

## 8 · Digital return current under the analog section

[[fig:analog-return]]

The noisy load is placed so that its return current flows under the ADC front end. The resistance and inductance of a plane are not zero: this current makes a small but real voltage difference in the ground, and the reference of the measured signal moves with it. The fix is placement, not a split plane: on one unbroken ground plane put the noisy parts next to the power entry and the quiet section at the other end; the return current then never visits the analog area.

**Lesson:** [[lesson:grounding-emc|Grounding and return paths]] · [[lesson:analog-chain|Analog measurement chain]]

## 9 · Protection device off the path

[[fig:tvs-stub]]

The TVS diode sits far from the connector at the end of a stub, tied to ground by a long, thin trace; the surge crosses the whole board and reaches the protected IC. An ESD current rises to tens of amperes in less than a nanosecond: every nanohenry of stub and ground trace adds tens of volts to the clamping voltage. The order must be connector → TVS → series element → IC: run the line across the TVS pad, put the ground via right at the pad, and place the series resistor or ferrite after it.

**Lesson:** [[lesson:esd-protection|ESD and protection]] · [[calc:protection|Protection part selection]]

## 10 · A high-current path with a bottleneck

[[fig:neck]]

A wide pour necks down to a thin trace and a single via at the layer change, and to a thin entry at the connector pin. All of the current has to pass through that narrow cross-section: resistance, voltage drop and heat concentrate there, and the width of the rest of the copper does not make up for it. Keep the cross-section along the whole path: constant width, vias sized and counted for the current, and a wide entry into the pad. On a through-hole pin a full-width entry is hard to solder; if the assembler asks for thermal relief, use few, wide spokes sized for the current.

**Lesson:** [[lesson:trace-current|Current-carrying traces]] · [[calc:trace|Trace width and current]] [[calc:via|Via]] [[calc:dcdrop|Power path voltage drop]]

## When to open this page

- **When placement is done:** look at 1, 3, 4, 8 and 9 before you route; these are placement mistakes, and no trace can fix them afterwards.
- **When routing is done:** check 2, 5, 6, 7 and 10, and look at each plane layer on its own.
- **If a pattern looks like your board:** read the lesson below it first, then enter your own numbers in the calculator.

> [!RULE] Most of these drawings ask the same question: where does the current go, where does it return, and how large is that loop?

For the last pass before release, go on to the [[lesson:schematic-review|schematic review]] and [[lesson:dfm|manufacturing]] lists.
`,
  },
};
