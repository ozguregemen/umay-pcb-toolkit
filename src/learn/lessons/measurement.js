import { figureFrom } from '../figures.js';
import { text, rect, path, polygon, wave, wire, node, ground, twoTerm, block, axes } from '../../ui/svg.js';

const S = {
  tr: {
    brCap: 'Solda: prob ve osiloskobun genlik yanıtı (ölçekli değildir). Bant genişliği (BW), bir sinüsün gerçek genliğinin %70,7’sine indiği frekanstır; orada hata %30’a varır, BW/5’in altında ise %2’den azdır. Sağda: 2 ns’lik aynı kenar iki sistemde. 500 MHz’lik sistem (kendi yükselme süresi 0,7 ns) 2,12 ns, 100 MHz’lik sistem (3,5 ns) 4,03 ns gösterir: yavaş sistemde ekrandaki kenar sinyalin değil, sistemin kenarıdır.',
    brP100: '%100',
    brP707: '%70,7',
    brSafe: 'hata < %2',
    brErr: '%30 hata',
    brP10: '%10',
    brP90: '%90',
    brFast: '500 MHz: 2,12 ns',
    brSlow: '100 MHz: 4,03 ns',
    glCap: 'Aynı kenar ve aynı prob, iki toprak bağlantısı (dalga şekilleri ölçekli değildir). Solda: 15 cm’lik toprak ucu, prob ucu ve kartla birlikte büyük bir döngü kurar; döngünün endüktansı probun 11 pF’lık giriş kapasitansıyla seri rezonansa girer ve kenar yaklaşık 140 MHz’te çınlar (Tektronix’in örneği; 117 nH bu frekanstan geriye doğru hesaplanmıştır). Sağda: toprak yayı, ölçülen noktanın hemen yanındaki toprağa değer; döngü küçülür, rezonans kenarın frekans içeriğinin üzerine çıkar ve ekranda kenarın kendisi kalır.',
    glLong: 'Uzun toprak ucu',
    glSpring: 'Toprak yayı',
    glProbe: 'prob',
    glLead: 'toprak ucu, 15 cm',
    glLoop: 'döngü',
    glSmall: 'küçük döngü',
    glRing: '✗ 140 MHz’te çınlar',
    glClean: '✓ kenarın kendisi',
    csCap: 'Toprak klipsinin yolu. Osiloskobun referansı (BNC gövdeleri, kasa) şebeke kablosuyla koruma toprağına (PE) bağlıdır; kart da kaynağı üzerinden aynı toprağa bağlıdır. R’nin üzerindeki gerilimi görmek için uç Y’ye, klips X’e takılmış: kırmızı yol X’i klips, prob kablosunun ekranı, osiloskop ve koruma toprağı üzerinden kaynağın eksi ucuna bağlar. Kaynak kısa devre olmuştur ve akımı ince toprak ucu taşır. Klips yalnızca toprağa takılır; R’nin üzerindeki gerilim diferansiyel probla ölçülür.',
    csBoard: 'Kart',
    csV: '5 V',
    csLoad: 'yük',
    csScope: 'Osiloskop',
    csRef: 'referans = kasa',
    csClip: 'toprak klipsi',
    csTip: 'uç',
    csProbe: 'prob',
    csCord: 'şebeke kablosu',
    csSupply: 'topraklı kaynak',
    csPe: 'koruma toprağı (PE)',
    csShort: '✗ kısa devre yolu',
  },
  en: {
    brCap: 'Left: the amplitude response of probe and oscilloscope (not to scale). The bandwidth (BW) is the frequency at which a sine wave is shown at 70.7 % of its true amplitude; the error there is up to 30 %, while below BW/5 it is less than 2 %. Right: the same 2 ns edge on two systems. A 500 MHz system (its own rise time is 0.7 ns) shows 2.12 ns, a 100 MHz system (3.5 ns) shows 4.03 ns: on the slow system the edge on the screen is the edge of the system, not of the signal.',
    brP100: '100 %',
    brP707: '70.7 %',
    brSafe: 'error < 2 %',
    brErr: '30 % error',
    brP10: '10 %',
    brP90: '90 %',
    brFast: '500 MHz: 2.12 ns',
    brSlow: '100 MHz: 4.03 ns',
    glCap: 'The same edge and the same probe with two ground connections (waveforms not to scale). Left: the 15 cm ground lead forms a large loop with the probe tip and the board; the inductance of the loop resonates in series with the 11 pF input capacitance of the probe, and the edge rings at about 140 MHz (the Tektronix example; the 117 nH are calculated back from that frequency). Right: the ground spring touches the ground right next to the measured point; the loop shrinks, the resonance moves above the frequency content of the edge, and what is left on the screen is the edge itself.',
    glLong: 'Long ground lead',
    glSpring: 'Ground spring',
    glProbe: 'probe',
    glLead: 'ground lead, 15 cm',
    glLoop: 'loop',
    glSmall: 'small loop',
    glRing: '✗ rings at 140 MHz',
    glClean: '✓ the edge itself',
    csCap: 'The path of the ground clip. The reference of the oscilloscope (BNC shells, chassis) is tied to protective earth (PE) through its mains cord; the board is tied to the same earth through its supply. To see the voltage across R the tip was put on Y and the clip on X: the red path connects X through the clip, the shield of the probe cable, the oscilloscope and protective earth to the negative terminal of the supply. The supply is shorted, and the thin ground lead carries the current. The clip goes to ground only; the voltage across R is measured with a differential probe.',
    csBoard: 'Board',
    csV: '5 V',
    csLoad: 'load',
    csScope: 'Oscilloscope',
    csRef: 'reference = chassis',
    csClip: 'ground clip',
    csTip: 'tip',
    csProbe: 'probe',
    csCord: 'mains cord',
    csSupply: 'earthed supply',
    csPe: 'protective earth (PE)',
    csShort: '✗ path of the short',
  },
};

// Plain numbers with one decimal for hand-written path data.
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Figure 1: amplitude response with the −3 dB point; one edge seen through a fast and a slow system
// ---------------------------------------------------------------------------

function bwRise(lang) {
  const s = S[lang] ?? S.en;
  // Left: response against frequency on linear axes, 100 px = BW, 100 px = full amplitude.
  // The shape is a Gaussian that passes through 70.7 % at BW; the picture is not to scale.
  const x0 = 46;
  const y0 = 150;
  const X = (fr) => x0 + 100 * fr;
  const Y = (a) => y0 - 100 * a;
  const g = (fr) => Math.exp(-0.3466 * fr * fr);
  const curve = [];
  for (let i = 0; i <= 30; i++) curve.push([X(i * 0.05), Y(g(i * 0.05))]);
  let b = axes(x0, y0, 154, 110, { xLabel: 'f' })
    + rect(x0, Y(1), 20, 100, 'zone-ok')
    + path(`M${x0},${Y(1)}H${x0 + 150}M${x0},${r1(Y(g(1)))}H${X(1)}V${y0}`, 'ext')
    + wave(curve) + node(X(1), Y(g(1)))
    + text(x0 - 4, Y(1) + 4, s.brP100, { anchor: 'end' }) + text(x0 - 4, Y(g(1)) + 4, s.brP707, { anchor: 'end' })
    + text(x0 + 4, 42, s.brSafe, { cls: 'okt', anchor: 'start' })
    + text(X(1) + 6, 64, '−3 dB', { cls: 'badt', anchor: 'start' }) + text(X(1) + 6, 77, s.brErr, { cls: 'badt', anchor: 'start' })
    + text(X(0.2), y0 + 13, 'BW/5') + text(X(1), y0 + 13, 'BW');
  // Right: a 2 ns edge shown by a 500 MHz and by a 100 MHz system (12 px per ns, the 10 % points aligned).
  const rx0 = 256;
  const lo = 140;
  const hi = 60;
  const edge = (xc, sc) => {
    const pts = [];
    for (let x = rx0; x <= rx0 + 150; x += 2) pts.push([x, lo - (lo - hi) / (1 + Math.exp(-(x - xc) / sc))]);
    return pts;
  };
  b += axes(rx0, y0, 154, 110, { xLabel: 't' })
    + path(`M${rx0},132H${rx0 + 150}M${rx0},68H${rx0 + 150}`, 'ext')
    + text(rx0 - 4, 136, s.brP10, { anchor: 'end' }) + text(rx0 - 4, 72, s.brP90, { anchor: 'end' })
    + wave(edge(314.2, 11), 'wave2') + wave(edge(302.7, 5.79))
    + wave([[262, 12], [284, 12]]) + text(290, 16, s.brFast, { anchor: 'start' })
    + wave([[262, 28], [284, 28]], 'wave2') + text(290, 32, s.brSlow, { anchor: 'start' });
  return figureFrom(420, 170, s.brCap, b);
}

// ---------------------------------------------------------------------------
// Figure 2: the same probe with a long ground lead and with a ground spring, and what each shows
// ---------------------------------------------------------------------------

/** One panel, 204 wide, drawn at the offset ox. */
function leadPanel(s, ox, spring) {
  const P = (pts) => pts.map(([x, y]) => [ox + x, y]);
  // The board in side view: substrate, the pad of the test point and the ground copper.
  let b = text(ox + 102, 14, spring ? s.glSpring : s.glLong, { cls: 'title' })
    + rect(ox + 14, 96, 176, 6, 'diel')
    + rect(ox + 52, 92, 16, 4, 'cu') + rect(ox + (spring ? 74 : 80), 92, spring ? 116 : 110, 4, 'cu')
    + text(ox + 181, 88, 'GND', { size: 10 });
  // The loop between the tip and the ground connection.
  b += spring
    ? polygon(P([[60, 72], [70, 72], [78, 92], [60, 92]]), 'zone-ok')
    : polygon(P([[70, 40], [150, 40], [150, 92], [60, 92], [60, 72], [70, 72]]), 'zone-bad');
  // The probe: body and tip on the test point.
  b += rect(ox + 50, 26, 20, 46, 'comp', ' rx="3"') + path(`M${ox + 60},72V92`, 'wire')
    + text(ox + 44, 48, s.glProbe, { anchor: 'end' }) + text(ox + 44, 62, '11 pF', { cls: 'val', anchor: 'end' });
  b += spring
    ? wave(P([[70, 66], [77, 69], [70, 73], [78, 77], [71, 81], [79, 85], [78, 92]]), 'wire good')
      + text(ox + 90, 80, s.glSmall, { cls: 'okt', anchor: 'start' })
    : path(`M${ox + 70},40H${ox + 150}V92`, 'wire bad')
      + text(ox + 76, 34, s.glLead, { cls: 'badt', anchor: 'start' })
      + text(ox + 110, 64, s.glLoop) + text(ox + 110, 78, '≈ 117 nH', { cls: 'val' });
  // What the screen shows: the edge, with or without the ringing of the lead.
  const lo = 176;
  const hi = 144;
  const te = 60;
  const pts = [[30, lo], [te, lo]];
  if (spring) pts.push([te + 4, hi]);
  else for (let t = 1; t <= 70; t++) pts.push([te + t, lo - (lo - hi) * (1 - Math.exp(-t / 10) * Math.cos((2 * Math.PI * t) / 16))]);
  pts.push([190, hi]);
  b += axes(ox + 30, 182, 164, 60, { xLabel: 't' }) + wave(P(pts), spring ? 'wave good' : 'wave bad')
    + text(ox + 196, 166, spring ? s.glClean : s.glRing, { cls: spring ? 'okt' : 'badt', anchor: 'end' });
  return b;
}

function groundLead(lang) {
  const s = S[lang] ?? S.en;
  return figureFrom(420, 200, s.glCap, leadPanel(s, 2, false) + path('M210,22V194', 'ext') + leadPanel(s, 212, true));
}

// ---------------------------------------------------------------------------
// Figure 3: the ground clip on a node that is not ground, and the path that closes through protective earth
// ---------------------------------------------------------------------------

function clipShort(lang) {
  const s = S[lang] ?? S.en;
  // The board: supply, R between the nodes X and Y, the load; the supply is earthed.
  let b = rect(10, 28, 170, 104, 'ext', ' rx="4"') + text(16, 40, s.csBoard, { anchor: 'start' })
    + twoTerm('V', 44, 56, 44, 116, { name: s.csV })
    + twoTerm('R', 66, 56, 134, 56, { name: 'R' })
    + twoTerm('R', 134, 56, 134, 116, { name: s.csLoad })
    + wire([90, 116], [134, 116])
    + text(60, 49, 'X', { cls: 'name', anchor: 'end' }) + text(141, 50, 'Y', { cls: 'name', anchor: 'start' });
  // The oscilloscope with its mains cord, the probe with its tip on Y.
  b += block(284, 40, 130, 48, s.csScope, s.csRef)
    + rect(214, 56, 40, 16, 'comp', ' rx="3"') + text(234, 86, s.csProbe)
    + wire([214, 64], [137, 56.5]) + text(190, 54, s.csTip)
    + ground(220, 170) + text(236, 186, s.csPe, { anchor: 'start' })
    + text(343, 134, s.csCord, { anchor: 'end' }) + text(96, 150, s.csSupply, { anchor: 'start' });
  // The short: supply plus, X, clip lead, cable shield, chassis, mains cord, protective earth, supply minus.
  b += path('M44,56H66V22H234V56M254,64H284M349,88V170H90V116H44', 'wire bad')
    + node(66, 56) + node(134, 56) + node(90, 116) + node(90, 170) + node(349, 170)
    + text(150, 17, s.csClip, { cls: 'badt' }) + text(186, 112, s.csShort, { cls: 'badt', anchor: 'start' });
  return figureFrom(420, 196, s.csCap, b);
}

export default {
  figures: { 'bw-rise': bwRise, 'ground-lead': groundLead, 'clip-short': clipShort },
  body: {
    tr: `
## Neden önemli?

Ölçü aleti, ölçtüğü devrenin bir parçası olur: prob düğüme direnç ve kapasitans ekler, toprak ucu bir döngü kurar, osiloskop yüksek frekansları zayıflatır. Ekrandaki dalga şekli bu yüzden sinyalin kendisi değil, **sinyal ile ölçümün eklediklerinin toplamıdır**. İkisini ayıramayan, olmayan bir sorunu günlerce arar ya da gerçek sorunu görmez. Dört klasik yanılgı:

- **"Saat hattı çınlıyor":** çınlayan çoğu zaman probun toprak ucudur.
- **"Hatta 100 mV gürültü var":** çoğu, toprak ucunun kurduğu döngünün çevreden topladığıdır.
- **"Kenar yavaş":** yavaş olan sinyal değil, prob ile osiloskoptur.
- **"Klipsi taktım, kart kapandı":** toprak klipsi toprak olmayan bir düğüme takılmıştır.

> [!NOTE] Devre değerleri ve ekrandaki okumalar (3,3 V’luk bir hat, 2 ns’lik bir kenar, senaryodaki milivoltlar) örnek değerlerdir. Kurallar ve ölçülmüş örnekler Tektronix’in "XYZs of Oscilloscopes" ve "ABCs of Probes" kitapçıklarından, yüzer ölçümler üzerine uygulama notundan, Analog Devices AN-1144’ten ve Fluke’un multimetre doğruluğu yazısındandır; kendi aletinizin kılavuzu önce gelir.

## Bant genişliği ve yükselme süresi

**Bant genişliği**, bir sinüsün ekranda gerçek genliğinin %70,7’sine (−3 dB) indiği frekanstır: sistem, anma bant genişliğinde %30’a varan genlik hatası yapar. Sınır bu yüzden ölçülen frekansın epey üzerinde olmalıdır:

- **Genlik için:** bant genişliği sinyaldeki en yüksek frekans bileşeninin en az 5 katıysa hata ±%2’nin altında kalır (beş kat kuralı); %3 için 3–5 kat istenir: 100 MHz’lik bir osiloskop %3 doğrulukla ancak 30 MHz’e kadar ölçer.
- **Kenarlar için:** dijital sinyalde belirleyici olan saat frekansı değil, yükselme süresidir. Sistem (prob ve osiloskop birlikte) ölçülen kenardan 3–5 kat hızlı olmalıdır.

Bant genişliği ile yükselme süresini ilk satır birbirine çevirir (0,35 katsayısı 1 GHz’in altındaki osiloskoplar içindir; üzerinde 0,40–0,45 olur). İkinci satır sürelerin nasıl birleştiğini verir: kareleri toplanır. Kitapçık, prob ile osiloskop için bu bağıntıyı aktif problarda verir; pasif problarda ilişki daha karmaşıktır ve üreticiler bant genişliğini, önerdikleri prob ve osiloskop çifti için prob ucunda verir.

\`\`\`
t_r ≈ 0,35 / BW                      t_r (ns) ≈ 350 / BW (MHz)
t_ölçülen ≈ √(t_sinyal² + t_sistem²)       t_sistem² ≈ t_prob² + t_osiloskop²
\`\`\`

2 ns’lik bir kenarın bant genişliği 0,35 / 2 ns = **175 MHz**’dir; 100 MHz’lik bir sistemin kendi yükselme süresi 350 / 100 = **3,5 ns**’dir. [[calc:signal?tr=2&tr_u=ns&L=&L_u=mm|2 ns’lik kenar: 175 MHz]] [[calc:signal?tr=3.5&tr_u=ns&L=&L_u=mm|100 MHz’lik sistem: 3,5 ns]]

- **100 MHz’lik sistemde** bu kenar √(2² + 3,5²) = √16,25 = **4,03 ns** okunur: gerçeğin iki katı.
- **500 MHz’lik sistemde** (350 / 500 = 0,7 ns) √(2² + 0,7²) = √4,49 = **2,12 ns** okunur: %6 fazla. Genel olarak sistem kenardan 5 kat hızlıysa hata √(1 + 1/25) = 1,02, yani %2; 3 kat hızlıysa √(1 + 1/9) = 1,054, yani %5,4’tür.

[[fig:bw-rise]]

**En yavaş halka belirler.** Tektronix’in ölçümünde aynı darbe, aynı 400 MHz’lik osiloskopta eşlenmiş 400 MHz’lik 10X probla 4,63 ns, 100 MHz’lik 10X probla 5,97 ns (yaklaşık %30 fazla), 10 MHz’lik 1X probla 27 ns okunmuş. Probun bant genişliği osiloskobunkine eşit ya da ondan büyük olmalıdır.

## Örnekleme hızı ve kayıt uzunluğu

Sayısal osiloskop dalgayı noktalar halinde saklar ve aralarını kendisi doldurur (ara değerleme, interpolation). İki sayı belirleyicidir: saniyede alınan nokta sayısı (**örnekleme hızı**) ve bir dalga şeklini oluşturan nokta sayısı (**kayıt uzunluğu**).

- **İki kat yetmez.** Nyquist teoremi en yüksek frekans bileşeninin en az iki katını ister, ama sonsuz uzun bir kayıt ve sürekli bir sinyal varsayar. Dalga şeklini doğru kurmak için sin(x)/x ara değerlemesiyle en az **2,5 kat**, doğrusal ara değerlemeyle en az **10 kat** gerekir.
- **Bellek sınırlıdır:** yakalanan süre = kayıt uzunluğu / örnekleme hızı. Örnek: 10 000 noktalık bir kayıt 1 GS/s’de 10 000 / 1 GS/s = 10 µs tutar.
- **Zaman tabanı uzayınca hız düşer.** Aynı 10 000 noktayla 100 ms’lik bir pencereye bakarsanız hız 10 000 / 100 ms = 100 kS/s’ye iner; ön paneldeki "1 GS/s" artık geçerli değildir. 2,5 kat kuralıyla bu ayar en çok 100 kS/s / 2,5 = 40 kHz’i doğru gösterir.
- **Sonuç:** daha hızlı bir sinyal, olduğundan yavaş, başka bir dalga gibi görünür (**örtüşme, aliasing**); iki örnek arasına düşen dar bir darbe ise hiç görünmez. **Tepe algılama (peak detect)** her aralığın en küçük ve en büyük değerini saklar: dar darbeler yavaş zaman tabanında da yakalanır.

## Prob devreyi yükler

Prob, dokunduğu düğümden toprağa bir direnç ve bir kapasitans bağlar. Kaynak empedansı düşükse (bir regülatör çıkışı, güçlü bir sürücü) fark edilmez; yüksekse ölçtüğünüz, prob takılı devredir.

**Dirençle yükleme.** 1X prob tipik olarak 1 MΩ, 10X prob 10 MΩ’dur. 3 V’u ikiye bölen 2 × 1 MΩ’luk bir bölücünün (pil ölçüm bölücüsü gibi) çıkış direnci 500 kΩ’dur: yüksüz 1,5 V olan çıkış 10 MΩ’luk probla **1,429 V** (−%4,76), 1 MΩ’luk probla **1 V** (−%33,3) okunur. [[calc:divider?mode=analyse&vin=3&vin_u=V&r1=1M&r1_u=ohm&r2=1M&r2_u=ohm&rl=10M&rl_u=ohm|10X prob: 10 MΩ]] [[calc:divider?mode=analyse&vin=3&vin_u=V&r1=1M&r1_u=ohm&r2=1M&r2_u=ohm&rl=1M&rl_u=ohm|1X prob: 1 MΩ]]

**Kapasitansla yükleme** çoğu zaman daha önemlidir, çünkü frekansla büyür. 11 pF’lık bir probun reaktansı 50 MHz’te yalnızca **289,4 Ω**’dur: "10 MΩ’luk prob" o frekansta birkaç yüz ohmluk bir yüktür. Kenarı da yavaşlatır: 50 Ω’luk kaynak ve 20 pF’lık yükle yükselme süresi 2,2 · 50 Ω · 20 pF = **2,2 ns**’dir; prob 11 pF ekleyince (31 pF) **3,4 ns** olur (hesaplayıcıda 2,197 ns ve 3,406 ns). [[calc:rc?mode=x&xF=50M&xF_u=Hz&xL=&xL_u=H&xC=11p&xC_u=farad|11 pF’ın 50 MHz’teki reaktansı]] [[calc:rc?mode=rc&rcR=50&rcR_u=ohm&rcC=20p&rcC_u=farad|50 Ω ve 20 pF]] [[calc:rc?mode=rc&rcR=50&rcR_u=ohm&rcC=31p&rcC_u=farad|Prob takılı: 31 pF]]

| Prob | Giriş direnci | Giriş kapasitansı | Uygun olduğu yer |
|---|---|---|---|
| 1X pasif | 1 MΩ | 100 pF | milivoltluk, yavaş sinyaller (kitapçıktaki 1X örneği: 10 MHz) |
| 10X pasif | 10 MΩ | 8–13 pF | genel kullanım: daha az yükleme, daha yüksek gerilim aralığı |
| Aktif | 1 MΩ | 1 pF ya da daha az | hızlı kenarlar, kapasitansın yük olduğu düğümler |

Değerler "ABCs of Probes" kitapçığındaki örnek problara aittir. **1X ne zaman doğru seçimdir?** Sinyal küçükken: 10X prob sinyali ona böler ve osiloskobun gürültü tabanına iter. Kitapçığın örneğinde (1 mV/div – 10 V/div’lik osiloskop, ekranda en az dört bölme) 1X prob 4 mV–40 V, 10X prob 40 mV–400 V aralığını kapsar.

## Kompanzasyon

10X prob, osiloskobun 1 MΩ’luk girişiyle birlikte bir bölücüdür; prob ucundan 10 MΩ görünür. Her kanalın giriş kapasitansı biraz farklıdır; probun **kompanzasyon ağı** probu takıldığı kanala uydurur. Uymazsa bölme oranı alçak ve yüksek frekansta aynı olmaz: düz bir kare dalga ekranda bozuk görünür.

1. Probu kanala takın; ucunu osiloskobun prob kompanzasyon çıkışına dokundurun.
2. Probun ayarını, kare dalganın tepeleri düzleşene kadar çevirin: **aşma varsa** prob fazla, **köşeler yuvarlaksa** eksik kompanze edilmiştir.

Ayarı probu bir kanala her taktığınızda yapın, sık sık denetleyin ve uç adaptörü değişince yineleyin. Ayarsız prob en çok yükselme ve düşme sürelerinde yanıltır.

## Toprak ucu neden çınlar?

Prob, ucu ile kendi toprağı arasındaki gerilimi ölçer. Toprak ucunun endüktansı ile probun giriş kapasitansı bir **seri rezonans devresi** kurar; hızlı bir kenar bu devreye vurunca çınlar. Uç uzadıkça endüktans artar ve çınlama frekansı düşer.

Tektronix’in örneği: 11 pF’lık pasif prob 6 inçlik (yaklaşık 15 cm) toprak ucuyla 140 MHz dolayında çınlar. Bu frekansı veren endüktans geriye doğru hesaplanabilir (ölçülmüş bir değer değildir): L = 1 / ((2π · 140 MHz)² · 11 pF) ≈ 117 nH. Hesaplayıcı bu değerlerle **140,3 MHz** bulur; devreyi kaynağın direnci sönümler: 50 Ω (örnek) ile Q = 2,063, yani belirgin bir çınlama. [[calc:rc?mode=lc&lcL=117n&lcL_u=H&lcC=11p&lcC_u=farad&lcR=50&lcR_u=ohm|117 nH ve 11 pF: 140,3 MHz]] [[calc:rc?mode=lc&lcL=11.7n&lcL_u=H&lcC=11p&lcC_u=farad&lcR=50&lcR_u=ohm|Onda bir endüktans: 443,6 MHz]]

- **Kısa dönüş yolu çınlamayı yukarı taşır.** Frekans 1/√L ile değişir: endüktans onda birine inerse (örnek: 11,7 nH) rezonans √10 katına, **443,6 MHz**’e çıkar; aynı 50 Ω ile Q 0,6523’e düşer. 2 ns’lik kenarın bant genişliği 175 MHz’di: 140 MHz’lik rezonans bunun içindedir ve uyarılır, 443,6 MHz’lik dışında kalır.
- **Osiloskop gizleyebilir; kısa bir tel bile sayılır:** 140 MHz’lik çınlamayı 100 MHz’lik bir osiloskop göstermeyebilir, 200 MHz’lik gösterir. Test noktasına lehimlenen 2 inçlik (yaklaşık 5 cm) bir tel bile ölçülen yükselme süresini 4,74 ns’den 5,67 ns’ye çıkarmış.

[[fig:ground-lead]]

**Çınlama devrenin mi, probun mu?** Üç test:

1. **Toprak ucunu kısaltın.** Çınlamanın frekansı değişiyorsa kaynağı toprak ucudur.
2. **Prob kablosunu oynatın ya da üzerine elinizi koyun.** Bozulmalar değişiyorsa prob topraklamasından geliyordur.
3. **Ucu kendi toprak klipsine kısa devre edip devrenin toprağına tutun.** Ekranda kalan, toprak ucunun **tek sarımlı bir anten** gibi yakınındaki hızlı sinyallerden topladığıdır.

**Pratikte:** toprak yolu olabildiğince kısa olsun. Toprak ucu yerine **toprak yayı**, toprağı uçta olan adaptörler ya da karta takılan prob adaptörü kullanın; yetmiyorsa aktif prob (1 pF ya da daha az). Kartta ölçülecek her noktanın yanında bir toprak padi bırakın ([[lesson:schematic-review|şematik inceleme]]); çınlamanın devreden geldiği durum [[lesson:signal-integrity|sinyal bütünlüğü]] dersindedir.

## Güç hattındaki dalgalanmayı ölçmek

Anahtarlamalı bir regülatörün çıkışında iki ayrı şey vardır (Analog Devices AN-1144). **Dalgalanma (ripple)**, anahtarlama frekansındaki AC kalıntıdır. **Anahtarlama geçişleri**, anahtarlama anlarındaki yüksek frekanslı salınımlardır; ölçülen genlikleri ölçüm düzeneğine çok bağlıdır. Prob ucu ile uzun toprak ucunun kurduğu döngü endüktans ekler ve geçişleri olduğundan büyük gösterir: nottaki ilk ölçümün büyük iğneleri parçanın değil, ölçümün ürünüdür. Yöntemler, kötüden iyiye:

1. Standart prob ve uzun toprak ucu.
2. Toprak ucu çıkarılmış prob: uç sinyale, probun metal gövdesi toprağa değer.
3. Aynı düzen, doğrudan **çıkış kondansatörünün uçlarında** ([[lesson:power-layout|güç kaynağı yerleşimi]] dersi bunun için test noktası bırakır).
4. En iyisi: çıkış kondansatörünün uçlarına çok kısa bacaklarla lehimlenmiş 50 Ω’luk koaksiyel kablo; bir DC engelleme kondansatöründen geçip osiloskobun 50 Ω’luk girişine gider.

- **10X prob önerilmez:** 3,9 mV’luk bir dalgalanma osiloskoba 3,9 / 10 = 0,39 mV olarak varır ve gürültü tabanına yaklaşır. 1X pasif prob ya da 50 Ω’luk kablo kullanın.
- **AC kuplaj ve 20 MHz bant sınırı:** AC kuplaj DC bileşeni keser; 3,3 V’un üzerindeki milivoltlara küçük bir V/div kademesiyle bakabilirsiniz. Bant sınırı yüksek frekanslı kısmı atar; geriye dalgalanmanın kendisi kalır. Aynı ayar geçişleri gizler: onlara geniş bantla (notta 500 MHz) ayrıca bakın.

Notun örneği (ADP2114 buck; 5 V’tan 1,8 V, 620 kHz, 2,2 µH, 69 µF ve 1,5 mΩ ESR): bobin akımı dalgalanması 0,85 A, hesaplanan çıkış dalgalanması tepeden tepeye 3,76 mV, ölçülen 3,9 mV. Doğru ölçüm hesabı tutar; tutmuyorsa önce ölçümden şüphelenin. Hattın ne kadar dalgalanmaya izin verdiği [[lesson:pdn|güç dağıtımı ve dekuplaj]] dersindedir.

## Toprak klipsi ve güvenlik

Tezgâh osiloskoplarının çoğunda sinyal referansı (BNC gövdeleri, kasa) şebeke kablosu üzerinden **koruma toprağına** bağlıdır ve bütün kanallar için ortaktır. Toprak klipsi yüzer bir uç değil, prizdeki toprağın kendisidir.

- **Toprak potansiyelinde olmayan bir noktaya takılan klips o noktayı toprağa kısa devre eder.** Kart da kaynağı ya da bir kablosu üzerinden toprağa bağlıysa akım klipsten ve osiloskoptan geçerek döner; toprak ucunu ısıtabilir, hatta sigorta gibi koparabilir. İki kanalın klipsleri de aynı düğümdür: farklı potansiyellere takılırlarsa o iki nokta osiloskop üzerinden birleşir.
- **Osiloskobu "yüzdürmek" çözüm değildir.** Koruma toprağı devre dışı bırakılırsa kasa, tehlikeli hatta öldürücü olabilen bir potansiyelde kalır; kasanın toprağa göre kapasitansı da ölçüme çınlama ekler.

[[fig:clip-short]]

> [!WARN] Üç telli şebeke bağlantısının koruma toprağını hiçbir zaman devre dışı bırakmayın. Toprağa göre yüzen bir gerilimi diferansiyel prob ya da prob yalıtıcısıyla ölçün. Probu önce osiloskoba, sonra devreye bağlayın.

- **Diferansiyel prob:** iki girişi de toprak değildir; aralarındaki farkı ölçer. Doğru alet budur. Örnek: 5 V’luk hatta yüksek taraftaki 50 mΩ’luk şönt 1 A’de 50 mV düşürür; iki ucu da 5 V dolayındadır ve klips hiçbirine takılamaz ([[calc:shunt?sizing=vs&place=high&imax=1&imax_u=A&vsfs=50&vsfs_u=mV&vbus=5&vbus_u=V|şönt hesaplayıcısında]]).
- **İki kanal, A − B:** klipsler toprakta, uçlar iki düğümde. En az tercih edilecek yoldur: iki yolun gecikmeleri farklıdır ve yüksek frekansta ortak mod bastırması zayıftır.
- **Pilli osiloskop:** giriş referansları ortaksa aynı anda tek bir yüzer ölçüme, o da 30 V RMS’ye kadar izin verir; kanalların referansları yine birbirine bağlıdır.

**Toprak döngüsü.** Klips doğru yere, topraklı bir devrenin toprağına takılınca da bir döngü kapanır: osiloskop ile devre farklı noktalardan topraklıdır ve probun ekranından akım akar. Osiloskop girişindeki "toprak" devreninkinden mikrovoltlardan yüzlerce milivolta kadar farklı olabilir; ekranda şebeke frekanslı gürültü ya da iğneler olarak görünür ve sinyal küçüldükçe ağırlığı artar. İkisini aynı priz hattından besleyin, prob kablolarını güç kablolarından uzak tutun ([[lesson:grounding-emc|topraklama ve dönüş yolu]]).

## Tetikleme ve edinim modları

**Tetikleme**, yinelenen bir dalgayı ekranda sabitler ve bir kez olan olayı yakalar (tek seferlik yakalama). Kenar tetiklemesinin yanında, seyrek bir hatayı yakalamak için süreyle koşullanan tetiklemeler vardır: darbe genişliği (pulse width) ve çok dar darbe (glitch). Noktaların nasıl saklanacağını edinim modu belirler:

| Edinim modu | Ne yapar? | Ne işe yarar? |
|---|---|---|
| Örnekleme (sample) | her aralıkta bir nokta saklar | genel kullanım |
| Tepe algılama (peak detect) | her aralığın en küçük ve en büyük değerini saklar | yavaş zaman tabanında dar darbeler |
| Yüksek çözünürlük (hi-res) | bir aralıktaki örneklerin ortalamasını alır | daha az gürültü, daha çok çözünürlük; tek seferlik yakalamada da çalışır |
| Zarf (envelope) | birçok yakalamanın en küçük ve en büyük değerlerini gösterir | sinyalin zamanla ne kadar oynadığı |
| Ortalama (average) | art arda yakalamaların ortalamasını alır | bant genişliğini yitirmeden daha az gürültü; yalnızca yinelenen sinyalde |

Gürültüyü azaltan her ayar bir şeyi de gizler: ortalama, yinelenmeyen olayları siler; bant sınırı sinyalin yüksek frekanslı içeriğini de atar; AC kuplaj DC seviyeyi göstermez.

## Multimetre: doğruluk ve çözünürlük

Multimetrenin doğruluğu **±(okumanın yüzdesi + sayım)** olarak verilir; sayım (count), ekranın son hanesindeki bir adımdır. Fluke’un örneği: 100,0 V’luk okuma ±%2 ile 98,0–102,0 V arasındadır; ±(%2 + 2) ile son hanenin iki adımı (0,2 V) eklenir: 97,8–102,2 V.

- **Kendi örneğimiz:** 3,300 V okuyan ve doğruluğu ±(%0,5 + 2) verilen bir alet (örnek değerler): 3,300 V · 0,005 = 16,5 mV, artı 2 · 1 mV: ±18,5 mV. Gerçek değer 3,2815 V ile 3,3185 V arasındadır.
- **Çözünürlük kademeye bağlıdır:** 1999 sayımlı bir alet 200 V ve üzerinde voltun onda birini gösteremez. Okumayı içine alan en düşük kademe en iyi çözünürlüğü verir.
- **Multimetre de devreyi etkiler:** gerilim ölçerken yüksek dirençli bir düğümü yükler (yukarıdaki bölücü hesabı aynen geçerlidir; giriş direncini aletin kılavuzundan okuyun); akım ölçerken devreye seri girer: yük gerilimi (burden voltage) ve mikroamper ölçmek [[lesson:low-power|pilli ve düşük güçlü tasarım]] dersindedir.

## Senaryo: gürültülü hat, çınlayan saat

Yeni bir kartta 3,3 V’luk hat 10X prob ve uzun toprak ucuyla ölçülüyor: ekranda tepeden tepeye 120 mV’luk "gürültü" var; saat hattının kenarları da çınlıyor. Prob ve osiloskop 100 MHz’lik. Bütün okumalar örnek değerlerdir.

1. **Ucu klipse kısa devre edip toprağa tutun.** Ekranda hâlâ 70 mV var: sinyal yokken görünen bu kısmı toprak ucunun döngüsü topluyor.
2. **Toprak yayıyla, doğrudan çıkış kondansatöründe ölçün.** Okuma 30 mV’a iner; kalanlar anahtarlama anlarındaki iğnelerdir.
3. **1X prob, AC kuplaj, 20 MHz bant sınırı.** İğneler kaybolur; geriye anahtarlama frekansında tepeden tepeye 6 mV kalır: dalgalanmanın kendisi. Hesap 5 mV diyordu.
4. **Saatte toprak ucunu yayla değiştirin.** Çınlama neredeyse kaybolur: toprak ucundan geliyordu.
5. **Kenarı sistemle karşılaştırın.** Ekranda 3,8 ns okunuyor; sistemin kendi süresi 3,5 ns. Gerçek kenar kabaca √(3,8² − 3,5²) = √2,19 ≈ 1,5 ns’dir; bant genişliği 0,35 / 1,5 ns ≈ 233 MHz eder: bu sistem o kenarı ölçemez.

Gerçek olan 6 mV’luk dalgalanma ve onlarca milivoltluk geçişlerdi; 120 mV’un çoğunu ve saatteki çınlamayı ölçüm eklemişti. Kartta hiçbir şey değişmedi.

## Sık yapılan hatalar

- Ekranda görüleni sinyalin kendisi saymak; ölçümün ne eklediğini sormamak.
- Her şeyi uzun toprak ucuyla ölçmek; toprak yayını kutusunda bırakmak.
- Dalgalanmayı 10X probla ve tam bant genişliğiyle ölçüp iğneleri dalgalanma sanmak; ya da 20 MHz sınırını açık unutup geçişleri hiç görmemek.
- Yükselme süresini, kendi yükselme süresi ona yakın bir sistemle ölçmek; uzun bir zaman tabanında örnekleme hızının düştüğünü fark etmemek.
- Probu kompanze etmemek; yüksek dirençli bir düğümü probun ya da multimetrenin giriş direncini düşünmeden ölçmek.
- Toprak klipsini toprak olmayan bir düğüme takmak; osiloskobun koruma toprağını devre dışı bırakmak.

> [!QUIZ] 200 MHz’lik bir prob ve osiloskopla 1 ns’lik bir kenarı ölçüyorsunuz. Ekranda yaklaşık ne okursunuz; doğru ölçmek için nasıl bir sistem gerekir?
> Sistemin süresi 350 / 200 = 1,75 ns’dir. Okunan √(1² + 1,75²) = √4,06 ≈ 2,0 ns olur: gerçeğin iki katı. Kenardan 3–5 kat hızlı bir sistem gerekir: 0,33–0,2 ns, yani 0,35 / 0,33 ns ≈ 1 GHz ve üzeri.

> [!QUIZ] Kayıt uzunluğu 10 000 nokta olan bir osiloskopta 1 saniyelik bir pencereye bakıyorsunuz. Örnekleme hızı ne olur; 50 kHz’lik bir sinüs doğru görünür mü?
> 10 000 / 1 s = 10 kS/s. 50 kHz için sin(x)/x ara değerlemesiyle en az 2,5 · 50 kHz = 125 kS/s gerekir: görünmez; ekrandaki, örtüşmenin ürettiği daha yavaş bir dalgadır. Bu kayıt uzunluğuyla pencere en çok 10 000 / 125 kS/s = 80 ms olabilir.

> [!QUIZ] Kaynak direnci 100 kΩ olan bir düğümü 10X probla (10 MΩ, 11 pF) ölçüyorsunuz. DC’de hata ne kadardır; bu düğümde bir kenar en hızlı ne kadar olabilir?
> DC’de 10 MΩ / (10 MΩ + 100 kΩ) = 0,990: okuma %1 düşüktür. Kenarı kapasitans belirler: 2,2 · 100 kΩ · 11 pF = 2,4 µs. Prob takılıyken bu düğümde daha hızlı bir kenar olamaz; yavaşlayan osiloskop değil, devrenin kendisidir.

> [!QUIZ] Bir saat hattında 140 MHz dolayında çınlama görüyorsunuz; prob 11 pF’lık, toprak ucu 15 cm. Gerçek mi? Toprak yolunun endüktansı yarıya inerse ne beklersiniz?
> 11 pF ile 15 cm’lik toprak ucu tam da bu frekansta çınlar: büyük olasılıkla probdandır. Endüktans yarıya inerse frekans √2 katına çıkar: 140 MHz · 1,41 ≈ 198 MHz. Frekans toprak ucuyla birlikte değişiyorsa çınlama ölçümündür; değişmiyorsa devrenindir.

> [!QUIZ] Topraklı bir kaynaktan beslenen kartta, 12 V’luk hattaki yüksek taraf şöntünün gerilimini görmek için klipsi şöntün bir ucuna, prob ucunu öbür ucuna taktınız. Ne olur; doğrusu nedir?
> Klips koruma toprağıdır: şöntün o ucu, yani 12 V’luk hat, klips ve osiloskop üzerinden toprağa kısa devre olur ve akım ince toprak ucundan akar. Doğrusu diferansiyel probdur; yoksa klipsleri toprakta bırakıp iki kanalla A − B, sınırlarını bilerek.

## Kontrol listesi

- Prob ve osiloskop birlikte, ölçülen kenardan 3–5 kat hızlı; örnekleme hızı, kullanılan zaman tabanında en yüksek frekans bileşeninin en az 2,5 katı.
- Prob, takıldığı kanalda kompanze edildi; hızlı sinyaller ve besleme hatları toprak yayıyla, ölçülen noktanın yanındaki topraktan ölçüldü.
- Dalgalanma: 1X prob ya da 50 Ω’luk kablo, çıkış kondansatöründe, 20 MHz sınırıyla; geçişler geniş bantla ayrıca.
- Şüpheli çınlama ve gürültü için testler yapıldı: toprak ucu kısaltıldı, uç klipse kısa devre edilip bakıldı.
- Klips yalnızca toprağa takıldı; yüzen gerilimler diferansiyel probla ölçüldü; koruma toprağı yerinde.
- Multimetre okumaları doğruluk aralığı ve giriş direnci düşünülerek yorumlandı.

## Sırada ne var?

Artık ekranda gördüğünüzün ne kadarının devreye, ne kadarının ölçüme ait olduğunu ayırabilirsiniz. Sıradaki ders bunu yeni bir kartta adım adım kullanır: [[lesson:bring-up|Kartın ilk çalıştırılması]].
`,
    en: `
## Why it matters

An instrument becomes part of the circuit it measures: the probe adds resistance and capacitance to the node, the ground lead forms a loop, the oscilloscope attenuates high frequencies. So the waveform on the screen is not the signal itself but **the signal plus whatever the measurement added**. If you cannot tell the two apart, you chase a problem that is not there for days, or miss the real one. Four classic mistakes:

- **"The clock rings":** what rings is usually the ground lead of the probe.
- **"There is 100 mV of noise on the rail":** most of it is picked up from the surroundings by the loop the ground lead forms.
- **"The edge is slow":** it is the probe and the oscilloscope that are slow, not the signal.
- **"I attached the clip and the board switched off":** the ground clip sits on a node that is not ground.

> [!NOTE] The circuit values and the readings on the screen (a 3.3 V rail, a 2 ns edge, the millivolts of the scenario) are example values. The rules and the measured examples are from the Tektronix primers "XYZs of Oscilloscopes" and "ABCs of Probes", the Tektronix application note on floating measurements, Analog Devices AN-1144 and Fluke’s article on multimeter accuracy; the manual of your own instrument takes precedence.

## Bandwidth and rise time

The **bandwidth** is the frequency at which a sine wave is shown at 70.7 % of its true amplitude (−3 dB): at its rated bandwidth a system makes an amplitude error of up to 30 %. So the limit has to lie well above the frequency you measure:

- **For amplitudes:** with a bandwidth of at least 5 times the highest frequency component of the signal the error stays below ±2 % (the five times rule); for 3 % you need 3 to 5 times: a 100 MHz oscilloscope measures to 3 % only up to 30 MHz.
- **For edges:** on a digital signal it is the rise time that counts, not the clock frequency. The system (probe and oscilloscope together) should be 3 to 5 times faster than the edge it measures.

The first line converts bandwidth and rise time into each other (the constant 0.35 is for oscilloscopes below 1 GHz; above that it is 0.40 to 0.45). The second line says how rise times combine: their squares add. For probe and oscilloscope the primer gives this relation for active probes; for passive probes it is more complex, and manufacturers give the bandwidth at the probe tip for the probe and oscilloscope pairs they recommend.

\`\`\`
t_r ≈ 0.35 / BW                      t_r (ns) ≈ 350 / BW (MHz)
t_measured ≈ √(t_signal² + t_system²)      t_system² ≈ t_probe² + t_scope²
\`\`\`

The bandwidth of a 2 ns edge is 0.35 / 2 ns = **175 MHz**; the rise time of a 100 MHz system itself is 350 / 100 = **3.5 ns**. [[calc:signal?tr=2&tr_u=ns&L=&L_u=mm|A 2 ns edge: 175 MHz]] [[calc:signal?tr=3.5&tr_u=ns&L=&L_u=mm|A 100 MHz system: 3.5 ns]]

- **On a 100 MHz system** this edge reads √(2² + 3.5²) = √16.25 = **4.03 ns**: twice the real value.
- **On a 500 MHz system** (350 / 500 = 0.7 ns) it reads √(2² + 0.7²) = √4.49 = **2.12 ns**: 6 % more. In general, with a system 5 times faster than the edge the error is √(1 + 1/25) = 1.02, that is 2 %; with 3 times it is √(1 + 1/9) = 1.054, that is 5.4 %.

[[fig:bw-rise]]

**The slowest link decides.** In a Tektronix measurement the same pulse on the same 400 MHz oscilloscope read 4.63 ns with the matched 400 MHz 10X probe, 5.97 ns with a 100 MHz 10X probe (nearly 30 % more) and 27 ns with a 10 MHz 1X probe. The bandwidth of the probe should equal or exceed that of the oscilloscope.

## Sample rate and record length

A digital oscilloscope stores the waveform as points and fills in between them itself (interpolation). Two numbers matter: the points taken per second (the **sample rate**) and the points that make up one waveform (the **record length**).

- **Twice is not enough.** The Nyquist theorem asks for at least twice the highest frequency component, but it assumes an infinitely long record and a continuous signal. For an accurate reconstruction you need at least **2.5 times** with sin(x)/x interpolation and at least **10 times** with linear interpolation.
- **Memory is limited:** time captured = record length / sample rate. Example: a record of 10 000 points at 1 GS/s holds 10 000 / 1 GS/s = 10 µs.
- **A longer time base lowers the rate.** Look at a window of 100 ms with the same 10 000 points and the rate falls to 10 000 / 100 ms = 100 kS/s; the "1 GS/s" on the front panel no longer applies. By the 2.5 times rule this setting shows at most 100 kS/s / 2.5 = 40 kHz correctly.
- **The result:** a faster signal appears as a slower, entirely different waveform (**aliasing**); a narrow pulse that falls between two samples does not appear at all. **Peak detect** keeps the minimum and the maximum of every interval: narrow pulses are caught at slow time-base settings as well.

## The probe loads the circuit

A probe connects a resistance and a capacitance from the node it touches to ground. With a low source impedance (a regulator output, a strong driver) you do not notice; with a high one, what you measure is the circuit with the probe attached.

**Resistive loading.** A 1X probe is typically 1 MΩ, a 10X probe 10 MΩ. A divider of 2 × 1 MΩ that halves 3 V (a battery-sense divider, say) has an output resistance of 500 kΩ: its output of 1.5 V unloaded reads **1.429 V** (−4.76 %) with the 10 MΩ probe and **1 V** (−33.3 %) with the 1 MΩ probe. [[calc:divider?mode=analyse&vin=3&vin_u=V&r1=1M&r1_u=ohm&r2=1M&r2_u=ohm&rl=10M&rl_u=ohm|10X probe: 10 MΩ]] [[calc:divider?mode=analyse&vin=3&vin_u=V&r1=1M&r1_u=ohm&r2=1M&r2_u=ohm&rl=1M&rl_u=ohm|1X probe: 1 MΩ]]

**Capacitive loading** usually matters more, because it grows with frequency. The reactance of an 11 pF probe at 50 MHz is only **289.4 Ω**: at that frequency the "10 MΩ probe" is a load of a few hundred ohms. It slows the edge as well: with a 50 Ω source and a 20 pF load the rise time is 2.2 · 50 Ω · 20 pF = **2.2 ns**; when the probe adds 11 pF (31 pF) it becomes **3.4 ns** (2.197 ns and 3.406 ns in the calculator). [[calc:rc?mode=x&xF=50M&xF_u=Hz&xL=&xL_u=H&xC=11p&xC_u=farad|The reactance of 11 pF at 50 MHz]] [[calc:rc?mode=rc&rcR=50&rcR_u=ohm&rcC=20p&rcC_u=farad|50 Ω and 20 pF]] [[calc:rc?mode=rc&rcR=50&rcR_u=ohm&rcC=31p&rcC_u=farad|With the probe: 31 pF]]

| Probe | Input resistance | Input capacitance | Where it fits |
|---|---|---|---|
| 1X passive | 1 MΩ | 100 pF | millivolt-level, slow signals (the primer’s 1X example: 10 MHz) |
| 10X passive | 10 MΩ | 8–13 pF | general use: less loading, a higher voltage range |
| Active | 1 MΩ | 1 pF or less | fast edges, nodes where capacitance is the load |

The values are those of the example probes in "ABCs of Probes". **When is 1X the right choice?** When the signal is small: a 10X probe divides it by ten and pushes it towards the noise floor of the oscilloscope. In the primer’s example (an oscilloscope of 1 mV/div to 10 V/div, at least four divisions on the screen) a 1X probe covers 4 mV to 40 V and a 10X probe 40 mV to 400 V.

## Compensation

A 10X probe forms a divider with the 1 MΩ input of the oscilloscope; seen from the probe tip it is 10 MΩ. The input capacitance of every channel is a little different; the **compensation network** of the probe matches the probe to the channel it is plugged into. If it does not match, the division ratio is not the same at low and at high frequencies: a flat square wave looks distorted on the screen.

1. Connect the probe to the channel and touch its tip to the probe-compensation output of the oscilloscope.
2. Turn the adjustment of the probe until the tops of the square wave are flat: **with overshoot** the probe is over-compensated, **with rounded corners** under-compensated.

Do it every time you connect a probe to a channel, check it often, and repeat it when the tip adapter changes. An uncompensated probe misleads most in rise and fall times.

## Why does the ground lead ring?

A probe measures the voltage between its tip and its own ground. The inductance of the ground lead and the input capacitance of the probe form a **series resonant circuit**; when a fast edge hits it, it rings. A longer lead means more inductance and a lower ringing frequency.

The Tektronix example: an 11 pF passive probe with a 6-inch (about 15 cm) ground lead rings at about 140 MHz. The inductance that gives this frequency can be calculated back (it is not a measured value): L = 1 / ((2π · 140 MHz)² · 11 pF) ≈ 117 nH. With these values the calculator gives **140.3 MHz**; the resistance of the source damps the circuit: with 50 Ω (an example) Q = 2.063, a clearly visible ringing. [[calc:rc?mode=lc&lcL=117n&lcL_u=H&lcC=11p&lcC_u=farad&lcR=50&lcR_u=ohm|117 nH and 11 pF: 140.3 MHz]] [[calc:rc?mode=lc&lcL=11.7n&lcL_u=H&lcC=11p&lcC_u=farad&lcR=50&lcR_u=ohm|A tenth of the inductance: 443.6 MHz]]

- **A short return path moves the ringing up.** The frequency goes with 1/√L: with a tenth of the inductance (an example: 11.7 nH) the resonance rises by √10 to **443.6 MHz**, and with the same 50 Ω Q falls to 0.6523. The bandwidth of the 2 ns edge was 175 MHz: a resonance at 140 MHz lies inside it and is excited, one at 443.6 MHz lies outside.
- **The oscilloscope can hide it, and even a short wire counts:** a 100 MHz oscilloscope may not show ringing at 140 MHz, a 200 MHz one will. Even a 2-inch (about 5 cm) wire soldered to the test point changed a measured rise time from 4.74 ns to 5.67 ns.

[[fig:ground-lead]]

**Is the ringing in the circuit or in the probe?** Three tests:

1. **Shorten the ground lead.** If the frequency of the ringing changes, the ground lead is its source.
2. **Move the probe cable or lay a hand on it.** If the aberrations change, they come from the probe grounding.
3. **Short the tip to its own ground clip and hold it at the ground of the circuit.** What is still on the screen was picked up by the ground lead, which acts as a **single-turn loop antenna** for the fast signals near it.

**In practice:** keep the ground path as short as you can. Instead of the ground lead use a **ground spring**, tip adapters with a built-in ground or a probe adapter fitted to the board; if that is not enough, an active probe (1 pF or less). Leave a ground pad next to every point you will measure ([[lesson:schematic-review|schematic review]]); ringing that does come from the circuit is the subject of the [[lesson:signal-integrity|signal integrity]] lesson.

## Measuring ripple on a power rail

There are two different things at the output of a switching regulator (Analog Devices AN-1144). **Ripple** is the AC residue at the switching frequency. **Switching transients** are the high-frequency oscillations at the switching transitions; their measured amplitude depends strongly on the test setup. The loop formed by the probe tip and a long ground lead adds inductance and makes the transients look larger than they are: the large spikes of the first measurement in the note are a product of the measurement, not of the part. The methods, from poor to best:

1. A standard probe with the long ground lead.
2. The probe with its ground lead removed: the tip touches the signal, the metal barrel of the probe touches ground.
3. The same arrangement directly **across the output capacitor** (the [[lesson:power-layout|power supply layout]] lesson leaves test points for it).
4. Best: a 50 Ω coaxial cable soldered with very short leads across the output capacitor; it runs through a DC-blocking capacitor into the 50 Ω input of the oscilloscope.

- **A 10X probe is not recommended:** a ripple of 3.9 mV arrives at the oscilloscope as 3.9 / 10 = 0.39 mV, close to its noise floor. Use a 1X passive probe or a 50 Ω cable.
- **AC coupling and the 20 MHz bandwidth limit:** AC coupling blocks the DC part; you can look at the millivolts on top of 3.3 V with a small V/div setting. The bandwidth limit removes the high-frequency part; what remains is the ripple itself. The same setting hides the transients: look at them separately with the wide setting (500 MHz in the note).

The example of the note (an ADP2114 buck; 5 V to 1.8 V, 620 kHz, 2.2 µH, 69 µF with 1.5 mΩ ESR): an inductor current ripple of 0.85 A, a calculated output ripple of 3.76 mV peak-to-peak, a measured one of 3.9 mV. A correct measurement agrees with the calculation; if yours does not, suspect the measurement first. How much ripple a rail may have is in the [[lesson:pdn|power distribution and decoupling]] lesson.

## The ground clip and safety

In most bench oscilloscopes the signal reference (the BNC shells, the chassis) is tied to **protective earth** through the mains cord, and all channels share it. The ground clip is not a floating lead; it is the earth of the wall socket.

- **A clip on a point that is not at ground potential shorts that point to ground.** If the board is earthed too, through its supply or one of its cables, the current returns through the clip and the oscilloscope; it can heat the ground lead or burn it open like a fuse. The clips of two channels are one node as well: on different potentials, they join those two points through the oscilloscope.
- **"Floating" the oscilloscope is not a solution.** With the protective earth defeated, the chassis sits at a potential that can be dangerous or deadly; the capacitance of the chassis to earth also adds ringing to the measurement.

[[fig:clip-short]]

> [!WARN] Never defeat the protective earth of the three-wire mains connection. Measure a voltage that floats with respect to earth with a differential probe or a probe isolator. Connect the probe to the oscilloscope first, then to the circuit.

- **A differential probe:** neither of its two inputs is ground; it measures the difference between them. This is the proper tool. Example: on a 5 V rail a 50 mΩ high-side shunt drops 50 mV at 1 A; both of its ends sit near 5 V, and the clip cannot go on either ([[calc:shunt?sizing=vs&place=high&imax=1&imax_u=A&vsfs=50&vsfs_u=mV&vbus=5&vbus_u=V|in the shunt calculator]]).
- **Two channels, A − B:** the clips on ground, the tips on the two nodes. It is the least desirable method: the delays of the two paths differ, and the common-mode rejection is poor at higher frequencies.
- **A battery-operated oscilloscope:** with common input references it allows one floating measurement at a time, and only up to 30 V RMS; the references of the channels are still tied together.

**Ground loops.** A clip in the right place, on the ground of an earthed circuit, closes a loop as well: the oscilloscope and the circuit are earthed at different points, and current flows in the shield of the probe. The "ground" at the oscilloscope input can differ from that of the circuit by microvolts up to hundreds of millivolts; it appears as line-frequency noise or spikes and weighs more the smaller the signal is. Power both from the same mains circuit and keep probe cables away from power cables ([[lesson:grounding-emc|grounding and return paths]]).

## Triggering and acquisition modes

**Triggering** stabilises a repeating waveform on the screen and captures an event that happens once (single-shot capture). Besides the edge trigger there are triggers qualified by time for catching a rare fault: pulse width and glitch. How the points are stored is decided by the acquisition mode:

| Acquisition mode | What it does | What it is for |
|---|---|---|
| Sample | keeps one point per interval | general use |
| Peak detect | keeps the minimum and the maximum of every interval | narrow pulses at slow time-base settings |
| Hi-res | averages the samples inside one interval | less noise and more resolution; works on a single shot as well |
| Envelope | shows the minimum and the maximum over many acquisitions | how far the signal moves over time |
| Average | averages consecutive acquisitions | less noise without losing bandwidth; only for a repeating signal |

Every setting that lowers the noise also hides something: averaging removes events that do not repeat; the bandwidth limit removes high-frequency content of the signal too; AC coupling does not show the DC level.

## The multimeter: accuracy and resolution

The accuracy of a multimeter is given as **±(percent of reading + counts)**; a count is one step of the last digit of the display. Fluke’s example: a reading of 100.0 V at ±2 % lies between 98.0 V and 102.0 V; with ±(2 % + 2), two steps of the last digit (0.2 V) are added: 97.8 V to 102.2 V.

- **An example of our own:** a meter that reads 3.300 V and is specified at ±(0.5 % + 2) (example values): 3.300 V · 0.005 = 16.5 mV, plus 2 · 1 mV: ±18.5 mV. The true value lies between 3.2815 V and 3.3185 V.
- **Resolution depends on the range:** a 1999-count meter cannot show tenths of a volt at 200 V and above. The lowest range that still holds the reading gives the best resolution.
- **A multimeter affects the circuit, too:** measuring voltage it loads a high-resistance node (the divider calculation above applies unchanged; read the input resistance in the manual of the meter); measuring current it sits in series with the circuit: burden voltage and measuring microamps are in the [[lesson:low-power|battery-powered and low-power design]] lesson.

## Scenario: a noisy rail and a ringing clock

On a new board the 3.3 V rail is measured with a 10X probe and the long ground lead: the screen shows 120 mV peak-to-peak of "noise", and the edges of the clock line ring. Probe and oscilloscope are 100 MHz. All readings are example values.

1. **Short the tip to the clip and hold it at ground.** There are still 70 mV on the screen: this part, visible without any signal, is picked up by the loop of the ground lead.
2. **Measure with the ground spring, directly at the output capacitor.** The reading falls to 30 mV; what remains are the spikes at the switching transitions.
3. **1X probe, AC coupling, 20 MHz bandwidth limit.** The spikes disappear; 6 mV peak-to-peak remain at the switching frequency: the ripple itself. The calculation said 5 mV.
4. **On the clock, replace the ground lead by the spring.** The ringing almost disappears: it came from the ground lead.
5. **Compare the edge with the system.** The screen reads 3.8 ns; the rise time of the system itself is 3.5 ns. The real edge is roughly √(3.8² − 3.5²) = √2.19 ≈ 1.5 ns, and its bandwidth 0.35 / 1.5 ns ≈ 233 MHz: this system cannot measure that edge.

What was real: 6 mV of ripple and transients of some tens of millivolts; most of the 120 mV and the ringing on the clock were added by the measurement. Nothing was changed on the board.

## Common mistakes

- Taking what the screen shows for the signal itself; never asking what the measurement added.
- Measuring everything with the long ground lead; leaving the ground spring in its box.
- Measuring ripple with a 10X probe at full bandwidth and taking the spikes for ripple; or leaving the 20 MHz limit on and never seeing the transients.
- Measuring a rise time with a system whose own rise time is close to it; not noticing that the sample rate has dropped at a long time-base setting.
- Not compensating the probe; measuring a high-resistance node without thinking of the input resistance of the probe or the multimeter.
- Putting the ground clip on a node that is not ground; defeating the protective earth of the oscilloscope.

> [!QUIZ] You measure a 1 ns edge with a 200 MHz probe and oscilloscope. Roughly what do you read on the screen, and what kind of system does a correct measurement need?
> The rise time of the system is 350 / 200 = 1.75 ns. The reading is √(1² + 1.75²) = √4.06 ≈ 2.0 ns: twice the real value. You need a system 3 to 5 times faster than the edge: 0.33 to 0.2 ns, that is 0.35 / 0.33 ns ≈ 1 GHz and more.

> [!QUIZ] On an oscilloscope with a record length of 10 000 points you look at a window of 1 second. What is the sample rate, and does a 50 kHz sine wave appear correctly?
> 10 000 / 1 s = 10 kS/s. For 50 kHz you need at least 2.5 · 50 kHz = 125 kS/s with sin(x)/x interpolation: it does not; what the screen shows is a slower waveform produced by aliasing. With this record length the window may be at most 10 000 / 125 kS/s = 80 ms.

> [!QUIZ] You measure a node with a source resistance of 100 kΩ with a 10X probe (10 MΩ, 11 pF). How large is the error at DC, and how fast can an edge on this node be?
> At DC 10 MΩ / (10 MΩ + 100 kΩ) = 0.990: the reading is 1 % low. The edge is set by the capacitance: 2.2 · 100 kΩ · 11 pF = 2.4 µs. With the probe attached there can be no faster edge on this node; it is the circuit itself that has become slower, not the oscilloscope.

> [!QUIZ] You see ringing at about 140 MHz on a clock line; the probe has 11 pF and the ground lead is 15 cm long. Is it real? What do you expect if the inductance of the ground path is halved?
> 11 pF with a 15 cm ground lead rings at just this frequency: most probably it is the probe. With half the inductance the frequency rises by √2: 140 MHz · 1.41 ≈ 198 MHz. If the frequency changes with the ground lead, the ringing belongs to the measurement; if it does not, to the circuit.

> [!QUIZ] On a board fed from an earthed supply you want to see the voltage of the high-side shunt in the 12 V rail, so you put the clip on one end of the shunt and the probe tip on the other. What happens, and what is the right way?
> The clip is protective earth: that end of the shunt, the 12 V rail, is shorted to earth through the clip and the oscilloscope, and the current flows in the thin ground lead. The right way is a differential probe; without one, leave the clips on ground and use two channels and A − B, knowing its limits.

## Checklist

- Probe and oscilloscope together are 3 to 5 times faster than the edge measured; the sample rate at the time-base setting in use is at least 2.5 times the highest frequency component.
- The probe is compensated on the channel it is plugged into; fast signals and supply rails are measured with the ground spring, to the ground next to the measured point.
- Ripple: a 1X probe or a 50 Ω cable, at the output capacitor, with the 20 MHz limit; the transients separately with the wide setting.
- The tests for suspicious ringing and noise are done: the ground lead shortened, the tip shorted to the clip.
- The clip goes to ground only; floating voltages are measured with a differential probe; the protective earth is in place.
- Multimeter readings are interpreted with the accuracy band and the input resistance in mind.

## What next?

You can now tell how much of what the screen shows belongs to the circuit and how much to the measurement. The next lesson uses this step by step on a new board: [[lesson:bring-up|Board bring-up]].
`,
  },
};
