import { figureFrom } from '../figures.js';
import { text, rect, path, polygon, poly, arrow, wire, node, ground, terminal, twoTerm, inverter, axes, wave, callout } from '../../ui/svg.js';

const S = {
  tr: {
    alCap: 'Saat kaynaklarının doğruluğu (üstte) ile bazı işlerin istediği doğruluk (altta), aynı logaritmik ppm ekseninde; sol taraf daha doğrudur. Bir kaynak, çubuğu isteğin solunda kalıyorsa o işe yeter. Çubuklar: TCXO ve XO için tipik aralık; seramik rezonatörde ilk doğruluk (±%0,5) ile sıcaklık ve ömür eklenmiş hali (±%1); iç RC’de 30 °C’deki iki örnek (16 MHz’lik osilatör ±%0,5, 48 MHz’lik osilatör ±%4). Kristal, Ethernet’in ±100 ppm’ine ancak tolerans, sıcaklık ve yaşlanma birlikte bütçeye sığarsa yeter; iç RC ve seramik rezonatör full-speed USB’nin ±%0,25’ine tek başına yetmez.',
    alBetter: 'daha doğru',
    alAxis: 'hata, ppm (logaritmik)',
    alTicks: ['0,01', '0,1', '1', '10', '100', '1000', '10⁴ = %1', '10⁵'],
    alTcxo: 'TCXO: ±0,05–5 ppm',
    alXo: 'kristal, XO: ±10–100 ppm',
    alCer: 'seramik rezonatör: ±%0,5–1',
    alRc: 'iç RC, 30 °C: ±%0,5–4',
    alRtc: 'RTC: ±20 ppm ≈ 1,7 s/gün',
    alEth: 'Ethernet: ±100 ppm',
    alUsb: 'full-speed USB cihazı: ±%0,25',
    alUart: 'UART, uç başına: ≈ ±%2',
    pxCap: 'Solda kristalin eşdeğer devresi: Lm (titreşen kütle), Cm (esneklik) ve Rm (kayıplar) seridir; elektrotların kapasitesi C0 bu kola paraleldir. Sağda Pierce osilatörü: mikrodenetleyicinin içinde evirici (geçiş iletkenliği gm) ve onu doğrusal bölgesinde tutan geri besleme direnci RF; dışarıda çıkıştaki seri direnç RExt, giriş ile çıkış arasındaki kristal ve toprağa bağlı yük kondansatörleri CL1 ile CL2. Kesikli çizilen Cs, pinlerin ve kartın kaçak (parazitik) kapasitesidir.',
    pxModel: 'Kristal modeli',
    pxElec: 'elektrotlar',
    pxMass: 'kütle',
    pxElas: 'esneklik',
    pxLoss: 'kayıplar',
    pxXtal: 'kristal',
    tfCap: 'Örnek saat kristalinin (Micro Crystal CM7V-T1A) frekansının sıcaklıkla değişimi; eğri ΔF/F = −0,035 ppm/°C² · (T − 25 °C)² bağıntısından hesaplanmıştır. Frekans dönüm sıcaklığında en yüksektir ve iki yana doğru bir parabol boyunca düşer: −20 °C’de −70,9 ppm, 60 °C’de −42,9 ppm; aralığın uçlarında −40 °C’de −147,9 ppm, 85 °C’de −126,0 ppm. Gölgeli bant ±20 ppm’lik frekans toleransıdır: tolerans eğriyi yukarı ya da aşağı kaydırır.',
    tfAxis: 'ΔF/F (ppm)',
    tfTurn: 'dönüm sıcaklığı: 25 °C',
    tfCold: '−20 °C: −70,9 ppm',
    tfWarm: '60 °C: −42,9 ppm',
  },
  en: {
    alCap: 'The accuracy of clock sources (top) and the accuracy some jobs demand (bottom) on one logarithmic ppm axis; further left is more accurate. A source is good enough for a job when its bar lies to the left of the demand. The bars: the typical range for TCXOs and XOs; for the ceramic resonator the initial accuracy (±0.5 %) and the value with temperature and life added (±1 %); for the internal RC two examples at 30 °C (a 16 MHz oscillator at ±0.5 %, a 48 MHz oscillator at ±4 %). A crystal meets the ±100 ppm of Ethernet only if tolerance, temperature and ageing fit the budget together; an internal RC or a ceramic resonator alone does not meet the ±0.25 % of full-speed USB.',
    alBetter: 'more accurate',
    alAxis: 'error, ppm (log scale)',
    alTicks: ['0.01', '0.1', '1', '10', '100', '1000', '10⁴ = 1 %', '10⁵'],
    alTcxo: 'TCXO: ±0.05–5 ppm',
    alXo: 'crystal, XO: ±10–100 ppm',
    alCer: 'ceramic resonator: ±0.5–1 %',
    alRc: 'internal RC, 30 °C: ±0.5–4 %',
    alRtc: 'RTC: ±20 ppm ≈ 1.7 s/day',
    alEth: 'Ethernet: ±100 ppm',
    alUsb: 'full-speed USB device: ±0.25 %',
    alUart: 'UART, per end: ≈ ±2 %',
    pxCap: 'Left: the equivalent circuit of the crystal: Lm (the vibrating mass), Cm (the elasticity) and Rm (the losses) are in series; C0, the capacitance of the electrodes, lies across that branch. Right: the Pierce oscillator: inside the microcontroller the inverter (transconductance gm) and the feedback resistor RF that keeps it in its linear region; outside, the series resistor RExt at the output, the crystal between input and output, and the load capacitors CL1 and CL2 to ground. Cs, drawn dashed, is the stray capacitance of the pins and the board.',
    pxModel: 'Crystal model',
    pxElec: 'electrodes',
    pxMass: 'mass',
    pxElas: 'elasticity',
    pxLoss: 'losses',
    pxXtal: 'crystal',
    tfCap: 'Frequency against temperature for the example watch crystal (Micro Crystal CM7V-T1A); the curve is calculated from ΔF/F = −0.035 ppm/°C² · (T − 25 °C)². The frequency is highest at the turnover temperature and falls along a parabola on both sides: −70.9 ppm at −20 °C and −42.9 ppm at 60 °C; at the ends of the range −147.9 ppm at −40 °C and −126.0 ppm at 85 °C. The shaded band is the ±20 ppm frequency tolerance: the tolerance shifts the curve up or down.',
    tfAxis: 'ΔF/F (ppm)',
    tfTurn: 'turnover temperature: 25 °C',
    tfCold: '−20 °C: −70.9 ppm',
    tfWarm: '60 °C: −42.9 ppm',
  },
};

// Plain numbers with one decimal for hand-written path data.
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Figure 1: accuracy of the source classes and what some jobs demand, on one logarithmic ppm axis
// ---------------------------------------------------------------------------

function accuracyLadder(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 34; // 0.01 ppm
  const dec = 52; // pixels per decade
  const yAx = 128;
  const X = (ppm) => r1(x0 + (Math.log10(ppm) + 2) * dec);
  // A range with end caps; its label goes on the side that has room.
  const range = (y, from, to, label, right) => path(`M${X(from)},${y - 4}v8M${X(from)},${y}H${X(to)}M${X(to)},${y - 4}v8`, 'wave')
    + text(right ? X(to) + 6 : X(from) - 6, y + 4, label, { anchor: right ? 'start' : 'end' });
  let b = arrow(112, 14, 40, 14) + text(118, 18, s.alBetter, { anchor: 'start' })
    + text(416, 18, s.alAxis, { anchor: 'end' })
    // Sources: TCXO and XO (SiTime), ceramic resonator ±0.5 % and ±1 % with drift (Maxim 2141), internal RC at 30 °C (ST AN5676).
    + range(36, 0.05, 5, s.alTcxo, true)
    + range(56, 10, 100, s.alXo, true)
    + range(76, 5000, 10000, s.alCer, false)
    + range(96, 5000, 40000, s.alRc, false)
    + path(`M${x0},${yAx}H${X(1e5)}`, 'axis');
  s.alTicks.forEach((label, i) => {
    b += path(`M${x0 + i * dec},${yAx}v-5`, 'axis') + text(x0 + i * dec, yAx - 9, label);
  });
  // Demands: the RTC example (±20 ppm), Ethernet, a full-speed USB device (±0.25 %), a UART (±2 % per end).
  [[20, s.alRtc], [100, s.alEth], [2500, s.alUsb], [20000, s.alUart]].forEach(([ppm, label], i) => {
    const y = 148 + i * 16;
    b += arrow(X(ppm), y - 3, X(ppm), yAx + 2) + text(X(ppm) - 6, y, label, { anchor: 'end' });
  });
  return figureFrom(420, 204, s.alCap, b);
}

// ---------------------------------------------------------------------------
// Figure 2: the equivalent circuit of a crystal, and the Pierce oscillator around it
// ---------------------------------------------------------------------------

function pierceFig(lang) {
  const s = S[lang] ?? S.en;
  // Left: C0 across the series branch Lm, Cm, Rm.
  const [xa, xb] = [22, 138];
  const yP = 84; // C0
  const yS = 124; // series branch
  let b = text(80, 16, s.pxModel, { cls: 'title' })
    + text(80, 55, s.pxElec)
    + twoTerm('C', xa, yP, xb, yP, { name: 'C0' })
    + path(`M${xa},${yP}V${yS}M${xb},${yP}V${yS}`, 'wire')
    + wire([9, yS], [xa, yS]) + wire([xb, yS], [151, yS])
    + twoTerm('L', xa, yS, 66, yS, { name: 'Lm', flip: true })
    + twoTerm('C', 66, yS, 94, yS, { name: 'Cm', flip: true })
    + twoTerm('R', 94, yS, xb, yS, { name: 'Rm', flip: true })
    + node(xa, yS) + node(xb, yS) + terminal(9, yS) + terminal(151, yS)
    + text(44, 160, s.pxMass) + text(116, 160, s.pxLoss) + text(80, 174, s.pxElas);
  // Right: the inverter with RF inside the microcontroller; RExt, the crystal, CL1 and CL2 outside; Cs dashed.
  const xi = 226; // input column
  const xo = 370; // output column
  const yi = 58; // inverter
  const yp = 86; // pins
  const yx = 152; // crystal
  const yg = 200; // ground rail
  b += rect(196, 8, 204, yp - 8, 'soft', ' rx="4"') + text(204, 23, 'MCU', { anchor: 'start' })
    + wire([xi, yx], [xi, yi], [283, yi]) + inverter(283, yi) + wire([313, yi], [xo, yi], [xo, yp])
    + wire([250, yi], [250, 34]) + twoTerm('R', 250, 34, 346, 34, { name: 'RF' }) + wire([346, 34], [346, yi])
    + node(250, yi) + node(346, yi)
    + text(298, 81, 'gm', { cls: 'sym' })
    + text(xi + 6, 81, 'OSC_IN', { anchor: 'start' }) + text(xo - 6, 81, 'OSC_OUT', { anchor: 'end' })
    + twoTerm('R', xo, yp, xo, yx, { name: 'RExt' })
    + twoTerm('X', xi, yx, xo, yx) + node(xi, yx) + node(xo, yx)
    + text(298, 177, s.pxXtal)
    + poly([[246, yx], [246, 124]], 'wire dash') + twoTerm('C', 246, 124, 350, 124, { name: 'Cs', dashed: true })
    + poly([[350, 124], [350, yx]], 'wire dash') + node(246, yx) + node(350, yx)
    + twoTerm('C', xi, yx, xi, yg, { name: 'CL1', flip: true }) + twoTerm('C', xo, yx, xo, yg, { name: 'CL2' })
    + wire([xi, yg], [xo, yg]) + node(298, yg) + ground(298, yg);
  return figureFrom(420, 222, s.pxCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: frequency against temperature of the example tuning-fork crystal, with its tolerance band
// ---------------------------------------------------------------------------

/** ΔF/F in ppm at the temperature t in °C: the parabola of the Micro Crystal CM7V-T1A datasheet (turnover at 25 °C). */
const forkDeviation = (t) => -0.035 * (t - 25) ** 2;

function tuningForkTemp(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 56; // −40 °C
  const yBot = 184; // −175 ppm
  const X = (t) => r1(x0 + (t + 40) * 2.72);
  const Y = (ppm) => r1(44 - ppm * 0.8);
  const temps = Array.from({ length: 126 }, (_, i) => i - 40); // −40 … 85 °C
  const shifted = (ppm) => temps.map((t) => [X(t), Y(forkDeviation(t) + ppm)]);
  let b = polygon([...shifted(20), ...shifted(-20).reverse()], 'zone') // the ±20 ppm tolerance
    + path(`M${x0},${Y(0)}H${X(85)}`, 'ext')
    + axes(x0, yBot, 340, 160)
    + wave(shifted(0));
  [0, -50, -100, -150].forEach((ppm) => {
    b += path(`M${x0},${Y(ppm)}h-4`, 'axis') + text(x0 - 7, Y(ppm) + 4, String(ppm).replace('-', '−'), { anchor: 'end' });
  });
  [[-40, '−40'], [-20, '−20'], [0, '0'], [25, '25'], [60, '60'], [85, '85 °C']].forEach(([t, label]) => {
    b += path(`M${X(t)},${yBot}v4`, 'axis') + text(X(t), yBot + 15, label);
  });
  const [cold, warm] = [-20, 60];
  b += text(8, 14, s.tfAxis, { anchor: 'start' })
    + text(X(25), 16, s.tfTurn)
    // The labels stand inside the parabola, a little below their points, clear of the tolerance band.
    + callout(X(cold), Y(forkDeviation(cold)), 142, Y(forkDeviation(cold)) + 12, s.tfCold, { anchor: 'start' })
    + callout(X(warm), Y(forkDeviation(warm)), 286, Y(forkDeviation(warm)) + 12, s.tfWarm, { anchor: 'end' })
    + node(X(25), Y(0)) + node(X(cold), Y(forkDeviation(cold))) + node(X(warm), Y(forkDeviation(warm)));
  return figureFrom(420, 206, s.tfCap, b);
}

export default {
  figures: { 'accuracy-ladder': accuracyLadder, pierce: pierceFig, 'tuning-fork-temp': tuningForkTemp },
  body: {
    tr: `
## Neden önemli?

Karttaki bütün zamanlama tek bir kaynaktan türer: işlemcinin komutları, UART’ın bit süresi, USB’nin veri hızı, ADC’nin örnekleme anı, takvim saati. Saat kaynağı birkaç ucuz parçadır ve çoğu zaman bir referans tasarımdan kopyalanır; hatası ise geç ortaya çıkar ve pahalıya patlar. Beş klasik arıza:

- **Başlamayan osilatör:** kart tezgâhta çalışır; sahada, sıcaklık uçlarında ya da seri üretimdeki bazı kartlarda kristal salınmaya başlamaz.
- **Kayan saat:** gerçek zaman saati (RTC) ayda dakikalarca geri kalır.
- **Bozuk UART verisi:** iki ucun saatleri, bir çerçevenin kaldırabileceğinden fazla ayrılmıştır.
- **Tanınmayan USB cihazı:** iç osilatör USB’nin istediği doğruluğu tutmaz; bilgisayar cihazı tanımaz.
- **Gürültülü ADC:** örnekleme saatindeki titreşim (jitter) ölçüme gürültü olarak girer.

Bu ders saat kaynağını baştan sona ele alır: ne kadar doğruluk gerektiği (ppm), kaynak türleri, kristalin ve Pierce osilatörünün çalışması, yük kondansatörleri, kazanç payı, sürme seviyesi (drive level), 32,768 kHz’lik saat kristali, hazır osilatör (XO), titreşim ve yerleşim.

> [!NOTE] Dersin örnek kristali Micro Crystal CM7V-T1A’dır (32,768 kHz); sayıları kendi veri sayfasındandır. Kaçak kapasiteler (3, 4 ve 5 pF), seçilen osilatör kipleri ve senaryodaki kart örnek değerlerdir; kendi kristalinizin ve mikrodenetleyicinizin veri sayfası önce gelir. Kurallar ve sayısal örnekler şu belgelerdendir: ST AN2867 (osilatör tasarım kılavuzu), AN4879 (USB) ve AN5676 (iç RC osilatörler); TI SLAA322D (32 kHz kristal osilatörler), SNLA290 (Ethernet için kristal seçimi) ve SLYT379 (saat titreşimi); Microchip AN2648 (32,768 kHz kristal osilatörler) ve tinyAVR 1-serisi veri sayfası; Maxim uygulama notu 2141 (UART); NXP AN13527 (kristalsiz USB); SiTime’ın osilatör terimleri sözlüğü.

## Ne kadar doğruluk gerekiyor?

Frekans hatası milyonda bir (ppm) ile yazılır: 1 ppm = 10⁻⁶. Zaman tutan bir saatte ppm doğrudan süreye çevrilir: bir gün 86 400 s olduğundan 1 ppm, günde 0,0864 s eder. 32,768 kHz’lik bir kristalde ±20 ppm, 655,4 mHz’lik bir frekans sapmasıdır; saat günde 1,728 s, ayda 51,84 s, yılda 630,7 s kayar. [[calc:crystal?mode=ppm&f=32.768&f_u=kHz&ppm=20&ppm_u=ppm|±20 ppm kaç saniye eder?]]

| Uygulama | İstenen doğruluk | Kaynak |
|---|---|---|
| UART, 8 veri biti | iki ucun toplam farkı: sorunsuz bir hatta yaklaşık ±%3,3, zor bir hatta ±%2 (Maxim); alıcının kendi hatası için önerilen sınır ±%2 (tinyAVR) | Maxim uygulama notu 2141; Microchip tinyAVR 1-serisi veri sayfası |
| Full-speed USB cihazı | veri hızında ±%0,25 (2500 ppm) | NXP AN13527 |
| Ethernet | referans saatte toplam ±100 ppm; bütün hata kaynakları dahil | TI SNLA290 (IEEE 802.3) |
| Gerçek zaman saati (RTC) | ürün belirler: ±20 ppm, günde 1,728 s demektir | yukarıdaki hesap |

- **UART neden hoşgörülü?** Alıcı her başlangıç bitinde yeniden eşzamanlanır; hata yalnızca tek bir çerçeve (başlangıç biti, 8 veri biti, bitiş biti) boyunca birikir (Maxim 2141). Her biti 16 kez örnekleyen bir alıcı (tinyAVR 1-serisi; 8 veri biti, eşlik biti yok) kendi baud hızının %95,36’sı ile %104,58’i arasındaki hızları kabul eder. Önerilen ±%2, toplam hatanın iki uç arasında eşit bölüşüldüğünü varsayar; 9 ya da 10 bitte ±%1,5’e iner, 5 bitte ±%3’e çıkar.
- **Hata iki uç arasında bölüşülür.** Standart, ucuz bir seramik rezonatör ±%0,5 doğrudur; sıcaklık ve ömür boyunca ±%0,5 daha kayar (Maxim 2141). İki uçta da böyle bir rezonatör varsa fark en çok (0,5 + 0,5) · 2 = %2 olur: zor hattın sınırı. Mikrodenetleyicinin baud hızı bölücüsü kendi hatasını ekleyebilir; o da aynı bütçeye girer. Örnek: 16 MHz’lik bir saatten 115 200 baud istenirse bölücü 9 olur ve gerçek hız 111 111 baud’dur: hata −%3,55, yani tek başına önerilen ±%2’nin üzerinde; aynı saatten 9600 baud’un hatası +%0,16’dır. [[calc:uart?f=16&f_u=MHz&baud=115200|16 MHz’ten 115 200 baud]]
- **Hata bütçesi:** dar bir istekte kalemler toplanır: frekans toleransı (25 °C’deki ilk sapma; ör. ±20, ±50 ya da ±100 ppm olarak sipariş edilir), sıcaklık aralığındaki kararlılık, yaşlanma (aylar ve yıllar içindeki kayma; tipik olarak yılda ±3 ile ±5 ppm) ve yük kapasitesi hatası. TI’ın Ethernet örneği: 100 − 8 (bileşen toleransı) − 5 yıl · 3 ppm = ±77 ppm, tolerans ile kararlılığa kalır; ±20 ppm toleranslı, ±50 ppm kararlılıklı bir kristal bunu karşılar (TI SNLA290).

## Kaynak türleri

| Kaynak | Doğruluk | Artısı ve eksisi | Ne zaman |
|---|---|---|---|
| İç RC osilatör | 30 °C’de ±%0,5 (16 MHz’lik bir örnek) ile ±%4 (48 MHz’lik bir örnek); −40 ile 125 °C arasında bozulur | dış parça istemez, kristal osilatöründen hızlı başlar ve az tüketir; en kaba kaynaktır | sıcaklık aralığı darsa UART; ayarlanırsa USB cihazı |
| Seramik rezonatör | ±%0,5; sıcaklık ve ömürle ±%0,5 daha | iç RC’den doğru, kristalden kabadır; kuvarstan hızlı başlar | UART, genel zamanlama |
| Kristal ve mikrodenetleyicinin osilatörü | onlarca ppm: tolerans ör. ±20 ppm; üzerine sıcaklık ve yaşlanma gelir | yük kondansatörleri, kazanç payı, sürme seviyesi ve yerleşim tasarımcının işidir | USB, Ethernet, RTC |
| Hazır osilatör (XO) | tipik ±10 ile ±100 ppm | kristal ve osilatör devresi tek kılıftadır, dış parça istemez; kendi beslemesi ve çıkış hattı vardır | kristalin yetmediği durumlar (aşağıda) |
| TCXO | ±0,05 ile ±5 ppm | sıcaklık telafisi kılıfın içindedir | kristalin sıcaklık kayması bütçeye sığmıyorsa |

Aynı ailenin iki üyesi daha vardır (SiTime): **VCXO**’nun frekansı bir kontrol gerilimiyle çekilir (tipik aralık ±50 ile ±200 ppm); **OCXO** rezonatörünü ısıtılan bir muhafazada tutar ve 0,05 ile 200 ppb arasına iner (ppb: milyarda bir).

[[fig:accuracy-ladder]]

- **Kristalsiz USB:** cihaz, bilgisayarın gönderdiği çerçeve başlangıcı (SOF) paketlerinin zamanlamasını ölçer ve iç osilatörünü ona göre ayarlar; ±%0,25 böylece kristalsiz tutulur (NXP AN13527; ST AN4879’da veri akışına eşzamanlanan iç 48 MHz osilatör). Bu, cihaz tarafının çözümüdür: yalnızca 32,768 kHz kristalle ayarlanan bir iç osilatör, bir USB host’u için yeterince doğru değildir (ST AN4879).
- **Saat kristaliyle ayarlanan RC:** donanım, 32,768 kHz kristalini referans alarak MSI RC osilatörünü kendiliğinden ±%0,25’ten iyiye ayarlar (ST AN5676). Hızlı saatin doğruluğunu da o zaman küçük saat kristali taşır.

## Kristal ve Pierce osilatörü

Kuvars kristal mekanik bir rezonatördür; devrede dört elemanla modellenir (ST AN2867): **C0** elektrotların paralel kapasitesi, **Lm** titreşen kütle, **Cm** esneklik, **Rm** kayıplardır. Lm, Cm ve Rm seridir; C0 bu kola paraleldir.

- **Seri ve paralel rezonans:** seri rezonans frekansı (Fs) ile anti-rezonans frekansı (Fa) arasında kristal bir bobin gibi davranır (paralel rezonans bölgesi). Bu bölgede frekansını, uçlarında gördüğü kapasite belirler; bu kapasiteye yük kapasitesi (CL) denir. Üretici bu yüzden kristalin anma frekansına hangi CL ile ulaştığını yazar.
- **Sayılarla:** ST’nin 8 MHz’lik örneğinde (Rm 8 Ω, Lm 14,7 mH, Cm 0,027 pF, C0 5,57 pF) Fs = 7 988 768 Hz, Fa = 8 008 102 Hz’tir. Kristal CL = 10 pF ile 7 995 695 Hz’te salınır; tam 8 MHz için CL = 4,02 pF gerekir. Aradaki fark 8 000 000 − 7 995 695 = 4305 Hz’tir; 4305 Hz / 8 MHz = 538 ppm eder: frekansı kristal kadar, ona gösterilen yük de belirler.
- **Pierce osilatörü** bu kristali mikrodenetleyicinin içindeki bir eviriciyle (yükselteç) salındırır. İç geri besleme direnci RF, eviriciyi doğrusal bölgesinde tutar (tipik olarak 32,768 kHz’te 10–25 MΩ, 10 MHz’te 1–5 MΩ); RExt eviricinin çıkış akımını sınırlar; CL1 ve CL2 yük kondansatörleridir; Cs, pinlerin ve kartın kaçak (parazitik) kapasitesidir.

[[fig:pierce]]

## Yük kondansatörleri

Kristalden bakıldığında iki yük kondansatörü seridir; kaçak kapasite onlara eklenir (ST AN2867). Frekansın doğru olması için devre, kristale tam ayarlandığı CL’yi göstermelidir:

\`\`\`
CL = CL1 · CL2 / (CL1 + CL2) + Cs          CL1 = CL2 ise:  CL1 = CL2 = 2 · (CL − Cs)
\`\`\`

- **ST’nin örneği:** CL = 15 pF ve Cs = 5 pF için CL1 = CL2 = 2 · (15 − 5) = 20 pF. Hesaplayıcı (kondansatörlere C1 ve C2 der) en yakın E12 değerini (18 pF) ve onunla oluşan yükü de gösterir: 18 / 2 + 5 = 14 pF. [[calc:crystal?mode=caps&cl=15&cl_u=pF&cs=5&cs_u=pF|ST’nin örneği: CL = 15 pF, Cs = 5 pF]]
- **Klasik hata:** kondansatörleri CL değerinde seçmek. CL1 = CL2 = 15 pF ile yük 15 / 2 + 5 = 12,5 pF olur: kristalin istediğinden 2,5 pF az. Yük azalınca frekans yükselir, artınca düşer (TI SNLA290).
- **Kaçak kapasite ve ince ayar:** pin ve kart kapasitesi tipik olarak 2–5 pF’tır ve yerleşime bağlıdır (TI SNLA290). Hesaplanan değer bir başlangıçtır: frekans kartta ölçülür ve kondansatörler ayarlanır (ST AN2867); frekans yüksekse büyütülür, düşükse küçültülür.

**Çekilebilirlik (pullability)**, yük kapasitesindeki 1 pF’lık hatanın frekansı kaç ppm kaydırdığıdır (ST AN2867). Yük CL’den uzaklaştığında oluşan frekans çekmesini hesaplayıcı ikinci bağıntıyla bulur:

\`\`\`
çekilebilirlik (ppm/pF) = Cm · 10⁶ / (2 · (C0 + CL)²)
frekans çekmesi (ppm) = Cm · 10⁶ / 2 · (1 / (C0 + CL,gerçek) − 1 / (C0 + CL))          Cm, C0 ve CL pF olarak
\`\`\`

- **Örnek kristalde** (Cm = 3,7 fF = 0,0037 pF; C0 = 1,2 pF) CL = 7 pF için 3700 / (2 · (1,2 + 7)²) = 27,5 ppm/pF, CL = 12,5 pF için 3700 / (2 · (1,2 + 12,5)²) = 9,9 ppm/pF çıkar: yük kapasitesi büyüdükçe kristal daha az çekilir.
- **ST’nin örneği:** 45 ppm/pF’lık bir kristalde ±%5’lik iki 7 pF C0G kondansatörün seri katkısı 3,5 pF ± 0,175 pF’tır; 0,175 · 45 ≈ 7,8 ppm, bir RTC’de günde yaklaşık 0,7 s eder. Yük kondansatörleri bu yüzden sınıf 1 (C0G) seçilir: değerleri sıcaklıkla, gerilimle ve zamanla oynamaz ([[lesson:passives|pasif bileşenlerin gerçek davranışı]]).
- **Doğru değer ve alışkanlık:** örnek kristalin 7 pF’lık seçeneği ve Cs = 3 pF için CL1 = CL2 = 8 pF bulunur; 8,2 pF ile yük 7,1 pF, frekans çekmesi yaklaşık −2,7 ppm olur. Alışkanlıkla 22 pF takılırsa yük 22 / 2 + 3 = 14 pF’a çıkar: 3700 / 2 · (1 / 15,2 − 1 / 8,2) = −103,9 ppm (hesaplayıcı üç anlamlı basamakla −104 ppm gösterir). [[calc:crystal?mode=caps&cl=7&cl_u=pF&cs=3&cs_u=pF&cm=3.7&cm_u=fF&c0=1.2&c0_u=pF|Örnek kristal: CL = 7 pF, Cs = 3 pF]] [[calc:crystal?mode=check&cl=7&cl_u=pF&cs=3&cs_u=pF&c1=22&c1_u=pF&c2=22&c2_u=pF&cm=3.7&cm_u=fF&c0=1.2&c0_u=pF|Aynı kristale 22 pF]]

## Osilatör başlayacak mı? Kazanç payı

Evirici, kristalin kaybını karşılayacak kadar kazanç veremezse salınım başlamaz ya da söner. Kristalin ve yükünün istediği en küçük geçiş iletkenliği (gm), kritik geçiş iletkenliğidir (ST AN2867):

\`\`\`
gm,crit = 4 · ESR · (2π · F)² · (C0 + CL)²          kazanç payı = gm / gm,crit ≥ 5
\`\`\`

- **gm nereden okunur?** Mikrodenetleyicinin veri sayfasından. ST’nin adlandırmasıyla HSE (MHz’lik kristalin osilatörü) için on küsur mA/V, LSE (32,768 kHz kristalinin osilatörü) için birkaç ile birkaç on µA/V düzeyindedir. Bazı veri sayfaları gm yerine en büyük kritik geçiş iletkenliğini verir: Gm,crit,max = gm / 5; koşul o zaman gm,crit ≤ Gm,crit,max olur.
- **ST’nin örneği:** gm = 25 mA/V (bir STM32F1’in HSE osilatörü), 8 MHz, C0 = 7 pF, CL = 10 pF, ESR = 80 Ω: gm,crit = 0,2337 mA/V, kazanç payı 25 / 0,2337 = **107**. [[calc:xtalgm?f=8&f_u=MHz&esr=80&esr_u=ohm&c0=7&c0_u=pF&cl=10&cl_u=pF&src=gm&gm=25&gm_u=mAV|ST’nin 8 MHz örneği]]
- **Bağıntı ne söyler?** gm,crit, ESR ile doğru orantılıdır; C0 + CL toplamının ve frekansın karesiyle büyür. Pay 5’in altındaysa osilatör tezgâhta başlayabilir, ama çalışma koşullarında başlaması garanti değildir: ESR’si ya da CL’si daha düşük bir kristal seçin.
- **ESR sabit değildir; deneyle doğrulayın.** Küçük kılıflı kristallerin ESR’si yüksektir; ESR yaşlanmayla, nemle ve sıcaklıkla değişir, osilatörün gm’si de besleme gerilimi ve sıcaklıkla. Hesaba kristalin en büyük ESR’sini koyun. Deneyde kristale seri bir direnç eklenir ve osilatör başlayamayana kadar büyütülür; başlamayı engelleyen en küçük direnç R_ADD’dir. Güvenlik katsayısı Sf = (R_ADD + ESR) / ESR; HSE için Sf ≥ 5, LSE için Sf ≥ 3 güvenlidir.
- **Başlama süresi:** kuvarsın Q’su yüksektir, seramik rezonatörden yavaş başlar; süre frekans yükseldikçe kısalır. Birkaç MHz’lik bir kristal birkaç ms’de, 32,768 kHz’lik bir kristal 1–5 s’de başlar (ST AN2867); TI’a göre 32 kHz’te birkaç yüz ms ile birkaç saniye olağandır, CL’si ve ESR’si düşük kristaller daha hızlı başlar (SLAA322D).

## Sürme seviyesi ve seri direnç

**Sürme seviyesi (drive level)** kristalde harcanan güçtür: DL = ESR · IQ²; IQ, kristalden geçen akımın etkin değeridir. Sınırı kristalin üreticisi verir; aşılırsa kristal hasar görebilir ya da ömrü kısalır (ST AN2867), aşırı sürme yaşlanmanın nedenlerinden biridir (TI SNLA290). Diyapazon kristallerde sınır 1 µW’tır (TI SLAA322D): ESR 70 kΩ iken bu, yalnızca √(1 µW / 70 kΩ) = 3,78 µA’lik bir akım demektir.

- **Seri direnç (RExt)** sürme seviyesini sınırlar; CL2 ile bir alçak geçiren süzgeç de kurar: osilatör bir üst harmonikte (overtone) değil, temel frekansta başlar. Sürme seviyesi sınırın içindeyse RExt önerilmez (0 Ω). Başlangıç değeri CL2’nin reaktansıdır, RExt = 1 / (2π · F · CL2): 8 MHz ve 15 pF için 1326 Ω (ST AN2867), 25 MHz ve 16 pF için 398 Ω (TI SNLA290).
- **Payı yeniden hesaplayın:** RExt, gm,crit bağıntısında ESR’ye eklenir. Yukarıdaki 8 MHz’lik örnekte hesaplayıcı, 5 pF’lık kaçak kapasiteyle CL1 = CL2 = 10 pF ve başlangıç değeri olarak 1,989 kΩ bulur; bu dirençle kazanç payı 107’den 4,136’ya iner: 5’in altına. O kristalle seri direnç en çok 1,632 kΩ olabilir. Direnç küçük kalırsa kristal çok daha fazla güç harcar; büyük kalırsa salınım olmaz. ST, 32 kHz’lik osilatörde dış direnç önermez.
- **Ölçmek:** kristal akımı bir akım probuyla ya da yükselteç girişindeki gerilim salınımından, kapasitesi en çok 1 pF olan bir probla ölçülür; yük kapasitesine çok duyarlı olan LSE girişi için 0,1 pF önerilir (ST AN2867).

> [!WARN] Kristal pinine sıradan bir probla dokunmayın: pini yüklemek frekansı değiştirir, osilatörü durdurabilir ([[lesson:bring-up|kartın ilk çalıştırılması]]; probun devreye eklediği kapasite [[lesson:measurement|doğru ölçmek]] dersindedir). Frekansı türetilmiş bir saat çıkışından ölçün. Osiloskop birkaç ppm’i ayıramaz: kararlı bir referansı olan bir frekans sayıcı ya da spektrum analizörü gerekir (TI SNLA290).

## 32,768 kHz saat kristali

32 768 = 2¹⁵ olduğundan bu frekans 15 kez ikiye bölününce saniyede bir darbe verir. Bu kristaller diyapazon (tuning fork) biçimindedir; diyapazon kristaller tipik olarak 10–200 kHz arasında, temel kipte çalışır. 32 kHz’lik kristallerde tipik CL 6–15 pF, tipik ESR 30–100 kΩ, tipik tolerans 5–30 ppm’dir; ESR fazla yükselirse osilatör durur (TI SLAA322D).

Dersin örnek kristali (Micro Crystal CM7V-T1A; 3,2 × 1,5 mm): CL seçenekleri 6 / 7 / 9 / 12,5 pF; frekans toleransı ±20 ppm; seri direnç tipik 50 kΩ, en çok 70 kΩ; Cm tipik 3,7 fF; C0 tipik 1,2 pF; sürme seviyesi en çok 1,0 µW; ilk yıl yaşlanma en çok ±3 ppm; dönüm sıcaklığı 25 ± 5 °C. Diyapazon kristal, anma frekansı 25 °C’de ortalanacak biçimde kesilir; sıcaklık iki yöne de uzaklaştıkça frekans bir parabol boyunca düşer (Microchip AN2648):

\`\`\`
ΔF / F = −0,035 ppm/°C² · (T − T0)²          T0 = 25 °C (dönüm sıcaklığı); katsayı ±%10
\`\`\`

[[fig:tuning-fork-temp]]

- **Sıcaklık saati hep geri bırakır:** −20 °C’de −0,035 · 45² = −70,9 ppm, 60 °C’de −0,035 · 35² = −42,9 ppm. −70,9 ppm günde 6,126 s, ayda 183,8 s’dir. [[calc:crystal?mode=ppm&f=32.768&f_u=kHz&ppm=-70.9&ppm_u=ppm|−70,9 ppm kaç saniye eder?]]
- **Tolerans eğriyi kaydırır:** ±20 ppm’lik tolerans parabolü yukarı ya da aşağı taşır (TI SLAA322D); yaşlanma ve yük hatası üzerine eklenir. Sıcaklık aralığı genişse bütçenin en büyük kalemi bu paraboldür.

Geriye CL seçimi kalır. Örnek kristalin en büyük ESR’si (70 kΩ) ve C0’ı (1,2 pF) ile gm,crit, CL büyüdükçe hızla artar; mikrodenetleyicinin osilatör kipi buna yetmelidir. ST’nin STM32 G0/G4/L4/U5 grubunda dört kip vardır (ST bunlara da sürme seviyesi der; kristalin sürme seviyesi sınırıyla karıştırmayın); Gm,crit,max değerleri düşükte 0,5, orta-düşükte 0,75, orta-yüksekte 1,7, yüksekte 2,7 µA/V’tur (ST AN2867):

| CL | gm,crit | Koşulu sağlayan en zayıf kip |
|---|---|---|
| 6 pF | 0,6153 µA/V | orta-düşük (0,75 µA/V) |
| 7 pF | 0,7981 µA/V | orta-yüksek (1,7 µA/V) |
| 9 pF | 1,235 µA/V | orta-yüksek (1,7 µA/V) |
| 12,5 pF | 2,228 µA/V | yüksek (2,7 µA/V) |

- **Sınırdaki seçim:** 7 pF’lık kristal orta-düşük kipte koşulu kıl payı kaçırır: 0,7981 > 0,75 (oran 0,94). Hesaplayıcıya göre bu kipte ESR en çok 65,8 kΩ olabilir: tipik 50 kΩ’luk bir kristal koşulu sağlar, en büyük değerdeki (70 kΩ) bir kristal sağlamaz. Tezgâhta çalışıp seri üretimde bazı kartlarda başlamayan osilatör böyle doğar. Orta-yüksek kipte oran 2,13’tür. [[calc:xtalgm?f=32.768&f_u=kHz&esr=70&esr_u=kohm&c0=1.2&c0_u=pF&cl=7&cl_u=pF&src=gcrit&gcm=0.75&gcm_u=uAV|7 pF, orta-düşük kip]] [[calc:xtalgm?f=32.768&f_u=kHz&esr=70&esr_u=kohm&c0=1.2&c0_u=pF&cl=7&cl_u=pF&src=gcrit&gcm=1.7&gcm_u=uAV|7 pF, orta-yüksek kip]]
- **Yüksek CL:** 12,5 pF’lık seçenek yalnızca en güçlü kipte geçer (oran 1,212). Kipi sabit ailelerde seçenek daralır: STM32L1’de Gm,crit,max 0,6 µA/V’tur ve bu kristalin 6 pF’lık seçeneği bile (0,6153 µA/V) en büyük ESR’siyle koşulu sağlamaz. [[calc:xtalgm?f=32.768&f_u=kHz&esr=70&esr_u=kohm&c0=1.2&c0_u=pF&cl=12.5&cl_u=pF&src=gcrit&gcm=2.7&gcm_u=uAV|12,5 pF, yüksek kip]]
- **Ödünleşim:** düşük CL daha az osilatör akımı ister ve daha hızlı başlar; pilli tasarımın seçimidir ([[lesson:low-power|pilli ve düşük güçlü tasarım]]). Yüksek CL daha çok akım ister; karşılığında daha az çekilir (9,9 ppm/pF, 27,5 ppm/pF’a karşı) ve gürültüye daha dayanıklıdır. Kipi gereğinden güçlü seçmek de çare değildir: osilatör daha çok akım çeker ve ST bazı ailelerde en güçlü kipin düşük CL’li kristalle kullanılmamasını ister; döngü doyar, osilatör başlamayabilir (ST AN2867).

## Hazır osilatör ne zaman?

Hazır osilatör (XO), kristali ve osilatör devresini tek kılıfta verir; dış parça istemez (SiTime). Üç durumda kristalin yerini alır:

- **Kazanç payı tutmuyorsa:** küçük kılıflı, yüksek ESR’li bir kristal zayıf bir osilatöre denk geldiyse çıkış yolu hazır osilatördür: başlama koşulunu üreticisi kılıfın içinde sağlamıştır.
- **Birkaç entegre aynı saati istiyorsa:** kristal osilatörünün pinleri başka bir entegreyi sürmek için kullanılmaz (TI SNLA290); saat, bir osilatörün çıkışından ya da bir saat çıkışından dağıtılır. Örneğin TI’ın Ethernet PHY’leri 25 MHz’lik, temel kipte çalışan, paralel rezonanslı bir kristalle de, bir CMOS osilatörle de çalışır.
- **Doğruluk sınıfı gerektiriyorsa:** saat kristalinin −20 °C’deki −70,9 ppm’lik kayması kabul edilemiyorsa çare sıcaklık telafisidir: bir TCXO ±0,05 ile ±5 ppm arasındadır.

Hazır osilatör karta üç iş getirir. Beslemesi temiz olmalıdır, çünkü beslemedeki dalgalanma çıkışa titreşim olarak geçer: kendi dekuplajı, gerekiyorsa süzgeci vardır; ferrit boncuklu süzgecin rezonans tuzağı [[lesson:passives|pasif bileşenlerin gerçek davranışı]] dersindedir. Çıkışı hızlı bir kenardır: frekansı düşük olsa bile hattı bir iletim hattı gibi ele alınır ve gerekirse kaynakta sonlandırılır ([[lesson:signal-integrity|sinyal bütünlüğü]]). Saat periyodiktir: enerjisi harmoniklerinde toplanır ve kartın en belirgin gürültü kaynağı olabilir ([[lesson:emi|EMI]]).

> [!RULE] Saat kaynağını üç soruyla seçin: iş kaç ppm istiyor; osilatör en kötü kristalle ve sıcaklık uçlarında başlıyor mu; kristalin gördüğü yük ve sürme seviyesi veri sayfasındaki değerlerde mi?

## Titreşim (jitter)

Doğruluk (ppm) frekansın uzun süreli ortalamasını anlatır; **titreşim (jitter)** ise tek tek kenarların olması gereken andan sapmasıdır. Bir ADC’de bu, örnekleme anındaki zaman belirsizliğidir: giriş ne kadar hızlı değişiyorsa aynı titreşim o kadar büyük bir genlik hatası üretir (TI SLYT379). Titreşimin sinyal-gürültü oranına (SNR) koyduğu sınır:

\`\`\`
SNR = −20 · log10(2π · f_giriş · t_titreşim)
\`\`\`

- **TI’ın örneği:** 100 MHz’lik bir girişte 400 fs’lik titreşim SNR’yi 72 dBc ile sınırlar; sınır, giriş frekansının her on katında 20 dB düşer.
- **Ne zaman önemli?** Sıcaklık ya da akım gibi yavaş sinyallerde değil, hızlı bir girişi örneklerken. Örnek: 1 MHz’lik bir giriş ve 100 ps’lik titreşimle 2π · 10⁶ · 10⁻¹⁰ = 6,283 · 10⁻⁴, yani 64,0 dB: 12 bitlik ideal bir dönüştürücünün 74 dB’inin altında ([[lesson:analog-chain|analog ölçüm zinciri]]).
- **Yatık kenar titreşimi büyütür:** kenar eğimi (slew rate) düşük bir saat, saat girişindeki gürültüyü ek zaman belirsizliğine çevirir. Örnekleme saatinin kenarı dik, yolu kısa, beslemesi temiz olmalıdır.

## Yerleşim

Osilatör düğümleri yüksek empedanslıdır ve akımları çok küçüktür: çoğu MSP430, 32 kHz osilatörü çalışırken 1 µA’den az çeker (TI SLAA322D). Uzun bir iz hem kaçak kapasite ekler hem komşularından gürültü toplar ([[lesson:emi|EMI]]). Doğrusu ile yanlışı yan yana [[lesson:layout-gallery|yerleşim galerisi]] dersinde, kristalin gerçek bir karttaki yeri [[lesson:example-project|uçtan uca örnek proje]] dersindedir. Kurallar (ST AN2867, TI SLAA322D, TI SNLA290):

- **Kristal ve kondansatörler pinlerin dibinde,** izler kısa: kaçak kapasite ve endüktans küçük kalır.
- **Döngü kısa ve simetrik:** kristal, CL1 ve CL2’nin kurduğu döngü küçük tutulur, iki kondansatörün toprakları yan yana bağlanır; iki osilatör izi birbirinden ayrı yürür.
- **Çevresinde ve altında toprak:** bağlantıların çevresine temiz bir topraktan koruma halkası (guard ring) çizilir ve mikrodenetleyicinin toprak pinine kısa bir izle bağlanır; osilatörün altında, en yakın mikrodenetleyici toprağına bağlı yerel bir toprak alanı bulunur. İki katmanlı kartta kristalin altındaki öbür yüzden sayısal hat geçmez; orası toprakla doldurulur.
- **Hızlı hatlar uzakta:** sayısal ve saat hatları osilatörden uzak tutulur; kristal izlerinin altından ya da onlara paralel başka iz geçmez, kaçınılmazsa araya bir toprak düzlemi girer. Komşu pin de sayılır: OSC32_IN’in yanındaki pini (ST’nin örneğinde PC13) anahtarlamak LSE saatini kaydırabilir.
- **Temizlik ve lehim:** kaçak akım (nem) başlamayı uzatır, hatta engeller: flux artıkları temizlenir; zor ortamlarda, özellikle LSE’de koruyucu kaplama (conformal coating) uygulanır. Kristalin anma değerini aşan lehimleme kristale zarar verebilir ve ESR’sini değiştirebilir.

## Senaryo: RTC ayda dört buçuk dakika geri kalıyor

Pilli bir kayıt cihazı örnek kristalin 7 pF’lık seçeneğini kullanıyor; mikrodenetleyicinin LSE osilatörü orta-yüksek kipte çalışıyor. Sahadan dönen cihazların saati ayda yaklaşık dört buçuk dakika geri.

1. **Hatayı ppm’e çevirin.** 4,5 dakika 270 s, 30 gün 2 592 000 s’dir: 270 / 2 592 000 = 104 ppm. Kristalin toleransı ±20 ppm’dir ve oda sıcaklığında sıcaklık payı sıfıra yakındır: bu hata kristalin kendisinden gelmez.
2. **Ölçün, ama pinlerden değil.** Saat, mikrodenetleyicinin bir saat çıkışından frekans sayıcıyla ölçülür: 32 768 Hz’in 3,405 Hz altında okunur. [[calc:crystal?mode=ppm&f=32.768&f_u=kHz&ppm=-103.9&ppm_u=ppm|−103,9 ppm kaç saniye eder?]]
3. **Şemaya bakın.** Kristal 7 pF ister; kartta iki adet 22 pF’lık kondansatör var. Yük 22 / 2 + 3 = 14 pF, frekans çekmesi −103,9 ppm’dir: günde 8,977 s, ayda 269,3 s. Ölçülen hatanın tamamı budur.
4. **İkinci zararı görün.** gm,crit, C0 + CL toplamının karesiyle büyür: 0,7981 · (15,2 / 8,2)² = 2,742 µA/V. Orta-yüksek kipin sınırı 1,7 µA/V’tur; oran 1,7 / 2,742 = 0,62 olur. Kart tezgâhta çalışsa bile başlaması artık garanti değildir.
5. **Düzeltin ve kalanı bilin.** 8,2 pF’lık C0G kondansatörlerle yük 7,1 pF, çekme yaklaşık −2,7 ppm olur; oran yeniden 2’nin üzerine çıkar. Geriye kristalin kendi payı kalır: ±20 ppm tolerans, ilk yıl ±3 ppm yaşlanma ve sıcaklık; cihaz −20 °C’de çalışıyorsa −70,9 ppm daha. O da fazlaysa çare bir TCXO’dur.

## Sık yapılan hatalar

- Yük kondansatörlerini CL değerinde ya da alışkanlıkla 22 pF seçmek; kaçak kapasiteyi hesaba katmamak.
- Kazanç payını hiç hesaplamamak ya da kristalin tipik ESR’siyle hesaplamak; osilatörü yalnızca oda sıcaklığında ve tek bir kartta denemek.
- Küçük kılıflı bir kristali, ESR’sine ve mikrodenetleyicinin osilatör kipine bakmadan seçmek; diyapazon kristalin 1 µW’lık sürme seviyesi sınırını unutmak.
- RTC’nin bütçesine yalnızca toleransı yazmak; sıcaklık parabolünü, yaşlanmayı ve yük hatasını saymamak.
- Kristal pinine prob dokundurmak, birkaç ppm’lik bir hatayı osiloskopla ölçmeye çalışmak; kristali pinlerden uzağa koymak, altından hızlı bir iz geçirmek ya da kristal pinleriyle başka bir entegreyi sürmek.

> [!QUIZ] CL = 12,5 pF’lık bir kristal, kaçak kapasitesi 4 pF olan bir karta takılacak. Hangi yük kondansatörlerini seçersiniz; standart değerle yük ne olur? ±20 ppm toleranslı bu saat kristali −20 °C’de en kötü durumda günde kaç saniye kayar?
> CL1 = CL2 = 2 · (12,5 − 4) = 17 pF. Standart 18 pF ile yük 18 / 2 + 4 = 13 pF olur: istenenden 0,5 pF fazla, saat biraz geri kalır. Sıcaklık payı −20 °C’de −70,9 ppm’dir; tolerans da aynı yöne düşerse toplam 20 + 70,9 = 90,9 ppm eder: 90,9 · 0,0864 = 7,85 s/gün. En büyük kalem tolerans değil, sıcaklıktır.

## Kontrol listesi

- İstenen doğruluk ppm olarak yazıldı; tolerans, sıcaklık, yaşlanma ve yük hatası aynı bütçede toplandı; saat kaynağı buna göre seçildi.
- Yük kondansatörleri kristalin CL’sine ve kartın kaçak kapasitesine göre hesaplandı; sınıf 1 (C0G) seçildi; frekans bir saat çıkışından ölçüldü.
- Kazanç payı kristalin en büyük ESR’siyle en az 5 (ya da gm,crit ≤ Gm,crit,max); güvenlik katsayısı mümkünse deneyle doğrulandı.
- Sürme seviyesi kristalin sınırının altında; seri direnç varsa pay onunla yeniden hesaplandı.
- 32,768 kHz kristalinde CL, osilatör kipi ve güç bütçesi birlikte seçildi; sıcaklık parabolü bütçede.
- Kristal ve kondansatörler pinlerin dibinde, çevresi ve altı toprak, hızlı hatlar uzakta; kart temiz.

## Sırada ne var?

Saat kaynağı kartta ilk kez çalışırken nelere bakılacağı [[lesson:bring-up|kartın ilk çalıştırılması]] dersindedir. Saat hazır; onu taşıyan iz ise artık karttaki en hızlı kenarlardan birini taşır. Bir izin ne zaman iletim hattı sayıldığını sıradaki ders anlatır: [[lesson:impedance|Kontrollü empedans ve iletim hatları]].
`,
    en: `
## Why it matters

All the timing on a board derives from one source: the instructions of the processor, the bit time of a UART, the data rate of USB, the sampling instant of an ADC, the time of day. The clock source is a handful of cheap parts and is often copied from a reference design; its faults, however, show up late and cost a lot. Five classic failures:

- **An oscillator that does not start:** the board works on the bench; in the field, at the temperature extremes or on some boards of a production run, the crystal never starts to oscillate.
- **A clock that drifts:** the real-time clock (RTC) loses minutes every month.
- **Garbled UART data:** the clocks at the two ends are further apart than one frame can absorb.
- **A USB device that is not recognised:** the internal oscillator does not hold the accuracy USB demands, and the computer does not recognise the device.
- **A noisy ADC:** jitter on the sampling clock enters the measurement as noise.

This lesson covers the clock source from start to finish: how much accuracy is needed (ppm), the kinds of source, how a crystal and the Pierce oscillator work, load capacitors, gain margin, drive level, the 32.768 kHz watch crystal, the packaged oscillator (XO), jitter and layout.

> [!NOTE] The example crystal of this lesson is the Micro Crystal CM7V-T1A (32.768 kHz); its numbers are from its own datasheet. The stray capacitances (3, 4 and 5 pF), the oscillator modes chosen and the board of the scenario are example values; the datasheets of your own crystal and microcontroller come first. The rules and the numerical examples come from these documents: ST AN2867 (oscillator design guide), AN4879 (USB) and AN5676 (internal RC oscillators); TI SLAA322D (32 kHz crystal oscillators), SNLA290 (crystal selection for Ethernet) and SLYT379 (clock jitter); Microchip AN2648 (32.768 kHz crystal oscillators) and the tinyAVR 1-series datasheet; Maxim application note 2141 (UART); NXP AN13527 (crystal-less USB); the SiTime glossary of oscillator terms.

## How much accuracy is needed?

A frequency error is written in parts per million (ppm): 1 ppm = 10⁻⁶. In a clock that keeps time, ppm turns directly into time: a day has 86 400 s, so 1 ppm is 0.0864 s a day. On a 32.768 kHz crystal ±20 ppm is a frequency deviation of 655.4 mHz; the clock drifts 1.728 s a day, 51.84 s a month and 630.7 s a year. [[calc:crystal?mode=ppm&f=32.768&f_u=kHz&ppm=20&ppm_u=ppm|How many seconds is ±20 ppm?]]

| Application | Accuracy demanded | Source |
|---|---|---|
| UART, 8 data bits | total difference between the two ends: about ±3.3 % on a benign link, ±2 % on a difficult one (Maxim); recommended limit for the receiver’s own error ±2 % (tinyAVR) | Maxim application note 2141; Microchip tinyAVR 1-series datasheet |
| Full-speed USB device | ±0.25 % of the data rate (2500 ppm) | NXP AN13527 |
| Ethernet | ±100 ppm in total at the reference clock; all sources of error included | TI SNLA290 (IEEE 802.3) |
| Real-time clock (RTC) | the product decides: ±20 ppm means 1.728 s a day | the calculation above |

- **Why is a UART so tolerant?** The receiver resynchronises on every start bit, so the error only accumulates over one frame (start bit, 8 data bits, stop bit) (Maxim 2141). A receiver that samples each bit 16 times (tinyAVR 1-series; 8 data bits, no parity bit) accepts rates from 95.36 % to 104.58 % of its own baud rate. The recommended ±2 % assumes that the two ends share the total error equally; it falls to ±1.5 % for 9 or 10 bits and rises to ±3 % for 5 bits.
- **The two ends share the error.** A standard, low-cost ceramic resonator is accurate to ±0.5 % and drifts a further ±0.5 % over temperature and life (Maxim 2141). With such a resonator at both ends the difference is at most (0.5 + 0.5) · 2 = 2 %: the limit of the difficult link. The baud-rate divider of a microcontroller can add an error of its own, which goes into the same budget. An example: asking a 16 MHz clock for 115 200 baud gives a divider of 9 and an actual rate of 111 111 baud: an error of −3.55 %, which on its own is above the recommended ±2 %; from the same clock 9600 baud is off by +0.16 %. [[calc:uart?f=16&f_u=MHz&baud=115200|115 200 baud from 16 MHz]]
- **The error budget:** for a tight demand the items are added up: frequency tolerance (the initial deviation at 25 °C; ordered as ±20, ±50 or ±100 ppm, for example), stability over the temperature range, ageing (the drift over months and years; typically ±3 to ±5 ppm a year) and the load capacitance error. TI’s Ethernet example: 100 − 8 (component tolerance) − 5 years · 3 ppm = ±77 ppm are left for tolerance plus stability; a crystal with ±20 ppm tolerance and ±50 ppm stability meets that (TI SNLA290).

## The kinds of clock source

| Source | Accuracy | Pros and cons | When |
|---|---|---|---|
| Internal RC oscillator | ±0.5 % (a 16 MHz example) to ±4 % (a 48 MHz example) at 30 °C; worse over −40 to 125 °C | no external parts, starts faster than a crystal oscillator and draws less; the coarsest source | a UART over a narrow temperature range; a USB device once it is trimmed |
| Ceramic resonator | ±0.5 %; a further ±0.5 % over temperature and life | more accurate than an internal RC, coarser than a crystal; starts faster than quartz | UART, general timing |
| Crystal with the oscillator of the microcontroller | tens of ppm: a tolerance of ±20 ppm, for example; temperature and ageing come on top | load capacitors, gain margin, drive level and layout are the designer’s job | USB, Ethernet, RTC |
| Packaged oscillator (XO) | typically ±10 to ±100 ppm | crystal and oscillator circuit in one package, no external parts; it has a supply and an output line of its own | where a crystal will not do (below) |
| TCXO | ±0.05 to ±5 ppm | the temperature compensation is inside the package | when the temperature drift of a crystal does not fit the budget |

The family has two more members (SiTime): the frequency of a **VCXO** is pulled by a control voltage (a typical range is ±50 to ±200 ppm); an **OCXO** keeps its resonator in a heated enclosure and gets down to between 0.05 and 200 ppb (ppb: parts per billion).

[[fig:accuracy-ladder]]

- **Crystal-less USB:** the device measures the timing of the start-of-frame (SOF) packets the host sends and trims its internal oscillator to them; this holds ±0.25 % without a crystal (NXP AN13527; in ST AN4879, an internal 48 MHz oscillator synchronised to the data stream). It is a solution for the device side: an internal oscillator trimmed only from a 32.768 kHz crystal is not accurate enough for a USB host (ST AN4879).
- **An RC trimmed from the watch crystal:** with a 32.768 kHz crystal as its reference, the hardware trims the MSI RC oscillator automatically to better than ±0.25 % (ST AN5676). The small watch crystal then carries the accuracy of the fast clock as well.

## The crystal and the Pierce oscillator

A quartz crystal is a mechanical resonator; in a circuit it is modelled with four elements (ST AN2867): **C0** is the shunt capacitance of the electrodes, **Lm** the vibrating mass, **Cm** the elasticity and **Rm** the losses. Lm, Cm and Rm are in series; C0 lies across that branch.

- **Series and parallel resonance:** between its series-resonant frequency (Fs) and its anti-resonant frequency (Fa) the crystal behaves like an inductor (the region of parallel resonance). In that region its frequency is set by the capacitance it sees at its terminals, which is called the load capacitance (CL). That is why the manufacturer states the CL at which the crystal reaches its nominal frequency.
- **In numbers:** in ST’s 8 MHz example (Rm 8 Ω, Lm 14.7 mH, Cm 0.027 pF, C0 5.57 pF) Fs = 7 988 768 Hz and Fa = 8 008 102 Hz. With CL = 10 pF the crystal oscillates at 7 995 695 Hz; exactly 8 MHz would take CL = 4.02 pF. The difference is 8 000 000 − 7 995 695 = 4305 Hz, and 4305 Hz / 8 MHz = 538 ppm: the load a crystal is shown sets its frequency as much as the crystal itself does.
- **The Pierce oscillator** makes this crystal oscillate with an inverter (the amplifier) inside the microcontroller. The internal feedback resistor RF keeps the inverter in its linear region (typically 10–25 MΩ at 32.768 kHz and 1–5 MΩ at 10 MHz); RExt limits the output current of the inverter; CL1 and CL2 are the load capacitors; Cs is the stray capacitance of the pins and the board.

[[fig:pierce]]

## Load capacitors

Seen from the crystal, the two load capacitors are in series and the stray capacitance adds to them (ST AN2867). For the frequency to be right, the circuit has to present exactly the CL the crystal was adjusted for:

\`\`\`
CL = CL1 · CL2 / (CL1 + CL2) + Cs          with CL1 = CL2:  CL1 = CL2 = 2 · (CL − Cs)
\`\`\`

- **ST’s example:** for CL = 15 pF and Cs = 5 pF, CL1 = CL2 = 2 · (15 − 5) = 20 pF. The calculator (it calls the capacitors C1 and C2) also shows the nearest E12 value (18 pF) and the load that results from it: 18 / 2 + 5 = 14 pF. [[calc:crystal?mode=caps&cl=15&cl_u=pF&cs=5&cs_u=pF|ST’s example: CL = 15 pF, Cs = 5 pF]]
- **The classic mistake:** fitting capacitors with the value of CL. With CL1 = CL2 = 15 pF the load is 15 / 2 + 5 = 12.5 pF: 2.5 pF less than the crystal asks for. Less load raises the frequency, more load lowers it (TI SNLA290).
- **Stray capacitance and fine tuning:** pin plus board capacitance is typically 2–5 pF and depends on the layout (TI SNLA290). The calculated value is a start: the frequency is measured on the board and the capacitors are adjusted (ST AN2867); they are increased if the frequency is too high and decreased if it is too low.

**Pullability** is how many ppm the frequency shifts for an error of 1 pF in the load capacitance (ST AN2867). The calculator finds the frequency pulling of a load that differs from CL with the second relation:

\`\`\`
pullability (ppm/pF) = Cm · 10⁶ / (2 · (C0 + CL)²)
frequency pulling (ppm) = Cm · 10⁶ / 2 · (1 / (C0 + CL,actual) − 1 / (C0 + CL))          Cm, C0 and CL in pF
\`\`\`

- **On the example crystal** (Cm = 3.7 fF = 0.0037 pF; C0 = 1.2 pF) this gives 3700 / (2 · (1.2 + 7)²) = 27.5 ppm/pF for CL = 7 pF and 3700 / (2 · (1.2 + 12.5)²) = 9.9 ppm/pF for CL = 12.5 pF: the larger the load capacitance, the less the crystal is pulled.
- **ST’s example:** on a 45 ppm/pF crystal, two 7 pF C0G capacitors of ±5 % contribute 3.5 pF ± 0.175 pF in series; 0.175 · 45 ≈ 7.8 ppm, about 0.7 s a day in an RTC. That is why load capacitors are class 1 (C0G) parts: their value does not move with temperature, voltage or time ([[lesson:passives|passive components as they really are]]).
- **The right value, and the habit:** for the 7 pF version of the example crystal and Cs = 3 pF, CL1 = CL2 = 8 pF; with 8.2 pF the load is 7.1 pF and the frequency pulling about −2.7 ppm. With 22 pF fitted out of habit the load rises to 22 / 2 + 3 = 14 pF: 3700 / 2 · (1 / 15.2 − 1 / 8.2) = −103.9 ppm (the calculator shows −104 ppm, to three significant digits). [[calc:crystal?mode=caps&cl=7&cl_u=pF&cs=3&cs_u=pF&cm=3.7&cm_u=fF&c0=1.2&c0_u=pF|The example crystal: CL = 7 pF, Cs = 3 pF]] [[calc:crystal?mode=check&cl=7&cl_u=pF&cs=3&cs_u=pF&c1=22&c1_u=pF&c2=22&c2_u=pF&cm=3.7&cm_u=fF&c0=1.2&c0_u=pF|The same crystal with 22 pF]]

## Will the oscillator start? Gain margin

If the inverter cannot supply enough gain to make up for the losses of the crystal, the oscillation does not start, or it dies away. The smallest transconductance (gm) that the crystal and its load need is the critical transconductance (ST AN2867):

\`\`\`
gm,crit = 4 · ESR · (2π · F)² · (C0 + CL)²          gain margin = gm / gm,crit ≥ 5
\`\`\`

- **Where is gm found?** In the datasheet of the microcontroller. In ST’s naming it is of the order of a dozen mA/V for the HSE (the oscillator for a MHz crystal) and from a few to a few dozen µA/V for the LSE (the oscillator for the 32.768 kHz crystal). Some datasheets give the maximum critical transconductance in place of gm: Gm,crit,max = gm / 5; the condition is then gm,crit ≤ Gm,crit,max.
- **ST’s example:** gm = 25 mA/V (the HSE oscillator of an STM32F1), 8 MHz, C0 = 7 pF, CL = 10 pF, ESR = 80 Ω: gm,crit = 0.2337 mA/V and the gain margin is 25 / 0.2337 = **107**. [[calc:xtalgm?f=8&f_u=MHz&esr=80&esr_u=ohm&c0=7&c0_u=pF&cl=10&cl_u=pF&src=gm&gm=25&gm_u=mAV|ST’s 8 MHz example]]
- **What the relation says:** gm,crit is proportional to ESR and grows with the square of C0 + CL and with the square of the frequency. With a margin below 5 the oscillator may start on the bench, but it is not guaranteed to start in operating conditions: choose a crystal with a lower ESR or a lower CL.
- **ESR is not a constant; verify by experiment.** Crystals in small packages have a high ESR; ESR changes with ageing, moisture and temperature, and the gm of the oscillator with supply voltage and temperature. Put the maximum ESR of the crystal into the calculation. For the experiment a resistor is added in series with the crystal and increased until the oscillator fails to start; the smallest resistance that prevents the start is R_ADD. The safety factor is Sf = (R_ADD + ESR) / ESR; Sf ≥ 5 is safe for the HSE and Sf ≥ 3 for the LSE.
- **Start-up time:** quartz has a high Q and starts more slowly than a ceramic resonator; the time shortens as the frequency rises. A crystal of a few MHz starts in a few ms, a 32.768 kHz crystal in 1–5 s (ST AN2867); according to TI, several hundred ms to a few seconds are normal at 32 kHz, and crystals with a low CL and a low ESR start faster (SLAA322D).

## Drive level and the series resistor

**Drive level** is the power dissipated in the crystal: DL = ESR · IQ², where IQ is the RMS current through the crystal. The limit is given by the crystal manufacturer; exceeding it can damage the crystal or shorten its life (ST AN2867), and overdriving is one of the causes of ageing (TI SNLA290). For tuning-fork crystals the limit is 1 µW (TI SLAA322D): with an ESR of 70 kΩ that is a current of only √(1 µW / 70 kΩ) = 3.78 µA.

- **The series resistor (RExt)** limits the drive level; with CL2 it also forms a low-pass filter, so that the oscillator starts on the fundamental and not on an overtone. If the drive level is within the limit, RExt is not recommended (0 Ω). Its starting value is the reactance of CL2, RExt = 1 / (2π · F · CL2): 1326 Ω for 8 MHz and 15 pF (ST AN2867), 398 Ω for 25 MHz and 16 pF (TI SNLA290).
- **Recalculate the margin:** RExt adds to ESR in the relation for gm,crit. For the 8 MHz example above the calculator finds, with 5 pF of stray capacitance, CL1 = CL2 = 10 pF and a starting value of 1.989 kΩ; with that resistor the gain margin falls from 107 to 4.136: below 5. With that crystal the series resistor may be at most 1.632 kΩ. If the resistor is too small, the crystal dissipates much more power; if it is too large, there is no oscillation. ST does not recommend an external resistor for the 32 kHz oscillator.
- **Measuring it:** the crystal current is measured with a current probe, or from the voltage swing at the amplifier input with a probe of no more than 1 pF; for the LSE input, which is very sensitive to load capacitance, 0.1 pF is recommended (ST AN2867).

> [!WARN] Do not touch a crystal pin with an ordinary probe: loading the pin changes the frequency and can stop the oscillator ([[lesson:bring-up|board bring-up]]; the capacitance a probe adds to a circuit is in [[lesson:measurement|measuring correctly]]). Measure the frequency on a derived clock output. An oscilloscope cannot resolve a few ppm: it takes a frequency counter or a spectrum analyser with a stable reference (TI SNLA290).

## The 32.768 kHz watch crystal

Because 32 768 = 2¹⁵, this frequency gives one pulse a second after it has been divided by two 15 times. These crystals have the shape of a tuning fork; tuning-fork crystals typically cover 10–200 kHz and work in their fundamental mode. For 32 kHz crystals the typical CL is 6–15 pF, the typical ESR 30–100 kΩ and the typical tolerance 5–30 ppm; if the ESR becomes too high, the oscillator stops (TI SLAA322D).

The example crystal of this lesson (Micro Crystal CM7V-T1A; 3.2 × 1.5 mm): CL options 6 / 7 / 9 / 12.5 pF; frequency tolerance ±20 ppm; series resistance typically 50 kΩ, at most 70 kΩ; Cm typically 3.7 fF; C0 typically 1.2 pF; drive level at most 1.0 µW; ageing in the first year at most ±3 ppm; turnover temperature 25 ± 5 °C. A tuning-fork crystal is cut so that its nominal frequency is centred at 25 °C; as the temperature moves away in either direction, the frequency falls along a parabola (Microchip AN2648):

\`\`\`
ΔF / F = −0.035 ppm/°C² · (T − T0)²          T0 = 25 °C (turnover temperature); coefficient ±10 %
\`\`\`

[[fig:tuning-fork-temp]]

- **Temperature always makes the clock lose time:** −0.035 · 45² = −70.9 ppm at −20 °C and −0.035 · 35² = −42.9 ppm at 60 °C. −70.9 ppm is 6.126 s a day and 183.8 s a month. [[calc:crystal?mode=ppm&f=32.768&f_u=kHz&ppm=-70.9&ppm_u=ppm|How many seconds is −70.9 ppm?]]
- **The tolerance shifts the curve:** the ±20 ppm tolerance moves the parabola up or down (TI SLAA322D); ageing and the load error add to it. Over a wide temperature range this parabola is the largest item in the budget.

That leaves the choice of CL. With the maximum ESR (70 kΩ) and the C0 (1.2 pF) of the example crystal, gm,crit rises quickly with CL, and the oscillator mode of the microcontroller has to be up to it. ST’s STM32 G0/G4/L4/U5 group has four modes (ST calls them drive levels too; do not confuse them with the drive-level limit of the crystal); their Gm,crit,max values are 0.5 (low), 0.75 (medium-low), 1.7 (medium-high) and 2.7 µA/V (high) (ST AN2867):

| CL | gm,crit | Weakest mode that meets the condition |
|---|---|---|
| 6 pF | 0.6153 µA/V | medium-low (0.75 µA/V) |
| 7 pF | 0.7981 µA/V | medium-high (1.7 µA/V) |
| 9 pF | 1.235 µA/V | medium-high (1.7 µA/V) |
| 12.5 pF | 2.228 µA/V | high (2.7 µA/V) |

- **A choice on the edge:** in the medium-low mode the 7 pF crystal just misses the condition: 0.7981 > 0.75 (ratio 0.94). According to the calculator the ESR may be at most 65.8 kΩ in this mode: a crystal with the typical 50 kΩ meets the condition, one at the maximum (70 kΩ) does not. This is how an oscillator is born that works on the bench and fails to start on some boards of a production run. In the medium-high mode the ratio is 2.13. [[calc:xtalgm?f=32.768&f_u=kHz&esr=70&esr_u=kohm&c0=1.2&c0_u=pF&cl=7&cl_u=pF&src=gcrit&gcm=0.75&gcm_u=uAV|7 pF, medium-low mode]] [[calc:xtalgm?f=32.768&f_u=kHz&esr=70&esr_u=kohm&c0=1.2&c0_u=pF&cl=7&cl_u=pF&src=gcrit&gcm=1.7&gcm_u=uAV|7 pF, medium-high mode]]
- **A high CL:** the 12.5 pF version only passes in the strongest mode (ratio 1.212). Families with a fixed mode leave less choice: on the STM32L1, Gm,crit,max is 0.6 µA/V, and even the 6 pF version of this crystal (0.6153 µA/V) fails the condition at its maximum ESR. [[calc:xtalgm?f=32.768&f_u=kHz&esr=70&esr_u=kohm&c0=1.2&c0_u=pF&cl=12.5&cl_u=pF&src=gcrit&gcm=2.7&gcm_u=uAV|12.5 pF, high mode]]
- **The trade-off:** a low CL needs less oscillator current and starts faster; it is the choice for a battery-powered design ([[lesson:low-power|battery-powered and low-power design]]). A high CL needs more current; in return it is pulled less (9.9 ppm/pF against 27.5 ppm/pF) and is more robust against noise. A stronger mode than necessary is no cure either: the oscillator draws more current, and in some families ST asks that the strongest mode is not used with a low-CL crystal; the loop saturates and the oscillator may fail to start (ST AN2867).

## When to use a packaged oscillator

A packaged oscillator (XO) delivers the crystal and the oscillator circuit in one package and needs no external parts (SiTime). It takes the place of the crystal in three cases:

- **When the gain margin cannot be met:** where a small crystal with a high ESR meets a weak oscillator, the packaged oscillator is the way out: its manufacturer has met the start-up condition inside the package.
- **When several ICs need the same clock:** the pins of a crystal oscillator are not used to drive another device (TI SNLA290); the clock is distributed from the output of an oscillator or from a clock output. TI’s Ethernet PHYs, for example, work with a 25 MHz fundamental-mode, parallel-resonant crystal or with a CMOS oscillator.
- **When the accuracy class demands it:** where the −70.9 ppm of the watch crystal at −20 °C is not acceptable, the cure is temperature compensation: a TCXO lies between ±0.05 and ±5 ppm.

A packaged oscillator brings three jobs to the board. Its supply has to be clean, because ripple on the supply reaches the output as jitter: it has its own decoupling and, where needed, a filter; the resonance trap of a filter with a ferrite bead is in [[lesson:passives|passive components as they really are]]. Its output is a fast edge: even at a low frequency the line is treated as a transmission line and terminated at the source where necessary ([[lesson:signal-integrity|signal integrity]]). And a clock is periodic: its energy is concentrated in its harmonics, which can make it the most prominent noise source on the board ([[lesson:emi|EMI]]).

> [!RULE] Choose a clock source with three questions: how many ppm does the job demand; does the oscillator start with the worst crystal and at the temperature extremes; are the load the crystal sees and its drive level at the values of the datasheet?

## Jitter

Accuracy in ppm describes the long-term average of the frequency; **jitter** is the deviation of the individual edges from where they should be. In an ADC that is timing uncertainty at the sampling instant: the faster the input changes, the larger the amplitude error the same jitter produces (TI SLYT379). The limit that jitter sets on the signal-to-noise ratio (SNR):

\`\`\`
SNR = −20 · log10(2π · f_in · t_jitter)
\`\`\`

- **TI’s example:** 400 fs of jitter at an input of 100 MHz limits the SNR to 72 dBc; the limit falls by 20 dB for every tenfold increase of the input frequency.
- **When does it matter?** Not for slow signals such as a temperature or a current, but when a fast input is sampled. An example: an input of 1 MHz and 100 ps of jitter give 2π · 10⁶ · 10⁻¹⁰ = 6.283 · 10⁻⁴, that is 64.0 dB: below the 74 dB of an ideal 12-bit converter ([[lesson:analog-chain|analog measurement chain]]).
- **A slow edge adds jitter:** a clock with a low slew rate turns the noise at the clock input into additional timing uncertainty. A sampling clock needs a steep edge, a short path and a clean supply.

## Layout

Oscillator nodes are high-impedance and their currents are tiny: most MSP430 devices draw less than 1 µA with the 32 kHz oscillator running (TI SLAA322D). A long trace adds stray capacitance and picks up noise from its neighbours ([[lesson:emi|EMI]]). The right and the wrong version side by side are in the [[lesson:layout-gallery|layout gallery]]; where the crystal goes on a real board is in [[lesson:example-project|a project from start to finish]]. The rules (ST AN2867, TI SLAA322D, TI SNLA290):

- **Crystal and capacitors right at the pins,** with short traces: stray capacitance and inductance stay small.
- **A short, symmetric loop:** the loop formed by the crystal, CL1 and CL2 is kept small and the grounds of the two capacitors are connected close together; the two oscillator traces run apart from each other.
- **Ground around and underneath:** a guard ring of clean ground is drawn around the connections and tied to the ground pin of the microcontroller with a short trace; under the oscillator there is a local ground area connected to the nearest ground of the microcontroller. On a two-layer board no digital line passes on the other side under the crystal; that area is filled with ground.
- **Fast lines far away:** digital and clock lines are kept away from the oscillator; no other trace runs under the crystal traces or parallel to them, and if that cannot be avoided, a ground plane goes in between. A neighbouring pin counts too: toggling the pin next to OSC32_IN (PC13 in ST’s example) can shift the LSE clock.
- **Cleaning and soldering:** leakage (moisture) lengthens the start-up or even prevents it: flux residues are cleaned off, and in severe environments a conformal coating is applied, especially for the LSE. Soldering above the rating of the crystal can damage it and change its ESR.

## Scenario: an RTC that loses four and a half minutes a month

A battery-powered logger uses the 7 pF version of the example crystal; the LSE oscillator of its microcontroller runs in the medium-high mode. Units that come back from the field are about four and a half minutes slow per month.

1. **Turn the error into ppm.** 4.5 minutes are 270 s and 30 days are 2 592 000 s: 270 / 2 592 000 = 104 ppm. The tolerance of the crystal is ±20 ppm, and at room temperature the temperature term is close to zero: this error does not come from the crystal itself.
2. **Measure, but not at the pins.** The clock is measured with a frequency counter on a clock output of the microcontroller: it reads 3.405 Hz below 32 768 Hz. [[calc:crystal?mode=ppm&f=32.768&f_u=kHz&ppm=-103.9&ppm_u=ppm|How many seconds is −103.9 ppm?]]
3. **Look at the schematic.** The crystal asks for 7 pF; the board carries two 22 pF capacitors. The load is 22 / 2 + 3 = 14 pF and the frequency pulling −103.9 ppm: 8.977 s a day, 269.3 s a month. That is the whole of the measured error.
4. **See the second damage.** gm,crit grows with the square of C0 + CL: 0.7981 · (15.2 / 8.2)² = 2.742 µA/V. The limit of the medium-high mode is 1.7 µA/V, so the ratio is 1.7 / 2.742 = 0.62. Even if the board runs on the bench, its start is no longer guaranteed.
5. **Fix it, and know what remains.** With 8.2 pF C0G capacitors the load is 7.1 pF and the pulling about −2.7 ppm; the ratio is above 2 again. What remains belongs to the crystal: ±20 ppm of tolerance, ±3 ppm of ageing in the first year, and temperature: a further −70.9 ppm if the unit works at −20 °C. If that is too much as well, the cure is a TCXO.

## Common mistakes

- Choosing load capacitors equal to CL, or 22 pF out of habit; leaving the stray capacitance out of the calculation.
- Never calculating the gain margin, or calculating it with the typical ESR of the crystal; trying the oscillator only at room temperature and on a single board.
- Choosing a crystal in a small package without looking at its ESR and at the oscillator mode of the microcontroller; forgetting the 1 µW drive-level limit of a tuning-fork crystal.
- Writing only the tolerance into the budget of an RTC and leaving out the temperature parabola, ageing and the load error.
- Probing a crystal pin, or trying to measure an error of a few ppm with an oscilloscope; placing the crystal far from the pins, routing a fast trace under it, or driving another IC from the crystal pins.

> [!QUIZ] A crystal with CL = 12.5 pF goes onto a board with 4 pF of stray capacitance. Which load capacitors do you choose, and what is the load with the standard value? How many seconds a day does this watch crystal, with its ±20 ppm tolerance, drift in the worst case at −20 °C?
> CL1 = CL2 = 2 · (12.5 − 4) = 17 pF. With the standard 18 pF the load is 18 / 2 + 4 = 13 pF: 0.5 pF more than asked for, so the clock runs a little slow. The temperature term at −20 °C is −70.9 ppm; if the tolerance falls on the same side, the total is 20 + 70.9 = 90.9 ppm: 90.9 · 0.0864 = 7.85 s a day. The largest item is not the tolerance but the temperature.

## Checklist

- The accuracy demanded is written down in ppm; tolerance, temperature, ageing and the load error are added up in one budget; the clock source was chosen to match.
- The load capacitors are calculated from the CL of the crystal and the stray capacitance of the board; they are class 1 (C0G) parts; the frequency was measured on a clock output.
- The gain margin is at least 5 with the maximum ESR of the crystal (or gm,crit ≤ Gm,crit,max); where possible, the safety factor was confirmed by experiment.
- The drive level is below the limit of the crystal; where there is a series resistor, the margin was recalculated with it.
- For the 32.768 kHz crystal, CL, oscillator mode and power budget were chosen together; the temperature parabola is in the budget.
- Crystal and capacitors sit right at the pins with ground around and underneath, fast lines are far away; the board is clean.

## What next?

What to look at when the clock source runs on a board for the first time is in [[lesson:bring-up|board bring-up]]. The clock is ready; the trace that carries it now carries one of the fastest edges on the board. When a trace has to be treated as a transmission line is the subject of the next lesson: [[lesson:impedance|Controlled impedance and transmission lines]].
`,
  },
};
