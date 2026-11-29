import { figureFrom } from '../figures.js';
import { text, path, circle, arrow, wire, node, ground, terminal, twoTerm, mosfet, block } from '../../ui/svg.js';

const S = {
  tr: {
    sidesCap: 'Anahtarın iki yeri. Solda alt taraf: anahtar yük ile toprak arasındadır; N-kanal MOSFET’in source’u topraktadır ve pin gate’i doğrudan sürer. Sağda üst taraf: anahtar besleme ile yük arasındadır ve yük toprağa bağlı kalır; P-kanal MOSFET’in gate’i beslemeye göre sürülmek zorundadır, bu yüzden araya bir sürücü (seviye kaydırıcı) girer.',
    low: 'Alt taraf (low side)',
    high: 'Üst taraf (high side)',
    load: 'Yük',
    drv: 'sürücü',
    nch: 'N-kanal',
    pch: 'P-kanal',
    lowNote: 'yük +V’ye bağlı kalır',
    highNote: 'yük toprağa bağlı kalır',
    flyCap: 'Serbest geçiş diyodunun işi. Solda anahtar iletimde: akım beslemeden bobine, oradan anahtar üzerinden toprağa akar; diyot ters kutupludur. Sağda anahtar kesime gitmiş: bobin akımını sürdürür, üzerindeki gerilim yön değiştirir (+ ve − işaretleri) ve akım diyot üzerinden halkada dönerek söner. Anahtarın gördüğü gerilim, beslemenin bir diyot ileri gerilimi (VF) kadar üzerinde kalır.',
    fOn: 'Anahtar iletimde',
    fOff: 'Anahtar kesimde',
    dOff: 'iletmiyor',
    dOn: 'iletiyor',
    fOnNote: 'akım anahtardan toprağa akar',
    fOffNote: 'akım diyottan döner ve söner',
    hsCap: 'P-kanal MOSFET ile üst taraf anahtarı. R1, gate’i source’a bağlar ve Q1’i kesimde tutar. Pin Q2’yi iletime sokunca gate R2 üzerinden toprağa çekilir ve Q1 iletime geçer; R3, pin yüksek empedanstayken Q2’yi kesimde tutar. Besleme gate–source sınırını aşabiliyorsa R1 ile R2 bölücü olarak seçilir ya da gate ile source arasına bir Zener (DZ, kesikli) konur.',
  },
  en: {
    sidesCap: 'The two places for the switch. Left, low side: the switch sits between the load and ground; the source of the N-channel MOSFET is at ground and the pin drives the gate directly. Right, high side: the switch sits between the supply and the load, and the load stays connected to ground; the gate of the P-channel MOSFET has to be driven relative to the supply, so a driver (level shifter) goes in between.',
    low: 'Low side',
    high: 'High side',
    load: 'Load',
    drv: 'driver',
    nch: 'N-channel',
    pch: 'P-channel',
    lowNote: 'load stays connected to +V',
    highNote: 'load stays connected to ground',
    flyCap: 'What the flyback diode does. Left, the switch is on: current flows from the supply through the coil and the switch to ground; the diode is reverse biased. Right, the switch has turned off: the coil keeps its current going, the voltage across it reverses (the + and − signs) and the current circulates through the diode and dies away. The voltage at the switch stays one diode forward voltage (VF) above the supply.',
    fOn: 'Switch on',
    fOff: 'Switch off',
    dOff: 'blocks',
    dOn: 'conducts',
    fOnNote: 'current flows to ground',
    fOffNote: 'current circulates and decays',
    hsCap: 'High-side switch with a P-channel MOSFET. R1 ties the gate to the source and keeps Q1 off. When the pin turns Q2 on, the gate is pulled to ground through R2 and Q1 turns on; R3 keeps Q2 off while the pin is high-impedance. If the supply can exceed the gate–source rating, R1 and R2 are chosen as a divider or a Zener (DZ, dashed) goes between gate and source.',
  },
};

const flow = (x1, y1, x2, y2) => arrow(x1, y1, x2, y2, { cls: 'flow', headCls: 'arrow flow' });
/** P-channel MOSFET with its source at the top: gate pin (x − 18, y), source (x + 12, y − 26), drain (x + 12, y + 26). */
const pmosSourceUp = (x, y) => `<g transform="translate(${x},${y}) scale(1,-1)">${mosfet(0, 0, { p: true })}</g>`;

/** Low-side N-channel switch next to a high-side P-channel switch. */
function switchSides(lang) {
  const s = S[lang] ?? S.en;
  // Low side: +V, load, N-MOSFET, ground; the pin drives the gate directly.
  let b = text(105, 14, s.low, { cls: 'title' })
    + terminal(100, 40, '+V', 'top')
    + twoTerm('R', 100, 43, 100, 100, { name: s.load })
    + mosfet(88, 126) + text(130, 130, s.nch, { cls: 'name', anchor: 'start' })
    + wire([100, 152], [100, 166]) + ground(100, 166)
    + block(8, 112, 52, 28, 'GPIO') + wire([60, 126], [70, 126])
    + text(105, 198, s.lowNote);
  // High side: +V, P-MOSFET (source up), load, ground; the gate needs a driver referred to +V.
  b += path('M210,24V184', 'ext')
    + text(315, 14, s.high, { cls: 'title' })
    + terminal(310, 40, '+V', 'top') + wire([310, 43], [310, 48])
    + pmosSourceUp(298, 74) + text(340, 78, s.pch, { cls: 'name', anchor: 'start' })
    + twoTerm('R', 310, 100, 310, 152, { name: s.load })
    + wire([310, 152], [310, 166]) + ground(310, 166)
    + block(214, 60, 52, 28, s.drv) + wire([266, 74], [280, 74])
    + text(315, 198, s.highNote);
  return figureFrom(420, 206, s.sidesCap, b);
}

/** Coil with its flyback diode: the current path while the switch is on and after it has turned off. */
function flybackPath(lang) {
  const s = S[lang] ?? S.en;
  const panel = (x, on) => {
    let b = text(x + 25, 14, on ? s.fOn : s.fOff, { cls: 'title' })
      + terminal(x, 36, '+V', 'top') + wire([x, 39], [x, 48])
      + twoTerm('L', x, 48, x, 118, { name: 'L', flip: true })
      + wire([x, 48], [x + 50, 48]) + wire([x, 118], [x + 50, 118])
      + twoTerm('D', x + 50, 118, x + 50, 48, { name: 'D', hi: !on })
      + node(x, 48) + node(x, 118)
      // The switch: closed (a straight link) or open (a raised lever).
      + wire([x, 118], [x, 134]) + wire([x, 160], [x, 176]) + ground(x, 176)
      + (on ? wire([x, 134], [x, 160]) : wire([x, 160], [x + 13, 138]))
      + circle(x, 134, 2.2, 'node') + circle(x, 160, 2.2, 'node')
      // Polarity of the coil voltage: it reverses when the switch turns off.
      + text(x - 10, 62, on ? '+' : '−', { cls: 'name' }) + text(x - 10, 106, on ? '−' : '+', { cls: 'name' })
      // Voltage across the switch, written next to it.
      + text(x + 24, 151, on ? '≈ 0 V' : '≈ +V + VF', { cls: 'val', anchor: 'start' })
      + text(x + 63, 95, on ? s.dOff : s.dOn, { anchor: 'start' })
      + text(x + 25, 204, on ? s.fOnNote : s.fOffNote);
    // Current: down through the coil, then through the switch (on) or back up through the diode (off).
    b += flow(x + 14, 60, x + 14, 106) + (on ? flow(x + 14, 128, x + 14, 168) : flow(x + 36, 106, x + 36, 60));
    return b;
  };
  return figureFrom(420, 210, s.flyCap, panel(80, true) + path('M210,24V190', 'ext') + panel(290, false));
}

/** P-channel high-side switch (Q1) with an N-channel level shifter (Q2). */
function highSide(lang) {
  const s = S[lang] ?? S.en;
  const xg = 212; // gate column: R1 above, R2 and Q2 below
  const xz = 252; // optional gate–source Zener
  const xp = 312; // load column
  const b = wire([xg, 30], [xp, 30]) + terminal(xp, 30, '+V', 'top') + wire([xp, 33], [xp, 54])
    + pmosSourceUp(xp - 12, 80) + text(xp + 22, 84, 'Q1', { cls: 'name', anchor: 'start' })
    + twoTerm('R', xp, 106, xp, 170, { name: s.load }) + wire([xp, 170], [xp, 196]) + ground(xp, 196)
    + twoTerm('R', xg, 30, xg, 80, { name: 'R1', flip: true })
    + twoTerm('Z', xz, 80, xz, 30, { name: 'DZ', dashed: true }) + node(xz, 30) + node(xz, 80)
    + wire([xg, 80], [xp - 30, 80]) + node(xg, 80)
    + twoTerm('R', xg, 80, xg, 124, { name: 'R2', flip: true })
    + mosfet(xg - 12, 150) + text(xg + 22, 154, 'Q2', { cls: 'name', anchor: 'start' })
    + wire([xg, 176], [xg, 196]) + ground(xg, 196)
    + block(72, 136, 56, 28, 'GPIO') + wire([128, 150], [xg - 30, 150])
    + node(166, 150) + twoTerm('R', 166, 150, 166, 196, { name: 'R3', flip: true }) + ground(166, 196);
  return figureFrom(420, 216, s.hsCap, b);
}

export default {
  figures: { 'switch-sides': switchSides, 'flyback-path': flybackPath, 'high-side': highSide },
  body: {
    tr: `
## Neden önemli?

Bir mikrodenetleyici pini bir LED’i yakar, ama bir röleyi, bir LED şeridini ya da bir motoru süremez: pin miliamperler verir ve kendi beslemesinin (çoğu zaman 3,3 V) üzerine çıkamaz; yük ise yüzlerce miliamper ya da amperler, çoğu zaman da 12 V ya da 24 V ister. Araya bir **anahtar** girer: pinin küçük akımıyla ya da gerilimiyle iletime ve kesime giden, yük akımını kendi üzerinden geçiren bir transistör.

Bu ders [[lesson:circuit-basics|temel devre hesaplarının]] devamıdır. Konu basit görünür, ama aynı üç arıza tekrar tekrar yaşanır:

- **Isınan transistör:** tam iletimde değildir (doymayan bir BJT, gate gerilimi yetmeyen bir MOSFET) ve yük akımını üzerinde birkaç volt varken taşır.
- **Röle çekip bırakınca resetlenen denetleyici:** bobinin akımı kesilirken oluşan gerilim darbesi ya da denetleyicinin toprağından dönen yük akımı.
- **Ölen MOSFET:** serbest geçiş diyodu olmayan bir endüktif yük ya da kalkış akımı düşünülmeden seçilmiş bir anahtar.

> [!NOTE] Bu dersteki parça değerleri örnek değerlerdir; kendi parçanızın veri sayfasına bakın.

## Anahtar nereye konur: alt taraf mı, üst taraf mı?

Anahtar yük ile seri bağlıdır ve iki yerde durabilir.

[[fig:switch-sides]]

- **Alt taraf (low side) anahtarlama:** anahtar yük ile toprak arasındadır. N-tipi transistörün (NPN ya da N-kanal MOSFET) emetörü ya da source’u topraktadır ve pin onu doğrudan sürer. En basit çözümdür; röle, solenoid, fan, LED şeridi gibi iki uçlu yüklerin çoğu böyle anahtarlanır. Bedeli: yük çalışmazken de beslemeye bağlıdır.
- **Üst taraf (high side) anahtarlama:** anahtar besleme ile yük arasındadır ve yük toprağa bağlı kalır. Yükün toprağı şasi ise, yük kendi toprağına göre ölçüm ya da haberleşme yapıyorsa ya da kablosu toprağa değebilecek bir çıkış çalışmazken gerilimsiz kalmalıysa gerekir. Sürmesi zordur: anahtarın kontrol ucu beslemeye göre sürülür.

> [!TIP] Yükün toprağa bağlı kalması gerekmiyorsa alt taraftan, N-tipi bir transistörle anahtarlayın. Yükün "toprağı" o zaman anahtarın düşümü kadar yukarıdadır: aşağıdaki MOSFET örneğinde 0,1 V, bir Darlington’da yaklaşık 1 V.

## BJT ile anahtarlama

BJT akımla sürülür: baz akımı kollektör akımına yol açar. Anahtar olarak kullanılan transistörün **doymasını** isteriz: kollektör–emetör gerilimi V_CE(sat) birkaç yüz milivolta iner ve kayıp küçük kalır. Bunun için I_C / h_FE kadar baz akımı yetmez; h_FE parçadan parçaya, akımla ve sıcaklıkla değişir. Veri sayfaları V_CE(sat) ve V_BE(sat) değerlerini I_C / I_B = 10 koşulunda verir; tasarım da baza kollektör akımının onda birini verir: **zorlanmış β = 10** (Horowitz & Hill, The Art of Electronics, 3. baskı, bölüm 2).

\`\`\`
I_B = I_C / 10        R_b = (V_pin − V_BE(sat)) / I_B
\`\`\`

Örnek: 12 V’luk, 40 mA çeken bir röle bobini ve 3,3 V’luk bir pin; V_BE(sat) = 0,8 V, V_CE(sat) = 0,2 V. Baz akımı 4 mA, baz direnci (3,3 − 0,8) / 4 mA = 625 Ω çıkar. Hesaplayıcı direnci standart değere **aşağı** yuvarlar ki baz akımı hedefin altına düşmesin: **620 Ω** ile 4,03 mA. Transistörde 11,2 mW kalır, bobine 11,8 V ulaşır. Pinin 4 mA verebildiğini denetleyicinin veri sayfasından doğrulayın.

[[calc:switch?dev=bjt&load=ind&ldm=i&vs=12&vs_u=V&il=40&il_u=mA&vdrv=3.3&vdrv_u=V&hfe=100&betaF=10&vbe=0.8&vbe_u=V&vce=0.2&vce_u=V&ser=E24|12 V, 40 mA röle: baz direnci]] [[calc:switch?dev=bjt&load=ind&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=3.3&vdrv_u=V&hfe=100&betaF=10&vbe=0.8&vbe_u=V&vce=0.2&vce_u=V&ser=E24|Aynı devre 2 A’de: üç uyarı]]

**BJT nerede biter?** 2 A’lik bir yük 200 mA baz akımı ister. Hesaplayıcı 12 Ω ile 208 mA bulur ve üç uyarı verir: pinler çoğunlukla 4–20 mA ile sınırlıdır, transistör 567 mW harcar ve yarım amperin üzerinde MOSFET daha iyi bir anahtardır.

**Birkaç röle ya da küçük motor: ULN2003A.** Yedi NPN Darlington çifti, çıkış başına 500 mA anma kollektör akımı, 50 V’luk çıkışlar, 5 V lojik için 2,7 kΩ’luk seri baz dirençleri ve hazır kenetleme diyotları (TI, ULN200x veri sayfası). Diyotların ortak katodu COM pinindedir; endüktif yükte bu pin yük beslemesine bağlanmalıdır. Bedeli doyma gerilimidir: V_CE(sat) tipik olarak 100 mA’de 0,9 V, 200 mA’de 1,0 V, 350 mA’de 1,2 V’tur (en çok 1,1 / 1,3 / 1,6 V). 5 V’luk bir röleye 4 V kadarı ulaşır ve 200 mA’de kanal başına 1,0 V · 0,2 A = 0,2 W ısı çıkar.

## MOSFET ile anahtarlama

MOSFET gerilimle sürülür: gate (kapı) ile source arasındaki gerilim kanalı açar ve gate durağan halde akım çekmez; pin yalnızca gate’in yükünü doldurur ve boşaltır. İletimdeki MOSFET küçük bir dirençtir; kaybı I² · R_DS(on)’dur.

**V_GS(th) tuzağı.** Eşik gerilimi V_GS(th), kanalın iletmeye yeni başladığı noktadır ve çok küçük bir akımda tanımlanır; MOSFET’in "iletimde" sayıldığı gerilim değildir. R_DS(on) yalnızca veri sayfasının yazdığı gate gerilimlerinde garanti edilir (ör. 2,5 V, 4,5 V, 10 V); sürme geriliminiz bu satırlardan birine ulaşmalıdır. 3,3 V’luk bir pin için MOSFET’i "eşiği 3,3 V’un altında" diye değil, **R_DS(on) satırı 2,5 V’ta ya da daha aşağıda verilmiş** diye seçin ("logic-level" parçalar).

Örnek: 12 V’luk, 2 A çeken bir yük (LED şeridi ya da ısıtıcı) ve 3,3 V’luk bir pin. MOSFET: 2,5 V’ta R_DS(on) = 50 mΩ, V_GS(th) en çok 1,5 V, gate yükü Q_g = 6 nC, Miller platosu 2 V. İkinci bağlantıdaki parçanın R_DS(on) değeri yalnızca 4,5 V’ta verilmiştir: 3,3 V ile "çalışıyor gibi" görünür, ama hesaplayıcı MOSFET’in tam iletime geçmeyebileceğini ve ısınabileceğini söyler.

[[calc:switch?dev=mos&load=res&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=2.5&vgss_u=V&vth=1.5&vth_u=V&qg=6&qg_u=nC&vpl=2&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm|12 V, 2 A: N-kanal MOSFET]] [[calc:switch?dev=mos&load=res&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=4.5&vgss_u=V&vth=2.5&vth_u=V&qg=6&qg_u=nC&vpl=3&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm|Aynı yük, yalnızca 4,5 V’ta tanımlı MOSFET]]

- **İletim kaybı:** (2 A)² · 50 mΩ = **200 mW**; anahtardaki düşüm 100 mV. R_DS(on) 100–125 °C’de kabaca 1,5 katına çıkar: sıcak kayıp **300 mW**.
- **Açılma süresi:** gate yükü ile gate akımı belirler, t ≈ Q_g / I_g (Vishay AN608A; TI SLUA618). 100 Ω’luk gate direnciyle platoda (3,3 − 2) / 100 Ω = 13 mA akar: 6 nC / 13 mA ≈ **462 ns**.
- **Seri gate direnci** (tipik 10–100 Ω): pinin tepe akımını sınırlar, kenarı yumuşatır ve çınlamayı azaltır.
- **Gate–source çekme direnci** (10–100 kΩ): denetleyici resetteyken pin yüksek empedanstadır; bu direnç gate’i boşaltır ve yük çalışmaz ([[lesson:schematic-review|şema incelemesi]]).

**Jonksiyon sıcaklığı.** T_j = T_a + P · θ_JA. Sıcak kayıp 300 mW, kart üzerinde θ_JA = 100 °C/W ve ortam 40 °C ise T_j = 40 + 0,3 · 100 = **70 °C**; 125 °C’lik sınıra 55 °C pay kalır ([[calc:thermal?ps=direct&P=0.3&P_u=W&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tj=125&tj_u=C|termal hesaplayıcıda]]). θ_JA kartın bakır alanına çok bağlıdır ([[lesson:thermal|termal tasarım]]).

## Endüktif yük: akım birden duramaz

Röle bobini, solenoid ve motor sargısı birer bobindir. Bobinin gerilimi akımın değişim hızıyla orantılıdır ve bobin manyetik alanında enerji taşır:

\`\`\`
V = L · dI/dt        E = ½ · L · I²
\`\`\`

Anahtar kesime gittiğinde akım bir anda sıfır olamaz; akacak bir yol arar. Yol yoksa gerilim, bir şey delinene kadar yükselir: transistör kırılma gerilimine ulaşır ya da kontak ark yapar. Söndürülmemiş bir röle bobini yüzlerce, hatta binlerce volt üretir (TE Connectivity, "Coil Suppression Can Reduce Relay Life"). Örnek: 40 mA taşıyan 0,3 H’lik bir bobin yalnızca ½ · 0,3 · 0,04² = 0,24 mJ depolar; ama akım 10 µs’de kesilmeye zorlanırsa V = 0,3 · 0,04 / 10 µs = 1200 V eder. Çare akıma yol vermektir: bobine ters paralel bir **serbest geçiş (flyback) diyodu**.

[[fig:flyback-path]]

- **Yönü:** katot besleme tarafına, anot anahtar tarafına. Anahtar iletimdeyken diyot ters kutupludur; ters takılırsa beslemeyi anahtarın üzerinden kısa devre eder.
- **Ne olur:** anahtar kesime gidince bobinin gerilimi yön değiştirir, diyot iletir ve akım bobin–diyot halkasında dönerek söner. Anahtar, beslemenin bir diyot gerilimi üzerini görür: röle örneğinde ≈ 12,7 V.
- **Neye dayanmalı:** ters yönde besleme gerilimine, ileri yönde bobin akımına: kesim anında bobinin akımı olduğu gibi diyoda geçer. Röle örneğinde en az 12 V ve 40 mA; pay bırakın.

## Röle: diyodun bedeli

Düz diyot anahtarı en iyi koruyan, röle için ise en yavaş çözümdür. Diyot iletirken bobinin üzerinde yalnızca diyodun ileri gerilimi ile sargı direncindeki düşüm vardır; akım L / R zaman sabitiyle, yavaşça söner. Manyetik akı da aynı yavaşlıkla azalır ve armatürü açmaya kalan kuvvet en düşük düzeydedir: armatür yavaşlayabilir, durabilir, hatta bir an geri dönebilir. Hafifçe yapışmış (mikro kaynak olmuş) bir kontak ayrılamayabilir ve kontak ömrü kısalır; asıl kaygı normalde açık kontaklardır (TE Connectivity, aynı yazı).

Çare, akımı daha yüksek bir gerilime karşı söndürmektir: diyoda seri bir **Zener**. V_c kenetleme gerilimiyle akım dI/dt = V_c / L hızıyla düşer (sargı direnci ihmal edilirse); gerilim yükseldikçe **bırakma süresi** kısalır. Aynı yazıya göre sıradan bir diyoda seri bir Zener, optimuma yakın bir sönüm verir.

- **Bedeli anahtarın gördüğü gerilimdir:** V_besleme + V_Z + diyot gerilimi. 12 V’luk besleme ve 24 V’luk Zener ile 12 + 24 + 0,7 ≈ **37 V**. Zener’i, bu toplam anahtarın sınırının altında paylı kalacak biçimde seçin: 40 V’luk bir transistör sınırda kalır, 50–60 V’luk bir parça gerekir.
- **ULN2003A ile:** Zener, COM pini ile besleme arasına konabilir; çıkış yine V_besleme + V_Z + diyot gerilimini görür. 12 V’ta 24 V’luk Zener ≈ 37 V eder ve 50 V’luk sınıra sığar; 24 V’luk beslemede 24 + 24 = 48 V’a, diyotla birlikte sınıra dayanır.

Rölelerin veri sayfası değerleri normalde söndürme elemanı olmadan verilir, bırakma süresi mekanizmaya da bağlıdır: hangi çözümü seçerseniz seçin **gerçek devrede sınayın**.

## Motor ve solenoid

**Kalkış akımı.** Fırçalı bir DC motor dururken yalnızca sargı direncidir: I = V / R_sargı. Döndükçe ürettiği zıt EMK akımı düşürür; mil sıkışırsa akım yeniden bu değere çıkar. Örnek: 12 V’ta çalışırken 2 A çeken, sargı direnci 1,5 Ω olan bir motor kalkışta 12 / 1,5 = **8 A** çeker: dört kat akım, anahtarda I² · R yüzünden on altı kat kayıp. Yukarıdaki 50 mΩ’luk MOSFET 8 A’de 3,2 W (sıcakta 4,8 W) harcar ve hesaplayıcı uyarır. Anahtarı, diyodu, beslemeyi ve izleri bu akıma göre seçin: 2 A için 0,97 mm yeten iz, 8 A sürekli akarsa 11,4 mm ister (IPC-2152, 1 oz bakır, 10 °C ısınma). Besleme bu akımı veremezse gerilimi çöker ve denetleyici resetlenir.

[[calc:switch?dev=mos&load=ind&ldm=i&vs=12&vs_u=V&il=8&il_u=A&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=2.5&vgss_u=V&vth=1.5&vth_u=V&qg=6&qg_u=nC&vpl=2&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm|Aynı MOSFET 8 A’de]] [[calc:trace?I=2&I_u=A&dT=10&dT_u=C&L=50&L_u=mm|2 A için iz genişliği]] [[calc:trace?I=8&I_u=A&dT=10&dT_u=C&L=50&L_u=mm|8 A için iz genişliği]]

**Kapasitif ve lamba türü yükler** de ilk anda çalışma akımının çok üzerinde akım çeker: girişinde büyük bir kondansatör olan bir modül, soğuk bir akkor lamba. Hesaplayıcıyla bir örnek: 12 V, 470 µF, yolda 80 mΩ ve 1 µH ile tepe akım **105 A**; çıkış 5 ms’de yükseltilirse 1,13 A.

[[calc:inrush?mode=plug&v=12&v_u=V&c=470u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&l=1u&l_u=H|470 µF’ı doğrudan anahtarlamak]] [[calc:inrush?mode=ramp&v=12&v_u=V&c=470u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=5&tss_u=ms|Aynı yük, 5 ms’lik rampa ile]]

**PWM.** Hızı ya da kuvveti ayarlamak için anahtar saniyede binlerce kez iletime ve kesime gider. Her kesim süresinde yük akımının tamamı diyottan döner (boşta dönen akım): diyot artık sürekli çalışır. **Hızlı** (Schottky) olmalı ve **yük akımına** göre seçilmelidir; yavaş bir doğrultucu diyodun ters toparlanma yükü, kaybını her açılmada MOSFET’e bırakır.

**Frekans.** Duyulabilir frekanslarda motor ve bobin öter; kabaca 20 kHz’in üzerinde ses kesilir. Ama her geçişte MOSFET kısa bir süre hem gerilim hem akım taşır ve bu kayıp frekansla orantılı büyür. Örnek MOSFET 2 A’i %50 görev oranıyla, doğrudan pinden sürülerek anahtarlarsa (gate akımı açılmada 13 mA, kapanmada 2 V / 100 Ω = 20 mA) 20 kHz’te **187 mW** harcar (açılma ve kapanma: 43,8 + 28,5 mW), T_j ≈ 58,7 °C; 200 kHz’te **877 mW** (438 + 285 mW) ve T_j ≈ 127,7 °C: 125 °C’lik sınır aşılır. Hesaplayıcı iki durumda da sürme geriliminin Miller platosuna yakın, geçişlerin yavaş olduğunu hatırlatır.

[[calc:mosfet?v=12&v_u=V&i=2&i_u=A&im=duty&d=50&d_u=pct&f=20&f_u=kHz&rds=50&rds_u=mohm&tc=ratio&ratio=1.5&sw=qg&vdrv=3.3&vdrv_u=V&qg=6&qg_u=nC&qgs=1.5&qgs_u=nC&qgd=2&qgd_u=nC&vpl=2&vpl_u=V&vth=1.5&vth_u=V&drive=cur&isrc=0.013&isrc_u=A&isink=0.02&isink_u=A&coss=100&coss_u=pF&qrr=0&qrr_u=nC&td=0&td_u=ns&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tjmax=125&tjmax_u=C|2 A, 20 kHz: kayıplar]] [[calc:mosfet?v=12&v_u=V&i=2&i_u=A&im=duty&d=50&d_u=pct&f=200&f_u=kHz&rds=50&rds_u=mohm&tc=ratio&ratio=1.5&sw=qg&vdrv=3.3&vdrv_u=V&qg=6&qg_u=nC&qgs=1.5&qgs_u=nC&qgd=2&qgd_u=nC&vpl=2&vpl_u=V&vth=1.5&vth_u=V&drive=cur&isrc=0.013&isrc_u=A&isink=0.02&isink_u=A&coss=100&coss_u=pF&qrr=0&qrr_u=nC&td=0&td_u=ns&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tjmax=125&tjmax_u=C|2 A, 200 kHz: kayıplar]]

**Gate sürücü ne zaman gerekir?** Kalkış akımı için seçilen büyük MOSFET’in gate yükü de büyüktür. 10 mΩ’luk, Q_g = 60 nC’luk bir parçayı 20 mA verebilen 5 V’luk bir pin 60 nC / 20 mA = **3 µs**’de iletime sokar: 20 kHz’in 50 µs’lik periyodunun %6’sı ([[calc:switch?dev=mos&load=ind&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=5&vdrv_u=V&rds=10&rds_u=mohm&vgss=4.5&vgss_u=V&vth=2.5&vth_u=V&qg=60&qg_u=nC&vpl=3&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm&fsw=20&fsw_u=kHz|hesaplayıcı uyarır]]). 2 A verebilen bir gate sürücü aynı işi 60 nC / 2 A = 30 ns’de yapar ve MOSFET’i R_DS(on) satırının yazdığı gerilimle (4,5 V ya da 10 V) sürer.

**H-köprüsü.** Motoru iki yöne döndürmek için dört anahtar gerekir: iki yarım köprü ve aralarında motor. Aynı koldaki iki anahtar aynı anda iletirse besleme kısa devre olur (shoot-through); bu yüzden biri kesime gittikten sonra öbürü iletime geçmeden kısa bir **ölü zaman** bırakılır. Bunların hepsi, akım sınırı ve ısıl korumayla birlikte, entegre motor sürücülerinde hazır gelir: köprüyü ayrık transistörlerle kurmayın.

## Üst taraf anahtarı

Ayrık çözüm bir **P-kanal MOSFET**’tir: source beslemeye, drain yüke bağlanır. Gate source ile aynı gerilimdeyken MOSFET kesimdedir; gate, source’un **altına**, R_DS(on)’un tanımlandığı gerilim kadar çekilince iletime geçer. 12 V’luk bir hatta 3,3 V’luk pin bunu yapamaz: pin 3,3 V’tayken bile gate source’un 12 − 3,3 = 8,7 V altındadır ve MOSFET hep iletimde kalır. Araya küçük bir N-tipi transistör, bir seviye kaydırıcı girer; pin yüksekken yük çalışır.

[[fig:high-side]]

- **Gate–source sınırı.** MOSFET’lerin çoğu gate ile source arasında tipik olarak en çok ±20 V’a izin verir; 24 V’ta gate’i doğrudan toprağa çekmek bunu aşar. Ya R1 ile R2 bölücü olarak seçilir (R1 = R2 ise V_GS = 24 / 2 = 12 V) ya da gate ile source arasına bir Zener konur. Koruma hesaplayıcısının ters kutup modu aynı gate devresini hesaplar (orada MOSFET sürekli iletimdedir): 24 V, 12 V’luk Zener ve toprağa 100 kΩ ile gate sürmesi 12 V’ta kalır, Zener’den (24 − 12) / 100 kΩ = 120 µA akar ([[calc:protection?mode=rev&vin=24&vin_u=V&il=2&il_u=A&vf=0.45&vf_u=V&rjd=60&rjd_u=KW&rds=50&rds_u=mohm&vgr=10&vgr_u=V&vth=3&vth_u=V&vgm=20&vgm_u=V&rjm=100&rjm_u=KW&zen=yes&vz=12&vz_u=V&rg=100&rg_u=kohm&ta=40&ta_u=C&tjm=125&tjm_u=C|24 V’ta gate Zener’i]]).
- **Yavaş kesim.** Q1’i iletime sokan Q2’dir; kesime götüren ise yalnızca R1’dir: gate yükü onun üzerinden boşalır. Q_g = 20 nC, plato 3 V ve R1 = 10 kΩ ise I = 3 V / 10 kΩ = 0,3 mA ve t ≈ 20 nC / 0,3 mA ≈ 67 µs. Arada bir anahtarlamaya yeter, PWM için çok yavaştır; daha küçük bir R1 hızlandırır ama Q1 iletimdeyken sürekli akım çeker (12 V / 10 kΩ = 1,2 mA).
- **Entegre üst taraf anahtarları.** Yük anahtarı (load switch) ve "akıllı" üst taraf anahtarı entegreleri MOSFET’i, sürücüsünü, akım sınırını ve ısıl korumayı tek kılıfta verir ve lojik seviyeli bir girişle sürülür. Çıkış karttan dışarı çıkıyorsa (kablosu kısa devre olabilir), yük kapasitifse ya da bir lambaysa, ya da arıza denetleyiciye bildirilecekse bunları seçin.

## Isı ve güvenli çalışma

- **Hesabı sıcak değerle yapın:** I² · R_DS(on), sıcak R_DS(on) ile; sonra T_j = T_a + P · θ_JA.
- **Tam iletimde ya da tam kesimde.** Kesimdeki MOSFET’in üzerinde gerilim vardır ama akım yoktur; iletimdekinde akım vardır ama gerilim yoktur. Arada, doğrusal bölgede kalan bir MOSFET ikisini birden taşır: 2 A’lik örnekte üzerinde 6 V kalırsa 6 V · 2 A = 12 W harcar; tam iletimde 0,2 W’tı. Zayıf sürme (yetersiz gate gerilimi), çok büyük bir gate direnci ya da boşta kalan bir gate MOSFET’i burada bırakır. Bilerek geçilen doğrusal bölge (yumuşak başlatma, kapasitif bir yükün doldurulması) için veri sayfasındaki güvenli çalışma alanı (SOA) eğrisine bakın.
- **Çığ (avalanche) son savunma hattıdır.** Kenetleme yoksa bobinin enerjisi MOSFET’in içinde, kırılma geriliminde harcanır. Birçok güç MOSFET’inin veri sayfası bir çığ enerjisi verir; bu, parçanın bir arızadan sağ çıkmasını anlatır, bir tasarım yöntemini değil. Enerjiyi diyot ya da Zener harcasın.

## Yerleşim notları

- **Yük akımının dönüş yolu** denetleyicinin ya da analog devrenin toprağından geçmesin; kendi yolundan güç girişine dönsün. 20 mΩ’luk ortak bir toprak parçasında 8 A’lik kalkış akımı 8 · 0,02 = 0,16 V düşürür: ADC okuması kayar, lojik seviyeler bozulur ([[lesson:grounding-emc|topraklama ve dönüş yolları]]).
- **Diyot anahtarın dibinde** dursun, bobin–diyot–anahtar halkası küçük olsun; yük akımı izlerini kalkış akımına göre geniş çizin.
- **PWM ile sürülen kablo ışır:** motora giden iki tel, kenarları hızlı bir kare dalga taşır. Kabloyu kısa tutun, gidişi ve dönüşü birlikte (bükümlü) götürün, kenarı gereğinden hızlı yapmayın: gate direnci bunun için de vardır ([[lesson:emi|EMI]], [[lesson:emc|EMC]]).
- **PWM anahtarının yanına yerel kondansatör:** anahtar, diyot ve bu kondansatör bir anahtarlamalı regülatörün sıcak döngüsü gibidir ([[lesson:power-layout|güç kaynağı yerleşimi]]).

## Örnek: 12 V’luk solenoidi PWM ile sürmek

12 V’luk beslemeden çalışan, sargı direnci 12 Ω olan bir solenoid (yaklaşık 1 A), 3,3 V’luk bir pinden 20 kHz PWM ile sürülecek; ortam 40 °C.

1. **Anahtarın yeri.** Solenoid iki uçludur ve toprağa bağlı kalması gerekmez: alt taraf, N-kanal MOSFET.
2. **MOSFET.** R_DS(on) değeri 2,5 V’ta verilmiş logic-level bir parça: 50 mΩ, Q_g = 6 nC. Hesaplayıcı akımı **996 mA**, iletim kaybını 49,6 mW (sıcakta 74,4 mW) bulur; gate gerilimi 3,3 V ≥ 2,5 V, uyarı yok.
3. **Gate devresi.** Seri 100 Ω ve gate–source arası 100 kΩ: platoda 13 mA, açılma ≈ 462 ns, yani periyodun %0,92’si; pinden ortalama 120 µA çekilir. Reset sırasında 100 kΩ solenoidi devre dışı tutar.
4. **Diyot.** Her kesim süresinde 996 mA taşır ve 12 V’u tutar; anahtar ≈ 12,7 V görür. PWM olduğu için Schottky; akımda ve gerilimde pay bırakın. MOSFET’in V_DS sınırı da 12,7 V’un belirgin üzerinde olsun (örneğin 30 V).
5. **Kayıp ve sıcaklık.** En kötü durumda (akım 1 A, görev oranı %100’e yakın) toplam **91,5 mW**: iletim 55,1 mW, açılma 21,9 mW, kapanma 14,3 mW. θ_JA = 100 °C/W ile T_j ≈ **49,1 °C**.
6. **İz ve yerleşim.** 1 A için 10 °C ısınmayla **0,28 mm** yeter; yer varsa daha geniş çizin. Diyot ve MOSFET solenoid konnektörünün dibinde, yanlarında 12 V ile toprak arasında bir kondansatör; solenoid akımı denetleyicinin toprağından dönmüyor.

[[calc:switch?dev=mos&load=ind&ldm=r&vs=12&vs_u=V&rl=12&rl_u=ohm&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=2.5&vgss_u=V&vth=1.5&vth_u=V&qg=6&qg_u=nC&vpl=2&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm&fsw=20&fsw_u=kHz|Solenoid: MOSFET, gate ve diyot]] [[calc:mosfet?v=12&v_u=V&i=1&i_u=A&im=duty&d=100&d_u=pct&f=20&f_u=kHz&rds=50&rds_u=mohm&tc=ratio&ratio=1.5&sw=qg&vdrv=3.3&vdrv_u=V&qg=6&qg_u=nC&qgs=1.5&qgs_u=nC&qgd=2&qgd_u=nC&vpl=2&vpl_u=V&vth=1.5&vth_u=V&drive=cur&isrc=0.013&isrc_u=A&isink=0.02&isink_u=A&coss=100&coss_u=pF&qrr=0&qrr_u=nC&td=0&td_u=ns&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tjmax=125&tjmax_u=C|Solenoid: kayıplar ve T_j]] [[calc:trace?I=1&I_u=A&dT=10&dT_u=C&L=50&L_u=mm|1 A için iz genişliği]]

## Sık yapılan hatalar

- MOSFET’i V_GS(th) değerine bakarak seçmek: 3,3 V ile "iletime geçen" ama R_DS(on) değeri yalnızca 4,5 V ya da 10 V’ta verilmiş parça.
- Baz direncini I_C / h_FE ile hesaplamak: transistör doymaz ve ısınır.
- Endüktif yükte diyodu unutmak ya da ters takmak; ULN2003A’nın COM pinini boş bırakmak.
- Röleye Zener ekleyip anahtarın gerilim sınırını yeniden hesaplamamak; bırakma davranışını gerçek devrede hiç ölçmemek.
- PWM’de yavaş bir doğrultucu diyot kullanmak ya da diyodu yük akımına göre seçmemek.
- Gate–source direncini koymamak: denetleyici resetteyken yük kendiliğinden çalışır.
- Anahtarı, beslemeyi ve izleri çalışma akımına göre seçip kalkış akımını unutmak; yük akımını denetleyicinin toprağından döndürmek.

> [!QUIZ] 5 V’luk bir pinle 24 V’luk, 100 mA çeken bir röleyi NPN transistörle süreceksiniz (V_BE(sat) = 0,8 V). Baz direnci kaç olmalı ve pin ne kadar akım verir?
> Zorlanmış β = 10 ile I_B = 100 mA / 10 = 10 mA ve R_b = (5 − 0,8) / 10 mA = 420 Ω; E24’te aşağı yuvarlanınca 390 Ω ve 4,2 / 390 ≈ 10,8 mA. Pinin bu akımı verebildiğini veri sayfasından doğrulayın; veremiyorsa küçük bir MOSFET ya da ULN2003A kullanın.

> [!QUIZ] Veri sayfası V_GS(th) = 1–2,5 V ve R_DS(on) = 45 mΩ (V_GS = 4,5 V’ta) diyor. Bu MOSFET’i 3,3 V’luk bir pinle 3 A’lik bir yükte kullanır mısınız?
> Hayır. Eşik, kanalın iletmeye yeni başladığı noktadır ve R_DS(on) 3,3 V için garanti edilmemiştir. Eşiği 2,5 V olan bir parçada gate yalnızca 0,8 V fazlasını görür; MOSFET doğrusal bölgede kalırsa üzerinde 1 V bile olsa 1 V · 3 A = 3 W harcar. R_DS(on) satırı 2,5 V’ta verilmiş bir parça ya da bir gate sürücü gerekir.

> [!QUIZ] 12 V’luk bir röleye diyot ve seri 15 V’luk bir Zener koydunuz; transistörün sınırı 30 V. Yeterli mi?
> Anahtar 12 + 15 + 0,7 = 27,7 V görür: sınırın yalnızca 2,3 V altı. Zener’in ve beslemenin toleransı bu payı yer; hesabı beslemenin en yüksek değeriyle yapın. 40 V’luk bir transistör ya da daha düşük gerilimli bir Zener seçin (10 V ile 12 + 10 + 0,7 = 22,7 V).

> [!QUIZ] Motor 12 V’ta çalışırken 1,5 A çekiyor; sargı direnci 2 Ω. 40 mΩ’luk bir MOSFET, motor çalışırken ve mil sıkışınca ne kadar güç harcar?
> Çalışırken 1,5² · 0,04 = 0,09 W. Mil sıkışınca akım 12 / 2 = 6 A olur: 6² · 0,04 = 1,44 W, yani on altı katı; sıcak R_DS(on) ile 1,5 · 1,44 = 2,16 W. θ_JA = 100 °C/W olan küçük bir kılıfta 40 + 2,16 · 100 = 256 °C eder: dayanmaz. Daha düşük R_DS(on), daha büyük bir kılıf ya da akım sınırı gerekir.

> [!QUIZ] Q_g = 40 nC’luk bir MOSFET’i 10 mA verebilen bir pinle 20 kHz’te PWM ile sürüyorsunuz. Açılma periyodun ne kadarını alır, ne yaparsınız?
> t ≈ Q_g / I_g = 40 nC / 10 mA = 4 µs; periyot 1 / 20 kHz = 50 µs, yani %8. Kapanma da benzer sürer: MOSFET periyodun kayda değer bir bölümünde hem gerilim hem akım taşır ve ısınır. Bir gate sürücü (1 A ile 40 nC / 1 A = 40 ns), gate yükü daha küçük bir MOSFET ya da daha düşük bir frekans gerekir.

## Kontrol listesi

- Anahtarın yeri bilinçli seçildi: alt taraf; yük toprağa bağlı kalmak zorundaysa üst taraf.
- BJT’de baz akımı kollektör akımının onda biri, baz direnci aşağı yuvarlandı ve pin bu akımı verebiliyor.
- MOSFET’in R_DS(on) değeri, sürme geriliminin ulaştığı gate geriliminde verilmiş; gate’te seri direnç ve gate–source direnci var.
- Her endüktif yükte doğru yönde bir serbest geçiş diyodu var; rölede Zener’li çözüm düşünüldü ve anahtarın gerilim sınırı V_besleme + V_Z’nin üzerinde, paylı.
- Anahtar, diyot, besleme ve izler kalkış akımına göre seçildi; PWM’de diyot Schottky, anahtarlama kaybı ve T_j seçilen frekansta hesaplandı.
- Yük akımının dönüş yolu denetleyicinin toprağından ayrı; diyot ve yerel kondansatör anahtarın dibinde.
`,
    en: `
## Why it matters

A microcontroller pin can light an LED, but it cannot drive a relay, an LED strip or a motor: a pin delivers milliamps and cannot rise above its own supply (usually 3.3 V); the load wants hundreds of milliamps or amps, and usually 12 V or 24 V. A **switch** goes in between: a transistor that the small current or voltage of the pin turns on and off, and that carries the load current itself.

This lesson follows on from [[lesson:circuit-basics|circuit basics]]. The subject looks simple, yet the same three failures happen again and again:

- **A transistor that runs hot:** it is not fully on (a BJT that is not saturated, a MOSFET without enough gate voltage) and carries the load current with a few volts across it.
- **A controller that resets when the relay switches:** the voltage spike when the coil current is interrupted, or load current that returns through the controller’s ground.
- **A dead MOSFET:** an inductive load without a flyback diode, or a switch chosen without thinking of the starting current.

> [!NOTE] The part values in this lesson are example values; look at the datasheet of your own part.

## Where does the switch go: low side or high side?

The switch is in series with the load and can sit in two places.

[[fig:switch-sides]]

- **Low-side switching:** the switch is between the load and ground. The emitter or source of an N-type transistor (NPN or N-channel MOSFET) is at ground and the pin drives it directly. It is the simplest solution; most two-wire loads such as relays, solenoids, fans and LED strips are switched this way. The price: the load stays connected to the supply even when it is off.
- **High-side switching:** the switch is between the supply and the load, and the load stays connected to ground. You need it when the ground of the load is the chassis, when the load measures or communicates relative to its own ground, or when an output whose cable may touch ground must be dead while it is off. It is harder to drive: the control terminal of the switch is driven relative to the supply.

> [!TIP] If the load does not have to stay connected to ground, switch on the low side with an N-type transistor. The "ground" of the load then sits above ground by the drop across the switch: 0.1 V in the MOSFET example below, about 1 V with a Darlington.

## Switching with a BJT

A BJT is driven by current: base current lets collector current flow. A transistor used as a switch should **saturate**: the collector–emitter voltage V_CE(sat) falls to a few hundred millivolts and the loss stays small. A base current of I_C / h_FE is not enough for that; h_FE varies from part to part, with current and with temperature. Datasheets specify V_CE(sat) and V_BE(sat) at I_C / I_B = 10; the design likewise gives the base a tenth of the collector current: a **forced β of 10** (Horowitz & Hill, The Art of Electronics, 3rd ed., ch. 2).

\`\`\`
I_B = I_C / 10        R_b = (V_pin − V_BE(sat)) / I_B
\`\`\`

Example: a 12 V relay coil that draws 40 mA, and a 3.3 V pin; V_BE(sat) = 0.8 V, V_CE(sat) = 0.2 V. The base current is 4 mA and the base resistor (3.3 − 0.8) / 4 mA = 625 Ω. The calculator rounds the resistor **down** to a standard value so that the base current does not fall below the target: **620 Ω** gives 4.03 mA. The transistor dissipates 11.2 mW and the coil gets 11.8 V. Check in the datasheet of the controller that the pin can deliver 4 mA.

[[calc:switch?dev=bjt&load=ind&ldm=i&vs=12&vs_u=V&il=40&il_u=mA&vdrv=3.3&vdrv_u=V&hfe=100&betaF=10&vbe=0.8&vbe_u=V&vce=0.2&vce_u=V&ser=E24|12 V, 40 mA relay: the base resistor]] [[calc:switch?dev=bjt&load=ind&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=3.3&vdrv_u=V&hfe=100&betaF=10&vbe=0.8&vbe_u=V&vce=0.2&vce_u=V&ser=E24|The same circuit at 2 A: three warnings]]

**Where does a BJT stop making sense?** A 2 A load asks for 200 mA of base current. The calculator finds 12 Ω and 208 mA and gives three warnings: pins are usually limited to 4–20 mA, the transistor dissipates 567 mW, and above half an ampere a MOSFET is the better switch.

**Several relays or small motors: the ULN2003A.** Seven NPN Darlington pairs, 500 mA rated collector current per output, 50 V outputs, 2.7 kΩ series base resistors for 5 V logic and built-in clamp diodes (TI, ULN200x datasheet). The diodes share a common cathode on the COM pin; with inductive loads this pin must be tied to the load supply. The price is the saturation voltage: V_CE(sat) is typically 0.9 V at 100 mA, 1.0 V at 200 mA and 1.2 V at 350 mA (maximum 1.1 / 1.3 / 1.6 V). A 5 V relay gets about 4 V, and at 200 mA each channel turns 1.0 V · 0.2 A = 0.2 W into heat.

## Switching with a MOSFET

A MOSFET is driven by voltage: the voltage between gate and source opens the channel, and the gate draws no steady current; the pin only charges and discharges the gate. A MOSFET that is on is a small resistor; its loss is I² · R_DS(on).

**The V_GS(th) trap.** The threshold voltage V_GS(th) is where the channel just begins to conduct, specified at a tiny current; it is not the voltage at which the MOSFET counts as "on". R_DS(on) is guaranteed only at the gate voltages the datasheet lists (e.g. 2.5 V, 4.5 V, 10 V); your drive voltage has to reach one of those rows. Choose a MOSFET for a 3.3 V pin not because "its threshold is below 3.3 V" but because **its R_DS(on) row is given at 2.5 V or lower** ("logic-level" parts).

Example: a 12 V load that draws 2 A (an LED strip or a heater) and a 3.3 V pin. The MOSFET: R_DS(on) = 50 mΩ at 2.5 V, V_GS(th) at most 1.5 V, gate charge Q_g = 6 nC, Miller plateau at 2 V. The part in the second link has its R_DS(on) given only at 4.5 V: it "seems to work" from 3.3 V, but the calculator says that the MOSFET may not turn fully on and may overheat.

[[calc:switch?dev=mos&load=res&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=2.5&vgss_u=V&vth=1.5&vth_u=V&qg=6&qg_u=nC&vpl=2&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm|12 V, 2 A: N-channel MOSFET]] [[calc:switch?dev=mos&load=res&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=4.5&vgss_u=V&vth=2.5&vth_u=V&qg=6&qg_u=nC&vpl=3&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm|The same load, a MOSFET specified only at 4.5 V]]

- **Conduction loss:** (2 A)² · 50 mΩ = **200 mW**; the drop across the switch is 100 mV. R_DS(on) rises to roughly 1.5 times at 100–125 °C: the hot loss is **300 mW**.
- **Turn-on time:** set by the gate charge and the gate current, t ≈ Q_g / I_g (Vishay AN608A; TI SLUA618). With a 100 Ω gate resistor, (3.3 − 2) / 100 Ω = 13 mA flows on the plateau: 6 nC / 13 mA ≈ **462 ns**.
- **A series gate resistor** (typically 10–100 Ω): it limits the peak current from the pin, softens the edge and reduces ringing.
- **A gate–source pull-down** (10–100 kΩ): while the controller is in reset the pin is high-impedance; this resistor discharges the gate and the load stays off ([[lesson:schematic-review|schematic review]]).

**Junction temperature.** T_j = T_a + P · θ_JA. With a hot loss of 300 mW, θ_JA = 100 °C/W on the board and 40 °C ambient, T_j = 40 + 0.3 · 100 = **70 °C**; that leaves 55 °C to a limit of 125 °C ([[calc:thermal?ps=direct&P=0.3&P_u=W&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tj=125&tj_u=C|in the thermal calculator]]). θ_JA depends strongly on the copper area of the board ([[lesson:thermal|thermal design]]).

## Inductive loads: the current cannot stop at once

A relay coil, a solenoid and a motor winding are all inductors. The voltage across an inductor is proportional to the rate of change of its current, and the inductor stores energy in its magnetic field:

\`\`\`
V = L · dI/dt        E = ½ · L · I²
\`\`\`

When the switch turns off, the current cannot drop to zero at once; it looks for a path. Without one the voltage rises until something gives way: the transistor reaches its breakdown voltage or a contact arcs. An unsuppressed relay coil produces hundreds or even thousands of volts (TE Connectivity, "Coil Suppression Can Reduce Relay Life"). Example: a 0.3 H coil carrying 40 mA stores only ½ · 0.3 · 0.04² = 0.24 mJ; but if the current is forced to stop within 10 µs, V = 0.3 · 0.04 / 10 µs = 1200 V. The cure is to give the current a path: a **flyback diode** across the coil, reverse biased.

[[fig:flyback-path]]

- **Which way round:** cathode to the supply side, anode to the switch side. While the switch is on the diode is reverse biased; fitted the wrong way round it shorts the supply through the switch.
- **What happens:** when the switch turns off, the voltage across the coil reverses, the diode conducts and the current circulates in the coil–diode loop until it has died away. The switch sees one diode drop more than the supply: ≈ 12.7 V in the relay example.
- **What it must withstand:** the supply voltage in reverse and the coil current forwards: at turn-off the whole coil current moves to the diode. In the relay example at least 12 V and 40 mA; leave margin.

## Relays: the price of the diode

A plain diode protects the switch best, but for the relay it is the slowest solution. While the diode conducts, the only voltage across the coil is the forward voltage of the diode plus the drop across the winding resistance; the current dies slowly, with the time constant L / R. The magnetic flux decays just as slowly and the force left to open the armature is at its lowest: the armature can be slowed, stopped or even momentarily reversed. A contact that sticks slightly (a micro-weld) may not break free, and contact life suffers; the main concern is normally-open contacts (TE Connectivity, the same paper).

The cure is to let the current decay against a higher voltage: a **Zener** in series with the diode. With a clamp voltage V_c the current falls at dI/dt = V_c / L (neglecting the winding resistance); the higher the voltage, the shorter the **release time**. According to the same paper a Zener in series with an ordinary diode gives a near-optimum decay.

- **The price is the voltage at the switch:** V_supply + V_Z + the diode voltage. With a 12 V supply and a 24 V Zener that is 12 + 24 + 0.7 ≈ **37 V**. Choose the Zener so that this sum stays below the rating of the switch, with margin: a 40 V transistor is at its limit, a 50–60 V part is needed.
- **With the ULN2003A:** the Zener can go between the COM pin and the supply; the output again sees V_supply + V_Z + the diode voltage. At 12 V a 24 V Zener gives ≈ 37 V and fits within the 50 V rating; on a 24 V supply it gives 24 + 24 = 48 V, which with the diode is at the limit.

Relay datasheet values are normally given without a suppression device, and the release time also depends on the mechanism: whichever solution you choose, **test it in the real circuit**.

## Motors and solenoids

**Starting current.** A brushed DC motor at standstill is just its winding resistance: I = V / R_winding. As it turns, the back-EMF it generates lowers the current; if the shaft is blocked the current goes back up to this value. Example: a motor that draws 2 A when running at 12 V and has a winding resistance of 1.5 Ω draws 12 / 1.5 = **8 A** at start: four times the current and, because of I² · R, sixteen times the loss in the switch. The 50 mΩ MOSFET from above dissipates 3.2 W at 8 A (4.8 W hot) and the calculator warns. Choose the switch, the diode, the supply and the traces for this current: a trace for which 0.97 mm is enough at 2 A needs 11.4 mm if 8 A flows continuously (IPC-2152, 1 oz copper, 10 °C rise). If the supply cannot deliver this current its voltage collapses and the controller resets.

[[calc:switch?dev=mos&load=ind&ldm=i&vs=12&vs_u=V&il=8&il_u=A&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=2.5&vgss_u=V&vth=1.5&vth_u=V&qg=6&qg_u=nC&vpl=2&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm|The same MOSFET at 8 A]] [[calc:trace?I=2&I_u=A&dT=10&dT_u=C&L=50&L_u=mm|Trace width for 2 A]] [[calc:trace?I=8&I_u=A&dT=10&dT_u=C&L=50&L_u=mm|Trace width for 8 A]]

**Capacitive and lamp-like loads** also draw far more than their running current at first: a module with a large capacitor at its input, a cold incandescent lamp. An example with the calculator: 12 V, 470 µF, 80 mΩ and 1 µH in the path give a peak current of **105 A**; if the output is ramped up in 5 ms it is 1.13 A.

[[calc:inrush?mode=plug&v=12&v_u=V&c=470u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&l=1u&l_u=H|Switching 470 µF directly]] [[calc:inrush?mode=ramp&v=12&v_u=V&c=470u&c_u=farad&rsrc=0.05&rsrc_u=ohm&esr=0.02&esr_u=ohm&rtr=0.01&rtr_u=ohm&tss=5&tss_u=ms|The same load with a 5 ms ramp]]

**PWM.** To set speed or force, the switch turns on and off thousands of times a second. In every off time the whole load current circulates through the diode (the freewheeling current): the diode now works all the time. It must be **fast** (a Schottky) and chosen for the **load current**; the reverse-recovery charge of a slow rectifier diode leaves its loss in the MOSFET at every turn-on.

**Frequency.** At audible frequencies the motor and the coil whine; above roughly 20 kHz the sound is gone. But in every transition the MOSFET carries voltage and current at the same time for a moment, and this loss grows in proportion to the frequency. If the example MOSFET switches 2 A at 50 % duty cycle, driven straight from the pin (gate current 13 mA at turn-on and 2 V / 100 Ω = 20 mA at turn-off), it dissipates **187 mW** at 20 kHz (turn-on and turn-off: 43.8 + 28.5 mW), T_j ≈ 58.7 °C; at 200 kHz it is **877 mW** (438 + 285 mW) and T_j ≈ 127.7 °C: above the 125 °C limit. In both cases the calculator also points out that the drive voltage is close to the Miller plateau, so the transitions are slow.

[[calc:mosfet?v=12&v_u=V&i=2&i_u=A&im=duty&d=50&d_u=pct&f=20&f_u=kHz&rds=50&rds_u=mohm&tc=ratio&ratio=1.5&sw=qg&vdrv=3.3&vdrv_u=V&qg=6&qg_u=nC&qgs=1.5&qgs_u=nC&qgd=2&qgd_u=nC&vpl=2&vpl_u=V&vth=1.5&vth_u=V&drive=cur&isrc=0.013&isrc_u=A&isink=0.02&isink_u=A&coss=100&coss_u=pF&qrr=0&qrr_u=nC&td=0&td_u=ns&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tjmax=125&tjmax_u=C|2 A at 20 kHz: losses]] [[calc:mosfet?v=12&v_u=V&i=2&i_u=A&im=duty&d=50&d_u=pct&f=200&f_u=kHz&rds=50&rds_u=mohm&tc=ratio&ratio=1.5&sw=qg&vdrv=3.3&vdrv_u=V&qg=6&qg_u=nC&qgs=1.5&qgs_u=nC&qgd=2&qgd_u=nC&vpl=2&vpl_u=V&vth=1.5&vth_u=V&drive=cur&isrc=0.013&isrc_u=A&isink=0.02&isink_u=A&coss=100&coss_u=pF&qrr=0&qrr_u=nC&td=0&td_u=ns&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tjmax=125&tjmax_u=C|2 A at 200 kHz: losses]]

**When do you need a gate driver?** The large MOSFET chosen for the starting current also has a large gate charge. A 5 V pin that can deliver 20 mA turns a 10 mΩ part with Q_g = 60 nC on in 60 nC / 20 mA = **3 µs**: 6 % of the 50 µs period at 20 kHz ([[calc:switch?dev=mos&load=ind&ldm=i&vs=12&vs_u=V&il=2&il_u=A&vdrv=5&vdrv_u=V&rds=10&rds_u=mohm&vgss=4.5&vgss_u=V&vth=2.5&vth_u=V&qg=60&qg_u=nC&vpl=3&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm&fsw=20&fsw_u=kHz|the calculator warns]]). A gate driver that can deliver 2 A does the same job in 60 nC / 2 A = 30 ns and drives the MOSFET at the gate voltage of its R_DS(on) row (4.5 V or 10 V).

**The H-bridge.** Turning a motor both ways takes four switches: two half bridges with the motor between them. If both switches of one leg conduct at the same time, the supply is shorted (shoot-through); that is why a short **dead time** is left after one has turned off and before the other turns on. All of this, with current limiting and thermal protection, comes ready-made in integrated motor drivers: do not build the bridge from discrete transistors.

## The high-side switch

The discrete solution is a **P-channel MOSFET**: source to the supply, drain to the load. With the gate at the same voltage as the source the MOSFET is off; it turns on when the gate is pulled **below** the source by the voltage at which R_DS(on) is specified. On a 12 V rail a 3.3 V pin cannot do that: even with the pin at 3.3 V the gate is 12 − 3.3 = 8.7 V below the source and the MOSFET stays on all the time. A small N-type transistor goes in between as a level shifter; the load is on while the pin is high.

[[fig:high-side]]

- **The gate–source limit.** Most MOSFETs typically allow at most ±20 V between gate and source; at 24 V, pulling the gate straight to ground exceeds that. Either R1 and R2 are chosen as a divider (with R1 = R2, V_GS = 24 / 2 = 12 V) or a Zener goes between gate and source. The reverse-polarity mode of the protection calculator works out the same gate circuit (there the MOSFET is on all the time): with 24 V, a 12 V Zener and 100 kΩ to ground the gate drive stays at 12 V and (24 − 12) / 100 kΩ = 120 µA flows through the Zener ([[calc:protection?mode=rev&vin=24&vin_u=V&il=2&il_u=A&vf=0.45&vf_u=V&rjd=60&rjd_u=KW&rds=50&rds_u=mohm&vgr=10&vgr_u=V&vth=3&vth_u=V&vgm=20&vgm_u=V&rjm=100&rjm_u=KW&zen=yes&vz=12&vz_u=V&rg=100&rg_u=kohm&ta=40&ta_u=C&tjm=125&tjm_u=C|the gate Zener at 24 V]]).
- **Slow turn-off.** Q2 turns Q1 on; only R1 turns it off: the gate charge has to leave through it. With Q_g = 20 nC, a plateau at 3 V and R1 = 10 kΩ, I = 3 V / 10 kΩ = 0.3 mA and t ≈ 20 nC / 0.3 mA ≈ 67 µs. That is fine for occasional switching and far too slow for PWM; a smaller R1 is faster but draws a steady current while Q1 is on (12 V / 10 kΩ = 1.2 mA).
- **Integrated high-side switches.** Load switches and "smart" high-side switch ICs put the MOSFET, its driver, a current limit and thermal protection into one package and are driven by a logic-level input. Choose them when the output leaves the board (its cable can be shorted), when the load is capacitive or a lamp, or when the controller has to be told about a fault.

## Heat and safe operation

- **Calculate with the hot value:** I² · R_DS(on) with the hot R_DS(on); then T_j = T_a + P · θ_JA.
- **Fully on or fully off.** A MOSFET that is off has voltage across it but no current; one that is on has current but no voltage. A MOSFET stuck in between, in its linear region, has both: in the 2 A example it dissipates 6 V · 2 A = 12 W with 6 V across it; fully on it was 0.2 W. A weak drive (too little gate voltage), a very large gate resistor or a floating gate leaves the MOSFET there. For a deliberate pass through the linear region (a soft start, charging a capacitive load), check the safe operating area (SOA) curve in the datasheet.
- **Avalanche is the last line of defence.** Without a clamp the energy of the coil is dissipated inside the MOSFET, at its breakdown voltage. The datasheets of many power MOSFETs give an avalanche energy; it describes a part that survives a fault, not a design method. Let a diode or a Zener take the energy.

## Layout notes

- **The return path of the load current** must not run through the ground of the controller or of the analog circuit; let it return to the power input by its own path. In a shared piece of ground with 20 mΩ, the 8 A starting current drops 8 · 0.02 = 0.16 V: ADC readings shift and logic levels are disturbed ([[lesson:grounding-emc|grounding and return paths]]).
- **The diode sits right at the switch** and the coil–diode–switch loop is small; draw the load-current traces wide, for the starting current.
- **A PWM-driven cable radiates:** the two wires to the motor carry a square wave with fast edges. Keep the cable short, run the outgoing and the return wire together (twisted) and do not make the edges faster than necessary: that is one more job of the gate resistor ([[lesson:emi|EMI]], [[lesson:emc|EMC]]).
- **A local capacitor next to a PWM switch:** the switch, the diode and this capacitor are like the hot loop of a switching regulator ([[lesson:power-layout|power supply layout]]).

## Example: driving a 12 V solenoid with PWM

A solenoid with a winding resistance of 12 Ω on a 12 V supply (about 1 A) is to be driven from a 3.3 V pin with 20 kHz PWM; the ambient is 40 °C.

1. **Where the switch goes.** A solenoid has two wires and does not have to stay connected to ground: low side, N-channel MOSFET.
2. **The MOSFET.** A logic-level part with R_DS(on) given at 2.5 V: 50 mΩ, Q_g = 6 nC. The calculator finds a current of **996 mA** and a conduction loss of 49.6 mW (74.4 mW hot); the gate voltage is 3.3 V ≥ 2.5 V, no warning.
3. **The gate circuit.** 100 Ω in series and 100 kΩ from gate to source: 13 mA on the plateau and a turn-on of ≈ 462 ns, that is 0.92 % of the period; the pin supplies 120 µA on average. During reset the 100 kΩ keeps the solenoid off.
4. **The diode.** In every off time it carries 996 mA and it blocks 12 V; the switch sees ≈ 12.7 V. A Schottky, because this is PWM; leave margin in current and in voltage. The V_DS rating of the MOSFET should also be well above 12.7 V (for example 30 V).
5. **Loss and temperature.** In the worst case (1 A, duty cycle close to 100 %) the total is **91.5 mW**: conduction 55.1 mW, turn-on 21.9 mW, turn-off 14.3 mW. With θ_JA = 100 °C/W, T_j ≈ **49.1 °C**.
6. **Trace and layout.** For 1 A and a 10 °C rise **0.28 mm** is enough; draw it wider if there is room. Diode and MOSFET right at the solenoid connector, with a capacitor from 12 V to ground next to them; the solenoid current does not return through the controller’s ground.

[[calc:switch?dev=mos&load=ind&ldm=r&vs=12&vs_u=V&rl=12&rl_u=ohm&vdrv=3.3&vdrv_u=V&rds=50&rds_u=mohm&vgss=2.5&vgss_u=V&vth=1.5&vth_u=V&qg=6&qg_u=nC&vpl=2&vpl_u=V&rg=100&rg_u=ohm&idrv=20&idrv_u=mA&rpd=100k&rpd_u=ohm&fsw=20&fsw_u=kHz|Solenoid: MOSFET, gate and diode]] [[calc:mosfet?v=12&v_u=V&i=1&i_u=A&im=duty&d=100&d_u=pct&f=20&f_u=kHz&rds=50&rds_u=mohm&tc=ratio&ratio=1.5&sw=qg&vdrv=3.3&vdrv_u=V&qg=6&qg_u=nC&qgs=1.5&qgs_u=nC&qgd=2&qgd_u=nC&vpl=2&vpl_u=V&vth=1.5&vth_u=V&drive=cur&isrc=0.013&isrc_u=A&isink=0.02&isink_u=A&coss=100&coss_u=pF&qrr=0&qrr_u=nC&td=0&td_u=ns&path=ja&ja=100&ja_u=KW&ta=40&ta_u=C&tjmax=125&tjmax_u=C|Solenoid: losses and T_j]] [[calc:trace?I=1&I_u=A&dT=10&dT_u=C&L=50&L_u=mm|Trace width for 1 A]]

## Common mistakes

- Choosing a MOSFET by its V_GS(th): a part that "turns on" at 3.3 V but whose R_DS(on) is given only at 4.5 V or 10 V.
- Calculating the base resistor from I_C / h_FE: the transistor does not saturate and runs hot.
- Forgetting the diode on an inductive load, or fitting it the wrong way round; leaving the COM pin of a ULN2003A open.
- Adding a Zener to a relay without recalculating the voltage rating of the switch; never measuring the release behaviour in the real circuit.
- Using a slow rectifier diode with PWM, or not choosing the diode for the load current.
- Leaving out the gate–source resistor: the load turns on by itself while the controller is in reset.
- Choosing the switch, the supply and the traces for the running current and forgetting the starting current; returning the load current through the ground of the controller.

> [!QUIZ] You want to drive a 24 V relay that draws 100 mA from a 5 V pin with an NPN transistor (V_BE(sat) = 0.8 V). What should the base resistor be, and how much current does the pin deliver?
> With a forced β of 10, I_B = 100 mA / 10 = 10 mA and R_b = (5 − 0.8) / 10 mA = 420 Ω; rounded down in E24 that is 390 Ω and 4.2 / 390 ≈ 10.8 mA. Check in the datasheet that the pin can deliver this; if it cannot, use a small MOSFET or a ULN2003A.

> [!QUIZ] The datasheet says V_GS(th) = 1–2.5 V and R_DS(on) = 45 mΩ (at V_GS = 4.5 V). Would you use this MOSFET from a 3.3 V pin with a 3 A load?
> No. The threshold is where the channel just begins to conduct, and R_DS(on) is not guaranteed at 3.3 V. In a part whose threshold is 2.5 V the gate sees only 0.8 V more than that; if the MOSFET stays in its linear region, even 1 V across it means 1 V · 3 A = 3 W. You need a part whose R_DS(on) row is given at 2.5 V, or a gate driver.

> [!QUIZ] You fitted a diode and a 15 V Zener in series across a 12 V relay; the transistor is rated 30 V. Is that enough?
> The switch sees 12 + 15 + 0.7 = 27.7 V: only 2.3 V below its rating. The tolerances of the Zener and of the supply eat that margin; calculate with the highest supply voltage. Choose a 40 V transistor or a Zener with a lower voltage (10 V gives 12 + 10 + 0.7 = 22.7 V).

> [!QUIZ] A motor draws 1.5 A when running at 12 V; its winding resistance is 2 Ω. How much does a 40 mΩ MOSFET dissipate when the motor runs and when the shaft is blocked?
> Running: 1.5² · 0.04 = 0.09 W. With the shaft blocked the current is 12 / 2 = 6 A: 6² · 0.04 = 1.44 W, sixteen times as much; with the hot R_DS(on) it is 1.5 · 1.44 = 2.16 W. In a small package with θ_JA = 100 °C/W that makes 40 + 2.16 · 100 = 256 °C: it does not survive. A lower R_DS(on), a larger package or a current limit is needed.

> [!QUIZ] You drive a MOSFET with Q_g = 40 nC from a pin that can deliver 10 mA, with PWM at 20 kHz. How much of the period does turn-on take, and what do you do about it?
> t ≈ Q_g / I_g = 40 nC / 10 mA = 4 µs; the period is 1 / 20 kHz = 50 µs, so 8 %. Turn-off takes about as long: for a noticeable part of the period the MOSFET carries voltage and current together, and it heats up. You need a gate driver (with 1 A: 40 nC / 1 A = 40 ns), a MOSFET with less gate charge or a lower frequency.

## Checklist

- The place of the switch was chosen deliberately: low side; high side where the load has to stay connected to ground.
- For a BJT the base current is a tenth of the collector current, the base resistor is rounded down and the pin can deliver that current.
- The R_DS(on) of the MOSFET is specified at a gate voltage the drive reaches; the gate has a series resistor and a gate–source resistor.
- Every inductive load has a flyback diode the right way round; for relays the Zener solution was considered and the voltage rating of the switch is above V_supply + V_Z, with margin.
- Switch, diode, supply and traces are chosen for the starting current; with PWM the diode is a Schottky, and switching loss and T_j are calculated at the chosen frequency.
- The return path of the load current is separate from the ground of the controller; the diode and a local capacitor sit right at the switch.
`,
  },
};
