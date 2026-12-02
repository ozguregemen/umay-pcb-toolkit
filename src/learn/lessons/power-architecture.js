import { figureFrom } from '../figures.js';
import { text, rect, path, arrow, wire, node, ground, twoTerm, block, axes, wave, dimH } from '../../ui/svg.js';

const S = {
  tr: {
    ptCap: 'Örnek kartın güç ağacı; sayılar hesaplayıcının tipik durum sonuçlarıdır. 12 V’luk adaptörden 217,6 mA çekilir. U1 (buck) 5 V rayına 470,1 mA verir ve 261,2 mW kaybeder; 5 V rayı LED’leri ve iki LDO’yu besler. Yalnızca 150 mA taşıyan U2’nin kaybı (255,3 mW), bütün gücü taşıyan U1’inkine neredeyse eşittir; U3’ünki 34,13 mW’tır.',
    ptSrc: 'Adaptör',
    ptIsrc: '217,6 mA',
    ptIbuck: '470,1 mA',
    ptEta: 'η %90',
    ptLoss1: 'kayıp 261,2 mW',
    ptLoss2: 'kayıp 255,3 mW',
    ptLoss3: 'kayıp 34,13 mW',
    ptDig: '3,3 V sayısal',
    ptAna: '3,3 V analog',
    ptLed: 'LED, ekran',
    sqCap: 'Örnek kartın açılış sırası (nitel çizim, ölçekli değildir). Giriş gelince U1, yumuşak başlatmayla (soft start) 5 V rayını durmadan yükselen (monoton) bir rampayla kurar. 5 V son değerinin %90’ına varınca U1’in PG çıkışı yükselir ve U2 ile U3’ü etkinleştirir: 3,3 V rayları ancak o zaman başlar. Gerilim gözetleyici, 3,3 V rayı eşiğini geçtikten sonra t_delay kadar bekler ve reset’i bırakır; eşik nominal değerin biraz altındadır.',
    sq5: '5 V',
    sq33: '3,3 V',
    sq90: '%90',
    sqSoft: 'yumuşak başlatma',
    sqEn: '→ EN (U2, U3)',
    sqTh: 'gözetleyici eşiği',
    sqHold: 'reset’te tutulur',
    sqRel: 'bırakılır',
    icCap: 'Üstte giriş zinciri, soldan sağa: konnektör, sigorta (PTC ya da eFuse da olabilir), ters polarite elemanı (diyot ya da MOSFET), hat ile toprak arasında TVS ve giriş kondansatörü, sonra regülatör; her birinin altında işi, iki uçta gerilim yazılıdır. Sigorta en öndedir: TVS’nin çektiği akım da ondan geçer. Altta, gerilim altındaki 12 V’luk kablo takıldığında giriş kondansatörünün gerilimi (hesaplayıcının seri R-L-C modeli, 2 µH’lik kablo; iki çizimin eksenleri aynıdır): yalnızca 22 µF seramikle gerilim 20,5 V’a çıkar ve çınlar; ESR’si 0,5 Ω olan 100 µF’lık bir elektrolitikle 12 V’u aşmadan oturur.',
    icConn: 'Konnektör',
    icFuse: 'Sigorta',
    icRev: 'Diyot / FET',
    icReg: 'Regülatör',
    icOver: 'aşırı akım',
    icPol: 'ters polarite',
    icSurge: 'darbe',
    icEnergy: 'enerji',
    icBad: 'seramik · ζ = 0,108',
    icGood: 'elektrolitik · ζ = 1,98',
    icPeak: '20,5 V',
    icNo: 'aşma yok',
  },
  en: {
    ptCap: 'The power tree of the example board; the numbers are the calculator’s results for the typical case. 217.6 mA is drawn from the 12 V adapter. U1 (a buck) delivers 470.1 mA to the 5 V rail and loses 261.2 mW; the 5 V rail feeds the LEDs and two LDOs. U2 carries only 150 mA, yet its loss (255.3 mW) nearly equals that of U1, which carries all of the power; U3 loses 34.13 mW.',
    ptSrc: 'Adapter',
    ptIsrc: '217.6 mA',
    ptIbuck: '470.1 mA',
    ptEta: 'η 90 %',
    ptLoss1: 'loss 261.2 mW',
    ptLoss2: 'loss 255.3 mW',
    ptLoss3: 'loss 34.13 mW',
    ptDig: '3.3 V digital',
    ptAna: '3.3 V analog',
    ptLed: 'LEDs, display',
    sqCap: 'Power-up sequence of the example board (qualitative sketch, not to scale). When the input arrives, U1 soft-starts and brings up the 5 V rail with a monotonic ramp, one that rises without a pause. When 5 V reaches 90 % of its final value, the PG output of U1 goes high and enables U2 and U3: only then do the 3.3 V rails start. After the 3.3 V rail has crossed its threshold the voltage supervisor waits for t_delay and releases reset; the threshold lies a little below the nominal value.',
    sq5: '5 V',
    sq33: '3.3 V',
    sq90: '90 %',
    sqSoft: 'soft start',
    sqEn: '→ EN (U2, U3)',
    sqTh: 'supervisor threshold',
    sqHold: 'held in reset',
    sqRel: 'released',
    icCap: 'Top: the input chain from left to right: connector, fuse (it may also be a PTC or an eFuse), reverse-polarity element (a diode or a MOSFET), a TVS and the input capacitor from the line to ground, then the regulator; under each is its job, and at the two ends the voltage. The fuse comes first, so the current the TVS draws flows through it too. Bottom: the voltage on the input capacitor when a live 12 V cable is plugged in (the calculator’s series R-L-C model, 2 µH of cable; both sketches share the same axes): with 22 µF of ceramic alone the voltage rises to 20.5 V and rings; with a 100 µF electrolytic of 0.5 Ω ESR it settles without exceeding 12 V.',
    icConn: 'Connector',
    icFuse: 'Fuse',
    icRev: 'Diode / FET',
    icReg: 'Regulator',
    icOver: 'overcurrent',
    icPol: 'reverse polarity',
    icSurge: 'surge',
    icEnergy: 'energy',
    icBad: 'ceramic · ζ = 0.108',
    icGood: 'electrolytic · ζ = 1.98',
    icPeak: '20.5 V',
    icNo: 'no overshoot',
  },
};

// Plain numbers with one decimal for hand-written path data.
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Figure 1: the power tree of the example board with the typical currents and losses
// ---------------------------------------------------------------------------

function powerTree(lang) {
  const s = S[lang] ?? S.en;
  const flow = (xa, ya, xb, yb) => arrow(xa, ya, xb, yb, { cls: 'wire', headCls: 'arrow' });
  const loss = (x, y, label, anchor) => text(x, y, label, { cls: 'val', anchor, size: 11 });
  const load = (cx, title, current) => rect(cx - 50, 172, 100, 32, 'soft', ' rx="9"')
    + text(cx, 186, title, { cls: 'name', size: 11 }) + text(cx, 199, current);
  const [c1, c2, c3] = [54, 210, 366]; // the three branches of the 5 V rail
  const b = block(8, 12, 92, 36, s.ptSrc, '12 V')
    + flow(100, 30, 162, 30) + text(131, 24, s.ptIsrc)
    + block(162, 12, 96, 36, 'U1 · buck', '12 V → 5 V')
    + loss(266, 27, s.ptLoss1, 'start') + text(266, 41, s.ptEta, { anchor: 'start' })
    + wire([c2, 48], [c2, 70]) + text(c2 + 6, 63, s.ptIbuck, { anchor: 'start' })
    + wire([c1, 70], [c3, 70]) + node(c2, 70) + text(c3 - 6, 64, '5 V', { cls: 'name', anchor: 'end' })
    + flow(c1, 70, c1, 172) + flow(c2, 70, c2, 98) + flow(c3, 70, c3, 98)
    + block(c2 - 48, 98, 96, 36, 'U2 · LDO', s.ptDig) + block(c3 - 48, 98, 96, 36, 'U3 · LDO', s.ptAna)
    + flow(c2, 134, c2, 172) + flow(c3, 134, c3, 172)
    + loss(c2 - 6, 157, s.ptLoss2, 'end') + loss(c3 - 6, 157, s.ptLoss3, 'end')
    + load(c1, s.ptLed, '300 mA') + load(c2, 'MCU', '150 mA') + load(c3, 'ADC', '20 mA');
  return figureFrom(420, 210, s.ptCap, b);
}

// ---------------------------------------------------------------------------
// Figure 2: power-up sequence: VIN, the 5 V ramp, PG of U1, the 3.3 V rail, RESET (not to scale)
// ---------------------------------------------------------------------------

function sequence(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 72;
  const x1 = 408;
  const hi = 26; // height of every trace
  const [yIn, y5, yPg, y33, yRst] = [44, 86, 128, 170, 212]; // zero level of each trace
  const tIn = 96; // the input is applied
  const tSs = 120; // U1 starts its soft start
  const tUp = 200; // 5 V at its final value
  const tPg = r1(tSs + 0.9 * (tUp - tSs)); // 5 V at 90 %: PG of U1 goes high
  const t33 = tPg + 60; // 3.3 V at its final value
  const th = 0.8; // supervisor threshold as a share of the rail (drawn low so that it stays visible)
  const tTh = r1(tPg + th * (t33 - tPg)); // 3.3 V crosses the threshold
  const tRel = tTh + 72; // reset is released after the delay
  const y90 = r1(y5 - 0.9 * hi);
  const yTh = r1(y33 - th * hi);
  const step = (y, t) => [[x0, y], [t, y], [t, y - hi], [x1, y - hi]];
  let b = '';
  [['VIN', yIn], [s.sq5, y5], ['PG (U1)', yPg], [s.sq33, y33], ['RESET', yRst]].forEach(([name, y]) => {
    b += path(`M${x0},${y}H${x1}`, 'axis') + text(6, y - hi / 2 + 4, name, { cls: 'name', anchor: 'start' });
  });
  b += path(`M${tSs},${y90}H${tPg}V${y33}`, 'ext')
    + path(`M${tPg},${yTh}H${x1 - 12}M${tTh},${yTh}V${yRst - 10}`, 'ext')
    + wave([[x0, yIn], [tIn, yIn], [tIn + 6, yIn - hi], [x1, yIn - hi]])
    + wave([[x0, y5], [tSs, y5], [tUp, y5 - hi], [x1, y5 - hi]])
    + wire(...step(yPg, tPg))
    + wave([[x0, y33], [tPg, y33], [t33, y33 - hi], [x1, y33 - hi]])
    + wire(...step(yRst, tRel))
    + node(tPg, y90) + node(tTh, yTh)
    + dimH(tTh, tRel, yRst - 10, 't_delay')
    + text(tSs - 4, y90 + 4, s.sq90, { anchor: 'end' })
    + text(tUp + 8, y5 - 8, s.sqSoft, { anchor: 'start' })
    + text(tPg + 8, yPg - 8, s.sqEn, { anchor: 'start' })
    + text(t33 + 6, yTh + 13, s.sqTh, { anchor: 'start' })
    + text(x0 + 8, yRst - 8, s.sqHold, { anchor: 'start' })
    + text(tRel + 8, yRst - 8, s.sqRel, { anchor: 'start' })
    + text(x1, yRst + 13, 't', { anchor: 'end' });
  return figureFrom(420, 230, s.sqCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: the input chain, and the capacitor voltage after a hot plug with and without damping
// ---------------------------------------------------------------------------

/**
 * Capacitor voltage after a 12 V step into a series R-L-C with 2 µH of cable, as [µs, V] points:
 * the model of the inrush calculator's hot-plug mode, with the values of the two lesson links.
 */
function plugStep(r, c) {
  const l = 2e-6;
  const a = r / (2 * l);
  const w0 = 1 / Math.sqrt(l * c);
  const pts = [];
  for (let us = 0; us <= 250; us++) {
    const t = us * 1e-6;
    let v;
    if (a < w0) {
      const wd = Math.sqrt(w0 * w0 - a * a);
      v = 1 - Math.exp(-a * t) * (Math.cos(wd * t) + (a / wd) * Math.sin(wd * t));
    } else {
      const d = Math.sqrt(a * a - w0 * w0);
      const [s1, s2] = [-a + d, -a - d];
      v = 1 - (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
    }
    pts.push([us, 12 * v]);
  }
  return pts;
}

/** One sketch, 150 wide with its origin at x0: 250 µs across, 3.25 px per volt. */
function plugPanel(s, x0, pts, damped) {
  const y0 = 226;
  const X = (us) => x0 + 4 + us * 0.568;
  const Y = (v) => y0 - v * 3.25;
  const peak = pts.reduce((m, p) => (p[1] > m[1] ? p : m));
  const b = text(x0 + 75, 139, damped ? s.icGood : s.icBad, { cls: 'title' })
    + axes(x0, y0, 150, 78, { xLabel: 't', yLabel: 'V' })
    + path(`M${x0},${r1(Y(12))}H${x0 + 146}`, 'ext')
    + text(x0 - 4, Y(12) + 4, '12 V', { anchor: 'end' })
    + wave(pts.map(([us, v]) => [X(us), Y(v)]), damped ? 'wave good' : 'wave bad');
  return b + (damped
    ? text(x0 + 146, Y(12) - 6, s.icNo, { cls: 'okt', anchor: 'end' })
    : node(X(peak[0]), Y(peak[1])) + text(X(peak[0]) + 8, Y(peak[1]) + 3, s.icPeak, { cls: 'badt', anchor: 'start' }));
}

function inputChain(lang) {
  const s = S[lang] ?? S.en;
  const y = 34; // the supply line
  const flow = (xa, xb) => arrow(xa, y, xb, y, { cls: 'wire', headCls: 'arrow' });
  let b = block(6, 19, 72, 30, s.icConn) + flow(78, 96)
    + block(96, 19, 62, 30, s.icFuse) + flow(158, 176)
    + block(176, 19, 86, 30, s.icRev) + wire([262, y], [330, y]) + flow(330, 348)
    + block(348, 19, 68, 30, s.icReg)
    + twoTerm('Z', 290, 92, 290, y) + ground(290, 92) + node(290, y) // unidirectional: cathode at the line
    + twoTerm('C', 330, y, 330, 92) + ground(330, 92) + node(330, y)
    + text(284, 88, 'TVS', { cls: 'name', anchor: 'end' }) + text(336, 88, 'C', { cls: 'name', anchor: 'start' })
    + text(290, 119, s.icSurge) + text(330, 119, s.icEnergy);
  // Under every series block: what it stops, or the voltage at that end of the chain.
  [[42, '12 V'], [127, s.icOver], [219, s.icPol], [382, '5 V']].forEach(([x, label]) => { b += text(x, 63, label); });
  // Ceramic only: 65 mΩ and 22 µF. With the electrolytic: 560 mΩ and 100 µF.
  b += plugPanel(s, 40, plugStep(0.065, 22e-6), false) + plugPanel(s, 250, plugStep(0.56, 100e-6), true);
  return figureFrom(420, 246, s.icCap, b);
}

export default {
  figures: { 'power-tree': powerTree, sequence, 'input-chain': inputChain },
  body: {
    tr: `
## Neden önemli?

Şematiğin ayrıntılarından önce verilen birkaç karar kartın geri kalanını belirler: kartta hangi raylar (besleme hatları) olacak, her birini hangi regülatör üretecek, hangi sırayla açılacaklar ve girişten gelen hatayı (ters bağlanan kablo, gerilim altında takılan fiş, kısa devre) kim durduracak. Bu kararlar atlanınca aynı dört arıza görülür:

- **Elle tutulamayan regülatör:** lineer bir regülatör büyük bir gerilim farkını ısıya çeviriyordur.
- **Açılışta çöken ray:** boş kondansatörleri dolduran ani akım (inrush), kaynağı ya da besleyen rayı aşağı çeker.
- **Rastgele resetler:** işlemci, rayı yerine oturmadan çalışmaya başlamıştır.
- **Sahada bozulan giriş katı:** kart gerilim altındaki bir kabloya takılmıştır; tezgâhta bu hiç denenmemiştir.

Bu ders güç mimarisini baştan sona kurar: raylar ve güç bütçesi, her ray için regülatör seçimi, açılış sırası ve reset, ani akım ve sıcak takma (hot-plug), giriş koruma zinciri, beslemenin kesilmesi. Gerisi komşu derslerdedir: pil ve sükûnet akımı (Iq) [[lesson:low-power|pilli ve düşük güçlü tasarım]], TVS seçimi ve ters polarite yöntemleri [[lesson:esd-protection|ESD ve koruma]], dönüştürücünün yerleşimi [[lesson:power-layout|güç kaynağı yerleşimi]], dekuplaj [[lesson:pdn|güç dağıtımı ve dekuplaj]].

## Önce liste: raylar ve yükler

Güç ağacı bir yük tablosuyla başlar. Her yük için veri sayfasından beş şey toplanır:

- **Gerilim ve toleransı:** yükün kabul ettiği aralık.
- **Tipik ve en yüksek akım:** tipik değer ısıyı ve verimi, en yüksek değer regülatörün ve girişin boyutunu belirler.
- **Gürültü duyarlılığı:** ADC ve sensör ön katı gibi yükler ayrı, sessiz bir ray ister.
- **Sıralama (sequencing) isteği:** rayın hangi sırada geleceği ve rampasının ne kadar süreceği.
- **Uykuda kapatılıp kapatılmadığı:** kapatılacaksa bir yük anahtarı (load switch) ya da etkinleştirme (EN) girişi olan bir regülatör gerekir.

Dersin örnek kartı 12 V’luk bir adaptörden beslenir (10,8–13,2 V); ortam 40 °C’dir:

| Yük | Ray | Tipik akım | En yüksek akım | İstek |
|---|---|---|---|---|
| LED’ler ve ekran | 5 V | 300 mA | 500 mA | gürültüye duyarsız |
| Mikrodenetleyici ve sayısal devre | 3,3 V sayısal | 150 mA | 250 mA | rayı izleyen bir reset |
| ADC ve sensör ön katı | 3,3 V analog | 20 mA | 30 mA | ayrı, sessiz ray |

> [!NOTE] Örnek kartın gerilimleri, akımları ve regülatör değerleri (verim, Iq, θJA ve ötekiler) ile kondansatör, kablo ve süre değerleri örnek değerlerdir; kendi parçanızın veri sayfası önce gelir. Kurallar ve ölçülmüş örnekler şu belgelerdendir: TI SLYT598 ve SSZT890 (sıralama), SSZTAD7 (PSRR), SLVA670A (ani akım), SLVA862 (eFuse), SLVAE47A ve SSZTAQ7 (gerilim gözetleyici, yani reset entegresi), SLVA139 (ters polarite), Analog Devices’ın sıcak takma üzerine teknik yazısı ve onun dayandığı Linear Technology AN88.

## Güç ağacını kurmak

Üç ray tek girişten üretilir. U1 bir buck’tır: 12 V’tan 5 V üretir (verim %90, anma akımı 2 A) ve LED’lerle birlikte iki LDO’yu besler. U2, 3,3 V sayısal rayı (Iq 50 µA, düşüm gerilimi (dropout) 0,3 V, anma akımı 800 mA, θJA 60 °C/W); U3, 3,3 V analog rayı üretir (Iq 25 µA, düşüm gerilimi 0,2 V, anma akımı 150 mA, θJA 150 °C/W).

[[fig:power-tree]]

Güç ağacı hesaplayıcısı akımları yüklerden kaynağa doğru toplar (yük tablosunda rayın sütunu "Hat" adını taşır). Kaynaktan tipik durumda 12 V’ta **217,6 mA** (2,612 W), en kötü durumda 10,8 V’ta **401,3 mA** (4,334 W) çekilir. Yüklere 2,061 W (en kötü durumda 3,424 W) gider; toplam kayıp 550,5 mW (909,8 mW), toplam verim %78,9’dur (%79,0). [[calc:powertree?s=12_10.8_13.2_40_12V&r=0_buck_5_90__2000__U1&r=1_ldo_3.3_50_0.3_800_60_U2&r=1_ldo_3.3_25_0.2_150_150_U3&l=1_300_500_LED&l=2_150_250_MCU&l=3_20_30_ADC|Örnek kartın güç ağacı]]

| Regülatör | Çıkış akımı, tipik / en kötü | Kayıp, tipik / en kötü | Bağlantı sıcaklığı, tipik / en kötü |
|---|---|---|---|
| U1 (buck, 5 V) | 470,1 / 780,1 mA; anma akımının %24’ü / %39’u | 261,2 / 433,4 mW | θJA girilmedi |
| U2 (LDO, 3,3 V sayısal) | 150 / 250 mA | 255,3 / 425,2 mW | 55,3 / 65,5 °C |
| U3 (LDO, 3,3 V analog) | 20 / 30 mA | 34,13 / 51,13 mW | 45,1 / 47,7 °C |

- **En kötü durum nedir, neye yarar?** Bütün yükler en yüksek akımındadır; LDO en yüksek giriş geriliminde (en büyük kayıp), anahtarlamalı regülatör en düşük giriş geriliminde (en büyük giriş akımı) hesaplanır. Buradaki 401,3 mA ve 4,334 W adaptörü, konnektörü, sigortayı ve giriş izlerini boyutlandırır; tipik sayılar ısıyı ve verimi anlatır.
- **Kayıp nerede?** Bütün gücü taşıyan U1 261,2 mW kaybeder; yalnızca 150 mA taşıyan U2 ise 255,3 mW: toplam kaybın 255,3 / 550,5 = %46’sı tek bir LDO’dadır.
- **Modelin kapsamadıkları:** verim tek bir sayı alınır; açılış ve ani akım yoktur; kablo ve iz üzerindeki gerilim düşümü yoktur ([[calc:dcdrop|güç yolu gerilim düşümü]]).

## Her ray için hangi regülatör?

Akla ilk gelen kestirme, 3,3 V’u doğrudan 12 V’tan bir LDO ile üretmektir. Hesaplayıcının kullandığı bağıntılar bunun neden olmayacağını gösterir; pilli kartlarda aynı seçime sükûnet akımı da girer ([[lesson:low-power|pilli ve düşük güçlü tasarım]]):

\`\`\`
LDO:       I_giriş = I_çıkış + I_q        P_kayıp = (V_giriş − V_çıkış) · I_çıkış + V_giriş · I_q
Buck:      P_giriş = P_çıkış / η          P_kayıp = P_çıkış · (1 / η − 1)
Sıcaklık:  T_j = T_ortam + P_kayıp · θJA
\`\`\`

- **Kestirme ve seçilen ağaç:** aynı U2 doğrudan 12 V’a bağlanırsa kaybı tipik durumda 1,306 W, en kötü durumda (13,2 V girişte) **2,476 W**; bağlantı sıcaklığı 118,3 °C ve **188,5 °C**; verim %27,5 ve %25,0 olur: araç 125 °C sınırının aşıldığını bildirir. 5 V’tan beslenince en kötü durumda 0,425 W harcar (Iq sayılmadan) ve **65,5 °C**’ye çıkar: sınıra 59,5 °C pay kalır; bu ortamda taşıyabileceği en yüksek güç 1,417 W’tır ([[lesson:thermal|termal tasarım]]). [[calc:powertree?s=12_10.8_13.2_40_12V&r=0_ldo_3.3_50_0.3_800_60_U2&l=1_150_250_MCU|Kestirme: 12 V’tan doğrudan LDO]] [[calc:thermal?ps=ldo&vin=5&vin_u=V&vout=3.3&vout_u=V&io=0.25&io_u=A&ja=60&ja_u=KW&ta=40&ta_u=C|U2: 5 V → 3,3 V, 250 mA]]
- **Zincirde verimler çarpılır.** 3,3 V sayısal raya giden güç önce U1’den (%90), sonra U2’den (%66,0) geçer: 0,90 · 0,66 = 0,594. LDO’nun verimi yaklaşık V_çıkış / V_giriş’tir: 3,3 / 5 = 0,66.
- **Düşüm gerilimi (dropout) denetimi:** girişin en düşük değerinde bile V_giriş − V_çıkış, düşüm geriliminden büyük kalmalıdır. Burada 5 − 3,3 = 1,7 V vardır; U2 0,3 V, U3 0,2 V ister. Ara rayı düşürmek LDO’nun kaybını azaltır ama bu payı da, sonraki bölümdeki PSRR’yi de azaltır.
- **İkinci bir buck ne zaman değer?** U2’nin kaybı akımla büyür: 1,7 V · I. 1,417 W’lık sınıra 1,417 / 1,7 ≈ 0,83 A’de varılır: anma akımının (800 mA) hemen yanında. Yük o düzeye yaklaşıyorsa 3,3 V sayısal ray için ikinci bir buck gerekir; bobini ve kondansatörleri [[calc:dcdc|DC-DC dönüştürücü]] hesaplayıcısıyla seçilir, yerleşimi [[lesson:power-layout|güç kaynağı yerleşimi]] dersindedir.

| Eleman | Kayıp | Gürültü | Ne zaman |
|---|---|---|---|
| LDO | (V_giriş − V_çıkış) · I + V_giriş · I_q | anahtarlamaz; girişteki dalgalanmayı PSRR’si kadar zayıflatır | gerilim farkı ve akım küçükse; sessiz bir ray gerekiyorsa |
| Buck (anahtarlamalı regülatör) | P_çıkış · (1 / η − 1) | anahtarlama frekansında dalgalanma üretir | gerilim farkı ya da akım büyükse |
| Yük anahtarı (load switch) ya da ferrit boncuk | I² · R | regüle etmez: çıkışı girişten I · R kadar düşüktür | bir rayı kapatmak ya da aynı gerilimden ayrı bir kol ayırmak için |

## Gürültüye duyarlı ray: süzgeç olarak LDO

U3’ün işi verim değil, sessizliktir: buck’ın 5 V rayındaki anahtarlama dalgalanmasını ADC’den uzak tutar. Bunu ne kadar yaptığını **PSRR** (güç kaynağı bastırma oranı) söyler: girişteki, belirli bir frekanstaki AC bileşenin çıkışa ne kadar zayıflayarak geçtiği, dB olarak (TI SSZTAD7). Büyük sayı daha çok zayıflatmadır; bazı üreticiler eksi işaretle yazar. Veri sayfası tabloları PSRR’yi çoğu zaman yalnızca 120 Hz ya da 1 kHz’te verir; anahtarlama dalgalanması için eğriyi dalgalanmanın frekansında okuyun.

\`\`\`
PSRR = 20 · log10(V_dalgalanma,giriş / V_dalgalanma,çıkış)        zayıflatma = 10^(PSRR / 20) kat
\`\`\`

- **TI’ın örneği:** bir DC/DC 12 V’tan 4,3 V, arkasındaki LDO (TPS717) 3,3 V üretir; dalgalanma 1 MHz’te ±50 mV’tur. 150 mA’lik yükte, 1 V’luk giriş–çıkış farkı ve 1 µF’lık çıkış kondansatörüyle 1 MHz’teki PSRR 45 dB’dir: 10^(45 / 20) = 178 kat; çıkışta ±281 µV kalır.
- **Fark azalınca PSRR düşer.** Fark 250 mV’a inince aynı LDO’nun 1 MHz’teki PSRR’si 23 dB’ye düşer (10^(23 / 20) = 14 kat): ±50 mV / 14 ≈ ±3,6 mV. Geçiş elemanı düşüm bölgesine yaklaşmıştır; çıkış akımı azalırsa düşüm gerilimi de azalır ve PSRR toparlanır. Aynı 250 mV’ta çıkış kondansatörü 1 µF’tan 10 µF’a çıkınca 1 MHz’teki PSRR 42 dB’ye yükselir: giriş–çıkış farkı alçak ve orta frekansta güçlü, yüksek frekansta da belirgin biçimde; çıkış kondansatörü ve kart yerleşimi en çok 100 kHz’in üzerinde etkilidir.

Verim ile sessizlik burada çekişir: fark büyüdükçe PSRR iyileşir, kayıp artar. U3’te fark 5 − 3,3 = 1,7 V, kayıp tipik 34,13 mW’tır; yine de U3’ün gerçek PSRR’si kendi eğrisinden, anahtarlama frekansında ve kendi yük akımında okunur: örnekteki sayılar başka bir parçanındır. LDO’nun önüne ferrit boncuk koymanın rezonans tuzağı [[lesson:passives|pasif bileşenlerin gerçek davranışı]], rayın yük tarafındaki kondansatörler [[lesson:pdn|güç dağıtımı ve dekuplaj]] dersindedir.

## Açılış: sıra, rampa ve reset

İşlemciler, FPGA’lar ve bazı ADC’ler raylarının belirli bir sırayla ve belirli bir hızla gelmesini ister ([[lesson:schematic-review|şematik inceleme]]). Bir FPGA üçten onun üzerine kadar ray isteyebilir; üreticinin önerdiği sıraya uymak açılışta aşırı akım çekilmesini, dolayısıyla hasarı önler (TI SLYT598).

- **Evrensel bir kural yoktur.** İstekler üreticiden üreticiye, aynı üreticinin aileleri arasında bile değişir. TI’ın FPGA’lar üzerine iki yazısı "tipik" kapanış sırasını farklı anlatır: SSZT890’a göre çekirdek rayı ilk açılan ve ilk kapanan raydır; SLYT598’e göre kapanış, açılışın ters sırasıyla yapılır. Karar veren, kullandığınız parçanın veri sayfasıdır.
- **Rampa da bir istektir.** FPGA’larda tipik olarak rampa monoton olmalı, yani gerilim durmadan yükselmeli ve bütün raylar 40 ya da 50 ms içinde son değerlerinin %95’ine varmalıdır (TI SSZT890). Veri sayfaları yükselme ve kapanma zamanlamasını da verir.
- **Örnek kartta** U1’in PG (power good) çıkışı U2 ile U3’ün EN girişlerine bağlanır (aşağıdaki tabloda ikinci yöntem): 3,3 V rayları, 5 V rayı PG eşiğine (genellikle son değerin %90’ı) varmadan başlamaz. PG çıkışları çoğu regülatörde, reset çıkışları birçok gözetleyicide açık drenlidir: bir çekme (pull-up) direnci ister.

| Yöntem | Nasıl çalışır, neyi garanti eder | Ne yapamaz |
|---|---|---|
| EN girişlerinde farklı RC gecikmeleri | en basit çözüm; raylar art arda başlar | sıcaklıkla ve yarım kalan ya da tekrarlanan açılışlarda güvenilmez; kapanış sırası yok |
| Bir regülatörün PG çıkışı sonrakinin EN girişine | sonraki ray, önceki PG eşiğine (genellikle son değerin %90’ı) varınca başlar; ucuzdur | süre kolay ayarlanmaz; kapanış sırası yok |
| Gecikmeli reset entegresi | rayı dar bir eşikle izler (son değerin %3’ü içinde ya da daha dar) ve ayarlanan süre sonunda sıradaki rayı bırakır; regülatörde PG pini gerekmez | kapanış sırası yok |
| Analog sıralayıcı | EN’den sonra çıkışlarını iç zamanlayıcılarla sırayla bırakır; kapanışta ters sıra; art arda bağlanabilir | zamana dayanır: PG işaretleri bağlanmadıkça rayları izlemez |
| Mikrodenetleyici ya da PMBus’lı sistem izleyici | her rayı ölçer ve sıradakini açar, açılışta da kapanışta da; izleyici ayarlanabilir rampa, gecikme ve bağımlılık, gerilim ve akım izleme, arıza kaydı ekler | yazılım, zamanlayıcı ve pin ister |

[[fig:sequence]]

### Reset ve gerilim gözetleyici

İşlemcinin çalışmaya ne zaman başlayacağını rayın kendisi değil, reset belirler. Gerilim gözetleyici (reset entegresi) rayı izler ve ray eşiğin altındayken reset’i tutar (TI SLVAE47A, SSZTAQ7):

- **Dedektör mü, gözetleyici mi?** İkisi de düşük gerilimi hemen bildirir; fark, reset’in bırakılmasındadır. Dedektör mikrosaniyeler içinde bırakır; gözetleyici bir reset gecikmesi (şekilde t_delay; tipik olarak milisaniyeler) bekler. Örnek: 1,8 V’luk ray 1,67 V’a varınca sabit 20 ms sayılır, sonra reset bırakılır. Besleme, gecikmenin tamamı boyunca eşiğin (ve histerezisin) üzerinde kalmalıdır; gecikme çoğu parçada bir kondansatörle ayarlanır.
- **Eşik nominalin altındadır.** "3,3 V’luk" bir gözetleyici (nottaki TPS389033) 3,17 V’ta tetikler: nominalin yaklaşık %4 altında, çünkü 3,3 V’un kendisi normal bir durumdur. Doğruluk, eşiğin sıcaklık ve koşullar boyunca alt ve üst sınırlarıdır; alt sınır, yükün çalıştığı en düşük gerilimin üzerinde kalmalıdır.
- **Histerezis ve kısa çökmeler:** eşikte dalgalanma varsa ve histerezis azsa çıkış durmadan açılıp kapanır (bir parçada, TPS3808’de, iç histerezis 6 mV’tur); histerezis bir dirençle artırılabilir ([[calc:hysteresis?mode=noninv&ref=fixed|histerezis hesaplayıcısı]]). Reset için en kısa bir darbe genişliği gerekir: ondan kısa çökmeler reset üretmez.
- **Çok düşük gerilimde ve kesintide:** besleme, gözetleyicinin kendi çalışma eşiğinin (Vpor) altındayken çıkışı belirsizdir. Güç kesintisi (power-fail) girişi ise ana beslemeyi bir bölücüyle izleyen bir karşılaştırıcıdır (yazıda tipik eşik 1,225 V): ray reset eşiğinin altına inmeden birkaç milisaniye önce uyarır ([[calc:divider|gerilim bölücü]]). Elle reset girişi ve watchdog da aynı entegrede bulunabilir.

**Düşük gerilim kilitleme (UVLO)** aynı soruyu regülatörün girişinde sorar. Anahtarlamalı regülatör en büyük giriş akımını en düşük giriş geriliminde çeker (araçta en kötü durum 10,8 V’tadır); zayıf bir kaynak açılışta çöker, regülatör kapanır, gerilim toparlanır ve regülatör yeniden dener. Histerezisli bir UVLO eşiği bu açılıp kapanmayı önler.

Örnek: eşiği 1,2 V olan, 1,2 µA çekme ve eşiğin üstünde 3,4 µA ek histerezis akımı veren bir EN pininde (TI TPS54360 veri sayfasının tipik değerleri) 9 V’ta açılıp 6 V’ta kapanmak için R1 = 887 kΩ ve R2 = 121 kΩ gerekir (E96); bu dirençlerle açılma 8,93 V, kapanma 5,92 V olur. İki koşula bakın: açılma gerilimi kaynağın en düşük geriliminin (10,8 V) altında, kapanma gerilimi hold-up hesabının dayandığı en düşük gerilimin (bu derste 7 V) altında kalmalıdır. Aynı veri sayfasının uç değerleriyle (eşik 1,1–1,3 V, çekme akımı 0,58–1,8 µA, histerezis akımı 2,2–4,5 µA; dirençler nominal) açılma 7,57–10,32 V, kapanma 3,58–8,36 V arasına yayılır. İlk koşul sağlanır, ama seri bir diyot girişi 10,35 V’a indirdiğinde pay neredeyse kalmaz; ikinci koşul sağlanmaz. Eşiklerin dar olması gerekiyorsa EN girişini bir gerilim gözetleyici sürer (TI SLVAE47A); gerekmiyorsa hold-up, kapanma geriliminin en yüksek değerine göre yeniden hesaplanır. [[calc:hysteresis?mode=uvlo&solve=design&ut=ihys&ven=1.2&i1=1.2&i1_u=uA&ihys=3.4&ihys_u=uA&vstart=9&vstop=6|UVLO bölücüsü: 9 V’ta aç, 6 V’ta kapat]] [[calc:hysteresis?mode=uvlo&solve=analyze&ut=ihys&ven=1.3&i1=0.58&i1_u=uA&ihys=2.2&ihys_u=uA&r1=887k&r2=121k|Uç değerler: en yüksek eşikler]] [[calc:hysteresis?mode=uvlo&solve=analyze&ut=ihys&ven=1.1&i1=1.8&i1_u=uA&ihys=4.5&ihys_u=uA&r1=887k&r2=121k|Uç değerler: en düşük eşikler]]

## Ani akım: açılışta ve sıcak takmada

Boş bir kondansatöre gerilim uygulandığında akımı gerilimin yükselme hızı belirler (TI SLVA670A):

\`\`\`
I = C · dV / dt
\`\`\`

dV rampa boyunca gerilim değişimi, dt yükselme süresidir. TI’ın ölçümlerinde 3,3 V’luk bir besleme 47 µF’a açılırken 3,12 A’in üzerinde, 22 µF’a açılırken 1,6 A çekmiştir. İki ayrı sorun çıkar:

- **Tepe akım** konnektörlerin, klemenslerin ve izlerin anma değerlerini aşabilir.
- **Çalışan bir raya kapasitif yük bağlamak rayı çökertir.** Yükselme hızı denetlenmeden 3,3 V’luk raya bağlanan 100 µF 6,88 A çekmiş, ray 960 mV’a düşmüştür: o raydaki öteki modüller resetlenebilir. 1,8 V’luk bir buck çıkışına bağlanan 100 µF ise 6,46 A çekmiş, ray 320 mV’a inmiştir (%82 düşüş); yükselme hızı denetimli bir yük anahtarıyla tepe 960 mA’e inmiş, ray kayda değer biçimde düşmemiştir.

Çarelerin hepsi yükselme süresini uzatır: regülatörün yumuşak başlatması (soft start), RC ile yavaşlatılan ayrık bir MOSFET devresi ya da yükselme süresi denetimli (sabit ya da kondansatörle ayarlanan) tümleşik bir yük anahtarı. TI’ın örneği: 3,3 V, 22 µF ve en çok 600 mA için yükselme süresi en az 22 µF · 3,3 V / 600 mA = 121 µs olmalıdır (27,3 V/ms). Örnek kartın 5 V rayında toplam 100 µF ve 2 ms’lik yumuşak başlatma ile akım 100 µF · 5 V / 2 ms = **250 mA**’dir (2,5 V/ms); rampa boyunca yük akımına eklenir.[[calc:inrush?mode=ramp&v=3.3&v_u=V&c=22u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=121&tss_u=us|TI’ın örneği: 22 µF, 121 µs]] [[calc:inrush?mode=ramp&v=5&v_u=V&c=100u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=2&tss_u=ms|5 V rayı: 100 µF, 2 ms]]

**Sıcak takma (hot-plug)** başka bir olaydır: rampa yoktur, gerilim altındaki kablo karta bir anda bağlanır. Kablonun endüktansı ile düşük ESR’li seramik giriş kondansatörü az sönümlü bir LC devresi kurar: akım tepe yapar, kondansatörün gerilimi kaynağın üzerine çıkar (Analog Devices; Linear Technology AN88). Hesaplayıcı bunu seri R-L-C devresinin basamak yanıtıyla bulur; örnekte 12 V, 2 µH’lik bir kablo, kaynak ve kabloda 50 mΩ, iz ve konnektörde 10 mΩ vardır:

- **Yalnızca seramik:** 22 µF ve 5 mΩ ESR ile toplam seri direnç 65 mΩ, sönüm oranı ζ = 0,108’dir; tepe akım 34 A, kondansatördeki en yüksek gerilim **20,5 V** olur: 12 V’luk bir kaynaktan. [[calc:inrush?mode=plug&v=12&v_u=V&c=22u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.005&esr_u=ohm&rtr=0.01&rtr_u=ohm&l=2u&l_u=H|Yalnızca 22 µF seramik]]
- **Sönümlü:** ESR’si 0,5 Ω olan 100 µF’lık bir elektrolitikle ζ = 1,98 olur (aşırı sönümlü): gerilim 12 V’u aşmaz, tepe akım 18,7 A’dir. [[calc:inrush?mode=plug&v=12&v_u=V&c=100u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.5&esr_u=ohm&rtr=0.01&rtr_u=ohm&l=2u&l_u=H|100 µF elektrolitik, 0,5 Ω]]

> [!WARN] Aşma, regülatörün girişinin mutlak en yüksek gerilimini geçerse regülatör hasar görebilir. Çare sönümlemektir: bir elektrolitik ya da küçük bir seri dirençli seramik kondansatör; TVS son savunmadır ([[lesson:esd-protection|ESD ve koruma]]). Hesaplayıcı tek bir kondansatörü modeller; gerçek kartta elektrolitik seramiklere paralel durur: sonucu kendi kablonuzla ölçün.

## Giriş zinciri: kim neyi durdurur?

[[fig:input-chain]]

Sıra: konnektör → sigorta, PTC ya da eFuse → ters polarite elemanı → TVS → giriş kondansatörü ve süzgeç → regülatör. Sigorta en öndedir ki TVS’nin çektiği akım da ondan geçsin; [[lesson:example-project|uçtan uca örnek proje]] de PTC’yi TVS’nin önüne aynı gerekçeyle koyar.

| Kat | Neyi durdurur | Sınırı |
|---|---|---|
| Sigorta | kısa devre ve aşırı yük | anma akımının epey üzerinde bir arıza akımı ister; milisaniyeler ile saniyeler arasında tepki verir; atınca değiştirilir |
| PTC | aynısını, kendini sıfırlayarak | ısıl çalışır: en iyi durumda birkaç milisaniye; her sıfırlanmadan sonra direnci artar |
| eFuse | aşırı akım ve kısa devre (hızlı), ani akım, aşırı gerilim, ters akım; kendini ısıl olarak korur | bir entegredir: kendi anma gerilimi ve akımı içinde korur; özellikleri parçadan parçaya değişir |
| Ters polarite elemanı | ters bağlanan besleme | diyot gerilim düşürür ve ısınır; P-MOSFET iletimdeyken ters akımı kesmez |
| TVS | kısa süreli gerilim darbeleri | sürekli aşırı gerilimde iletir ve ısınır; kıskaç gerilimi sonraki parçaların sınırının altında olmalıdır |
| Giriş kondansatörü | kısa besleme kesintileri; ESR’si varsa sıcak takma çınlaması | kendisi ani akım çeker; yalnızca seramikse sıcak takmada aşma yapar |

- **Sigortanın tam açma noktasını kestirmek zordur** (TI SLVA862): temkinli seçilmiş bir sigorta ani akımda atabilir. Erime I²t değerini ani akım darbesiyle [[calc:protection?mode=fuse|sigorta seçimi]] hesaplayıcısında karşılaştırın; sigorta açana kadar izin dayandığını [[calc:fusing|eritme akımı]] hesaplayıcısıyla denetleyin.
- **eFuse**, FET’i içinde olan etkin bir koruma entegresidir. Çıkış rampası tek bir kondansatörle ayarlanır; akım sınırı ayarlıdır (sınırlayan ya da devre kesici gibi davranan, kilitlenen ya da yeniden deneyen türleri vardır); kısa devrede hızlı keser (rapordaki parçalarda 200 ns’nin altında, hızlı kesme eşiği ayarlanan sınırın 1,6 katı). Aşırı gerilimde keser ya da kıskaçlar (örnek: 12 V nominal için 16,5 V’ta kesme); ısıl kapanması (tipik 150 °C) ve sıralamada kullanılabilen bir PG çıkışı vardır. Ayrık bir devre aynı işi P-MOSFET, seri diyot, sigorta ve karşılaştırıcılarla yapar; bedeli diyotun kaybı (rapordaki örnekte 2 A’de yaklaşık 1,4 W) ve geçiş FET’inin ısıl korumasının olmamasıdır.
- **TVS’nin yeri bir karardır.** Bu sırada TVS ters polarite elemanının arkasındadır: ters bağlantıda eleman keser, TVS akım görmez. Tek yönlü bir TVS elemanın önüne konursa ters bağlanan beslemede diyot gibi iletir ve sigortayı attırır: bu, [[lesson:esd-protection|ESD ve koruma]] dersindeki "sigorta + paralel diyot" yöntemidir. Hangisini istediğinizi bilerek seçin.
- **Ters polarite elemanının bedeli:** bu kartın en kötü giriş akımında (0,4 A) seri bir Schottky 450 mV düşürür ve 180 mW harcar (giriş gücünün %3,75’i); 20 mΩ’luk bir P-MOSFET’te düşüm RDS(on) · I = 8 mV, kayıp 3,2 mW’tır (TI SLVA139). Diyot en düşük girişi 10,8 − 0,45 = 10,35 V’a indirir. [[calc:protection?mode=rev&vin=12&vin_u=V&il=0.4&il_u=A&vf=0.45&vf_u=V&rds=20&rds_u=mohm|12 V, 0,4 A: diyot ile P-MOSFET]]

## Besleme kesilince: hold-up ve kapanış

Adaptör çekildiğinde kartın yarım kalan işi bitirmesi (bir kaydı yazması, çıkışlarını güvenli duruma alması) için birkaç milisaniye gerekebilir. O enerji giriş kondansatöründe durur; kapanış da açılış kadar tasarlanır.

- **Hold-up:** U1’in en kötü durumdaki çıkış gücü 3,9 W’tır; %90 verimle girişten 3,9 / 0,9 = 4,333 W çeker. Giriş 10,8 V’tan 7 V’a inerken 10 ms dayanmak için en az **1281 µF** gerekir. Kondansatör anma değerinin %80’inde olabileceğinden nominal değer en az 1602 µF, E6 serisinde **2200 µF** olur (en düşük kapasiteyle 13,7 ms). Sabit güçte gerilim düştükçe akım artar: boşalmanın sonunda 619 mA. Varsayım: buck, 7 V girişe kadar 5 V’u tutar; gerçek değeri veri sayfasından okuyun. [[calc:holdup?solve=cap&load=power&p=3.9&p_u=W&eff=90&eff_u=pct&v1=10.8&v1_u=V&v2=7&v2_u=V&t=10&t_u=ms&cmin=80&cmin_u=pct|Hold-up: 3,9 W, 10 ms]]
- **Mimari döngüseldir: büyük kondansatör eski soruları yeniden açar.** 2200 µF de açılışta dolacaktır ve sıcak takmada kablonun karşısındaki kondansatör artık odur: ani akımı yeniden hesaplayın. Giriş kesilince, engellenmediği sürece akım kondansatörden geriye, girişe doğru akar (TI SLVA862): seri diyot ya da ters akım engellemesi olan bir eFuse bunu engeller; P-MOSFET’li ters polarite devresi engellemez, çünkü giriş çekildiğinde MOSFET hâlâ iletimdedir ve kondansatör onun üzerinden geriye boşalabilir. Seri diyot kullanılıyorsa hold-up hesabı bir diyot düşümü kadar aşağıdan başlar.
- **Erken uyarı ve tanımlı kapanış:** gözetleyicinin güç kesintisi girişi işlemciye durumunu saklaması için süre kazandırır; algılama gecikmesini ve işin süresini hold-up süresine ekleyin. Bir anahtar yalnızca kapatılırsa çıkışı boşta kalır ve rayın nasıl düşeceğine yük karar verir: yük tanımsız bir durumda kalabilir. Çıkışı boşaltan bir yol (quick output discharge) düşüşü tanımlar.

> [!RULE] Her ray için üç soru sorun: en kötü durumda ne kadar akım ve ısı var; açılırken ve kapanırken ne oluyor; girişteki bir hatada onu kim koruyor?

## Senaryo: laboratuvarda çalışan kart sahada giriş regülatörünü yakıyor

Örnek kart tezgâhta aylarca sorunsuz çalıştı. Sahada, uzun bir kablonun ucundaki 12 V’luk adaptöre takılan kartların bazılarında U1 bozuluyor. Girişte yalnızca seramik kondansatör var.

1. **Farkı bulun.** Tezgâhta kablo önce bağlanıyor, kaynak sonra açılıyor: gerilim yavaşça yükseliyor. Sahada adaptör zaten prizde; gerilim altındaki fiş karta takılıyor: bu, sıcak takmadır.
2. **Hesaplayın.** 2 µH’lik kablo ve 22 µF seramikle ζ = 0,108’dir: kondansatörün gerilimi 12 V’luk kaynaktan 20,5 V’a, yani kaynağın 20,5 / 12 = 1,71 katına çıkar. Adaptör 13,2 V verirken aynı oran 13,2 · 1,71 ≈ 22,6 V eder. U1’in girişinin mutlak en yüksek gerilimi bunun altındaysa her takış bir risktir.
3. **Doğrulayın.** Osiloskopu tek seferlik yakalamaya alın, probu giriş kondansatörünün uçlarına toprak yayıyla tutun ve fişi gerilim altında takın ([[lesson:measurement|doğru ölçmek]]). Aranan, ilk tepenin yüksekliğidir.
4. **Düzeltin ve teste ekleyin.** Girişe ESR’si olan bir elektrolitik ekleyin: 100 µF ve 0,5 Ω ile ζ = 1,98, aşma yok. Seramikler yerinde kaldığı için sonucu yeniden ölçün; TVS’yi son savunma olarak koyun. Bundan sonra her giriş katı, sahadaki en uzun kabloyla ve gerilim altında takılarak denenir.

## Sık yapılan hatalar

- Yük tablosu olmadan regülatör seçmek; yalnızca tipik akımla ve nominal giriş gerilimiyle hesaplamak.
- Büyük bir gerilim farkını tek bir LDO ile düşürüp kaybı ve bağlantı sıcaklığını hesaplamamak; LDO’nun PSRR’sini anahtarlama frekansındaki eğriden değil, tablodaki 120 Hz değerinden almak.
- Sıralamayı EN girişlerindeki RC gecikmelerine bırakmak; kapanış sırasını hiç düşünmemek.
- Gözetleyicinin eşiğini, doğruluğunu ve gecikmesini yükün veri sayfasıyla karşılaştırmamak.
- Çalışan bir raya büyük bir kapasitif yükü yükselme hızı denetimi olmadan bağlamak.
- Girişte yalnızca seramik kondansatör bırakmak ve kartı gerilim altında takarak hiç denememek.
- Hold-up kondansatörünü ekledikten sonra ani akımı, ters akımı ve sıcak takmayı yeniden hesaplamamak.

> [!QUIZ] 5 V’tan 1,8 V üreten bir LDO 400 mA veriyor; θJA 60 °C/W, ortam 40 °C. Kayıp, bağlantı sıcaklığı ve verim nedir? Aynı LDO 3,3 V’luk bir raydan beslenirse ne değişir?
> 5 V’tan: P = (5 − 1,8) V · 0,4 A = 3,2 V · 0,4 A = 1,28 W; T_j = 40 + 1,28 · 60 = 116,8 °C, yani 125 °C sınırına yalnızca 8,2 °C kalır; verim 1,8 / 5 = %36. 3,3 V’tan: P = 1,5 V · 0,4 A = 0,6 W; T_j = 40 + 0,6 · 60 = 76 °C; verim 1,8 / 3,3 = %54,5. Ara ray kaybı yarıdan fazla azaltır; karşılığında 3,3 V’u üreten regülatör bu 400 mA’i de taşır.

## Kontrol listesi

- Her yükün gerilimi, toleransı, tipik ve en yüksek akımı, gürültü ve sıralama isteği tabloda.
- Güç ağacı tipik ve en kötü durum için hesaplandı; adaptör, konnektör, sigorta ve giriş izleri en kötü durum akımına göre seçildi.
- Her LDO’da kayıp, bağlantı sıcaklığı ve en düşük girişteki düşüm payı denetlendi; sessiz rayı besleyen LDO’nun PSRR’si anahtarlama frekansında, gerçek giriş–çıkış farkı ve yük akımıyla okundu.
- Açılış ve kapanış sırası her entegrenin veri sayfasından alındı; rampa monoton; reset, eşiği ve gecikmesi seçilmiş bir gözetleyiciden geliyor.
- Ani akım her ray ve her anahtarlanan yük için hesaplandı; yumuşak başlatma ya da yükselme hızı denetimi var.
- Giriş zincirinin sırası bilinçli seçildi; giriş, sahadaki kabloyla gerilim altında takılarak ölçüldü ve aşma regülatörün mutlak sınırının altında.
- Besleme kesilince olanlar düşünüldü: hold-up süresi, ters akım, erken uyarı ve rayların tanımlı düşüşü.

## Sırada ne var?

Ağaç kurulunca her rayın kendi işi başlar: regülatörün karttaki yerleşimi [[lesson:power-layout|güç kaynağı yerleşimi]], ısının atılması [[lesson:thermal|termal tasarım]], giriş koruma parçalarının seçimi [[lesson:esd-protection|ESD ve koruma]], kartın ilk kez enerjilendirilmesi [[lesson:bring-up|kartın ilk çalıştırılması]] dersindedir. Sıradaki ders rayın yük tarafını anlatır: [[lesson:pdn|Güç dağıtımı ve dekuplaj]].
`,
    en: `
## Why it matters

A few decisions that are made before the details of the schematic shape the rest of the board: which rails (supply lines) the board has, which regulator makes each of them, in which order they come up, and who stops a fault that arrives through the input (a reversed cable, a plug inserted live, a short circuit). When these decisions are skipped, the same four failures appear:

- **A regulator too hot to touch:** a linear regulator is turning a large voltage difference into heat.
- **A rail that sags at power-up:** the inrush current that charges the empty capacitors pulls down the source or the rail that feeds it.
- **Random resets:** the processor started before its rail had settled.
- **An input stage that dies in the field:** the board was plugged into a live cable, which nobody ever tried on the bench.

This lesson builds the power architecture from start to finish: the rails and the power budget, the choice of regulator for each rail, power-up order and reset, inrush current and hot plugging, the input protection chain, and the loss of the supply. The rest is in the neighbouring lessons: batteries and quiescent current (Iq) in [[lesson:low-power|battery-powered and low-power design]], choosing a TVS and the reverse-polarity methods in [[lesson:esd-protection|ESD and protection]], the layout of the converter in [[lesson:power-layout|power supply layout]], decoupling in [[lesson:pdn|power distribution and decoupling]].

## First the list: rails and loads

A power tree starts with a table of loads. For every load, five things are collected from its datasheet:

- **The voltage and its tolerance:** the range the load accepts.
- **Typical and maximum current:** the typical value decides heat and efficiency, the maximum decides the size of the regulator and of the input.
- **Sensitivity to noise:** loads such as an ADC and a sensor front end want a separate, quiet rail.
- **Sequencing demands:** when the rail has to come up and how long its ramp may take.
- **Whether it is switched off in sleep:** if it is, it needs a load switch or a regulator with an enable (EN) input.

The example board of this lesson is fed from a 12 V adapter (10.8–13.2 V); the ambient is 40 °C:

| Load | Rail | Typical current | Maximum current | Demand |
|---|---|---|---|---|
| LEDs and display | 5 V | 300 mA | 500 mA | not sensitive to noise |
| Microcontroller and digital circuits | 3.3 V digital | 150 mA | 250 mA | a reset that follows the rail |
| ADC and sensor front end | 3.3 V analog | 20 mA | 30 mA | a separate, quiet rail |

> [!NOTE] The voltages, currents and regulator values of the example board (efficiency, Iq, θJA and the others) and its capacitor, cable and timing values are example values; the datasheet of your own part comes first. The rules and the measured examples come from these documents: TI SLYT598 and SSZT890 (sequencing), SSZTAD7 (PSRR), SLVA670A (inrush current), SLVA862 (eFuses), SLVAE47A and SSZTAQ7 (voltage supervisors, that is, reset ICs), SLVA139 (reverse polarity), the Analog Devices technical article on hot plugging and Linear Technology AN88, on which it rests.

## Building the power tree

The three rails are made from one input. U1 is a buck: it makes 5 V from 12 V (efficiency 90 %, rated current 2 A) and feeds the LEDs and two LDOs. U2 makes the 3.3 V digital rail (Iq 50 µA, dropout voltage 0.3 V, rated current 800 mA, θJA 60 °C/W); U3 makes the 3.3 V analog rail (Iq 25 µA, dropout voltage 0.2 V, rated current 150 mA, θJA 150 °C/W).

[[fig:power-tree]]

The power-tree calculator adds up the currents from the loads towards the source (in its load table the column for the rail is headed "Rail"). In the typical case the source delivers **217.6 mA** at 12 V (2.612 W), in the worst case **401.3 mA** at 10.8 V (4.334 W). The loads take 2.061 W (3.424 W in the worst case); the total loss is 550.5 mW (909.8 mW) and the overall efficiency 78.9 % (79.0 %). [[calc:powertree?s=12_10.8_13.2_40_12V&r=0_buck_5_90__2000__U1&r=1_ldo_3.3_50_0.3_800_60_U2&r=1_ldo_3.3_25_0.2_150_150_U3&l=1_300_500_LED&l=2_150_250_MCU&l=3_20_30_ADC|The power tree of the example board]]

| Regulator | Output current, typical / worst case | Loss, typical / worst case | Junction temperature, typical / worst case |
|---|---|---|---|
| U1 (buck, 5 V) | 470.1 / 780.1 mA; 24 % / 39 % of the rated current | 261.2 / 433.4 mW | no θJA entered |
| U2 (LDO, 3.3 V digital) | 150 / 250 mA | 255.3 / 425.2 mW | 55.3 / 65.5 °C |
| U3 (LDO, 3.3 V analog) | 20 / 30 mA | 34.13 / 51.13 mW | 45.1 / 47.7 °C |

- **What is the worst case, and what is it for?** Every load draws its maximum current; an LDO is calculated at the highest input voltage (largest loss), a switching regulator at the lowest input voltage (largest input current). The worst-case 401.3 mA and 4.334 W size the adapter, the connector, the fuse and the input traces; the typical numbers describe heat and efficiency.
- **Where is the loss?** U1, which carries all of the power, loses 261.2 mW; U2, which carries only 150 mA, loses 255.3 mW: 255.3 / 550.5 = 46 % of the total loss sits in one LDO.
- **What the model leaves out:** the efficiency is one number; there is no start-up and no inrush current; there is no voltage drop in cables and traces ([[calc:dcdrop|power path voltage drop]]).

## Which regulator for each rail?

The tempting shortcut is to make 3.3 V straight from 12 V with an LDO. The relations the calculator uses show why that fails; on battery-powered boards the quiescent current enters the same choice as well ([[lesson:low-power|battery-powered and low-power design]]):

\`\`\`
LDO:          I_in = I_out + I_q        P_loss = (V_in − V_out) · I_out + V_in · I_q
Buck:         P_in = P_out / η          P_loss = P_out · (1 / η − 1)
Temperature:  T_j = T_ambient + P_loss · θJA
\`\`\`

- **The shortcut and the chosen tree:** with the same U2 connected straight to 12 V the loss is 1.306 W in the typical case and **2.476 W** in the worst case (at 13.2 V input); the junction temperature is 118.3 °C and **188.5 °C**; the efficiency is 27.5 % and 25.0 %: the tool warns that the 125 °C limit is exceeded. Fed from 5 V, it dissipates 0.425 W in the worst case (not counting Iq) and reaches **65.5 °C**: 59.5 °C are left to the limit, and the most it could dissipate in this ambient is 1.417 W ([[lesson:thermal|thermal design]]). [[calc:powertree?s=12_10.8_13.2_40_12V&r=0_ldo_3.3_50_0.3_800_60_U2&l=1_150_250_MCU|The shortcut: an LDO straight from 12 V]] [[calc:thermal?ps=ldo&vin=5&vin_u=V&vout=3.3&vout_u=V&io=0.25&io_u=A&ja=60&ja_u=KW&ta=40&ta_u=C|U2: 5 V → 3.3 V, 250 mA]]
- **Efficiencies multiply along the chain.** Power for the 3.3 V digital rail passes U1 (90 %) and then U2 (66.0 %): 0.90 · 0.66 = 0.594. The efficiency of an LDO is roughly V_out / V_in: 3.3 / 5 = 0.66.
- **The dropout check:** even at the lowest value of the input, V_in − V_out has to stay above the dropout voltage. Here there is 5 − 3.3 = 1.7 V; U2 needs 0.3 V and U3 0.2 V. A lower intermediate rail reduces the loss in the LDO, but it also reduces this margin and the PSRR of the next section.
- **When does a second buck pay?** The loss in U2 grows with the current: 1.7 V · I. The 1.417 W limit is reached at 1.417 / 1.7 ≈ 0.83 A, right next to the rated current (800 mA). If the load comes near that level, the 3.3 V digital rail needs a second buck; its inductor and capacitors are chosen with the [[calc:dcdc|DC-DC converter]] calculator, and its layout is in [[lesson:power-layout|power supply layout]].

| Element | Loss | Noise | When |
|---|---|---|---|
| LDO | (V_in − V_out) · I + V_in · I_q | does not switch; attenuates the ripple at its input by its PSRR | a small voltage difference and a small current; where a quiet rail is needed |
| Buck (switching regulator) | P_out · (1 / η − 1) | produces ripple at its switching frequency | a large voltage difference or a large current |
| Load switch or ferrite bead | I² · R | does not regulate: its output is I · R below its input | to switch a rail off, or to split a separate branch off the same voltage |

## A noise-sensitive rail: the LDO as a filter

The job of U3 is not efficiency but quiet: it keeps the switching ripple on the 5 V rail of the buck away from the ADC. How well it does that is given by its **PSRR** (power supply rejection ratio): how much an AC component at a given frequency is attenuated on its way from the input to the output, in dB (TI SSZTAD7). A larger number means more attenuation; some manufacturers write it with a negative sign. Datasheet tables often give the PSRR only at 120 Hz or 1 kHz; for switching ripple, read the curve at the frequency of the ripple.

\`\`\`
PSRR = 20 · log10(V_ripple,in / V_ripple,out)        attenuation factor = 10^(PSRR / 20)
\`\`\`

- **TI’s example:** a DC/DC makes 4.3 V from 12 V and the LDO behind it (a TPS717) makes 3.3 V; the ripple is ±50 mV at 1 MHz. With a 150 mA load, 1 V between input and output and a 1 µF output capacitor the PSRR at 1 MHz is 45 dB: a factor of 10^(45 / 20) = 178, which leaves ±281 µV at the output.
- **Less headroom, less PSRR.** With the difference reduced to 250 mV the PSRR of the same LDO at 1 MHz falls to 23 dB (a factor of 10^(23 / 20) = 14): ±50 mV / 14 ≈ ±3.6 mV. The pass element is close to dropout; a lower output current lowers the dropout voltage and the PSRR recovers. At the same 250 mV, raising the output capacitor from 1 µF to 10 µF brings the PSRR at 1 MHz up to 42 dB: the input-to-output difference helps strongly at low and medium frequency and still clearly at high frequency; the output capacitor and the board layout help mostly above 100 kHz.

Efficiency and quiet pull in opposite directions here: more headroom improves the PSRR and increases the loss. U3 has 5 − 3.3 = 1.7 V of headroom and loses a typical 34.13 mW; even so, the real PSRR of U3 is read from its own curve, at the switching frequency and at its own load current: the numbers of the example belong to another part. The resonance trap of a ferrite bead in front of the LDO is in [[lesson:passives|passive components as they really are]], the capacitors on the load side of the rail in [[lesson:pdn|power distribution and decoupling]].

## Power-up: order, ramp and reset

Processors, FPGAs and some ADCs need their rails in a given order and at a given ramp rate ([[lesson:schematic-review|schematic review]]). An FPGA can need from three to more than ten rails; following the sequence its manufacturer recommends avoids excessive current at start-up, and with it damage (TI SLYT598).

- **There is no universal rule.** The requirements differ from manufacturer to manufacturer and even between the families of one manufacturer. Two TI documents on FPGAs describe the "typical" power-down order differently: according to SSZT890 the core rail is the first on and the first off; according to SLYT598 power-down follows the reverse order of power-up. The datasheet of the part you use decides.
- **The ramp is a requirement too.** For FPGAs the ramp typically has to be monotonic, rising without a pause, and all rails have to reach 95 % of their final value within 40 or 50 ms (TI SSZT890). Datasheets give the timing of ramp-up and shutdown as well.
- **On the example board** the PG (power good) output of U1 goes to the EN inputs of U2 and U3 (the second method in the table below): the 3.3 V rails do not start before the 5 V rail has reached its PG threshold (usually 90 % of the final value). The PG output of most regulators and the reset output of many supervisors are open-drain: they need a pull-up resistor.

| Method | How it works, what it guarantees | What it cannot do |
|---|---|---|
| Different RC delays on the EN inputs | the simplest solution; the rails start one after another | unreliable over temperature and with incomplete or repeated power cycles; no power-down sequence |
| PG of one regulator into EN of the next | the next rail starts when the previous one reaches its PG threshold (usually 90 % of the final value); cheap | the timing is not easy to set; no power-down sequence |
| Reset IC with a delay | monitors the rail with a tight threshold (within 3 % of the final value, or tighter) and releases the next rail after a set time; the regulator needs no PG pin | no power-down sequence |
| Analog sequencer | after EN it releases its outputs one by one from internal timers; reverse order at power-down; can be cascaded | time-based: it does not monitor the rails unless PG signals are gated in |
| Microcontroller, or a system monitor with PMBus | measures each rail and enables the next, at power-up and at power-down; a monitor adds programmable ramps, delays and dependencies, voltage and current monitoring and fault logging | needs software, a timer and pins |

[[fig:sequence]]

### Reset and the voltage supervisor

When the processor starts to run is decided by reset, not by the rail itself. A voltage supervisor (reset IC) monitors the rail and holds reset while the rail is below its threshold (TI SLVAE47A, SSZTAQ7):

- **Detector or supervisor?** Both flag an undervoltage immediately; the difference is in the release. A detector releases within microseconds; a supervisor waits for a reset delay (t_delay in the figure; typically milliseconds). An example: when a 1.8 V rail reaches 1.67 V a fixed 20 ms is counted, then reset is released. The supply has to stay above the threshold (and the hysteresis) for the whole delay; on most parts the delay is set with a capacitor.
- **The threshold lies below nominal.** A "3.3 V" supervisor (the TPS389033 of the note) trips at 3.17 V: about 4 % below nominal, because 3.3 V itself is a normal condition. The accuracy is the lower and upper limit of the threshold over temperature and conditions; the lower limit has to stay above the lowest voltage at which the load works.
- **Hysteresis and short dips:** with ripple at the threshold and too little hysteresis the output toggles continuously (one part, the TPS3808, has 6 mV of internal hysteresis); a resistor can add hysteresis ([[calc:hysteresis?mode=noninv&ref=fixed|hysteresis calculator]]). A reset takes a minimum pulse width: dips shorter than that cause none.
- **At very low voltage and at a power failure:** while the supply is below the supervisor’s own power-on-reset voltage (Vpor), its output is indeterminate. A power-fail input is a comparator that watches the main supply through a divider (typical threshold in the article: 1.225 V): it warns several milliseconds before the rail falls below the reset threshold ([[calc:divider|voltage divider]]). A manual-reset input and a watchdog can be part of the same IC.

**Undervoltage lockout (UVLO)** asks the same question at the input of the regulator. A switching regulator draws its largest input current at the lowest input voltage (in the tool the worst case is at 10.8 V); a weak source sags at start-up, the regulator switches off, the voltage recovers and the regulator tries again. A UVLO threshold with hysteresis prevents this chattering.

An example: for an EN pin with a 1.2 V threshold that sources 1.2 µA and, above the threshold, a further 3.4 µA of hysteresis current (the typical values of the TI TPS54360 datasheet), starting at 9 V and stopping at 6 V takes R1 = 887 kΩ and R2 = 121 kΩ (E96); with these resistors the start voltage is 8.93 V and the stop voltage 5.92 V. Check two conditions: the start voltage has to stay below the lowest voltage of the source (10.8 V), and the stop voltage below the lowest voltage the hold-up calculation relies on (7 V in this lesson). With the limit values of the same datasheet (threshold 1.1–1.3 V, pull-up current 0.58–1.8 µA, hysteresis current 2.2–4.5 µA; nominal resistors) the start voltage spreads over 7.57–10.32 V and the stop voltage over 3.58–8.36 V. The first condition holds, but once a series diode has lowered the input to 10.35 V almost no margin is left; the second does not hold. Where the thresholds have to be tight, a voltage supervisor drives the EN input (TI SLVAE47A); where they do not, the hold-up is recalculated for the highest stop voltage. [[calc:hysteresis?mode=uvlo&solve=design&ut=ihys&ven=1.2&i1=1.2&i1_u=uA&ihys=3.4&ihys_u=uA&vstart=9&vstop=6|UVLO divider: start at 9 V, stop at 6 V]] [[calc:hysteresis?mode=uvlo&solve=analyze&ut=ihys&ven=1.3&i1=0.58&i1_u=uA&ihys=2.2&ihys_u=uA&r1=887k&r2=121k|Limit values: highest thresholds]] [[calc:hysteresis?mode=uvlo&solve=analyze&ut=ihys&ven=1.1&i1=1.8&i1_u=uA&ihys=4.5&ihys_u=uA&r1=887k&r2=121k|Limit values: lowest thresholds]]

## Inrush current: at power-up and at a hot plug

When a voltage is applied to an empty capacitor, the current is set by how fast the voltage rises (TI SLVA670A):

\`\`\`
I = C · dV / dt
\`\`\`

dV is the voltage change during the ramp and dt the rise time. In TI’s measurements a 3.3 V supply drew over 3.12 A when it started into 47 µF and 1.6 A into 22 µF. Two separate problems follow:

- **The peak current** can exceed the ratings of connectors, terminal blocks and traces.
- **Switching a capacitive load onto a running rail pulls the rail down.** 100 µF switched onto a 3.3 V rail without slew-rate control drew 6.88 A and the rail fell to 960 mV: other modules on that rail may reset. 100 µF switched onto the 1.8 V output of a buck drew 6.46 A and the rail fell to 320 mV (a drop of 82 %); with a slew-rate-controlled load switch the peak fell to 960 mA and the rail showed no significant drop.

All the remedies lengthen the rise time: the soft start of the regulator, a discrete MOSFET circuit slowed down by an RC, or an integrated load switch with a controlled rise time (fixed, or set with a capacitor). TI’s example: for 3.3 V, 22 µF and at most 600 mA the rise time has to be at least 22 µF · 3.3 V / 600 mA = 121 µs (27.3 V/ms). On the 5 V rail of the example board, a total of 100 µF and a 2 ms soft start give a current of 100 µF · 5 V / 2 ms = **250 mA** (2.5 V/ms), which adds to the load current during the ramp.[[calc:inrush?mode=ramp&v=3.3&v_u=V&c=22u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=121&tss_u=us|TI’s example: 22 µF, 121 µs]] [[calc:inrush?mode=ramp&v=5&v_u=V&c=100u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=2&tss_u=ms|The 5 V rail: 100 µF, 2 ms]]

**A hot plug** is a different event: there is no ramp, a live cable is connected to the board in an instant. The inductance of the cable and a low-ESR ceramic input capacitor form an underdamped LC circuit: the current peaks and the capacitor voltage rises above the source (Analog Devices; Linear Technology AN88). The calculator finds this from the step response of a series R-L-C circuit; the example has 12 V, a cable of 2 µH, 50 mΩ in the source and the cable and 10 mΩ in traces and connector:

- **Ceramic only:** with 22 µF and 5 mΩ of ESR the total series resistance is 65 mΩ and the damping ratio ζ = 0.108; the peak current is 34 A and the highest capacitor voltage **20.5 V**, from a 12 V source. [[calc:inrush?mode=plug&v=12&v_u=V&c=22u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.005&esr_u=ohm&rtr=0.01&rtr_u=ohm&l=2u&l_u=H|22 µF of ceramic only]]
- **Damped:** a 100 µF electrolytic with an ESR of 0.5 Ω gives ζ = 1.98 (overdamped): the voltage does not exceed 12 V and the peak current is 18.7 A. [[calc:inrush?mode=plug&v=12&v_u=V&c=100u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.5&esr_u=ohm&rtr=0.01&rtr_u=ohm&l=2u&l_u=H|100 µF electrolytic, 0.5 Ω]]

> [!WARN] If the overshoot exceeds the absolute maximum input voltage of the regulator, the regulator can be damaged. The cure is damping: an electrolytic capacitor, or a ceramic capacitor with a small series resistor; the TVS is the last line of defence ([[lesson:esd-protection|ESD and protection]]). The calculator models one capacitor; on a real board the electrolytic sits in parallel with the ceramics: measure the result with your own cable.

## The input chain: who stops what?

[[fig:input-chain]]

The order: connector → fuse, PTC or eFuse → reverse-polarity element → TVS → input capacitor and filter → regulator. The fuse comes first, so that the current the TVS draws flows through it too; [[lesson:example-project|a project from start to finish]] puts its PTC in front of the TVS for the same reason.

| Stage | What it stops | Its limit |
|---|---|---|
| Fuse | short circuits and overloads | needs a fault current well above its rating; responds in milliseconds to seconds; must be replaced once it has blown |
| PTC | the same, and it resets itself | works thermally: several milliseconds at best; its resistance rises after every reset |
| eFuse | overcurrent and short circuits (fast), inrush current, overvoltage, reverse current; protects itself thermally | it is an IC: it protects within its own rated voltage and current; the feature set differs from part to part |
| Reverse-polarity element | a reversed supply | a diode drops voltage and gets warm; a P-MOSFET does not block reverse current while it is on |
| TVS | short voltage pulses | conducts and heats up under a continuous overvoltage; its clamp voltage must be below the limit of the parts behind it |
| Input capacitor | short interruptions of the supply; the ringing of a hot plug, if it has ESR | draws inrush current itself; overshoots at a hot plug if it is ceramic only |

- **The exact trip point of a fuse is hard to predict** (TI SLVA862): a conservatively rated fuse may blow on the inrush current. Compare its melting I²t with the inrush pulse in the [[calc:protection?mode=fuse|fuse selection]] calculator, and check with the [[calc:fusing|fusing current]] calculator that the trace survives until the fuse opens.
- **An eFuse** is an active protection IC with the FET inside. The output ramp is set with one capacitor; the current limit is adjustable (there are versions that limit and versions that act as a circuit breaker, that latch off or retry); it trips fast on a short circuit (under 200 ns for the parts in the report, with a fast-trip threshold of 1.6 times the set limit). It cuts off or clamps an overvoltage (example: a cut-off at 16.5 V for a nominal 12 V); it has thermal shutdown (typically 150 °C) and a PG output that can be used for sequencing. A discrete circuit does the same with a P-MOSFET, a series diode, a fuse and comparators; the price is the loss in the diode (about 1.4 W at 2 A in the report’s example) and a pass FET without thermal protection.
- **Where the TVS goes is a decision.** In this order the TVS sits behind the reverse-polarity element: with a reversed supply the element blocks and the TVS sees no current. A unidirectional TVS placed in front of the element conducts like a diode on a reversed supply and blows the fuse: that is the "fuse + shunt diode" method of the lesson on [[lesson:esd-protection|ESD and protection]]. Choose deliberately which of the two you want.
- **The price of the reverse-polarity element:** at the worst-case input current of this board (0.4 A) a series Schottky drops 450 mV and dissipates 180 mW (3.75 % of the input power); in a 20 mΩ P-MOSFET the drop is RDS(on) · I = 8 mV and the loss 3.2 mW (TI SLVA139). The diode takes the lowest input down to 10.8 − 0.45 = 10.35 V. [[calc:protection?mode=rev&vin=12&vin_u=V&il=0.4&il_u=A&vf=0.45&vf_u=V&rds=20&rds_u=mohm|12 V, 0.4 A: diode against P-MOSFET]]

## When the supply goes away: hold-up and power-down

When the adapter is pulled, the board may need a few milliseconds to finish what it was doing (write a record, put its outputs into a safe state). That energy sits in the input capacitor; power-down is designed just as power-up is.

- **Hold-up:** the worst-case output power of U1 is 3.9 W; at 90 % efficiency it draws 3.9 / 0.9 = 4.333 W from the input. Lasting 10 ms while the input falls from 10.8 V to 7 V takes at least **1281 µF**. Because the capacitor may be at 80 % of its rated value, the nominal value is at least 1602 µF, in the E6 series **2200 µF** (13.7 ms at the lowest capacitance). At constant power the current rises as the voltage falls: 619 mA at the end of the discharge. The assumption: the buck holds 5 V down to an input of 7 V; read the real value in its datasheet. [[calc:holdup?solve=cap&load=power&p=3.9&p_u=W&eff=90&eff_u=pct&v1=10.8&v1_u=V&v2=7&v2_u=V&t=10&t_u=ms&cmin=80&cmin_u=pct|Hold-up: 3.9 W, 10 ms]]
- **The architecture is iterative: a large capacitor reopens earlier questions.** The 2200 µF too has to be charged at power-up, and at a hot plug it is now the capacitor that faces the cable: calculate the inrush again. When the input is removed, current flows backwards from the capacitor into the input unless it is blocked (TI SLVA862): a series diode, or an eFuse with reverse-current blocking, blocks it; a reverse-polarity circuit with a P-MOSFET does not, because the MOSFET is still on when the input is pulled and the capacitor can discharge backwards through it. With a series diode the hold-up calculation starts one diode drop lower.
- **Early warning and a defined power-down:** the power-fail input of the supervisor buys the processor time to save its state; add the detection delay and the duration of the task to the hold-up time. If a switch is simply turned off, its output floats and the load decides how the rail falls: the load can be left in an unknown state. A path that discharges the output (quick output discharge) defines the fall.

> [!RULE] Ask three questions for every rail: how much current and heat is there in the worst case; what happens while it comes up and goes down; who protects it when there is a fault at the input?

## Scenario: a board that works in the lab burns its input regulator in the field

The example board ran on the bench for months without a problem. In the field, where it is plugged into a 12 V adapter at the end of a long cable, U1 fails on some of the boards. There are only ceramic capacitors at the input.

1. **Find the difference.** On the bench the cable is connected first and the supply switched on afterwards: the voltage rises slowly. In the field the adapter is already in the wall socket and the live plug is pushed into the board: that is a hot plug.
2. **Calculate.** With 2 µH of cable and 22 µF of ceramic, ζ = 0.108: the capacitor voltage rises from a 12 V source to 20.5 V, that is, to 20.5 / 12 = 1.71 times the source. With the adapter at 13.2 V the same ratio gives 13.2 · 1.71 ≈ 22.6 V. If the absolute maximum input voltage of U1 is below that, every insertion is a risk.
3. **Confirm.** Set the oscilloscope to single-shot capture, hold the probe across the input capacitor with a ground spring and insert the live plug ([[lesson:measurement|measuring correctly]]). What you are looking for is the height of the first peak.
4. **Fix it and add it to the tests.** Add an electrolytic with some ESR at the input: with 100 µF and 0.5 Ω, ζ = 1.98 and there is no overshoot. The ceramics stay in place, so measure the result again; fit a TVS as the last line of defence. From now on every input stage is tried with the longest cable used in the field, plugged in live.

## Common mistakes

- Choosing regulators without a table of loads; calculating with the typical current and the nominal input voltage only.
- Dropping a large voltage difference in a single LDO without calculating its loss and junction temperature; taking the PSRR of an LDO from the 120 Hz value in the table instead of from the curve at the switching frequency.
- Leaving the sequencing to RC delays on the EN inputs; never thinking about the power-down order.
- Not comparing the threshold, the accuracy and the delay of the supervisor with the datasheet of the load.
- Switching a large capacitive load onto a running rail without slew-rate control.
- Leaving only ceramic capacitors at the input and never trying the board with a live plug.
- Not recalculating inrush, reverse current and the hot plug after adding a hold-up capacitor.

> [!QUIZ] An LDO that makes 1.8 V from 5 V delivers 400 mA; θJA is 60 °C/W and the ambient 40 °C. What are the loss, the junction temperature and the efficiency? What changes if the same LDO is fed from a 3.3 V rail?
> From 5 V: P = (5 − 1.8) V · 0.4 A = 3.2 V · 0.4 A = 1.28 W; T_j = 40 + 1.28 · 60 = 116.8 °C, which leaves only 8.2 °C to the 125 °C limit; the efficiency is 1.8 / 5 = 36 %. From 3.3 V: P = 1.5 V · 0.4 A = 0.6 W; T_j = 40 + 0.6 · 60 = 76 °C; the efficiency is 1.8 / 3.3 = 54.5 %. The intermediate rail cuts the loss by more than half; in return the regulator that makes 3.3 V carries these 400 mA as well.

## Checklist

- The voltage, the tolerance, the typical and maximum current and the noise and sequencing demands of every load are in a table.
- The power tree is calculated for the typical and the worst case; adapter, connector, fuse and input traces are chosen for the worst-case current.
- For every LDO the loss, the junction temperature and the dropout margin at the lowest input are checked; the PSRR of the LDO that feeds the quiet rail is read at the switching frequency, with the real input-to-output difference and load current.
- The power-up and power-down order is taken from the datasheet of every IC; the ramps are monotonic; reset comes from a supervisor whose threshold and delay were chosen.
- Inrush current is calculated for every rail and for every switched load; there is a soft start or slew-rate control.
- The order of the input chain was chosen deliberately; the input was measured with the cable used in the field, plugged in live, and the overshoot is below the absolute maximum of the regulator.
- The loss of the supply has been thought through: hold-up time, reverse current, early warning and a defined fall of the rails.

## What next?

Once the tree stands, each rail has work of its own: where the regulator goes on the board is in [[lesson:power-layout|power supply layout]], getting rid of the heat in [[lesson:thermal|thermal design]], choosing the input protection parts in [[lesson:esd-protection|ESD and protection]], and powering the board for the first time in [[lesson:bring-up|board bring-up]]. The next lesson covers the load side of the rail: [[lesson:pdn|Power distribution and decoupling]].
`,
  },
};
