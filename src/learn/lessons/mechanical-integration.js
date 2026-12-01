import { figureFrom } from '../figures.js';
import { text, rect, circle, path, callout, dimH } from '../../ui/svg.js';

const S = {
  tr: {
    tcCap: 'Tolerans zinciri, üstten görünüş (ölçekli değildir). Referans, soldaki montaj deliğidir; kesikli çember kutudaki vida yuvasıdır. Açıklığın yerini kutu belirler (a). Konnektörün yerini kart belirler: vidanın delikteki boşluğu (b), delikten deliğe konum (c) ve konnektör gövdesinin kendi deliklerine göre konumu (d). Altta dört halka aynı ölçekte: en kötü durumda uç uca eklenirler (0,65 mm); birbirinden bağımsızlarsa karelerinin toplamının kökü kadar ederler (0,34 mm). a ve d örnek değerlerdir.',
    tcBoard: 'kart',
    tcBox: 'kutu',
    tcDatum: 'referans deliği',
    tcA: 'a ±0,20',
    tcB: 'b ±0,2',
    tcC: 'c 0,10',
    tcD: 'd ±0,15',
    tcOpen: 'açıklık',
    tcWorst: 'En kötü durum: a + b + c + d = 0,65 mm',
    tcRss: 'Karelerin toplamının kökü (RSS): 0,34 mm',
    exCap: 'Alüminyum bir tabana vidalanmış kart, üstten görünüş (ölçekli değildir); delikler arası 200 mm. Sıcaklık 50 °C artınca taban 0,24 mm, kart 0,14 mm uzar; 0,10 mm’lik farkı vidaların delikteki boşluğu karşılamak zorundadır. Soldaki yuvarlak delik kartı konumlandıran sabit noktadır; sağdaki oval delik kartın boyuna kaymasına izin verir. Alttaki çubuklar aynı ölçektedir: fark, ince serideki boşluğun tamamı, orta serideki boşluğun yarısıdır.',
    exBase: 'alüminyum taban',
    exBoard: 'kart (FR-4)',
    exFixed: 'sabit nokta',
    exSlot: 'oval delik',
    exL: 'L = 200 mm',
    exDt: 'ΔT = 50 °C',
    exAl: 'taban uzar: 0,24 mm',
    exFr4: 'kart uzar: 0,14 mm',
    exDiff: 'fark: 0,10 mm',
    exMed: 'M3 vidanın boşluğu, orta seri: 0,2 mm',
    exFine: 'ince seri: 0,1 mm',
    fcCap: 'Kartın esnediği yerler ve seramik kondansatörler, üstten görünüş (ölçekli değildir). Kart, sağ kenarındaki V-kesim çizgisinden (ötesinde paneldeki komşu kart durur) ayrılırken ve sol alttaki vida sıkılırken esner; kırmızı bölgeler bu iki yerin çevresidir. Çizginin dibinde, çizgiye dik duran kondansatör en çok zorlanır; aynı yerde çizgiye paralel duran daha az zorlanır. Vidanın dibindeki kondansatör de risk altındadır. En güvenli yer, ayırma çizgisinden de vidadan da uzak olandır.',
    fcLine: 'V-kesim çizgisi',
    fcAcross: '✗ çizgiye dik',
    fcParallel: '✓ çizgiye paralel',
    fcFar: '✓ çizgiden ve vidadan uzak',
    fcScrew: '✗ vidanın dibinde',
    fcKeep: 'vida başı ve yasak bölge',
  },
  en: {
    tcCap: 'The tolerance chain, top view (not to scale). The datum is the mounting hole on the left; the dashed circle is the screw boss of the enclosure. The enclosure sets the position of the opening (a). The board sets the position of the connector: the play of the screw in its hole (b), the hole to hole position (c) and the position of the connector body relative to its own holes (d). Bottom: the four links to one scale: in the worst case they add end to end (0.65 mm); if they are independent they amount to the root of the sum of their squares (0.34 mm). a and d are example values.',
    tcBoard: 'board',
    tcBox: 'enclosure',
    tcDatum: 'datum hole',
    tcA: 'a ±0.20',
    tcB: 'b ±0.2',
    tcC: 'c 0.10',
    tcD: 'd ±0.15',
    tcOpen: 'opening',
    tcWorst: 'Worst case: a + b + c + d = 0.65 mm',
    tcRss: 'Root of the sum of squares (RSS): 0.34 mm',
    exCap: 'A board screwed to an aluminium base, top view (not to scale); the holes are 200 mm apart. When the temperature rises by 50 °C the base grows by 0.24 mm and the board by 0.14 mm; the play of the screws in their holes has to take up the difference of 0.10 mm. The round hole on the left is the fixed point that locates the board; the slot on the right lets the board slide lengthwise. The bars below are to one scale: the difference is all of the play in the fine series and half of the play in the medium series.',
    exBase: 'aluminium base',
    exBoard: 'board (FR-4)',
    exFixed: 'fixed point',
    exSlot: 'slot',
    exL: 'L = 200 mm',
    exDt: 'ΔT = 50 °C',
    exAl: 'the base grows by 0.24 mm',
    exFr4: 'the board grows by 0.14 mm',
    exDiff: 'difference: 0.10 mm',
    exMed: 'M3 screw play, medium series: 0.2 mm',
    exFine: 'fine series: 0.1 mm',
    fcCap: 'Where a board flexes, and ceramic capacitors, top view (not to scale). The board flexes when it is separated along the V-score line on its right edge (beyond it lies the next board of the panel) and when the screw at the lower left is tightened; the red areas are the surroundings of these two places. A capacitor right at the line and lying across it is stressed most; one in the same place but parallel to the line is stressed less. A capacitor right next to the screw is at risk as well. The safest place is away from both the depanelling line and the screw.',
    fcLine: 'V-score line',
    fcAcross: '✗ across the line',
    fcParallel: '✓ parallel to the line',
    fcFar: '✓ away from line and screw',
    fcScrew: '✗ next to the screw',
    fcKeep: 'screw head and keep-out',
  },
};

// ---------------------------------------------------------------------------
// Figure 1: the chain from the datum hole to the connector opening, and how its links add up
// ---------------------------------------------------------------------------

function toleranceChain(lang) {
  const s = S[lang] ?? S.en;
  // Top view: the front wall of the enclosure runs along the bottom, with the opening for the connector.
  let b = path('M14,123V6H406V123', 'wire') + text(22, 20, s.tcBox, { anchor: 'start' })
    + rect(14, 118, 248, 10, 'comp') + rect(322, 118, 84, 10, 'comp')
    + rect(30, 26, 360, 80, 'soft', ' rx="3"') + text(200, 84, s.tcBoard, { cls: 'name' });
  // The datum: the boss of the enclosure (dashed), the mounting hole and the screw, drawn off-centre by its play.
  b += circle(62, 66, 13, 'dim') + circle(62, 66, 8, 'hole') + circle(60, 66, 5.5, 'comp fill-ink')
    + text(80, 62, s.tcDatum, { anchor: 'start' }) + text(80, 76, s.tcB, { cls: 'val', anchor: 'start' });
  // The connector on the board edge, reaching through the opening.
  b += rect(272, 84, 40, 50, 'comp', ' rx="2"') + circle(280, 94, 2.5, 'hole') + circle(304, 94, 2.5, 'hole')
    + text(292, 130, 'USB', { cls: 'name' })
    + text(318, 100, s.tcD, { cls: 'val', anchor: 'start' })
    + callout(317, 123, 330, 147, s.tcOpen);
  // On the board: hole to hole (c). In the enclosure: boss to opening (a).
  b += path('M62,53V44M292,84V44', 'ext') + dimH(62, 292, 44, s.tcC, { cls: 'val' })
    + path('M62,79V152M292,134V152', 'ext') + dimH(62, 292, 152, s.tcA, { cls: 'val' });
  // The four links to one scale (400 px per mm) end to end, and the root of the sum of their squares.
  let x = 30;
  b += text(30, 173, s.tcWorst, { anchor: 'start' });
  for (const [name, w] of [['a', 80], ['b', 80], ['c', 40], ['d', 60]]) {
    b += rect(x, 178, w, 14, 'soft') + text(x + w / 2, 189, name, { cls: 'name' });
    x += w;
  }
  b += text(30, 210, s.tcRss, { anchor: 'start' }) + rect(30, 215, 134, 14, 'cu');
  return figureFrom(420, 236, s.tcCap, b);
}

// ---------------------------------------------------------------------------
// Figure 2: board and aluminium base grow by different amounts; one fixed point, one slot
// ---------------------------------------------------------------------------

function expansion(lang) {
  const s = S[lang] ?? S.en;
  // Top view: the base, the board on it, a round hole on the left and a slot on the right.
  let b = rect(14, 30, 392, 80, 'soft', ' rx="3"') + text(20, 106, s.exBase, { anchor: 'start' })
    + rect(34, 44, 352, 50, 'diel', ' rx="2"') + text(210, 73, s.exBoard, { cls: 'name' })
    + circle(64, 69, 7.5, 'hole') + circle(64, 69, 5, 'comp fill-ink')
    + rect(338, 61.5, 36, 15, 'hole', ' rx="7.5"') + circle(356, 69, 5, 'comp fill-ink')
    + text(78, 73, s.exFixed, { cls: 'okt', anchor: 'start' }) + text(332, 73, s.exSlot, { cls: 'okt', anchor: 'end' })
    + dimH(64, 356, 20, s.exL, { cls: 'lbl', extFrom: 58 })
    + text(14, 15, s.exDt, { anchor: 'start' });
  // Growth of base and board, their difference and the play of the screw, to one scale (200 px per mm).
  const x0 = 270;
  [[s.exAl, 0, 48, 'soft'], [s.exFr4, 0, 28, 'diel'], [s.exDiff, 28, 20, 'zone-bad'], [s.exMed, 0, 40, 'zone-ok'], [s.exFine, 0, 20, 'zone-ok']]
    .forEach(([label, dx, w, cls], i) => {
      const y = 124 + i * 16;
      b += text(14, y + 10, label, { anchor: 'start' }) + rect(x0 + dx, y, w, 11, cls);
    });
  return figureFrom(420, 206, s.exCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: where a board flexes (depanelling line, screw) and how a ceramic capacitor should lie
// ---------------------------------------------------------------------------

/** Chip capacitor seen from above, 24 × 12: body and two terminations; `upright` turns it by 90°. */
const chip = (x, y, upright) => (upright
  ? rect(x, y, 12, 24, 'comp') + rect(x, y, 12, 6, 'cu') + rect(x, y + 18, 12, 6, 'cu')
  : rect(x, y, 24, 12, 'comp') + rect(x, y, 6, 12, 'cu') + rect(x + 18, y, 6, 12, 'cu'));

function flexCrack(lang) {
  const s = S[lang] ?? S.en;
  // The board, its neighbour in the panel beyond the V-score line, and the two areas where the board flexes.
  let b = rect(14, 22, 336, 160, 'soft') + rect(350, 22, 40, 160, 'soft faded')
    + rect(312, 22, 38, 160, 'zone-bad') + circle(70, 130, 52, 'zone-bad')
    + path('M350,18V190', 'dim') + text(350, 13, s.fcLine);
  // The screw: keep-out circle, head and shank.
  b += circle(70, 130, 21, 'dim') + circle(70, 130, 15, 'soft') + circle(70, 130, 7, 'comp fill-ink')
    + callout(84.8, 115.2, 124, 108, s.fcKeep);
  // Four capacitors: across the line, parallel to it, away from everything, next to the screw.
  b += chip(322, 40, false) + text(306, 50, s.fcAcross, { cls: 'badt', anchor: 'end' })
    + chip(328, 150, true) + text(306, 166, s.fcParallel, { cls: 'okt', anchor: 'end' })
    + chip(190, 56, false) + text(202, 84, s.fcFar, { cls: 'okt' })
    + chip(98, 124, false) + text(128, 134, s.fcScrew, { cls: 'badt', anchor: 'start' });
  return figureFrom(420, 196, s.fcCap, b);
}

export default {
  figures: { 'tolerance-chain': toleranceChain, expansion, 'flex-crack': flexCrack },
  body: {
    tr: `
## Neden önemli?

Kart yalnızca bir devre değildir: kutuya vidalanan, ısınınca uzayan, tuşa basılınca esneyen mekanik bir parçadır. Kutuyu çoğu zaman başka biri, aynı anda tasarlar. İki taraf aynı ölçülerden söz etmiyorsa hata ilk montajda çıkar; o noktada kartı da kutuyu da düzeltmek pahalıdır. Dört klasik arıza:

- **Konnektör açıklığa denk gelmez:** fiş takılmaz ya da kart kutuya zorlanarak girer.
- **Yüksek bir parça kapağa değer:** kapak kapanmaz ya da kartı aşağı bastırır.
- **Vida başı bir izin üzerine oturur** ya da yanındaki seramik kondansatörü çatlatır.
- **Arıza sahada çıkar:** kart tezgâhta çalışır, nakliyeden ya da sıcaklık döngülerinden sonra bozulur.

> [!NOTE] Ölçüler ve koşullar (100 mm’lik bir kart, açıklıklar, sıcaklıklar, 1 W harcayan bir parça) ile kutu tarafının toleransları örnek değerlerdir. Kart toleransları Eurocircuits’in tasarım kılavuzundaki standart değerlerdir: tek bir üreticinin değerleridir ve değişir; kendi üreticinizinkiler geçerlidir. Vida ölçüleri uygulamanın hesaplayıcısından (ISO 273), kondansatör çatlağı TDK’nın çözüm kılavuzundan, genleşme katsayıları Isola 370HR ve Aalco 6082 veri sayfalarındandır.

## Ortak dil: dış hat, referans ve 3B model

Elektronik ve mekanik tasarımcı aynı kartı iki ayrı programda çizer. Üç şey ortak olmalıdır:

- **Dış hat kendi katmanında, kapalı bir şekildir.** KiCad’de Edge.Cuts katmanında durur; şekiller kapalı olmalı ve kendini kesmemelidir. Üretici 1:1 çizilmiş kapalı bir çokgen ister ve çizginin ortasını kenar sayar.
- **Tek bir referans noktası.** İki taraf da ölçülerini aynı noktadan verir: bir montaj deliğinin merkezinden. Kart kenarı iyi bir referans değildir: delikler birbirine göre 0,10 mm ile konumlanır, dış hat ise deliklere göre ±0,20 mm oynar. Konnektörün yerini de kenar değil, kendi delikleri belirler.
- **Dosya alışverişi.** Kutu tasarımcısının dış hattı ve delik yerleri DXF olarak gelir (KiCad: File → Import → Graphics; DXF ya da SVG, seçtiğiniz katmana). Kart geriye 3B model olarak gider: STEP ya da IDF; KiCad ayrıca GLB, BREP, XAO, PLY, STL ve VRML verir.

**3B model ancak footprint’ler kadar eksiksizdir.** Bir footprint, ancak kendisine model dosyası atanmışsa 3B görünür; modeli olmayan parça kutu modelinde yoktur ve hiçbir çakışma kontrolüne girmez. Konnektörlerin, elektrolitik kondansatörlerin, bobinlerin ve soğutucuların modeli olmalıdır. KiCad’in 3B görüntüleyicisi ilk bakıştır; asıl kontrol kutu modelinin içinde yapılır.

**İç köşeler yuvarlak gelir.** Dış hat normalde Ø 2,00 mm’lik bir frezeyle kesilir; her iç köşenin yarıçapı en az 1,00 mm olur. Keskin köşeli bir parça (kutunun bir kaburgası, bir konnektör gövdesi) çentiğin dibine oturmaz: köşeye boşaltma deliği deldirin ya da karşı parçanın köşesini yuvarlattırın. En dar kanal 0,50 mm’dir (bitmiş genişlik).

## Toleranslar: kart ne kadar hassas?

Kart hassas bir mekanik parça değildir: toleransları milimetrenin onda birleri düzeyindedir. Bir üreticinin standart değerleri (Eurocircuits):

| Öğe | Tolerans | Örnek |
|---|---|---|
| Dış hat, frezelenmiş | ±0,20 mm | 100 mm’lik kart 99,80–100,20 mm gelir |
| Dış hat, V-kesimle ayrılmış | ±0,30 mm | 100 mm’lik kart 99,70–100,30 mm gelir |
| Kesikler ve kanallar | ±0,20 mm (ölçü ve konum) | 3,00 mm’lik kanal 2,80–3,20 mm |
| Dış hattın ve kesiklerin deliklere göre konumu | ±0,20 mm | kenarından tutulan kartta delikler bu kadar oynar |
| Delikten deliğe konum | 0,10 mm | montaj deliği ile konnektörün delikleri arası |
| Bitmiş delik çapı (4,00 mm’ye kadar) | kaplamasız ±0,05 mm, kaplamalı ±0,10 mm | 3,40 mm’lik kaplamasız delik 3,35–3,45 mm |
| Malzeme kalınlığı | ±%10 | 1,6 mm’lik kart 1,44–1,76 mm |
| Eğilme ve burulma | SMD’li kartta en çok %0,75, SMD’siz kartta %1,5 | 100 mm’de 0,75 mm |

- **Kalınlık:** 1,6 mm’lik kart 1,6 · 0,10 = 0,16 mm oynar. Kart kızağının (card guide) yuvası 1,76 mm’lik kartı almalı, 1,44 mm’lik kartı da sallamamalıdır.
- **Eğilme:** sınırlar, [[lesson:stackup|katman yığını ve referans düzlemler]] dersindeki IPC-6012 sınırlarıdır. 100 mm’lik kartın ortası 0,0075 · 100 mm = 0,75 mm aşağıda ya da yukarıda olabilir.
- **Kenar:** V-kesimle ayrılan kenar frezeli kenardan daha az hassastır; kutuya dayanan ya da kızağa giren kenarı frezeletin.

**Tolerans zinciri.** İki öğe arasındaki sapma, aradaki her halkanın toleransından oluşur. Halkalar iki türlü toplanır:

\`\`\`
En kötü durum:                      T = t1 + t2 + … + tn
Karelerin toplamının kökü (RSS):    T = √(t1² + t2² + … + tn²)
\`\`\`

En kötü durum, bütün halkaların aynı anda ve aynı yönde sınırda olduğunu varsayar: her kart uyar. RSS, halkaların birbirinden bağımsız olduğunu, hepsinin birden sınıra gelmesinin seyrek olduğunu varsayar: kartların çoğu uyar, hepsi değil. Örnek zincir, referans alınan montaj deliğinden kutu duvarındaki konnektör açıklığına gider:

| Halka | Tolerans | Kaynak |
|---|---|---|
| a: kutuda vida yuvasından açıklığa | ±0,20 mm | örnek; kutu tasarımcısı verir |
| b: vidanın delikteki boşluğu (M3, orta seri) | ±0,2 mm | hesaplayıcı: yarıçap yönündeki boşluk |
| c: kartta montaj deliğinden konnektörün deliklerine | 0,10 mm | üretici: delikten deliğe konum |
| d: konnektör gövdesinin kendi deliklerine göre konumu | ±0,15 mm | örnek; konnektörün veri sayfası verir |

En kötü durum: 0,20 + 0,2 + 0,10 + 0,15 = **0,65 mm**. RSS: √(0,04 + 0,04 + 0,01 + 0,0225) = √0,1125 = **0,34 mm**. Açıklık konnektörden her yanda en az bu kadar büyük olmalıdır; fişin gövdesi için gereken pay buna eklenir. En büyük iki halka kutu ile vidanın boşluğudur: zinciri kısaltmak isteyen oradan başlar.

[[fig:tolerance-chain]]

## Montaj delikleri ve vidalar

**Boşluk deliği.** Vida delikten boşlukla geçer; ISO 273 her vida ölçüsü için üç delik serisi verir. M3 için:

| Delik serisi | Delik | Çap boşluğu | Yarıçap yönündeki boşluk |
|---|---|---|---|
| İnce | 3,2 mm | 0,2 mm | 0,1 mm |
| Orta | 3,4 mm | 0,4 mm | 0,2 mm |
| Kaba | 3,6 mm | 0,6 mm | 0,3 mm |

[[calc:mechanical?mode=screw&sz=M3&fit=fine&hd=washer&kc=0.5&kc_u=mm|M3, ince seri]] [[calc:mechanical?mode=screw&sz=M3&fit=medium&hd=washer&kc=0.5&kc_u=mm|M3, orta seri]] [[calc:mechanical?mode=screw&sz=M3&fit=coarse&hd=washer&kc=0.5&kc_u=mm|M3, kaba seri]]

Boşluk, delik konumlarındaki hatayı karşılar: karttaki 0,10 mm’yi ve kutudaki vida yuvalarının toleransını. Bedeli, kartın o kadar oynayabilmesidir. İnce seride kart iyi konumlanır, ama delik konumları da o kadar hassas olmalıdır. Kaba seride kartı vidalar konumlandırmaz: bir pim, kutunun kenarı ya da konnektör konumlandırır.

- **Oturma çapı ve yasak bölge (keep-out):** karta oturan parça deliği örtmeli, çevresinde de yer kalmalıdır. M3 pulu 7 mm’dir; 0,5 mm’lik payla yasak bölge 8 mm, oturma halkası (pulun delik kenarından taştığı pay) 1,8 mm çıkar. Bombe başın oturma çapı 6 mm’dir ([[calc:mechanical?mode=screw&sz=M3&fit=medium&hd=pan&kc=0.5&kc_u=mm|bombe başlı M3 vida]]). Kartın iki yüzünü ayrı hesaplayın: altta çoğu zaman ara parça (standoff) ya da somun vardır.
- **Başın altında bakır:** yalıtılmış kalması gereken bakırı ve parçaları yasak bölgenin dışında tutun; lehim maskesine yalıtkan diye güvenmeyin. Bakırı hiçbir katmanda deliğe yaklaştırmayın: üretici, kaplamasız delik ile bakır arasında en az 0,25 mm ister.
- **Kaplamalı mı, kaplamasız mı?** Padli, kaplamalı bir delik kartın bir netini vida üzerinden kutuya bağlar; bunun için başın altında açık (maskesiz) bakır bırakılır. Bu mekanik değil, bir topraklama kararıdır ([[lesson:emc|EMC]], [[lesson:grounding-emc|topraklama ve dönüş yolu]]). Kaplamasız delik yalıtır ve çapı daha hassastır: bitmiş ölçüsünde delinir; kaplamalı delik 0,10 mm büyük delinip kaplanır.
- **Delikler nereye?** Kuvvetin karta girdiği yerlerin yanına: fiş takılan konnektörler, ağır parçalar (trafo, bobin, soğutucu), kullanıcının bastığı tuşlar. Tuşun ve konnektörün altına kutudan bir destek isteyin: kart orada esnemez.

## Yükseklik ve yasak bölgeler

Kutu, kartın üstünde ve altında her bölgede başka bir yükseklik bırakır: kapak, kaburgalar, vida yuvaları, pil, ekran. Kutu tasarımcısından bir yükseklik haritası isteyin ve CAD’e bölge bölge yasak bölge olarak girin ([[lesson:placement-routing|yerleşim ve yönlendirme stratejisi]]).

- **Yükseklik de bir zincirdir:** parçanın veri sayfasındaki en büyük yüksekliği, kart kalınlığının ±%10’u ve eğilme toplanır; nominal ölçülerle bulunan boşluk yanıltır.
- **Alt yüz:** delikli parçaların bacak uçları lehim yüzünden çıkar ([[lesson:assembly-test|montaj ve test için tasarım]] dersinde tipik 1–1,5 mm) ve kart eğilir. Örnek: 3 mm’lik ara parça, 1,5 mm’lik bacak ucu ve 100 mm’lik kartta 0,75 mm eğilme: metal tabana 3 − 1,5 − 0,75 = 0,75 mm kalır.
- **Bakırın yanındaki metal:** vida başı, pul, ara parça, soğutucu, ekranlama kutusu ve metal kutu çıplak iletkendir. Bağlı oldukları potansiyel ile yanlarındaki bakır ya da bacak arasında elektriksel aralık gerekir ([[lesson:spacing|gerilim, aralık ve güvenlik]]). Kaplamasız dış iletkenler için 48 V’ta 0,64 mm gerekir; vidanın 0,2 mm’lik boşluğuyla 0,84 mm eder. Payı 1 mm alınca M3 pulunun yasak bölgesi 7 + 2 · 1 = 9 mm olur. [[calc:spacing?mode=spacing&rev=c&loc=ext&V=48&V_u=V|48 V için aralık]] [[calc:mechanical?mode=screw&sz=M3&fit=medium&hd=washer&kc=1&kc_u=mm|1 mm paylı yasak bölge]]
- **Courtyard ve 3B kontrol:** DRC üst üste binen courtyard’ları ve kart kenarına fazla yakın bakırı bildirir. Courtyard iki boyutludur: yüksekliği, fişin ve kablonun kapladığı yeri, kapağın kaburgasını görmez; bunları 3B kontrol yakalar.
- **Kenar:** parçalar kart kenarından tercihen en az 1,5 mm içeride durur ([[lesson:dfm|üretime hazırlık]]). Bakır, frezeli kenardan dış katmanda 0,25 mm, iç katmanda 0,40 mm, V-kesimli kenardan 0,45 mm uzak kalır. Kutunun kartı tuttuğu kenar şeridini de (kızak, kaburga, conta) boş bırakın.

## Isıl genleşme

Isınan her malzeme uzar; kart ile kutu aynı oranda uzamaz. Uzama, genleşme katsayısı (α), boy ve sıcaklık artışının çarpımıdır:

\`\`\`
ΔL = α · L · ΔT
\`\`\`

- **FR-4** (Isola 370HR veri sayfası, Tg’nin altında; Tg 180 °C): kart düzleminde 13 / 14 ppm/°C (X / Y), kalınlık yönünde 45 ppm/°C.
- **Alüminyum** (6082 alaşımı, Aalco veri sayfası): 24 · 10⁻⁶ /K.

Örnek: alüminyum bir tabana vidalanan kartta delikler arası 200 mm, sıcaklık 50 °C artıyor. Taban 24 · 10⁻⁶ · 200 mm · 50 = **0,24 mm**, kart 14 · 10⁻⁶ · 200 mm · 50 = **0,14 mm** uzar; fark **0,10 mm**’dir. Bu, M3 vidanın orta serideki 0,2 mm’lik boşluğunun yarısı, ince serideki 0,1 mm’nin tamamıdır; aynı boşluğu delik konumlarının toleransı da kullanır. Boşluk biterse kuvvet karta biner: vidalar kartı ısınırken gerer, soğurken sıkıştırır ve büker.

[[fig:expansion]]

- **Tek sabit nokta:** kartı tek bir delik konumlandırsın (konnektörün yanındaki). Öteki delikler sabit noktadan uzaklaşan yönde pay bıraksın: oval delik ya da daha geniş bir delik serisi.
- **Küçük kart, metal kutu:** 100 mm ve 20 °C’de fark (24 − 14) · 10⁻⁶ · 100 mm · 20 = 0,02 mm’dir; sorun olmaz.
- **Plastik kutu, uzun kart:** katsayıyı kutu malzemesinin veri sayfasından okuyun ve aynı hesabı yapın.

## Kartı esneten her şey: seramik kondansatör çatlağı

Çok katmanlı seramik kondansatörün (MLCC) gövdesi basmaya dayanıklı, çekmeye zayıftır. Kart esneyince gövde çatlayabilir; TDK’ya göre kartın esnemesi bu çatlakların başlıca nedenlerinden biridir.

- **Arıza nasıl görünür?** Çatlak, iç elektrotlar arasında kısa devreyle sonuçlanabilir: anormal ısınma, hatta tutuşma. Başta açık devre olan parça sahada sonradan kısa devreye dönebilir; çatlağa giren nem riski artırır. Kart üretim testinden geçebilir; arıza sonra gelir.
- **Kartı ne esnetir?** Üretimde: dizgi makinesinin ucu, uygun olmayan lehim miktarı, parça ile kartın farklı ısıl genleşmesi, panelin ayrılması, vidaların sıkılması, taşırken fazla bükme. Kullanımda: düşme darbesi ve titreşim.

[[fig:flex-crack]]

- **Yer ve yön:** kondansatörleri ayırma çizgilerinden (V-kesim, kopma köprüsü) ve vida yerlerinden uzağa koyun. Çizgiye paralel duran kondansatör, çizgiye dik durandan daha az zorlanır ([[lesson:placement-routing|yerleşim ve yönlendirme stratejisi]]; panelin ayrılması [[lesson:assembly-test|montaj ve test için tasarım]] dersindedir).
- **Destek:** dış kuvvetleri karttan uzak tutun; kartı takviyeyle ya da desteklerle sertleştirin.
- **Lehim:** lehim miktarında kondansatör üreticisinin önerisine uyun; fazla lehim gerilimi artırır.
- **Parça seçimi:** yumuşak uçlu (soft termination, reçine elektrotlu) kondansatörler esnemeye daha dayanıklıdır: TDK’nın testinde kart 10 mm büküldüğünde standart parçaların %100’ü çatlamış, reçine elektrotluların hiçbiri çatlamamış. "Güvenlik tasarımlı" parçalar tek gövdede seri iki kondansatör taşır: tek bir çatlak kısa devre yapmaz. Doğrudan besleme hattına bağlı kondansatörlerde bunları düşünün.

## Konnektörler, tuşlar ve göstergeler

- **Konnektör ve duvar:** kenardaki konnektör kutu duvarındaki açıklıkla buluşur. Gövdenin kart kenarından ne kadar taşacağını konnektörün veri sayfasındaki önerilen kart kenarı ve panel kesiti çizimi verir.
- **Mekanik tutunma:** kullanıcının fiş taktığı konnektörde kuvveti lehim bağlantıları taşımamalıdır. Konumlama pimleri, gövdenin karta lehimlenen kulakları ve delikli (through-hole) bacaklar kuvveti karta, yanındaki vida da kutuya aktarır. Yalnızca SMD padleriyle tutunan konnektör padlerini karttan kaldırabilir.
- **Kablo:** çekilen kablonun kuvveti lehime değil kutuya gitmelidir: çekme koruması (strain relief) kullanın.
- **Tuşlar, LED’ler, ışık boruları (light pipe):** hepsi aynı tolerans zincirinin halkalarıdır. Tuş kapağı anahtarın eksenine, ışık borusu LED’e, pencere ekrana denk gelmelidir; zinciri her biri için yazın. Açıklıklar ESD’nin de girdiği yerlerdir ([[lesson:esd-protection|ESD ve koruma]]).

## Kutu: malzeme, ısı ve koruma

- **Metal mi, plastik mi?** Metal kutu ekranlar, ama ancak açıklıkları ve birleşimleri kadar: 30 mm’lik bir açıklık 1 GHz’te kabaca 14 dB ekranlar; 20 dB için en uzun boyut yaklaşık 15 mm’yi geçmemelidir ([[calc:emc?mode=slot&len=30&len_u=mm&eeff=1&fs=1&fs_u=GHz&tgt=20&tgt_u=dB|30 mm’lik açıklık, 1 GHz]]). İletken kaplaması olmayan plastik kutu ekranlamaz: bütün iş karta ve konnektörlerdeki filtrelere kalır ([[lesson:emc|EMC]]).
- **Isı:** kapalı kutuda parçaların ortamı oda değil, kutunun içidir. 1 W harcayan ve θJA’sı 60 °C/W olan bir parça 25 °C’de Tj = 85 °C’dedir; kutunun içi 55 °C ise (örnek) 115 °C olur ve 125 °C’lik sınıra kalan pay 40 °C’den 10 °C’ye iner ([[lesson:thermal|termal tasarım]]). [[calc:thermal?ps=direct&P=1&P_u=W&path=ja&ja=60&ja_u=KW&ta=25&ta_u=C&tj=125&tj_u=C|Açıkta: 25 °C]] [[calc:thermal?ps=direct&P=1&P_u=W&path=ja&ja=60&ja_u=KW&ta=55&ta_u=C&tj=125&tj_u=C|Kutuda: 55 °C]]
- **Isının yolu:** ısı ya havalandırma delikleriyle ya da kutunun duvarları üzerinden çıkar. Parçayı metal duvara termal pedle bağlamak da bir yükseklik zinciridir: ped, toleransların toplamını karşılamalıdır.
- **IP kodu** (IEC 60529) iki rakamdır: ilki katı cisimlere karşı korumayı 0’dan (korumasız) 6’ya (toz girmez), ikincisi sıvılara karşı korumayı 0’dan (korumasız) 9’a (farklı açılardan yüksek basınçlı sıcak su) kadar derecelendirir; tanımlar ve test koşulları standardın kendisindedir. Bedeli: sızdırmaz kutuda hava değişimi yoktur, ısı yalnızca duvarlardan çıkar; her konnektör, tuş ve gösterge açıklığı sızdırmazlık ister.

## Senaryo: ilk kutu denemesi

100 × 80 mm’lik bir kart, dört M3 vidayla (orta seri) alüminyum bir kutuya bağlanıyor. İlk kartlarda üç sorun çıkıyor: USB konnektörü açıklığa göre 0,5 mm kaçık, kapak bir elektrolitik kondansatöre değiyor, bir kartın besleme hattı kısa devre. Kutu tarafının ölçüleri örnek değerlerdir.

1. **Zinciri yazın.** Yukarıdaki zincir en kötü durumda 0,65 mm veriyor; açıklık ise konnektörden her yanda yalnızca 0,3 mm büyük çizilmiş. 0,5 mm’lik kaçıklık bir üretim hatası değil, toleransın kendisidir. Açıklık, konnektörden her yanda 0,7 mm büyük olacak biçimde yeniden çizilir.
2. **Referansı denetleyin.** Kutu çiziminde açıklık kart kenarından ölçülendirilmiş; kenar deliklere göre ±0,20 mm oynar. İki çizim de konnektörün yanındaki montaj deliğini referans alacak biçimde düzeltilir.
3. **Yüksekliği toplayın.** Kondansatör nominal 11,5 mm, kapağın altı 12 mm: kâğıtta 0,5 mm boşluk var. Kart kalınlığı 0,16 mm, eğilme 0,75 mm oynar: toplam 0,91 mm, boşluğun neredeyse iki katı. Footprint’te 3B model de yoktu; kutu modelindeki kontrol bu parçayı hiç görmedi.
4. **Çatlağı bulun.** Kısa devre, vidanın hemen yanındaki seramik kondansatörde: vida sıkılırken kart esnemiş. Kondansatör vidadan uzağa alınır, besleme hattındaki parçalar yumuşak uçlu seçilir, dört vida yuvasının aynı düzlemde olması kutu çizimine yazılır.
5. **Sıcakta ne olur?** Delikler arası 90 mm, sıcaklık artışı 40 °C: fark (24 − 14) · 10⁻⁶ · 90 mm · 40 = 0,036 mm. Vidanın 0,2 mm’lik boşluğunun yanında küçüktür; oval deliğe gerek yok.

## Sık yapılan hatalar

- Kutuyu kart bittikten sonra düşünmek; dış hattı ve delikleri kutu çizimiyle karşılaştırmadan kilitlemek.
- Ölçüleri kart kenarından vermek; iki tarafın ayrı referans kullanması.
- Açıklıkları konnektörün nominal ölçüsüne göre çizmek; tolerans zincirini hiç yazmamak.
- Footprint’lere 3B model atamamak; yüksekliği yalnızca nominal değerlerle denetlemek.
- Vida başının, pulun ya da ara parçanın altına iz ve parça koymak; kaplamalı deliği düşünmeden kutuya bağlamak.
- Seramik kondansatörü vidanın, V-kesimin ya da kopma köprüsünün dibine, çizgiye dik koymak.
- Fişin kuvvetini yalnızca SMD padlerine taşıtmak; kabloya çekme koruması koymamak.
- Termal hesabı oda sıcaklığıyla yapmak; sızdırmaz kutuda ısının nereden çıkacağını sormamak.

> [!QUIZ] Aynı zincirde kart kaba seri deliklerle (M3: 3,6 mm) bağlanıyor. En kötü durum ve RSS ne olur; açıklığı büyütmeden neyi değiştirirsiniz?
> Yarıçap yönündeki boşluk 0,3 mm olur: 0,20 + 0,3 + 0,10 + 0,15 = 0,75 mm; RSS √(0,04 + 0,09 + 0,01 + 0,0225) = √0,1625 = 0,40 mm. En büyük halka artık vidanın boşluğudur: kartı vidalar değil, konnektörün yanındaki bir pim ya da ince seri bir delik (0,1 mm) konumlandırmalıdır.

> [!QUIZ] SMD’li, 160 mm uzunluğunda bir kart metal tabana 3 mm’lik ara parçalarla bağlı; alt yüzde bacak uçları 1,5 mm çıkıyor ve 48 V taşıyor. En kötü durumda tabana ne kadar aralık kalır; yeter mi?
> Eğilme 0,0075 · 160 mm = 1,2 mm olabilir: 3 − 1,5 − 1,2 = 0,3 mm kalır. Kaplamasız iletkenler için 48 V’ta gereken 0,64 mm’nin yarısından azdır: yetmez. Ara parçayı uzatın, bacakları kısaltın ya da tabana yalıtkan bir levha koyun.

> [!QUIZ] 300 mm uzunluğunda bir LED kartı, alüminyum bir profile iki ucundan M3 vidalarla (orta seri) bağlı; sıcaklık 20 °C’den 80 °C’ye çıkıyor. Kart ile profil arasındaki fark ne kadardır; ne yaparsınız?
> ΔT = 60 °C: (24 − 14) · 10⁻⁶ · 300 mm · 60 = 0,18 mm. Vidanın yarıçap yönündeki 0,2 mm’lik boşluğunun neredeyse tamamıdır; delik konumlarının toleransına yer kalmaz. Bir ucu sabit nokta yapın, öbür uca kartın boyu yönünde oval delik açın.

> [!QUIZ] Bir ürünün bazı kartları sahadan besleme hattında kısa devreyle dönüyor. Arızalı parça hep aynı seramik kondansatör: V-kesimli kenarın 1 mm yanında, kenara dik duruyor. Üretim testi neden yakalamadı; hangi üç önlemi alırsınız?
> Panel ayrılırken kart o kenarda esner ve gövde çatlar. Çatlak başta kısa devre yapmayabilir; parça sahada sonradan kısa devreye döner, giren nem riski artırır. Önlemler: kondansatörü çizgiden uzağa almak; uzağa alınamıyorsa çizgiye paralel çevirmek; yumuşak uçlu ya da seri iki kondansatörlü, güvenlik tasarımlı bir parça seçmek.

> [!QUIZ] Kutunun 10 mm genişliğinde, keskin köşeli bir kaburgası, kart kenarındaki 10,5 mm genişliğindeki çentiğin dibine dayanacak. Çentik keskin köşeli çizilmiş. Kart gelince kaburga dibe oturmuyor; neden, ne kadar açıkta kalır?
> Dış hat Ø 2,00 mm’lik frezeyle kesilir: çentiğin iç köşeleri en az 1,00 mm yarıçaplı gelir. Yarıçap 1,00 mm ise kaburganın köşesi yan duvardan (10,5 − 10) / 2 = 0,25 mm, yani yayın merkezinden 0,75 mm uzaktadır; yaya dibe 1 − √(1² − 0,75²) = 1 − 0,66 = 0,34 mm kala değer. Köşelere boşaltma deliği deldirin ya da kaburganın köşelerini yuvarlattırın.

## Kontrol listesi

- Dış hat, delikler ve konnektör yerleri kutu çizimiyle aynı referanstan (bir montaj deliği) ölçülendirildi; DXF alındı, 3B model geri gönderildi.
- Her açıklık için tolerans zinciri yazıldı; kutu tarafının toleransları kutu tasarımcısından alındı.
- Montaj deliklerinde delik serisi, kaplamalı ya da kaplamasız kararı ve iki yüzün yasak bölgesi belli; kartı neyin konumlandırdığı biliniyor.
- Bütün yüksek parçalarda 3B model var; yükseklikler kart kalınlığı ve eğilmeyle birlikte kutu modelinde denetlendi; alt yüzdeki bacak uçları ve metal parçalar için aralık var.
- Uzun kartta ya da plastik kutuda ısıl genleşme hesaplandı: tek sabit nokta, öteki deliklerde pay.
- Seramik kondansatörler vidalardan ve ayırma çizgilerinden uzak ya da çizgiye paralel; tuşların ve konnektörlerin altında destek var.
- Fiş takılan konnektörler mekanik olarak tutunuyor; kablolarda çekme koruması var.
- Termal hesap kutunun içindeki sıcaklıkla yapıldı; IP hedefi ile ısının çıkış yolu birlikte düşünüldü.

## Sırada ne var?

Kutusuna uyan kartın bir de hatta dizilebilmesi ve test edilebilmesi gerekir. Sıradaki ders: [[lesson:assembly-test|Montaj ve test için tasarım]].
`,
    en: `
## Why it matters

A board is not only a circuit: it is a mechanical part that is screwed into an enclosure, grows when it warms up and flexes when a button is pressed. The enclosure is usually designed by someone else, at the same time. If the two sides are not talking about the same dimensions, the fault shows at the first assembly, and by then both the board and the enclosure are expensive to change. Four classic failures:

- **The connector does not meet its opening:** the plug does not go in, or the board has to be forced into the enclosure.
- **A tall part touches the lid:** the lid does not close, or it presses the board down.
- **A screw head sits on a trace** or cracks the ceramic capacitor next to it.
- **The fault appears in the field:** the board works on the bench and fails after transport or temperature cycles.

> [!NOTE] The dimensions and conditions (a 100 mm board, the openings, the temperatures, a part that dissipates 1 W) and the tolerances on the enclosure side are example values. The board tolerances are the standard values in the design guidelines of Eurocircuits: the values of one fabricator, and they change; those of your own fabricator apply. The screw dimensions are from the app’s calculator (ISO 273), the capacitor cracks from TDK’s solution guide, the expansion coefficients from the Isola 370HR and Aalco 6082 datasheets.

## A common language: outline, datum and 3D model

The electronics designer and the mechanical designer draw the same board in two different programs. Three things have to be shared:

- **The outline is a closed shape on a layer of its own.** In KiCad it lives on the Edge.Cuts layer; the shapes must be closed and must not intersect themselves. The fabricator wants a closed polygon drawn 1:1 and takes the centre of the line as the edge.
- **One datum.** Both sides give their dimensions from the same point: the centre of a mounting hole. The board edge is not a good datum: holes are positioned to 0.10 mm relative to each other, while the outline moves by ±0.20 mm relative to the holes. And it is its own holes that place the connector, not the edge.
- **Exchanging files.** The outline and the hole positions of the enclosure designer arrive as DXF (KiCad: File → Import → Graphics; DXF or SVG, onto the layer you choose). The board goes back as a 3D model: STEP or IDF; KiCad also exports GLB, BREP, XAO, PLY, STL and VRML.

**The 3D model is only as complete as the footprints.** A footprint shows up in 3D only if a model file is assigned to it; a part without a model does not exist in the enclosure model and takes part in no collision check. Connectors, electrolytic capacitors, inductors and heatsinks need a model. KiCad’s 3D viewer is the first look; the real check is made inside the model of the enclosure.

**Internal corners come out round.** The outline is normally milled with a Ø 2.00 mm tool, so every internal corner has a radius of at least 1.00 mm. A part with sharp corners (a rib of the enclosure, a connector body) does not seat at the bottom of a notch: have a relief hole drilled at the corner, or have the corner of the mating part rounded. The narrowest slot is 0.50 mm (finished width).

## Tolerances: how accurate is a board?

A board is not a precision mechanical part: its tolerances are tenths of a millimetre. The standard values of one fabricator (Eurocircuits):

| Feature | Tolerance | Example |
|---|---|---|
| Outline, routed | ±0.20 mm | a 100 mm board arrives at 99.80–100.20 mm |
| Outline, separated by V-scoring | ±0.30 mm | a 100 mm board arrives at 99.70–100.30 mm |
| Cut-outs and slots | ±0.20 mm (size and position) | a 3.00 mm slot is 2.80–3.20 mm |
| Position of the outline and of cut-outs relative to the holes | ±0.20 mm | on a board held by its edge the holes move this far |
| Hole to hole position | 0.10 mm | between the mounting hole and the holes of the connector |
| Finished hole diameter (up to 4.00 mm) | non-plated ±0.05 mm, plated ±0.10 mm | a 3.40 mm non-plated hole is 3.35–3.45 mm |
| Material thickness | ±10 % | a 1.6 mm board is 1.44–1.76 mm |
| Bow and twist | at most 0.75 % with SMDs, 1.5 % without | 0.75 mm over 100 mm |

- **Thickness:** a 1.6 mm board varies by 1.6 · 0.10 = 0.16 mm. The slot of a card guide has to take the 1.76 mm board and must not let the 1.44 mm board rattle.
- **Bow:** the limits are the IPC-6012 limits of the lesson on [[lesson:stackup|stack-up and reference planes]]. The middle of a 100 mm board can lie 0.0075 · 100 mm = 0.75 mm lower or higher.
- **Edge:** an edge separated by V-scoring is less accurate than a routed one; have the edge that rests against the enclosure or slides into a guide routed.

**The tolerance chain.** The deviation between two features is made up of the tolerance of every link between them. The links add up in two ways:

\`\`\`
Worst case:                           T = t1 + t2 + … + tn
Root of the sum of squares (RSS):     T = √(t1² + t2² + … + tn²)
\`\`\`

The worst case assumes that all links are at their limit at the same time and in the same direction: every board fits. RSS assumes that the links are independent of each other and that all of them reaching their limit together is rare: most boards fit, not all. The example chain runs from the mounting hole taken as the datum to the connector opening in the wall of the enclosure:

| Link | Tolerance | Source |
|---|---|---|
| a: in the enclosure, from the screw boss to the opening | ±0.20 mm | an example; the enclosure designer supplies it |
| b: the play of the screw in its hole (M3, medium series) | ±0.2 mm | the calculator: radial play |
| c: on the board, from the mounting hole to the holes of the connector | 0.10 mm | the fabricator: hole to hole position |
| d: the position of the connector body relative to its own holes | ±0.15 mm | an example; the datasheet of the connector supplies it |

Worst case: 0.20 + 0.2 + 0.10 + 0.15 = **0.65 mm**. RSS: √(0.04 + 0.04 + 0.01 + 0.0225) = √0.1125 = **0.34 mm**. The opening has to be at least this much larger than the connector on every side; the room the body of the plug needs comes on top. The two largest links are the enclosure and the play of the screw: that is where to start if the chain has to get shorter.

[[fig:tolerance-chain]]

## Mounting holes and screws

**The clearance hole.** A screw passes through its hole with clearance; ISO 273 gives three hole series for every screw size. For M3:

| Hole series | Hole | Diametral clearance | Radial play |
|---|---|---|---|
| Fine | 3.2 mm | 0.2 mm | 0.1 mm |
| Medium | 3.4 mm | 0.4 mm | 0.2 mm |
| Coarse | 3.6 mm | 0.6 mm | 0.3 mm |

[[calc:mechanical?mode=screw&sz=M3&fit=fine&hd=washer&kc=0.5&kc_u=mm|M3, fine series]] [[calc:mechanical?mode=screw&sz=M3&fit=medium&hd=washer&kc=0.5&kc_u=mm|M3, medium series]] [[calc:mechanical?mode=screw&sz=M3&fit=coarse&hd=washer&kc=0.5&kc_u=mm|M3, coarse series]]

The clearance absorbs the position errors of the holes: the 0.10 mm of the board and the tolerance of the screw bosses in the enclosure. Its price is that the board can move by that much. In the fine series the board is located well, but the hole positions have to be just as accurate. In the coarse series the screws do not locate the board: a pin, the wall of the enclosure or a connector does.

- **Seating diameter and keep-out:** the part that sits on the board has to cover the hole and needs room around it. An M3 washer is 7 mm; with a margin of 0.5 mm the keep-out is 8 mm and the bearing ring (how far the washer reaches beyond the edge of the hole) 1.8 mm. The seating diameter of a pan head is 6 mm ([[calc:mechanical?mode=screw&sz=M3&fit=medium&hd=pan&kc=0.5&kc_u=mm|M3 pan head screw]]). Calculate the two sides of the board separately: on the underside there is usually a standoff or a nut.
- **Copper under the head:** keep copper that must stay isolated, and parts, outside the keep-out; do not rely on solder mask as insulation. Keep copper away from the hole on every layer: the fabricator wants at least 0.25 mm between a non-plated hole and copper.
- **Plated or non-plated?** A plated hole with a pad ties a net of the board to the enclosure through the screw; for that, exposed copper (no solder mask) is left under the head. This is a decision of the grounding concept, not a mechanical one ([[lesson:emc|EMC]], [[lesson:grounding-emc|grounding and return paths]]). A non-plated hole isolates and its diameter is more accurate: it is drilled at its finished size, while a plated hole is drilled 0.10 mm larger and then plated.
- **Where do the holes go?** Next to the places where force enters the board: connectors the user plugs into, heavy parts (transformer, inductor, heatsink), buttons the user presses. Ask for a support from the enclosure under buttons and connectors: there the board cannot flex.

## Height and keep-outs

The enclosure leaves a different height in every area above and below the board: the lid, ribs, screw bosses, a battery, a display. Ask the enclosure designer for a height map and enter it into the CAD tool as keep-outs, area by area ([[lesson:placement-routing|placement and routing strategy]]).

- **Height is a chain too:** the maximum height in the datasheet of the part, the ±10 % of the board thickness and the bow add up; a gap found from nominal dimensions is misleading.
- **The underside:** the lead ends of through-hole parts stick out of the solder side (typically 1–1.5 mm in the lesson on [[lesson:assembly-test|design for assembly and test]]) and the board bows. Example: a 3 mm standoff, a lead end of 1.5 mm and a bow of 0.75 mm on a 100 mm board leave 3 − 1.5 − 0.75 = 0.75 mm to a metal base.
- **Metal next to copper:** a screw head, a washer, a standoff, a heatsink, a shield can and a metal enclosure are bare conductors. Between the potential they are tied to and the copper or lead next to them there has to be an electrical spacing ([[lesson:spacing|voltage, spacing and safety]]). Uncoated external conductors need 0.64 mm at 48 V; with the 0.2 mm play of the screw that makes 0.84 mm. With a margin of 1 mm the keep-out of the M3 washer becomes 7 + 2 · 1 = 9 mm. [[calc:spacing?mode=spacing&rev=c&loc=ext&V=48&V_u=V|Spacing for 48 V]] [[calc:mechanical?mode=screw&sz=M3&fit=medium&hd=washer&kc=1&kc_u=mm|Keep-out with a 1 mm margin]]
- **Courtyards and the 3D check:** the DRC reports overlapping courtyards and copper too close to the board edge. A courtyard is two-dimensional: it does not see the height, the room the plug and the cable take, or a rib of the lid; the 3D check catches those.
- **Edge:** components stay preferably at least 1.5 mm in from the board edge ([[lesson:dfm|getting ready for manufacturing]]). Copper stays 0.25 mm from a routed edge on outer layers, 0.40 mm on inner layers and 0.45 mm from a V-scored edge. Keep the edge strip by which the enclosure holds the board (a guide, a rib, a gasket) clear as well.

## Thermal expansion

Every material grows when it warms up, and board and enclosure do not grow at the same rate. The growth is the product of the expansion coefficient (α), the length and the temperature rise:

\`\`\`
ΔL = α · L · ΔT
\`\`\`

- **FR-4** (Isola 370HR datasheet, below Tg; Tg 180 °C): 13 / 14 ppm/°C in the plane of the board (X / Y), 45 ppm/°C through the thickness.
- **Aluminium** (alloy 6082, Aalco datasheet): 24 · 10⁻⁶ /K.

Example: on a board screwed to an aluminium base the holes are 200 mm apart, and the temperature rises by 50 °C. The base grows by 24 · 10⁻⁶ · 200 mm · 50 = **0.24 mm**, the board by 14 · 10⁻⁶ · 200 mm · 50 = **0.14 mm**; the difference is **0.10 mm**. That is half of the 0.2 mm play of an M3 screw in the medium series and all of the 0.1 mm in the fine series; the tolerance of the hole positions uses the same play. When the play is used up the force goes into the board: the screws stretch it as it warms up, and compress and bow it as it cools down.

[[fig:expansion]]

- **One fixed point:** let a single hole locate the board (the one next to the connector). Let the other holes leave room in the direction away from the fixed point: a slot, or a wider hole series.
- **A small board in a metal enclosure:** over 100 mm and 20 °C the difference is (24 − 14) · 10⁻⁶ · 100 mm · 20 = 0.02 mm; no problem.
- **A plastic enclosure, a long board:** read the coefficient in the datasheet of the enclosure material and do the same calculation.

## Everything that bends the board: cracked ceramic capacitors

The body of a multilayer ceramic capacitor (MLCC) is strong in compression and weak in tension. When the board flexes the body can crack; according to TDK, board flexure is one of the main causes of these cracks.

- **How does the fault show up?** A crack can end in a short circuit between the internal electrodes: abnormal heating, even ignition. A part that is open at first can turn into a short later in the field; moisture entering the crack raises the risk. The board can pass the production test; the failure comes later.
- **What bends a board?** In manufacture: the pick-and-place nozzle, an unsuitable amount of solder, the different thermal expansion of part and board, splitting the panel, tightening screws, excessive bending in handling. In use: drop shock and vibration.

[[fig:flex-crack]]

- **Place and orientation:** put capacitors away from depanelling lines (V-score, breakaway tabs) and from screw mounts. A capacitor lying parallel to the line is stressed less than one lying across it ([[lesson:placement-routing|placement and routing strategy]]; splitting the panel is in the lesson on [[lesson:assembly-test|design for assembly and test]]).
- **Support:** keep external forces off the board; stiffen the board with stiffeners or supports.
- **Solder:** follow the capacitor manufacturer’s recommendation for the amount of solder; excess solder increases the stress.
- **Choice of part:** capacitors with soft termination (resin electrodes) withstand flexing better: in TDK’s test with a board bend of 10 mm, 100 % of the standard parts cracked and none of the resin-electrode parts did. "Safety design" parts hold two capacitors in series in one body: a single crack does not make a short. Consider them for capacitors connected directly to a supply rail.

## Connectors, buttons and indicators

- **Connector and wall:** a connector at the edge meets the opening in the wall of the enclosure. How far its body sticks out over the board edge is given by the recommended board edge and panel cut-out drawing in the datasheet of the connector.
- **Mechanical anchoring:** on a connector the user plugs into, the solder joints must not carry the force. Locating pegs, shell tabs soldered into the board and through-hole pins pass the force to the board, and a screw next to the connector passes it to the enclosure. A connector held by its SMD pads alone can lift its pads off the board.
- **Cable:** the force of a cable that is pulled has to go into the enclosure, not into the solder: use a strain relief.
- **Buttons, LEDs, light pipes:** they are all links of the same tolerance chain. The key cap has to meet the axis of the switch, the light pipe the LED, the window the display; write the chain for each of them. Openings are also where ESD gets in ([[lesson:esd-protection|ESD and protection]]).

## The enclosure: material, heat and protection

- **Metal or plastic?** A metal enclosure shields, but only as well as its openings and seams: a 30 mm opening shields roughly 14 dB at 1 GHz; for 20 dB the longest dimension should not exceed about 15 mm ([[calc:emc?mode=slot&len=30&len_u=mm&eeff=1&fs=1&fs_u=GHz&tgt=20&tgt_u=dB|A 30 mm opening at 1 GHz]]). A plastic enclosure without a conductive coating does not shield: all the work is left to the board and to the filters at the connectors ([[lesson:emc|EMC]]).
- **Heat:** in a closed enclosure the ambient of the parts is the inside of the enclosure, not the room. A part that dissipates 1 W with a θJA of 60 °C/W is at Tj = 85 °C at 25 °C; if the inside of the enclosure is at 55 °C (an example) that becomes 115 °C, and the margin to a limit of 125 °C falls from 40 °C to 10 °C ([[lesson:thermal|thermal design]]). [[calc:thermal?ps=direct&P=1&P_u=W&path=ja&ja=60&ja_u=KW&ta=25&ta_u=C&tj=125&tj_u=C|In the open: 25 °C]] [[calc:thermal?ps=direct&P=1&P_u=W&path=ja&ja=60&ja_u=KW&ta=55&ta_u=C&tj=125&tj_u=C|In the enclosure: 55 °C]]
- **The path of the heat:** heat leaves either through ventilation openings or through the walls of the enclosure. Tying a part to a metal wall with a thermal pad is a height chain as well: the pad has to take up the sum of the tolerances.
- **The IP code** (IEC 60529) has two numerals: the first rates protection against solid objects from 0 (none) to 6 (no ingress of dust), the second protection against liquids from 0 (none) to 9 (high-pressure hot water from different angles); the definitions and test conditions are in the standard itself. Its price: a sealed enclosure has no air exchange, so heat leaves only through the walls, and every opening for a connector, a button or an indicator needs a seal.

## Scenario: the first enclosure fit

A 100 × 80 mm board is fixed in an aluminium enclosure with four M3 screws (medium series). The first boards show three problems: the USB connector is 0.5 mm off its opening, the lid touches an electrolytic capacitor, and one board has a short on its supply rail. The dimensions on the enclosure side are example values.

1. **Write the chain.** The chain above gives 0.65 mm in the worst case, but the opening was drawn only 0.3 mm larger than the connector on every side. An offset of 0.5 mm is not a manufacturing fault; it is the tolerance itself. The opening is redrawn 0.7 mm larger than the connector on every side.
2. **Check the datum.** The enclosure drawing dimensions the opening from the board edge, and the edge moves by ±0.20 mm relative to the holes. Both drawings are corrected to use the mounting hole next to the connector as the datum.
3. **Add up the height.** The capacitor is nominally 11.5 mm and there are 12 mm under the lid: on paper a gap of 0.5 mm. The board thickness varies by 0.16 mm and the bow by 0.75 mm: 0.91 mm in total, nearly twice the gap. The footprint had no 3D model either; the check in the enclosure model never saw this part.
4. **Find the crack.** The short is in the ceramic capacitor right next to a screw: the board flexed when the screw was tightened. The capacitor is moved away from the screw, the parts on the supply rail are chosen with soft termination, and the enclosure drawing now requires the four screw bosses to lie in one plane.
5. **What happens when it is hot?** The holes are 90 mm apart and the temperature rise is 40 °C: the difference is (24 − 14) · 10⁻⁶ · 90 mm · 40 = 0.036 mm. That is small next to the 0.2 mm play of the screw; no slot is needed.

## Common mistakes

- Thinking about the enclosure after the board is finished; locking the outline and the holes without comparing them with the enclosure drawing.
- Giving dimensions from the board edge; the two sides using different datums.
- Drawing openings to the nominal size of the connector; never writing the tolerance chain.
- Footprints without 3D models; checking heights with nominal values only.
- Traces and parts under a screw head, a washer or a standoff; tying a plated hole to the enclosure without thinking about it.
- A ceramic capacitor right at a screw, a V-score or a breakaway tab, lying across the line.
- Letting SMD pads alone carry the force of the plug; no strain relief on the cable.
- Doing the thermal calculation with room temperature; not asking where the heat leaves a sealed enclosure.

> [!QUIZ] In the same chain the board is fixed through coarse-series holes (M3: 3.6 mm). What are the worst case and the RSS, and what do you change without enlarging the opening?
> The radial play becomes 0.3 mm: 0.20 + 0.3 + 0.10 + 0.15 = 0.75 mm; RSS √(0.04 + 0.09 + 0.01 + 0.0225) = √0.1625 = 0.40 mm. The largest link is now the play of the screw: the board should be located not by the screws but by a pin next to the connector or by a fine-series hole (0.1 mm).

> [!QUIZ] A board with SMDs, 160 mm long, is fixed to a metal base on 3 mm standoffs; on the underside the lead ends stick out by 1.5 mm and carry 48 V. How much spacing to the base is left in the worst case, and is it enough?
> The bow can be 0.0075 · 160 mm = 1.2 mm: 3 − 1.5 − 1.2 = 0.3 mm is left. That is less than half of the 0.64 mm that uncoated conductors need at 48 V: not enough. Use longer standoffs, shorter leads, or an insulating sheet on the base.

> [!QUIZ] An LED board 300 mm long is fixed to an aluminium profile at both ends with M3 screws (medium series); the temperature rises from 20 °C to 80 °C. How large is the difference between board and profile, and what do you do?
> ΔT = 60 °C: (24 − 14) · 10⁻⁶ · 300 mm · 60 = 0.18 mm. That is nearly all of the 0.2 mm radial play of the screw; nothing is left for the tolerance of the hole positions. Make one end the fixed point and give the other end a slot along the length of the board.

> [!QUIZ] Some boards of a product come back from the field with a short on the supply rail. The failed part is always the same ceramic capacitor: 1 mm from the V-scored edge, lying across it. Why did the production test not catch it, and which three measures do you take?
> The board flexes at that edge when the panel is split, and the body cracks. A crack need not make a short at first; the part turns into a short later in the field, and moisture getting in raises the risk. Measures: move the capacitor away from the line; if it cannot be moved, turn it parallel to the line; choose a part with soft termination or a safety design part with two capacitors in series.

> [!QUIZ] A rib of the enclosure, 10 mm wide and with sharp corners, is to rest against the bottom of a notch 10.5 mm wide in the board edge. The notch was drawn with sharp corners. When the boards arrive the rib does not reach the bottom; why, and how far does it stay away?
> The outline is milled with a Ø 2.00 mm tool: the internal corners of the notch come out with a radius of at least 1.00 mm. With 1.00 mm the corner of the rib is (10.5 − 10) / 2 = 0.25 mm from the side wall, that is 0.75 mm from the centre of the arc; it touches the arc 1 − √(1² − 0.75²) = 1 − 0.66 = 0.34 mm short of the bottom. Have relief holes drilled at the corners or have the corners of the rib rounded.

## Checklist

- Outline, holes and connector positions are dimensioned from the same datum as the enclosure drawing (a mounting hole); the DXF came in and the 3D model went back.
- A tolerance chain is written for every opening; the tolerances on the enclosure side come from the enclosure designer.
- For the mounting holes the hole series, plated or non-plated, and the keep-out on both sides are decided; it is known what locates the board.
- Every tall part has a 3D model; heights are checked in the enclosure model together with board thickness and bow; there is spacing for the lead ends and the metal parts on the underside.
- On a long board or in a plastic enclosure the thermal expansion is calculated: one fixed point, room at the other holes.
- Ceramic capacitors are away from screws and depanelling lines, or parallel to the line; there is a support under buttons and connectors.
- Connectors the user plugs into are anchored mechanically; cables have a strain relief.
- The thermal calculation uses the temperature inside the enclosure; the IP target and the way the heat leaves were considered together.

## What next?

A board that fits its enclosure still has to be assembled on a line and tested. The next lesson: [[lesson:assembly-test|Design for assembly and test]].
`,
  },
};
