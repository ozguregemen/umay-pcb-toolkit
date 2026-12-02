import { figureFrom } from '../figures.js';
import { text, path, polygon, wire, node, ground, terminal, twoTerm, axes, wave } from '../../ui/svg.js';

const S = {
  tr: {
    rpCap: 'Gerçek bir kondansatörün ve gerçek bir bobinin eşdeğer devresi ile empedansının frekansla değişimi (nitel çizim, iki eksen de logaritmiktir; kesikli çizgi ideal elemandır). Kondansatör öz rezonans frekansına (SRF) kadar kapasitiftir; orada empedansı ESR’ye iner, üzerinde ESL yüzünden bobin gibi davranır. Bobin alçak frekansta sargı direncidir (DCR), sonra endüktiftir; sargı kapasitesiyle (Cp) girdiği öz rezonansın üzerinde kondansatör gibi davranır.',
    rpC: 'Gerçek kondansatör',
    rpL: 'Gerçek bobin',
    rpCapv: 'kapasitif',
    rpInd: 'endüktif',
    rlCap: 'Bir çip dirence uygulanabilecek en yüksek gerilim, direnç değerine göre (iki eksen de logaritmiktir; Vishay CRCW e3, 70 °C ortama kadar). Eğik kısımda anma gücü sınırlar: U = √(P · R). Yatay kısımda çalışma gerilimi sınırı geçerlidir. İkisi 0603’te 56,25 kΩ’da, 1206’da 160 kΩ’da buluşur; bundan büyük bir direnç anma gücüne ulaşmadan gerilim sınırına varır. Yeşil alan 0603 için izinli bölgedir.',
    rlPower: 'güç sınırı: U = √(P·R)',
    rlVolt: 'gerilim sınırı',
    rlOk: 'izinli bölge (0603)',
    rlK1: '56,25 kΩ',
    bfCap: 'Ferrit boncuk ile arkasındaki kondansatör bir LC alçak geçiren filtredir (nitel çizim; işaretli iki nokta Analog Devices’ın örneğindendir). Sönümsüz filtre rezonans frekansında tepe yapar: 100 Ω’luk boncuk ve 10 nF ile yaklaşık 2,5 MHz’te 10 dB’ye varan kazanç; o frekanstaki dalgalanma zayıflamaz, büyür. Kesikli çizilen sönüm kolu (toprağa, 2 Ω ile seri 1 µF) eklenince aynı noktada 5 dB zayıflatma kalır.',
    bfBead: 'ferrit boncuk',
    bfDamp: 'sönüm kolu',
    bfGain: 'kazanç',
    bfUn: 'sönümsüz',
    bfDa: 'sönümlü',
    bfF0: '2,5 MHz',
  },
  en: {
    rpCap: 'Equivalent circuit of a real capacitor and of a real inductor, and how their impedance changes with frequency (qualitative sketch, both axes logarithmic; the dashed line is the ideal element). The capacitor is capacitive up to its self-resonant frequency (SRF); there its impedance falls to the ESR, and above it the ESL makes it behave like an inductor. The inductor is its winding resistance (DCR) at low frequency, then inductive; above the self-resonance it forms with its winding capacitance (Cp) it behaves like a capacitor.',
    rpC: 'Real capacitor',
    rpL: 'Real inductor',
    rpCapv: 'capacitive',
    rpInd: 'inductive',
    rlCap: 'The highest voltage that may be applied to a chip resistor, against its resistance (both axes logarithmic; Vishay CRCW e3, up to 70 °C ambient). On the sloping part the rated power is the limit: U = √(P · R). On the flat part the operating voltage limit applies. The two meet at 56.25 kΩ for 0603 and at 160 kΩ for 1206; a larger resistor reaches the voltage limit before it reaches its rated power. The green area is the permitted region for 0603.',
    rlPower: 'power limit: U = √(P·R)',
    rlVolt: 'voltage limit',
    rlOk: 'permitted region (0603)',
    rlK1: '56.25 kΩ',
    bfCap: 'A ferrite bead and the capacitor behind it form an LC low-pass filter (qualitative sketch; the two marked points are from the Analog Devices example). Undamped, the filter peaks at its resonant frequency: with the 100 Ω bead and 10 nF, up to 10 dB of gain at about 2.5 MHz, so ripple at that frequency is amplified, not attenuated. With the damping branch drawn dashed (1 µF in series with 2 Ω, to ground) 5 dB of attenuation is left at the same point.',
    bfBead: 'ferrite bead',
    bfDamp: 'damping branch',
    bfGain: 'gain',
    bfUn: 'undamped',
    bfDa: 'damped',
    bfF0: '2.5 MHz',
  },
};

// Plain numbers with one decimal for hand-written path data.
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Figure 1: equivalent circuit and |Z| against frequency of a real capacitor and a real inductor
// ---------------------------------------------------------------------------

/** One panel, 208 wide, drawn at the offset ox: the circuit on top, the log–log sketch below. */
function partPanel(s, ox, isL) {
  let b = text(ox + 104, 13, isL ? s.rpL : s.rpC, { cls: 'title' });
  if (isL) {
    // Winding resistance in series with L, the winding capacitance across both.
    b += twoTerm('R', ox + 16, 68, ox + 100, 68, { name: 'DCR', flip: true })
      + twoTerm('L', ox + 100, 68, ox + 192, 68, { name: 'L', flip: true })
      + path(`M${ox + 34},68V42M${ox + 174},68V42`, 'wire')
      + twoTerm('C', ox + 34, 42, ox + 174, 42, { name: 'Cp' })
      + node(ox + 34, 68) + node(ox + 174, 68)
      + terminal(ox + 16, 68) + terminal(ox + 192, 68);
  } else {
    b += twoTerm('C', ox + 16, 56, ox + 70, 56, { name: 'C' })
      + twoTerm('R', ox + 70, 56, ox + 130, 56, { name: 'ESR' })
      + twoTerm('L', ox + 130, 56, ox + 192, 56, { name: 'ESL' })
      + terminal(ox + 16, 56) + terminal(ox + 192, 56);
  }
  // The plot: 37.5 px per decade of frequency around the self-resonance, 27 px per decade of impedance.
  const x0 = ox + 34;
  const y0 = 208;
  const top = isL ? 1.5 : 2; // log10(|Z| / Z0) at the top of the plot
  const X = (lu) => x0 + 4 + (lu + 2) * 37.5;
  const Y = (lz) => 111 + (top - lz) * 27;
  const loss = 0.05; // ESR / Z0 or DCR / Z0
  // Series R-L-C for the capacitor; (R + L) in parallel with C for the inductor. u = f / f_SRF.
  const mag = (u) => (isL
    ? Math.hypot(loss, u) / Math.hypot(1 - u * u, u * loss)
    : Math.hypot(loss, u - 1 / u));
  const curve = [];
  for (let i = 0; i <= 200; i++) {
    const lu = -2 + i * 0.02;
    curve.push([X(lu), Y(Math.log10(mag(10 ** lu)))]);
  }
  const ySrf = r1(Y(Math.log10(mag(1))));
  const xSrf = r1(X(0));
  b += axes(x0, y0, 160, 100, { xLabel: 'f', yLabel: '|Z|' })
    + wave(isL ? [[X(-2), Y(-2)], [X(1.5), Y(1.5)]] : [[X(-2), Y(2)], [X(1.6), Y(-1.6)]], 'wave2')
    + path(isL ? `M${xSrf},${ySrf}V${y0}` : `M${x0},${ySrf}H${xSrf}V${y0}`, 'ext')
    + wave(curve)
    + text(xSrf, y0 + 13, 'SRF');
  b += isL
    ? text(x0 - 4, Y(Math.log10(mag(0.01))) + 4, 'DCR', { anchor: 'end' })
      + text(x0 + 8, Y(0.6) + 4, s.rpInd, { anchor: 'start' })
      + text(x0 + 103, Y(-0.2) + 4, s.rpCapv, { anchor: 'start' })
    : text(x0 - 4, ySrf + 4, 'ESR', { anchor: 'end' })
      + text(X(-1.5) + 14, Y(1.6) + 4, s.rpCapv, { anchor: 'start' })
      + text(X(2), Y(0) + 4, s.rpInd, { anchor: 'end' });
  return b;
}

function realParts(lang) {
  const s = S[lang] ?? S.en;
  return figureFrom(420, 226, s.rpCap, partPanel(s, 0, false) + partPanel(s, 212, true));
}

// ---------------------------------------------------------------------------
// Figure 2: the two limits of a chip resistor: permitted voltage against resistance (log–log, to scale)
// ---------------------------------------------------------------------------

function resistorLimits(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 52;
  const y0 = 150;
  // 62 px per decade of resistance from 100 Ω, 46 px per decade of voltage from 1 V.
  const X = (r) => r1(x0 + (Math.log10(r) - 2) * 62);
  const Y = (u) => r1(y0 - Math.log10(u) * 46);
  // Rated power P70 on the slope, then the operating voltage limit: 100 Ω, the knee at U² / P, 10 MΩ.
  const limit = (p, umax) => [[X(100), Y(Math.sqrt(p * 100))], [X((umax * umax) / p), Y(umax)], [X(1e7), Y(umax)]];
  const small = limit(0.1, 75); // 0603
  const large = limit(0.25, 200); // 1206
  let b = polygon([[X(100), y0], ...small, [X(1e7), y0]], 'zone-ok') + axes(x0, y0, 330, 124);
  // Ticks instead of grid lines, so that no line runs through a label.
  ['100 Ω', '1 kΩ', '10 kΩ', '100 kΩ', '1 MΩ', '10 MΩ'].forEach((label, i) => {
    b += path(`M${x0 + i * 62},${y0}v4`, 'axis') + text(x0 + i * 62, y0 + 15, label);
  });
  for (const u of [10, 100]) b += path(`M${x0},${Y(u)}h-4`, 'axis') + text(x0 - 7, Y(u) + 4, `${u} V`, { anchor: 'end' });
  b += wave(large, 'wave2') + wave(small)
    + path(`M${small[1][0]},${small[1][1]}V28M${large[1][0]},${large[1][1]}V28`, 'ext')
    + node(...small[1]) + node(...large[1])
    + text(small[1][0] + 3.5, 24, s.rlK1, { cls: 'val', anchor: 'end' })
    + text(large[1][0] - 3.5, 24, '160 kΩ', { cls: 'val', anchor: 'start' })
    + text(x0 - 7, 36, 'U', { cls: 'sym', anchor: 'end' }) + text(388, y0 + 4, 'R', { cls: 'sym', anchor: 'start' })
    + text(330, Y(75) - 5, '0603', { cls: 'name' }) + text(330, Y(200) - 5, '1206', { cls: 'name' })
    + text(366, Y(75) + 4, '75 V', { anchor: 'start' }) + text(366, Y(200) + 4, '200 V', { anchor: 'start' })
    + text(60, 50, s.rlPower, { anchor: 'start' })
    + text(300, 79, s.rlVolt)
    + text(276, 122, s.rlOk, { cls: 'okt' });
  return figureFrom(420, 172, s.rlCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: ferrite bead and capacitor as an LC low-pass: the peak at resonance, and the damping branch
// ---------------------------------------------------------------------------

function beadFilter(lang) {
  const s = S[lang] ?? S.en;
  // The circuit: bead in series, 10 nF to ground, and the damping branch (dashed).
  let b = twoTerm('FB', 40, 60, 110, 60, { name: s.bfBead })
    + wire([110, 60], [184, 60])
    + twoTerm('C', 110, 60, 110, 120, { name: 'C', value: '10 nF', flip: true }) + ground(110, 120)
    + twoTerm('C', 150, 60, 150, 100, { name: 'Cd', value: '1 µF', dashed: true })
    + twoTerm('R', 150, 100, 150, 146, { name: 'Rd', value: '2 Ω', dashed: true }) + ground(150, 146)
    + node(110, 60) + node(150, 60)
    + terminal(40, 60, 'Vin', 'left') + terminal(184, 60, 'Vout', 'top')
    + text(150, 176, s.bfDamp, { cls: 'okt' });
  // The response of a second-order low-pass, 72 px per decade around the resonance, 2.1 px per dB.
  // Q = 3.162 gives +10 dB at the resonance, Q = 0.5623 gives −5 dB there.
  const x0 = 262;
  const y0 = 160;
  const X = (lx) => x0 + (lx + 1) * 72;
  const Y = (db) => y0 - (db + 40) * 2.1;
  const gain = (q) => {
    const pts = [];
    for (let i = 0; i <= 100; i++) {
      const lx = -1 + i * 0.02;
      const x2 = 100 ** lx;
      pts.push([X(lx), Y(Math.max(-40, -10 * Math.log10((1 - x2) ** 2 + x2 / (q * q))))]);
    }
    return pts;
  };
  b += axes(x0, y0, 150, 124, { xLabel: 'f' })
    + text(x0, 30, s.bfGain)
    + path(`M${x0},${Y(0)}H${X(1)}M${X(0)},${Y(10)}V${y0}`, 'ext')
    + text(x0 - 4, Y(0) + 4, '0 dB', { anchor: 'end' })
    + wave(gain(0.5623), 'wave good') + wave(gain(3.162), 'wave bad')
    + node(X(0), Y(10)) + node(X(0), Y(-5))
    + text(X(0) + 16, Y(10) + 2, '+10 dB', { cls: 'badt', anchor: 'start' })
    + text(X(0) + 16, Y(10) + 15, s.bfUn, { cls: 'badt', anchor: 'start' })
    + text(X(0) - 8, Y(-5) + 14, '−5 dB', { cls: 'okt', anchor: 'end' })
    + text(X(0) - 8, Y(-5) + 27, s.bfDa, { cls: 'okt', anchor: 'end' })
    + text(X(0), y0 + 13, s.bfF0, { cls: 'val' });
  return figureFrom(420, 186, s.bfCap, b);
}

export default {
  figures: { 'real-parts': realParts, 'resistor-limits': resistorLimits, 'bead-filter': beadFilter },
  body: {
    tr: `
## Neden önemli?

Şemadaki değer, bir eğri ailesinin üzerindeki tek bir noktadır: belli bir sıcaklıkta, gerilimde ve frekansta, parça yeniyken ölçülmüştür. [[lesson:circuit-basics|Devre hesaplarının temelleri]] dersi R, L ve C’yi ideal saydı; gerçek parçanın sıcaklığı, gerilimi, akımı, frekansı ve yaşı da vardır. Beş klasik sürpriz:

- **10 µF’lık kondansatör devrede 4 µF’tır:** DC gerilim, tolerans ve sıcaklık üst üste biner.
- **Direnç, anma gücünün çok altında bozulur:** aşılan güç değil, gerilim sınırıdır.
- **Bobin doyar:** tepe akımda endüktansı düşer.
- **Ferrit boncuk dalgalanmayı büyütür:** arkasındaki kondansatörle rezonansa girmiştir.
- **Elektrolitik kondansatör kurur:** sıcak bir parçanın yanında ömrü yıllardan aylara iner.

> [!NOTE] Hat gerilimleri, ortam sıcaklıkları, akımlar ve "üreticinin eğrisinden" okunan kapasite kayıpları örnek değerlerdir; geçtikleri yerde belirtilir. Sınırlar ve kurallar şu belgelerdendir: Kyocera AVX (C0G ve X7R dielektrik özellikleri; tantalda gerilim payı), Murata (kondansatör SSS sayfaları), Nippon Chemi-Con (alüminyum elektrolitik ömrü), Vishay (tantal teknik notu 40246; CRCW e3 ve TNPW e3 veri sayfaları), Coilcraft (belge 361) ve Analog Devices ("Ferrite Beads Demystified"). Tek tek üreticilerin değerleridir; kendi parçanızın veri sayfası önce gelir.

## Her parçanın bir eşdeğer devresi var

Gerçek parça, ideal elemanın yanında istemediğiniz elemanlar da taşır; hangi frekansta hangisinin baskın olduğunu eşdeğer devre söyler.

- **Kondansatör** seri bir R-L-C devresidir: kapasite, eşdeğer seri direnç (ESR) ve eşdeğer seri endüktans (ESL). Öz rezonans frekansının (SRF) üzerinde bobin gibi davranır; ayrıntısı [[lesson:pdn|güç dağıtımı ve dekuplaj]] dersindedir.
- **Bobinin** sargı direnci (DCR) ve sargı kapasitesi vardır: alçak frekansta bir dirençtir, kendi öz rezonansının üzerinde kondansatör gibi davranır.
- **Direnci** gerçek yapan sınırlarıdır: bir güç sınırı, bir gerilim sınırı ve sıcaklıkla değişen bir değer (sıcaklık katsayısı).

Örnek, o dersteki parçayla: montajlı ESL’i 0,6 nH olan 100 nF’lık kondansatör. 1 MHz’te kapasitenin reaktansı 1,592 Ω, ESL’inki yalnızca 3,77 mΩ’dur. 100 MHz’te durum tersine döner: 15,92 mΩ’a karşı 377 mΩ; parça artık 0,6 nH’lik bir bobindir. İkisi 20,55 MHz’te eşitlenir. [[calc:rc?mode=x&xF=1M&xF_u=Hz&xL=0.6n&xL_u=H&xC=100n&xC_u=farad|1 MHz: kapasitif]] [[calc:rc?mode=x&xF=100M&xF_u=Hz&xL=0.6n&xL_u=H&xC=100n&xC_u=farad|100 MHz: endüktif]]

[[fig:real-parts]]

## Seramik kondansatörler: sınıf 1 ve sınıf 2

Seramik kondansatörün (MLCC) davranışını dielektriği belirler:

| Özellik | Sınıf 1 (ör. C0G/NP0) | Sınıf 2 (ör. X7R, X5R) |
|---|---|---|
| Dielektrik | kalsiyum zirkonat tabanlı, dielektrik sabiti düşük | baryum titanat tabanlı, dielektrik sabiti yüksek |
| Sıcaklıkla | C0G: 0 ± 30 ppm/°C; −55 °C ile +125 °C arasında ±%0,3’ten az | X7R: −55 °C ile +125 °C arasında ±%15 içinde, doğrusal değil |
| Gerilimle | DC öngerilim etkisi yok | DC gerilim arttıkça kapasite düşer; AC gerilime de bağlıdır |
| Zamanla | yaşlanmaz (C0G: ömür boyunca ±%0,1’den az) | yaşlanır: kapasite zamanla düşer |
| Değerler | yalnızca küçük değerler | büyük değerler |
| Kullanım | osilatör, ayar devresi, filtre, kuplaj, eşleştirme | bypass, düzleştirme, dekuplaj, kuplaj |

- **Kod ne söyler?** "C0G" ya da "X7R" yalnızca sıcaklık davranışını tanımlar; her kodun sıcaklık aralığı ve sınırı veri sayfasından okunur. Gerilim, frekans ve zaman kodda yoktur.
- **DC öngerilim (DC bias):** sınıf 2’de çoğu zaman en büyük kalemdir; eğrisi [[lesson:advanced-topics|ileri konulara giriş]], hesaba katılması [[lesson:pdn|güç dağıtımı ve dekuplaj]] dersindedir. Nedeni: baryum titanatın Curie sıcaklığı yaklaşık 125 °C’dir; altında kristalin kendiliğinden bir polarizasyonu vardır; DC alan bu polarizasyonu bağlar ve polarizasyon artık sinyali izleyemez.
- **AC gerilim:** Murata’nın örneğinde anma değeri 2,2 µF olan parça 10 mV RMS ile 1,66 µF okunur (1,66 / 2,2 = 0,75). Anma değeri tek bir ölçüm koşulunda tanımlıdır: sıcaklık, DC ve AC gerilim, frekans, son ısıtmadan beri geçen süre.
- **Yaşlanma:** sınıf 2’nin kapasitesi zamanla düşer; logaritmik zaman ekseninde neredeyse doğrusaldır, yani başta hızlı, sonra giderek yavaş. Curie sıcaklığının üzerine ısıtmak (ör. lehimleme) kapasiteyi geri getirir; parça soğuyunca yaşlanma yeniden başlar. Yeni lehimlenmiş kart bu yüzden yüksek ölçer.
- **Dalgalanma akımı ve çatlak:** seramik kondansatörün dalgalanma akımı için anma değeri yoktur; kendi ısınması devrede denetlenir ve 20 °C’nin altında tutulur. Kart esneyince gövdesi çatlar; yer ve yön [[lesson:mechanical-integration|mekanik entegrasyon]] dersindedir.

**Etkin kapasite zinciri.** 5 V’luk hatta 10 µF, ±%10, X7R bir parça; üreticinin eğrisi 5 V’ta %45 kayıp gösteriyor (örnek değerler):

\`\`\`
Etiket değeri                          10 µF
DC öngerilim (eğriden)     × 0,55      5,5 µF
Tolerans, alt uç           × 0,90      4,95 µF
Sıcaklık, X7R sınırı       × 0,85      4,21 µF
\`\`\`

Etiketin %42’si kalır; yaşlanma biraz daha alır. Çareler: eğrisi daha yatık bir parça (daha büyük kılıf ya da daha yüksek anma gerilimi), paralel ikinci bir parça, değerin kendisi önemliyse (zamanlama, filtre, osilatör) sınıf 1.

## Elektrolitik kondansatörler: ömür sıcaklıkla ölçülür

Alüminyum elektrolitik kondansatör yıpranan bir parçadır: elektroliti lastik contadan yavaş yavaş kaçar; kapasite düşer, tan δ (ESR) yükselir. Veri sayfası ömrü, en yüksek kategori sıcaklığında saat olarak verir. Sıcaklık her 10 °C arttığında ömür yarıya iner:

\`\`\`
Lx = Lo · 2^((To − Tx) / 10)
\`\`\`

Lo, To sıcaklığında belirtilen ömür; Tx gerçek ortam sıcaklığıdır. 2000 saat / 105 °C’lik bir parça (örnek), yılda 8760 saat çalışırsa 85 °C’de 2000 · 2² = 8000 saat (0,91 yıl), 65 °C’de 2000 · 2⁴ = 32 000 saat (3,65 yıl), 45 °C’de 2000 · 2⁶ = 128 000 saat (14,6 yıl) dayanır.

- **Kuralın sınırları:** bağıntı Arrhenius yasasının bir yaklaşımıdır, her aralıkta tam tutmaz. Hesapta Tx en az 40 °C alınır ve tahmin 15 yılla sınırlanır: 40 °C’de 2000 · 2^6,5 = 181 000 saat (20,7 yıl) çıkar, 15 yıl yazılır. Sonuç bir tahmindir, garanti değil.
- **Gerilim ve kaçak akım:** anma geriliminin altında çalışmanın ömre etkisi ihmal edilebilir: gerilim payı ömür kazandırmaz. Kaçak akım ise pilli cihazda uyku bütçesine girer ([[lesson:low-power|pilli ve düşük güçlü tasarım]]).
- **Dalgalanma akımı çekirdeği ısıtır:** ΔT = (Ix / Io)² · ΔTo; Io anma dalgalanma akımı, ΔTo onun yarattığı ısınmadır. Yüzeye monte ve radyal tiplerde ömür ayrıca 2^(−ΔT / 5) ile çarpılır: her 5 °C’lik iç ısınma ömrü bir kez daha yarıya indirir. Anma akımının yarısında ve ΔTo = 5 °C ile (örnek) ΔT = 0,25 · 5 = 1,25 °C, çarpan 2^(−0,25) = 0,84’tür.
- **Yerleşim:** kondansatörü bobinden, regülatörden ve öteki sıcak parçalardan uzağa koyun; Tx, kutunun içinde, parçanın durduğu yerdeki sıcaklıktır ([[lesson:thermal|termal tasarım]]). 20 °C daha serin bir yer ömrü dört katına çıkarır.

## Tantal kondansatörler: gerilim payı neden bu kadar büyük?

Katı (MnO₂ elektrolitli) tantal kondansatör kısa devre olarak arızalanır ([[lesson:advanced-topics|ileri konulara giriş]]). Buradaki gerilim payı, yani değer düşürme (derating), bu arızayı seyrekleştirmek içindir. Polimer tiplerin kuralları ayrıdır; kendi veri sayfalarından okunur.

- **Sayılan gerilim:** DC gerilim + dalgalanma + geçici olaylar; toplamı anma gerilimini aşmamalıdır. Anma geriliminin tamamı −55 °C ile +85 °C arasında geçerlidir; sonra doğrusal düşer ve +125 °C’de 2/3’üne iner: 10 V’luk parça orada 6,7 V’luktur.
- **Öneri (Vishay):** çalışma gerilimi anma geriliminin 0,5–0,6 katı olsun: 3,3 V’luk hatta 6,3 V’luk parça, 5 V’ta 10 V, 12 V’ta 25 V, 15 V’ta 35 V, 24 V’ta 50 V ya da seri iki parça. 35 V ve üzeri anma gerilimlerinde daha da temkinli olun. Amaç, açılışta ve kapanışta dielektrik delinmesi olasılığını azaltmak ve uzun dönem güvenilirliği artırmaktır.
- **Arıza oranı neyle tanımlı?** Ticari bir MnO₂ tantalın referans arıza oranı (1000 saatte %1) 85 °C’de, anma geriliminde ve uygulanan volt başına 1 Ω seri dirençle tanımlanır. Daha düşük gerilim, daha düşük sıcaklık ya da daha çok seri direnç bu oranı çok belirgin biçimde düşürür.
- **Tehlikeli olan düşük empedanslı kaynaktır.** Kyocera AVX’in ilk örneği: empedansı çok düşük 3,2 V’luk bir pil hattında 6,3 V’luk parça 10,7 A’lik bir darbe görür; parça ise 8,7 A ile test edilmiştir. %50 pay burada yetmez, 10 V’luk parça gerekir; yumuşak kalkış (soft start) devresi ise darbeyi ortadan kaldırır. Akımı yaklaşık 1 A ile sınırlayan bir DC/DC dönüştürücünün arkasında %20 pay yetebilir. "En az %50" bir yasa değil, başparmak kuralıdır.

## Dirençler: güç, gerilim ve doğruluk

Çip direncin iki ayrı sınırı vardır: **anma gücü** ve **çalışma gerilimi sınırı**. Anma gücü (P70) 70 °C ortama kadar geçerlidir; üzerinde veri sayfasındaki eğri boyunca düşer ([[lesson:circuit-basics|devre hesaplarının temelleri]]). P = U² / R olduğundan küçük dirençlerde önce güç, büyük dirençlerde önce gerilim sınırına varılır; ikisi kritik dirençte buluşur: R = U² / P. Vishay CRCW e3 (kalın film) değerleri:

| Kılıf | Anma gücü P70 | Gerilim sınırı | Kritik direnç |
|---|---|---|---|
| 0402 | 0,063 W | 50 V | 39,7 kΩ |
| 0603 | 0,10 W | 75 V | 56,25 kΩ |
| 0805 | 0,125 W | 150 V | 180 kΩ |
| 1206 | 0,25 W | 200 V | 160 kΩ |

0603 için 75² / 0,10 = 56,25 kΩ. Bundan büyük bir 0603 direnç, anma gücüne yaklaşmadan gerilim sınırına varır: 1 MΩ’da 75 V yalnızca 75² / 1 MΩ = 5,6 mW eder. **Yüksek gerilim örneği:** 400 V’luk bir DC hattı ölçen bölücüde üst kol 3 MΩ’dur ve gerilimin neredeyse tamamını taşır. Gücü 53,33 mW’tır: hesaplayıcı 2 kat payla 1/8 W önerir, güce göre bir 0805 yeter. Ama 400 V, 0805’in 150 V’luk sınırının çok üzerindedir: hesaplayıcı yalnızca gücü denetler. Üst kolu seri üç adet 1 MΩ yapın: her birine 400 / 3 = 133 V düşer. [[calc:ohm?pair=PV&P=0.1&P_u=W&V=75&V_u=V|0603: 0,1 W ve 75 V]] [[calc:ohm?pair=VR&V=400&V_u=V&R=3M&R_u=ohm|400 V ve 3 MΩ: 53,33 mW]] [[calc:combine?k=R&v1=1M&v2=1M&v3=1M|3 × 1 MΩ seri]]

[[fig:resistor-limits]]

**Doğruluk bütçesi.** Bir direncin değeri, toleransı + sıcaklık katsayısı × sıcaklık farkı + zamanla kayması kadar oynar. 40 K’lik örnek bir fark için:

| Kalem | Kalın film (CRCW e3) | İnce film (TNPW e3) |
|---|---|---|
| Tolerans | ±%1 | ±%0,1 |
| Sıcaklık katsayısı × 40 K | 100 ppm/K: ±%0,4 | 25 ppm/K: ±%0,1 |
| Direnç başına toplam | ±%1,4 | ±%0,2 |
| 12 V’u bölen 10 kΩ / 4,7 kΩ’un çıkışı, en kötü durum | ±%1,91 | ±%0,272 |

Kayma ayrıca eklenir: kalın filmde anma gücünde, 70 °C’de 1000 saat sonunda en çok %1; ince filminkini veri sayfasından okuyun. Bölücüde iki direnç aynı yöne kayarsa oran değişmez; en kötü durumda ters yönlere kayarlar. Hesaplayıcının tolerans alanına bütçenin toplamını girin: kalın filmde çıkış 3,837 V yerine 3,764 V ile 3,9102 V arasındadır. İnce film, oranın doğrudan sonuca girdiği yerde değer: ölçüm ve referans bölücüleri, kazanç dirençleri ([[lesson:analog-chain|analog ölçüm zinciri]]); çekme (pull-up) ya da LED direncinde gereksizdir. [[calc:divider?mode=analyse&vin=12&vin_u=V&r1=10k&r1_u=ohm&r2=4k7&r2_u=ohm&rl=&rl_u=ohm&rtol=1.4&rtol_u=pct&vtol=0&vtol_u=pct|Kalın film: ±%1,4]] [[calc:divider?mode=analyse&vin=12&vin_u=V&r1=10k&r1_u=ohm&r2=4k7&r2_u=ohm&rl=&rl_u=ohm&rtol=0.2&rtol_u=pct&vtol=0&vtol_u=pct|İnce film: ±%0,2]]

## Bobinler: iki ayrı akım sınırı

Güç bobininin veri sayfasında iki akım vardır ve ayrı şeyleri sınırlarlar. Bazı parçalarda küçük olan Isat, çoğunda Irms’tir; uygulamayı küçük olan sınırlar.

- **Doyma akımı (Isat):** nüve doyduğu için endüktansın, DC akımsız değerine göre veri sayfasında belirtilen oranda düştüğü akım. **Tepe akımı** sınırlar.
- **Isınma akımı (Irms):** I²R kaybıyla parçanın sıcaklığını 25 °C’lik ortamın üzerine belirtilen miktarda çıkaran DC akım; durgun havada, soğutucusuz ölçülür. Sınır tipik olarak çip bobinlerde 15 °C, güç bobinlerinde 40 °C’lik artıştır. **Etkin (RMS) akımı** sınırlar.

**Tepe akım.** [[lesson:power-layout|Güç kaynağı yerleşimi]] dersindeki 12 V → 3,3 V / 2 A buck’ta (500 kHz, %30 dalgalanma) bobin en az 7,975 µH, dalgalanma 600 mA, tepe akım 2,3 A’dir: Isat 2,3 A’in, Irms 2 A’in üzerinde olmalıdır. Dalgalanma endüktansla ters orantılıdır: doymaya giren bir bobinde endüktans yarıya inerse dalgalanma 1,2 A’e, tepe akım 2 + 1,2 / 2 = 2,6 A’e çıkar. [[calc:dcdc?top=buck&vin=12&vin_u=V&vout=3.3&vout_u=V&iout=2&iout_u=A&f=500&f_u=kHz&r=30&r_u=pct&eff=90&eff_u=pct&dv=20&dv_u=mV|12 V → 3,3 V / 2 A: tepe 2,3 A]]

**Sıcak ortamda.** Anma ısınması 25 °C’lik ortam içindir. Ortam ısındıkça bakırın direnci artar, aynı akım daha çok ısıtır. Coilcraft’ın bağıntıları (Ta ortam, Tr anma ısınması, Tc parça sıcaklığı):

\`\`\`
Tc = Ta + Tr · 0,00385 · (229,5 + Ta)
DCR(T) = DCR(25 °C) · (1 + 0,00385 · (T − 25))
\`\`\`

Tr = 40 °C’lik bir bobin 85 °C’lik ortamda (örnek) anma akımında Tc = 85 + 40 · 0,00385 · 314,5 = 85 + 48,4 = **133,4 °C** olur: artış 40 °C değil, 48,4 °C’dir. O sıcaklıkta DCR, 25 °C’deki değerinin 1 + 0,00385 · 108,4 = 1,42 katıdır. Nüve kayıpları bunun üzerine gelir: Irms değeri AC (nüve) kayıplarını içermez; küçük sinyalde ölçülen ESR de çalışma akımındaki kaybı vermez.

## Ferrit boncuklar: direnç gibi davranan bobin

Ferrit boncuğun empedansı frekans yükseldikçe üç bölgeden geçer: endüktif, dirençli ve kapasitif. Süzme işini dirençli bölgede (reaktansın dirence eşitlendiği geçiş frekansının üzerinde) yapar: gürültüyü ısıya çevirir. Veri sayfasındaki 100 MHz empedansının iki koşulu vardır.

**1. DC akım nüveyi doyurur.** Anma akımının %50’sinde endüktans %90’a varan oranda düşebilir. Analog Devices’ın 100 MHz’teki örnekleri: 100 Ω, 3 A’lik 0603 boncuk anma akımının yarısında 100 Ω’dan 10 Ω’a, 70 Ω, 6 A’lik 1812 boncuk 70 Ω’dan 15 Ω’a iner. Kural: süzme için boncuğu anma akımının yaklaşık %20’sinde kullanın. Anma akımı yalnızca parçanın belirli bir ısınmayla dayandığı akımı söyler.

**2. Boncuk ve kondansatör bir LC filtredir.** Rezonansı boncuğun geçiş frekansının altındaysa filtre tepe yapar: orada boncuk neredeyse ideal bir bobindir (100 Ω’luk boncukta dirençli kısım ancak 20–30 MHz’in üzerinde önem kazanır). Tipik rezonanslar 0,1 ile 10 MHz arasındadır: DC/DC dönüştürücülerin anahtarladığı bant. Örnek: 100 Ω’luk boncuk 10 nF ile yaklaşık 2,5 MHz’te 10 dB’ye varan kazanç gösterir; 2,4 MHz’lik bir dalgalanma zayıflamaz, büyür. Sönümsüz filtreler 10–15 dB tepe yapar.

Bu frekansı veren endüktans geriye doğru hesaplanabilir (ölçülmüş bir değer değildir): L = 1 / ((2π · 2,5 MHz)² · 10 nF) ≈ 405 nH. Hesaplayıcı bu değerlerle **2,501 MHz** bulur. DC akım endüktansı onda birine indirirse (40,5 nH) rezonans 7,908 MHz’e kayar: arada kalan frekanslar artık süzülmez. [[calc:rc?mode=lc&lcL=405n&lcL_u=H&lcC=10n&lcC_u=farad&lcR=&lcR_u=ohm|405 nH ve 10 nF: 2,501 MHz]] [[calc:rc?mode=lc&lcL=40.5n&lcL_u=H&lcC=10n&lcC_u=farad&lcR=&lcR_u=ohm|40,5 nH: 7,908 MHz]]

[[fig:bead-filter]]

**Sönümlemenin üç yolu:** kondansatöre seri bir direnç; boncuğa paralel küçük bir direnç; ya da, çoğu zaman en iyisi, toprağa bir dirençle seri büyük bir kondansatör. Örnekte 1 µF ve 2 Ω, 10 dB’lik kazancı 5 dB’lik zayıflatmaya çevirmiştir. Güç girişindeki LC filtrede aynı sönüm kolu [[lesson:emc|EMC]] dersindedir.

## Tolerans, sıcaklık ve zaman: en kötü durumu toplamak

Devredeki değer bir çarpımdır: etiket değeri × tolerans × sıcaklık × yaşlanma × çalışma noktası (gerilim, akım, frekans).

- **Standart değer de bir hatadır.** 100 nF ile 1 kHz’lik bir kesim frekansı R = 1 / (2π · 1 kHz · 100 nF) = 1,5915 kΩ ister. En yakın değer E12’de 1,5 kΩ (−%5,75), E24’te 1,6 kΩ (+%0,534), E96’da 1,58 kΩ’dur (−%0,723): daha sık seri her zaman daha yakın değildir. [[calc:eseries?x=1.5915k&x_u=ohm&ser=E12|E12: 1,5 kΩ]] [[calc:eseries?x=1.5915k&x_u=ohm&ser=E24|E24: 1,6 kΩ]] [[calc:eseries?x=1.5915k&x_u=ohm&ser=E96|E96: 1,58 kΩ]]
- **Zaman sabiti:** 10 kΩ ±%1 ve 100 nF ±%10 ile τ = 1 ms, fc = 159,2 Hz’tir. En kötü durumda τ, 0,99 · 0,90 = 0,891 ms ile 1,01 · 1,10 = 1,111 ms arasındadır. Kondansatör X7R ise sıcaklık ±%15 daha ekler: 0,891 · 0,85 = 0,757 ms ile 1,111 · 1,15 = 1,278 ms. Hatanın neredeyse tamamı kondansatördendir; direnci %0,1’lik seçmek bir şey kazandırmaz. [[calc:rc?mode=rc&rcR=10k&rcR_u=ohm&rcC=100n&rcC_u=farad|10 kΩ ve 100 nF: 1 ms]]
- **Hangi toplam?** En kötü durum bütün kalemleri aynı yönde toplar. Birbirinden bağımsız kalemlerde karelerin toplamının kökü (RSS) daha gerçekçidir: √(1² + 10²) = %10,05. Yaşlanma bağımsız değildir: sınıf 2 kondansatörlerin hepsini aşağı çeker; doğrudan eklenir.

> [!RULE] Etiketteki değerle değil, devredeki etkin değerle tasarlayın: çalışma geriliminde, akımında ve sıcaklığında, ömrün sonunda.

## Senaryo: küçük bir besleme, üç sürpriz

12 V’tan 5 V üreten bir buck 2,4 MHz’te anahtarlıyor. Çıkışında 10 µF’lık bir X7R, girişinde 2000 saat / 105 °C’lik bir elektrolitik var; 5 V, 100 Ω’luk (3 A) bir ferrit boncuk ve 10 nF üzerinden bir ADC’yi de besliyor. Çıkış salınıyor, ADC gürültülü, giriş kondansatörü ömür testinde erken bozuluyor. Değerler örnektir.

1. **Çıkış kondansatörü.** Regülatör en az 8 µF etkin kapasite istiyor. Zincir 10 µF’tan 4,21 µF bırakıyor. Eğrisi daha yatık bir parça (5 V’ta %20 kayıp) 10 · 0,80 · 0,90 · 0,85 = 6,12 µF verir; iki tanesi 12,2 µF eder.
2. **Boncuk ve 10 nF.** Rezonans 2,5 MHz, anahtarlama 2,4 MHz: filtre dalgalanmayı 10 dB’ye kadar, yani 10^(10 / 20) = 3,16 katına kadar büyütüyor. Toprağa, 2 Ω ile seri 1 µF eklenir: kazanç 5 dB’lik zayıflatmaya döner.
3. **Boncuğun akımı.** ADC kolu 100 mA çekiyor: 3 A’in %3,3’ü, %20 kuralının çok içinde. Aynı boncuk bütün 5 V hattına (1,5 A, anma akımının yarısı) konsaydı 100 MHz’teki 100 Ω’u 10 Ω’a inerdi.
4. **Elektrolitik.** Bobinin dibinde ortam 85 °C: 8000 saat, 11 ay. Kartın serin köşesinde, 55 °C’de 2000 · 2⁵ = 64 000 saat = 7,3 yıl eder.

## Sık yapılan hatalar

- Kondansatörü etiket değeriyle hesaba katmak; DC öngerilim eğrisine, toleransa ve sıcaklığa bakmamak.
- "X7R" kodundan gerilim davranışını beklemek; zamanlama ve filtrede sınıf 2 kullanmak; yeni lehimlenmiş kartta ölçülen kapasiteyi kalıcı saymak.
- Elektrolitiği sıcak bir parçanın dibine koymak; ömrünü oda sıcaklığıyla hesaplamak; gerilim payından ömür beklemek.
- Tantalı düşük empedanslı bir hatta yalnızca "%50 kuralı" ile seçmek.
- Yüksek değerli dirençte yalnızca gücü denetlemek; gerilim sınırını unutmak.
- Bobinde yalnızca Isat’a ya da yalnızca Irms’e bakmak; sıcak ortamda da 40 °C’lik artış beklemek.
- Ferrit boncuğu anma akımına yakın kullanmak; arkasındaki kondansatörle rezonansını hesaplamamak.

> [!QUIZ] X7R kondansatörlü bir RC zamanlayıcı, kart lehimlendikten hemen sonra ayarlanıyor. Aylar sonra süreler kısalmış. Neden; ne yaparsınız?
> Lehimleme parçayı Curie sıcaklığının üzerine ısıtır ve kapasiteyi geri getirir: ayar en yüksek değerle yapılmıştır. Parça soğuyunca yaşlanma yeniden başlar: kapasite logaritmik zaman ekseni boyunca düşer, τ = R · C kısalır. Zamanlamada sınıf 1 (C0G) kullanın: yaşlanmaz, sıcaklıkla ±%0,3’ten az değişir.

> [!QUIZ] 5000 saat / 105 °C’lik bir elektrolitik 65 °C’lik ortamda sürekli çalışacak; hedef 10 yıl. Yeter mi? 55 °C’de?
> 65 °C’de 5000 · 2⁴ = 80 000 saat = 9,1 yıl: yetmez. 55 °C’de 5000 · 2⁵ = 160 000 saat = 18,3 yıl çıkar, ama tahmin 15 yılla sınırlıdır: hedef tutar.

> [!QUIZ] 100 V’luk bir hatta 0603, 1 MΩ’luk tek bir direnç var. Güç hesabı ne der; sorun nedir, nasıl çözülür?
> Güç 100² / 1 MΩ = 10 mW’tır: anma gücünün onda biri. Ama 0603’ün gerilim sınırı 75 V’tur ve 1 MΩ, 56,25 kΩ’luk kritik değerin çok üzerindedir: sınırlayan gerilimdir. Seri iki adet 510 kΩ’luk 0603 (her birine 50 V) ya da tek bir 1206 (200 V) kullanın.

> [!QUIZ] Bir bobinde Isat = 3 A, Irms = 2,2 A (40 °C artış). Dönüştürücüde etkin akım 2,5 A, tepe akım 2,8 A; ortam 70 °C. Uygun mu?
> Tepe akım Isat’ın altında, ama etkin akım Irms’in üzerindedir: burada sınırlayan Irms’tir. Parça anma akımında bile 70 °C’de Tc = 70 + 40 · 0,00385 · 299,5 = 70 + 46,1 = 116,1 °C olur; 2,5 A daha da ısıtır, nüve kayıpları bunun üzerine gelir. Irms’i daha yüksek bir bobin seçin.

> [!QUIZ] 100 Ω’luk boncuğun (405 nH) arkasına 10 nF yerine 100 nF koydunuz; dönüştürücü 800 kHz’te anahtarlıyor. Ne beklersiniz?
> Kapasite on katına çıkınca rezonans √10 katı düşer: 2,501 MHz / √10 = 791 kHz, anahtarlama frekansının hemen yanı. Boncuk orada neredeyse ideal bir bobindir; sönümsüz filtre dalgalanmayı 10–15 dB büyütür. Sönüm kolu ekleyin ya da rezonansı anahtarlama frekansının çok altına taşıyın.

## Kontrol listesi

- Her kondansatörün etkin kapasitesi yazıldı: DC öngerilim eğrisi, tolerans, sıcaklık; değerin kendisi önemliyse sınıf 1.
- Elektrolitiklerin ömrü, durdukları yerin sıcaklığı ve dalgalanma akımıyla hesaplandı; sıcak parçalardan uzaktalar.
- Tantallarda DC + dalgalanma + geçici olaylar anma geriliminin 0,5–0,6 katını geçmiyor; düşük empedanslı hatta açılış darbesi ya da yumuşak kalkış düşünüldü.
- Her dirençte güç sınırı ve gerilim sınırı ayrı ayrı denetlendi; ölçüm ve geri besleme bölücülerinin bütçesi tolerans, sıcaklık katsayısı ve kaymayla toplandı.
- Bobinlerde Isat tepe akımın, Irms etkin akımın üzerinde; sıcak ortam ve nüve kayıpları hesaba katıldı.
- Ferrit boncuklar anma akımının yaklaşık %20’sinde çalışıyor; boncuk ile kondansatörün rezonansı anahtarlama frekansıyla karşılaştırıldı ve sönümlendi.

## Sırada ne var?

Parçaların gerçekte ne verdiğini bilen, onlarla bir yükü de güvenle anahtarlar. Sıradaki ders: [[lesson:driving-loads|Yük sürmek: transistör, röle ve motor]].
`,
    en: `
## Why it matters

The value on the schematic is one point on a family of curves: it was measured at one temperature, voltage and frequency, when the part was new. The lesson on [[lesson:circuit-basics|circuit calculation basics]] treated R, L and C as ideal; a real part also has a temperature, a voltage, a current, a frequency and an age. Five classic surprises:

- **A 10 µF capacitor is 4 µF in the circuit:** DC voltage, tolerance and temperature add up.
- **A resistor fails far below its rated power:** what was exceeded is the voltage limit, not the power.
- **An inductor saturates:** at the peak current its inductance drops.
- **A ferrite bead makes the ripple larger:** it resonates with the capacitor behind it.
- **An electrolytic capacitor dries out:** next to a hot part its life shrinks from years to months.

> [!NOTE] Rail voltages, ambient temperatures, currents and the capacitance losses read from "the manufacturer’s curve" are example values; they are marked where they are used. The limits and rules come from these documents: Kyocera AVX (dielectric specifications for C0G and X7R; voltage derating for tantalum), Murata (capacitor FAQ pages), Nippon Chemi-Con (lifetime of aluminium electrolytic capacitors), Vishay (tantalum technical note 40246; CRCW e3 and TNPW e3 datasheets), Coilcraft (document 361) and Analog Devices ("Ferrite Beads Demystified"). They are the values of individual manufacturers; the datasheet of your own part comes first.

## Every part has an equivalent circuit

Besides the ideal element, a real part carries elements you did not ask for; the equivalent circuit tells which of them dominates at which frequency.

- **A capacitor** is a series R-L-C circuit: the capacitance, the equivalent series resistance (ESR) and the equivalent series inductance (ESL). Above its self-resonant frequency (SRF) it behaves like an inductor; the details are in the lesson on [[lesson:pdn|power distribution and decoupling]].
- **An inductor** has a winding resistance (DCR) and a winding capacitance: at low frequency it is a resistor, and above its own self-resonance it behaves like a capacitor.
- **A resistor** is made real by its limits: a power limit, a voltage limit and a value that changes with temperature (the temperature coefficient).

An example with the part of that lesson: a 100 nF capacitor with a mounted ESL of 0.6 nH. At 1 MHz the reactance of the capacitance is 1.592 Ω and that of the ESL only 3.77 mΩ. At 100 MHz it is the other way round: 15.92 mΩ against 377 mΩ; the part is now a 0.6 nH inductor. The two are equal at 20.55 MHz. [[calc:rc?mode=x&xF=1M&xF_u=Hz&xL=0.6n&xL_u=H&xC=100n&xC_u=farad|1 MHz: capacitive]] [[calc:rc?mode=x&xF=100M&xF_u=Hz&xL=0.6n&xL_u=H&xC=100n&xC_u=farad|100 MHz: inductive]]

[[fig:real-parts]]

## Ceramic capacitors: class 1 and class 2

The dielectric decides how a ceramic capacitor (MLCC) behaves:

| Property | Class 1 (e.g. C0G/NP0) | Class 2 (e.g. X7R, X5R) |
|---|---|---|
| Dielectric | calcium zirconate based, low dielectric constant | barium titanate based, high dielectric constant |
| With temperature | C0G: 0 ± 30 ppm/°C; less than ±0.3 % from −55 °C to +125 °C | X7R: within ±15 % from −55 °C to +125 °C, not linear |
| With voltage | no DC-bias effect | capacitance falls as the DC voltage rises; it depends on the AC voltage too |
| With time | no ageing (C0G: less than ±0.1 % over its life) | ages: the capacitance falls with time |
| Values | small values only | large values |
| Used for | oscillators, tuning, filters, coupling, matching | bypass, smoothing, decoupling, coupling |

- **What does the code say?** "C0G" or "X7R" describes only the behaviour over temperature; the temperature range and the limit of each code are read in the datasheet. Voltage, frequency and time are not in the code.
- **DC bias:** usually the largest item in class 2; its curve is in [[lesson:advanced-topics|a first look at advanced topics]], how to account for it in [[lesson:pdn|power distribution and decoupling]]. The reason: barium titanate has a Curie temperature of about 125 °C; below it the crystal has a spontaneous polarisation; a DC field ties that polarisation down, and it can no longer follow the signal.
- **AC voltage:** in Murata’s example a part with a nominal 2.2 µF reads 1.66 µF at 10 mV RMS (1.66 / 2.2 = 0.75). The nominal value is defined at one set of measuring conditions: temperature, DC and AC voltage, frequency, and the time since the part was last heated.
- **Ageing:** the capacitance of class 2 parts falls with time, almost linearly on a logarithmic time axis: fast at first, then ever more slowly. Heating above the Curie temperature (soldering, for example) restores it; ageing starts again when the part cools. That is why a freshly soldered board measures high.
- **Ripple current and cracks:** a ceramic capacitor has no ripple-current rating; its self-heating is checked in the circuit and kept below 20 °C. Its body cracks when the board flexes; where to put it and which way round is in the lesson on [[lesson:mechanical-integration|mechanical integration]].

**The effective-capacitance chain.** A 10 µF, ±10 %, X7R part on a 5 V rail; the manufacturer’s curve shows a loss of 45 % at 5 V (example values):

\`\`\`
Value on the label                     10 µF
DC bias (from the curve)   × 0.55      5.5 µF
Tolerance, low end         × 0.90      4.95 µF
Temperature, X7R limit     × 0.85      4.21 µF
\`\`\`

42 % of the label is left; ageing takes a little more. Remedies: a part with a flatter curve (a larger case or a higher rated voltage), a second part in parallel, or class 1 where the value itself matters (timing, filters, oscillators).

## Electrolytic capacitors: life is measured in temperature

An aluminium electrolytic capacitor is a part that wears out: its electrolyte slowly escapes through the rubber seal; the capacitance falls and tan δ (the ESR) rises. The datasheet gives the life in hours at the upper category temperature. For every 10 °C of temperature rise the life halves:

\`\`\`
Lx = Lo · 2^((To − Tx) / 10)
\`\`\`

Lo is the life specified at the temperature To; Tx is the actual ambient temperature. A 2000-hour, 105 °C part (an example) that runs 8760 hours a year lasts 2000 · 2² = 8000 hours (0.91 years) at 85 °C, 2000 · 2⁴ = 32 000 hours (3.65 years) at 65 °C and 2000 · 2⁶ = 128 000 hours (14.6 years) at 45 °C.

- **The limits of the rule:** the relation is an approximation of the Arrhenius law and does not hold exactly over every range. In the calculation Tx is taken as at least 40 °C and the estimate is capped at 15 years: at 40 °C the result is 2000 · 2^6.5 = 181 000 hours (20.7 years), and 15 years is what you write down. The result is an estimate, not a guarantee.
- **Voltage and leakage:** working below the rated voltage has a negligible effect on the life: voltage margin does not buy life. Leakage current, for its part, enters the sleep budget of a battery-powered device ([[lesson:low-power|battery-powered and low-power design]]).
- **Ripple current heats the core:** ΔT = (Ix / Io)² · ΔTo, with Io the rated ripple current and ΔTo the temperature rise it causes. For surface-mount and radial types the life is multiplied by a further 2^(−ΔT / 5): every 5 °C of self-heating halves it once more. At half the rated current and with ΔTo = 5 °C (an example) ΔT = 0.25 · 5 = 1.25 °C and the factor is 2^(−0.25) = 0.84.
- **Placement:** keep the capacitor away from the inductor, the regulator and other hot parts; Tx is the temperature inside the enclosure, at the place where the part sits ([[lesson:thermal|thermal design]]). A place that is 20 °C cooler gives four times the life.

## Tantalum capacitors: why so much voltage margin?

A solid tantalum capacitor (with MnO₂ electrolyte) fails as a short circuit ([[lesson:advanced-topics|a first look at advanced topics]]). The voltage margin here, the derating, is there to make that failure rare. Polymer types have rules of their own, to be read in their datasheets.

- **The voltage that counts:** DC voltage + ripple + transients; the sum must not exceed the rated voltage. The full rated voltage applies from −55 °C to +85 °C; then it falls linearly, to 2/3 at +125 °C: a 10 V part is a 6.7 V part there.
- **The recommendation (Vishay):** a working voltage of 0.5 to 0.6 of the rated voltage: a 6.3 V part on a 3.3 V rail, 10 V on 5 V, 25 V on 12 V, 35 V on 15 V, and 50 V or two parts in series on 24 V. Be more cautious still with parts rated 35 V and above. The aim is to make dielectric breakdown at switch-on and switch-off less likely and to improve long-term reliability.
- **What is the failure rate defined with?** The reference failure rate of a commercial MnO₂ tantalum (1 % per 1000 hours) is defined at 85 °C, at the rated voltage and with a series resistance of 1 Ω per applied volt. A lower voltage, a lower temperature or more series resistance reduces it very significantly.
- **The dangerous case is a low-impedance source.** Kyocera AVX’s first example: on a 3.2 V battery rail of very low impedance a 6.3 V part sees a surge of 10.7 A, while the part is tested with 8.7 A. A margin of 50 % is not enough there and a 10 V part is needed; a soft-start circuit, on the other hand, removes the surge. Behind a DC/DC converter that limits the current to about 1 A, a margin of 20 % can do. "At least 50 %" is a rule of thumb, not a law.

## Resistors: power, voltage and accuracy

A chip resistor has two separate limits: its **rated power** and its **operating voltage limit**. The rated power (P70) is valid up to 70 °C ambient; above that it falls along the derating curve of the datasheet ([[lesson:circuit-basics|circuit calculation basics]]). Because P = U² / R, a small resistance reaches the power limit first and a large one the voltage limit; the two meet at the critical resistance: R = U² / P. Values of the Vishay CRCW e3 (thick film):

| Case size | Rated power P70 | Voltage limit | Critical resistance |
|---|---|---|---|
| 0402 | 0.063 W | 50 V | 39.7 kΩ |
| 0603 | 0.10 W | 75 V | 56.25 kΩ |
| 0805 | 0.125 W | 150 V | 180 kΩ |
| 1206 | 0.25 W | 200 V | 160 kΩ |

For 0603: 75² / 0.10 = 56.25 kΩ. An 0603 resistor larger than that reaches its voltage limit long before its rated power: at 1 MΩ, 75 V is only 75² / 1 MΩ = 5.6 mW. **A high-voltage example:** in a divider that measures a 400 V DC rail the upper arm is 3 MΩ and carries nearly all of the voltage. Its power is 53.33 mW: with a 2× margin the calculator suggests 1/8 W, so by power an 0805 will do. But 400 V is far above the 150 V limit of an 0805: the calculator checks the power only. Make the upper arm three 1 MΩ resistors in series: each sees 400 / 3 = 133 V. [[calc:ohm?pair=PV&P=0.1&P_u=W&V=75&V_u=V|0603: 0.1 W and 75 V]] [[calc:ohm?pair=VR&V=400&V_u=V&R=3M&R_u=ohm|400 V and 3 MΩ: 53.33 mW]] [[calc:combine?k=R&v1=1M&v2=1M&v3=1M|3 × 1 MΩ in series]]

[[fig:resistor-limits]]

**The error budget.** The value of a resistor moves by its tolerance + its temperature coefficient × the temperature difference + its drift over time. For an example difference of 40 K:

| Item | Thick film (CRCW e3) | Thin film (TNPW e3) |
|---|---|---|
| Tolerance | ±1 % | ±0.1 % |
| Temperature coefficient × 40 K | 100 ppm/K: ±0.4 % | 25 ppm/K: ±0.1 % |
| Total per resistor | ±1.4 % | ±0.2 % |
| Output of a 10 kΩ / 4.7 kΩ divider on 12 V, worst case | ±1.91 % | ±0.272 % |

Drift comes on top: for thick film at most 1 % after 1000 hours at rated power at 70 °C; for thin film, read it in the datasheet. If both resistors of a divider move the same way the ratio does not change; in the worst case they move in opposite directions. Enter the total of the budget in the tolerance field of the calculator: with thick film, instead of 3.837 V the output lies between 3.764 V and 3.9102 V. Thin film is worth it where the ratio enters the result directly: measurement and reference dividers, gain resistors ([[lesson:analog-chain|analog measurement chain]]); for a pull-up or an LED resistor it is wasted. [[calc:divider?mode=analyse&vin=12&vin_u=V&r1=10k&r1_u=ohm&r2=4k7&r2_u=ohm&rl=&rl_u=ohm&rtol=1.4&rtol_u=pct&vtol=0&vtol_u=pct|Thick film: ±1.4 %]] [[calc:divider?mode=analyse&vin=12&vin_u=V&r1=10k&r1_u=ohm&r2=4k7&r2_u=ohm&rl=&rl_u=ohm&rtol=0.2&rtol_u=pct&vtol=0&vtol_u=pct|Thin film: ±0.2 %]]

## Inductors: two separate current ratings

The datasheet of a power inductor gives two currents, and they limit different things. On some parts Isat is the lower of the two, on many it is Irms; the lower one limits the application.

- **Saturation current (Isat):** the current at which the inductance has fallen by the amount stated in the datasheet below its value without DC current, because the core saturates. It limits the **peak current**.
- **Heating current (Irms):** the DC current that raises the temperature of the part by a stated amount above a 25 °C ambient through its I²R loss, measured in still air without a heat sink. The limit is typically a rise of 15 °C for chip inductors and 40 °C for power inductors. It limits the **rms current**.

**Peak current.** In the 12 V → 3.3 V / 2 A buck of the lesson on [[lesson:power-layout|power supply layout]] (500 kHz, 30 % ripple) the inductor is at least 7.975 µH, the ripple 600 mA and the peak current 2.3 A: Isat has to be above 2.3 A and Irms above 2 A. The ripple is inversely proportional to the inductance: if the inductance of a saturating inductor falls to half, the ripple becomes 1.2 A and the peak current 2 + 1.2 / 2 = 2.6 A. [[calc:dcdc?top=buck&vin=12&vin_u=V&vout=3.3&vout_u=V&iout=2&iout_u=A&f=500&f_u=kHz&r=30&r_u=pct&eff=90&eff_u=pct&dv=20&dv_u=mV|12 V → 3.3 V / 2 A: peak 2.3 A]]

**In a hot ambient.** The rated temperature rise is for a 25 °C ambient. As the ambient gets hotter the resistance of the copper rises and the same current heats more. Coilcraft’s relations (Ta ambient, Tr rated rise, Tc part temperature):

\`\`\`
Tc = Ta + Tr · 0.00385 · (229.5 + Ta)
DCR(T) = DCR(25 °C) · (1 + 0.00385 · (T − 25))
\`\`\`

An inductor with Tr = 40 °C in an 85 °C ambient (an example) reaches Tc = 85 + 40 · 0.00385 · 314.5 = 85 + 48.4 = **133.4 °C** at its rated current: the rise is 48.4 °C, not 40 °C. At that temperature the DCR is 1 + 0.00385 · 108.4 = 1.42 times its value at 25 °C. Core losses come on top: the Irms rating does not include AC (core) losses, and the ESR measured at small signal is not the loss at the operating current.

## Ferrite beads: an inductor that behaves like a resistor

The impedance of a ferrite bead passes through three regions as the frequency rises: inductive, resistive and capacitive. It filters in the resistive region (above the crossover frequency where reactance equals resistance): it turns the noise into heat. The 100 MHz impedance in the datasheet comes with two conditions.

**1. DC current saturates the core.** At 50 % of the rated current the inductance can fall by up to 90 %. Analog Devices’ examples at 100 MHz: a 100 Ω, 3 A bead in 0603 falls from 100 Ω to 10 Ω at half its rated current, a 70 Ω, 6 A bead in 1812 from 70 Ω to 15 Ω. The guideline: for filtering, use a bead at about 20 % of its rated current. The rated current only says how much current the part survives for a given temperature rise.

**2. Bead and capacitor form an LC filter.** It peaks if its resonance lies below the crossover frequency of the bead: there the bead is still an almost ideal inductor (for the 100 Ω bead the resistive part matters only above about 20–30 MHz). Typical resonances lie between 0.1 and 10 MHz, the band in which DC/DC converters switch. The example: the 100 Ω bead with 10 nF shows up to 10 dB of gain at about 2.5 MHz; a 2.4 MHz ripple is not attenuated but amplified. Undamped filters peak by 10–15 dB.

The inductance that gives this frequency can be calculated back (it is not a measured value): L = 1 / ((2π · 2.5 MHz)² · 10 nF) ≈ 405 nH. With these values the calculator finds **2.501 MHz**. If DC current takes the inductance down to a tenth (40.5 nH) the resonance moves to 7.908 MHz: the frequencies in between are no longer filtered. [[calc:rc?mode=lc&lcL=405n&lcL_u=H&lcC=10n&lcC_u=farad&lcR=&lcR_u=ohm|405 nH and 10 nF: 2.501 MHz]] [[calc:rc?mode=lc&lcL=40.5n&lcL_u=H&lcC=10n&lcC_u=farad&lcR=&lcR_u=ohm|40.5 nH: 7.908 MHz]]

[[fig:bead-filter]]

**Three ways of damping:** a resistor in series with the capacitor; a small resistor across the bead; or, usually the best, a large capacitor in series with a resistor, to ground. In the example 1 µF and 2 Ω turned the 10 dB of gain into 5 dB of attenuation. For the LC filter at a power input the same damping branch is in the lesson on [[lesson:emc|EMC]].

## Tolerance, temperature and time: adding up the worst case

The value in the circuit is a product: value on the label × tolerance × temperature × ageing × operating point (voltage, current, frequency).

- **The standard value is an error too.** A cutoff frequency of 1 kHz with 100 nF asks for R = 1 / (2π · 1 kHz · 100 nF) = 1.5915 kΩ. The nearest value is 1.5 kΩ in E12 (−5.75 %), 1.6 kΩ in E24 (+0.534 %) and 1.58 kΩ in E96 (−0.723 %): a denser series is not always closer. [[calc:eseries?x=1.5915k&x_u=ohm&ser=E12|E12: 1.5 kΩ]] [[calc:eseries?x=1.5915k&x_u=ohm&ser=E24|E24: 1.6 kΩ]] [[calc:eseries?x=1.5915k&x_u=ohm&ser=E96|E96: 1.58 kΩ]]
- **A time constant:** with 10 kΩ ±1 % and 100 nF ±10 %, τ = 1 ms and fc = 159.2 Hz. In the worst case τ lies between 0.99 · 0.90 = 0.891 ms and 1.01 · 1.10 = 1.111 ms. If the capacitor is X7R, temperature adds another ±15 %: 0.891 · 0.85 = 0.757 ms to 1.111 · 1.15 = 1.278 ms. Nearly all of the error comes from the capacitor; a 0.1 % resistor gains nothing. [[calc:rc?mode=rc&rcR=10k&rcR_u=ohm&rcC=100n&rcC_u=farad|10 kΩ and 100 nF: 1 ms]]
- **Which sum?** The worst case adds all items in the same direction. For items that are independent of each other the root of the sum of squares (RSS) is more realistic: √(1² + 10²) = 10.05 %. Ageing is not independent: it pulls all class 2 capacitors down, so it is added directly.

> [!RULE] Design with the effective value in the circuit, not with the value on the label: at the operating voltage, current and temperature, and at the end of life.

## Scenario: a small supply, three surprises

A buck that makes 5 V from 12 V switches at 2.4 MHz. It has a 10 µF X7R at its output and a 2000-hour, 105 °C electrolytic at its input; the 5 V also feeds an ADC through a 100 Ω (3 A) ferrite bead and 10 nF. The output oscillates, the ADC is noisy, and the input capacitor fails early in the life test. The values are examples.

1. **The output capacitor.** The regulator asks for at least 8 µF of effective capacitance. The chain leaves 4.21 µF of the 10 µF. A part with a flatter curve (a loss of 20 % at 5 V) gives 10 · 0.80 · 0.90 · 0.85 = 6.12 µF; two of them make 12.2 µF.
2. **Bead and 10 nF.** The resonance is at 2.5 MHz, the converter switches at 2.4 MHz: the filter amplifies the ripple by up to 10 dB, that is by up to 10^(10 / 20) = 3.16 times. 1 µF in series with 2 Ω is added to ground: the gain turns into 5 dB of attenuation.
3. **The current in the bead.** The ADC branch draws 100 mA: 3.3 % of 3 A, well inside the 20 % guideline. Had the same bead been put in the whole 5 V rail (1.5 A, half its rated current), its 100 Ω at 100 MHz would have fallen to 10 Ω.
4. **The electrolytic.** Right next to the inductor the ambient is 85 °C: 8000 hours, 11 months. In the cool corner of the board, at 55 °C, it is 2000 · 2⁵ = 64 000 hours = 7.3 years.

## Common mistakes

- Counting a capacitor with the value on its label; not looking at the DC-bias curve, the tolerance and the temperature.
- Expecting the code "X7R" to say something about voltage; using class 2 for timing and filters; taking the capacitance measured on a freshly soldered board as permanent.
- An electrolytic right next to a hot part; its life calculated with room temperature; expecting life from voltage margin.
- Choosing a tantalum on a low-impedance rail by the "50 % rule" alone.
- Checking only the power of a high-value resistor and forgetting its voltage limit.
- Looking only at Isat or only at Irms; expecting a 40 °C rise in a hot ambient too.
- A ferrite bead used near its rated current; its resonance with the capacitor behind it never calculated.

> [!QUIZ] An RC timer with an X7R capacitor is trimmed right after the board is soldered. Months later the times have become shorter. Why, and what do you do?
> Soldering heats the part above the Curie temperature and restores its capacitance: the trim was made with the highest value. When the part cools, ageing starts again: the capacitance falls along a logarithmic time axis and τ = R · C gets shorter. Use class 1 (C0G) for timing: it does not age and changes by less than ±0.3 % with temperature.

> [!QUIZ] A 5000-hour, 105 °C electrolytic is to run continuously in a 65 °C ambient; the target is 10 years. Is that enough? And at 55 °C?
> At 65 °C: 5000 · 2⁴ = 80 000 hours = 9.1 years: not enough. At 55 °C the result is 5000 · 2⁵ = 160 000 hours = 18.3 years, but the estimate is capped at 15 years: the target is met.

> [!QUIZ] A single 0603 resistor of 1 MΩ sits across a 100 V rail. What does the power calculation say, what is the problem and how is it solved?
> The power is 100² / 1 MΩ = 10 mW, a tenth of the rated power. But the voltage limit of 0603 is 75 V, and 1 MΩ is far above the critical 56.25 kΩ: the voltage is what limits. Use two 510 kΩ resistors in 0603 in series (50 V each) or a single 1206 (200 V).

> [!QUIZ] An inductor has Isat = 3 A and Irms = 2.2 A (40 °C rise). In the converter the rms current is 2.5 A and the peak current 2.8 A; the ambient is 70 °C. Is it suitable?
> The peak current is below Isat, but the rms current is above Irms: Irms is the limit here. Even at its rated current the part would reach Tc = 70 + 40 · 0.00385 · 299.5 = 70 + 46.1 = 116.1 °C at 70 °C; 2.5 A heats it more, and core losses come on top. Choose an inductor with a higher Irms.

> [!QUIZ] Behind the 100 Ω bead (405 nH) you fit 100 nF instead of 10 nF; the converter switches at 800 kHz. What do you expect?
> Ten times the capacitance lowers the resonance by a factor of √10: 2.501 MHz / √10 = 791 kHz, right next to the switching frequency. There the bead is an almost ideal inductor, and an undamped filter amplifies the ripple by 10–15 dB. Add a damping branch, or move the resonance far below the switching frequency.

## Checklist

- The effective capacitance of every capacitor is written down: DC-bias curve, tolerance, temperature; class 1 where the value itself matters.
- The life of the electrolytics is calculated with the temperature at their place and with the ripple current; they are away from hot parts.
- On tantalums DC + ripple + transients stay within 0.5 to 0.6 of the rated voltage; on a low-impedance rail the switch-on surge or a soft start has been considered.
- For every resistor the power limit and the voltage limit are checked separately; the budget of measurement and feedback dividers adds up tolerance, temperature coefficient and drift.
- For inductors Isat is above the peak current and Irms above the rms current; the hot ambient and the core losses are accounted for.
- Ferrite beads run at about 20 % of their rated current; the resonance of bead and capacitor has been compared with the switching frequency and damped.

## What next?

Whoever knows what the parts really deliver can also switch a load with them safely. The next lesson: [[lesson:driving-loads|Driving loads: transistors, relays and motors]].
`,
  },
};
