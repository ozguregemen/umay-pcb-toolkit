import { figureFrom } from '../figures.js';
import { text, rect, path, arrow, wire, node, ground, terminal, twoTerm, block, dimH, dimV } from '../../ui/svg.js';

const S = {
  tr: {
    pinCap: 'Soketin 24 kontağı: A sırası üstte (A1…A12), B sırası altta ve ters sırada (B12…B1); renkler grupları gösterir. VBUS, GND ve D+/D− iki sırada da aynı numaradadır: fiş ters takılınca An kontağı Bn pinine oturduğu için bunlar yönden etkilenmez. CC, SBU ve SuperSpeed çiftleri (TX, RX) etkilenir. CC ve SBU pinlerinin hemen yanında birer VBUS pini vardır. Fişte yalnızca tek bir D+/D− çifti (B6 ve B7 yoktur) ve tek bir CC kontağı (A5) bulunur; fişin B5 kontağı VCONN’dur.',
    ccCap: 'Kaynaktaki Rp ile tüketicideki Rd, kablonun CC teli üzerinden bir gerilim bölücü kurar; tüketici, Rd üzerindeki gerilimi (V) okur. Sağdaki ölçekte tüketicinin kullandığı üç bant (USB Type-C şartnamesi) ve 5 V’a bağlı üç Rp değeri ile 5,1 kΩ’luk Rd için hesaplanan gerilimler vardır: 56 kΩ ile 0,417 V (varsayılan), 22 kΩ ile 0,941 V (1,5 A), 10 kΩ ile 1,689 V (3,0 A). Her nokta kendi bandının içindedir.',
    ccSrc: 'Kaynak',
    ccSnk: 'Tüketici',
    ccCable: 'kablo',
    ccRd: '5,1 kΩ',
    ccScale: 'Rd üzerindeki gerilim (V)',
    ccTicks: ['0', '0,25', '0,61', '0,70', '1,16', '1,31', '2,04'],
    ccBands: [['varsayılan', '56 kΩ: 0,417 V'], ['1,5 A', '22 kΩ: 0,941 V'], ['3,0 A', '10 kΩ: 1,689 V']],
    snkCap: 'USB 2.0’lı, 5 V’luk bir tüketicinin blok şeması. VBUS’ta soketin dibinde TVS ve küçük bir kondansatör durur; büyük kapasite, takıldıktan sonra açılan bir yük anahtarının arkasındadır (kesikli kutu: 10 µF yetiyorsa gerekmez). CC1 ve CC2’nin her birinin kendi 5,1 kΩ’luk Rd direnci vardır. İki D+ ve iki D− kontağı soketin dibinde birleştirilir (birleştirme izi 3,5 mm’yi geçmemeli); tek çift, ESD dizisinden geçerek mikrodenetleyiciye gider.',
    snkRcp: 'soket',
    snkLimit: 'VBUS’ta en çok 10 µF',
    snkC1: '2,2 µF',
    snkSw: 'Yük anahtarı',
    snkOpt: '(isteğe bağlı)',
    snkC2: 'büyük kapasite',
    snkReg: 'Regülatör',
    snkBoard: 'kart',
    snkRd: '5,1 kΩ',
    snkJoin: '≤ 3,5 mm',
  },
  en: {
    pinCap: 'The 24 contacts of the receptacle: row A on top (A1…A12), row B under it in the opposite order (B12…B1); the colours show the groups. VBUS, GND and D+/D− have the same number in both rows: a plug that is turned over puts contact An on pin Bn, so they are not affected by the orientation. CC, SBU and the SuperSpeed pairs (TX, RX) are. Each CC and SBU pin has a VBUS pin right next to it. The plug has only one D+/D− pair (B6 and B7 are missing) and only one CC contact (A5); contact B5 of the plug is VCONN.',
    ccCap: 'Rp in the source and Rd in the sink form a voltage divider through the CC wire of the cable; the sink reads the voltage across Rd (V). The scale on the right shows the three bands a sink uses (USB Type-C specification) and the voltages calculated for the three values of Rp to 5 V with an Rd of 5.1 kΩ: 0.417 V with 56 kΩ (default), 0.941 V with 22 kΩ (1.5 A) and 1.689 V with 10 kΩ (3.0 A). Each point lies inside its band.',
    ccSrc: 'Source',
    ccSnk: 'Sink',
    ccCable: 'cable',
    ccRd: '5.1 kΩ',
    ccScale: 'Voltage across Rd (V)',
    ccTicks: ['0', '0.25', '0.61', '0.70', '1.16', '1.31', '2.04'],
    ccBands: [['default', '56 kΩ: 0.417 V'], ['1.5 A', '22 kΩ: 0.941 V'], ['3.0 A', '10 kΩ: 1.689 V']],
    snkCap: 'Block schematic of a 5 V sink with USB 2.0. On VBUS a TVS and a small capacitor sit right at the receptacle; the large capacitance is behind a load switch that is turned on after the attach (dashed box: not needed if 10 µF is enough). CC1 and CC2 each have their own 5.1 kΩ Rd. The two D+ contacts and the two D− contacts are joined right at the receptacle (the joining trace should not exceed 3.5 mm); the single pair runs through the ESD array to the microcontroller.',
    snkRcp: 'receptacle',
    snkLimit: 'at most 10 µF on VBUS',
    snkC1: '2.2 µF',
    snkSw: 'Load switch',
    snkOpt: '(optional)',
    snkC2: 'large capacitance',
    snkReg: 'Regulator',
    snkBoard: 'board',
    snkRd: '5.1 kΩ',
    snkJoin: '≤ 3.5 mm',
  },
};

// Plain numbers with one decimal for hand-written path data.
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Figure 1: the 24 contacts of the receptacle as a pin map, coloured by group
// ---------------------------------------------------------------------------

/** Signals of the receptacle (USB Type-C specification): A1 … A12 and B1 … B12. */
const ROW_A = ['GND', 'TX1+', 'TX1−', 'VBUS', 'CC1', 'D+', 'D−', 'SBU1', 'VBUS', 'RX2−', 'RX2+', 'GND'];
const ROW_B = ['GND', 'TX2+', 'TX2−', 'VBUS', 'CC2', 'D+', 'D−', 'SBU2', 'VBUS', 'RX1−', 'RX1+', 'GND'];

/** Fill of a contact by its group: classes of the diagram kit, so the colours follow the theme. */
const GROUP_FILL = { VBUS: 'cu', GND: 'comp fill-ink', CC: 'comp hi', 'USB 2.0': 'mask', SBU: 'zone-bad', SuperSpeed: 'soft' };
const groupOf = (name) => {
  if (name === 'VBUS' || name === 'GND') return name;
  if (name.startsWith('CC')) return 'CC';
  if (name.startsWith('D')) return 'USB 2.0';
  return name.startsWith('SBU') ? 'SBU' : 'SuperSpeed';
};

function receptaclePins(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 14; // left edge of the first contact
  const pitch = 33;
  const mid = (i) => x0 + 15 + i * pitch;
  const contact = (i, y, name) => rect(x0 + i * pitch, y, 30, 20, GROUP_FILL[groupOf(name)], ' rx="2"');
  const small = { size: 10 };
  const sig = { cls: 'name', size: 11 };
  // The shell with the tongue between the two rows of contacts.
  let b = rect(8, 42, 404, 60, 'hole', ' rx="14"') + rect(x0, 70, 393, 4, 'air');
  ROW_A.forEach((name, i) => {
    b += text(mid(i), 20, `A${i + 1}`, small) + text(mid(i), 34, name, sig) + contact(i, 48, name);
  });
  // Row B runs the other way: B12 lies under A1.
  [...ROW_B].reverse().forEach((name, i) => {
    b += contact(i, 76, name) + text(mid(i), 117, name, sig) + text(mid(i), 131, `B${12 - i}`, small);
  });
  [['VBUS', 26], ['GND', 88], ['CC', 146], ['USB 2.0', 194], ['SBU', 266], ['SuperSpeed', 318]].forEach(([group, x]) => {
    b += rect(x, 144, 12, 10, GROUP_FILL[group]) + text(x + 17, 153, group, { anchor: 'start' });
  });
  return figureFrom(420, 162, s.pinCap, b);
}

// ---------------------------------------------------------------------------
// Figure 2: Rp in the source and Rd in the sink as a divider, and the voltage bands at the sink
// ---------------------------------------------------------------------------

/** Voltage across an Rd of 5.1 kΩ for a pull-up of rpK kΩ to 5 V: the three examples of the divider calculator. */
const ccVolts = (rpK) => (5 * 5.1) / (rpK + 5.1);

function ccDivider(lang) {
  const s = S[lang] ?? S.en;
  const yCc = 128; // the CC wire
  const yGnd = 186; // the GND wire
  // Left: the source with Rp to 5 V, the CC and GND wires of the cable, the sink with Rd to ground.
  let b = rect(6, 44, 86, 162, 'soft', ' rx="6"') + text(49, 36, s.ccSrc, { cls: 'title' })
    + rect(140, 44, 96, 162, 'soft', ' rx="6"') + text(188, 36, s.ccSnk, { cls: 'title' })
    + text(116, 62, s.ccCable)
    + path('M24,60H48', 'wire') + text(54, 64, '5 V', { cls: 'name', anchor: 'start' })
    + twoTerm('R', 36, 60, 36, yCc, { name: 'Rp' })
    + wire([36, yCc], [178, yCc]) + text(116, yCc - 7, 'CC', { cls: 'name' })
    + twoTerm('R', 178, yCc, 178, yGnd, { name: 'Rd', value: s.ccRd })
    + wire([36, yGnd], [178, yGnd]) + text(116, yGnd - 7, 'GND', { cls: 'name' })
    + ground(36, yGnd) + ground(178, yGnd)
    + terminal(92, yCc) + terminal(140, yCc) + terminal(92, yGnd) + terminal(140, yGnd)
    + dimV(yCc + 4, yGnd - 4, 158, 'V', { left: true });
  // Right: the bands a sink uses (USB Type-C specification) with the three calculated points.
  const xAx = 288;
  const Y = (v) => r1(214 - v * 84);
  b += text(340, 14, s.ccScale, { cls: 'title' }) + path(`M${xAx},${Y(2.2)}V214`, 'axis');
  [[0.25, 0.61, 56], [0.70, 1.16, 22], [1.31, 2.04, 10]].forEach(([lo, hi, rpK], i) => {
    const centre = (Y(lo) + Y(hi)) / 2;
    b += rect(xAx, Y(hi), 22, r1(Y(lo) - Y(hi)), 'zone-ok')
      + node(xAx + 11, Y(ccVolts(rpK)))
      + text(xAx + 30, centre - 2, s.ccBands[i][0], { cls: 'name', anchor: 'start' })
      + text(xAx + 30, centre + 12, s.ccBands[i][1], { cls: 'val', anchor: 'start', size: 11 });
  });
  // The limits of the bands on the left of the axis; the labels of 0.61 and 0.70 V are moved 2 px apart.
  [[0, 0], [0.25, 0], [0.61, 2], [0.70, -2], [1.16, 0], [1.31, 0], [2.04, 0]].forEach(([v, dy], i) => {
    b += path(`M${xAx - 4},${Y(v)}h4`, 'axis') + text(xAx - 7, Y(v) + 4 + dy, s.ccTicks[i], { anchor: 'end', size: 10 });
  });
  return figureFrom(420, 226, s.ccCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: block schematic of the simplest port, a 5 V sink with USB 2.0
// ---------------------------------------------------------------------------

function simpleSink(lang) {
  const s = S[lang] ?? S.en;
  const yV = 44; // VBUS
  const yLow = 84; // lower end of the parts from VBUS to ground
  const line = (xa, xb, y) => wire([xa, y], [xb, y]);
  // The receptacle; the two D+ and the two D− contacts are drawn next to each other.
  let b = rect(6, 22, 58, 218, 'comp', ' rx="4"') + text(35, 80, 'USB-C', { cls: 'name' }) + text(35, 94, s.snkRcp, { size: 10 })
    + ground(35, 240) + text(49, 253, 'GND', { anchor: 'start' });
  [['VBUS', yV], ['CC1', 124], ['CC2', 158], ['D+ A6', 188], ['D+ B6', 200], ['D− A7', 216], ['D− B7', 228]].forEach(([name, y]) => {
    b += text(60, y + 4, name, { anchor: 'end', size: 10 });
  });
  // VBUS: TVS and a small capacitor at the receptacle, the large capacitance behind the optional load switch.
  b += line(64, 196, yV) + dimH(66, 194, 16, s.snkLimit, { cls: 'lbl' })
    + twoTerm('Z', 100, yLow, 100, yV) + ground(100, yLow) + node(100, yV) // unidirectional: cathode at the line
    + text(94, yLow - 2, 'TVS', { cls: 'name', anchor: 'end', size: 11 })
    + twoTerm('C', 142, yV, 142, yLow) + ground(142, yLow) + node(142, yV)
    + text(150, yLow - 2, s.snkC1, { cls: 'name', anchor: 'start', size: 11 })
    + rect(196, 28, 80, 32, 'comp dash', ' rx="3"') + text(236, 42, s.snkSw, { cls: 'name', size: 11 }) + text(236, 54, s.snkOpt, { size: 10 })
    + line(276, 312, yV)
    + twoTerm('C', 294, yV, 294, yLow) + ground(294, yLow) + node(294, yV)
    + text(302, yLow - 2, s.snkC2, { anchor: 'start' })
    + rect(312, 28, 64, 32, 'comp', ' rx="3"') + text(344, 48, s.snkReg, { cls: 'name', size: 11 })
    + arrow(376, yV, 412, yV, { cls: 'wire', headCls: 'arrow' }) + text(396, 60, s.snkBoard);
  // CC1 and CC2: each pin has a pull-down of its own.
  [124, 158].forEach((y) => {
    b += line(64, 92, y) + twoTerm('R', 92, y, 152, y, { name: s.snkRd }) + line(152, 164, y) + ground(164, y);
  });
  // USB 2.0: both pairs joined at the receptacle, then one pair through the ESD array to the microcontroller.
  b += path('M64,188H80V200H64M64,216H80V228H64', 'wire') + node(80, 194) + node(80, 222)
    + line(80, 150, 194) + line(80, 150, 222)
    + text(88, 212, s.snkJoin, { anchor: 'start' })
    + block(150, 180, 56, 56, 'ESD')
    + line(206, 318, 194) + line(206, 318, 222)
    + text(262, 189, 'D+', { cls: 'name', size: 11 }) + text(262, 217, 'D−', { cls: 'name', size: 11 })
    + block(318, 178, 92, 60, 'MCU', 'USB 2.0');
  return figureFrom(420, 260, s.snkCap, b);
}

export default {
  figures: { 'receptacle-pins': receptaclePins, 'cc-divider': ccDivider, 'simple-sink': simpleSink },
  body: {
    tr: `
## Neden önemli?

USB-C, kartın en kolay konnektörü gibi görünür: güç ve veri için tek, küçük bir soket (receptacle). Ayrı bir dersi olmasının nedeni, biçiminin söylemedikleridir. Fiş (plug) iki yönde de takılır ve iki ucu da USB-C olan bir kablonun iki fişi aynıdır: gücü hangi tarafın vereceği, ne kadar akım verebileceği ve veri hatlarının hangi yönde bağlandığı konnektörün biçiminden anlaşılmaz. Bunların hepsi elektriksel olarak, iki pinde kararlaştırılır: CC1 ve CC2. Aynı konnektör 2,5 W’tan (5 V, 500 mA) 240 W’a (48 V, 5 A) kadar güç taşır.

Bunu bilmeden çizilen bir portta hep aynı dört arıza görülür:

- **USB-C şarj cihazında çalışmayan kart:** CC pinlerinde pull-down direnci yoktur; şarj cihazı çıkışını hiç açmaz.
- **Bir kabloyla çalışıp ötekiyle çalışmayan kart:** iki CC pini tek bir direnci paylaşır; bu, basit bir kabloda yeter, fişinde elektronik olan bir kabloda yetmez.
- **Tam yükte resetlenen kart:** tasarım sokette 5,0 V olduğunu varsaymıştır; 3 A’de sokete varan gerilim 4,0 V’a kadar düşebilir.
- **Yüksek gerilimde bozulan port:** 5 V’luk bir hat için seçilmiş parçalar, 20 V görebilen pinlerde durur.

Bu ders portu soketten içeriye doğru anlatır: pinler, iki ucun rolleri, CC pinlerinin işi, en basit doğru tasarım (yalnızca 5 V alan, USB 2.0’lı bir cihaz), USB Power Delivery’nin ekledikleri, koruma ve veri hatları. Çiftlerin yönlendirilmesi [[lesson:highspeed-routing|hızlı arayüzleri yönlendirmek]], TVS seçimi [[lesson:esd-protection|ESD ve koruma]], konnektörün arkasındaki giriş zinciri [[lesson:power-architecture|güç mimarisi]] dersindedir.

> [!NOTE] Bu dersin sayıları ve kuralları şu belgelerdendir: USB Type-C şartnamesi (USB-IF; Release 1.3’ten okunmuştur), ST AN5225 (STM32 ile USB Type-C Power Delivery), TI SLYY228 (USB Type-C ve USB Power Delivery e-kitabı), TI SLYY109 (USB Type-C ve USB Power Delivery’ye giriş) ve TI TPD8S300 (bir port koruma entegresinin veri sayfası; parça önerisi değildir). Hesap örneklerindeki 100 µF’lık kondansatör, 2 ms’lik rampa, 100 mm’lik iz, TVS değerleri ve 6 V’luk sınır örnek değerlerdir: öteki derslerin ve hesaplayıcıların kendi örneklerinden alınmıştır. Şartnamenin güncel sürümü ve kendi parçalarınızın veri sayfaları önce gelir.

## Konnektör ve pinleri

Karttaki soketin 24 kontağı vardır: 12’şerli iki sıra, A1–A12 ve B1–B12. B sırası A sırasının altında ve ters sıradadır: B12, A1’in altındadır; B1, A12’nin. Konnektör küçüktür: 8,4 mm genişliğinde, 2,6 mm yüksekliğinde (ST AN5225).

[[fig:receptacle-pins]]

| Grup | Pinler | Görevi | Fiş ters takılınca |
|---|---|---|---|
| VBUS | A4, A9, B4, B9 | besleme | değişmez |
| GND | A1, A12, B1, B12 | toprak ve dönüş yolu | değişmez |
| CC1, CC2 | A5, B5 | yapılandırma kanalı (Configuration Channel): takılmayı, yönü ve akımı bildirir; USB PD mesajlarını taşır | kablonun CC teli öbür pine gelir |
| D+, D− | A6 ile A7, B6 ile B7 | USB 2.0 | iki çift birleştirildiği için değişmez |
| SBU1, SBU2 | A8, B8 | yan bant hatları (Sideband Use): alternatif modların (ör. DisplayPort) kullandığı iki ek hat | yer değiştirir |
| TX1, RX1, TX2, RX2 | A2 ile A3, B10 ile B11, B2 ile B3, A10 ile A11 | dört SuperSpeed çifti (USB 3.x) | yer değiştirir: çoklayıcı (multiplexer) ya da iki alıcı-verici (PHY) gerekir |

- **Ters takmak neden sorun olmaz?** Ters çevrilen fiş, az önce A sırasına değen kontaklarıyla B sırasına oturur: An kontağı Bn pinine gelir. VBUS, GND, D+ ve D− iki sırada da aynı numaradadır; bunlar yönü fark etmez (ST AN5225, TI SLYY228). CC, SBU ve SuperSpeed çiftleri fark eder: port, fişin hangi yönde takıldığını öğrenmek zorundadır.
- **Fişte daha az kontak vardır:** yalnızca tek bir D+/D− çifti (fişte B6 ve B7 yoktur) ve tek bir CC kontağı (A5). Fişin B5 kontağı VCONN’dur: kablonun içindeki elektroniğin beslemesi.
- **USB 2.0 soketi:** şartname, yalnızca USB 2.0 kullanan cihazlar için ikinci bir soket tanımlar. Bunda sekiz SuperSpeed kontağı (A2, A3, A10, A11, B2, B3, B10, B11) yoktur; kalan 16 kontak yerindedir (USB Type-C şartnamesi). Bu dersin en basit tasarımına bu soket yeter.
- **Hepsini birleştirin:** dört VBUS pini kartta, soketin dibinde birbirine bağlanır; dört GND pini de (USB Type-C şartnamesi).
- **Sokette 5 A, kabloda 3 A:** soket 5 A için tanımlanmıştır; standart kablo 3 A’liktir. 5 A’lik bir kablo elektronik işaretli (e-marked) olmak zorundadır: fişindeki bir entegre, kablonun neye dayandığını bildirir. SuperSpeed hatlarını da taşıyan (full-featured) bütün Type-C kabloları elektronik işaretlidir; USB 2.0 Type-C kabloları olabilir de, olmayabilir de.

## Roller: gücü kim verir, veriyi kim yönetir?

Her port için iki soru ayrı ayrı yanıtlanır: gücü kim veriyor, veri yolunu kim yönetiyor?

| Güç rolü | Ne yapar | CC pinlerinde ne gösterir |
|---|---|---|
| Kaynak (source) | VBUS’a güç verir | çekme (pull-up) direnci: Rp |
| Tüketici (sink) | VBUS’tan güç alır | pull-down direnci: Rd |
| Çift rollü port (DRP) | ikisi de olabilir | bir şey takılana kadar Rp ile Rd arasında gidip gelir |

- **Veri rolleri:** aşağı yöne bakan port (DFP) host’tur ya da bir hub portudur; yukarı yöne bakan port (UFP) cihazdır. İkisi de olabilen port çift rollü veri portudur (DRD).
- **Takılma anında iki rol birlikte gelir:** kaynak DFP, tüketici UFP’dir. Güç rolünü ya da veri rolünü sonradan değiştirmek USB Power Delivery mesajlarıyla olur (ST AN5225, TI SLYY109).
- **Bir Type-C portunun yapması gereken en az iş** (ST AN5225): takılmayı ve çıkarılmayı algılamak, fişin yönünü algılamak, bir USB 2.0 bağlantısı sunmak.

## CC pinleri: takılma, yön ve akım

Kaynak, iki CC pininin her birini bir Rp direnciyle bir gerilime çeker; tüketici, iki CC pininin her birini bir Rd direnciyle toprağa bağlar: her pinin direnci ayrıdır (USB Type-C şartnamesi). Kabloda ise tek bir CC teli vardır; bu yüzden her sokette iki CC pininden yalnızca biri karşıya bağlanır. O tek tel üç şeyi birden taşır:

- **Takılma:** Rp ile Rd karşılaşınca CC pinindeki gerilim boştaki değerinden ayrılır; iki taraf da bir şeyin takıldığını görür.
- **Yön:** iki CC pininden hangisinin karşıya bağlandığı, fişin hangi yönde takıldığını söyler.
- **Akım:** kaynak, verebileceği akımı Rp değeriyle bildirir.

Kaynak iki CC pinine birlikte bakar ve neyin takıldığını ikisinden çıkarır (USB Type-C şartnamesi):

| CC pinlerinden birinde | Ötekinde | Kaynağın vardığı sonuç |
|---|---|---|
| açık | açık | takılı bir şey yok |
| Rd | açık | tüketici |
| Ra | açık | elektronik işaretli kablo; ucunda tüketici yok |
| Rd | Ra | elektronik işaretli kablo ve ucunda tüketici |
| Rd | Rd | hata ayıklama aksesuarı (debug accessory) |
| Ra | Ra | ses adaptörü aksesuarı |

Ra, elektronik işaretli bir kablonun, VCONN verilmeden önce VCONN kontağında gösterdiği yüktür: en az 800 Ω, en çok 1,2 kΩ; yani Rd’den çok küçüktür. Kaynak Rd’yi, Ra’yı ve açık pini kendi CC pinindeki gerilimden ayırt eder; eşikler, kaynağın kendi bildirdiği akıma bağlıdır:

| Kaynağın bildirdiği | Elektronik işaretli kablo (Ra) | Tüketici (Rd) | Hiçbir şey |
|---|---|---|---|
| USB varsayılan gücü | 0–0,15 V | 0,25–1,50 V | 1,65 V’un üstü |
| 1,5 A | 0–0,35 V | 0,45–1,50 V | 1,65 V’un üstü |
| 3,0 A | 0–0,75 V | 0,85–2,45 V | 2,75 V’un üstü |

> [!RULE] Kaynak bir tüketici görene kadar VBUS kapalıdır. Kaynak VBUS’u ancak o zaman, 275 ms içinde açar; tüketici çıkarılınca yeniden kapatır. İstisna, Type-A’dan Type-C’ye bir kablonun (ya da benzeri başka bir kablonun) arkasındaki eski tip (legacy) host ve şarj cihazlarıdır: orada VBUS hep açıktır (USB Type-C şartnamesi).

### Ne kadar akım? Rp’nin değeri

Üç seviye vardır; kaynak her birini üç yoldan kurabilir (USB Type-C şartnamesi, ST AN5225). Tablonun son sütunu tüketicinin sorusunu yanıtlar: ne kadar akım çekebilirim?

| Kaynağın verebileceği akım | 4,75–5,5 V’a bağlı Rp | 3,3 V ±%5’e bağlı Rp | Rp yerine akım kaynağı | Tüketicide Rd üzerindeki gerilim |
|---|---|---|---|---|
| USB varsayılan gücü | 56 kΩ ±%20 | 36 kΩ ±%20 | 80 µA ±%20 | 0,25–0,61 V |
| 5 V’ta 1,5 A | 22 kΩ ±%5 | 12 kΩ ±%5 | 180 µA ±%8 | 0,70–1,16 V |
| 5 V’ta 3,0 A | 10 kΩ ±%5 | 4,7 kΩ ±%5 | 330 µA ±%8 | 1,31–2,04 V |

- **"Varsayılan" ne demek?** Portun USB veri standardının verdiği akım: USB 2.0 portunda 500 mA, USB 3.x portunda 900 mA.
- **Rd 5,1 kΩ’dur.** Toleransı ±%20 ise kaynak tüketiciyi algılar, ama tüketici akım seviyesini gerilimden okuyamaz; seviyeyi okuyan bir tüketicide ±%10 gerekir. Şartnamenin izin verdiği üçüncü biçim, 1,1 V ±%20’lik bir gerilim kenetleyicidir (voltage clamp).
- **Yalnızca varsayılan gücü destekleyen tüketici,** CC gerilimi 0,25 V ile 2,18 V arasındayken kendini bağlı sayar.

[[fig:cc-divider]]

Rp ile Rd bir gerilim bölücüdür ([[lesson:circuit-basics|devre hesaplarının temelleri]]). Rp 5 V’a bağlı ve Rd = 5,1 kΩ iken bölücü hesaplayıcısı 56 kΩ için 417,3 mV, 22 kΩ için 941 mV, 10 kΩ için 1,689 V verir: her biri kendi bandının içindedir. Akım kaynağıyla da aynı yere varılır: 330 µA · 5,1 kΩ = 1,683 V. [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=56k&r1_u=ohm&r2=5k1&r2_u=ohm&rl=&rtol=0|56 kΩ ve 5,1 kΩ]] [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=22k&r1_u=ohm&r2=5k1&r2_u=ohm&rl=&rtol=0|22 kΩ ve 5,1 kΩ]] [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=10k&r1_u=ohm&r2=5k1&r2_u=ohm&rl=&rtol=0|10 kΩ ve 5,1 kΩ]]

- **Neden ±%10?** Bunu hesap gösterir. Kaynak 1,5 A bildirirken en yüksek gerilim, Rp en küçük (22 kΩ − %5 = 20,9 kΩ), besleme en yüksek (5,5 V) ve Rd en büyükken oluşur. Rd +%10’da (5,61 kΩ) hesaplayıcı 1,164 V verir: 1,5 A bandının üst kenarı (1,16 V). Rd +%20’de (6,12 kΩ) 1,246 V çıkar: bandın dışında ve şartnamenin 1,5 A’i 3 A’den ayırdığı eşiğin (1,23 V) üstünde. Böyle bir tüketici, 1,5 A bildiren bir kaynakta 3 A okuyabilir. [[calc:divider?mode=analyse&vin=5.5&vin_u=V&r1=20k9&r1_u=ohm&r2=5k61&r2_u=ohm&rl=&rtol=0|Rd +%10: 5,61 kΩ]] [[calc:divider?mode=analyse&vin=5.5&vin_u=V&r1=20k9&r1_u=ohm&r2=6k12&r2_u=ohm&rl=&rtol=0|Rd +%20: 6,12 kΩ]]
- **Tüketicinin görevi:** varsayılandan fazla akım isteyen tüketici CC gerilimini izler, yükünü kaynağın bildirdiği akımı aşmayacak biçimde tutar ve kaynak bildirdiği seviyeyi düşürürse yükünü azaltır (USB Type-C şartnamesi). CC hatlarının seviyesi, örneğin mikrodenetleyicinin iki ADC girişiyle ölçülür (ST AN5225); seviyeleri ayıran eşikler 0,66 V ve 1,23 V’tur (USB Type-C şartnamesi). Kaynak da bildirdiğinden fazlasını çeken bir tüketiciye karşı kendini korumak zorundadır. Varsayılan akımdan fazlasına hiç ihtiyacı olmayan tüketicinin CC’yi ölçmesi gerekmez (ST AN5225).
- **Eski tip kablo hep "varsayılan" der.** Öbür ucunda Type-A (ya da başka bir eski tip) fiş olan kabloda Rp kablonun içinde, Type-C fişindedir ve yalnızca varsayılan değerde olabilir: 56 kΩ (orada ±%5). Kablo, arkasındaki portun ne verebildiğini bilemez. Böyle bir kablonun ucundaki kaynak daha fazlasını verebilse bile tüketici CC’den yalnızca varsayılan akımı okur.
- **USB Battery Charging 1.2** (D+ ve D− üzerinden sinyalleşme, 1,5 A’e kadar) Type-C portlarında isteğe bağlı kalır.

## En basit tasarım: USB 2.0’lı 5 V’luk tüketici

Çoğu kartın istediği bundan fazlası değildir: karşı uçta ne varsa ondan 5 V ve bir USB 2.0 bağlantısı. Port o zaman birkaç pasif parçadan oluşur.

[[fig:simple-sink]]

- **İki direnç, bir değil:** CC1’den toprağa 5,1 kΩ ve CC2’den toprağa 5,1 kΩ (USB Type-C şartnamesi, ST AN5225, TI SLYY228). Kart varsayılan akımdan fazlasını hiç çekmiyorsa CC gerilimini ölçmesi gerekmez; ST’nin örneği bu durumda ±%20’lik dirençler kullanır. 1,5 A ya da 3 A çekecekse dirençler ±%10 ya da daha dar toleranslıdır ve kart CC gerilimini, yükünü artırmadan önce ve sonrasında izler. Dirençlerin neden ayrı olduğunu aşağıdaki senaryo gösterir; [[lesson:schematic-review|şematik inceleme]] dersinin konnektör turu da aynı şeyi sorar.
- **İki D+/D− çifti birleştirilir:** iki D+ kontağı birbirine, iki D− kontağı birbirine, sokete olabildiğince yakın bağlanır; şartnameye göre birleştirme izi 3,5 mm’den uzun olmamalıdır (USB Type-C şartnamesi, ST AN5225). Bu, çiftin üzerinde kısa bir saplama (stub) bırakır. [[lesson:highspeed-routing|Hızlı arayüzleri yönlendirmek]] dersi USB 2.0 için "stub yok" der; Type-C soketindeki bu birleştirme, USB Type-C şartnamesinin izin verdiği istisnadır: USB 2.0 hızlarında böyle bir saplama kabul edilebilir (TI SLYY228). Birleşme noktasından sonraki her şey o dersteki USB 2.0 kurallarına uyar.
- **VBUS’ta en çok 10 µF:** bir tüketici VBUS’ta en çok 10 µF gösterebilir; daha fazlası gerekiyorsa gerisi, yalnızca takıldıktan sonra açılan bir yük anahtarının (load switch) ya da başka bir güç yolunun arkasında durur (TI SLYY228). ST sokete 2,2 µF koyar (25 V ya da 50 V’luk); büyük kapasiteyi, yavaş açılarak ani akımı (inrush) sınırlayan bir MOSFET anahtarının arkasına alır (ST AN5225). Ne kadar yavaş? Şarj akımı I = C · dV / dt’dir ([[lesson:power-architecture|güç mimarisi]]): o dersin 5 V’luk örneğinde 2 ms’de doldurulan 100 µF 250 mA çeker; bu akım rampa boyunca yük akımına eklenir. Toplam, kaynağın bildirdiği akımı aşmamalıdır. [[calc:inrush?mode=ramp&v=5&v_u=V&c=100u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=2&tss_u=ms|Anahtarın arkasında 100 µF, 2 ms]]
- **ST’den iki küçük ek:** D+/D− hatlarındaki veri trafiğinin gürültüsüne karşı, sokete yakın, VBUS ile toprak arasında 100 pF; aşmaya (overshoot) karşı da VBUS’ta bir sönümleme ağı: 1 µF ve ona paralel, 1 Ω ile seri bağlı 4,7 µF (ST AN5225). Kablo endüktansı ile seramik kondansatörün gerilimde nasıl aşma oluşturduğunu [[lesson:power-architecture|güç mimarisi]] dersindeki sıcak takma bölümü anlatır.
- **Boş pil (dead battery):** pili boşken şarj edilmesi gereken bir cihaz, kendi beslemesi yokken de iki CC pininde Rd göstermelidir; yoksa kaynak VBUS’u hiç açmaz (USB Type-C şartnamesi). Sıradan dirençler bunu kendiliğinden yapar; denetleyicilerde ve port koruma entegrelerinde bunun için "dead battery" pinleri ya da iç dirençler bulunur (ST AN5225, TI TPD8S300).
- **Rd hiç kaybolmamalı:** kart açılırken Rd’yi başka bir devre devralıyorsa (ör. boş pil dirençlerinden denetleyicinin kendi Rd’sine geçiş), CC’deki gerilim 10 ms’den uzun süre değişmemelidir; yoksa adaptör bunu çıkarılma sayıp VBUS’u kesebilir (TI TPD8S300).

Böyle bir portun gerçek bir karttaki hali [[lesson:example-project|uçtan uca örnek proje]] dersindedir: USB-C’den beslenen, en çok 500 mA çeken bir sensör kartı.

### Sokete varan gerilim

Kablo da beslemenin parçasıdır. Bir kablo, anma akımında VBUS telinde 500 mV, GND telinde 250 mV düşürebilir (kontaklar dahil): toplam 750 mV. GND’deki daha dar sınır, CC sinyalleşmesini korumak içindir (USB Type-C şartnamesi).

Type-C akımı bildiren, sabit kablolu bir şarj cihazı, fişinde yüksüzken 4,75–5,5 V, 3 A’de 4,0–5,5 V vermek zorundadır. Demek ki 3 A çeken bir tüketici, soketindeki gerilim 4,0 V’a düştüğünde de çalışabilmelidir. USB PD’de de aynı 0,75 V geçerlidir: üzerinde anlaşılan gerilimin alt sınırından düşülür (gerilimin kendisi yüksüzken ±%5’tir).

- **Regülatör için anlamı:** hesap 5,0 V’tan değil, en düşük giriş geriliminden başlar. [[lesson:power-architecture|Güç mimarisi]] dersindeki düşüm gerilimi (dropout) denetimini 4,0 V eksi karttaki düşümlerle yapın. Tam 5 V isteyen bir yük doğrudan VBUS’a bağlanamaz: VBUS 4,0 V ile 5,5 V arasında herhangi bir değerde olabilir.
- **Kart kendi düşümünü ekler:** [[lesson:trace-current|akım taşıyan izler]] dersinin 3 A’lik örneğinde (dış katman, 1 oz bakır, 20 °C ısınma) 1,072 mm’lik bir iz gerekir; bu iz 100 mm’de 151,3 mV düşürür ve 4,0 V’tan 3,85 V kalır. Sigortanın ve yük anahtarının düşümü bunun üzerine gelir ([[calc:dcdrop|güç yolu gerilim düşümü]]). [[calc:trace?I=3&dT=20&L=100|3 A’lik VBUS izi]]

## 5 V’tan fazlası: USB Power Delivery

Rp’nin bildirebildiği en yüksek güç 5 V’ta 3 A, yani 15 W’tır. Daha fazlası USB Power Delivery’dir (PD).

| Seviye | Gerilim | Akım | Güç |
|---|---|---|---|
| USB 2.0 | 5 V | 500 mA | 2,5 W |
| USB 3.x | 5 V | 900 mA | 4,5 W |
| USB Battery Charging 1.2 | 5 V | 1,5 A | 7,5 W |
| Yalnızca USB-C (Rp ile) | 5 V | 3 A | 15 W |
| USB PD 3.0 | 20 V’a kadar | 5 A’e kadar | 100 W’a kadar |
| USB PD 3.1 | 48 V’a kadar | 5 A’e kadar | 240 W’a kadar |

- **Direnç değil, anlaşma:** PD, CC teli üzerinden yaklaşık 300 kbit/s hızla yürüyen bir mesajlaşmadır (TI SLYY228). Kaynak verebildiklerini sıralar, tüketici bunlardan birini ister, kaynak kabul eder ve VBUS’u değiştirir. O ana kadar VBUS 5 V’tur.
- **Sabit gerilimler:** standart güç aralığında gerilimler 5, 9, 15 ve 20 V’tur. 3 A’e kadar her kablo yeter: 20 V’ta 60 W. 20 V’ta 5 A (100 W’a kadar) ise 5 A’lik bir kablo ister. Kaynağın gücü arttıkça sunduğu gerilimler çoğalır (ST AN5225): 15 W’a kadar yalnızca 5 V; 15–27 W arasında 9 V da; 27–45 W arasında 15 V da; 45–100 W arasında 20 V da. Basamaklar, 3 A’in her gerilimde verdiği güçtür: 5 V · 3 A = 15 W, 9 V · 3 A = 27 W, 15 V · 3 A = 45 W.
- **Genişletilmiş güç aralığı** (PD 3.1) 5 A’de 28, 36 ve 48 V’u ekler; güç 240 W’a kadar çıkar. Yalnızca bunun için işaretlenmiş kablolarla ve açıkça yapılan bir giriş el sıkışmasından sonra kullanılır (TI SLYY228).
- **PD’li bir tüketiciye ne gerekir?** Bir PD denetleyicisi (ya da PD çevre birimi olan bir mikrodenetleyici) ve en yüksek gerilime göre seçilmiş bir güç yolu (TI SLYY228, ST AN5225). İki direnç artık portun tamamı değildir.
- **VCONN:** kaynak, karşıya bağlanmayan CC pininden 3,0–5,5 V vererek kablodaki elektroniği besler. SuperSpeed pinlerini kullanan bir kaynak burada 1 W verebilmelidir; yalnızca USB 2.0 sunan ve 3 A’e kadar akım veren bir kaynağın VCONN vermesi gerekmez (USB Type-C şartnamesi).
- **Alternatif modlar** (ör. SuperSpeed çiftleri ve SBU pinleri üzerinden DisplayPort) da PD mesajlarıyla kararlaştırılır (TI SLYY109).

## Koruma

USB-C portu kullanıcıya, her kabloya ve her adaptöre açıktır. Üç şey hesaba katılır: VBUS 5 V’tan yüksek olabilir, CC ve SBU pinleri VBUS’a değebilir, veri hatları ESD görür.

- **VBUS her zaman 5 V değildir.** PD ile VBUS 20 V olabilir: kurallar içinde 21 V’a, geçişlerde 21,5 V’a kadar (TI TPD8S300). Arızalı ya da kurallara uymayan bir adaptör de VBUS’a yüksek gerilim verebilir, cihaz PD kullanmasa bile. Tüketicilerde VBUS’a aşırı gerilim koruması bu yüzden önerilir (ST AN5225, TI TPD8S300).
- **VBUS’taki TVS, VBUS’un alabileceği en yüksek gerilime göre seçilir:** ST, 5 V’tan 20 V’a kadar her VBUS gerilimi için ayrı bir parça verir (ST AN5225). Yalnızca 5 V ile çalışan bir portta, kurallara uyan bir kaynağın verebileceği en yüksek gerilim 5,5 V’tur: 4,75–5,5 V aralığının üst ucu. [[lesson:example-project|Uçtan uca örnek proje]] bu TVS için iki koşul koyar: çalışma (stand-off) gerilimi en az 5,5 V olmalı, kenetleme (kıskaç) gerilimi de TVS’nin arkasındaki parçanın mutlak en yüksek geriliminin altında kalmalıdır. PD portunda denetim en yüksek PD geriliminden başlar.
- **Veri hattı için seçilmiş 5 V’luk bir diyot VBUS’a uymaz:** koruma hesaplayıcısının "USB 2.0 veri hattı" örneğindeki diyotu (çalışma gerilimi 5 V, kırılma 6 V, 16 A’de kenetleme 10 V) 5,5 V’luk bir hatta deneyin; arkadaki parçanın sınırı da o örnekteki gibi 6 V olsun. Hesaplayıcı iki koşulun da sağlanmadığını gösterir: 5 V < 5,5 V (pay −500 mV) ve 16 A’de 10 V > 6 V (pay −4 V). 5 V’luk bir çalışma gerilimi veri hatlarına yeter (o örnekte hat 3,6 V’tur), VBUS’a yetmez; TVS’nin arkasındaki parça da TVS’nin kenetlediği gerilime dayanmalıdır. ESD dizilerinin VBUS kanalı da aynı ölçüyle denetlenir. [[calc:protection?mode=tvs&ev=custom&vl=5.5&vabs=6&vrwm=5&vbr=6&vc=10&ipp=16&ipk=16|VBUS’ta 5 V’luk bir TVS]]
- **CC ve SBU pinleri VBUS’a değebilir.** Küçük konnektörde CC ve SBU pinleri VBUS pinlerinin hemen yanındadır (şekilde A4 ile A5, A8 ile A9). Fişin burulması ya da kayması, kir ya da nem VBUS’u bu pinlere kısa devre edebilir (TI TPD8S300). ST bu arızayı CC pinleri için, mekanik olarak zayıf bir konnektörde fiş çekilirken görülen ve yalnızca PD gerilimleri kullanılırken önem taşıyan bir durum olarak anar (ST AN5225). Kısa devre gerilim altında oluştuğu için gerilim çınlar ve oturduğu değerin iki katına kadar çıkabilir: 20 V’luk bir VBUS’ta pinde 40 V’a yakın bir tepe. Hattaki bir kondansatörün kapasitesi gerilimle azalıyorsa tepe daha da yükselir; TI, 44 V’tan fazlasının görülebileceğini yazar (TI TPD8S300). Bu, [[lesson:power-architecture|güç mimarisi]] dersindeki sıcak takmanın bir sinyal pinindeki halidir.
- **CC ve SBU’daki parçalar için sonucu:** 5 V’luk bir hat için seçilmiş koruma parçası, daha yüksek bir VBUS’a kısa devrede bozulur. PD gerilimlerinin bulunabildiği bir portta koruma 20 V’ta çalışmaya göre seçilir (ST: 20 V’a uygun bir TVS; TI: çalışma gerilimi 21,5 V’un üzerinde, önerilen 24 V) ya da işi, aşırı gerilim anahtarları olan bir port koruma entegresi üstlenir (ST AN5225, TI TPD8S300).
- **CC’de kondansatör, yalnızca PD portlarında:** PD alıcısı CC hattında belirli bir kapasite ister; PD şartnamesi 200–600 pF’a izin verir. ST her CC hattına, sokete yakın, 390 pF ±%10 koyar (ST AN5225, TI TPD8S300).
- **Veri hatları,** her USB portunda olduğu gibi, sokete yakın ve düşük kapasiteli bir ESD korumasıyla korunur: [[lesson:esd-protection|ESD ve koruma]].

## Veri hatları

- **USB 2.0:** soketin iki çifti birleştirildiği için PHY, fiş hangi yönde takılırsa takılsın çifti görür (TI SLYY228). Birleşme noktasından sonra çift, sıradan bir USB 2.0 çiftidir; arayüz aracı onun için 90 Ω ±%10 verir. [[calc:interfaces?iface=usb2|USB 2.0 kuralları]]
- **SuperSpeed:** TX ve RX çiftleri aynı yolla birleştirilemez: bu hızlarda saplama sinyali bozar. Ya iki PHY gerekir ya da CC pinlerinden algılanan yöne göre anahtarlanan bir çoklayıcı (TI SLYY228, TI SLYY109). [[calc:interfaces?iface=usb3|USB 3.x kuralları]]
- **Yönlendirme:** çiftin konnektörden entegreye nasıl çekildiği, ESD dizisinin ve varsa AC kuplaj kondansatörlerinin yeri [[lesson:highspeed-routing|hızlı arayüzleri yönlendirmek]] dersindedir.

## Senaryo: Type-A portunda çalışan kart USB-C şarj cihazında çalışmıyor

USB-C soketli küçük bir kart 5 V’unu USB’den alıyor. Tezgâhta hep bir dizüstü bilgisayarın Type-A portuna, A–C kabloyla takıldı ve sorunsuz çalıştı. İlk müşteri kartı bir USB-C şarj cihazına, C–C kabloyla takıyor: kart açılmıyor.

1. **Farkı bulun.** A–C kablonun arkasında VBUS hep açıktır. USB-C şarj cihazı ise CC pininde bir tüketici görene kadar VBUS’u kapalı tutar. Soru "5 V nereye gitti?" değil, "şarj cihazı neden tüketici görmüyor?" sorusudur.
2. **CC pinlerini ölçün.** Kablo iki ucundan takılıyken kartta CC1 ve CC2’yi GND’ye göre ölçün; kartın beslenmesi gerekmez, gerilimi kaynağın Rp’si üretir. Doğru bir tüketicide kablonun bağladığı pinde üç değerden biri okunur: yaklaşık 0,4 V, 0,9 V ya da 1,7 V (hesaplayıcıda 417,3 mV, 941 mV ve 1,689 V); hangisi olduğu şarj cihazının bildirdiği akıma bağlıdır.
3. **Birinci neden: Rd yok.** Pin "takılı bir şey yok" eşiğinin (1,65 V; 3 A bildiren kaynakta 2,75 V) üzerindeyse o pinde pull-down direnci yoktur: dirençler takılmamıştır, yanlış değerdedir ya da yanlış nete gitmektedir. Dizüstünün portu onlara hiç ihtiyaç duymamıştı.
4. **İkinci neden: iki pine tek direnç.** CC1 ile CC2 birbirine bağlanmış ve tek bir 5,1 kΩ’u paylaşıyorsa sonuç kabloya göre değişir. Elektroniği olmayan bir kablo tek bir CC teli bağlar; kaynak 5,1 kΩ görür ve her şey çalışır. Elektronik işaretli bir kablo ise VCONN kontağındaki Ra’yı (0,8–1,2 kΩ) öbür CC pinine getirir; pinler birbirine bağlı olduğundan kaynak 5,1 kΩ’a paralel Ra görür: 1 kΩ için 836,1 Ω. 3 A bildiren bir kaynakta (5 V’a 10 kΩ) bu 385,8 mV eder (Ra’nın 0,8–1,2 kΩ aralığında 0,32–0,44 V): elektronik işaretli kablo bandının (0–0,75 V) içinde, tüketici bandının (0,85–2,45 V) altında. 1,5 A bildiren kaynakta (22 kΩ) 0,183 V (bant 0–0,35 V), varsayılanda (56 kΩ) 0,074 V (bant 0–0,15 V) olur. Kaynak her durumda o pinde Rd değil Ra görür: onun için tüketici yoktur, VBUS kapalı kalır. [[calc:combine?k=R&v1=5k1&v2=1k&v3=|5,1 kΩ ∥ 1 kΩ]] [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=10k&r1_u=ohm&r2=836&r2_u=ohm&rl=&rtol=0|10 kΩ ve 836 Ω]]
5. **Düzeltin ve teste ekleyin.** Her CC pinine kendi 5,1 kΩ’u konur. Sonra yeniden ölçün: bağlı pinde üç değerden biri okunmalı ve VBUS gelmelidir. Port bundan sonra C–C kabloyla iki yönde, elektronik işaretli bir kabloyla (SuperSpeed taşıyan her kablo ve her 5 A’lik kablo böyledir) ve A–C kabloyla denenir.

## Sık yapılan hatalar

- CC1 ile CC2’ye tek bir 5,1 kΩ bağlamak: elektronik işaretli bir kabloda kaynak Rd’yi değil kablonun Ra’sını görür, VBUS kapalı kalır.
- Rd’yi hiç koymamak: kart, VBUS’un hep açık olduğu A–C kabloda çalışır; USB-C şarj cihazında ya da C–C kabloda açılmaz.
- CC’yi okumadan 1,5 A ya da 3 A çekmek: yalnızca varsayılan akım garantidir; eski tip bir kablonun ya da küçük bir kaynağın ucunda kart, bildirilenden fazlasını çeker.
- Sokette 5,0 V olduğunu varsaymak: 3 A’de gelen gerilim 4,0 V’a kadar düşebilir, karttaki düşümler de bundan çıkar; regülatör çıkışını tutamaz.
- VBUS’a doğrudan 10 µF’tan fazlasını bağlamak: bir tüketicinin gösterebileceğinden fazladır; büyük kapasitenin yeri yük anahtarının arkasıdır.
- PD gerilimi görebilen bir portun VBUS, CC ya da SBU pinine 5 V’luk bir TVS (ya da 5 V’luk hat için seçilmiş başka bir parça) koymak: parça yüksek VBUS’ta iletir, VBUS’a kısa devrede bozulur.
- SuperSpeed çiftlerini USB 2.0 çiftleri gibi birleştirmek: saplama, bu hızlarda sinyali bozar.

> [!QUIZ] Bir kaynak, 5 V’a bağlı 22 kΩ’luk bir Rp ile akım bildiriyor. Rd’si 5,1 kΩ olan bir tüketici CC’de hangi gerilimi görür, ne kadar akım çekebilir? Gerilim bir süre sonra 0,42 V’a düşerse ne yapmalıdır?
> 5 V · 5,1 / (22 + 5,1) = 0,941 V: 0,70–1,16 V bandının içindedir; tüketici 1,5 A’e kadar çekebilir. 0,42 V ise 0,25–0,61 V bandındadır: kaynak bildirdiği seviyeyi varsayılana düşürmüştür. Tüketici yükünü varsayılan akıma indirmek zorundadır: USB 2.0 portunda 500 mA, USB 3.x portunda 900 mA.

> [!QUIZ] 3 A çekmek üzere tasarlanmış bir kart, Type-A soketli bir şarj cihazına A–C kabloyla takılıyor. Kart CC’de ne görür, ne kadar akım çekebilir?
> Kablonun Type-C fişindeki Rp 56 kΩ’dur: eski tip bir kablo yalnızca varsayılan değeri kullanabilir, çünkü arkasındaki portun ne verebildiğini bilemez. Kart CC’de yaklaşık 0,42 V görür (0,25–0,61 V bandı) ve yalnızca varsayılan akımı çekebilir: USB 2.0 portunda 500 mA, USB 3.x portunda 900 mA. CC’yi okumadan 3 A çeken bir kart, burada bildirilen akımın kat kat üzerine çıkar.

> [!QUIZ] 3 A çeken bir kartın regülatörü, girişinde en az 4,5 V istiyor. Tasarımcı sokette 5,0 V olacağını varsaymış; VBUS izi 151,3 mV düşürüyor. Kart, sabit kablolu bir USB-C şarj cihazında çalışır mı?
> Garanti değildir. Şarj cihazı fişinde yüksüzken 4,75–5,5 V, 3 A’de ise 4,0–5,5 V vermek zorundadır. En kötü durumda sokette 4,0 V, regülatörün girişinde 4,0 − 0,151 = 3,85 V vardır: istenen 4,5 V’un 0,65 V altında. 3,85 V’ta da çalışan bir regülatör seçilmelidir; karttaki düşümü azaltmak bu değeri ancak 4,0 V’a yaklaştırır, çünkü 4,0 V’un kendisi değişmez.

> [!QUIZ] Bir cihaz 40 W istiyor. Bu güçteki bir PD kaynağı hangi gerilimleri sunar, hangi kablo gerekir, port neye göre korunur?
> 27–45 W arasındaki bir kaynak 5, 9 ve 15 V sunar (ST AN5225). 15 V’ta 40 W, 40 / 15 = 2,67 A eder: 3 A’in altındadır, her kablo yeter; 5 A’lik, elektronik işaretli kablo ancak 20 V’ta 60 W’ın üzerinde gerekir. Cihaza bir PD denetleyicisi ve en yüksek gerilime göre seçilmiş bir güç yolu gerekir. Koruma 5 V’a göre değil, portun görebileceği en yüksek VBUS’a göre seçilir: VBUS’taki TVS ona göre, CC ve SBU’daki koruma 20 V’ta çalışmaya göre (TI’a göre çalışma gerilimi 21,5 V’un üzerinde).

## Kontrol listesi

- Portun güç ve veri rolü ile istenen güç yazıldı; 15 W’ın üzeri için USB PD planlandı.
- CC1’de ve CC2’de ayrı ayrı 5,1 kΩ var; VBUS’tan açılması gereken bir kart (ör. pili boşken) beslemesizken de Rd gösteriyor.
- Varsayılandan fazla akım çekilecekse Rd ±%10 ya da daha dar toleranslı, CC gerilimi izleniyor ve yük kaynağın bildirdiği akımı aşmıyor.
- Dört VBUS pini ve dört GND pini soketin dibinde birleştirildi; VBUS izi akıma ve gerilim düşümüne göre hesaplandı.
- VBUS’ta doğrudan en çok 10 µF var; fazlası, takıldıktan sonra açılan bir yük anahtarının arkasında ve şarj akımı hesaplandı.
- Regülatör, 3 A’de soketteki 4,0 V eksi karttaki düşümlerle çalışıyor.
- VBUS’taki TVS ile CC ve SBU koruması, portun görebileceği en yüksek VBUS’a göre seçildi; aşırı gerilim koruması düşünüldü; PD portunda her CC hattının kondansatörü var (200–600 pF; ST: 390 pF).
- D+ ve D− çiftleri soketin dibinde birleştirildi (birleştirme izi 3,5 mm’yi geçmiyor), ESD dizisi sokete yakın; SuperSpeed varsa çoklayıcı ya da iki PHY var.
- Port C–C kabloyla iki yönde, elektronik işaretli bir kabloyla ve A–C kabloyla denendi.

## Sırada ne var?

Böyle bir portun gerçek bir kartta nasıl yer aldığını [[lesson:example-project|uçtan uca örnek proje]] gösterir; kart ilk kez takılırken nelere bakılacağı [[lesson:bring-up|kartın ilk çalıştırılması]] dersindedir. Port da, kartın geri kalanı gibi, üretimden önce şemada denetlenir. Sıradaki ders: [[lesson:schematic-review|Şematik inceleme]].
`,
    en: `
## Why it matters

USB-C looks like the easiest connector on a board: one small receptacle for power and for data. It gets a lesson of its own because of what its shape does not say. The plug goes in either way up, and a cable with USB-C at both ends has two identical plugs: the shape of the connector does not show which side supplies the power, how much current it can deliver, or which way round the data lines are connected. All of this is settled electrically, on two pins: CC1 and CC2. The same connector carries anything from 2.5 W (5 V, 500 mA) to 240 W (48 V, 5 A).

A port that is drawn without knowing this shows the same four failures again and again:

- **A board that stays dead on a USB-C charger:** there are no pull-down resistors on the CC pins, so the charger never switches its output on.
- **A board that works with one cable and not with another:** the two CC pins share one resistor; that is enough for a simple cable and fails with a cable that has electronics in its plug.
- **A board that resets at full load:** the design assumed 5.0 V at the receptacle; at 3 A as little as 4.0 V may arrive there.
- **A port that dies at a higher voltage:** parts chosen for a 5 V line sit on pins that can see 20 V.

This lesson covers the port from the receptacle inwards: the pins, the roles of the two ends, what the CC pins do, the simplest correct design (a device that only takes 5 V, with USB 2.0), what USB Power Delivery adds, protection and the data lines. Routing the pairs is in [[lesson:highspeed-routing|routing high-speed interfaces]], choosing a TVS in [[lesson:esd-protection|ESD and protection]], and the input chain behind the connector in [[lesson:power-architecture|power architecture]].

> [!NOTE] The numbers and rules of this lesson come from these documents: the USB Type-C specification (USB-IF; read in Release 1.3), ST AN5225 (USB Type-C Power Delivery with STM32), TI SLYY228 (an e-book on USB Type-C and USB Power Delivery), TI SLYY109 (a primer on USB Type-C and USB Power Delivery) and TI TPD8S300 (the datasheet of a port protection IC; not a part recommendation). The 100 µF capacitor, the 2 ms ramp, the 100 mm trace, the TVS values and the 6 V limit of the calculation examples are example values: they are taken from the examples of other lessons and of the calculators themselves. The current release of the specification and the datasheets of your own parts come first.

## The connector and its pins

The receptacle on the board has 24 contacts: two rows of 12, A1–A12 and B1–B12. Row B lies under row A, in the opposite order: B12 is under A1 and B1 under A12. The connector is small: 8.4 mm wide and 2.6 mm high (ST AN5225).

[[fig:receptacle-pins]]

| Group | Pins | Job | With the plug turned over |
|---|---|---|---|
| VBUS | A4, A9, B4, B9 | supply | unchanged |
| GND | A1, A12, B1, B12 | ground and return path | unchanged |
| CC1, CC2 | A5, B5 | the Configuration Channel: signals attach, orientation and current; carries the USB PD messages | the CC wire of the cable arrives on the other pin |
| D+, D− | A6 and A7, B6 and B7 | USB 2.0 | unchanged, because the two pairs are joined |
| SBU1, SBU2 | A8, B8 | Sideband Use: two extra lines, used by alternate modes (DisplayPort, for example) | swapped |
| TX1, RX1, TX2, RX2 | A2 and A3, B10 and B11, B2 and B3, A10 and A11 | the four SuperSpeed pairs (USB 3.x) | swapped: a multiplexer or two transceivers (PHYs) are needed |

- **Why does turning the plug over do no harm?** A plug that is turned over meets row B with the contacts that met row A before: contact An lands on pin Bn. VBUS, GND, D+ and D− have the same number in both rows, so they do not notice the orientation (ST AN5225, TI SLYY228). CC, SBU and the SuperSpeed pairs do: the port has to find out which way round the plug is.
- **The plug has fewer contacts:** only one D+/D− pair (B6 and B7 are missing in the plug) and only one CC contact (A5). Contact B5 of the plug is VCONN: the supply for the electronics inside a cable.
- **The USB 2.0 receptacle:** for devices that only use USB 2.0 the specification defines a second receptacle. It has no SuperSpeed contacts (A2, A3, A10, A11, B2, B3, B10 and B11 are left out); the other 16 contacts are in place (USB Type-C specification). This receptacle is enough for the simplest design of this lesson.
- **Join all of them:** the four VBUS pins are connected together on the board, right at the receptacle, and so are the four GND pins (USB Type-C specification).
- **5 A in the receptacle, 3 A in the cable:** the receptacle is specified for 5 A; a standard cable is rated for 3 A. A 5 A cable has to be electronically marked: a chip in its plug reports what the cable can carry. All Type-C cables that also carry the SuperSpeed lines (full-featured cables) are electronically marked; USB 2.0 Type-C cables may or may not be.

## Roles: who supplies the power, who runs the data?

Two questions are answered separately for every port: who supplies the power, and who runs the data bus?

| Power role | What it does | What it shows on the CC pins |
|---|---|---|
| Source | supplies power on VBUS | a pull-up resistor: Rp |
| Sink | takes power from VBUS | a pull-down resistor: Rd |
| Dual-role power port (DRP) | can be either | alternates between Rp and Rd until something is attached |

- **Data roles:** the downstream-facing port (DFP) is the host or a hub port; the upstream-facing port (UFP) is the device. A port that can be either is a dual-role data port (DRD).
- **At attach the roles go together:** the source is the DFP and the sink is the UFP. Swapping the power role or the data role afterwards takes USB Power Delivery messages (ST AN5225, TI SLYY109).
- **The least a Type-C port has to do** (ST AN5225): detect attach and detach, detect the orientation of the plug, and offer a USB 2.0 connection.

## The CC pins: attach, orientation and current

A source pulls each of its two CC pins up to a voltage through an Rp; a sink connects each of its two CC pins to ground through an Rd: every pin has a resistor of its own (USB Type-C specification). The cable, however, has a single CC wire, so in each receptacle only one of the two CC pins is connected through. That one wire carries three things at once:

- **Attach:** when Rp and Rd meet, the voltage on the CC pin leaves its idle value; both sides see that something has been plugged in.
- **Orientation:** which of the two CC pins is connected through tells which way round the plug is.
- **Current:** the source uses the value of Rp to advertise the current it can deliver.

A source looks at both CC pins together and concludes from the pair what is attached (USB Type-C specification):

| On one CC pin | On the other | What the source concludes |
|---|---|---|
| open | open | nothing attached |
| Rd | open | a sink |
| Ra | open | an electronically marked cable with no sink at its end |
| Rd | Ra | an electronically marked cable with a sink at its end |
| Rd | Rd | a debug accessory |
| Ra | Ra | an audio adapter accessory |

Ra is the load an electronically marked cable shows on its VCONN contact before VCONN is applied: at least 800 Ω and at most 1.2 kΩ, that is, far less than Rd. The source tells Rd, Ra and an open pin apart by the voltage on its own CC pin; the thresholds depend on the current the source itself advertises:

| The source advertises | Electronically marked cable (Ra) | Sink (Rd) | Nothing |
|---|---|---|---|
| Default USB power | 0–0.15 V | 0.25–1.50 V | above 1.65 V |
| 1.5 A | 0–0.35 V | 0.45–1.50 V | above 1.65 V |
| 3.0 A | 0–0.75 V | 0.85–2.45 V | above 2.75 V |

> [!RULE] VBUS is off until the source has seen a sink. Only then does the source switch VBUS on, within 275 ms, and it switches VBUS off again when the sink is detached. The exception is a legacy host or charger behind a Type-A to Type-C cable (or another legacy cable): there VBUS is always on (USB Type-C specification).

### How much current? The value of Rp

There are three levels, and the source can form each of them in three ways (USB Type-C specification, ST AN5225). The last column of the table answers the sink’s question: how much current may I draw?

| Current the source can deliver | Rp to 4.75–5.5 V | Rp to 3.3 V ±5 % | A current source in place of Rp | Voltage across Rd at the sink |
|---|---|---|---|---|
| Default USB power | 56 kΩ ±20 % | 36 kΩ ±20 % | 80 µA ±20 % | 0.25–0.61 V |
| 1.5 A at 5 V | 22 kΩ ±5 % | 12 kΩ ±5 % | 180 µA ±8 % | 0.70–1.16 V |
| 3.0 A at 5 V | 10 kΩ ±5 % | 4.7 kΩ ±5 % | 330 µA ±8 % | 1.31–2.04 V |

- **What does "default" mean?** The current that the USB data standard of the port gives: 500 mA on a USB 2.0 port and 900 mA on a USB 3.x port.
- **Rd is 5.1 kΩ.** With a tolerance of ±20 % the source detects the sink, but the sink cannot read the current level from the voltage; a sink that reads the level needs ±10 %. The third form the specification allows is a voltage clamp of 1.1 V ±20 %.
- **A sink that only supports the default power** regards itself as connected while the CC voltage is between 0.25 V and 2.18 V.

[[fig:cc-divider]]

Rp and Rd form a voltage divider ([[lesson:circuit-basics|circuit calculation basics]]). With Rp to 5 V and Rd = 5.1 kΩ the divider calculator gives 417.3 mV for 56 kΩ, 941 mV for 22 kΩ and 1.689 V for 10 kΩ: each lies inside its band. A current source arrives at the same place: 330 µA · 5.1 kΩ = 1.683 V. [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=56k&r1_u=ohm&r2=5k1&r2_u=ohm&rl=&rtol=0|56 kΩ and 5.1 kΩ]] [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=22k&r1_u=ohm&r2=5k1&r2_u=ohm&rl=&rtol=0|22 kΩ and 5.1 kΩ]] [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=10k&r1_u=ohm&r2=5k1&r2_u=ohm&rl=&rtol=0|10 kΩ and 5.1 kΩ]]

- **Why ±10 %?** The calculation shows it. With a source that advertises 1.5 A, the highest voltage occurs with the smallest Rp (22 kΩ − 5 % = 20.9 kΩ), the highest supply (5.5 V) and the largest Rd. With Rd at +10 % (5.61 kΩ) the calculator gives 1.164 V: the top edge of the 1.5 A band (1.16 V). With Rd at +20 % (6.12 kΩ) it gives 1.246 V: outside the band and above the threshold at which the specification separates 1.5 A from 3 A (1.23 V). Such a sink can read 3 A on a source that advertises 1.5 A. [[calc:divider?mode=analyse&vin=5.5&vin_u=V&r1=20k9&r1_u=ohm&r2=5k61&r2_u=ohm&rl=&rtol=0|Rd +10 %: 5.61 kΩ]] [[calc:divider?mode=analyse&vin=5.5&vin_u=V&r1=20k9&r1_u=ohm&r2=6k12&r2_u=ohm&rl=&rtol=0|Rd +20 %: 6.12 kΩ]]
- **The duty of the sink:** a sink that wants more than the default current watches the CC voltage, keeps its load within the current the source advertises, and reduces its load when the source lowers that level (USB Type-C specification). The level of the CC lines can be measured with two ADC inputs of the microcontroller, for example (ST AN5225); the thresholds that separate the levels are 0.66 V and 1.23 V (USB Type-C specification). The source, for its part, has to protect itself against a sink that draws more than the source advertised. A sink that never needs more than the default current need not measure CC (ST AN5225).
- **A legacy cable always says "default".** In a cable with a Type-A plug (or another legacy plug) at its far end, the Rp is inside the cable, in its Type-C plug, and it may only have the default value: 56 kΩ (±5 % there). The cable cannot know what the port behind it is able to deliver. Even if the source at the end of such a cable could deliver more, the sink reads only the default current from CC.
- **USB Battery Charging 1.2** (signalling on D+ and D−, up to 1.5 A) remains optional on Type-C ports.

## The simplest design: a 5 V sink with USB 2.0

Most boards want no more than this: 5 V from whatever is at the other end, and a USB 2.0 connection. The port then consists of a few passive parts.

[[fig:simple-sink]]

- **Two resistors, not one:** 5.1 kΩ from CC1 to ground and 5.1 kΩ from CC2 to ground (USB Type-C specification, ST AN5225, TI SLYY228). If the board never draws more than the default current, it need not measure the CC voltage; ST’s example uses ±20 % resistors in that case. If it is to draw 1.5 A or 3 A, the resistors are ±10 % or tighter and the board watches the CC voltage, before it raises its load and afterwards. Why each pin needs a resistor of its own is shown in the scenario below; the connector pass of [[lesson:schematic-review|schematic review]] asks the same question.
- **The two D+/D− pairs are joined:** the two D+ contacts are connected to each other and the two D− contacts to each other, as close to the receptacle as possible; according to the specification the joining trace should not be longer than 3.5 mm (USB Type-C specification, ST AN5225). This leaves a short stub on the pair. The lesson on [[lesson:highspeed-routing|routing high-speed interfaces]] says "no stubs" for USB 2.0; this joining at a Type-C receptacle is the exception the USB Type-C specification allows: at USB 2.0 speeds such a stub is acceptable (TI SLYY228). Everything after the joining point follows the USB 2.0 rules of that lesson.
- **At most 10 µF on VBUS:** a sink may show at most 10 µF on VBUS; if it needs more, the rest goes behind a load switch (or another power path) that is turned on only after the attach (TI SLYY228). ST puts 2.2 µF at the receptacle (rated 25 V or 50 V) and the large capacitance behind a MOSFET switch that turns on slowly and so limits the inrush current (ST AN5225). How slowly? The charging current is I = C · dV / dt ([[lesson:power-architecture|power architecture]]): in the 5 V example of that lesson, 100 µF charged in 2 ms draws 250 mA, which adds to the load current during the ramp. The sum has to stay within the current the source advertises. [[calc:inrush?mode=ramp&v=5&v_u=V&c=100u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=2&tss_u=ms|100 µF behind the switch, 2 ms]]
- **Two small additions from ST:** 100 pF from VBUS to ground close to the receptacle, against the noise of the activity on the D+/D− lines; and a damping network on VBUS against overshoot: 1 µF, and in parallel with it 4.7 µF in series with 1 Ω (ST AN5225). How the inductance of a cable and a ceramic capacitor make the voltage overshoot is explained in the hot-plug section of [[lesson:power-architecture|power architecture]].
- **Dead battery:** a device that has to be charged from an empty battery must show Rd on both CC pins even while it has no supply of its own; otherwise the source never switches VBUS on (USB Type-C specification). Plain resistors do this by themselves; controllers and port protection ICs have "dead battery" pins or built-in resistors for it (ST AN5225, TI TPD8S300).
- **Rd must never go missing:** if another circuit takes over Rd while the board powers up (the hand-over from dead-battery resistors to the controller’s own Rd, for example), the voltage on CC must not change for more than 10 ms; otherwise the adapter can take that for a detach and switch VBUS off (TI TPD8S300).

What such a port looks like on a real board is in [[lesson:example-project|a project from start to finish]]: a sensor board that is fed from USB-C and draws at most 500 mA.

### The voltage that arrives at the receptacle

The cable is part of the supply. At its rated current a cable may drop 500 mV in the VBUS wire and 250 mV in the GND wire (contacts included): 750 mV in total. The tighter limit on GND is there to protect the CC signalling (USB Type-C specification).

A charger with a captive cable that advertises a Type-C current has to deliver 4.75–5.5 V at no load and 4.0–5.5 V at 3 A, at its plug. So a sink that draws 3 A has to work with as little as 4.0 V at its receptacle. With USB PD the same 0.75 V applies: it comes off the lower limit of the negotiated voltage (the voltage itself is ±5 % at no load).

- **What it means for the regulator:** the calculation starts from the lowest input, not from 5.0 V. Do the dropout check of [[lesson:power-architecture|power architecture]] with 4.0 V minus the drops on the board. A load that needs an accurate 5 V cannot be connected straight to VBUS: VBUS may be anywhere between 4.0 V and 5.5 V.
- **The board adds its own drop:** the 3 A example of [[lesson:trace-current|current-carrying traces]] (outer layer, 1 oz copper, 20 °C rise) needs a 1.072 mm trace; over 100 mm this trace drops 151.3 mV, which leaves 3.85 V of the 4.0 V. The drops in the fuse and in the load switch come on top ([[calc:dcdrop|power path voltage drop]]). [[calc:trace?I=3&dT=20&L=100|A VBUS trace for 3 A]]

## More than 5 V: USB Power Delivery

The highest power Rp can advertise is 3 A at 5 V, that is 15 W. Anything beyond that is USB Power Delivery (PD).

| Level | Voltage | Current | Power |
|---|---|---|---|
| USB 2.0 | 5 V | 500 mA | 2.5 W |
| USB 3.x | 5 V | 900 mA | 4.5 W |
| USB Battery Charging 1.2 | 5 V | 1.5 A | 7.5 W |
| USB-C alone (with Rp) | 5 V | 3 A | 15 W |
| USB PD 3.0 | up to 20 V | up to 5 A | up to 100 W |
| USB PD 3.1 | up to 48 V | up to 5 A | up to 240 W |

- **A negotiation, not a resistor:** PD is an exchange of messages over the CC wire at about 300 kbit/s (TI SLYY228). The source lists what it can supply, the sink asks for one of the offers, the source accepts and changes VBUS. Until then VBUS is 5 V.
- **Fixed voltages:** in the standard power range the voltages are 5, 9, 15 and 20 V. Up to 3 A any cable will do: 60 W at 20 V. 5 A at 20 V (up to 100 W) takes a 5 A cable. A source offers more voltages as its power grows (ST AN5225): up to 15 W only 5 V; from 15 to 27 W also 9 V; from 27 to 45 W also 15 V; from 45 to 100 W also 20 V. The steps are the power that 3 A gives at each voltage: 5 V · 3 A = 15 W, 9 V · 3 A = 27 W, 15 V · 3 A = 45 W.
- **The extended power range** (PD 3.1) adds 28, 36 and 48 V at 5 A; the power rises to as much as 240 W. It is used only with cables that are marked for it, and only after an explicit entry handshake (TI SLYY228).
- **What does a PD sink need?** A PD controller (or a microcontroller with a PD peripheral) and a power path chosen for the highest voltage (TI SLYY228, ST AN5225). Two resistors are no longer the whole port.
- **VCONN:** the source feeds the electronics in a cable with 3.0–5.5 V on the CC pin that is not connected through. A source that uses the SuperSpeed pins has to be able to supply 1 W there; a source that offers USB 2.0 only and delivers up to 3 A need not supply VCONN (USB Type-C specification).
- **Alternate modes** (DisplayPort over the SuperSpeed pairs and the SBU pins, for example) are negotiated with PD messages as well (TI SLYY109).

## Protection

A USB-C port is open to the user, to any cable and to any adapter. Three things are planned for: VBUS can be higher than 5 V, the CC and SBU pins can touch VBUS, and the data lines see ESD.

- **VBUS is not always 5 V.** With PD, VBUS can be 20 V: up to 21 V within the rules and 21.5 V during transitions (TI TPD8S300). A defective or non-compliant adapter can also put a high voltage on VBUS, even if the device does not use PD. That is why overvoltage protection on VBUS is recommended for sinks (ST AN5225, TI TPD8S300).
- **The TVS on VBUS is chosen for the highest voltage VBUS can have:** ST gives a separate part for each VBUS voltage from 5 V to 20 V (ST AN5225). On a port that only ever works with 5 V, the highest voltage a compliant source can deliver is 5.5 V: the top of the 4.75–5.5 V range. [[lesson:example-project|A project from start to finish]] sets two conditions for this TVS: the stand-off voltage has to be at least 5.5 V, and the clamp voltage has to stay below the absolute maximum of the part behind the TVS. On a PD port the check starts from the highest PD voltage.
- **A 5 V diode chosen for a data line does not suit VBUS:** try the diode of the protection calculator’s "USB 2.0 data line" example (stand-off voltage 5 V, breakdown 6 V, clamping at 10 V at 16 A) on a 5.5 V line, and let the limit of the part behind it be 6 V as in that example. The calculator shows that neither condition is met: 5 V < 5.5 V (margin −500 mV) and 10 V at 16 A > 6 V (margin −4 V). A stand-off voltage of 5 V is enough for the data lines (3.6 V in that example), not for VBUS; and the part behind the TVS has to withstand the voltage the TVS clamps at. The VBUS channel of an ESD array is checked in the same way. [[calc:protection?mode=tvs&ev=custom&vl=5.5&vabs=6&vrwm=5&vbr=6&vc=10&ipp=16&ipk=16|A 5 V TVS on VBUS]]
- **The CC and SBU pins can touch VBUS.** In the small connector the CC and SBU pins lie right next to VBUS pins (A4 and A5, A8 and A9 in the figure). A plug that is twisted or slides, dirt or moisture can short VBUS to these pins (TI TPD8S300). ST names this fault for the CC pins, as something that happens while the plug is pulled out of a mechanically poor connector and that matters only where PD voltages are in use (ST AN5225). Because the short happens on a live line, the voltage rings and can rise to twice the value it settles at: a peak of nearly 40 V on the pin for a VBUS of 20 V. If a capacitor on the line loses capacitance with voltage, the peak is higher still; TI writes that more than 44 V can appear (TI TPD8S300). It is the hot plug of [[lesson:power-architecture|power architecture]], on a signal pin.
- **What follows for the parts on CC and SBU:** a protection part chosen for a 5 V line is destroyed by a short to a higher VBUS. On a port where PD voltages can be present, the protection is chosen for operation at 20 V (ST: a TVS that is suitable for 20 V; TI: a stand-off voltage above 21.5 V, with 24 V recommended), or a port protection IC with overvoltage switches takes over the job (ST AN5225, TI TPD8S300).
- **A capacitor on CC, on PD ports only:** the PD receiver needs a defined capacitance on the CC line; the PD specification allows 200–600 pF. ST fits 390 pF ±10 % on each CC line, close to the receptacle (ST AN5225, TI TPD8S300).
- **The data lines** are protected, as on any USB port, by low-capacitance ESD protection close to the receptacle: [[lesson:esd-protection|ESD and protection]].

## Data lines

- **USB 2.0:** because the two pairs of the receptacle are joined, the PHY sees the pair whichever way round the plug is (TI SLYY228). After the joining point the pair is an ordinary USB 2.0 pair; the interfaces tool gives 90 Ω ±10 % for it. [[calc:interfaces?iface=usb2|USB 2.0 rules]]
- **SuperSpeed:** the TX and RX pairs cannot be joined in the same way: at these speeds the stub ruins the signal. The port needs either two PHYs or a multiplexer that is switched according to the orientation detected on the CC pins (TI SLYY228, TI SLYY109). [[calc:interfaces?iface=usb3|USB 3.x rules]]
- **Routing:** how the pair is laid from the connector to the IC, and where the ESD array and any AC-coupling capacitors go, are in [[lesson:highspeed-routing|routing high-speed interfaces]].

## Scenario: a board that works on a Type-A port does not work on a USB-C charger

A small board with a USB-C receptacle takes its 5 V from USB. On the bench it was always plugged into the Type-A port of a laptop with an A-to-C cable, and it worked without a problem. The first customer plugs the board into a USB-C charger with a C-to-C cable: the board does not come up.

1. **Find the difference.** Behind an A-to-C cable VBUS is always on. A USB-C charger keeps VBUS off until it sees a sink on its CC pin. The question is not "where did the 5 V go?" but "why does the charger see no sink?".
2. **Measure the CC pins.** With the cable plugged in at both ends, measure CC1 and CC2 against GND on the board; the board need not be powered, because the voltage comes from the Rp of the source. On a correct sink the pin that the cable connects shows one of three values: about 0.4 V, 0.9 V or 1.7 V (417.3 mV, 941 mV and 1.689 V in the calculator); which one depends on the current the charger advertises.
3. **First cause: no Rd.** If the pin is above the "nothing attached" threshold (1.65 V; 2.75 V with a source that advertises 3 A), there is no pull-down on that pin: the resistors are not fitted, have the wrong value or go to the wrong net. The port of the laptop never needed them.
4. **Second cause: one resistor for two pins.** If CC1 and CC2 are tied together and share a single 5.1 kΩ, the result depends on the cable. A cable without electronics connects a single CC wire; the source sees 5.1 kΩ and everything works. An electronically marked cable, however, brings the Ra of its VCONN contact (0.8–1.2 kΩ) to the other CC pin; because the pins are tied together, the source sees Ra in parallel with 5.1 kΩ: 836.1 Ω for 1 kΩ. With a source that advertises 3 A (10 kΩ to 5 V) that makes 385.8 mV (0.32–0.44 V over the 0.8–1.2 kΩ range of Ra): inside the band of an electronically marked cable (0–0.75 V) and below the band of a sink (0.85–2.45 V). With a source that advertises 1.5 A (22 kΩ) it is 0.183 V (band 0–0.35 V), with the default (56 kΩ) 0.074 V (band 0–0.15 V). In every case the source finds Ra on that pin and not Rd: for the source there is no sink, and VBUS stays off. [[calc:combine?k=R&v1=5k1&v2=1k&v3=|5.1 kΩ ∥ 1 kΩ]] [[calc:divider?mode=analyse&vin=5&vin_u=V&r1=10k&r1_u=ohm&r2=836&r2_u=ohm&rl=&rtol=0|10 kΩ and 836 Ω]]
5. **Fix it and add it to the tests.** Each CC pin gets a 5.1 kΩ of its own. Then measure again: the connected pin has to show one of the three values and VBUS has to come up. From now on the port is tried with a C-to-C cable in both orientations, with an electronically marked cable (every cable that carries SuperSpeed and every 5 A cable is one) and with an A-to-C cable.

## Common mistakes

- Connecting a single 5.1 kΩ to both CC1 and CC2: with an electronically marked cable the source sees the Ra of the cable and not Rd, and VBUS stays off.
- Fitting no Rd at all: the board works on an A-to-C cable, where VBUS is always on, and does not come up on a USB-C charger or a C-to-C cable.
- Drawing 1.5 A or 3 A without reading CC: only the default current is guaranteed; on a legacy cable or on a small source the board draws more than was advertised.
- Assuming 5.0 V at the receptacle: at 3 A as little as 4.0 V arrives, and the drops on the board come off that; the regulator cannot hold its output.
- Connecting more than 10 µF directly to VBUS: that is more than a sink may show; the place for the large capacitance is behind the load switch.
- Putting a 5 V TVS (or any other part chosen for a 5 V line) on the VBUS, CC or SBU pin of a port that can see PD voltages: the part conducts at the higher VBUS and is destroyed by a short to VBUS.
- Joining the SuperSpeed pairs like the USB 2.0 pairs: at these speeds the stub ruins the signal.

> [!QUIZ] A source advertises its current with an Rp of 22 kΩ to 5 V. What voltage does a sink with an Rd of 5.1 kΩ see on CC, and how much current may it draw? What does it have to do if the voltage falls to 0.42 V after a while?
> 5 V · 5.1 / (22 + 5.1) = 0.941 V: inside the 0.70–1.16 V band, so the sink may draw up to 1.5 A. 0.42 V lies in the 0.25–0.61 V band: the source has lowered the level it advertises to the default. The sink has to reduce its load to the default current: 500 mA on a USB 2.0 port, 900 mA on a USB 3.x port.

> [!QUIZ] A board that is designed to draw 3 A is plugged into a charger with a Type-A socket through an A-to-C cable. What does the board see on CC, and how much current may it draw?
> The Rp in the Type-C plug of the cable is 56 kΩ: a legacy cable may only have the default value, because it cannot know what the port behind it is able to deliver. The board sees about 0.42 V on CC (the 0.25–0.61 V band) and may draw only the default current: 500 mA on a USB 2.0 port, 900 mA on a USB 3.x port. A board that draws 3 A without reading CC ends up several times above the advertised current here.

> [!QUIZ] The regulator of a board that draws 3 A needs at least 4.5 V at its input. The designer assumed 5.0 V at the receptacle; the VBUS trace drops 151.3 mV. Does the board work on a USB-C charger with a captive cable?
> It is not guaranteed. At its plug the charger has to deliver 4.75–5.5 V at no load, but 4.0–5.5 V at 3 A. In the worst case there is 4.0 V at the receptacle and 4.0 − 0.151 = 3.85 V at the input of the regulator: 0.65 V below the 4.5 V it needs. A regulator has to be chosen that still works at 3.85 V; reducing the drop on the board only moves that figure towards 4.0 V, because the 4.0 V itself does not change.

> [!QUIZ] A device needs 40 W. Which voltages does a PD source of that power offer, which cable is needed, and what is the port’s protection chosen for?
> A source between 27 and 45 W offers 5, 9 and 15 V (ST AN5225). 40 W at 15 V is 40 / 15 = 2.67 A: below 3 A, so any cable will do; a 5 A, electronically marked cable is only needed above 60 W at 20 V. The device needs a PD controller and a power path chosen for the highest voltage. The protection is chosen not for 5 V but for the highest VBUS the port can see: the TVS on VBUS for that voltage, and the protection on CC and SBU for operation at 20 V (according to TI, a stand-off voltage above 21.5 V).

## Checklist

- The power role and the data role of the port and the power it needs are written down; USB PD is planned for anything above 15 W.
- CC1 and CC2 each have a 5.1 kΩ of their own; a board that has to start from VBUS (with an empty battery, for example) shows Rd while it is unpowered.
- If more than the default current is drawn, Rd is ±10 % or tighter, the CC voltage is watched and the load does not exceed the current the source advertises.
- The four VBUS pins and the four GND pins are joined right at the receptacle; the VBUS trace is calculated for the current and for the voltage drop.
- There is at most 10 µF directly on VBUS; the rest is behind a load switch that is turned on after the attach, and the charging current is calculated.
- The regulator works with the 4.0 V at the receptacle at 3 A, minus the drops on the board.
- The TVS on VBUS and the protection on CC and SBU are chosen for the highest VBUS the port can see; overvoltage protection has been considered; on a PD port each CC line has its capacitor (200–600 pF; ST: 390 pF).
- The D+ and D− pairs are joined right at the receptacle (the joining trace does not exceed 3.5 mm) and the ESD array is close to the receptacle; with SuperSpeed there is a multiplexer or there are two PHYs.
- The port was tried with a C-to-C cable in both orientations, with an electronically marked cable and with an A-to-C cable.

## What next?

How such a port sits on a real board is shown in [[lesson:example-project|a project from start to finish]]; what to look at when the board is plugged in for the first time is in [[lesson:bring-up|board bring-up]]. Like the rest of the board, the port is checked in the schematic before fabrication. The next lesson: [[lesson:schematic-review|Schematic review]].
`,
  },
};
