import { figureFrom } from '../figures.js';
import { text, rect, arrow, wave, wire, node, ground, twoTerm, block, axes, dimH, dimV } from '../../ui/svg.js';

const S = {
  tr: {
    acCap: 'Üstte örnek profilin akımı (ölçekli değildir): ürün uykuda 2 µA çeker, 10 saniyede bir 20 ms boyunca 5 mA’e, dakikada bir 3 ms boyunca 15 mA’e çıkar; kesikli çizgi ortalama akımdır. Altta ortalamanın nelerden oluştuğu, hesaplayıcının verdiği değerlerle ve aynı ölçekte: uyku akımı 2 µA iken toplamın çoğu aktif süredir; 20 µA olunca çubuğun çoğunu uyku doldurur ve ömür 1,68 yıldan 257 güne iner.',
    acAct: 'aktif: 5 mA · 20 ms',
    acEv: 'radyo: 15 mA · 3 ms',
    acSleep: 'uyku: 2 µA',
    acAvg: 'ortalama 12,7 µA',
    acT: 'T = 10 s',
    acBar1: 'Uyku 2 µA: toplam 13 µA, 1,68 yıl',
    acBar2: 'Uyku 20 µA: toplam 30,97 µA, 257 gün',
    acLSleep: 'uyku',
    acLAct: 'aktif',
    acLEv: 'radyo',
    acLSelf: 'kendiliğinden boşalma',
    pdCap: 'Solda: gerçek pil, ideal bir kaynak ile iç direncidir (R_i); paralel kondansatör darbe akımını verir, pil onu uykuda R_i üzerinden yeniden doldurur. Sağda darbe sırasında besleme gerilimi (ölçekli değildir): kondansatör yokken gerilim darbe boyunca I · R_i kadar düşer (30 mA ve 30 Ω ile 0,9 V) ve pil boşalmadan devrenin kesme geriliminin altına iner; kondansatörle yalnızca biraz sarkar ve uykuda toparlanır.',
    pdCell: 'pil',
    pdV: '3,0 V',
    pdLoad: 'yük',
    pdAvg: 'ortalama',
    pdPulse: 'darbe',
    pdWithC: 'kondansatörle',
    pdNoC: 'kondansatörsüz',
    pdDrop: 'ΔV = I · R_i',
    pdCut: 'kesme gerilimi',
    slCap: 'Uyuyan örnek kart: pilden çıkan her yol ve akımı. Üstteki değerler ilk tasarımdır (toplam 57 µA); alttakiler düzeltmelerden sonrasıdır (toplam 3,5 µA): bölücü 2 × 1 MΩ yapılmış, çekme direnci ile sensör yalnızca kullanılırken beslenmiştir. Mikrodenetleyicinin kendi 2 µA’i en küçük kalemdi.',
    slCell: 'Pil',
    slV: '3,0 V',
    slBefore: 'uykuda toplam 57 µA',
    slAfter: 'düzeltmelerden sonra 3,5 µA',
    slMcu: 'uykuda',
    slDiv: 'Bölücü',
    slPull: 'Çekme',
    slSens: 'Sensör',
    slOn: 'hep açık',
    slDivAfter: '1,5 µA',
  },
  en: {
    acCap: 'Top: the current of the example profile (not to scale): the product draws 2 µA asleep, rises to 5 mA for 20 ms every 10 seconds and to 15 mA for 3 ms once a minute; the dashed line is the average current. Bottom: what the average is made of, with the values the calculator gives and to one scale: with a sleep current of 2 µA most of the total is the active time; at 20 µA sleep fills most of the bar and the life falls from 1.68 years to 257 days.',
    acAct: 'active: 5 mA · 20 ms',
    acEv: 'radio: 15 mA · 3 ms',
    acSleep: 'sleep: 2 µA',
    acAvg: 'average 12.7 µA',
    acT: 'T = 10 s',
    acBar1: 'Sleep 2 µA: total 13 µA, 1.68 years',
    acBar2: 'Sleep 20 µA: total 30.97 µA, 257 days',
    acLSleep: 'sleep',
    acLAct: 'active',
    acLEv: 'radio',
    acLSelf: 'self-discharge',
    pdCap: 'Left: a real cell is an ideal source with its internal resistance (R_i); the capacitor across it delivers the pulse current, and the cell recharges it through R_i during sleep. Right: the supply voltage during a pulse (not to scale): without the capacitor the voltage falls by I · R_i for as long as the pulse lasts (0.9 V with 30 mA and 30 Ω) and drops below the cut-off voltage of the circuit although the cell is not empty; with the capacitor it only sags a little and recovers during sleep.',
    pdCell: 'cell',
    pdV: '3.0 V',
    pdLoad: 'load',
    pdAvg: 'average',
    pdPulse: 'pulse',
    pdWithC: 'with capacitor',
    pdNoC: 'no capacitor',
    pdDrop: 'ΔV = I · R_i',
    pdCut: 'cut-off voltage',
    slCap: 'The example board asleep: every path out of the cell and its current. The values above are the first design (57 µA in total); the values below are after the fixes (3.5 µA in total): the divider was changed to 2 × 1 MΩ, and the pull-up and the sensor are powered only while they are used. The 2 µA of the microcontroller itself was the smallest item.',
    slCell: 'Cell',
    slV: '3.0 V',
    slBefore: 'asleep: 57 µA in total',
    slAfter: 'after the fixes: 3.5 µA',
    slMcu: 'asleep',
    slDiv: 'Divider',
    slPull: 'Pull-up',
    slSens: 'Sensor',
    slOn: 'always on',
    slDivAfter: '1.5 µA',
  },
};

// ---------------------------------------------------------------------------
// Figure 1: the current over time and what the average current is made of
// ---------------------------------------------------------------------------

function avgCurrent(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 44;
  const floor = 88; // sleep current
  // Two wake-ups one period apart and one radio burst; widths and heights are not to scale.
  const pts = [[x0, floor], [76, floor], [76, 42], [104, 42], [104, floor], [250, floor], [250, 24], [257, 24], [257, floor],
    [316, floor], [316, 42], [344, 42], [344, floor], [392, floor]];
  let b = axes(x0, 98, 352, 84, { xLabel: 't', yLabel: 'I' })
    + wave([[x0, 68], [392, 68]], 'wave2') + wave(pts)
    + text(110, 46, s.acAct, { anchor: 'start' })
    + text(110, 62, s.acAvg, { cls: 'val', anchor: 'start' })
    + text(177, 83, s.acSleep)
    + text(263, 28, s.acEv, { anchor: 'start' })
    + dimH(76, 316, 112, s.acT, { below: true, cls: 'lbl' });
  // The average as stacked bars, 9.6 px per µA: sleep, active time, radio event, self-discharge
  // (2 or 19.96 µA, 10 µA, 0.75 µA and 0.257 µA in the calculator).
  const bar = (y, sleep) => {
    let x = x0;
    return [[sleep, 'cu'], [96, 'soft'], [7.2, 'comp fill-ink'], [2.5, 'zone-bad']].map(([w, cls]) => {
      const r = rect(x, y, w, 12, cls);
      x += w;
      return r;
    }).join('');
  };
  b += text(x0, 146, s.acBar1, { anchor: 'start' }) + bar(151, 19.2)
    + text(x0, 180, s.acBar2, { anchor: 'start' }) + bar(185, 191.6);
  [[44, 'cu', s.acLSleep], [104, 'soft', s.acLAct], [164, 'comp fill-ink', s.acLEv], [234, 'zone-bad', s.acLSelf]].forEach(([x, cls, label]) => {
    b += rect(x, 206, 10, 10, cls) + text(x + 14, 215, label, { anchor: 'start' });
  });
  return figureFrom(420, 222, s.acCap, b);
}

// ---------------------------------------------------------------------------
// Figure 2: cell with internal resistance, reservoir capacitor and pulsed load; the rail during a pulse
// ---------------------------------------------------------------------------

function pulseDroop(lang) {
  const s = S[lang] ?? S.en;
  const flow = (x1, y1, x2, y2) => arrow(x1, y1, x2, y2, { cls: 'flow', headCls: 'arrow flow' });
  // Left: the dashed box is the real cell, an ideal source in series with its internal resistance.
  let b = rect(10, 22, 100, 146, 'ext', ' rx="4"') + text(60, 183, s.pdCell)
    + twoTerm('V', 34, 50, 34, 150, { name: s.pdV })
    + twoTerm('R', 34, 50, 130, 50, { name: 'R_i' })
    + twoTerm('C', 130, 50, 130, 150, { name: 'C', hi: true })
    + wire([130, 50], [184, 50])
    + twoTerm('I', 184, 50, 184, 150, { name: s.pdLoad })
    + wire([34, 150], [184, 150]) + node(130, 50) + node(130, 150) + ground(130, 150)
    + flow(60, 64, 94, 64) + text(77, 79, s.pdAvg)
    + flow(138, 42, 176, 42) + text(157, 36, s.pdPulse);
  // Right: the rail during one pulse. Without the capacitor it falls by I · R_i and crosses the cut-off voltage.
  const hi = 74; // unloaded cell voltage
  const cut = 116; // cut-off voltage of the circuit
  b += axes(252, 170, 156, 120, { xLabel: 't', yLabel: 'V' })
    + rect(252, cut, 156, 170 - cut, 'zone-bad')
    + wave([[252, hi], [280, hi], [280, 134], [310, 134], [310, hi], [408, hi]], 'wave2 bad')
    + wave([[252, hi], [280, hi], [310, 88], [322, 82], [336, 78], [352, 76], [376, 74.6], [408, hi]], 'wave good')
    + wave([[258, 18], [278, 18]], 'wave good') + text(283, 22, s.pdWithC, { cls: 'okt', anchor: 'start' })
    + wave([[258, 34], [278, 34]], 'wave2 bad') + text(283, 38, s.pdNoC, { cls: 'badt', anchor: 'start' })
    + dimV(hi, 134, 320, s.pdDrop, { cls: 'lbl', extFrom: 310 })
    + text(404, 160, s.pdCut, { cls: 'badt', anchor: 'end' });
  return figureFrom(420, 192, s.pdCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: the sleeping board, every path out of the cell with its current before and after the fixes
// ---------------------------------------------------------------------------

function sleepLeaks(lang) {
  const s = S[lang] ?? S.en;
  const top = 44;
  const bot = 150;
  let b = block(8, 78, 54, 40, s.slCell, s.slV)
    + wire([35, 78], [35, top], [367, top]) + wire([35, 118], [35, bot], [367, bot]) + ground(35, bot) + node(35, bot)
    + text(44, 36, s.slBefore, { cls: 'val', anchor: 'start' })
    + text(60, 172, s.slAfter, { cls: 'okt', anchor: 'start' });
  // [centre x, title, subtitle, current before, current after]
  [[127, 'MCU', s.slMcu, '2 µA', '2 µA'], [207, s.slDiv, '2 × 100 kΩ', '15 µA', s.slDivAfter],
    [287, s.slPull, '100 kΩ', '30 µA', '≈ 0'], [367, s.slSens, s.slOn, '10 µA', '≈ 0']].forEach(([cx, title, sub, before, after], i) => {
    b += arrow(cx, top, cx, 79, { cls: 'flow', headCls: 'arrow flow' })
      + block(cx - 35, 80, 70, 36, title, sub)
      + wire([cx, 116], [cx, bot])
      + (i < 3 ? node(cx, top) + node(cx, bot) : '')
      + text(cx + 6, 66, before, { cls: 'val', anchor: 'start' })
      + text(cx + 6, 138, after, { cls: 'okt', anchor: 'start' });
  });
  return figureFrom(420, 184, s.slCap, b);
}

export default {
  figures: { 'avg-current': avgCurrent, 'pulse-droop': pulseDroop, 'sleep-leaks': sleepLeaks },
  body: {
    tr: `
## Neden önemli?

Prizden beslenen bir kartta güç bütçesi "regülatör yetiyor mu?" sorusudur; pilli bir kartta soru "pil ne kadar dayanır?" olur. Cevabı tepe akım değil, **ortalama akım** verir. Pilli bir ürün zamanının neredeyse tamamını uykuda geçirir; ömrünü de çoğu zaman kimsenin saymadığı birkaç mikroamper belirler. Aynı üç arıza tekrar tekrar yaşanır:

- **Ömür, hesabın küçük bir kesri çıkar:** kâğıtta yıllar, sahada aylar.
- **Pil "dolu" görünürken reset:** ürün soğukta ya da ilk radyo gönderiminde resetlenir; multimetre pili sağlam gösterir.
- **Bütçede olmayan bir kaçak:** bir gerilim bölücü, düşükte tutulan bir çekme (pull-up) direnci, regülatörün kendi akımı, bir LED.

> [!NOTE] Parça değerleri ve akımlar (uykuda 2 µA çeken bir mikrodenetleyici, 15 mA’lik bir radyo gönderimi) örnek değerlerdir; kendi parçanızın veri sayfası önce gelir.

## Enerji bütçesi: ortalama akım

Pil bir elektrik yükü deposudur: kapasitesi mAh ile, yani akım × süre ile verilir. Ürünün pilden çektiği yük, her durumdaki akım ile o durumda geçen sürenin çarpımlarının toplamıdır; periyoda bölününce ortalama akım çıkar. Bir durumun süreden aldığı paya **görev oranı** (D) denir:

\`\`\`
I_ort = I_uyku · (1 − D_aktif − D_olay) + I_aktif · D_aktif + I_olay · D_olay        D = t / T
ömür = kullanılabilir kapasite / (I_ort + I_kendiliğinden boşalma)
\`\`\`

Örnek, hesaplayıcının varsayılan profilidir: 225 mAh’lik bir CR2032; uykuda 2 µA, 10 saniyede bir 20 ms boyunca 5 mA, dakikada bir 3 ms boyunca 15 mA’lik radyo gönderimi. D_aktif = 20 ms / 10 s = 0,002 ve D_olay = 3 ms / 60 s = 0,00005: ürün zamanının %99,8’ini uykuda geçirir. Hesaplayıcı ortalama akımı **12,7 µA**, ömrü **1,68 yıl** bulur.

[[fig:avg-current]]

[[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=2&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Örnek profil: uyku 2 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=20&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Aynı profil: uyku 20 µA]]

- **Önce dağılıma bakın.** 13 µA’lik toplamın 10 µA’i (%76,9) aktif süreden, 2 µA’i (%15,4) uykudan, 750 nA’i radyodan gelir: bu üründe ilk kazanç aktif süreyi kısaltmaktır.
- **Uyku akımı 20 µA olursa** (unutulmuş tek bir kaçak yeter) ortalama 30,7 µA’e çıkar ve ömür **257 güne** iner; toplamın %64,5’i artık uykudur.
- **Kendiliğinden boşalma** eşdeğer bir akım olarak eklenir: yılda %1 kaybeden 225 mAh’lik pilde 225 mAh · 0,01 / 8766 h = 257 nA.
- **Kullanılabilir kapasite** nominal değerden küçüktür; örnekte %85’i, yani 191,3 mAh alınmıştır (nedenleri sonraki iki bölümde).

## Pil seçimi

| Pil | Gerilim | İç direnç (yeni pil) | Sıcaklık | Kendiliğinden boşalma, raf ömrü | Uygun olduğu yer |
|---|---|---|---|---|---|
| CR2032 düğme pil (Li/MnO2) | 3,0 V; sona kadar neredeyse düz, sonda hızla düşer | 10 Ω dolayında | −20 … 60 °C | yılda yaklaşık %1; 10–12 yıl | mikroamperlik ortalama, kısa ve küçük darbeler |
| AA alkalin (Zn/MnO2) | 1,5 V; boşaldıkça 0,8 V’a doğru sürekli düşer | 150–300 mΩ | −18 … 55 °C | yılda %2–3; 21 °C’de 15 yıl | geniş gerilim aralığında çalışan devreler |
| AA lityum (Li/FeS2) | 1,5 V; kapasitesi 0,8 V’a kadar tanımlı | 120–300 mΩ | −40 … 60 °C | 21 °C’de 25 yıl | soğuk ortam, yüksek akım (sürekli 2,5 A’e kadar) |
| Lityum tiyonil klorür (LiSOCl2) | 3,60 V; kesme 3,00 V | yalnızca orta düzeyde akım verir | veri sayfası | düşük (pasivasyon katmanı); uzun raf ömrü | sensörler ve tıbbi cihazlar; tüketici ürünlerinde kullanılmaz |
| Li-ion (şarj edilebilir) | doluyken 4,20 V; koruma 2,5 V’ta keser | veri sayfası | boşalma −20 … 60 °C, şarj 0 … 45 °C | ayda %1–2; koruma devresiyle yaklaşık %3 daha | şarj edilen ürünler |

Birincil pillerin rakamları Energizer’ın veri sayfalarından (CR2032, E91, L91) ve lityum düğme pil el kitabındandır; alkalinin kendiliğinden boşalma oranı ile son iki satır Battery University’dendir (ikincil kaynak: hücrenin veri sayfası önce gelir).

**Kesme gerilimi.** Devrenizin çalıştığı en düşük gerilimin altında kalan kapasite kullanılamaz; hesaplayıcının "kullanılabilir oran" alanı bunu anlatır.

- **Alkalin:** kapasite 0,8 V’a kadar boşalma için verilir; seri iki pil 3,0 V’tan 1,6 V’a iner. 2,7 V’ta duran bir devre pilleri 1,35 V’ta bırakır: 1,5 V’tan 0,8 V’a giden 0,7 V’luk yolun yalnızca 0,15 V’u gidilmiştir. Geride ne kadar kapasite kaldığını veri sayfasındaki boşalma eğrisinden okuyun.
- **CR2032:** kapasitesi 15 kΩ’luk sürekli yükle 2,0 V’a kadar tanımlıdır; kesme gerilimi 2,0 V’un üzerinde olan bir ürün kapasitenin kayda değer bir bölümünü kullanamayabilir (Energizer). Eğri neredeyse düz olduğundan tehlike yüksüz gerilimde değil, darbe anındaki düşümdedir.
- **Sıcaklık:** soğukta gerilim ve çalışma süresi düşer. Hesaplayıcının düzeltmesi (0 °C için %80, −20 °C için %50) kaba bir tahmindir; değeri üreticinin eğrisinden alın.

## İç direnç ve darbe akımı

Gerçek pil, ideal bir kaynak ile ona seri bir **iç dirençtir** (R_i): akım çekilince uçlardaki gerilim ΔV = I · R_i kadar düşer. AA pillerde bu direnç ohmun onda birleri düzeyindedir; düğme pilde durum başkadır:

- **Yeni bir CR2032’de yaklaşık 10 Ω:** 30 mA’lik darbe 30 mA · 10 Ω = 0,3 V düşürür.
- **Pil boşaldıkça artar:** ömrün sonuna doğru onlarca ohma tırmanır. 30 Ω’da aynı darbe 0,9 V düşürür: 3,0 V’luk pil darbe anında 2,1 V’a iner.
- **Soğukta artar;** pil ısınınca eski haline döner. Yıllarca beklemiş pilde pasivasyon katmanı da direnci başta biraz yükseltir.
- **Sonuç:** yüklü gerilim kesme gerilimine, ortalama akımın düşündürdüğünden daha erken ulaşır ve ürün pilde hâlâ kapasite varken resetlenir.

[[fig:pulse-droop]]

**TI’ın ölçümü (SWRA349).** Altı üreticinin CR2032’leri bir radyo düğümünün profiliyle 2,0 V’a kadar boşaltılmış. Tepe akımı 15 mA’den 30 mA’e çıkarmak kapasitenin ortalama yalnızca %9’una mal olmuş; asıl fark pilin kendisinden gelmiş: bazı üreticilerin pilleri iki tepe akımda da anma kapasitesinin ancak yarısına ulaşmış. İç direnç sınırı 30 mA için yaklaşık 30 Ω, 15 mA için yaklaşık 60 Ω çıkmış; ikisi de 0,9 V’luk düşümdür. Yazının sonucu: CR2032’nin ömrü için en önemli şey ortalama akımı düşürmektir.

**Rezervuar kondansatörü.** Pile paralel bir kondansatör darbeyi kendi üzerinden verir ve uykuda pilden yeniden dolar. TI’ın testinde yaklaşık 100 µF, en kötü pillerin etkin kapasitesini %40’tan fazla artırmış; en iyi pillerde kazanç %5 (15 mA) ve %13 (30 mA) olmuş. Soğukta kondansatör daha da önemlidir. Boyutlandırma, TI’ın örneğiyle (iç direnci 1 kΩ’a çıkmış pil; gerilim 2,6 V’tan 2,0 V’a inebilir):

\`\`\`
Darbenin yükü:           Q = 8 mA · 4 ms + 30 mA · 1 ms = 62 µC
Pilin o 5 ms’de verdiği: (2,0 V / 1 kΩ) · 5 ms = 10 µC
Kondansatör:             C = (62 µC − 10 µC) / (2,6 V − 2,0 V) = 87 µF
Yeniden dolma:           t = R_i · C · ln((V_p − V_min) / (V_p − V_max)) = 1 kΩ · 87 µF · ln(0,7 / 0,1) = 169 ms
\`\`\`

V_p = 2,7 V, pilin ömür sonundaki yüksüz gerilimidir; 169 ms, profildeki 200 ms’lik uykudan kısadır: kondansatör sıradaki darbeye hazırdır. TI’a göre gerçek bir uygulamada profil daha hafiftir ve kondansatör 2–5 kat küçük olabilir. Hold-up hesaplayıcısının sabit akım modu aynı darbe için (62 µC / 5 ms = 12,4 mA) **103,3 µF** bulur ve −%20 toleransla 150 µF önerir ([[calc:holdup?solve=cap&load=current&i=12.4&i_u=mA&v1=2.6&v1_u=V&v2=2&v2_u=V&t=5&t_u=ms&cmin=80&cmin_u=pct|hold-up hesaplayıcısında]]): beslemenin bu sürede hiç akım vermediğini varsayar (pilin 10 µC’luk katkısı yoktur) ve yeniden dolma süresine bakmaz.

> [!WARN] Kondansatörün kaçak akımı uyku bütçesine eklenir. Katı tantal çip kondansatörde veri sayfası sınırı (Vishay 293D, 25 °C): 100 µF / 6,3 V için 6,0 µA, 100 µF / 10 V için 10 µA, 47 µF / 6,3 V için 2,8 µA: 2 µA’lik bir uyku akımının birkaç katı. Seramik kondansatörde kaçağı (yalıtım direncini) seçtiğiniz parçanın veri sayfasından okuyun ve kartta ölçün.

## Regülatör: gerekli mi, hangisi?

- **Hiç olmayabilir.** Yük pilin bütün gerilim aralığında çalışıyorsa (ör. düğme pilden doğrudan beslenen bir mikrodenetleyici) regülatör koymayın: sükûnet akımı da kaybı da yoktur.
- **LDO:** giriş akımı = yük akımı + sükûnet akımı (Iq). Fazla gerilim ısıya döner; verim yaklaşık V_çıkış / V_giriş’tir.
- **Buck (düşüren):** giriş akımı gerilim oranı kadar küçülür, verime bölünür: I_giriş = V_çıkış · I_yük / (η · V_giriş).
- **Boost (yükselten):** bir ya da iki alkalin pilden sabit bir gerilim üretir ve pili sonuna kadar kullanır (ör. TI TPS61099: 0,7 V’tan başlayan giriş, 10 µA’lik yükte %75’e varan verim). Bedeli: giriş akımı gerilim oranı kadar **büyür**.

**Iq nedir, ne değildir?** (TI SLYT412) Sükûnet akımı, regülatör entegresinin etkinken, yüksüz ve anahtarlama yapmazken kendisinin çektiği akımdır. Devrenin yüksüz giriş akımı değildir: anahtarlamalı bir dönüştürücü yük yokken de çıkıştan sızanı (geri besleme bölücüsü, kondansatör kaçağı, çekme dirençleri) yerine koymak için ara sıra anahtarlar. Boost’ta Iq’nun çoğu çıkıştan çekilir ve girişe çarpılarak yansır: TPS61220 1,2 V’tan 3,3 V üretirken çıkıştan 5 µA, girişten 0,5 µA çeker; pil 3,3 V · 5 µA / 1,2 V + 0,5 µA = **14,25 µA** görür ve devre yüksüzken gerçekte yaklaşık 20 µA çeker.

**Iq ne zaman önemlidir?** Yüke bağlıdır. Aynı yazıdan: 8 V’tan 2 V’ta 100 µA veren bir TPS62120 %60 verimle çalışır; giriş akımı 2 V · 100 µA / (0,6 · 8 V) = 42 µA’dir ve 11 µA’lik Iq bunun yaklaşık %26’sıdır. Yük 1 mA olunca (%80) giriş akımı 313 µA, Iq’nun payı yaklaşık %3,5’tir. Veri sayfasındaki verim eğrileri Iq’yu zaten içerir.

| Örnek parça | Tür | Iq (tipik) | Not |
|---|---|---|---|
| LM1117 | lineer regülatör | 5 mA | 800 mA’de 1,2 V düşüm (dropout) |
| TPS7A02 | LDO | 25 nA | 200 mA; giriş 1,5–6,0 V; kapalıyken 3 nA |
| TPS62840 | buck | 60 nA | 1 µA’lik yükte %80 verim (3,6 V → 1,8 V); 750 mA’e kadar |

İlk iki satır arasında 200 000 kat vardır. 5 mA’lik Iq, hesaplayıcının örneğindeki 2500 mAh’lik AA alkalin pilleri yük neredeyse hiç çalışmasa da **17,7 günde** bitirir ([[calc:battery?cap=2500&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=3&sd_u=pct&isl=5&isl_u=mA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|pil ömrü hesaplayıcısında]]).

**LDO mu, buck mı?** 3,6 V’luk bir LiSOCl2 pilden 1,8 V’luk hat; yük uykuda 2 µA, aktifken 5 mA çeker. Güç ağacı hesaplayıcısı, Iq’su 25 nA olan LDO ile pilden **2,025 µA** (verim %49,4), %80 verimli buck ile **1,25 µA** çekildiğini bulur; aktifken LDO 5 mA, buck en düşük pil geriliminde (3 V) 3,75 mA çeker. Hesaplayıcı verimi tek bir sayı alır; gerçek değeri veri sayfasındaki eğriden, kendi yükünüzde okuyun. Eğri Iq’yu içerdiği için buck’a ayrıca Iq girilmemiştir.

[[calc:powertree?s=3.6_3_3.6_25_LiSOCl2&r=0_ldo_1.8_0.025__200__U1&l=1_0.002_5_MCU|3,6 V → 1,8 V: LDO]] [[calc:powertree?s=3.6_3_3.6_25_LiSOCl2&r=0_buck_1.8_80__750__U1&l=1_0.002_5_MCU|3,6 V → 1,8 V: buck]]

## Kaçakları bulmak

Uyku bütçesi satır satır, hesabıyla yazılır. Örnek kart: 3,0 V’luk düğme pil, regülatör yok.

| Yol | Hesap | Önce | Çare | Sonra |
|---|---|---|---|---|
| Mikrodenetleyici, uykuda | örnek değer | 2 µA | yok | 2 µA |
| Pil ölçüm bölücüsü, 2 × 100 kΩ | 3,0 V / 200 kΩ | 15 µA | 2 × 1 MΩ ve ADC pininde kondansatör | 1,5 µA |
| Düşükte duran hatta 100 kΩ’luk çekme (pull-up) direnci | 3,0 V / 100 kΩ | 30 µA | direnci yalnızca okurken bir pinden beslemek | ≈ 0 |
| Uykuda da beslenen sensör | örnek değer | 10 µA | beslemesini uykuda kesmek | ≈ 0 |
| Toplam | | 57 µA | | 3,5 µA |

[[fig:sleep-leaks]]

- **Pil ölçüm bölücüsü** sürekli akım çeker: I = V / (R1 + R2). Dirençler büyüyünce akım düşer ama çıkış direnci (R1 ∥ R2) büyür: 2 × 1 MΩ ile 500 kΩ ([[calc:divider?mode=analyse&vin=3&vin_u=V&r1=1M&r1_u=ohm&r2=1M&r2_u=ohm|bölücü hesaplayıcısında]]). ADC’nin örnekleme kondansatörü bu kaynaktan kısa sürede dolamaz; pine bir kondansatör koyun ([[lesson:analog-chain|analog ölçüm zinciri]]). Öteki yol, bölücüyü bir transistörle yalnızca ölçerken bağlamaktır.
- **Çekme (pull-up) dirençleri:** hat düşükteyken V / R akar. Her hattın uykuda hangi seviyede durduğunu yazın.
- **Uykuda beslenen her şey:** sensörler, seviye çeviriciler, gösterge LED’leri. Beslemelerini bir yük anahtarı (load switch) ya da akımı yetiyorsa bir pinle kesin ([[lesson:driving-loads|yük sürmek]]). Sürekli yanan 1 mA’lik bir LED, tablodaki 57 µA’in 17 katından fazladır. Regülatörün Iq’su ve kondansatör kaçağı da bu tabloya birer satır olarak girer.
- **Beslemesi kesilen entegreye giden hatlar:** yüksekte kalan bir pin, kapalı entegreyi giriş koruma diyotları üzerinden besler. Beslemeyi kesmeden önce o hatları düşüğe çekin ya da yüksek empedansa alın.
- **Boşta kalan girişler:** bağlanmamış bir CMOS giriş ara bir gerilimde sürüklenir ve giriş katı akım çeker. Kullanılmayan pinleri veri sayfasının önerdiği duruma getirin ([[lesson:schematic-review|şematik inceleme]]).
- **Ters kutup koruması:** seri bir Schottky diyot, ileri gerilimi kadar gerilimi sürekli düşürür: 0,3 V’luk düşümle, 2,0 V’a kadar çalışan devre pili 2,3 V’ta bırakır. P-kanal MOSFET aynı işi 15 mA’de 100 mΩ ile 1,5 mV’a yapar ([[calc:protection?mode=rev&vin=3&vin_u=V&il=0.015&il_u=A&vf=0.3&vf_u=V&rjd=60&rjd_u=KW&rds=100&rds_u=mohm&vgr=2.5&vgr_u=V&vth=1&vth_u=V&vgm=8&vgm_u=V&rjm=100&rjm_u=KW&zen=no&ta=25&ta_u=C&tjm=125&tjm_u=C|koruma hesaplayıcısında]]; [[lesson:esd-protection|ESD ve koruma]]).

Toplamı hesaplayıcıya koyun: örnek profil 57 µA’lik uyku akımıyla **117 gün**, düzeltmelerden sonraki 3,5 µA ile **1,5 yıl** dayanır.

[[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=57&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Önce: uyku 57 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=3.5&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Sonra: uyku 3,5 µA]]

## Şarj edilebilir pil: Li-ion’un kuralları

Li-ion yeniden şarj edilir; karşılığında kuralları katıdır (Battery University BU-409, BU-410, BU-802b). Gerçek değerleri hücrenin veri sayfası belirler; şarjı bir şarj entegresine bırakın.

- **Önce sabit akım, sonra sabit gerilim.** Akım sabit tutulurken gerilim yükselir; hücre 4,20 V’a (hücre başına ±50 mV) varınca gerilim sabit tutulur ve akım kendiliğinden azalır.
- **Akım ve bitiş:** önerilen şarj hızı 0,5C–1C’dir (1C, kapasiteyi bir saatte dolduran akımdır: 1000 mAh’lik hücrede 500 mA–1 A). Akım anma akımının %3–5’ine düşünce şarj tamamdır ve kesilir; Li-ion sürekli küçük bir akımla (trickle) şarjda bekletilmez.
- **Sıcaklık:** şarj 0–45 °C, boşalma −20–60 °C arasında yapılır. 0 °C’nin altında şarj yoktur: lityum kaplaması (plating) kalıcı hasar bırakır ve paket bunu şarj sırasında belli etmez.
- **Koruma devresi ve kendiliğinden boşalma:** hücre 2,50 V’un altına boşaltılmamalıdır; koruma devresi orada keser ve kendisi de ayda yaklaşık %3 tüketir. Hücre ilk 24 saatte %5, sonra ayda %1–2 kaybeder. Üst sınırla ayda %2 + %3 = %5, yılda %60 eder: 1000 mAh’lik hücrede 1000 mAh · 0,6 / 8766 h = 68 µA’e eşdeğerdir; mikroamperlik bir uyku bütçesi bunun gölgesinde kalır.

> [!WARN] Birincil (şarj edilemeyen) pili şarj etmeyin; CR2032’nin veri sayfası bunu güvenlik uyarısı olarak yazar. Bütün kimyalarda kendiliğinden boşalma sıcaklıkla artar: tipik olarak her 10 °C’de iki katına çıkar.

## Mikroamper ölçmek

Zorluk dinamik aralıktadır: aynı kart uykuda 2 µA, milisaniyeler boyunca 15 mA çeker; oran 7500’dür. Akım, beslemeye seri bir direncin (şönt) üzerindeki gerilimden ölçülür; multimetrenin akım kademesi de içindeki bir şönttür.

- **Şönt büyükse** uyku ölçülür ama darbe geçemez: örnek olarak 1 kΩ, 2 µA’de 2 mV verir; 15 mA ise 15 V düşürmek ister. Kart uyandığı anda beslemesi çöker ve resetlenir (multimetrenin yük gerilimi, burden voltage).
- **Şönt küçükse** darbe geçer ama uyku görünmez: 10 Ω, 15 mA’de 0,15 V düşürür; 2 µA’de yalnızca 20 µV verir.
- **Hesaplayıcıyla:** 20 mA tam ölçek ve 50 mV için şönt 2,5 Ω çıkar; 12 bitlik ADC ve 50 kazançla bir adım 6,445 µA’dir: uyku akımının üç katından fazla. Yükseltecin 100 µV’luk ofseti tek başına 100 µV / 2,5 Ω = 40 µA eder ([[calc:shunt?sizing=vs&place=high&imax=20&imax_u=mA&vsfs=50&vsfs_u=mV&gain=50&gain_u=V%2FV&vfs=3.3&vfs_u=V&bits=12&bits_u=bit&vbus=3&vbus_u=V|şönt hesaplayıcısında]]).
- **İki ayrı ölçüm yapın:** uykuyu büyük bir şöntle (kart uyanırken şöntü bir anahtarla kısa devre ederek), darbeleri küçük bir şönt ve osiloskopla. Ya da bu aralık için yapılmış bir alet kullanın (güç profili analizörü).
- **Bütçeye darbenin alanı girer** (I · t), tepesi değil. Hattaki kondansatörler darbeyi pilden saklar: pil tarafında ölçülen darbe daha alçak ve daha uzundur.
- **Ölçüm düzeneği de akım çeker:** bağlı bir debugger ya da seri port dönüştürücüsü, pinler üzerinden karta akım verir ya da karttan akım alır. Uyku akımını bunlar sökülüyken ölçün.
- **Gerçek çalışma noktasında ölçün** (TI SLYT412): düşük güç modundaki yükü tanımlayın ve pilden gerçekten çekilen akımı o noktada ölçün. Açılıştaki ani akıma da bakın: normal yükün birkaç katı olabilir (Energizer). Tezgâhın geri kalanı [[lesson:bring-up|kartın ilk çalıştırılması]] dersindedir.

## Senaryo: yıllar beklenen pil aylarda bitiyor

Bir kapı sensörü CR2032 ile çalışıyor: dakikada bir uyanıyor (20 ms, 5 mA) ve bir radyo paketi gönderiyor (3 ms, 15 mA); uyku akımı veri sayfasından 2 µA alınmış. Hesap **4,67 yıl** diyor. Sahadaki cihazlar dört beş ayda bitiyor; kışın, pil henüz "dolu" ölçülürken resetleniyor.

1. **Uyku akımını ölçün.** Debugger sökülüyken 57 µA okunuyor. Hesaplayıcı bu değerle **134 gün** veriyor.
2. **Kaçakları bulun.** Tablodaki üç satır çıkıyor: bölücü 15 µA, çekme direnci 30 µA, sensör 10 µA. Düzeltmelerden sonra 3,5 µA ölçülüyor: **3,53 yıl**.
3. **Darbeye bakın.** Kullanılmış, soğuk bir pilde iç direnç onlarca ohma çıkar. 60 Ω ile radyo darbesi 15 mA · 60 Ω = 0,9 V düşürür: yüksüz 2,9 V ölçülen pil darbe anında 2,0 V’a iner ve örnekte 2,2 V olan reset eşiğinin altında kalır.
4. **Kondansatör ekleyin.** Darbenin yükü 15 mA · 3 ms = 45 µC’dur. 100 µF bunu tek başına verse bile gerilim 45 µC / 100 µF = 0,45 V düşer: 2,9 − 0,45 = 2,45 V, eşiğin üzerinde. Zaman sabiti 60 Ω · 100 µF = 6 ms’dir; kondansatör bir dakikalık uykuda çoktan dolmuştur.
5. **Bedelini bütçeye yazın.** 100 µF / 6,3 V’luk tantalın kaçak sınırı 6 µA’dir: uyku akımı 9,5 µA, ömür **1,79 yıl** olur. Ömür yarıya iner: kaçağı daha düşük bir parça seçin ve kartta ölçün.

[[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=2&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Hesap: uyku 2 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=57&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Ölçülen: 57 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=3.5&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Düzeltilmiş: 3,5 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=9.5&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Tantal kondansatörle: 9,5 µA]]

## Sık yapılan hatalar

- Ömrü mikrodenetleyicinin veri sayfasındaki uyku akımıyla hesaplamak; kartın uyku akımını hiç ölçmemek.
- Kapasiteyi nominal değerden almak: kesme gerilimini, sıcaklığı ve darbe yükünü saymamak.
- Düğme pilden onlarca miliamperlik darbeyi kondansatörsüz çekmek; ya da kondansatörü ekleyip kaçağını bütçeye yazmamak.
- Regülatörü yalnızca çıkış akımına göre seçmek; Iq’ya bakmamak, boost’un Iq’sunu girişe çevirmemek.
- Bölücüleri, çekme dirençlerini, LED’leri ve sensörleri uykuda beslemede bırakmak.
- Uyku akımını debugger bağlıyken ölçmek; multimetrenin µA kademesinde kartı uyandırmak.

> [!QUIZ] Bir düğüm saatte bir uyanıp 2 saniye boyunca 10 mA çekiyor; uykuda 5 µA. Ortalama akım nedir, hangi kalem baskın?
> D = 2 s / 3600 s = 0,00056. Aktif pay 10 mA · 0,00056 = 5,6 µA, uyku payı yaklaşık 5 µA: toplam 10,6 µA ve iki kalem neredeyse eşit. Yalnızca birini iyileştirmek ömrü en çok iki katına çıkarır.

> [!QUIZ] Yeni bir CR2032 (10 Ω) 20 mA’lik darbeyi rahat veriyor. Pil boşaldıkça iç direnci 50 Ω’a çıkınca ne olur? Devre 2,2 V’a kadar çalışıyor.
> Yeni pilde düşüm 20 mA · 10 Ω = 0,2 V’tur: 3,0 V’tan 2,8 V’a. 50 Ω’da 20 mA · 50 Ω = 1,0 V olur: 2,0 V, yani 2,2 V’un altı. Ürün pilde hâlâ kapasite varken resetlenir.

> [!QUIZ] Çıkıştan 2 µA Iq çeken bir boost, 1,5 V’luk pilden 3,0 V üretiyor. Verim %100 olsa bile bu Iq pilden kaç mikroamper çeker; pil 1,0 V’a inince?
> Güç korunur: 3,0 V · 2 µA / 1,5 V = 4 µA. Pil 1,0 V’a inince 3,0 V · 2 µA / 1,0 V = 6 µA olur. Boost’ta çıkış tarafındaki her akım pile gerilim oranıyla çarpılarak yansır ve pil boşaldıkça büyür.

> [!QUIZ] 3,0 V’luk, 225 mAh’lik bir düğme pili 2 × 470 kΩ’luk bölücüyle ölçüyorsunuz. Bölücü ne kadar akım çeker, yılda ne kadar kapasite harcar, ADC nasıl bir kaynak görür?
> I = 3,0 V / 940 kΩ = 3,2 µA. Bir yılda 3,2 µA · 8766 h ≈ 28 mAh eder: pilin kapasitesinin %12’si. ADC 470 kΩ ∥ 470 kΩ = 235 kΩ’luk bir kaynak görür: pine bir kondansatör gerekir.

> [!QUIZ] Uyku akımını 100 Ω’luk bir şöntle ölçüyorsunuz. 2 µA’de şöntte ne okunur; kart uyanıp 15 mA çekince ne olur (besleme 3,0 V)?
> 2 µA · 100 Ω = 0,2 mV: küçük ama ölçülebilir. 15 mA’de şönt 15 mA · 100 Ω = 1,5 V düşürür: karta 1,5 V kalır ve kart resetlenir. Uyanma anında şöntü kısa devre edin.

## Kontrol listesi

- Ortalama akım hesaplandı; dağılımda hangi kalemin baskın olduğu biliniyor.
- Kapasite, kesme gerilimine ve en düşük çalışma sıcaklığına göre düşürüldü; kendiliğinden boşalma eklendi.
- En büyük darbe, pilin ömür sonundaki ve soğuktaki iç direnciyle çarpıldı; gerekiyorsa rezervuar kondansatörü var ve kaçağı bütçede.
- Regülatörün gerekli olup olmadığı soruldu; Iq uyku yükünün yanında küçük, boost’ta girişe çevrildi.
- Uyku bütçesi satır satır yazıldı; beslemesi kesilen parçalara giden pinlerin ve kullanılmayan girişlerin uykudaki durumu tanımlı.
- Li-ion varsa: şarj entegresi, 4,20 V, 0–45 °C’lik şarj penceresi ve koruma devresi.
- Uyku ve darbe akımı gerçek kartta, debugger sökülüyken ölçüldü; ömür ölçülen değerlerle yeniden hesaplandı.

## Sırada ne var?

Bir kartın güç ağacının baştan nasıl kurulduğunu [[lesson:example-project|uçtan uca örnek proje]] gösterir; sıradaki ders [[lesson:grounding-emc|Topraklama ve dönüş yolu]].
`,
    en: `
## Why it matters

On a mains-powered board the power budget is the question "is the regulator big enough?"; on a battery-powered board the question becomes "how long does the battery last?". The answer is set by the **average current**, not by the peak. A battery-powered product spends nearly all of its time asleep, and its life is usually decided by a few microamps that nobody counted. The same three failures happen again and again:

- **The life is a fraction of the estimate:** years on paper, months in the field.
- **A reset while the battery looks "full":** the product resets in the cold or at the first radio transmission; a multimeter says the cell is fine.
- **A leak that was never budgeted:** a voltage divider, a pull-up resistor held low, the regulator’s own current, an LED.

> [!NOTE] The part values and currents (a microcontroller that sleeps at 2 µA, a radio transmission of 15 mA) are example values; the datasheet of your own part takes precedence.

## The energy budget: average current

A battery is a store of charge: its capacity is given in mAh, that is, current × time. The charge a product draws from it is the sum, over its states, of the current in each state times the time spent in it; divided by the period it gives the average current. The share of the time a state takes is its **duty cycle** (D):

\`\`\`
I_avg = I_sleep · (1 − D_active − D_event) + I_active · D_active + I_event · D_event        D = t / T
life = usable capacity / (I_avg + I_self-discharge)
\`\`\`

The example is the calculator’s default profile: a 225 mAh CR2032; 2 µA asleep, 5 mA for 20 ms every 10 seconds, and a radio transmission of 15 mA for 3 ms once a minute. D_active = 20 ms / 10 s = 0.002 and D_event = 3 ms / 60 s = 0.00005: the product is asleep for 99.8 % of the time. The calculator gives an average current of **12.7 µA** and a life of **1.68 years**.

[[fig:avg-current]]

[[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=2&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|The example profile: 2 µA asleep]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=20&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|The same profile: 20 µA asleep]]

- **Look at the breakdown first.** Of the 13 µA total, 10 µA (76.9 %) comes from the active time, 2 µA (15.4 %) from sleep and 750 nA from the radio: in this product the first gain is a shorter active time.
- **If the sleep current is 20 µA** (one forgotten leak is enough) the average rises to 30.7 µA and the life falls to **257 days**; 64.5 % of the total is now sleep.
- **Self-discharge** is added as an equivalent current: for a 225 mAh cell that loses 1 % per year it is 225 mAh · 0.01 / 8766 h = 257 nA.
- **The usable capacity** is less than the nominal value; the example takes 85 % of it, 191.3 mAh (the reasons are in the next two sections).

## Choosing a battery

| Battery | Voltage | Internal resistance (fresh) | Temperature | Self-discharge, shelf life | Where it fits |
|---|---|---|---|---|---|
| CR2032 coin cell (Li/MnO2) | 3.0 V; nearly flat until close to the end, then falls quickly | about 10 Ω | −20 … 60 °C | about 1 % per year; 10–12 years | a microamp average, short and small pulses |
| AA alkaline (Zn/MnO2) | 1.5 V; falls steadily towards 0.8 V as it empties | 150–300 mΩ | −18 … 55 °C | 2–3 % per year; 15 years at 21 °C | circuits that work over a wide voltage range |
| AA lithium (Li/FeS2) | 1.5 V; capacity specified down to 0.8 V | 120–300 mΩ | −40 … 60 °C | 25 years at 21 °C | the cold, high current (up to 2.5 A continuous) |
| Lithium thionyl chloride (LiSOCl2) | 3.60 V; cut-off 3.00 V | delivers moderate currents only | datasheet | low (passivation layer); long shelf life | sensors and medical devices; not used in consumer products |
| Li-ion (rechargeable) | 4.20 V when full; the protection cuts off at 2.5 V | datasheet | discharge −20 … 60 °C, charge 0 … 45 °C | 1–2 % per month; about 3 % more with a protection circuit | products that are recharged |

The figures for the primary cells come from Energizer’s datasheets (CR2032, E91, L91) and its lithium coin handbook; the alkaline self-discharge rate and the last two rows come from Battery University (a secondary source: the datasheet of the cell takes precedence).

**Cut-off voltage.** The capacity below the lowest voltage at which your circuit works cannot be used; this is what the calculator’s "usable fraction" field stands for.

- **Alkaline:** the capacity is specified for a discharge down to 0.8 V; two cells in series go from 3.0 V to 1.6 V. A circuit that stops at 2.7 V leaves the cells at 1.35 V: of the 0.7 V from 1.5 V down to 0.8 V only 0.15 V has been travelled. Read how much capacity is left behind from the discharge curve in the datasheet.
- **CR2032:** its capacity is specified down to 2.0 V with a continuous 15 kΩ load; a product whose cut-off is above 2.0 V may leave a significant part of the capacity unused (Energizer). As the curve is nearly flat, the danger is not the unloaded voltage but the drop during a pulse.
- **Temperature:** in the cold, voltage and run time fall. The calculator’s factor (80 % for 0 °C, 50 % for −20 °C) is a rough estimate; take the value from the cell maker’s curve.

## Internal resistance and pulse current

A real cell is an ideal source in series with an **internal resistance** (R_i): when current is drawn, the voltage at its terminals falls by ΔV = I · R_i. In AA cells that resistance is a few tenths of an ohm; a coin cell is another matter:

- **About 10 Ω in a fresh CR2032:** a 30 mA pulse drops 30 mA · 10 Ω = 0.3 V.
- **It rises as the cell empties:** it climbs to several tens of ohms towards the end of life. At 30 Ω the same pulse drops 0.9 V: a 3.0 V cell falls to 2.1 V during the pulse.
- **It rises in the cold;** the cell recovers when it warms up. After years of storage a passivation layer also raises the resistance a little at first.
- **The result:** the loaded voltage reaches the cut-off voltage sooner than the average current suggests, and the product resets while there is still capacity in the cell.

[[fig:pulse-droop]]

**TI’s measurement (SWRA349).** CR2032 cells from six vendors were discharged to 2.0 V with the profile of a radio node. Raising the peak current from 15 mA to 30 mA cost only 9 % of the capacity on average; the bigger difference was the cell itself: the cells of some vendors reached only about half of the rated capacity at either peak current. The internal resistance limit came out at about 30 Ω for 30 mA and about 60 Ω for 15 mA; both are a drop of 0.9 V. The paper’s conclusion: lowering the average current is the most important thing for the life of a CR2032.

**The reservoir capacitor.** A capacitor across the cell supplies the pulse itself and is recharged from the cell during sleep. In TI’s test about 100 µF raised the effective capacity of the worst cells by more than 40 %; for the best cells the gain was 5 % (15 mA) and 13 % (30 mA). In the cold the capacitor matters even more. Sizing, with TI’s example (a cell whose internal resistance has risen to 1 kΩ; the voltage may fall from 2.6 V to 2.0 V):

\`\`\`
Charge of the pulse:           Q = 8 mA · 4 ms + 30 mA · 1 ms = 62 µC
Delivered by the cell in 5 ms: (2.0 V / 1 kΩ) · 5 ms = 10 µC
Capacitor:                     C = (62 µC − 10 µC) / (2.6 V − 2.0 V) = 87 µF
Recharge:                      t = R_i · C · ln((V_p − V_min) / (V_p − V_max)) = 1 kΩ · 87 µF · ln(0.7 / 0.1) = 169 ms
\`\`\`

V_p = 2.7 V is the unloaded voltage of the cell at the end of its life; 169 ms is shorter than the 200 ms of sleep in the profile: the capacitor is ready for the next pulse. According to TI the profile of a real application is easier and the capacitor can be 2 to 5 times smaller. The constant-current mode of the hold-up calculator gives **103.3 µF** for the same pulse (62 µC / 5 ms = 12.4 mA) and, with a −20 % tolerance, recommends 150 µF ([[calc:holdup?solve=cap&load=current&i=12.4&i_u=mA&v1=2.6&v1_u=V&v2=2&v2_u=V&t=5&t_u=ms&cmin=80&cmin_u=pct|in the hold-up calculator]]): it assumes that the supply delivers no current during that time (the 10 µC from the cell is missing), and it does not look at the recharge time.

> [!WARN] The leakage current of the capacitor joins the sleep budget. Datasheet limits for a solid tantalum chip capacitor (Vishay 293D, 25 °C): 6.0 µA for 100 µF / 6.3 V, 10 µA for 100 µF / 10 V, 2.8 µA for 47 µF / 6.3 V: several times a sleep current of 2 µA. For a ceramic capacitor read the leakage (insulation resistance) in the datasheet of the part you chose, and measure it on the board.

## The regulator: is one needed, and which?

- **There may be none.** If the load works over the whole voltage range of the battery (e.g. a microcontroller fed directly from a coin cell), fit no regulator: there is no quiescent current and no loss.
- **LDO:** input current = load current + quiescent current (Iq). The excess voltage turns into heat; the efficiency is about V_out / V_in.
- **Buck (step-down):** the input current shrinks by the voltage ratio and is divided by the efficiency: I_in = V_out · I_load / (η · V_in).
- **Boost (step-up):** makes a fixed voltage from one or two alkaline cells and uses the cell to the end (e.g. TI TPS61099: input from 0.7 V, up to 75 % efficiency at a 10 µA load). The price: the input current **grows** by the voltage ratio.

**What Iq is, and what it is not** (TI SLYT412). Quiescent current is what the regulator IC itself draws when it is enabled, has no load and is not switching. It is not the no-load input current of the circuit: even without a load a switching converter switches now and then to replace what leaks away at the output (feedback divider, capacitor leakage, pull-ups). A boost converter draws most of its Iq from the output, and that is multiplied on its way to the input: a TPS61220 making 3.3 V from 1.2 V draws 5 µA at the output and 0.5 µA at the input; the cell sees 3.3 V · 5 µA / 1.2 V + 0.5 µA = **14.25 µA**, and the circuit really draws about 20 µA at no load.

**When does Iq matter?** It depends on the load. From the same article: a TPS62120 delivering 100 µA at 2 V from 8 V runs at 60 % efficiency; the input current is 2 V · 100 µA / (0.6 · 8 V) = 42 µA, of which the 11 µA of Iq is about 26 %. With a 1 mA load (80 %) the input current is 313 µA and the share of Iq about 3.5 %. The efficiency curves in a datasheet already include Iq.

| Example part | Type | Iq (typical) | Note |
|---|---|---|---|
| LM1117 | linear regulator | 5 mA | dropout 1.2 V at 800 mA |
| TPS7A02 | LDO | 25 nA | 200 mA; input 1.5–6.0 V; 3 nA in shutdown |
| TPS62840 | buck | 60 nA | 80 % efficiency at a 1 µA load (3.6 V → 1.8 V); up to 750 mA |

There is a factor of 200 000 between the first two rows. An Iq of 5 mA empties the 2500 mAh AA alkaline cells of the calculator’s example in **17.7 days**, even if the load hardly ever runs ([[calc:battery?cap=2500&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=3&sd_u=pct&isl=5&isl_u=mA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|in the battery life calculator]]).

**LDO or buck?** A 1.8 V rail from a 3.6 V LiSOCl2 cell; the load draws 2 µA asleep and 5 mA when active. The power tree calculator finds **2.025 µA** from the cell with an LDO whose Iq is 25 nA (efficiency 49.4 %) and **1.25 µA** with a buck of 80 % efficiency; when active the LDO draws 5 mA and the buck 3.75 mA at the lowest cell voltage (3 V). The calculator takes the efficiency as one number; read the real value from the curve in the datasheet, at your own load. As that curve includes Iq, no separate Iq was entered for the buck.

[[calc:powertree?s=3.6_3_3.6_25_LiSOCl2&r=0_ldo_1.8_0.025__200__U1&l=1_0.002_5_MCU|3.6 V → 1.8 V: LDO]] [[calc:powertree?s=3.6_3_3.6_25_LiSOCl2&r=0_buck_1.8_80__750__U1&l=1_0.002_5_MCU|3.6 V → 1.8 V: buck]]

## Finding the leaks

A sleep budget is written line by line, each with its arithmetic. The example board: a 3.0 V coin cell, no regulator.

| Path | Arithmetic | Before | Fix | After |
|---|---|---|---|---|
| Microcontroller, asleep | example value | 2 µA | none | 2 µA |
| Battery-sense divider, 2 × 100 kΩ | 3.0 V / 200 kΩ | 15 µA | 2 × 1 MΩ and a capacitor at the ADC pin | 1.5 µA |
| 100 kΩ pull-up on a line that sits low | 3.0 V / 100 kΩ | 30 µA | feed the resistor from a pin, only while reading | ≈ 0 |
| Sensor left powered during sleep | example value | 10 µA | cut its supply during sleep | ≈ 0 |
| Total | | 57 µA | | 3.5 µA |

[[fig:sleep-leaks]]

- **A battery-sense divider** draws current all the time: I = V / (R1 + R2). Larger resistors lower the current but raise the output resistance (R1 ∥ R2): 500 kΩ for 2 × 1 MΩ ([[calc:divider?mode=analyse&vin=3&vin_u=V&r1=1M&r1_u=ohm&r2=1M&r2_u=ohm|in the divider calculator]]). The sampling capacitor of the ADC cannot charge from such a source in a short time; put a capacitor at the pin ([[lesson:analog-chain|analog measurement chain]]). The other way is to connect the divider through a transistor only while measuring.
- **Pull-up resistors:** V / R flows while the line is low. Write down the level at which every line rests during sleep.
- **Everything that stays powered during sleep:** sensors, level shifters, indicator LEDs. Cut their supply with a load switch or, if its current is enough, with a pin ([[lesson:driving-loads|driving loads]]). An LED that is lit all the time at 1 mA is more than 17 times the 57 µA of the table. The regulator’s Iq and capacitor leakage enter this table as lines of their own, too.
- **Lines into a chip whose supply is cut:** a pin left high feeds the unpowered chip through its input protection diodes. Pull those lines low or set them to high impedance before cutting the supply.
- **Floating inputs:** an unconnected CMOS input drifts to an intermediate voltage and its input stage draws current. Put unused pins in the state the datasheet recommends ([[lesson:schematic-review|schematic review]]).
- **Reverse-polarity protection:** a series Schottky diode drops its forward voltage all the time: with a drop of 0.3 V a circuit that works down to 2.0 V leaves the cell at 2.3 V. A P-channel MOSFET does the same job for 1.5 mV, at 15 mA with 100 mΩ ([[calc:protection?mode=rev&vin=3&vin_u=V&il=0.015&il_u=A&vf=0.3&vf_u=V&rjd=60&rjd_u=KW&rds=100&rds_u=mohm&vgr=2.5&vgr_u=V&vth=1&vth_u=V&vgm=8&vgm_u=V&rjm=100&rjm_u=KW&zen=no&ta=25&ta_u=C&tjm=125&tjm_u=C|in the protection calculator]]; [[lesson:esd-protection|ESD and protection]]).

Put the total into the calculator: the example profile lasts **117 days** with a sleep current of 57 µA and **1.5 years** with the 3.5 µA left after the fixes.

[[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=57&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Before: 57 µA asleep]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=3.5&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=10&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|After: 3.5 µA asleep]]

## Rechargeable cells: the rules of Li-ion

Li-ion can be recharged; in return its rules are strict (Battery University BU-409, BU-410, BU-802b). The real values are set by the datasheet of the cell; leave the charging to a charger IC.

- **Constant current first, then constant voltage.** While the current is held constant the voltage rises; once the cell reaches 4.20 V (±50 mV per cell) the voltage is held and the current falls by itself.
- **Current and end of charge:** the advised charge rate is 0.5C to 1C (1C is the current that fills the capacity in one hour: 500 mA to 1 A for a 1000 mAh cell). The charge is complete when the current has fallen to 3–5 % of the rated current, and it is then switched off; Li-ion is not kept on a small continuous (trickle) charge.
- **Temperature:** charge between 0 and 45 °C, discharge between −20 and 60 °C. No charging below 0 °C: lithium plating does permanent damage, and the pack does not show it while charging.
- **Protection circuit and self-discharge:** a cell should not be discharged below 2.50 V; the protection circuit cuts off there, and it consumes about 3 % per month itself. The cell loses 5 % in the first 24 hours, then 1–2 % per month. At the upper end that is 2 % + 3 % = 5 % per month, 60 % per year: for a 1000 mAh cell the equivalent of 1000 mAh · 0.6 / 8766 h = 68 µA; a sleep budget of microamps is dwarfed by it.

> [!WARN] Do not charge a primary (non-rechargeable) cell; the CR2032 datasheet says so as a safety warning. The self-discharge of all chemistries rises with temperature: it typically doubles with every 10 °C.

## Measuring microamps

The difficulty is the dynamic range: the same board draws 2 µA asleep and 15 mA for milliseconds; the ratio is 7500. Current is measured as the voltage across a resistor in series with the supply (a shunt); the current range of a multimeter is a shunt inside the meter, too.

- **With a large shunt** the sleep current can be measured but the pulse cannot pass: as an example, 1 kΩ gives 2 mV at 2 µA, but 15 mA would have to drop 15 V. The supply collapses the moment the board wakes up, and it resets (the burden voltage of a multimeter).
- **With a small shunt** the pulse passes but the sleep current disappears: 10 Ω drops 0.15 V at 15 mA and gives only 20 µV at 2 µA.
- **With the calculator:** for a full scale of 20 mA and 50 mV the shunt is 2.5 Ω; with a 12-bit ADC and a gain of 50 one step is 6.445 µA: more than three times the sleep current. The 100 µV offset of the amplifier alone amounts to 100 µV / 2.5 Ω = 40 µA ([[calc:shunt?sizing=vs&place=high&imax=20&imax_u=mA&vsfs=50&vsfs_u=mV&gain=50&gain_u=V%2FV&vfs=3.3&vfs_u=V&bits=12&bits_u=bit&vbus=3&vbus_u=V|in the shunt calculator]]).
- **Make two separate measurements:** the sleep current with a large shunt (shorted by a switch while the board wakes up), the pulses with a small shunt and an oscilloscope. Or use an instrument made for this range (a power profiler).
- **What enters the budget is the area of the pulse** (I · t), not its peak. The capacitors on the rail hide the pulse from the cell: measured on the cell side, the pulse is lower and longer.
- **The test setup draws current as well:** a connected debugger or serial adapter feeds current into the board, or takes current out of it, through the pins. Measure the sleep current with all of them removed.
- **Measure at the real operating point** (TI SLYT412): define the load in the low-power mode and measure the current really drawn from the battery at that point. Look at the start-up inrush current as well: it can be several times the normal load (Energizer). The rest of the bench is in the [[lesson:bring-up|board bring-up]] lesson.

## Scenario: a battery expected to last years is empty in months

A door sensor runs on a CR2032: it wakes up once a minute (20 ms, 5 mA) and sends one radio packet (3 ms, 15 mA); the sleep current was taken from the datasheet as 2 µA. The estimate says **4.67 years**. The devices in the field are empty after four or five months; in winter they reset while the cell still measures "full".

1. **Measure the sleep current.** With the debugger removed it reads 57 µA. With that value the calculator gives **134 days**.
2. **Find the leaks.** Three lines of the table turn up: the divider with 15 µA, the pull-up with 30 µA, the sensor with 10 µA. After the fixes 3.5 µA is measured: **3.53 years**.
3. **Look at the pulse.** In a used, cold cell the internal resistance rises to several tens of ohms. With 60 Ω the radio pulse drops 15 mA · 60 Ω = 0.9 V: a cell that measures 2.9 V unloaded falls to 2.0 V during the pulse, below the reset threshold, 2.2 V in this example.
4. **Add a capacitor.** The charge of the pulse is 15 mA · 3 ms = 45 µC. Even if 100 µF delivered all of it alone, the voltage would fall by 45 µC / 100 µF = 0.45 V: 2.9 − 0.45 = 2.45 V, above the threshold. The time constant is 60 Ω · 100 µF = 6 ms; the capacitor is full long before the minute of sleep is over.
5. **Write its price into the budget.** The leakage limit of a 100 µF / 6.3 V tantalum is 6 µA: the sleep current becomes 9.5 µA and the life **1.79 years**. The life is halved: choose a part with lower leakage and measure it on the board.

[[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=2&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|The estimate: 2 µA asleep]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=57&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Measured: 57 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=3.5&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|Fixed: 3.5 µA]] [[calc:battery?cap=225&cap_u=mAh&use=85&use_u=pct&temp=100&temp_u=pct&sd=1&sd_u=pct&isl=9.5&isl_u=uA&iact=5&iact_u=mA&tact=20&tact_u=ms&per=60&per_u=s&ib=15&ib_u=mA&tb=3&tb_u=ms&pb=60&pb_u=s|With the tantalum capacitor: 9.5 µA]]

## Common mistakes

- Estimating the life with the sleep current from the microcontroller datasheet; never measuring the sleep current of the board.
- Taking the capacity at its nominal value: not counting the cut-off voltage, the temperature and the pulse load.
- Drawing pulses of tens of milliamps from a coin cell without a capacitor; or adding the capacitor and not writing its leakage into the budget.
- Choosing the regulator by its output current alone; not looking at Iq, not referring the Iq of a boost to its input.
- Leaving dividers, pull-ups, LEDs and sensors powered during sleep.
- Measuring the sleep current with the debugger attached; waking the board on the µA range of a multimeter.

> [!QUIZ] A node wakes up once an hour and draws 10 mA for 2 seconds; asleep it draws 5 µA. What is the average current, and which item dominates?
> D = 2 s / 3600 s = 0.00056. The active share is 10 mA · 0.00056 = 5.6 µA and the sleep share about 5 µA: 10.6 µA in total, and the two items are nearly equal. Improving only one of them can at most double the life.

> [!QUIZ] A fresh CR2032 (10 Ω) delivers a 20 mA pulse easily. What happens when the cell has been used and its internal resistance has risen to 50 Ω? The circuit works down to 2.2 V.
> In the fresh cell the drop is 20 mA · 10 Ω = 0.2 V: from 3.0 V to 2.8 V. At 50 Ω it is 20 mA · 50 Ω = 1.0 V: 2.0 V, which is below 2.2 V. The product resets while there is still capacity in the cell.

> [!QUIZ] A boost converter that draws an Iq of 2 µA at its output makes 3.0 V from a 1.5 V cell. Even at 100 % efficiency, how many microamps does that Iq draw from the cell; and when the cell is down to 1.0 V?
> Power is conserved: 3.0 V · 2 µA / 1.5 V = 4 µA. With the cell at 1.0 V it is 3.0 V · 2 µA / 1.0 V = 6 µA. In a boost every current on the output side reaches the cell multiplied by the voltage ratio, and it grows as the cell empties.

> [!QUIZ] You measure a 3.0 V, 225 mAh coin cell with a divider of 2 × 470 kΩ. How much current does the divider draw, how much capacity does it use in a year, and what kind of source does the ADC see?
> I = 3.0 V / 940 kΩ = 3.2 µA. In one year that is 3.2 µA · 8766 h ≈ 28 mAh: 12 % of the cell’s capacity. The ADC sees a source of 470 kΩ ∥ 470 kΩ = 235 kΩ: the pin needs a capacitor.

> [!QUIZ] You measure the sleep current with a 100 Ω shunt. What do you read across it at 2 µA; and what happens when the board wakes up and draws 15 mA (the supply is 3.0 V)?
> 2 µA · 100 Ω = 0.2 mV: small but measurable. At 15 mA the shunt drops 15 mA · 100 Ω = 1.5 V: 1.5 V is left for the board and it resets. Short the shunt while the board wakes up.

## Checklist

- The average current is calculated; it is known which item of the breakdown dominates.
- The capacity is derated for the cut-off voltage and the lowest operating temperature; self-discharge is added.
- The largest pulse is multiplied by the internal resistance of the cell at the end of its life and in the cold; if needed there is a reservoir capacitor, and its leakage is in the budget.
- The question whether a regulator is needed has been asked; Iq is small next to the sleep load and, for a boost, referred to the input.
- The sleep budget is written line by line; the sleep state of pins that go into unpowered parts and of unused inputs is defined.
- With Li-ion: a charger IC, 4.20 V, the 0–45 °C charging window and a protection circuit.
- Sleep and pulse current are measured on the real board with the debugger removed; the life is recalculated with the measured values.

## What next?

How the power tree of a board is built from the start is shown in the [[lesson:example-project|project from start to finish]]; the next lesson is [[lesson:grounding-emc|Grounding and return paths]].
`,
  },
};
