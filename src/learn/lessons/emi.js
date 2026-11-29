import { figureFrom } from '../figures.js';
import { text, rect, path, poly, arrow, wire, node, ground, twoTerm, axes, wave, dimV } from '../../ui/svg.js';

const S = {
  tr: {
    spvCap: 'Her girişim sorununun üç halkası: kaynak, yol, kurban. Yol dört türlüdür: aradaki parazitik kapasiteden akan akım (kapasitif), kaynak döngüsünün manyetik alanının komşu döngüde endüklediği gerilim (endüktif), uzaktaki kurbana dalga olarak ulaşan alan (ışıma) ve iki devrenin paylaştığı iletkenin üzerinde düşen gerilim (ortak iletken). Halkalardan biri koparsa sorun biter.',
    src: 'Kaynak',
    vic: 'Kurban',
    pCap: 'kapasitif (elektrik alan)',
    pInd: 'endüktif (manyetik alan)',
    pRad: 'ışıma (uzak alan)',
    pShared: 'ortak iletken',
    pSharedSub: 'paylaşılan dönüş yolu',
    spCap: 'Yamuk biçimli bir saat sinyalinin harmonik zarfı (iki eksen de logaritmik; 0 dB düz bölgenin seviyesidir). Zarf f1 = 1/(π·τ) köşesine kadar düzdür, f2 = 1/(π·tr) köşesine kadar 20 dB/dekad, onun üzerinde 40 dB/dekad düşer. Örnek, görev oranı %50 olan 25 MHz’lik saattir: f1 ≈ 15,9 MHz; f2, 3 ns’lik kenarda ≈ 106 MHz, 1 ns’lik kenarda ≈ 318 MHz. İnce çizgiler 1 ns kenarlı saatin tek harmonikleridir; zarf onların üst sınırıdır. 318 MHz’in üzerinde yavaş kenar 9,5 dB daha aşağıdadır.',
    s20: '−20 dB/dekad',
    s40: '−40 dB/dekad',
    gap: '9,5 dB',
    harm: 'harmonikler (tr = 1 ns)',
    cmCap: 'Diferansiyel mod akım (I_D) aynı kablonun içinde gider ve döner; alanları birbirini götürür ve kablonun tamamına takılan akım kıskacı sıfır okur. Ortak mod akım (I_C) tüm tellerde aynı yönde akar ve parazitik kapasiteler (Cp) üzerinden çevredeki topraktan döner; döngü büyüktür, alanlar toplanır ve kablo anten gibi ışır. İki telli kabloda kıskaç 2·I_C okur.',
    dm: 'Diferansiyel mod (DM)',
    cm: 'Ortak mod (CM)',
    dev: 'Cihaz',
    dmNote: 'alanlar birbirini götürür',
    cmNote: 'alanlar toplanır',
    clampDm: 'kıskaç: 0',
    clampCm: 'kıskaç: 2·I_C',
    ref: 'çevredeki toprak (masa, bina, kutu)',
  },
  en: {
    spvCap: 'The three links of every interference problem: source, path, victim. There are four kinds of path: current through the stray capacitance between the two (capacitive), the voltage that the magnetic field of the source loop induces in a neighbouring loop (inductive), a field that reaches a distant victim as a wave (radiated) and the voltage dropped across a conductor that both circuits share (shared conductor). Break any one link and the problem is gone.',
    src: 'Source',
    vic: 'Victim',
    pCap: 'capacitive (electric field)',
    pInd: 'inductive (magnetic field)',
    pRad: 'radiated (far field)',
    pShared: 'shared conductor',
    pSharedSub: 'common return path',
    spCap: 'Envelope of the harmonics of a trapezoidal clock signal (both axes logarithmic; 0 dB is the level of the flat part). The envelope is flat up to the corner f1 = 1/(π·τ), falls 20 dB/decade up to the corner f2 = 1/(π·tr) and 40 dB/decade above it. The example is a 25 MHz clock with 50 % duty cycle: f1 ≈ 15.9 MHz; f2 ≈ 106 MHz for a 3 ns edge and ≈ 318 MHz for a 1 ns edge. The thin lines are the odd harmonics of the clock with the 1 ns edge; the envelope is their upper bound. Above 318 MHz the slower edge is 9.5 dB lower.',
    s20: '−20 dB/decade',
    s40: '−40 dB/decade',
    gap: '9.5 dB',
    harm: 'harmonics (tr = 1 ns)',
    cmCap: 'Differential-mode current (I_D) goes out and back within the same cable; the fields cancel and a current clamp around the whole cable reads zero. Common-mode current (I_C) flows the same way in every wire and returns through stray capacitances (Cp) via the surrounding ground; the loop is large, the fields add and the cable radiates like an antenna. On a two-wire cable the clamp reads 2·I_C.',
    dm: 'Differential mode (DM)',
    cm: 'Common mode (CM)',
    dev: 'Device',
    dmNote: 'fields cancel',
    cmNote: 'fields add',
    clampDm: 'clamp: 0',
    clampCm: 'clamp: 2·I_C',
    ref: 'surrounding ground (table, building, case)',
  },
};

const flowArrow = (x1, y1, x2, y2) => arrow(x1, y1, x2, y2, { cls: 'flow', headCls: 'arrow flow' });
/** One decimal, written as a plain number: safe inside path data in any language. */
const r1 = (n) => Math.round(n * 10) / 10;

/** Source on the left, victim on the right, the four coupling paths between them. */
function sourcePathVictim(lang) {
  const s = S[lang] ?? S.en;
  let b = rect(14, 26, 84, 120, 'comp', ' rx="3"') + text(56, 82, s.src, { cls: 'name' }) + text(56, 100, 'dV/dt · dI/dt')
    + rect(322, 26, 84, 120, 'comp', ' rx="3"') + text(364, 90, s.vic, { cls: 'name' });
  // Capacitive: displacement current through a stray capacitance (dashed = parasitic).
  b += twoTerm('C', 98, 50, 322, 50, { dashed: true }) + flowArrow(296, 50, 320, 50) + text(210, 33, s.pCap);
  // Inductive: the flux of the source's current loop threads the victim's loop.
  b += path('M98,82H192V98H98', 'wire') + path('M322,82H228V98H322', 'wire')
    + flowArrow(118, 82, 150, 82) + flowArrow(150, 98, 118, 98)
    + path('M182,90Q210,68 238,90Q210,112 182,90', 'wave2') + text(210, 73, s.pInd);
  // Radiated: a wave travelling to a distant victim.
  const pts = [];
  for (let x = 112; x <= 300; x += 4) pts.push([x, 130 - 7 * Math.sin(((x - 112) / 47) * 2 * Math.PI)]);
  b += path('M98,130H112', 'wire') + poly(pts, 'flow') + flowArrow(300, 130, 320, 130) + text(210, 115, s.pRad);
  // Shared conductor: both returns join and flow through the same piece of conductor.
  b += wire([56, 146], [56, 172], [210, 172]) + wire([364, 146], [364, 172], [210, 172]) + node(210, 172)
    + twoTerm('L', 210, 172, 210, 216) + ground(210, 216) + flowArrow(198, 180, 198, 208)
    + text(228, 192, s.pShared, { cls: 'name', anchor: 'start' }) + text(228, 207, s.pSharedSub, { anchor: 'start' });
  return figureFrom(420, 236, s.spvCap, b);
}

/** Harmonic envelope of a 25 MHz trapezoid, 10 MHz … 1 GHz, for a 1 ns and a 3 ns edge. */
function edgeSpectrum(lang) {
  const s = S[lang] ?? S.en;
  const x0 = 46;
  const dec = 156; // px per decade
  const X = (mhz) => r1(x0 + dec * Math.log10(mhz / 10));
  const Y = (db) => r1(30 - 2.3 * db); // 0 dB = the flat part of the envelope
  const T = 40; // ns: 25 MHz, 50 % duty cycle, so τ = T / 2
  const f1 = 1000 / (Math.PI * (T / 2)); // MHz
  const f2 = (tr) => 1000 / (Math.PI * tr);
  const env = (tr, f) => -20 * Math.log10(Math.max(1, f / f1)) - 20 * Math.log10(Math.max(1, f / f2(tr)));
  const xEnd = X(1000);
  const yBase = Y(-60);
  let b = '';
  for (const d of [0, -20, -40, -60]) {
    b += path(`M${x0},${Y(d)}H${xEnd}`, 'grid-l') + text(x0 - 5, Y(d) + 4, d ? `−${-d}` : '0', { anchor: 'end' });
  }
  for (const [f, label] of [[10, '10 MHz'], [100, '100 MHz'], [1000, '1 GHz']]) {
    b += path(`M${X(f)},${Y(0)}V${yBase}`, 'grid-l') + text(X(f), yBase + 15, label);
  }
  b += axes(x0, yBase, xEnd - x0 + 6, yBase - Y(0) + 8) + text(x0 - 5, 16, 'dB', { anchor: 'end' });
  // Odd harmonics of the clock with the 1 ns edge (at 50 % duty the even ones vanish):
  // |c_n| relative to the flat level = 2/(n·π) · |sin(x)/x| with x = n·π·tr/T.
  let stems = '';
  for (let n = 1; n <= 39; n += 2) {
    const x = (n * Math.PI * 1) / T;
    const db = 20 * Math.log10((2 / (n * Math.PI)) * Math.abs(Math.sin(x) / x));
    if (db > -60) stems += `M${X(25 * n)},${yBase}V${Y(db)}`;
  }
  b += path(stems, 'dimline');
  const line = (tr) => [[x0, Y(0)], [X(f1), Y(0)], [X(f2(tr)), Y(env(tr, f2(tr)))], [xEnd, Y(env(tr, 1000))]];
  b += wave(line(3), 'wave2') + wave(line(1));
  const corner = (f, db, label) => path(`M${X(f)},20V${Y(db)}`, 'ext') + text(X(f), 14, label, { cls: 'name' });
  b += corner(f1, 0, 'f1') + corner(f2(3), env(3, f2(3)), 'f2 (3 ns)') + corner(f2(1), env(1, f2(1)), 'f2 (1 ns)');
  // Slope labels sit above the lines, clear of the corner markers.
  b += text(X(f2(3)) - 5, 39, s.s20, { anchor: 'end' }) + text(X(f2(1)) + 7, 84, s.s40, { anchor: 'start' })
    + dimV(Y(env(1, 1000)), Y(env(3, 1000)), xEnd + 8, s.gap, { cls: 'val', extFrom: xEnd });
  // Legend
  b += path('M46,202H68', 'wave') + text(73, 206, 'tr = 1 ns', { anchor: 'start' })
    + path('M140,202H162', 'wave2') + text(167, 206, 'tr = 3 ns', { anchor: 'start' })
    + path('M236,196V208M240,198V208M244,201V208', 'dimline') + text(250, 206, s.harm, { anchor: 'start' });
  return figureFrom(420, 214, s.spCap, b);
}

/** Differential-mode against common-mode current on a cable, with a current clamp around the whole cable. */
function cableModes(lang) {
  const s = S[lang] ?? S.en;
  const ends = (y) => rect(20, y, 64, 52, 'comp', ' rx="3"') + text(52, y + 30, 'PCB', { cls: 'name' })
    + rect(336, y, 64, 52, 'comp', ' rx="3"') + text(368, y + 30, s.dev, { cls: 'name' });
  // The clamp: a ring around both wires, centred on y.
  const clamp = (y) => path(`M288,${y}a8,23 0 1,0 16,0a8,23 0 1,0 -16,0Z`, 'wire hi');
  let b = text(210, 16, s.dm, { cls: 'title' }) + ends(26)
    + wire([84, 40], [336, 40]) + wire([84, 64], [336, 64])
    + flowArrow(140, 32, 188, 32) + flowArrow(188, 72, 140, 72)
    + text(194, 36, 'I_D', { anchor: 'start' }) + text(194, 76, 'I_D', { anchor: 'start' })
    + clamp(52)
    + text(150, 96, s.dmNote) + text(296, 96, s.clampDm, { cls: 'val' });
  b += text(210, 122, s.cm, { cls: 'title' }) + ends(132)
    + wire([84, 146], [336, 146]) + wire([84, 170], [336, 170])
    + flowArrow(140, 138, 188, 138) + flowArrow(140, 162, 188, 162)
    + text(194, 142, 'I_C', { anchor: 'start' }) + text(194, 166, 'I_C', { anchor: 'start' })
    + clamp(158)
    + rect(30, 222, 360, 8, 'soft')
    + twoTerm('C', 368, 184, 368, 222, { name: 'Cp', dashed: true })
    + twoTerm('C', 52, 184, 52, 222, { name: 'Cp', dashed: true, flip: true })
    + flowArrow(250, 214, 170, 214)
    + text(150, 201, s.cmNote) + text(296, 201, s.clampCm, { cls: 'val' })
    + text(210, 244, s.ref);
  return figureFrom(420, 250, s.cmCap, b);
}

export default {
  figures: { 'source-path-victim': sourcePathVictim, 'edge-spectrum': edgeSpectrum, 'cable-modes': cableModes },
  body: {
    tr: `
## Neden önemli?

**EMI** (elektromanyetik girişim) gürültünün kendisidir: bir devrenin ürettiği ve bir başkasını bozan istenmeyen enerji. **EMC** (elektromanyetik uyumluluk) ise hedeftir: ürünün çevresini bozmadan ve çevresinden bozulmadan çalışması.

Konu üç derse bölünmüştür. Önceki ders, [[lesson:grounding-emc|topraklama ve dönüş yolları]], akımın kaynağına nasıl döndüğünü anlattı. Bu ders gürültünün kendisini anlatır: onu ne üretir, spektrumu neye benzer, kurbana hangi yollardan ulaşır, bir döngü ve bir kablo ne kadar ışır, kaynak nasıl bulunur. Sınır değerler, testler ve önlemler sonraki derste, [[lesson:emc|EMC dersinde]].

## Kaynak, yol, kurban

Her girişim sorununda üç halka vardır: gürültüyü üreten bir **kaynak**, onu taşıyan bir **yol** ve ondan etkilenen bir **kurban**. Halkalardan biri koparsa sorun biter; bu yüzden her inceleme aynı üç soruyla başlar: gürültüyü ne üretiyor, hangi yoldan gidiyor, kimi bozuyor?

[[fig:source-path-victim]]

- **Kaynak** hızlı değişen bir gerilim ya da akımdır. Çoğu zaman vazgeçilemez (saat, anahtarlamalı regülatör), ama ne kadar hızlı değişeceğini siz seçersiniz.
- **Yol** dört türlüdür: ortak iletken, kapasitif kuplaj, endüktif kuplaj ve ışıma. Yerleşimin en çok etkilediği halka budur.
- **Kurban** emisyon testinde ölçüm antenidir; sahada bir radyo alıcısı, kartın içinde bir ADC girişi ya da bir reset hattıdır.

## Gürültüyü ne üretir?

Gürültüyü frekans değil, **değişim hızı** üretir: bir endüktansın üzerinde V = L · dI/dt, bir kapasitenin içinden I = C · dV/dt. Saniyede bin kez anahtarlanan ama kenarı 1 ns süren bir çıkışın her kenarı, hızlı bir saatin kenarı kadar yüksek frekans içerir; yalnızca daha seyrek gelir. Tipik kaynaklar:

- **Saatler ve veri yolları:** periyodiktirler; enerjileri tek tek harmoniklerde toplanır.
- **Anahtarlamalı regülatörler ve güç katları:** sıcak döngüde akım birkaç nanosaniyede sıfır ile yük akımı arasında atlar (dI/dt); anahtarlama düğümünde gerilim aynı sürede giriş gerilimi kadar salınır (dV/dt): 12 V’u 5 ns’de geçen bir kenar 2,4 V/ns eder ([[lesson:power-layout|güç kaynağı yerleşimi]]). Motor sürücüleri ve kapı sürme devreleri aynı türdendir.
- **Hızlı çıkışlı I/O pinleri:** sinyal yavaş olsa bile kenarı sürücü belirler; saniyede bir yanıp sönen LED’in pini en hızlı çıkış ayarında kalmış olabilir.
- **Röleler, motorlar, kontaklar:** endüktif bir yükün akımı kesilince oluşan kıvılcım geniş bantlı bir darbedir ([[lesson:esd-protection|ESD ve koruma]]).

> [!TIP] Şemadaki her net için sorun: gerilimi ve akımı ne kadar hızlı değişiyor? Cevabı "nanosaniyeler içinde" olan netler, kartın gürültü kaynaklarının listesidir.

## Bir kenarın spektrumu

Periyodik bir sinyal, temel frekansının katlarındaki **harmoniklerin** toplamıdır: periyodu T olan bir saat yalnızca 1/T, 2/T, 3/T … frekanslarında enerji taşır. Saat sinyali kabaca bir yamuktur: A genliği, T periyodu, τ darbe genişliği, tr yükselme süresi. Harmoniklerin çıkabileceği en yüksek seviyeyi çizen **zarf** iki köşeyle bellidir (C. R. Paul, Introduction to Electromagnetic Compatibility): f1 = 1/(π·τ) köşesine kadar düzdür, oradan f2 = 1/(π·tr) köşesine kadar 20 dB/dekad, onun üzerinde 40 dB/dekad düşer.

[[fig:edge-spectrum]]

Örnek: görev oranı (duty cycle) %50 olan 25 MHz’lik bir saat (T = 40 ns, τ = 20 ns). İlk köşe f1 = 1/(π · 20 ns) ≈ 15,9 MHz’tir, saat frekansının yaklaşık 0,64 katı: temel frekansın bile altında kalır ve harmonikler en baştan 20 dB/dekad düşer. İkinci köşeyi yalnızca kenar belirler: tr = 1 ns ise f2 ≈ **318 MHz**, tr = 3 ns ise f2 ≈ **106 MHz**. 106 MHz’in altında iki zarf aynıdır; 318 MHz’in üzerinde yavaş kenarınki 20·log10(3) ≈ **9,5 dB** daha aşağıdadır. Yüksek frekanstaki enerjiyi saat frekansı değil, **yükselme süresi** belirler.

Sinyal hesaplayıcısı aynı kenar için bant genişliğini 0,35/tr, diz frekansını 0,5/tr olarak verir (1 ns için 350 MHz ve 500 MHz): aynı fikrin başka tanımlarıdır.

[[calc:signal?tr=1&tr_u=ns|1 ns kenar]] [[calc:signal?tr=3&tr_u=ns|3 ns kenar]]

**Çift harmonikler.** Görev oranı tam %50 ise τ = T/2 olur ve çift harmonikler (50, 100, 150 MHz …) yok olur; %50’den sapıldığı anda geri gelirler. Gerçek saatler tam simetrik olmadığı için ölçümde onları da görürsünüz.

Kaynağı yumuşatmanın üç yolu vardır; hangisinin ne zaman seçileceği [[lesson:emc|EMC dersinde]]:

- **Daha yavaş kenar:** çıkış hızı (slew rate) ayarını düşürmek f2’yi aşağı çeker.
- **Seri direnç:** sürücünün dibindeki 22–33 Ω kenarı yavaşlatır.
- **Yayılı spektrum:** harmoniği yok etmez, bir banda yayar.

### Yayılı spektrum (spread spectrum)

Yayılı spektrum saati (SSC), saat frekansını küçük bir aralıkta (ör. %0,5) ve düşük bir hızda (30 kHz civarı) sürekli kaydırır. Toplam enerji aynı kalır, ama her harmonik tek bir çizgi olmaktan çıkıp bir banda yayılır; bant harmonikle genişler: 125 MHz’teki 5. harmonik 0,005 · 125 MHz ≈ 0,63 MHz’e, 875 MHz’teki 35. harmonik yaklaşık 4,4 MHz’e. EMC alıcısı 30 MHz–1 GHz arasında 120 kHz’lik bir pencereyle ölçtüğü için okunan tepe iner; kazanç yüksek harmoniklerde birkaç dB’den 10 dB’in üzerine çıkabilir.

> [!WARN] Yayılı spektrum ölçülen tepeyi düşürür, yayılan enerjiyi değil: geniş bantlı bir kurban (örneğin karttaki bir ADC girişi) aynı gürültüyü görür; döngüler ve kablolar da yerinde durur.

## Dört kuplaj yolu

Gürültü kaynaktan kurbana dört yoldan gider; çoğu sorunda biri baskındır.

1. **Ortak iletken.** İki devre aynı iletken parçasını, çoğu zaman bir dönüş yolunu paylaşır; birinin akımının o parçada düşürdüğü gerilimi diğeri kendi sinyalinin içinde görür. Düşük frekansta parçanın direnci (V = I · R), hızlı kenarlarda endüktansı belirler: V = L · dI/dt. 10 nH’lik ortak bir dönüş parçasında 10 ns’de 1 A değişen akım **1 V** üretir. En çok, referansı o parçadan geçen küçük analog sinyaller etkilenir.
2. **Kapasitif (elektrik alan) kuplaj.** Gerilimi hızla değişen bir iletken, komşusuyla arasındaki parazitik kapasiteden kurbana akım basar: I = C · dV/dt. 5 ns’de 12 V değişen bir düğüm 1 pF üzerinden **2,4 mA** basar. Düşük empedanslı bir düğüm bu akımı yutar: 2,4 mA · 50 Ω = 0,12 V. Yüksek empedanslı bir düğümde akımın gidecek yeri yoktur; düğüm, kendi toprak kapasitesiyle oluşan bölücü kadar sıçrar: toprağa 10 pF’ı varsa 12 V · 1 pF / (1 pF + 10 pF) ≈ 1,1 V. Kurbanları **yüksek empedanslı** düğümlerdir: geri besleme bölücüsü, kristal pinleri, sensör girişleri.
3. **Endüktif (manyetik alan) kuplaj.** Akımı hızla değişen bir döngünün manyetik alanı komşu bir döngünün içinden geçer ve orada gerilim endükler: V = M · dI/dt; M karşılıklı endüktanstır. 1 nH ve 10 ns’de 1 A ile **0,1 V** eder. Bu gerilim kurbanın döngüsüne **seri** girer; empedansı düşürmek onu küçültmez. **Düşük empedanslı** devrelerde baskın yol budur; kurbanları alanı büyük döngülerdir: dönüşünden uzak giden bir sensör hattı, akım ölçüm izleri.
4. **Işıma.** Kurban uzaktaysa alan bir dalga olarak yol alır: kaynak tarafındaki döngü ya da kablo verici anten, kurban tarafındaki alıcı antendir.

### Yakın alan ve uzak alan

Kaynağın hemen yanında iki alan ayrı davranır: yüksek dV/dt’li bir düğümün çevresinde elektrik alan, yüksek dI/dt’li bir döngünün çevresinde manyetik alan baskındır; kapasitif ve endüktif kuplaj bu bölgenin, **yakın alanın** olaylarıdır. Uzaklaştıkça iki alan birlikte yayılan bir dalgaya dönüşür: **uzak alan**. Geçiş kabaca λ/(2π) uzaklıktadır: 100 MHz’te λ = 3 m, λ/(2π) ≈ **0,48 m**.

Kart üzerinde mesafeler milimetreyle ölçülür; 1 GHz’te bile sınır 0,3 m / (2π) ≈ 4,8 cm’dir. Komşu izler arasındaki her şey yakın alan kuplajıdır ve adı **karışmadır** (crosstalk): [[lesson:signal-integrity|sinyal bütünlüğü]] dersi ve [[calc:crosstalk|karışma hesaplayıcısı]] onu ele alır. 3 m’deki ölçüm anteni ise uzak alandadır (30 MHz’te λ/(2π) ≈ 1,6 m): orada ölçülen ışımadır.

## Diferansiyel mod ve ortak mod

Bir kablodaki ya da iz çiftindeki akım iki bileşene ayrılır.

[[fig:cable-modes]]

- **Diferansiyel mod (DM)** akım işin kendisidir: bir iletkenden gider, yanındakinden döner. İki akım eşit ve zıt olduğu için alanları büyük ölçüde birbirini götürür; geriye aralarındaki küçük döngünün ışıması kalır.
- **Ortak mod (CM)** akım tüm iletkenlerde aynı yönde akar ve dönüşünü kablonun dışından, parazitik kapasiteler ve çevredeki toprak üzerinden yapar. Şemada yoktur; kimse onu istememiştir. Döngüsü metrelerle ölçülür ve iletkenlerin alanları toplanır.

Akım kıskacı kablonun **tamamına** takıldığında giden ve dönen diferansiyel mod akımlar kıskacın içinde birbirini götürür; kıskaç yalnızca ortak mod akımı gösterir. İki telli bir kabloda tel başına I_C akıyorsa 2·I_C okur.

## Döngü ne kadar ışır?

Diferansiyel mod akımın anteni döngüdür: sinyal izi ile altındaki dönüş yolu, dekuplaj kondansatörü ile entegresi, regülatörün sıcak döngüsü. Dalga boyuna göre küçük bir döngünün uzak alanda, boş uzayda ürettiği en büyük alan şiddeti (C. R. Paul):

\`\`\`
E = 1,316·10⁻¹⁴ · I · f² · A / d      (V/m; A, Hz, m², m)
\`\`\`

Alan; akımla, döngü alanıyla ve **frekansın karesiyle** büyür. Zemini iletken olan bir test sahasında zeminden yansıyan dalga doğrudan gelenle toplanır; okunan alan iki katına kadar çıkabilir.

Örnek: 1 cm²’lik bir döngüde 100 MHz’te 20 mA, 3 m uzaktan. E = 1,316·10⁻¹⁴ · 0,02 · (10⁸)² · 10⁻⁴ / 3 ≈ 87,7 µV/m; zemin yansımasıyla **175,5 µV/m** (44,9 dBµV/m). Ölçü olarak FCC Part 15 Sınıf B’nin 3 m’deki sınırı bu frekansta 150 µV/m’dir (43,5 dBµV/m): bu tek döngü sınırın **1,4 dB** üzerindedir.

[[calc:emc?mode=rad&rxs=loop&rf=100&rf_u=MHz&rid=20&rid_u=mA&ra=1&ra_u=cm2&rxd=3&rg=yes&rlim=fccb|Döngü: 1 cm², 20 mA, 100 MHz]]

- **Alanı ya da akımı yarıya indirmek 6 dB kazandırır** (20·log10(2) ≈ 6 dB). Düzlemin 0,2 mm üzerindeki 100 mm’lik izin döngü alanı 100 mm · 0,2 mm = 0,2 cm²’dir; iz bir yarığın çevresinden 10 mm × 20 mm dolanırsa buna 2 cm² eklenir: döngü on kat kadar büyür, ışıma yaklaşık 20 dB artar.
- **Frekans iki katına çıkarsa alan dört katına çıkar** (12 dB). Saat harmoniklerinde akım frekansla azalır; akım yukarıdaki zarfı izliyorsa ışıma f2 = 1/(π·tr) köşesine kadar artar (−20 + 40 = +20 dB/dekad), üzerinde düzleşir (−40 + 40 = 0).

## Kablo ne kadar ışır?

Ortak mod akımın anteni kablonun kendisidir. Dalga boyuna göre kısa bir kablonun uzak alanda, boş uzayda ürettiği en büyük alan şiddeti (C. R. Paul):

\`\`\`
E = 1,257·10⁻⁶ · I_C · f · L / d      (V/m; A, Hz, m, m)
\`\`\`

I_C iki telli bir kablonun tel başına ortak mod akımı, L kablonun uzunluğudur. Alan burada frekansın karesiyle değil kendisiyle büyür; buna karşılık anten bir santimetrekarelik döngü değil, bir metrelik teldir.

Örnek: 1 m’lik bir kabloda akım kıskacı 50 MHz’te 5 µA okuyor (tel başına 2,5 µA), ölçüm 3 m’den. E = 1,257·10⁻⁶ · 2,5·10⁻⁶ · 5·10⁷ · 1 / 3 ≈ 52,4 µV/m; zemin yansımasıyla **104,7 µV/m** (40,4 dBµV/m). Sınıf B sınırı bu frekansta 100 µV/m’dir (40 dBµV/m): **0,4 dB** üzerinde; sınırı tutturan en büyük kıskaç okuması yaklaşık **4,8 µA**’dir. Yayımlanmış bir sağlama aynı büyüklüğü verir: 30 MHz’te 1 m’lik kabloda I_C = 8 µA, 3 m’de 100 µV/m eder (B. Adamczyk, In Compliance Magazine, 2020).

[[calc:emc?mode=rad&rxs=cable&rf=50&rf_u=MHz&ric=5&ric_u=uA&rxl=1&rxl_u=m&rxd=3&rg=yes&rlim=fccb|Kablo: 1 m, 5 µA, 50 MHz]]

İki örneği yan yana koyun: döngüdeki **20 mA** ile kablodaki **5 µA** aynı sınırın hemen üzerindedir. Bir santimetrekarelik döngüdeki miliamperler ile kablodaki mikroamperler aşağı yukarı aynı ışır; akımlar arasında yaklaşık **4000 kat** vardır. 30–300 MHz bölgesindeki emisyon sorunlarının çoğu bu yüzden karttan değil, karta bağlı kablolardan çıkar.

> [!WARN] İki formül de yalnızca dalga boyuna göre kısa yapılar ve uzak alan için geçerlidir. 1 m’lik kablo 75 MHz’te λ/4 eder; bunun üzerinde artık kısa değildir ve tahmin daha yüksek frekanslara uzatılamaz. Sonuç ölçümün yerini tutmaz; büyüklük mertebesini söyler.

[[calc:signal?er=1&f=75&f_u=MHz|75 MHz’te havada dalga boyu ve λ/4]]

## Ortak mod akım nereden gelir?

Ortak mod akımı kimse tasarlamaz; kartın kusurları üretir. Hepsinde, kablonun bütün iletkenlerini birlikte çevreye göre süren küçük bir gürültü gerilimi vardır; anten bir metrelik kablo olduğu için mikroamperleri akıtacak kadarı yeter.

- **İki konnektör arasındaki toprak gerilimi.** Dönüş akımları toprak düzleminin endüktansında gerilim düşürür (ortak iletken yolu). Konnektörler kartın iki ucundaysa bu gerilim iki kablonun arasına düşer ve onları bir dipolün iki kolu gibi sürer.
- **Konnektörün altındaki ya da yanındaki yarık.** Dönüş akımı yarığın çevresinden dolanır, iki yakası arasında gerilim oluşur ve kablonun toprağı bu gerilimle sürülür ([[lesson:grounding-emc|dönüş yolları ve yarıklar]]).
- **Gürültülü bir izin I/O hattına kuplajı.** Saat ya da anahtarlama düğümü, konnektöre giden bir hattın yanından geçer; hatta kapasitif ve endüktif kuplajla gürültü biner ve hat onu kablodan dışarı taşır. LED, buton, UART gibi "yavaş" hatlar emisyon testinde bu yüzden karşınıza çıkar.
- **Güç katından çevreye kapasite.** Anahtarlama düğümünün bakırı ile soğutucu ya da kutu arasındaki kapasiteden I = C · dV/dt akar; dönüş yolu kablolardır.
- **Diferansiyel çiftin asimetrisi.** İki sinyal tam eşit ve zıt değilse (uzunluk farkı, farklı yükselme ve düşme süresi) artan kısım ortak moddur ve kablo boyunca gider ([[lesson:highspeed-routing|hızlı arayüzlerin yönlendirilmesi]]).

Bunlar mekanizmalardır; çareleri (konnektör yerleşimi, filtre, ortak mod bobini, ekran bağlantısı) [[lesson:emc|EMC dersinde]].

## Aynı fizik tersinden: kurban tarafı

Antenler iki yönlü çalışır: iyi ışıyan bir yapı aynı ölçüde iyi toplar. Alanı büyük bir **döngü**, içinden geçen dış manyetik alanı gerilime çevirir. Uzun bir **kablo**, yakındaki bir telsizin ya da telefonun alanından ortak mod akım toplar ve karta taşır. **Yüksek empedanslı bir düğüm**, yanındaki hızlı kenarı kapasitif olarak alır.

Sayısal bir giriş, eşiğine ulaşmayan gürültüyü yok sayar; analog bir giriş gördüğü her şeyi ölçer ve yükseltir. Emisyonu azaltan hemen her şey (küçük döngü, sessiz kablo, kısa tutulan yüksek empedanslı düğüm) bağışıklığı da artırır; ürünün dış bozuculara karşı nasıl sınandığı ve korunduğu [[lesson:emc|EMC dersinin]] bağışıklık bölümündedir.

## Kaynağı bulmak

Spektrum analizörünün ekranı kaynağın kimliğini iki ipucuyla verir:

- **Dar bant mı, geniş bant mı?** Tek tek duran keskin çizgiler periyodik bir kaynaktır: saat, anahtarlama frekansı. Tabanı geniş bir bölgede kaldıran çizgisiz bir tümsek, periyodik olmayan bir kaynaktır: rastgele veri, kıvılcım, fırçalı motor.
- **Çizgilerin aralığı kaynağın adıdır.** Harmonikler n/T’de durduğu için komşu çizgiler arasındaki fark temel frekanstır: 25 MHz’in katlarındaki çizgiler 25 MHz’lik saattir, 400 kHz arayla dizilenler 400 kHz’te anahtarlanan dönüştürücüdür.

Kaynağın adı konduktan sonra sıra yola gelir:

1. **Akım kıskacı** ile kabloları tek tek ölçün. Ölçünüz yukarıdaki örnektir: 1 m’lik kabloda 50 MHz’te 5 µA sınırdadır. Sorunlu frekansta mikroamperler görüyorsanız anten o kablodur.
2. **H-alan probu** (küçük halka) manyetik alanı, yani akım döngülerini bulur: sıcak döngü, saat izi ve dönüşü. Halkanın düzlemi akımı taşıyan izle aynı doğrultudayken en yüksek, ona dik çevrilince en düşük okur; böylece akımın yönünü bulursunuz.
3. **E-alan probu** (kısa çubuk) elektrik alanı, yani dV/dt’si yüksek bakırı bulur: anahtarlama düğümü, soğutucu, hiçbir yere bağlanmamış bakır adası.
4. Gürültüyü kaynaktan konnektöre doğru izleyin: kabloya hangi mekanizmayla biniyor? Sonra **tek bir şeyi** değiştirin ve yeniden ölçün.

> [!NOTE] Yakın alan probunun okuması mutlak değildir ve uzak alandaki sonuca çevrilemez. En yüksek okunan nokta çoğu zaman en çok ışıyan yer değildir: prob anahtarlama düğümünde tavan yapar, ama testte kalan çoğu zaman o gürültüyü dışarı taşıyan kablodur.

## Sık yapılan hatalar

- "Saatim yalnızca 8 MHz" diye rahatlamak: spektrumun nereye uzandığını yükselme süresi belirler.
- Yalnızca kaynağa ya da kurbana bakmak; yolu sormamak.
- Şemada görünmediği için ortak mod akımı yok saymak: miliamperlik sinyal akımını hesaplayıp mikroamperlik kablo akımını ölçmemek.
- Akım kıskacını tek bir tele takıp okunan sinyal akımını ortak mod sanmak.
- LED, buton, UART gibi yavaş hatları zararsız sayıp saatlerin yanından konnektöre götürmek.
- Kuplaj türünü ayırt etmeden çare aramak: kapasitif kuplaja döngü küçültmek, endüktif kuplaja empedans düşürmek yaramaz.
- Yayılı spektrumun enerjiyi azalttığını sanmak; kablo formülünü λ/4’ün üzerindeki frekanslara uzatmak.

> [!QUIZ] 25 MHz’lik saatin kenarını 1 ns’den 3 ns’ye yavaşlattınız. 75, 225 ve 525 MHz’teki harmoniklerin zarfı ne kadar değişir?
> Köşe f2, 318 MHz’ten 106 MHz’e iner. 75 MHz iki köşenin de altındadır: değişmez. 225 MHz ikisinin arasındadır: fark 20·log10(225/106) ≈ 6,5 dB. 525 MHz ikisinin de üzerindedir: fark en büyük değerindedir, 20·log10(3) ≈ 9,5 dB.

> [!QUIZ] Bir buck dönüştürücünün anahtarlama düğümü (12 V, 5 ns) iki hatta 1 pF ile kuple oluyor: 50 Ω’luk bir saat hattı ve toprağa 10 pF’ı olan, yüksek dirençli bir geri besleme düğümü. Hangisi daha çok bozulur?
> Geri besleme düğümü. Kapasiteden I = 1 pF · 12 V / 5 ns = 2,4 mA akar; 50 Ω’luk hat onu yutar: 2,4 mA · 50 Ω = 0,12 V. Geri besleme düğümü ise kapasitif bölücü kadar sıçrar: 12 V · 1/(1 + 10) ≈ 1,1 V, yaklaşık dokuz kat. Üstelik regülatör çıkışını bu düğüme bakarak ayarlar.

> [!QUIZ] Aynı kartta 50 MHz’te iki aday var: 20 mA taşıyan 1 cm²’lik bir döngü ve akım kıskacının 15 µA okuduğu 1 m’lik bir kablo. Önce hangisiyle uğraşırsınız?
> Kabloyla. Döngü 100 MHz’te 175,5 µV/m veriyordu; alan f² ile değiştiği için 50 MHz’te dörtte biri, yaklaşık 44 µV/m kalır: 100 µV/m’lik sınırın 7 dB kadar altında. Kabloda 5 µA 104,7 µV/m ediyordu; 15 µA bunun üç katı, yaklaşık 314 µV/m’dir: sınırın 9,9 dB üzerinde, döngüden 17 dB güçlü. Kıskaç okuması 4,8 µA’in altına inmelidir.

> [!QUIZ] 25 MHz’lik saatte %0,5’lik yayılı spektrumu açtınız. 75 MHz’teki 3. harmonik mi, 875 MHz’teki 35. harmonik mi daha çok düşer? Karttaki ADC daha az gürültü görür mü?
> 35. harmonik: yayılma harmonikle büyür, 75 MHz’te 0,005 · 75 MHz ≈ 0,38 MHz, 875 MHz’te yaklaşık 4,4 MHz. Alıcının 120 kHz’lik penceresi ilkinde bandın kabaca üçte birini, ikincisinde %3’ünü görür. Toplam enerji aynıdır: ADC gibi geniş bantlı bir kurban için hiçbir şey değişmez.

> [!QUIZ] Spektrumda 96, 144 ve 240 MHz’te keskin çizgiler var. Kartta 25 MHz’lik işlemci saati, 48 MHz’lik USB saati ve 400 kHz’te anahtarlanan bir buck bulunuyor. Kaynak hangisi, sonraki ölçümünüz ne olur?
> 48 MHz’lik saat: 96 = 2 · 48, 144 = 3 · 48, 240 = 5 · 48. Hiçbiri 25 MHz’in katı değildir; kaynak buck olsaydı çizgiler 400 kHz arayla sık bir tarak gibi dizilirdi. 2. harmonik, görev oranının tam %50 olmadığını söyler. Sonraki adım yoldur: akım kıskacıyla bu frekansları hangi kablonun taşıdığına bakın.

## Kontrol listesi

- Gürültü kaynakları listelendi: her saat, anahtarlama düğümü ve hızlı sürücü için frekans ve yükselme süresi biliniyor.
- Her kaynağın f2 = 1/(π·tr) köşesi hesaplandı; hiçbir kenar gerektiğinden hızlı değil.
- Yüksek empedanslı düğümler ve büyük döngüler için en yakın kaynak ve olası kuplaj yolu sorgulandı.
- Hızlı akım taşıyan döngülerin alanı tahmin edildi ve döngü formülüyle kabaca kontrol edildi.
- Karttan çıkan her kablo için ortak mod akımı neyin sürebileceği soruldu: konnektörler arası toprak gerilimi, yarık, komşu gürültülü iz, çift asimetrisi.
- Prototipte kablolardaki ortak mod akım kıskaçla ölçüldü; spektrumdaki her çizgi bir kaynağa bağlandı.
`,
    en: `
## Why it matters

**EMI** (electromagnetic interference) is the noise itself: unwanted energy that one circuit produces and another one suffers from. **EMC** (electromagnetic compatibility) is the goal: a product that works without disturbing its surroundings and without being disturbed by them.

The subject is split over three lessons. The previous one, [[lesson:grounding-emc|grounding and return paths]], showed how a current gets back to its source. This lesson is about the noise itself: what produces it, what its spectrum looks like, by which paths it reaches a victim, how much a loop and a cable radiate, and how to find a source. Limits, tests and countermeasures follow in the next one, the [[lesson:emc|EMC lesson]].

## Source, path, victim

Every interference problem has three links: a **source** that produces the noise, a **path** that carries it and a **victim** that suffers from it. Break any one link and the problem is gone; that is why every investigation starts with the same three questions: what produces the noise, which way does it go, whom does it disturb?

[[fig:source-path-victim]]

- **The source** is a voltage or a current that changes quickly. Usually you cannot do without it (a clock, a switching regulator), but how fast it changes is your choice.
- **The path** comes in four kinds: a shared conductor, capacitive coupling, inductive coupling and radiation. This is the link that layout influences most.
- **The victim** is the measuring antenna in an emissions test; in the field it is a radio receiver, and inside the board an ADC input or a reset line.

## What produces noise?

Noise comes from the **rate of change**, not from the frequency: V = L · dI/dt across an inductance, I = C · dV/dt through a capacitance. An output that switches a thousand times a second but with a 1 ns edge contains, in every edge, the same high frequencies as the edge of a fast clock; they just arrive less often. Typical sources:

- **Clocks and buses:** they are periodic, so their energy sits in discrete harmonics.
- **Switching regulators and power stages:** in the hot loop the current jumps between zero and the load current within a few nanoseconds (dI/dt); at the switch node the voltage swings by the input voltage in the same time (dV/dt): 12 V in 5 ns is 2.4 V/ns ([[lesson:power-layout|power supply layout]]). Motor drivers and gate-drive circuits are of the same kind.
- **I/O pins with fast outputs:** even when the signal is slow, the driver sets the edge; the pin that blinks an LED once a second may still be at its fastest output setting.
- **Relays, motors, contacts:** the spark that appears when the current of an inductive load is interrupted is a broadband pulse ([[lesson:esd-protection|ESD and protection]]).

> [!TIP] Ask of every net in the schematic: how fast do its voltage and its current change? The nets where the answer is "within nanoseconds" are the list of noise sources of your board.

## The spectrum of an edge

A periodic signal is the sum of **harmonics** at multiples of its fundamental frequency: a clock with period T carries energy only at 1/T, 2/T, 3/T … A clock signal is roughly a trapezoid: amplitude A, period T, pulse width τ, rise time tr. The **envelope** that marks the highest level its harmonics can reach is defined by two corners (C. R. Paul, Introduction to Electromagnetic Compatibility): it is flat up to f1 = 1/(π·τ), falls 20 dB/decade from there to f2 = 1/(π·tr) and 40 dB/decade above that.

[[fig:edge-spectrum]]

Example: a 25 MHz clock with 50 % duty cycle (T = 40 ns, τ = 20 ns). The first corner is f1 = 1/(π · 20 ns) ≈ 15.9 MHz, about 0.64 times the clock frequency: it lies below even the fundamental, so the harmonics fall 20 dB/decade from the start. The second corner is set by the edge alone: f2 ≈ **318 MHz** for tr = 1 ns and f2 ≈ **106 MHz** for tr = 3 ns. Below 106 MHz the two envelopes are the same; above 318 MHz that of the slower edge is 20·log10(3) ≈ **9.5 dB** lower. The energy at high frequency is set by the **rise time**, not by the clock frequency.

For the same edge the signal calculator gives the bandwidth as 0.35/tr and the knee frequency as 0.5/tr (350 MHz and 500 MHz for 1 ns): other definitions of the same idea.

[[calc:signal?tr=1&tr_u=ns|1 ns edge]] [[calc:signal?tr=3&tr_u=ns|3 ns edge]]

**Even harmonics.** At a duty cycle of exactly 50 %, τ = T/2 and the even harmonics (50, 100, 150 MHz …) vanish; as soon as the duty cycle departs from 50 % they come back. Real clocks are never perfectly symmetric, so you will see them in a measurement too.

There are three ways to soften the source; when to choose which is in the [[lesson:emc|EMC lesson]]:

- **A slower edge:** a lower output-speed (slew-rate) setting moves f2 down.
- **A series resistor:** 22–33 Ω right at the driver slows the edge.
- **Spread spectrum:** it does not remove a harmonic, it spreads it over a band.

### Spread spectrum

A spread-spectrum clock (SSC) keeps shifting the clock frequency over a small range (e.g. 0.5 %) at a low rate (around 30 kHz). The total energy stays the same, but each harmonic stops being a single line and is spread over a band that widens with the harmonic number: the 5th harmonic at 125 MHz over 0.005 · 125 MHz ≈ 0.63 MHz, the 35th at 875 MHz over about 4.4 MHz. Because the EMC receiver measures through a 120 kHz window between 30 MHz and 1 GHz, the peak reading drops; at high harmonics the gain can go from a few dB to more than 10 dB.

> [!WARN] Spread spectrum lowers the measured peak, not the radiated energy: a broadband victim (an ADC input on the board, for example) sees the same noise, and the loops and cables stay where they are.

## The four coupling paths

Noise travels from source to victim along four paths; in most problems one of them dominates.

1. **A shared conductor.** Two circuits share the same piece of conductor, usually a return path; the voltage that the current of one drops across that piece appears inside the signal of the other. At low frequency the resistance of the piece decides (V = I · R), with fast edges its inductance: V = L · dI/dt. A current that changes by 1 A in 10 ns in a shared 10 nH piece of return produces **1 V**. Small analog signals whose reference runs through that piece suffer most.
2. **Capacitive (electric-field) coupling.** A conductor whose voltage changes quickly pushes a current into the victim through the stray capacitance between them: I = C · dV/dt. A node that changes by 12 V in 5 ns pushes **2.4 mA** through 1 pF. A low-impedance node swallows this current: 2.4 mA · 50 Ω = 0.12 V. At a high-impedance node the current has nowhere to go; the node jumps as far as the divider with its own capacitance to ground allows: with 10 pF to ground, 12 V · 1 pF / (1 pF + 10 pF) ≈ 1.1 V. Its victims are **high-impedance** nodes: a feedback divider, crystal pins, sensor inputs.
3. **Inductive (magnetic-field) coupling.** The magnetic field of a loop whose current changes quickly passes through a neighbouring loop and induces a voltage there: V = M · dI/dt, where M is the mutual inductance. 1 nH with 1 A in 10 ns gives **0.1 V**. This voltage appears **in series** with the victim’s loop; lowering the impedance does not reduce it. In **low-impedance** circuits this is the dominant path; its victims are loops with a large area: a sensor line routed away from its return, current-sense traces.
4. **Radiation.** When the victim is far away the field travels as a wave: the loop or cable on the source side is the transmitting antenna, the one on the victim side the receiving antenna.

### Near field and far field

Right next to a source the two fields behave separately: around a node with high dV/dt the electric field dominates, around a loop with high dI/dt the magnetic field; capacitive and inductive coupling belong to this region, the **near field**. Farther away the two fields travel together as a wave: the **far field**. The transition is at a distance of roughly λ/(2π): at 100 MHz λ = 3 m and λ/(2π) ≈ **0.48 m**.

On a board distances are measured in millimetres; even at 1 GHz the boundary is 0.3 m / (2π) ≈ 4.8 cm away. Everything between neighbouring traces is near-field coupling, and its name is **crosstalk**: the [[lesson:signal-integrity|signal integrity]] lesson and the [[calc:crosstalk|crosstalk calculator]] deal with it. The measuring antenna at 3 m, on the other hand, is in the far field (at 30 MHz λ/(2π) ≈ 1.6 m): what it measures is radiation.

## Differential mode and common mode

The current on a cable, or on a pair of traces, splits into two components.

[[fig:cable-modes]]

- **Differential-mode (DM)** current is the signal doing its job: out on one conductor, back on the one next to it. The two currents are equal and opposite, so their fields largely cancel; what remains is the radiation of the small loop between them.
- **Common-mode (CM)** current flows the same way on all conductors and returns outside the cable, through stray capacitances and the surrounding ground. It is not in the schematic; nobody asked for it. Its loop is measured in metres, and the fields of the conductors add.

With a current clamp closed around the **whole** cable, the outgoing and returning differential-mode currents cancel inside the clamp; it shows the common-mode current only. If each wire of a two-wire cable carries I_C, it reads 2·I_C.

## How much does a loop radiate?

The antenna of the differential-mode current is a loop: a signal trace and the return path under it, a decoupling capacitor and its IC, the hot loop of a regulator. The maximum field strength that a loop small against the wavelength produces in the far field, in free space (C. R. Paul):

\`\`\`
E = 1.316·10⁻¹⁴ · I · f² · A / d      (V/m; A, Hz, m², m)
\`\`\`

The field grows with the current, with the loop area and with the **square of the frequency**. On a test site with a conducting floor the wave reflected from the floor adds to the direct one; the reading can be up to twice as high.

Example: 20 mA at 100 MHz in a loop of 1 cm², seen from 3 m. E = 1.316·10⁻¹⁴ · 0.02 · (10⁸)² · 10⁻⁴ / 3 ≈ 87.7 µV/m; with the floor reflection **175.5 µV/m** (44.9 dBµV/m). As a yardstick, the FCC Part 15 Class B limit at 3 m is 150 µV/m at this frequency (43.5 dBµV/m): this one loop is **1.4 dB** over the limit.

[[calc:emc?mode=rad&rxs=loop&rf=100&rf_u=MHz&rid=20&rid_u=mA&ra=1&ra_u=cm2&rxd=3&rg=yes&rlim=fccb|Loop: 1 cm², 20 mA, 100 MHz]]

- **Halving the area or the current gains 6 dB** (20·log10(2) ≈ 6 dB). A 100 mm trace 0.2 mm above its plane encloses 100 mm · 0.2 mm = 0.2 cm²; if it has to detour 10 mm × 20 mm around a split, that adds 2 cm²: the loop is about ten times larger and radiates about 20 dB more.
- **Twice the frequency gives four times the field** (12 dB). In clock harmonics the current falls with frequency; if it follows the envelope above, the radiation rises up to the corner f2 = 1/(π·tr) (−20 + 40 = +20 dB/decade) and is flat above it (−40 + 40 = 0).

## How much does a cable radiate?

The antenna of the common-mode current is the cable itself. The maximum field strength that a cable short against the wavelength produces in the far field, in free space (C. R. Paul):

\`\`\`
E = 1.257·10⁻⁶ · I_C · f · L / d      (V/m; A, Hz, m, m)
\`\`\`

I_C is the common-mode current per conductor of a two-wire cable and L the length of the cable. Here the field grows with the frequency, not with its square; in exchange the antenna is not a square centimetre of loop but a metre of wire.

Example: on a 1 m cable the current clamp reads 5 µA at 50 MHz (2.5 µA per conductor), measured from 3 m. E = 1.257·10⁻⁶ · 2.5·10⁻⁶ · 5·10⁷ · 1 / 3 ≈ 52.4 µV/m; with the floor reflection **104.7 µV/m** (40.4 dBµV/m). The Class B limit is 100 µV/m at this frequency (40 dBµV/m): **0.4 dB** over; the largest clamp reading that still passes is about **4.8 µA**. A published check gives the same order: I_C = 8 µA on a 1 m cable at 30 MHz makes 100 µV/m at 3 m (B. Adamczyk, In Compliance Magazine, 2020).

[[calc:emc?mode=rad&rxs=cable&rf=50&rf_u=MHz&ric=5&ric_u=uA&rxl=1&rxl_u=m&rxd=3&rg=yes&rlim=fccb|Cable: 1 m, 5 µA, 50 MHz]]

Put the two examples side by side: **20 mA** in the loop and **5 µA** on the cable are both just over the same limit. Milliamps in a square centimetre of loop and microamps on a cable radiate about the same; the currents differ by a factor of about **4000**. That is why most emission problems in the 30–300 MHz range come not from the board but from the cables attached to it.

> [!WARN] Both formulas hold only for structures that are short against the wavelength, and in the far field. A 1 m cable is λ/4 at 75 MHz; above that it is no longer short and the estimate must not be extended to higher frequencies. The result does not replace a measurement; it gives the order of magnitude.

[[calc:signal?er=1&f=75&f_u=MHz|Wavelength and λ/4 in air at 75 MHz]]

## Where does common-mode current come from?

Nobody designs a common-mode current; the imperfections of the board produce it. In every case a small noise voltage drives all conductors of a cable together against the surroundings; with a metre of cable as the antenna, enough to push microamps is enough.

- **Ground voltage between two connectors.** Return currents drop a voltage across the inductance of the ground plane (the shared-conductor path). With connectors at opposite ends of the board this voltage appears between the two cables and drives them like the two arms of a dipole.
- **A split under or next to a connector.** The return current detours around the split, a voltage appears across it and the ground of the cable is driven by that voltage ([[lesson:grounding-emc|return paths and splits]]).
- **A noisy trace coupling onto an I/O line.** A clock or the switch node passes a line that goes to a connector; capacitive and inductive coupling put noise on that line, and the line carries it out along the cable. This is why "slow" lines such as LEDs, buttons and UARTs show up in the emissions test.
- **Capacitance from the power stage to the surroundings.** I = C · dV/dt flows through the capacitance between the switch-node copper and a heatsink or the enclosure; the cables are its return path.
- **Asymmetry of a differential pair.** If the two signals are not exactly equal and opposite (a length mismatch, different rise and fall times), what is left over is common mode and travels along the cable ([[lesson:highspeed-routing|routing high-speed interfaces]]).

These are the mechanisms; the remedies (connector placement, filtering, common-mode chokes, shield bonding) are in the [[lesson:emc|EMC lesson]].

## The same physics in reverse: the victim’s side

Antennas work both ways: a structure that radiates well picks up just as well. A **loop** with a large area turns an external magnetic field passing through it into a voltage. A long **cable** collects common-mode current from the field of a nearby radio or phone and carries it onto the board. A **high-impedance node** picks up a fast edge next to it capacitively.

A digital input ignores noise that stays below its threshold; an analog input measures and amplifies everything it sees. Almost everything that lowers emissions (a small loop, a quiet cable, a short high-impedance node) also improves immunity; how a product is tested against disturbances from outside, and protected against them, is in the immunity section of the [[lesson:emc|EMC lesson]].

## Finding the source

The screen of a spectrum analyser gives the identity of a source away with two clues:

- **Narrowband or broadband?** Separate sharp lines are a periodic source: a clock, a switching frequency. A hump without lines that lifts the floor over a wide range is a source that is not periodic: random data, a spark, a brushed motor.
- **The spacing of the lines is the name of the source.** Harmonics sit at n/T, so the distance between neighbouring lines is the fundamental frequency: lines at multiples of 25 MHz are the 25 MHz clock, lines 400 kHz apart are the converter that switches at 400 kHz.

Once the source has a name, the path comes next:

1. Measure the cables one by one with a **current clamp**. Your yardstick is the example above: 5 µA at 50 MHz on a 1 m cable is at the limit. If you see microamps at the offending frequency, that cable is the antenna.
2. An **H-field probe** (a small loop) finds magnetic fields, that is, current loops: the hot loop, a clock trace and its return. It reads highest with the plane of the loop along the trace that carries the current and lowest when turned across it; that gives you the direction of the current.
3. An **E-field probe** (a short stub) finds electric fields, that is, copper with high dV/dt: the switch node, a heatsink, a copper island connected to nothing.
4. Follow the noise from the source to the connector: by which mechanism does it get onto the cable? Then change **one thing** and measure again.

> [!NOTE] The reading of a near-field probe is not absolute and cannot be converted into the far-field result. The spot with the highest reading is usually not what radiates most: the probe peaks at the switch node, but what fails the test is usually the cable that carries this noise out.

## Common mistakes

- Relaxing because "my clock is only 8 MHz": the rise time decides how far the spectrum reaches.
- Looking only at the source or at the victim, and never asking about the path.
- Ignoring common-mode current because it is not in the schematic: calculating the milliamps of signal current and never measuring the microamps on the cable.
- Clamping a single wire and taking the signal current you read for common mode.
- Treating slow lines such as LEDs, buttons and UARTs as harmless and routing them to a connector past the clocks.
- Looking for a cure without telling the coupling apart: a smaller loop does nothing against capacitive coupling, a lower impedance nothing against inductive coupling.
- Believing that spread spectrum reduces the energy; extending the cable formula to frequencies above λ/4.

> [!QUIZ] You slowed the edges of a 25 MHz clock from 1 ns to 3 ns. By how much does the envelope of the harmonics at 75, 225 and 525 MHz change?
> The corner f2 moves from 318 MHz down to 106 MHz. 75 MHz is below both corners: no change. 225 MHz lies between them: the difference is 20·log10(225/106) ≈ 6.5 dB. 525 MHz is above both: the difference is at its maximum, 20·log10(3) ≈ 9.5 dB.

> [!QUIZ] The switch node of a buck converter (12 V, 5 ns) couples to two lines with 1 pF each: a 50 Ω clock line and a high-resistance feedback node with 10 pF to ground. Which one is disturbed more?
> The feedback node. I = 1 pF · 12 V / 5 ns = 2.4 mA flows through the capacitance; the 50 Ω line swallows it: 2.4 mA · 50 Ω = 0.12 V. The feedback node jumps by the capacitive divider: 12 V · 1/(1 + 10) ≈ 1.1 V, about nine times as much. On top of that, the regulator sets its output by looking at this node.

> [!QUIZ] One board has two candidates at 50 MHz: a 1 cm² loop carrying 20 mA and a 1 m cable on which the current clamp reads 15 µA. Which one do you deal with first?
> The cable. The loop gave 175.5 µV/m at 100 MHz; the field goes with f², so at 50 MHz a quarter is left, about 44 µV/m: some 7 dB below the 100 µV/m limit. On the cable 5 µA gave 104.7 µV/m; 15 µA is three times that, about 314 µV/m: 9.9 dB over the limit and 17 dB stronger than the loop. The clamp reading has to come below 4.8 µA.

> [!QUIZ] You enabled 0.5 % spread spectrum on the 25 MHz clock. Which one drops more: the 3rd harmonic at 75 MHz or the 35th at 875 MHz? Does the ADC on the board see less noise?
> The 35th harmonic: the spread grows with the harmonic number, 0.005 · 75 MHz ≈ 0.38 MHz at 75 MHz and about 4.4 MHz at 875 MHz. The receiver’s 120 kHz window sees roughly a third of the band in the first case and 3 % of it in the second. The total energy is unchanged: for a broadband victim such as the ADC nothing changes.

> [!QUIZ] The spectrum shows sharp lines at 96, 144 and 240 MHz. The board has a 25 MHz processor clock, a 48 MHz USB clock and a buck that switches at 400 kHz. Which one is the source, and what do you measure next?
> The 48 MHz clock: 96 = 2 · 48, 144 = 3 · 48, 240 = 5 · 48. None of them is a multiple of 25 MHz, and if the buck were the source the lines would form a dense comb with 400 kHz spacing. The 2nd harmonic says that the duty cycle is not exactly 50 %. The path comes next: use the current clamp to see which cable carries these frequencies.

## Checklist

- The noise sources are listed: frequency and rise time are known for every clock, switch node and fast driver.
- The corner f2 = 1/(π·tr) of every source is calculated; no edge is faster than it needs to be.
- For high-impedance nodes and large loops, the nearest source and the likely coupling path have been questioned.
- The area of loops carrying fast currents is estimated and roughly checked with the loop formula.
- For every cable leaving the board it has been asked what could drive common-mode current onto it: ground voltage between connectors, a split, a noisy neighbouring trace, pair asymmetry.
- On the prototype the common-mode current on the cables was measured with a clamp; every line in the spectrum is tied to a source.
`,
  },
};
