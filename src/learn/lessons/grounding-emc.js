import { figureFrom } from '../figures.js';
import { text, rect, path, polygon, arrow, callout } from '../../ui/svg.js';

const S = {
  tr: {
    splitCap: 'Üstten görünüş. Yüksek frekansta dönüş akımı düzlemde izin tam altından, izin yolunu izleyerek geri döner (solda). İz bir yarığın üzerinden geçerse dönüş akımı yarığın ucuna kadar dolanır; aradaki alan bir döngü anteni olur ve endüktansı artırır (sağda).',
    under: 'dönüş akımı izin altında',
    slot: 'yarık',
    detour: 'dönüş dolanır',
    good: '✓ kesintisiz düzlem: küçük döngü',
    bad: '✗ yarık üzerinden: büyük döngü',
  },
  en: {
    splitCap: 'Top view. At high frequency the return current flows in the plane right under the trace, following its path (left). If the trace crosses a split, the return current detours to the end of the split; the area in between becomes a loop antenna and adds inductance (right).',
    under: 'return current under the trace',
    slot: 'split',
    detour: 'return detours',
    good: '✓ solid plane: small loop',
    bad: '✗ across a split: big loop',
  },
};

const trace = (d, w) => `<path class="cutr" style="stroke-width:${w}" d="${d}"/>`;
const flowArrow = (x1, y1, x2, y2) => arrow(x1, y1, x2, y2, { cls: 'flow', headCls: 'arrow flow' });

/** One top-view panel (local coordinates, 200 wide). */
function splitPanel(good, s) {
  let b = good
    ? rect(5, 14, 190, 140, 'cu plane')
    : polygon([[5, 14], [93, 14], [93, 128], [107, 128], [107, 14], [195, 14], [195, 154], [5, 154]], 'cu plane');
  const d = good ? 'M40,73H70V40H130V73H160' : 'M40,73H160';
  if (good) {
    // The return current hugs the trace: a band under it, flowing back to TX.
    b += `<path class="flow" style="stroke-width:9;opacity:.35" d="${d}"/>`;
  } else {
    b += rect(89, 73, 22, 63, 'zone-bad');
    b += path('M160,80H111V136H89V80H40', 'wave2');
  }
  b += trace(d, 3);
  b += rect(12, 60, 28, 26, 'comp', ' rx="3"') + text(26, 77, 'TX', { cls: 'name' });
  b += rect(160, 60, 28, 26, 'comp', ' rx="3"') + text(174, 77, 'RX', { cls: 'name' });
  if (good) {
    b += flowArrow(112, 31, 92, 31) + flowArrow(61, 46, 61, 64) + flowArrow(139, 66, 139, 48);
    b += text(100, 112, s.under);
  } else {
    b += flowArrow(111, 94, 111, 114) + flowArrow(89, 114, 89, 94);
    b += callout(100, 30, 122, 36, s.slot);
    b += text(118, 112, s.detour, { anchor: 'start' });
  }
  b += text(100, 176, good ? s.good : s.bad, { cls: good ? 'okt' : 'badt' });
  return b;
}

function returnSplit(lang) {
  const s = S[lang] ?? S.en;
  return figureFrom(420, 186, s.splitCap,
    `<g transform="translate(8,0)">${splitPanel(true, s)}</g><g transform="translate(214,0)">${splitPanel(false, s)}</g>`);
}

export default {
  figures: { 'return-split': returnSplit },
  body: {
    tr: `
## Neden önemli?

Bir kart şemaya göre doğru bağlanmış olabilir ve yine de gürültülü çalışabilir: ADC okumaları oynar, hızlı bir arayüz hata verir, ürün emisyon testinden kalır. Bu sorunların çoğu aynı kökten gelir: **akımın geri döndüğü yol**. Şemada tek bir GND simgesi vardır; kartta ise her akımın kaynağına dönerken izlediği gerçek bir yol.

Bu ders o yolu nasıl kısa ve öngörülebilir tutacağınızı anlatır: kesintisiz düzlem, yarıklar, katman değişimleri, analog ve dijital toprak, dikiş viaları. Gürültünün nasıl doğup yayıldığı [[lesson:emi|EMI dersinin]], sınır değerleri, testler, filtreleme ve ekranlama [[lesson:emc|EMC dersinin]] konusudur; ikisi de buradaki dönüş yolu fikrine dayanır.

## Her akım bir döngüdür

Sinyal veya besleme akımı kaynağına geri dönmek zorundadır. Düşük frekansta dönüş akımı en düşük **dirençli** yolu seçer ve düzleme geniş biçimde yayılır. Frekans yükseldikçe en düşük **endüktanslı** yol baskın olur: dönüş akımı düzlemde, izin tam altından ve onun yolunu izleyerek akar. Hızlı bir dijital kenarın içerdiği MHz bölgesinde bu neredeyse tamamen geçerlidir. Kesit görünüşü için [[lesson:stackup|katman yığını dersine]] bakın.

[[fig:return-split]]

Döngü alanı üç şeyi birlikte belirler: endüktansı, ışımayı ve dışarıdan gelen alanları toplamayı. Küçük döngü hem daha az emisyon hem daha iyi bağışıklık demektir.

## Yarıklar ve katman değişimleri

- **Yarık üzerinden iz geçirmeyin.** Dönüş akımı yarığın ucuna kadar dolanır; döngü büyür, empedans o noktada sıçrar, yarık bir anten gibi ışır ve aynı yarığı geçen diğer sinyallerle karışma oluşur.
- **Gizli yarıklara dikkat edin:** konnektör ve BGA altındaki sık via dizilerinin anti-padleri birleşince düzlemde uzun bir boşluk oluşur. Düzlem katmanını Gerber görüntüsünde kontrol edin.
- **Katman değişimi:** sinyal katman değiştirince dönüş akımı da referans düzlemini değiştirmelidir. İki referans da GND ise sinyal viasının yanına bir **GND dikiş viası** koyun; biri GND, diğeri besleme düzlemiyse yakında bir dekuplaj kondansatörü bulunsun.
- Bir yarığı geçmek kaçınılmazsa geçiş noktasının hemen yanına iki düzlemi birleştiren küçük bir seramik kondansatör (dikiş kondansatörü) koyun.

## AGND ve DGND: bölmeli mi, bölmemeli mi?

Yeni başlayanların en sık yaptığı hata, toprak düzlemini "analog" ve "dijital" diye ikiye bölüp sonra sinyalleri yarığın üzerinden geçirmektir. Çoğu karışık sinyalli kart için daha iyi yol şudur:

1. **Tek, kesintisiz bir GND düzlemi** kullanın.
2. Kartı **yerleşimle bölün:** analog, dijital ve güç bölümlerini ayrı bölgelere koyun.
3. Parçaları ve izleri, dijital ve güç dönüş akımları analog bölgenin içinden geçmeyecek şekilde yerleştirin; analog izler analog bölgede kalsın.

AGND ve DGND pinleri olan bir ADC veya DAC’ta bu iki pin genellikle entegrenin altında aynı (analog) toprağa bağlanır; ayrıntı için veri sayfasına ve Analog Devices’ın MT-031 eğitim notuna bakın.

Bölmenin gerçekten gerektiği durumlar azdır: veri sayfası açıkça istiyorsa, motor veya röle gibi büyük düşük frekanslı akımların hassas bir ölçüm toprağından uzak tutulması gerekiyorsa ya da bir yalıtım bariyeri varsa (o zaman bu bir bölme değil, yalıtımdır). Bölerseniz iki toprağı **tek bir noktada** birleştirin ve yarığı yalnızca o köprünün üzerinden geçin.

> [!WARN] "Yıldız topraklama" düşük frekanslı akımlar için iyi bir fikirdir; yüksek frekansta ise uzun toprak bağlantıları birer endüktanstır. Hızlı sinyallerin altında her zaman kesintisiz bir düzlem olsun.

## Dikiş viaları ve kart kenarları

- Üst ve alt katmandaki GND dökümlerini iç düzleme sık aralıklı vialarla bağlayın. Hiç bağlanmamış veya tek viayla bağlanmış bakır adaları rezonansa girebilir: ya dikin ya silin.
- Kart kenarı boyunca ve düzlem kenarlarında bir **via çiti** kullanın. Yaygın kural, aralığı ilgilendiğiniz en yüksek frekansta dalga boyunun **λ/20**’sinden küçük tutmaktır. FR-4’ün içinde (εr ≈ 4,3) 1 GHz’te λ ≈ 145 mm, λ/20 ≈ **7,2 mm**’dir.
- Hızlı izleri kart kenarından ve düzlem kenarından uzak tutun; kenarda alan çizgileri dışarı taşar.

[[calc:emc|EMC yardımcıları]] [[calc:stackup|Katman yığını]]

## Konnektörlerin toprağı

Karta bağlanan her kablo, kartın toprağındaki gürültüyü dışarı taşıyabilecek bir antendir. Bunu da dönüş yolu belirler:

- Konnektörleri mümkünse **kartın tek bir kenarına** toplayın. İki ayrı kenardaki iki kablonun arasında kartın toprağı kalır; o topraktan akan dönüş akımlarının oluşturduğu gürültü gerilimi iki kabloyu bir anten gibi sürer.
- Konnektör çevresinde **sessiz bir I/O toprağı** bırakın: saatin, anahtarlama düğümünün ve hızlı veri yollarının dönüş akımları bu bölgeden geçmesin, konnektörün altında düzlem yarığı olmasın.

Bu gürültünün kabloda nasıl akıma dönüştüğü ve ne kadar ışıdığı [[lesson:emi|EMI dersinde]], konnektördeki filtreler, ekran bağlantısı ve şasi [[lesson:emc|EMC dersinde]] anlatılır.

## Sık yapılan hatalar

- Toprak düzlemini alışkanlıkla AGND/DGND diye bölüp sinyalleri yarıktan geçirmek.
- Katman değiştiren hızlı sinyalin yanına dikiş viası koymamak.
- Konnektör ve BGA altında birleşen anti-padlerin oluşturduğu gizli yarığı fark etmemek.
- Bağlantısız ya da tek viayla bağlı bakır adalarını bırakmak.
- Hızlı izleri kart kenarından ya da düzlem kenarından götürmek.
- Konnektörleri kartın karşılıklı kenarlarına dağıtmak.

> [!QUIZ] Hızlı bir sinyal izi GND düzlemindeki 2 mm’lik bir yarığın üzerinden geçiyor. Ne olur, nasıl düzeltirsiniz?
> Dönüş akımı yarığın ucuna kadar dolanır; döngü alanı ve endüktans büyür, yarık ışır, aynı yarığı geçen diğer sinyallerle karışma oluşur. İzi kesintisiz düzlemin üzerinden götürün veya yarığı kaldırın; kaçınılmazsa geçiş noktasının yanına iki düzlemi birleştiren bir dikiş kondansatörü koyun.

> [!QUIZ] Karışık sinyalli bir kartta ADC’nin AGND ve DGND pinleri var. Toprak düzlemini böler misiniz?
> Çoğu durumda hayır: tek ve kesintisiz bir düzlem kullanılır, bölümler yerleşimle ayrılır ve iki pin entegrenin altında aynı toprağa bağlanır. Bölme yalnızca veri sayfası isterse, büyük düşük frekanslı akımlar hassas bir ölçüm toprağından uzak tutulacaksa ya da bir yalıtım bariyeri varsa yapılır; o zaman da iki toprak tek noktada birleşir.

> [!QUIZ] Bir sinyal, referansı GND olan katmandan referansı 3,3 V düzlemi olan katmana geçiyor. Dönüş akımı ne yapar, ne eklersiniz?
> Dönüş akımı da GND düzleminden besleme düzlemine geçmek zorundadır; yakında iki düzlemi birleştiren bir yol yoksa en yakın dekuplaj kondansatörüne kadar dolanır ve döngü büyür. Geçişin yanına iki düzlem arasına bir dekuplaj kondansatörü koyun; iki referans da GND olsaydı bir GND dikiş viası yeterdi.

> [!QUIZ] 1 GHz’e kadar olan frekanslarla ilgileniyorsunuz. FR-4 kartta kenardaki via çitinin aralığı en çok ne olmalı?
> FR-4’ün içinde (εr ≈ 4,3) 1 GHz’te dalga boyu yaklaşık 145 mm’dir; λ/20 kuralı yaklaşık 7,2 mm verir. Via aralığı bundan küçük tutulur.

> [!QUIZ] Kartın sağ kenarında USB, sol kenarında güç kablosu var ve emisyon yüksek. Yerleşimde neyi sorgularsınız?
> İki kablo arasındaki kart toprağında oluşan gürültü gerilimi iki kabloyu bir dipol anten gibi sürer. Konnektörleri mümkünse aynı kenara toplayın; değilse iki konnektörün arasından gürültülü dönüş akımı geçirmeyin ve her iki konnektörde filtreleme ile şasi bağlantısını [[lesson:emc|EMC dersindeki]] gibi kurun.

## Kontrol listesi

- Her hızlı sinyalin altında kesintisiz bir referans düzlem var; hiçbir iz yarık geçmiyor.
- Katman değişimlerinde GND dikiş viaları veya dekuplaj kondansatörleri var.
- Toprak düzlemi bölünmedi, bölümler yerleşimle ayrıldı; bölme varsa tek noktada birleşiyor.
- Kart kenarı ve GND dökümleri λ/20’den sık vialarla dikildi; bağlantısız bakır adası yok.
- Düzlem katmanı Gerber görüntüsünde gizli yarıklar için kontrol edildi.
- Konnektörler mümkünse tek kenarda; konnektör bölgesinin altında yarık yok ve içinden gürültülü dönüş akımı geçmiyor.
`,
    en: `
## Why it matters

A board can be wired exactly as the schematic says and still be noisy: ADC readings wander, a fast interface throws errors, the product fails its emissions test. Most of these problems share one root: **the path the current takes back**. The schematic has a single GND symbol; the board has a real path that every current follows on its way back to its source.

This lesson shows how to keep that path short and predictable: solid planes, splits, layer changes, analog and digital ground, stitching vias. How noise arises and travels is the subject of the [[lesson:emi|EMI lesson]]; limits, tests, filtering and shielding are in the [[lesson:emc|EMC lesson]]. Both build on the return path explained here.

## Every current is a loop

Signal and supply currents must return to their source. At low frequency the return current takes the path of lowest **resistance** and spreads widely through the plane. As frequency rises the path of lowest **inductance** dominates: the return current flows in the plane right under the trace, following its route. In the MHz range contained in any fast digital edge this holds almost completely. For a cross-section view see the [[lesson:stackup|stack-up lesson]].

[[fig:return-split]]

The loop area sets three things at once: inductance, radiation and pickup of external fields. A small loop means fewer emissions and better immunity.

## Splits and layer changes

- **Do not route traces over a split.** The return current detours to the end of the split; the loop grows, the impedance jumps at that point, the split radiates like an antenna, and signals crossing the same split couple to each other.
- **Watch for hidden splits:** the antipads of dense via rows under connectors and BGAs can merge into a long gap in the plane. Check the plane layer in the Gerber view.
- **Layer changes:** when a signal changes layers, its return current must change reference planes too. If both references are GND, place a **GND stitching via** next to the signal via; if one is GND and the other a power plane, have a decoupling capacitor nearby.
- If crossing a split is unavoidable, place a small ceramic capacitor joining the two planes (a stitching capacitor) right next to the crossing.

## AGND and DGND: split or not?

The most common beginner mistake is splitting the ground plane into "analog" and "digital" halves and then routing signals across the gap. For most mixed-signal boards a better approach is:

1. Use **one solid GND plane**.
2. **Partition by placement:** put the analog, digital and power sections in separate areas.
3. Place parts and traces so that digital and power return currents do not flow through the analog area; keep analog traces in the analog area.

On an ADC or DAC with AGND and DGND pins, both pins are usually tied to the same (analog) ground right under the chip; see the datasheet and the Analog Devices tutorial MT-031.

Real reasons to split are few: the datasheet explicitly asks for it, large low-frequency currents such as motors or relays must be kept out of a sensitive measurement ground, or there is an isolation barrier (then it is isolation, not a split). If you split, join the grounds at **a single point** and cross the gap only over that bridge.

> [!WARN] "Star grounding" is a good idea for low-frequency currents; at high frequency, long ground connections are inductors. Fast signals always need a solid plane underneath.

## Stitching vias and board edges

- Tie top and bottom GND pours to the inner plane with closely spaced vias. Copper islands that are unconnected or connected by a single via can resonate: stitch them or delete them.
- Run a **via fence** along the board edge and plane edges. A common rule is to keep the spacing below **λ/20** at the highest frequency of concern. Inside FR-4 (εr ≈ 4.3), λ ≈ 145 mm at 1 GHz, so λ/20 ≈ **7.2 mm**.
- Keep fast traces away from the board edge and plane edges; at the edge the field lines spill out.

[[calc:emc|EMC helpers]] [[calc:stackup|Stack-up]]

## The ground at the connectors

Every cable attached to the board is an antenna that can carry the noise of the board's ground outside. Again the return path decides:

- Put the connectors on **one edge of the board** if you can. Between two cables on two different edges lies the ground of the board; the noise voltage that return currents create across it drives the two cables like an antenna.
- Keep a **quiet I/O ground** around the connectors: the return currents of clocks, switch nodes and fast data buses must not flow through this area, and there must be no plane split under a connector.

How that noise becomes a current on the cable and how much it radiates is in the [[lesson:emi|EMI lesson]]; the filters at the connector, the shield termination and the chassis are in the [[lesson:emc|EMC lesson]].

## Common mistakes

- Splitting the ground plane into AGND/DGND out of habit and routing signals across the gap.
- No stitching via next to a fast signal that changes layers.
- Missing the hidden split that merged antipads create under a connector or a BGA.
- Leaving copper islands unconnected or tied down by a single via.
- Routing fast traces along the board edge or a plane edge.
- Spreading the connectors over opposite edges of the board.

> [!QUIZ] A fast signal trace crosses a 2 mm split in the GND plane. What happens, and how do you fix it?
> The return current detours to the end of the split; loop area and inductance grow, the split radiates, and other signals crossing the same split couple in. Route the trace over solid plane or remove the split; if crossing is unavoidable, place a stitching capacitor joining the two planes next to the crossing.

> [!QUIZ] The ADC on a mixed-signal board has AGND and DGND pins. Do you split the ground plane?
> In most cases no: use one solid plane, separate the sections by placement, and tie both pins to the same ground under the chip. Split only if the datasheet asks for it, if large low-frequency currents must be kept out of a sensitive measurement ground, or if there is an isolation barrier; and then join the two grounds at a single point.

> [!QUIZ] A signal moves from a layer referenced to GND to a layer referenced to the 3.3 V plane. What does the return current do, and what do you add?
> The return current has to move from the GND plane to the power plane as well; without a path joining the two planes nearby it detours to the nearest decoupling capacitor and the loop grows. Place a decoupling capacitor between the two planes next to the transition; had both references been GND, a GND stitching via would have been enough.

> [!QUIZ] You care about frequencies up to 1 GHz. What is the largest spacing of the via fence along the edge of an FR-4 board?
> Inside FR-4 (εr ≈ 4.3) the wavelength at 1 GHz is about 145 mm; the λ/20 rule gives about 7.2 mm. Keep the via spacing below that.

> [!QUIZ] The board has USB on its right edge and the power cable on its left, and emissions are high. What do you question in the layout?
> Noise voltage across the board ground between the two cables drives them like a dipole antenna. Put the connectors on the same edge if you can; otherwise keep noisy return currents out of the area between them and set up the filtering and the chassis connection at both connectors as in the [[lesson:emc|EMC lesson]].

## Checklist

- Every fast signal has a solid reference plane underneath; no trace crosses a split.
- GND stitching vias or decoupling capacitors at every layer change.
- The ground plane is not split; sections are separated by placement. If there is a split, it joins at one point.
- Board edges and GND pours are stitched with vias closer than λ/20; no unconnected copper islands.
- The plane layer was checked for hidden splits in the Gerber view.
- Connectors on one edge where possible; no split under the connector area and no noisy return current through it.
`,
  },
};
