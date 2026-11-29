import { figureFrom } from '../figures.js';
import { text, rect, path, circle, wave, axes } from '../../ui/svg.js';

const S = {
  tr: {
    mapCap: 'EMC testlerinin haritası. Üst satır üründen çıkan gürültüyü ölçer; alt satır ürünü dışarıdan rahatsız eder ve davranışına bakar. Sol sütun kablolarla, sağ sütun havadan taşınanı kapsar. ESD bağışıklık tarafındadır: deşarj kutuya veya bir konnektöre uygulanır, hem iletilir hem ışır.',
    mapCond: 'İletilen (kablolar üzerinden)',
    mapRad: 'Yayılan (hava üzerinden)',
    mapEmi: 'Emisyon: ürün → çevre',
    mapImm: 'Bağışıklık: çevre → ürün (testler: IEC 61000-4 serisi)',
    mapCe: ['150 kHz – 30 MHz', 'şebeke portu, LISN ile', 'gerilim: dBµV'],
    mapRe: ['30 MHz – 1 GHz', 'antenle, 3 m veya 10 m’den', 'alan şiddeti: dBµV/m'],
    mapCi: [['iletilen RF', '61000-4-6'], ['hızlı darbeler (EFT)', '61000-4-4'], ['surge', '61000-4-5'], ['gerilim çukurları', '61000-4-11']],
    mapRi: [['RF alanı', '61000-4-3'], ['manyetik alan', '61000-4-8'], ['(şebeke frekansında)', '']],
    mapEsd: 'ESD: kutuya ve konnektörlere deşarj',
    limCap: 'Şebeke portunda iletilen emisyon sınırları (FCC 47 CFR 15.107; CISPR 32 için de aynı değerler yayımlanır). Düz çizgi quasi-peak, kesikli çizgi ortalama sınırıdır; iki panelin dikey ölçeği aynıdır. Sınıf B’de sınır 0,15–0,5 MHz arasında frekansın logaritmasıyla düşer. Ölçülen spektrum, her dedektör için kendi çizgisinin altında kalmalıdır.',
    limB: 'Sınıf B (konut)',
    limA: 'Sınıf A (konut dışı)',
    limTicks: ['0,15', '0,5', '5', '30'],
    limQp: 'quasi-peak',
    limAvg: 'ortalama',
    layCap: 'Savunma katmanları, içeriden dışarıya. 1: gürültü kaynağında azaltılır. 2: kart, kesintisiz düzlem ve dikiş vialarıyla akımı izin altında tutar. 3: karttan çıkan her hat konnektörün dibinde filtrelenir. 4: kutu ekranlar, ama ancak açıklıkları ve birleşimleri kadar. 5: kablonun ekranı kutuya çepeçevre bağlanır. Her katman birkaç dB kazandırır; hiçbiri tek başına yetmez.',
    lay1: '1 kaynak: kenar hızı',
    lay2: '2 kart: düzlem, dönüş yolu',
    lay3: '3 kart kenarı: filtre',
    lay4: '4 kutu: ekran, açıklıklar',
    lay5: '5 kablo: ekran, şasi',
  },
  en: {
    mapCap: 'A map of the EMC tests. The top row measures the noise that leaves the product; the bottom row disturbs the product from outside and watches how it behaves. The left column covers what travels along cables, the right column what travels through the air. ESD belongs to immunity: the discharge is applied to the enclosure or to a connector, and is both conducted and radiated.',
    mapCond: 'Conducted (along cables)',
    mapRad: 'Radiated (through the air)',
    mapEmi: 'Emission: product → surroundings',
    mapImm: 'Immunity: surroundings → product (tests: IEC 61000-4 series)',
    mapCe: ['150 kHz – 30 MHz', 'mains port, with a LISN', 'voltage: dBµV'],
    mapRe: ['30 MHz – 1 GHz', 'antenna at 3 m or 10 m', 'field strength: dBµV/m'],
    mapCi: [['conducted RF', '61000-4-6'], ['fast transients', '61000-4-4'], ['surge', '61000-4-5'], ['voltage dips', '61000-4-11']],
    mapRi: [['RF field', '61000-4-3'], ['magnetic field', '61000-4-8'], ['(at power frequency)', '']],
    mapEsd: 'ESD: discharge to the enclosure and connectors',
    limCap: 'Conducted emission limits at the mains port (FCC 47 CFR 15.107; the same values are published for CISPR 32). The solid line is the quasi-peak limit, the dashed line the average limit; both panels share one vertical scale. In Class B the limit falls with the logarithm of frequency between 0.15 and 0.5 MHz. The measured spectrum must stay below the line of its own detector.',
    limB: 'Class B (residential)',
    limA: 'Class A (non-residential)',
    limTicks: ['0.15', '0.5', '5', '30'],
    limQp: 'quasi-peak',
    limAvg: 'average',
    layCap: 'The layers of defence, from the inside out. 1: the noise is reduced at its source. 2: the board keeps the current under the trace with a solid plane and stitching vias. 3: every line that leaves the board is filtered right at the connector. 4: the enclosure shields, but only as well as its openings and seams allow. 5: the cable shield is bonded to the enclosure all the way round. Each layer gains a few dB; none is enough alone.',
    lay1: '1 source: edge rate',
    lay2: '2 board: planes, return path',
    lay3: '3 board edge: filters',
    lay4: '4 enclosure: shield, openings',
    lay5: '5 cable: shield bond',
  },
};

/** Copper trace of stroke width w (plain numbers only). */
const trace = (d, w) => `<path class="cutr" style="stroke-width:${w}" d="${d}"/>`;
/** One decimal, with a decimal point whatever the language (for path data). */
const r1 = (n) => Math.round(n * 10) / 10;

/** Emission or immunity × conducted or radiated: the range and the typical test of each cell. */
function emcMap(lang) {
  const s = S[lang] ?? S.en;
  const cell = (x, y, h) => rect(x, y, 202, h, 'soft', ' rx="4"');
  // Emission cell: frequency range, how it is measured, the unit of the result.
  const emission = (x, [range, how, unit]) => cell(x, 38, 62)
    + text(x + 101, 58, range, { cls: 'val' }) + text(x + 101, 75, how, { cls: 'name', size: 11 }) + text(x + 101, 91, unit);
  // Immunity row: the disturbance on the left, its basic test standard on the right.
  const row = (x, y, what, std) => text(x + 10, y, what, { cls: 'name', anchor: 'start', size: 11 })
    + (std ? text(x + 192, y, std, { anchor: 'end' }) : '');
  const immunity = (x, rows) => cell(x, 126, 70) + rows.map(([what, std], i) => row(x, 144 + i * 15, what, std)).join('');
  const b = text(107, 14, s.mapCond, { cls: 'title' }) + text(313, 14, s.mapRad, { cls: 'title' })
    + text(8, 32, s.mapEmi, { cls: 'name', anchor: 'start' })
    + emission(6, s.mapCe) + emission(212, s.mapRe)
    + text(8, 120, s.mapImm, { cls: 'name', anchor: 'start' })
    + immunity(6, s.mapCi) + immunity(212, s.mapRi)
    // ESD spans both columns of the immunity row.
    + rect(6, 200, 408, 24, 'zone', ' rx="4"')
    + text(16, 216, s.mapEsd, { cls: 'name', anchor: 'start', size: 11 }) + text(404, 216, '61000-4-2', { anchor: 'end' });
  return figureFrom(420, 230, s.mapCap, b);
}

// Conducted limits: one panel per class (local coordinates, 204 wide),
// 40 … 80 dBµV over 0.15 … 30 MHz on a logarithmic axis.
const PX = 34;
const PW = 160;
const PY = 178;
const fX = (mhz) => PX + (PW * Math.log10(mhz / 0.15)) / Math.log10(200);
const dY = (db) => PY - (db - 40) * 3.5;
const limitLine = (pts, cls) => wave(pts.map(([mhz, db]) => [fX(mhz), dY(db)]), cls);

/** Quasi-peak (solid) and average (dashed) limit of one class; the y ticks are the limit values themselves. */
function limitPanel(title, ticks, qp, av, s) {
  let b = text(PX + PW / 2, 14, title, { cls: 'title' }) + text(PX - 5, 30, 'dBµV', { anchor: 'end' });
  for (const db of ticks) b += path(`M${PX},${r1(dY(db))}H${PX + PW}`, 'grid-l') + text(PX - 5, dY(db) + 4, String(db), { anchor: 'end' });
  [0.15, 0.5, 5, 30].forEach((mhz, i) => {
    b += path(`M${r1(fX(mhz))},${PY}V${PY - 144}`, 'grid-l') + text(fX(mhz), PY + 14, s.limTicks[i]);
  });
  b += axes(PX, PY, PW, 144) + text(PX + PW / 2, PY + 29, 'MHz')
    + limitLine(av, 'wave2') + limitLine(qp, 'wave')
    // Each line is named above its last (right-hand) segment.
    + text(PX + PW - 2, dY(qp[qp.length - 1][1]) - 7, s.limQp, { cls: 'val', anchor: 'end', size: 11 })
    + text(PX + PW - 2, dY(av[av.length - 1][1]) - 7, s.limAvg, { cls: 'name', anchor: 'end', size: 11 });
  return b;
}

function conductedLimits(lang) {
  const s = S[lang] ?? S.en;
  const b = limitPanel(s.limB, [46, 50, 56, 60, 66],
    [[0.15, 66], [0.5, 56], [5, 56], [5, 60], [30, 60]],
    [[0.15, 56], [0.5, 46], [5, 46], [5, 50], [30, 50]], s);
  const a = limitPanel(s.limA, [60, 66, 73, 79],
    [[0.15, 79], [0.5, 79], [0.5, 73], [30, 73]],
    [[0.15, 66], [0.5, 66], [0.5, 60], [30, 60]], s);
  return figureFrom(420, 214, s.limCap, `<g transform="translate(2,0)">${b}</g><g transform="translate(212,0)">${a}</g>`);
}

/** Source → board → board edge → enclosure → cable, numbered from the inside out. */
function defenceLayers(lang) {
  const s = S[lang] ?? S.en;
  const num = (x, y, n) => text(x, y, String(n), { cls: 'val' });
  // 4 · Enclosure with one opening in its top wall; a little field leaks out there.
  let b = rect(14, 28, 300, 118, 'soft', ' rx="6"') + rect(150, 27, 44, 2, 'air')
    + path('M162,19q10,-9 20,0M156,13q16,-13 32,0', 'flow');
  // 2 · Board: a solid plane, stitched along its edges.
  b += rect(40, 50, 236, 74, 'cu plane');
  for (let x = 48; x <= 268; x += 20) b += circle(x, 55, 2, 'hole') + circle(x, 119, 2, 'hole');
  // 1 · Source, and a line that leaves the board through 3 · the filter at the connector
  // (a series part and a shunt capacitor on the line).
  b += trace('M120,87H252', 3)
    + rect(72, 66, 48, 42, 'comp', ' rx="3"')
    + rect(176, 81, 26, 12, 'comp')
    + rect(212, 82, 10, 26, 'comp') + rect(212, 82, 10, 8, 'cu') + rect(212, 100, 10, 8, 'cu')
    + rect(250, 70, 26, 34, 'comp', ' rx="2"');
  // 5 · Cable through the wall, its shield clamped to the enclosure on both sides.
  b += rect(276, 82, 130, 10, 'comp', ' rx="5"') + rect(308, 72, 12, 10, 'cu') + rect(308, 92, 12, 10, 'cu');
  b += num(96, 91, 1) + num(56, 110, 2) + num(189, 75, 3) + num(172, 44, 4) + num(366, 76, 5);
  // Legend in two rows, so that neighbours cannot collide.
  b += text(14, 162, s.lay1, { anchor: 'start' }) + text(210, 162, s.lay3) + text(406, 162, s.lay5, { anchor: 'end' })
    + text(118, 177, s.lay2) + text(318, 177, s.lay4);
  return figureFrom(420, 186, s.layCap, b);
}

export default {
  figures: { 'emc-map': emcMap, 'conducted-limits': conductedLimits, 'defence-layers': defenceLayers },
  body: {
    tr: `
## Neden önemli?

Elektromanyetik uyumluluk (EMC) iki şeyi birlikte ister: ürününüz çevresini bozmamalı (**emisyon**) ve çevresinden bozulmamalıdır (**bağışıklık**). Bu bir tercih değil, pazara girmenin şartıdır: AB’de CE işareti için EMC Direktifi (2014/30/EU), ABD’de FCC 47 CFR Part 15 (istemeden ışıyan cihazlar için Subpart B) uygulanır. Sorun çoğu zaman projenin sonunda, kart, kutu ve kablolar bittiğinde ortaya çıkar; o noktada her düzeltme pahalıdır.

Önceki iki ders işin fiziğini anlatır: [[lesson:grounding-emc|topraklama ve dönüş yolları]] akımın nereden döndüğünü, [[lesson:emi|EMI]] gürültünün nerede doğduğunu ve hangi yoldan yayıldığını. Bu ders aynı konuya **sınavın tarafından** bakar: hangi standart uygulanır, sınır değerleri nedir, testler nasıl yapılır, tasarım bu sınavı geçecek biçimde nasıl kurulur ve EMC projenin takvimine nasıl yerleşir.

> [!NOTE] Bu ders yol gösterir; hukuki tavsiye değildir. Ürününüze hangi standardın, hangi sınıfın ve hangi test seviyelerinin uygulanacağı akredite test laboratuvarıyla birlikte netleştirilir. Buradaki sınır değerlerini de standardın veya yönetmeliğin güncel metninden doğrulayın.

## İki soru, dört test ailesi

Her EMC testi iki soruyla yerine oturur: gürültü **üründen mi çıkıyor, ürüne mi geliyor** ve **kablolar üzerinden mi, hava üzerinden mi** taşınıyor?

[[fig:emc-map]]

- **İletilen emisyon:** ürünün şebeke kablosuna geri bastığı gürültü gerilimi, 150 kHz–30 MHz. Tipik kaynak anahtarlamalı güç kaynağıdır.
- **Yayılan emisyon:** ürünün ve kablolarının havaya yaydığı alan, 30 MHz–1 GHz; cihazın iç frekanslarına göre 6 GHz’e kadar. Tipik kaynak saat harmonikleri ve kablolardaki ortak mod akımdır.
- **İletilen bağışıklık:** kablolardan gelen RF, hızlı geçici darbeler, surge ve şebeke gerilimindeki çukurlar.
- **Yayılan bağışıklık:** yakındaki bir vericinin RF alanı ve şebeke frekanslı manyetik alan. ESD iki sütuna da girer: deşarj kutuya veya bir konnektöre uygulanır.

## Hangi standart?

Yasa "uyumlu ol" der; neyin nasıl ölçüleceğini ve sınırın ne olduğunu **standartlar** söyler. Çoğu ürün ailesinin kendi standardı vardır; yoksa ortama göre **genel standartlar** uygulanır. CISPR standartları Avrupa’da EN adıyla yayımlanır (CISPR 32 → EN 55032). Hangisinin geçerli olduğunu tahmin etmeyin: proje başında laboratuvara ürünün ne olduğunu, nerede kullanılacağını ve hangi pazarlara satılacağını anlatın; standartların ve testlerin listesini yazılı isteyin.

| Ürün | Emisyon | Bağışıklık |
|---|---|---|
| Multimedya ve bilgi teknolojisi cihazları | CISPR 32 / EN 55032 | CISPR 35 / EN 55035 |
| Endüstriyel, bilimsel ve tıbbi (ISM) cihazlar | CISPR 11 / EN 55011 | ürün standardı veya genel standart |
| Ev aletleri ve elektrikli el aletleri | CISPR 14-1 | ürün ailesinin kendi standardı |
| Taşıta takılan bileşen ve modüller | CISPR 25 (araç üstündeki alıcıları korur) | araç üreticisinin isterleri |
| Taşıtın tamamı | CISPR 12 (araç dışındaki alıcıları korur) | taşıt mevzuatı |
| Özel standardı olmayan ürün, konut ortamı | IEC/EN 61000-6-3 | IEC/EN 61000-6-1 |
| Özel standardı olmayan ürün, endüstriyel ortam | IEC/EN 61000-6-4 | IEC/EN 61000-6-2 |

- CISPR 32, CISPR 13 ve CISPR 22’nin yerini almıştır; eski raporlarda bu adlarla karşılaşırsınız. CISPR 16 ölçü alıcısını ve dedektörlerini tanımlar: bütün emisyon ölçümlerinin ortak dilidir.
- Bağışıklık standartları testin nasıl yapılacağını kendileri tarif etmez; **temel standartlara** (IEC 61000-4 serisi) gönderme yapar ve hangi porta hangi seviyenin uygulanacağını söyler.

## Sınıf A ve Sınıf B

- **Sınıf B:** konut ortamı. Sınırlar daha sıkıdır; radyo ve televizyon alıcıları ürüne yakındır.
- **Sınıf A:** ticari ve endüstriyel ortam. Sınırlar daha gevşektir; ürünün belgelerinde, konut ortamında girişime yol açabileceğini söyleyen bir uyarı istenebilir.

Fark küçük değildir: aşağıdaki tablolarda CISPR 32’nin yayılan sınırları arasında 10 dB, şebeke portundaki iletilen sınırlar arasında en az 13 dB vardır. Sınıfı tasarımcının tercihi değil, ürünün kullanılacağı yer belirler; evde de kullanılabilecek bir ürünü Sınıf B’ye göre tasarlayın. Bu sınıfların IPC’nin ürün sınıflarıyla (1, 2, 3) ilgisi yoktur: onlar üretim ve güvenilirlik düzeyini anlatır.

## Sınır değerleri

Sınırlar desibelle yazılır. **dBµV** = 20·log10(V / 1 µV) iletilen emisyonun birimidir: 0 dBµV = 1 µV, 60 dBµV = 1 mV. **dBµV/m** aynı hesabın alan şiddeti için olanıdır ve yayılan emisyonun birimidir: 40 dBµV/m = 100 µV/m. +20 dB on kat, +6 dB iki kat demektir: "sınırı 6 dB aşıyor" cümlesi, gürültü geriliminin veya akımının yarıya inmesi gerektiğini söyler.

### Yayılan emisyon sınırları

FCC 47 CFR 15.109 sınırı alan şiddeti olarak verir (parantez içinde dBµV/m karşılığı):

| FCC Part 15 | Sınıf B, 3 m’de | Sınıf A, 10 m’de |
|---|---|---|
| 30–88 MHz | 100 µV/m (40,0) | 90 µV/m (39,1) |
| 88–216 MHz | 150 µV/m (43,5) | 150 µV/m (43,5) |
| 216–960 MHz | 200 µV/m (46,0) | 210 µV/m (46,4) |
| 960 MHz üzeri | 500 µV/m (54,0) | 300 µV/m (49,5) |

CISPR 32 / EN 55032 sınırı doğrudan dBµV/m olarak verir (parantez içinde µV/m karşılığı, 10^(dB/20)). Bunlar yaygın olarak yayımlanan değerlerdir; bu derse standardın kendisinden değil, ikincil kaynaklardan alınmıştır:

| CISPR 32, 10 m’de | Sınıf B | Sınıf A |
|---|---|---|
| 30–230 MHz | 30 dBµV/m (≈ 31,6 µV/m) | 40 dBµV/m (100 µV/m) |
| 230–1000 MHz | 37 dBµV/m (≈ 70,8 µV/m) | 47 dBµV/m (≈ 224 µV/m) |

Bant sınırında sıkı olan değer geçerlidir. İki sayıyı karşılaştırmadan önce **mesafeye** bakın: FCC kuralları CISPR sınırlarını seçenek olarak kabul eder (47 CFR 15.109(g)) ve mesafe çevirisinde dekad başına 20 dB’e izin verir (15.31(f)(1)); alan mesafeyle ters orantılı sayılır. 3 m’den 10 m’ye geçmek 20·log10(10 / 3) ≈ 10,5 dB düşürür: FCC Sınıf B’nin 100 µV/m’si 10 m’de 100 · 3 / 10 = 30 µV/m, yani 29,5 dBµV/m eder; CISPR 32 Sınıf B’nin 30 dBµV/m’sinin hemen yanı ([[calc:emc?mode=rad&rxs=cable&rf=50&rf_u=MHz&ric=5&ric_u=uA&rxl=1&rxl_u=m&rxd=10&rg=yes&rlim=fccb|hesaplayıcıda: FCC Sınıf B sınırı 10 m’de]]). Tablodaki tuzak da buradadır: FCC Sınıf A’nın 90 µV/m’si Sınıf B’nin 100 µV/m’sinden küçük görünür, oysa 3 m’ye çevrilince 90 · 10 / 3 = 300 µV/m (49,5 dBµV/m) eder: Sınıf B’den 9,5 dB gevşektir.

### İletilen emisyon sınırları

Şebeke portunda, 150 kHz–30 MHz arasında, 50 µH / 50 Ω’luk bir LISN üzerinden ölçülen gürültü gerilimi sınırlanır (FCC 47 CFR 15.107; CISPR 32 için de aynı değerler yayımlanır). Değerler dBµV’tur:

| Bant | Sınıf B quasi-peak | Sınıf B ortalama | Sınıf A quasi-peak | Sınıf A ortalama |
|---|---|---|---|---|
| 0,15–0,5 MHz | 66 → 56 | 56 → 46 | 79 | 66 |
| 0,5–5 MHz | 56 | 46 | 73 | 60 |
| 5–30 MHz | 60 | 50 | 73 | 60 |

[[fig:conducted-limits]]

İki sütun iki **dedektörden** gelir. Ölçü alıcısı (CISPR 16) 150 kHz–30 MHz arasında 9 kHz, 30 MHz–1 GHz arasında 120 kHz bant genişliğiyle ölçer. Quasi-peak (yarı tepe) dedektörü darbenin ne sıklıkla tekrarlandığını da tartar: seyrek bir darbe, aynı tepe değerindeki sürekli bir işaretten düşük okunur; ortalama dedektörü işaretin ortalamasını verir. İki sınır da sağlanmalıdır.

## Testler nasıl yapılır?

**İletilen emisyon.** Ürün şebekeye bir LISN (yapay şebeke) üzerinden bağlanır. LISN ürüne radyo frekansında tanımlı bir empedans gösterir, şebekenin gürültüsünü ölçümden uzak tutar ve ürünün gürültü gerilimini alıcıya aktarır. Faz ve nötr ayrı ayrı ölçülür.

**Yayılan emisyon.** Ölçüm açık alan test sahasında veya yarı yankısız odada yapılır. Ürün bir döner tablanın üzerindedir, anten 3 m veya 10 m uzaktadır. Tabla döndürülür, anten yüksekliği 1 m ile 4 m arasında taranır, ölçüm yatay ve düşey polarizasyonda tekrarlanır; her frekansta bulunan **en yüksek** değer sınırla karşılaştırılır. Kablolar standardın tarif ettiği biçimde serilir, ürün en çok gürültü ürettiği modda çalıştırılır.

**Bağışıklık.** Burada ürün ölçülmez, rahatsız edilir: üzerine RF alanı tutulur, kablolarına RF, darbe paketleri veya surge bindirilir, kutusuna ESD uygulanır, beslemesi kısa süreyle düşürülür. Sonuç üç başarım ölçütüyle değerlendirilir:

- **A:** ürün test sırasında amaçlandığı gibi çalışmayı sürdürür.
- **B:** test sırasında başarımı düşebilir, sonra kendiliğinden toparlanır.
- **C:** toparlanması için kullanıcının müdahalesi (reset, yeniden başlatma) gerekir.

Laboratuvar sizden üç şey ister:

- **Gerçek kablolar ve çevre birimleri:** ürünün bütün kabloları, sahadaki tür ve uzunlukta; bağlanacağı cihazlar veya onların yerini tutan yükler.
- **En kötü durum modu:** bütün arayüzleri sürekli çalıştıran, işlemciyi ve güç katını tam yükte tutan bir test yazılımı; yanında saat ve anahtarlama frekanslarının listesi.
- **Ürünün çalıştığını gösteren bir yol:** bağışıklık testinde ürünü kapalı odanın dışından izlersiniz: hata sayan bir haberleşme döngüsü, kaydedilen ölçüm değerleri, bir durum göstergesi. "Doğru çalışıyor"un tanımını (hangi işlev, hangi tolerans) testten önce yazın; A, B ve C buna göre verilir.

## Uyum için tasarım: katman katman

Tek bir önlem sınavı geçirmez; her biri birkaç dB kazandıran katmanlar üst üste konur. İçeriden dışarıya düşünün: gürültüyü kaynağında azaltmak en ucuzudur, kutuda durdurmak en pahalısı.

[[fig:defence-layers]]

**1. Kaynak.** Anahtarlamalı güç katında sıcak döngüyü küçültün ([[lesson:power-layout|güç kaynağı yerleşimi]]) ve anahtarlama frekansını korunan bantlara göre seçin: otomotivde CISPR 25, AM yayın bandı (yaklaşık 530–1800 kHz) gibi bantları da kapsar; otomotiv DC-DC dönüştürücülerinin çoğu bu yüzden 2 MHz civarında, AM bandının üzerinde çalışır. Sayısal tarafta yüksek frekanstaki enerjiyi kenar hızı belirler ([[lesson:emi|EMI dersi]]); kenarı yumuşatmanın üç yolundan hangisini seçeceğiniz duruma bağlıdır:

- **Çıkış hızı (slew rate) ayarı:** bedavadır, ilk bakılacak yer odur. Her çıkışı zamanlamanın izin verdiği en yavaş ayara alın.
- **Seri direnç (22–33 Ω):** hız ayarı olmayan veya yetmeyen sürücülerde, saat gibi tek alıcılı hatlarda. Sürücünün dibine konur; şemada yerini 0 Ω ile bırakın.
- **Yayılı spektrum:** kenarın yavaşlatılamadığı yerde, sorun saat harmonikleriyse. Yalnız buna dayanan arayüzlerde kullanın: PCIe, SATA ve DisplayPort gibi bazı standartlar onu tanımlar; ses, hassas ADC örneklemesi ve sıkı zamanlamalı protokollerde sorun çıkarabilir. Birçok DC-DC dönüştürücü de anahtarlama frekansını yayarak iletilen emisyonu düşürür.

**2. Kart.** Her hızlı izin altında kesintisiz bir referans düzlemi, her katman değişiminde bir dönüş yolu: [[lesson:grounding-emc|topraklama ve dönüş yolları]]; düzlemlerin sırası için [[lesson:stackup|katman yığını]]. Kart kenarını ve toprak dökümlerini λ/20’den sık vialarla dikin: FR-4’te 1 GHz için yaklaşık 7,2 mm ([[calc:emc|dikiş via aralığı]]).

**3. Kart kenarı.** Karttan çıkan her hat çıktığı yerde filtrelenir: konnektörün hemen yanında, varsa ESD korumasından sonra, filtrenin toprağı **sessiz I/O toprağında**, yani saat, anahtarlama düğümü ve hızlı veri yolu bulunmayan konnektör bölgesinde. Filtrenin girişi ile çıkışı yan yana giderse gürültü filtrenin üzerinden atlar.

- **Ferrit boncuk:** veri sayfasında 100 MHz’teki empedansıyla verilir (ör. 600 Ω @ 100 MHz). DC akım bu empedansı düşürür; akım altındaki eğriye bakın.
- **RC filtre:** yavaş hatlarda (buton, LED, düşük hızlı UART) basit ve etkilidir. 100 Ω ile 100 pF’ın kesim frekansı yaklaşık **15,9 MHz**’tir.
- **Ortak mod bobini:** diferansiyel sinyali neredeyse görmeden geçirir, ortak mod akıma yüksek empedans gösterir (CAN, RS-485, USB, güç girişi). Hızlı arayüzlerde o arayüz için belirtilmiş bir parça seçin.
- **Güç girişinde LC filtre:** iletilen emisyonun asıl çaresidir; rezonansı anahtarlama frekansının çok altında olmalıdır. 1 µH ve 10 µF yaklaşık **50,3 kHz**’te rezonansa girer ve bir dekad yukarıda, 500 kHz’te yaklaşık **40 dB** bastırır. Sönümsüz bırakılırsa (50 mΩ seri dirençle) rezonans frekansındaki gürültüyü yaklaşık 16 dB **büyütür**; hesaplayıcı bunun için bir Rd–Cd sönüm kolu önerir. Ferrit boncuk ile arkasındaki kondansatör için de aynısı geçerlidir.

[[calc:rc?mode=rc&rcR=100&rcC=100p|RC filtre: 100 Ω, 100 pF]] [[calc:rc?mode=lc&lcL=1u&lcC=10u|LC rezonansı: 1 µH, 10 µF]] [[calc:emc?mode=lc&l=1u&l_u=H&c=10u&c_u=farad&rs=0.05&rs_u=ohm&fx=500&fx_u=kHz|LC giriş filtresi: 500 kHz’te zayıflatma ve rezonans tepesi]]

**4. Kutu.** Metal veya iletken kaplamalı bir kutu ancak açıklıkları kadar iyidir. Bir açıklığın ne kadar sızdırdığını alanı değil, **en uzun boyutu** belirler. Örnek: iki vida arasında kalan 100 mm’lik bir kapak birleşimi 500 MHz’te kabaca yalnız **9,5 dB** ekranlar ve 1,5 GHz’te yarım dalga boyuna gelir: orada açıklık değil, antendir. 20 dB için aralık **30 mm**’yi geçmemelidir ([[calc:emc?mode=slot&len=100&len_u=mm&eeff=1&fs=500&fs_u=MHz&tgt=20&tgt_u=dB|100 mm’lik açıklık, 500 MHz]]; tek açıklık için kaba bir tahmindir). Bu yüzden vidalar sıklaştırılır, birleşimlere iletken conta konur, temas yüzeylerinde boya ve eloksal bırakılmaz, havalandırma tek bir uzun yarık yerine çok sayıda küçük delikle yapılır.

**5. Kablolar.** Kutudan çıkan her kablo ekranı deler ve kendisi bir antendir. Konnektörleri kartın **tek kenarına** toplayın: iki kenardaki kablolar arasında kartın toprak gürültüsü doğrudan bir anteni sürer. Ekranlı kablonun ekranını konnektörde **360°**, çepeçevre şasiye bağlayın; uzun bir telle (pigtail) asla: yüksek frekansta ekranı işe yaramaz hale getirir. Şasiyi devre toprağına I/O bölgesinde, konnektörlerin yanında bağlayın. Ekransız kabloda bütün iş kart kenarındaki filtreye ve ortak mod bobinine kalır.

## Bağışıklık: aynı yapılar, ters yönde

Emisyonu azaltan her şey bağışıklığı da artırır: iyi ışıyan bir döngü veya kablo iyi bir alıcı antendir, dışarı çıkan gürültüyü kesen filtre içeri gireni de keser. Değişen, arızanın görünüşüdür: emisyonda bir sayı sınırı aşar, bağışıklıkta ürün **yanlış davranır**. RF bağışıklık testlerinde (IEC 61000-4-3 ve IEC 61000-4-6) en sık görülen üç arıza:

- **RF’i doğrultan analog giriş.** Yükselteç ve ADC girişlerindeki yarı iletken eklemler RF’i doğrultur; taşıyıcı bir DC kaymasına dönüşür ve sensör okuması alan açıkken kayar. Çare: girişin dibinde RC veya ferrit ve kondansatörden oluşan bir filtre, kısa giriş izleri, sensör kablosunda ekran veya bükümlü çift.
- **Titreyen reset veya enable hattı.** Yüksek empedanslı, uzun bir hat küçük bir antendir; üzerinde endüklenen gerilim mantık eşiğini geçebilir. Çare: pinin dibinde küçük bir kondansatör, daha düşük değerli bir çekme (pull-up) direnci, kısa ve konnektörlerden uzak bir hat.
- **RF’i içeri taşıyan kablolar.** Kabloya binen ortak mod akım konnektörden karta girer ve toprak düzleminde dolaşır. Çare emisyondakiyle aynıdır: konnektörde filtre, ortak mod bobini, ekranın 360° bağlanması.

Sürekli olaylarda (RF alanı, iletilen RF) standartlar genellikle A ölçütünü, geçici olaylarda (ESD, hızlı geçici darbeler, surge) B ölçütünü ister. Geçici olayların dalga şekilleri, test seviyeleri ve koruma devreleri [[lesson:esd-protection|ESD ve koruma dersinde]]. Donanımın yakalayamadığını yazılım toparlar: watchdog, okunan değerler için makullük denetimi, bozulan haberleşmede yeniden deneme.

## Proje boyunca EMC

EMC sona bırakılan bir test değil, her aşamada yapılan küçük bir iştir:

1. **Gereksinimler.** Standartları ve sınıfı laboratuvarla belirleyin. Bir **port listesi** çıkarın: her güç girişi, her kablo (uzunluğu, ekranlı olup olmadığı) ve kutu. Testler portlara uygulanır; bu liste aynı zamanda filtre ve koruma listenizdir.
2. **Şema.** Listedeki her port için filtreyi ve korumayı şemaya koyun. Emin olmadığınız yerlerde **seçenek** bırakın: 0 Ω ile köprülenen ferrit ve ortak mod bobini yerleri, takılmayan (DNP) kondansatör padleri, ekran klipsi padleri, yazılımla açılıp kapanan yayılı spektrum.
3. **Yerleşim incelemesi.** Gerber’e EMC gözüyle bakın: hızlı izlerin altında yarık var mı, filtreler konnektörün dibinde mi, konnektörler tek kenarda mı, saatler I/O bölgesinden uzak mı, kart kenarı dikildi mi?
4. **Prototip.** İlk kartlarda ön uygunluk testi yapın (aşağıda); bulduklarınızı bir sonraki kart turuna taşıyın.
5. **Laboratuvar.** Akredite ölçüm sona kalır, ama sürpriz olmamalıdır. Yedek kart, seçenek olarak bıraktığınız parçalar ve bir havya götürün. Sınıra tam değen bir sonucu "geçti" saymayın: ölçüm belirsizliği ve ürünler arasındaki fark birkaç dB’i kolayca bulur; ne kadar pay gerektiğini laboratuvarla konuşun.

### Ön uygunluk testi

- **Yakın alan probları** ve bir spektrum analizörüyle kaynakları bulun; yöntemi [[lesson:emi|EMI dersinde]]. Mutlak değere değil, değişiklik öncesi ile sonrası arasındaki farka bakın.
- **Akım kıskacı** ile her kablodaki ortak mod akımı ölçün. Elinizde bir ölçüt olsun: 50 MHz’te 1 m’lik bir kablodaki **5 µA**, 3 m uzakta yaklaşık 105 µV/m (40,4 dBµV/m) eder ve FCC Sınıf B sınırını 0,4 dB aşar; geçen en büyük akım yaklaşık 4,8 µA’dir ([[calc:emc?mode=rad&rxs=cable&rf=50&rf_u=MHz&ric=5&ric_u=uA&rxl=1&rxl_u=m&rxd=3&rg=yes&rlim=fccb|kablodaki 5 µA’in 3 m’deki alanı]]). Okuma I1’den I2’ye inerse alan 20·log10(I2 / I1) kadar değişir: 20 µA’den 4 µA’ye inmek −14 dB’dir.
- İletilen emisyon için tezgâh üstü bir **LISN** kullanın. Her ölçümde ürünü **en kötü durumda** çalıştırın: tam yük, bütün arayüzler etkin, kablolar gerçek kullanımdaki gibi bağlı. Tezgâh ölçümü laboratuvar ölçümünün yerini tutmaz; hangi tepelerin sizi beklediğini ve bir değişikliğin kaç dB kazandırdığını söyler.

## Senaryo: emisyon testinde kalan bir kart

24 V girişli bir buck dönüştürücü, 25 MHz’lik bir mikrodenetleyici saati ve 0,5 m’lik kablosuyla bir RS-485 portu olan bir kart, yayılan emisyon testinde (FCC Sınıf B, 3 m) 125 MHz ve 175 MHz’te sınırı aşıyor; en kötü tepe 125 MHz’te, sınırın 11 dB üzerinde.

1. **Frekansı okuyun.** 125 = 5 × 25 ve 175 = 7 × 25: tepeler mikrodenetleyici saatinin 5. ve 7. harmonikleridir. Buck dönüştürücü şüpheli değil.
2. **Anteni bulun.** Akım kıskacı her kabloya sırayla takılır. Besleme kablosunda 125 MHz’te kayda değer bir şey yok; RS-485 kablosunda **20 µA** var. Hesaplayıcı bu akım için sınırın yaklaşık 11 dB üzerinde bir alan tahmin eder ([[calc:emc?mode=rad&rxs=cable&rf=125&rf_u=MHz&ric=20&ric_u=uA&rxl=0.5&rxl_u=m&rxd=3&rg=yes&rlim=fccb|önce: 20 µA]]): laboratuvarın bulduğuyla uyuşuyor, ışıyan kablo bu.
3. **Kuplaj yolunu bulun.** Yakın alan probu, saat izinin kart kenarına paralel gittiğini ve RS-485 konnektörünün yanında bir düzlem yarığını geçtiğini gösterir: dönüş akımı konnektör toprağının içinden dolanıyor.
4. **Düzeltmeleri tek tek deneyin, her birini ölçün.** Saat sürücüsüne 33 Ω seri direnç: 20 µA → 10 µA (−6 dB). RS-485 hatlarında boş bırakılmış yere ortak mod bobini: 10 µA → **4 µA** (−8 dB). Toplam 20·log10(4 / 20) = **−14 dB**.
5. **Sonucu tahmin edin, doğrulatın, kalıcı düzeltmeyi planlayın.** 11 dB’lik aşım 14 dB’lik kazançla sınırın yaklaşık 3 dB altına iner ([[calc:emc?mode=rad&rxs=cable&rf=125&rf_u=MHz&ric=4&ric_u=uA&rxl=0.5&rxl_u=m&rxd=3&rg=yes&rlim=fccb|sonra: 4 µA]]); laboratuvardaki tekrar ölçümü bunu doğrular, ama pay dardır. Bir sonraki kart turunda saat izi iç katmana, kesintisiz düzlemin üzerine alınır, yarık kaldırılır, kart kenarı dikilir.

## Sık yapılan hatalar

- Standardı ve sınıfı proje bittikten sonra, laboratuvarda öğrenmek; Sınıf A’dan geçen ürünü konut ortamına satmak.
- Sınırları mesafeye ve dedektöre bakmadan karşılaştırmak: 3 m’deki sayı ile 10 m’deki sayı aynı şey değildir.
- Filtreyi konnektörden uzağa koymak, girişini ve çıkışını yan yana çizmek; LC giriş filtresini sönümsüz bırakmak.
- Ekranlı kablonun ekranını uzun bir telle bağlamak; kutuda uzun birleşim aralıkları bırakmak.
- Teste gerçek kablolar, en kötü durum yazılımı ve ürünün çalıştığını gösteren bir yol olmadan gitmek.
- Ön uygunluk testini ürün bittikten sonraya bırakmak; sınıra değen sonucu "geçti" saymak.

> [!QUIZ] Tezgâhtaki LISN ölçümünde 1 MHz’te quasi-peak 2 mV okudunuz. Sınıf B’ye göre durum nedir?
> 2 mV = 2000 µV ve 20·log10(2000) ≈ 66 dBµV. 0,5–5 MHz bandında Sınıf B quasi-peak sınırı 56 dBµV’tur: 10 dB aşım var. Gürültü geriliminin en az 10^(10/20) ≈ 3,2 kat düşmesi, yani 0,63 mV’un altına inmesi gerekir. Ortalama sınırı (46 dBµV) ayrıca sağlanmalıdır.

> [!QUIZ] Ürününüz CISPR 32 Sınıf B’ye göre test edilecek (10 m’de 30 dBµV/m). Ön uygunluk ölçümünü 3 m’de yaptınız ve 100 MHz’te 38 dBµV/m okudunuz. Rahat mısınız?
> Mesafe çevirisi 20·log10(10 / 3) ≈ 10,5 dB eder: 38 − 10,5 = 27,5 dBµV/m, sınırın 2,5 dB altı. Kâğıt üzerinde geçer; ama çeviri bir varsayımdır ve tezgâh ölçümünün belirsizliği birkaç dB’i kolayca bulur. Bu tepe üzerinde çalışmaya değer; kararı laboratuvar ölçümü verir.

> [!QUIZ] Kapağın iki vidası arasındaki 100 mm’lik aralık 500 MHz’te yaklaşık 9,5 dB ekranlıyor. Araya bir vida daha koyarsanız ne kazanırsınız; 20 dB için ne gerekir?
> Aralık 50 mm’ye iner; boy yarıya inince 20·log10(2) ≈ 6 dB kazanılır ve ekranlama yaklaşık 15,6 dB olur. 20 dB için aralık 30 mm’yi geçmemelidir: 100 mm’yi dörde bölen üç ek vida (25 mm, yaklaşık 21,6 dB) ya da kapak boyunca iletken conta. Bu kaba bir tahmindir; ölçümle doğrulayın.

> [!QUIZ] Endüstriyel bir kontrol kartı Sınıf A sınırlarından 3 dB payla geçti. Satış ekibi aynı kartı ev otomasyonu için de satmak istiyor. Ne dersiniz?
> Konut ortamı Sınıf B demektir. Bu dersteki tablolarla yayılan sınırlar 10 dB (40 → 30 ve 47 → 37 dBµV/m), şebeke portundaki quasi-peak sınırı 0,5–5 MHz’te 17 dB (73 → 56 dBµV) sıkılaşır. 3 dB’lik pay bunu karşılamaz; ürün büyük olasılıkla ek filtre ister ve yeniden test edilir. Hangi standartların uygulanacağını laboratuvarla netleştirin.

> [!QUIZ] RF bağışıklık testinde alan açıkken sıcaklık okuması 3 °C kayıyor, alan kapanınca düzeliyor. Standart A ölçütünü istiyor, ürünün tanımlı toleransı ±1 °C. Sonuç nedir, nereye bakarsınız?
> Ürün kendiliğinden toparlandığı için bu B davranışıdır; A istendiğine ve kayma toleransı aştığına göre test başarısızdır. Belirti tipiktir: sensör kablosu RF’i toplar, analog giriş doğrultur ve bir DC kayması oluşur. Girişin dibine filtre koyun, giriş izlerini kısaltın, kabloyu ekranlayın veya bükümlü çift kullanın; sonra aynı frekansta yeniden deneyin.

## Kontrol listesi

- Standartlar, sınıf ve test listesi proje başında laboratuvarla birlikte yazıldı; port listesi var.
- Her portun filtresi ve koruması şemada; emin olunmayan yerlerde seçenek padleri bırakıldı.
- Filtreler konnektörün dibinde, toprakları sessiz I/O toprağında; LC giriş filtresi sönümlü, rezonansı anahtarlama frekansının çok altında.
- Kutudaki açıklıklar ve birleşim aralıkları kısa; kablo ekranları 360° bağlı; konnektörler tek kenarda.
- Analog girişler, reset ve enable hatları RF’e karşı filtreli; yazılımda watchdog ve makullük denetimi var.
- Prototipte ön uygunluk ölçümü yapıldı ve kayıtlı; laboratuvar için gerçek kablolar, en kötü durum yazılımı, izleme yöntemi ve yedek kartlar hazır.
`,
    en: `
## Why it matters

Electromagnetic compatibility (EMC) asks two things at once: your product must not disturb its surroundings (**emission**) and must not be disturbed by them (**immunity**). This is not a choice but a condition for selling the product: the EMC Directive (2014/30/EU) for the CE mark in the EU, and FCC 47 CFR Part 15 (Subpart B for unintentional radiators) in the USA. The problem usually shows up at the end of a project, when the board, enclosure and cables are done; every fix is expensive then.

The two lessons before this one cover the physics: [[lesson:grounding-emc|grounding and return paths]] shows where the current returns, [[lesson:emi|EMI]] where the noise is born and which way it travels. This lesson looks at the same subject **from the side of the exam**: which standard applies, what the limits are, how the tests are done, how a design is built to pass them, and how EMC fits into the schedule of a project.

> [!NOTE] This lesson is orientation, not legal advice. Which standard, which class and which test levels apply to your product is settled together with an accredited test laboratory. Check the limit values given here against the current text of the standard or regulation as well.

## Two questions, four families of tests

Two questions put every EMC test in its place: does the noise **leave the product or come to it**, and does it travel **along cables or through the air**?

[[fig:emc-map]]

- **Conducted emission:** the noise voltage the product pushes back onto its mains cable, 150 kHz–30 MHz. The typical source is a switching power supply.
- **Radiated emission:** the field the product and its cables send into the air, 30 MHz–1 GHz; up to 6 GHz depending on the internal frequencies of the device. The typical sources are clock harmonics and common-mode current on cables.
- **Conducted immunity:** RF arriving on the cables, fast transients, surges and dips of the mains voltage.
- **Radiated immunity:** the RF field of a nearby transmitter and the power-frequency magnetic field. ESD belongs to both columns: the discharge is applied to the enclosure or to a connector.

## Which standard?

The law says "be compatible"; the **standards** say what is measured, how, and where the limit lies. Most product families have a standard of their own; where there is none, the **generic standards** apply according to the environment. In Europe the CISPR standards are published under EN numbers (CISPR 32 → EN 55032). Do not guess which one applies: at the start of the project, tell the laboratory what the product is, where it will be used and in which markets it will be sold, and ask for the list of standards and tests in writing.

| Product | Emission | Immunity |
|---|---|---|
| Multimedia and information technology equipment | CISPR 32 / EN 55032 | CISPR 35 / EN 55035 |
| Industrial, scientific and medical (ISM) equipment | CISPR 11 / EN 55011 | product standard or generic standard |
| Household appliances and electric tools | CISPR 14-1 | the product family’s own standard |
| Components and modules fitted in a vehicle | CISPR 25 (protects on-board receivers) | the vehicle maker’s requirements |
| The whole vehicle | CISPR 12 (protects off-board receivers) | vehicle regulations |
| Product without a standard of its own, residential environment | IEC/EN 61000-6-3 | IEC/EN 61000-6-1 |
| Product without a standard of its own, industrial environment | IEC/EN 61000-6-4 | IEC/EN 61000-6-2 |

- CISPR 32 replaced CISPR 13 and CISPR 22; you will still meet those names in older reports. CISPR 16 defines the measuring receiver and its detectors: the common language of all emission measurements.
- Immunity standards do not describe the test itself; they refer to the **basic standards** (the IEC 61000-4 series) and say which level applies to which port.

## Class A and Class B

- **Class B:** the residential environment. The limits are stricter; radio and television receivers are close to the product.
- **Class A:** commercial and industrial environments. The limits are looser; the product’s documentation may have to carry a warning that it can cause interference in a residential environment.

The difference is not small: in the tables below, 10 dB between the radiated limits of CISPR 32 and at least 13 dB between the conducted limits at the mains port. The class is set by where the product will be used, not by the designer’s preference; design a product that may also be used at home to Class B. These classes have nothing to do with the IPC product classes (1, 2, 3): those describe the level of workmanship and reliability.

## The limits

Limits are written in decibels. **dBµV** = 20·log10(V / 1 µV) is the unit of conducted emission: 0 dBµV = 1 µV, 60 dBµV = 1 mV. **dBµV/m** is the same calculation for field strength and the unit of radiated emission: 40 dBµV/m = 100 µV/m. +20 dB is ten times, +6 dB is twice: "it exceeds the limit by 6 dB" says that the noise voltage or current has to be halved.

### Radiated emission limits

FCC 47 CFR 15.109 gives the limit as a field strength (dBµV/m in brackets):

| FCC Part 15 | Class B, at 3 m | Class A, at 10 m |
|---|---|---|
| 30–88 MHz | 100 µV/m (40.0) | 90 µV/m (39.1) |
| 88–216 MHz | 150 µV/m (43.5) | 150 µV/m (43.5) |
| 216–960 MHz | 200 µV/m (46.0) | 210 µV/m (46.4) |
| above 960 MHz | 500 µV/m (54.0) | 300 µV/m (49.5) |

CISPR 32 / EN 55032 gives the limit directly in dBµV/m (µV/m in brackets, 10^(dB/20)). These are the widely published values; they were taken for this lesson from secondary sources, not from the standard itself:

| CISPR 32, at 10 m | Class B | Class A |
|---|---|---|
| 30–230 MHz | 30 dBµV/m (≈ 31.6 µV/m) | 40 dBµV/m (100 µV/m) |
| 230–1000 MHz | 37 dBµV/m (≈ 70.8 µV/m) | 47 dBµV/m (≈ 224 µV/m) |

At a band edge the stricter value applies. Look at the **distance** before you compare two numbers: the FCC rules accept the CISPR limits as an alternative (47 CFR 15.109(g)) and allow a distance conversion of 20 dB per decade (15.31(f)(1)); the field is taken as inversely proportional to distance. Going from 3 m to 10 m lowers the reading by 20·log10(10 / 3) ≈ 10.5 dB: the 100 µV/m of FCC Class B becomes 100 · 3 / 10 = 30 µV/m at 10 m, that is 29.5 dBµV/m, right next to the 30 dBµV/m of CISPR 32 Class B ([[calc:emc?mode=rad&rxs=cable&rf=50&rf_u=MHz&ric=5&ric_u=uA&rxl=1&rxl_u=m&rxd=10&rg=yes&rlim=fccb|in the calculator: the FCC Class B limit at 10 m]]). The trap in the table lies here too: the 90 µV/m of FCC Class A looks smaller than the 100 µV/m of Class B, yet converted to 3 m it is 90 · 10 / 3 = 300 µV/m (49.5 dBµV/m): 9.5 dB looser than Class B.

### Conducted emission limits

What is limited is the noise voltage at the mains port, from 150 kHz to 30 MHz, measured through a 50 µH / 50 Ω LISN (FCC 47 CFR 15.107; the same values are published for CISPR 32). The values are in dBµV:

| Band | Class B quasi-peak | Class B average | Class A quasi-peak | Class A average |
|---|---|---|---|---|
| 0.15–0.5 MHz | 66 → 56 | 56 → 46 | 79 | 66 |
| 0.5–5 MHz | 56 | 46 | 73 | 60 |
| 5–30 MHz | 60 | 50 | 73 | 60 |

[[fig:conducted-limits]]

The two columns come from two **detectors**. The measuring receiver (CISPR 16) uses a bandwidth of 9 kHz from 150 kHz to 30 MHz and of 120 kHz from 30 MHz to 1 GHz. The quasi-peak detector also weighs how often a pulse repeats: a rare pulse reads lower than a continuous signal of the same peak value; the average detector gives the average of the signal. Both limits must be met.

## How the tests are done

**Conducted emission.** The product is connected to the mains through a LISN (artificial mains network). The LISN presents a defined impedance to the product at radio frequency, keeps the noise of the mains out of the measurement and passes the noise voltage of the product on to the receiver. Line and neutral are measured separately.

**Radiated emission.** The measurement is made on an open-area test site or in a semi-anechoic chamber. The product stands on a turntable and the antenna is 3 m or 10 m away. The table is rotated, the antenna height is scanned from 1 m to 4 m, and the measurement is repeated in horizontal and vertical polarisation; the **highest** value found at each frequency is compared with the limit. The cables are laid out the way the standard describes, and the product runs in the mode in which it makes the most noise.

**Immunity.** Here the product is not measured but disturbed: an RF field is aimed at it, RF, bursts of pulses or surges are coupled onto its cables, ESD is applied to its enclosure, its supply is dropped for a short time. The result is judged by three performance criteria:

- **A:** the product keeps working as intended during the test.
- **B:** its performance may degrade during the test, and it then recovers by itself.
- **C:** it needs the user to restore it (a reset, a restart).

The laboratory needs three things from you:

- **The real cables and peripherals:** all cables of the product, of the type and length used in the field; the devices it connects to, or loads that stand in for them.
- **A worst-case mode:** test firmware that keeps every interface busy and holds the processor and the power stage at full load; with it, a list of the clock and switching frequencies.
- **A way to see that the product still works:** in an immunity test you watch the product from outside the closed chamber: a communication loop that counts errors, logged measurement values, a status indicator. Write down what "working correctly" means (which function, which tolerance) before the test; A, B and C are judged against it.

## Designing to comply: layer by layer

No single measure passes the exam; layers that each gain a few dB are stacked. Think from the inside out: reducing the noise at its source is the cheapest, stopping it at the enclosure the most expensive.

[[fig:defence-layers]]

**1. The source.** Shrink the hot loop of a switching power stage ([[lesson:power-layout|power supply layout]]) and choose the switching frequency with the protected bands in mind: in automotive, CISPR 25 also covers bands such as AM broadcast (about 530–1800 kHz), which is why many automotive DC-DC converters run near 2 MHz, above the AM band. On the digital side the energy at high frequency is set by the edge rate (the [[lesson:emi|EMI lesson]]); which of the three ways to soften an edge you choose depends on the case:

- **Output slew-rate setting:** it is free, so look there first. Set every output to the slowest setting the timing allows.
- **Series resistor (22–33 Ω):** for drivers without a slew-rate setting, or where it is not enough, on lines with one receiver such as clocks. It goes right at the driver; leave its position in the schematic with 0 Ω.
- **Spread spectrum:** where the edge cannot be slowed and the problem is clock harmonics. Use it only on interfaces that tolerate it: some standards, such as PCIe, SATA and DisplayPort, define it; it can cause trouble with audio, precise ADC sampling and tightly timed protocols. Many DC-DC converters also spread their switching frequency to lower conducted emission.

**2. The board.** A solid reference plane under every fast trace and a return path at every layer change: [[lesson:grounding-emc|grounding and return paths]]; for the order of the planes see the [[lesson:stackup|stack-up]] lesson. Stitch the board edge and the ground pours with vias closer than λ/20: about 7.2 mm for 1 GHz in FR-4 ([[calc:emc|stitching-via spacing]]).

**3. The board edge.** Every line that leaves the board is filtered where it leaves: right next to the connector, after the ESD protection if there is one, with the filter ground on the **quiet I/O ground**, that is, the connector area that holds no clock, switch node or fast bus. If the input and output of a filter run side by side, the noise jumps over the filter.

- **Ferrite bead:** specified by its impedance at 100 MHz (e.g. 600 Ω @ 100 MHz). DC current lowers this impedance; look at the curve under bias.
- **RC filter:** simple and effective on slow lines (buttons, LEDs, low-speed UART). 100 Ω with 100 pF has a cut-off of about **15.9 MHz**.
- **Common-mode choke:** passes the differential signal almost untouched and presents a high impedance to common-mode current (CAN, RS-485, USB, power inputs). On fast interfaces choose a part specified for that interface.
- **LC filter at the power input:** the main remedy for conducted emission; its resonance must lie far below the switching frequency. 1 µH and 10 µF resonate at about **50.3 kHz** and attenuate about **40 dB** a decade higher, at 500 kHz. Left undamped (with 50 mΩ of series resistance) it **amplifies** the noise at its resonant frequency by about 16 dB; the calculator suggests an Rd–Cd damping branch for that. The same holds for a ferrite bead and the capacitor behind it.

[[calc:rc?mode=rc&rcR=100&rcC=100p|RC filter: 100 Ω, 100 pF]] [[calc:rc?mode=lc&lcL=1u&lcC=10u|LC resonance: 1 µH, 10 µF]] [[calc:emc?mode=lc&l=1u&l_u=H&c=10u&c_u=farad&rs=0.05&rs_u=ohm&fx=500&fx_u=kHz|LC input filter: attenuation at 500 kHz and the resonant peak]]

**4. The enclosure.** A metal or conductively coated enclosure is only as good as its openings. How much an opening leaks is set by its **longest dimension**, not by its area. Example: a 100 mm lid seam between two screws shields only about **9.5 dB** at 500 MHz, and at 1.5 GHz it is half a wavelength long: an antenna, not an opening. For 20 dB the gap must not exceed **30 mm** ([[calc:emc?mode=slot&len=100&len_u=mm&eeff=1&fs=500&fs_u=MHz&tgt=20&tgt_u=dB|a 100 mm opening at 500 MHz]]; a rough estimate for a single opening). That is why screws are placed closer together, seams get conductive gaskets, paint and anodising are kept off contact surfaces, and ventilation uses many small holes instead of one long slot.

**5. The cables.** Every cable that leaves the enclosure pierces the shield and is an antenna itself. Put the connectors on **one edge** of the board: with cables on two edges, the ground noise of the board drives an antenna directly. Bond the shield of a shielded cable to chassis over **360°**, all the way round, at the connector; never by a long wire (pigtail), which makes the shield useless at high frequency. Connect chassis to circuit ground in the I/O area, next to the connectors. With an unshielded cable the whole job is left to the filter and the common-mode choke at the board edge.

## Immunity: the same structures, in reverse

Everything that lowers emission also raises immunity: a loop or cable that radiates well is a good receiving antenna, and a filter that stops the noise going out stops what comes in. What changes is how the failure looks: in emission a number exceeds a limit, in immunity the product **misbehaves**. The three most common failures in the RF immunity tests (IEC 61000-4-3 and IEC 61000-4-6):

- **An analog input that rectifies RF.** The semiconductor junctions at amplifier and ADC inputs rectify RF; the carrier turns into a DC offset and the sensor reading drifts while the field is on. Remedy: an RC or ferrite-and-capacitor filter right at the input, short input traces, a shield or a twisted pair for the sensor cable.
- **A reset or enable line that glitches.** A long, high-impedance line is a small antenna; the voltage induced on it can cross the logic threshold. Remedy: a small capacitor right at the pin, a lower-value pull-up resistor, a short line kept away from the connectors.
- **Cables that bring RF in.** Common-mode current coupled onto a cable enters the board at the connector and spreads through the ground plane. The remedy is the same as for emission: a filter at the connector, a common-mode choke, a shield bonded over 360°.

For continuous disturbances (RF field, conducted RF) the standards usually ask for criterion A, for transients (ESD, fast transients, surge) for criterion B. The waveforms, test levels and protection circuits for the transients are in the [[lesson:esd-protection|ESD and protection lesson]]. What the hardware cannot catch, firmware recovers: a watchdog, plausibility checks on the values it reads, retries when a message is corrupted.

## EMC through the project

EMC is not a test left for the end but a small job at every stage:

1. **Requirements.** Settle the standards and the class with the laboratory. Make a **list of ports**: every power input, every cable (its length, shielded or not) and the enclosure. Tests are applied to ports; the list is also your list of filters and protection.
2. **Schematic.** Put the filter and the protection of every port on the list into the schematic. Where you are unsure, leave **options**: positions for ferrites and common-mode chokes bridged by 0 Ω, unpopulated (DNP) capacitor pads, pads for shield clips, spread spectrum that firmware can switch on and off.
3. **Layout review.** Look at the Gerber files with EMC eyes: is there a split under a fast trace, are the filters right at the connectors, are the connectors on one edge, are the clocks away from the I/O area, is the board edge stitched?
4. **Prototype.** Run pre-compliance tests on the first boards (below); carry what you find into the next board spin.
5. **Laboratory.** The accredited measurement comes last, but it should hold no surprises. Take a spare board, the parts for the options you left open and a soldering iron. Do not count a result that just touches the limit as a pass: measurement uncertainty and the spread between units easily amount to a few dB; talk to the laboratory about how much margin you need.

### Pre-compliance testing

- Find the sources with **near-field probes** and a spectrum analyser; the method is in the [[lesson:emi|EMI lesson]]. Look at the difference before and after a change, not at absolute values.
- Measure the common-mode current on every cable with a **current clamp**. Keep a yardstick in mind: **5 µA** on a 1 m cable at 50 MHz gives about 105 µV/m (40.4 dBµV/m) at 3 m and exceeds the FCC Class B limit by 0.4 dB; the largest current that passes is about 4.8 µA ([[calc:emc?mode=rad&rxs=cable&rf=50&rf_u=MHz&ric=5&ric_u=uA&rxl=1&rxl_u=m&rxd=3&rg=yes&rlim=fccb|the field at 3 m of 5 µA on a cable]]). When the reading falls from I1 to I2, the field changes by 20·log10(I2 / I1): from 20 µA to 4 µA is −14 dB.
- Use a bench-top **LISN** for conducted emission. For every measurement run the product in its **worst case**: full load, all interfaces active, cables connected as in real use. A bench measurement does not replace the laboratory measurement; it tells you which peaks to expect and how many dB a change gains.

## Scenario: a board that fails the emission test

A board with a 24 V input buck converter, a 25 MHz microcontroller clock and an RS-485 port with a 0.5 m cable exceeds the limit at 125 MHz and 175 MHz in the radiated emission test (FCC Class B, 3 m); the worst peak, at 125 MHz, is 11 dB above the limit.

1. **Read the frequency.** 125 = 5 × 25 and 175 = 7 × 25: the peaks are the 5th and 7th harmonics of the microcontroller clock. The buck converter is not the suspect.
2. **Find the antenna.** The current clamp goes onto each cable in turn. The supply cable shows nothing worth noting at 125 MHz; the RS-485 cable carries **20 µA**. For that current the calculator estimates a field about 11 dB above the limit ([[calc:emc?mode=rad&rxs=cable&rf=125&rf_u=MHz&ric=20&ric_u=uA&rxl=0.5&rxl_u=m&rxd=3&rg=yes&rlim=fccb|before: 20 µA]]): it agrees with what the laboratory found, so this is the cable that radiates.
3. **Find the coupling path.** A near-field probe shows the clock trace running parallel to the board edge and crossing a plane split next to the RS-485 connector: its return current detours through the connector ground.
4. **Try the fixes one at a time and measure each.** A 33 Ω series resistor at the clock driver: 20 µA → 10 µA (−6 dB). A common-mode choke in the position left open on the RS-485 lines: 10 µA → **4 µA** (−8 dB). In total 20·log10(4 / 20) = **−14 dB**.
5. **Predict the result, have it confirmed, plan the permanent fix.** With a gain of 14 dB, the 11 dB excess ends up about 3 dB below the limit ([[calc:emc?mode=rad&rxs=cable&rf=125&rf_u=MHz&ric=4&ric_u=uA&rxl=0.5&rxl_u=m&rxd=3&rg=yes&rlim=fccb|after: 4 µA]]); the repeat measurement at the laboratory confirms it, but the margin is thin. In the next board spin the clock trace moves to an inner layer over a solid plane, the split is removed and the board edge is stitched.

## Common mistakes

- Learning the standard and the class at the laboratory, after the project is finished; selling a product that passed Class A into a residential environment.
- Comparing limits without looking at distance and detector: a number at 3 m and a number at 10 m are not the same thing.
- Placing the filter far from the connector, or routing its input and output side by side; leaving the LC input filter undamped.
- Connecting the shield of a shielded cable with a long wire; leaving long seams in the enclosure.
- Going to the test without the real cables, worst-case firmware and a way to see that the product still works.
- Leaving pre-compliance testing until the product is finished; counting a result that touches the limit as a pass.

> [!QUIZ] Your bench LISN measurement reads 2 mV quasi-peak at 1 MHz. Where does that stand against Class B?
> 2 mV = 2000 µV and 20·log10(2000) ≈ 66 dBµV. The Class B quasi-peak limit in the 0.5–5 MHz band is 56 dBµV: 10 dB too much. The noise voltage has to fall by at least a factor of 10^(10/20) ≈ 3.2, that is, below 0.63 mV. The average limit (46 dBµV) has to be met as well.

> [!QUIZ] Your product will be tested to CISPR 32 Class B (30 dBµV/m at 10 m). Your pre-compliance measurement was made at 3 m and reads 38 dBµV/m at 100 MHz. Can you relax?
> The distance conversion is 20·log10(10 / 3) ≈ 10.5 dB: 38 − 10.5 = 27.5 dBµV/m, 2.5 dB below the limit. On paper it passes; but the conversion is an assumption, and the uncertainty of a bench measurement easily amounts to a few dB. This peak is worth working on; the laboratory measurement decides.

> [!QUIZ] The 100 mm gap between two screws of the lid shields about 9.5 dB at 500 MHz. What do you gain by adding one screw in the middle, and what does it take to reach 20 dB?
> The gap becomes 50 mm; halving it gains 20·log10(2) ≈ 6 dB, so the shielding becomes about 15.6 dB. For 20 dB the gap must not exceed 30 mm: three more screws that divide the 100 mm into four (25 mm, about 21.6 dB), or a conductive gasket along the lid. This is a rough estimate; confirm it by measurement.

> [!QUIZ] An industrial control board passed the Class A limits with 3 dB of margin. Sales would like to offer the same board for home automation too. What do you say?
> A residential environment means Class B. With the tables of this lesson the radiated limits tighten by 10 dB (40 → 30 and 47 → 37 dBµV/m), the quasi-peak limit at the mains port by 17 dB in the 0.5–5 MHz band (73 → 56 dBµV). A margin of 3 dB does not cover that; the product will most likely need more filtering and is tested again. Settle with the laboratory which standards apply.

> [!QUIZ] In the RF immunity test the temperature reading drifts by 3 °C while the field is on and recovers when it is switched off. The standard asks for criterion A and the product’s defined tolerance is ±1 °C. What is the result, and where do you look?
> The product recovers by itself, so this is criterion B behaviour; since A is required and the drift exceeds the tolerance, the test is failed. The symptom is typical: the sensor cable picks up RF, the analog input rectifies it and a DC offset appears. Put a filter right at the input, shorten the input traces, shield the cable or use a twisted pair; then try again at the same frequency.

## Checklist

- The standards, the class and the list of tests were written down with the laboratory at the start of the project; there is a list of ports.
- The filter and protection of every port are in the schematic, with option pads where things are uncertain.
- Filters sit right at the connectors, with their grounds on the quiet I/O ground; the LC input filter is damped and resonates far below the switching frequency.
- Openings and seams in the enclosure are short; cable shields are bonded over 360°; connectors are on one edge.
- Analog inputs, reset and enable lines are filtered against RF; firmware has a watchdog and plausibility checks.
- Pre-compliance measurements were made on the prototype and are on record; the real cables, worst-case firmware, a monitoring method and spare boards are ready for the laboratory.
`,
  },
};
