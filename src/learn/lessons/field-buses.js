import { figureFrom } from '../figures.js';
import { text, rect, path, wave, wire, node, ground, twoTerm, block } from '../../ui/svg.js';

const S = {
  tr: {
    lvCap: 'Hat gerilimleri (üstte) ve alıcının baktığı fark (altta); ölçekli değildir. Solda RS-485: A ve B ters yönde salınır, iki tele birden binen gürültü farkta görünmez. Sürücü en az 1,5 V üretir, alıcı ±200 mV’un dışını tanır; hiçbir sürücü etkin değilken fark sıfıra yakındır ve tanımsız bandın içinde kalır. Sağda CAN: çekinik durumda iki hat aynı gerilimdedir; baskın durumda CANH yükselir, CANL düşer. Alıcı 0,9 V ve üzerini baskın, 0,5 V ve altını çekinik sayar.',
    lvNoise: 'aynı gürültü',
    lvIdle: 'boşta',
    lvUndef: 'tanımsız',
    lvPlus: '+1,5 V',
    lvMinus: '−1,5 V',
    lvRec: 'çekinik',
    lvDom: 'baskın',
    lvDomV: '1,5–3 V',
    lvHi: '0,9 V',
    lvLo: '0,5 V',
    tpCap: 'Topoloji. Üstte doğrusu: ana kablo düğümden düğüme tek hat olarak gider, yalnızca iki ucunda birer 120 Ω’luk sonlandırma direnci (R) vardır ve düğümler ona kısa saplamalarla bağlanır. Altta iki yanlış. Solda: 2 numaralı düğüm uzun bir saplamanın ucundadır ve üzerinde üçüncü bir sonlandırma kalmıştır. Sağda yıldız bağlantı: her kol sonlandırılmamış uzun bir saplamadır.',
    tpGood: '✓ tek hat · iki uçta 120 Ω · kısa saplamalar',
    tpStub: '✗ uzun saplama, 3. sonlandırma',
    tpStar: '✗ yıldız bağlantı',
    gdCap: 'Toprak potansiyel farkı ve yalıtım. Solda: iki düğümün toprakları arasındaki fark (ΔV), alıcının gördüğü ortak mod gerilimine eklenir ve izin verilen aralığı aşabilir. Sağda: Düğüm 2’nin hat tarafı (alıcı-verici) yalıtılmıştır; sinyaller dijital izolatörden, besleme yalıtımlı DC/DC dönüştürücüden geçer (bariyeri aşan iki bağlantı). Hat tarafı referansını veri yolunun ortak iletkeni üzerinden Düğüm 1’den alır; ΔV yalıtım bariyerinin üzerinde kalır.',
    gdPlain: 'Yalıtımsız',
    gdIso: 'Yalıtımlı',
    gdN1: 'Düğüm 1',
    gdN2: 'Düğüm 2',
    gdBus: 'hat',
    gdCom: 'ortak iletken',
    gdBarrier: 'yalıtım',
    gdDiff: 'toprak farkı ΔV',
    gdBad: '✗ ortak mod = sinyal + ΔV',
    gdGood: '✓ ΔV bariyerin üzerinde kalır',
  },
  en: {
    lvCap: 'Line voltages (top) and the difference the receiver looks at (bottom); not to scale. Left, RS-485: A and B swing in opposite directions, and noise picked up by both wires does not appear in the difference. The driver produces at least 1.5 V and the receiver recognises anything outside ±200 mV; with no driver active the difference is near zero, inside the band where the receiver output is indeterminate. Right, CAN: in the recessive state both lines sit at the same voltage; in the dominant state CANH rises and CANL falls. The receiver takes 0.9 V and above as dominant, 0.5 V and below as recessive.',
    lvNoise: 'same noise',
    lvIdle: 'idle',
    lvUndef: 'indeterminate',
    lvPlus: '+1.5 V',
    lvMinus: '−1.5 V',
    lvRec: 'recessive',
    lvDom: 'dominant',
    lvDomV: '1.5–3 V',
    lvHi: '0.9 V',
    lvLo: '0.5 V',
    tpCap: 'Topology. Top, the right way: the trunk cable runs from node to node as one line, has one 120 Ω termination resistor (R) at each of its two ends and nothing in between, and the nodes hang on it with short stubs. Bottom, two wrong ways. Left: node 2 sits at the end of a long stub and a third terminator has been left on it. Right, a star: every arm is a long unterminated stub.',
    tpGood: '✓ one line · 120 Ω at both ends · short stubs',
    tpStub: '✗ long stub, third terminator',
    tpStar: '✗ star wiring',
    gdCap: 'Ground potential difference and isolation. Left: the difference between the grounds of the two nodes (ΔV) adds to the common-mode voltage the receiver sees and can exceed the permitted range. Right: the bus side of node 2 (the transceiver) is isolated; the signals pass through a digital isolator and the supply through an isolated DC/DC converter (the two links across the barrier). The bus side takes its reference from node 1 through the common conductor of the bus; ΔV stays across the isolation barrier.',
    gdPlain: 'Not isolated',
    gdIso: 'Isolated',
    gdN1: 'Node 1',
    gdN2: 'Node 2',
    gdBus: 'bus',
    gdCom: 'bus common',
    gdBarrier: 'isolation',
    gdDiff: 'ground difference ΔV',
    gdBad: '✗ common mode = signal + ΔV',
    gdGood: '✓ ΔV stays across the barrier',
  },
};

// ---------------------------------------------------------------------------
// Figure 1: line voltages and their difference (two panels, local coordinates, 204 wide)
// ---------------------------------------------------------------------------

const small = { size: 10 };
const axisLabel = (y, s) => text(40, y, s, { anchor: 'end', size: 10 });

/** RS-485: three driven bits, then no driver. The noise bump sits on both lines and not in the difference. */
function rs485Levels(s) {
  const a = [[44, 40], [73, 40], [79, 76], [84, 76], [90, 67], [96, 76], [105, 76], [111, 40], [137, 40], [145, 57], [196, 57]];
  const b = [[44, 76], [73, 76], [79, 40], [84, 40], [90, 31], [96, 40], [105, 40], [111, 76], [137, 76], [145, 59], [196, 59]];
  const diff = [[44, 110], [73, 110], [79, 170], [105, 170], [111, 110], [137, 110], [145, 140], [196, 140]];
  return text(120, 12, 'RS-485', { cls: 'title' })
    + text(40, 44, 'A', { cls: 'name', anchor: 'end' }) + text(40, 80, 'B', { cls: 'name', anchor: 'end' })
    + wave(b, 'wave2') + wave(a)
    + text(90, 24, s.lvNoise, small) + text(170, 48, s.lvIdle, small)
    // The difference: ±1.5 V while driven, inside the ±200 mV band when idle.
    + text(196, 98, 'A − B', { cls: 'name', anchor: 'end', size: 10 })
    + rect(44, 136, 152, 8, 'zone-bad') + path('M44,140H196', 'grid-l')
    + wave(diff)
    + axisLabel(114, s.lvPlus) + axisLabel(144, '0') + axisLabel(174, s.lvMinus)
    + text(196, 131, '±200 mV', { cls: 'badt', anchor: 'end' }) + text(196, 158, s.lvUndef, { cls: 'badt', anchor: 'end' });
}

/** CAN: recessive, dominant, recessive, dominant (with the common noise bump), recessive. */
function canLevels(s) {
  const h = [[44, 57], [79, 57], [85, 42], [129, 42], [135, 57], [149, 57], [155, 42], [158, 42], [164, 33], [170, 42], [173, 42], [179, 57], [196, 57]];
  const l = [[44, 59], [79, 59], [85, 74], [129, 74], [135, 59], [149, 59], [155, 74], [158, 74], [164, 65], [170, 74], [173, 74], [179, 59], [196, 59]];
  const diff = [[44, 170], [79, 170], [85, 110], [129, 110], [135, 170], [149, 170], [155, 110], [173, 110], [179, 170], [196, 170]];
  return text(120, 12, 'CAN', { cls: 'title' })
    + wave(l, 'wave2') + wave(h)
    + text(77, 26, s.lvRec, { anchor: 'end', size: 10 }) + text(87, 26, s.lvDom, { anchor: 'start', size: 10 })
    + text(107, 38, 'CANH', { cls: 'name', size: 10 }) + text(107, 87, 'CANL', { cls: 'name', size: 10 })
    // The difference: near zero when recessive, 1.5–3 V when dominant; the receiver thresholds in between.
    + text(196, 98, 'CANH − CANL', { cls: 'name', anchor: 'end', size: 10 })
    + rect(44, 143, 152, 12, 'zone-bad') + path('M44,170H196', 'grid-l')
    + wave(diff)
    + axisLabel(114, s.lvDomV) + axisLabel(146, s.lvHi) + axisLabel(159, s.lvLo) + axisLabel(174, '0');
}

function diffLevels(lang) {
  const s = S[lang] ?? S.en;
  return figureFrom(420, 184, s.lvCap,
    `<g transform="translate(2,0)">${rs485Levels(s)}</g>${path('M210,22V178', 'ext')}<g transform="translate(212,0)">${canLevels(s)}</g>`);
}

// ---------------------------------------------------------------------------
// Figure 2: one line with two terminators against a long stub and a star
// ---------------------------------------------------------------------------

/** The cable (the pair drawn as one line); bad = the part that is wrong. */
const cable = (d, bad = false) => `<path class="wire${bad ? ' bad' : ''}" style="stroke-width:3" d="${d}"/>`;
/** Termination resistor at (x, y). */
const terminator = (x, y, bad = false) => rect(x - 8, y - 8, 16, 16, bad ? 'zone-bad' : 'comp hi', ' rx="2"')
  + text(x, y + 4, 'R', { cls: bad ? 'badt' : 'val', size: 10 });
/** Node box with its top centre at (x, y). */
const busNode = (x, y, label) => rect(x - 20, y, 40, 22, 'comp', ' rx="3"') + text(x, y + 15, label, { cls: 'name', size: 11 });

function busTopology(lang) {
  const s = S[lang] ?? S.en;
  // Top: the trunk with a terminator at each end and four nodes on short stubs.
  let b = text(210, 14, s.tpGood, { cls: 'okt' }) + cable('M48,40H372') + terminator(40, 40) + terminator(380, 40)
    + text(40, 64, '120 Ω', { cls: 'val', size: 10 }) + text(380, 64, '120 Ω', { cls: 'val', size: 10 });
  [110, 180, 250, 320].forEach((x, i) => { b += wire([x, 40], [x, 56]) + busNode(x, 56, String(i + 1)); });
  b += path('M14,90H406', 'ext') + path('M219,98V206', 'ext');
  // Bottom left: node 2 on a long stub, with a third terminator left on it.
  b += text(112, 108, s.tpStub, { cls: 'badt' }) + cable('M38,130H186') + terminator(30, 130) + terminator(194, 130)
    + wire([70, 130], [70, 144]) + busNode(70, 144, '1')
    + cable('M130,130V180', true) + busNode(130, 180, '2')
    + path('M150,191H160', 'wire bad') + terminator(168, 191, true);
  // Bottom right: a star, four arms from one point.
  b += text(318, 108, s.tpStar, { cls: 'badt' })
    + cable('M318,158L282,133M318,158L354,133M318,158L282,185M318,158L354,185', true) + node(318, 158)
    + busNode(262, 122, '1') + busNode(374, 122, '2') + busNode(262, 174, '3') + busNode(374, 174, '4');
  return figureFrom(420, 212, s.tpCap, b);
}

// ---------------------------------------------------------------------------
// Figure 3: ground potential difference without and with isolation (two panels, 204 wide)
// ---------------------------------------------------------------------------

function groundPanel(s, isolated) {
  // Node 1 with its local ground; the ground difference is drawn as a source between the two grounds.
  let b = text(102, 14, isolated ? s.gdIso : s.gdPlain, { cls: 'title' })
    + block(6, 40, 56, 40, s.gdN1) + wire([34, 80], [34, 120]) + ground(34, 120) + node(34, 120);
  if (!isolated) {
    return b + block(142, 40, 56, 40, s.gdN2)
      + wire([62, 52], [142, 52]) + wire([62, 68], [142, 68])
      + wire([170, 80], [170, 120]) + ground(170, 120) + node(170, 120)
      + twoTerm('AC', 34, 120, 170, 120, { name: s.gdDiff, flip: true })
      + text(102, 174, s.gdBad, { cls: 'badt' });
  }
  // Node 2 in two halves: the bus side refers to node 1 through the common conductor, the MCU side to its local ground.
  b += block(104, 40, 40, 40, s.gdBus) + block(166, 40, 34, 40, 'MCU')
    + wire([62, 52], [104, 52]) + wire([62, 68], [104, 68])
    + path('M144,52H166M144,68H166', 'flow') + path('M155,34V86', 'wire dash')
    + text(155, 30, s.gdBarrier, small) + text(155, 97, s.gdN2, small)
    + wire([124, 80], [124, 100], [34, 100]) + node(34, 100) + text(80, 95, s.gdCom, small)
    + wire([183, 80], [183, 120]) + ground(183, 120) + node(183, 120)
    + twoTerm('AC', 34, 120, 183, 120, { name: s.gdDiff, flip: true })
    + text(102, 174, s.gdGood, { cls: 'okt' });
  return b;
}

function groundIsolation(lang) {
  const s = S[lang] ?? S.en;
  return figureFrom(420, 184, s.gdCap,
    `<g transform="translate(2,0)">${groundPanel(s, false)}</g>${path('M210,22V178', 'ext')}<g transform="translate(212,0)">${groundPanel(s, true)}</g>`);
}

export default {
  figures: { 'diff-levels': diffLevels, 'bus-topology': busTopology, 'ground-isolation': groundIsolation },
  body: {
    tr: `
## Neden önemli?

[[lesson:highspeed-routing|Hızlı arayüzler]] dersindeki USB, Ethernet ve DDR hızlıdır ama kısadır: kartın içinde kalırlar. Bu dersin konusu tersidir: **yavaş ama uzun** veri yolları. CAN ve RS-485, yüzlerce metreye varan kablolar üzerinde onlarca düğümü bağlar; her düğüm başka bir kartta, başka bir beslemede ve çoğu zaman başka bir toprak noktasındadır. I²C ise kart içinde kalması gereken, ama sık sık kabloyla dışarı taşınan veri yoludur.

Hızlar düşük olduğu için konu kolay görünür; yine de aynı üç arıza tekrar tekrar yaşanır:

- **Tezgâhta çalışır, sahada çalışmaz:** iki düğüm ve iki metre kabloyla kusursuz çalışan hat, yüz metrede ve on düğümle hata verir.
- **Ara sıra gelen hatalar:** eksik ya da fazladan bir sonlandırma direnci, uzun bir saplama, boşta tanımsız kalan bir hat.
- **Ölen alıcı-vericiler:** düğümler arasındaki toprak potansiyel farkı ya da kablodan gelen ESD ve darbeler.

> [!NOTE] Parça değerleri örnek değerlerdir; kendi alıcı-vericinizin (transceiver) veri sayfası her zaman önce gelir.

## Üç veri yolu bir bakışta

| Özellik | RS-485 | CAN | I²C |
|---|---|---|---|
| Sinyalleşme | diferansiyel, A/B | diferansiyel, CANH/CANL | tek uçlu, açık akaçlı (open-drain) |
| Teller | bükümlü çift ve ortak referans | bükümlü çift ve ortak referans | SDA, SCL ve toprak |
| Uzunluk ve hız | 1200 m’de 100 kbit/s, 12 m’de 10 Mbit/s | 1000 m’de 50 kbit/s, 40 m’de 1 Mbit/s | kart içi; 100 kbit/s, 400 kbit/s, 1 Mbit/s |
| Düğüm sayısı | 32 birim yük; 1/8 yüklü parçalarla 256 | standartta 30 (1 Mbit/s, 40 m) | kapasitans sınırlar: 400 pF |
| Kim, ne zaman konuşur? | protokol sizindir (ör. Modbus) | herkes; çakışmayı veri yolu çözer | denetleyici başlatır, adreslenen cihaz yanıtlar |

I²C basit ve ucuzdur, ama kartın içinde kalır. RS-485 yalnızca fiziksel katmandır: TIA/EIA-485-A sürücüyü ve alıcıyı tanımlar; kimin ne zaman konuşacağını sizin seçtiğiniz protokol belirler (ör. Modbus). CAN protokolüyle birlikte gelir: öncelik çözümleme (arbitration) ve her çerçevenin onayı (ACK) denetleyicinin içindedir; fiziksel katmanı ISO 11898-2 tanımlar.

[[calc:interfaces?iface=rs485|RS-485 kuralları]] [[calc:interfaces?iface=can|CAN kuralları]] [[calc:interfaces?iface=i2c|I²C kuralları]]

## Diferansiyel hat neden dayanıklıdır?

Uzun bir kablo gürültü toplar; tek uçlu bir sinyalde bu gürültü doğrudan sinyalin üzerine biner. Diferansiyel hatta sinyal iki telin **farkıdır**: bükümlü çiftin iki teli aynı yoldan gider, aynı gürültüyü toplar ve alıcı yalnızca farka bakar. İki telde birden yükselen gerilim (**ortak mod**) farkı değiştirmez.

[[fig:diff-levels]]

**RS-485.** Standarda uyan bir sürücü 54 Ω’luk yükte en az 1,5 V fark üretir; alıcı 200 mV’luk farkı tanır. Aradaki 1,3 V, kablonun zayıflatmasına ve gürültüye kalan paydır. Alıcı bunu, hatların ortak mod gerilimi −7 V ile +12 V arasındayken yapar.

**CAN.** **Çekinik (recessive)** durumda hiçbir düğüm hattı sürmez: iki hat da beslemenin yarısı civarındadır (2–3 V), fark sıfıra yakındır. **Baskın (dominant)** durumda sürücü CANH’yi yukarı (2,75–4,5 V), CANL’yi aşağı (0,5–2,25 V) çeker; 50–65 Ω’luk yükte fark 1,5–3 V olur (TI TCAN1044A-Q1). Alıcı 0,9 V ve üzerini baskın, 0,5 V ve altını çekinik sayar.

Veri yolu bir **kablolu VE (wired-AND)** bağlantısıdır: tek bir düğümün baskın biti öbürlerinin çekinik bitini ezer. Öncelik çözümleme buna dayanır: çekinik gönderip hatta baskın okuyan düğüm çekilir. Çerçeveyi alan düğümler onu baskın bir bitle onaylar; hatta tek başına duran düğüm onay alamaz: tezgâhta en az iki düğüm gerekir.

## Topoloji: tek hat, kısa saplamalar

Kablo boyunca ilerleyen kenar, empedansın değiştiği her yerde kısmen yansır ([[lesson:signal-integrity|sinyal bütünlüğü]]); kablonun dallandığı her nokta böyle bir yerdir. Bu yüzden iki veri yolu da **tek bir hat** ister: ana kablo düğümden düğüme gider (daisy chain), her düğüm ona kısa bir **saplama (stub)** ile bağlanır ve yalnızca iki uç sonlandırılır. Yıldız ya da ağaç bağlantıda her kol, sonlandırılmamış uzun bir saplamadır.

[[fig:bus-topology]]

Saplama ne kadar kısa olmalı? Ölçü kenarın hızıdır: saplamanın ucundan dönen yansıma kenar bitmeden geri gelirse kenarın içinde kaybolur.

- **RS-485 (TI SLLA272D):** saplamanın elektriksel uzunluğu yükselme süresinin onda birinden kısa olmalı: L ≤ t_r · v · c / 10. Hızı ışık hızının %78’i olan bir kabloda (εeff = 1 / 0,78² ≈ 1,64) 100 ns’lik kenar 23,4 m yer kaplar; onda biri 2,3 m eder. TI’ın tablosu 100 / 250 / 500 ns için yaklaşık 2 / 6 / 12 m verir.
- **CAN:** ISO 11898, 1 Mbit/s’de sonlandırılmamış saplamayı 0,3 m ile sınırlar. Pratik kural (TI SLLA270): kritik uzunluğun üçte biri. 50 ns’lik kenar ve gidiş-dönüş için 10 ns/m (2 · 5 ns/m) ile kritik uzunluk 50 / 10 = 5 m, saplama en çok 5 / 3 ≈ 1,67 m.

[[calc:signal?tr=100&tr_u=ns&er=1.64&L=200&L_u=cm|100 ns’lik kenar kabloda ne kadar yer kaplar?]]

> [!TIP] Kenar hızını veri hızı değil, alıcı-verici belirler: 10 Mbit/s’lik bir parça 9600 bit/s’de de aynı hızlı kenarı üretir. Hızınıza yeten en yavaş kenarlı (slew-rate sınırlı) parçayı seçin: uzun saplamalara izin verir ve daha az ışır ([[lesson:emi|EMI]]).

## Sonlandırma: iki uçta 120 Ω

Kablonun ucuna gelen dalga, orada kablonun karakteristik empedansına eşit bir direnç bulursa soğurulur; bulamazsa geri yansır. İki veri yolunun kablosu da 120 Ω’dur: hattın **iki ucuna**, iki tel arasına birer 120 Ω konur. Aradaki bir düğüme konan direnç hattı fazladan yükler ve kendisi bir yansıma noktası olur.

- **Multimetre testi:** besleme kapalıyken iki hat arasında 120 / 2 = **60 Ω** okunmalıdır. 120 Ω bir sonlandırmanın eksik, 40 Ω (120 / 3) bir tanenin fazla olduğunu söyler.
- **Fazladan sonlandırma:** hattın ortasındaki üçüncü 120 Ω, devam eden kabloyla paralel 60 Ω görünür. Γ = (60 − 120) / (60 + 120) = −0,33: gelen dalganın üçte biri (gücün %11,11’i) ters işaretle geri döner. Sürücü de 60 Ω yerine 40 Ω sürer ve fark gerilimi düşer.
- **Eksik sonlandırma:** açık uçta yalnızca bir alıcı girişi vardır (12 kΩ için Γ = 11 880 / 12 120 = 0,98): dalganın neredeyse tamamı geri döner.
- **Her kartta seçenek:** hangi kartın hattın ucuna geleceği çoğu zaman sahada belli olur; sonlandırmayı her karta bir atlama teliyle (jumper) ya da takılmayan (DNP) bir dirençle koyun.

[[calc:reflection?mode=load&z0=120&z0_u=ohm&r=60&r_u=ohm&x=0&x_u=ohm|Fazladan bir 120 Ω’un yansıması]]

**Tezgâhta neden sonlandırmasız çalışır?** Hesaplayıcının pratik kuralına göre tek yön gecikme t_r / 6’yı geçmedikçe hat toplu eleman gibi davranır. %78 hızda (4,27 ns/m) 100 ns’lik kenar için kritik uzunluk 3,9 m’dir: tezgâhtaki 2 m’lik kablo (8,54 ns ≤ 16,7 ns) dirençsiz de çalışır, sahadaki 100 m’lik hat (100 · 4,27 = 427 ns) çalışmaz. CAN’de sonlandırma kısa hatta da gerekir: çekinik durumu o kurar.

[[calc:termination?mode=parallel&z0=120&z0_u=ohm&rout=20&rout_u=ohm&vdd=3.3&vdd_u=V&tr=100&tr_u=ns&len=200&len_u=cm&tpd=4.27&tpd_u=psmm|2 m’lik kablo: sonlandırma gerekli mi?]]

**Bölünmüş sonlandırma (split termination):** 120 Ω yerine seri iki 60 Ω (eşlenmiş, %1) ve orta noktadan toprağa bir kondansatör. Diferansiyel sinyal yine 120 Ω görür; ortak mod gürültü kondansatörden toprağa akar. CAN’de tipik değer 4,7 nF’tır, yayılan gürültüyü de azaltır ve 3 dB noktası 1,1 Mbit/s’dedir (TI SLLA270); RS-485’te aynı devre gürültülü ortamlar için önerilir.

## Hız ve uzunluk

**RS-485.** Geleneksel bir kablo için TI’ın eğrisinin iki ucu: 12 m’de 10 Mbit/s ve 1200 m’de 100 kbit/s; ikisinde de uzunluk × hız = 1,2·10⁸ eder. Kısa uçta sınırı sürücünün kenar hızı, uzun uçta kablonun direnci belirler: 22 AWG’lik, 120 Ω’luk ekransız bükümlü çiftin direnci yaklaşık 1200 m’de sonlandırma direncine yaklaşır ve sinyali yarıya indirir (−6 dB).

Arası için pratik kural **uzunluk (m) × hız (bit/s) ≤ 10⁷**’dir. TI’ın kendi deyişiyle bu, bugünkü kabloların yapabildiğinden çok daha temkinlidir: eğrinin uçlarındaki çarpımın on ikide biri. İlk tahmin için kuralı, iyi bir kablonun üst sınırı için eğriyi kullanın. Örnek: 400 m’lik hatta kural 10⁷ / 400 = 25 kbit/s verir; 19,2 kbit/s rahattır.

**CAN (klasik).** ISO 11898 ve TI SLLA270: 1 Mbit/s’de 40 m, 500 kbit/s’de 100 m, 100 kbit/s’de 500 m, 50 kbit/s’de 1000 m. 100 m’den uzun hatlar için temkinli kural: hız (Mbit/s) × uzunluk (m) ≤ 50 (0,5 · 100, 0,1 · 500 ve 0,05 · 1000 buna uyar).

**CAN neden daha kısa?** Aynı 100 kbit/s’de RS-485 eğrisi 1200 m’ye, CAN 500 m’ye izin verir. RS-485’te bir anda tek düğüm konuşur. CAN’de öncelik çözümleme ve onay, düğümlerin **aynı bitin içinde** birbirini görmesini ister: bit süresi, en uzak iki düğüm arasındaki gidiş-dönüş gecikmesini ve düğümlerin giriş-çıkış gecikmelerini kapsamalıdır. Bükümlü çiftte tipik gecikme 5 ns/m’dir: 40 m tek yönde 40 · 5 = 200 ns, gidiş-dönüş 400 ns eder; 1 Mbit/s’de bit 1000 ns sürer ve kalanı alıcı-vericilerin, denetleyicilerin gecikmesine ve örnekleme noktasına gider.

**Bit zamanlaması.** Denetleyici her biti eşit zaman kuantumlarına böler. İlk kuantum eşzamanlama içindir; sonrakilerin bir bölümü bu gecikmeyi karşılar (yayılma dilimi), kalanı örnekleme noktasının iki yanındaki faz dilimlerine gider. Düğümlerin saatleri arasındaki farkı faz dilimleri karşılar. Hat uzadıkça yayılma dilimi büyür, faz dilimleri küçülür ve saatlere tanınan tolerans daralır. Örnek: 500 kbit/s, 100 m, düğüm başına 150 ns gecikme (örnek değer) ve 16 MHz saat. Gidiş-dönüş 2 · (100 · 5 + 150) = 1300 ns eder: 2000 ns’lik bitin %65’i. Yayılma dilimi ile ilk faz dilimini tek sayı olarak alan bir denetleyicide hesaplayıcı biti 16 kuantuma böler, 11’ini yayılmaya ayırır, örnekleme noktasını %87,5’e koyar ve her düğümün saatine ±%0,49 tolerans bırakır. Bir kristal bunu rahatça sağlar; ±%0,5 doğruluğu olan ve ±%0,5 daha kayan bir seramik rezonatör sağlamaz ([[lesson:clock-sources|saat kaynakları]]). Aynı saatle 125 kbit/s ve 40 m’de sınır ±%1,49’a genişler ve o rezonatörün ±%1’i bunun içinde kalır.

[[calc:canbit?f=16&f_u=MHz&rate=500&rate_u=kbps&len=100&seg=sum|CAN bit zamanlaması: 500 kbit/s, 100 m]] [[calc:canbit?f=16&f_u=MHz&rate=125&rate_u=kbps&len=40|125 kbit/s, 40 m]]

**CAN FD** yalnızca veri bölümünü hızlandırır: öncelik çözümlemeden sonra hatta tek verici kalır ve gidiş-dönüş koşulu aranmaz. Veri fazı 5 Mbit/s’ye, basit ağlarda 8 Mbit/s’ye çıkar (ISO 11898-2:2016); hat uzunluğunu yine klasik hızda kalan öncelik çözümleme belirler.

## Boştaki hat ve arıza emniyeti

RS-485’te hiçbir sürücü etkin değilken (çerçeveler arasında) sonlandırma dirençleri iki hattı birbirine çeker: fark sıfıra yakındır ve alıcının **tanımsız** olduğu ±200 mV’luk bandın içindedir. Alıcı çıkışı gürültüyle oynar; UART bunu başlangıç biti sanar ve çöp baytlar okur.

- **Yerleşik arıza emniyeti (fail-safe):** modern alıcı-vericiler boştaki hattı tanımlı bir seviye olarak okur. Ama en kötü durumda gürültü payı yalnızca 10 mV’tur (TI SLLA272D): sessiz bir tezgâhta yeter, gürültülü bir sahada yetmez.
- **Harici kutuplama (bias) dirençleri:** hatlardan biri bir dirençle beslemeye (çekme, pull-up), öbürü toprağa çekilir. İki direnç sonlandırmalarla bir bölücü kurar ve boştaki hatta V_AB = 200 mV + beklenen gürültü kadar fark bırakır.

TI’ın örneği: en düşük besleme 4,75 V, V_AB = 0,25 V ve Z0 = 120 Ω için R_B = 528 Ω çıkar; standart değer olarak iki adet 523 Ω seçilir. Kaba sağlama: iki sonlandırmanın paraleli 60 Ω’dur; yüksüz hatta üzerinde 4,75 · 60 / (523 + 60 + 523) ≈ 0,26 V kalır.

> [!WARN] Kutuplama ağı hatta 20 birim yüke kadar yük bindirir. Bir veri yolunda **tek bir** kutuplama ağı olur: iki ağ 40 birim yük eder ve sürücünün 32’lik sınırını tek başına aşar.

CAN ve I²C’de kutuplama gerekmez: CAN’de sonlandırma iki hattı aynı gerilime getirir ve bu, tanımlı çekinik durumdur; I²C’de boştaki hattı çekme dirençleri yüksek seviyede tutar.

## Kaç düğüm?

RS-485, her alıcının hattan çektiği akımı **birim yük (unit load)** ile sayar: bir birim yük yaklaşık 12 kΩ’dur ve sürücü 32 birim yükü sürebilmelidir. 1/8 birim yüklü alıcı-vericilerle (12 kΩ · 8 = 96 kΩ) aynı hatta 32 · 8 = 256 düğüm bulunabilir. Kutuplama ağı bu bütçeden yer: 20 birim yük ona giderse düğümlere 32 − 20 = 12 birim yük kalır: tam yüklü 12 düğüm ya da 1/8 yüklü 12 · 8 = 96 düğüm. CAN’de ISO 11898, 1 Mbit/s ve 40 m’lik hat için 30 düğüme kadar tanımlar; daha fazlası için alıcı-vericinin veri sayfasına bakın.

## Toprak farkı ve yalıtım

Uzak düğümler farklı panolardan, farklı topraklama noktalarından beslenir. Toprak iletkenlerinden akan yük ve arıza akımları bu noktalar arasında gerilim düşürür: iki düğümün "0 V"u aynı değildir. Bu **toprak potansiyel farkı**, alıcının gözünde hatların ortak mod gerilimine eklenir.

[[fig:ground-isolation]]

- **Aralıklar:** RS-485 alıcısı −7 V ile +12 V arasında çalışır. CAN’de standart −2 V ile +7 V ister; modern alıcı-vericiler daha fazlasını verir (TI TCAN1044A-Q1: alıcı ±12 V, hat arıza koruması ±58 V). Fark aralığı aşarsa önce veri bozulur, sonra parça.
- **Tek nokta:** yerel toprağı dönüş yolu saymak güvenilmezdir; uzak toprakları ayrı bir iletkenle doğrudan birleştirmek ise büyük bir toprak döngüsü kurar ve döngü akımı veri hatlarına ortak mod gürültü olarak biner (TI SLLA272D; [[lesson:grounding-emc|topraklama ve dönüş yolları]]). Düğümler arasında tek bir dönüş yolu olsun; ağ ve kablo ekranı tek noktada topraklansın ki ekrandan akım akmasın (TI SLLA270). [[lesson:emc|EMC]] dersi ekranın kutuya çepeçevre bağlanmasını ister; toprak farkı olan uzun bir hatta iki ucu topraklı ekran o farkın akımını da taşır. İkisi çatıştığında kararı tesisin topraklamasına göre verin.
- **Yalıtım:** kesin çözüm, alıcı-vericinin sinyallerini ve beslemesini galvanik olarak yalıtmaktır: sinyaller dijital izolatörden, besleme yalıtımlı bir DC/DC dönüştürücüden geçer. Toprak farkı bariyerin üzerinde kalır; yalıtılmamış tek bir düğüm veri yoluna tek toprak referansını verir (TI SLLA272D).

## Koruma ve kart yerleşimi

Kablo karta ESD ve darbe getirir; konnektörün arkasındaki düzen [[lesson:esd-protection|ESD ve koruma]] dersindekiyle aynıdır.

- **TVS konnektörün dibinde,** toprak padi doğrudan düzlemde. Çalışma gerilimi (V_RWM) ortak mod aralığını kapsamalıdır, yoksa diyot normal çalışmada iletir: RS-485’te çift yönlü ve en az 12 V.
- **Kenetleme gerilimi pinin sınırının altında.** Örnek: hat pinleri ±58 V’a dayanan bir CAN alıcı-vericisi, ±12 V’luk ortak mod aralığı ve bir TVS (V_RWM = 15 V, V_BR = 16,7 V, 16,4 A’de V_C = 24,4 V). 8 kV’luk temas deşarjında (IEC 61000-4-2) akımın ilk tepesi 30 A’dir; hesaplayıcı kenetleme gerilimini 30,8 V bulur: 58 V’a 27,2 V pay kalır.
- **Ortak mod bobini (isteğe bağlı):** CAN’de yayılan gürültüyü azaltmak için hatlara seri konur; yerini şemada bırakın ([[lesson:emc|EMC]]).
- **Çift birlikte ve kısa:** iki hat alıcı-vericiden konnektöre yan yana ve kısa gitsin. Sonlandırma direnci de konnektörün dibinde olsun: kart üzerindeki iz saplamanın parçasıdır.

[[calc:protection?mode=tvs&vl=12&vl_u=V&vabs=58&vabs_u=V&vrwm=15&vrwm_u=V&vbr=16.7&vbr_u=V&vc=24.4&vc_u=V&ipp=16.4&ipp_u=A&ev=esd&kv=8&kv_u=kV|CAN hattında TVS: 8 kV’luk deşarj]]

## I²C: kart içi veri yolunun sınırları

I²C’de cihazlar hattı yalnızca aşağı çeker (açık akaçlı çıkış); bıraktıklarında hattı yukarı **çekme (pull-up) direnci** taşır. Yükselen kenar bu yüzden bir RC dolma eğrisidir: direnç ve hattın kapasitansı büyüdükçe kenar yavaşlar. Kontrollü empedans ve sonlandırma yoktur; veri yolu toplu bir kapasitif yüktür (NXP UM10204). Direnç iki sınırın arasında seçilir:

\`\`\`
R_p(max) = t_r / (0,8473 · C_b)        R_p(min) = (V_DD − V_OL) / I_OL
\`\`\`

Standard (100 kbit/s), Fast (400 kbit/s) ve Fast-mode Plus (1 Mbit/s) için t_r en çok 1000 / 300 / 120 ns, C_b en çok 400 / 400 / 550 pF, I_OL ise 3 / 3 / 20 mA’dir.

Örnek: 3,3 V, Fast mode, dört cihaz (4 · 10 pF), 20 cm iz (1 pF/cm) ve 10 pF başka kapasitans: C_b = 70 pF. Hesaplayıcı aralığı 967 Ω … 5,06 kΩ bulur ve 3,9 kΩ önerir (t_r = 231 ns).

**Kablo neden sevilmez?** Düşük kapasitanslı bir bükümlü çift bile metre başına 40 pF getirir. 5 m kablo 5 · 40 = 200 pF ekler: C_b = 270 pF. Fast mode’da aralık 967 Ω … 1,31 kΩ’a daralır; önerilen 1 kΩ ile hat düşükken 2,9 mA akar: 3 mA’lik sınırın hemen altı. 10 m’de kablo tek başına 10 · 40 = 400 pF eder; kartın 70 pF’ıyla sınır aşılır. Üstelik sinyal tek uçludur ve toprağa göre okunur: kablonun topladığı gürültü ve iki uç arasındaki toprak farkı doğrudan sinyale eklenir.

**Karttan çıkmak zorundaysa** önce hızı düşürün: Standard mode’da aynı 270 pF ile aralık 967 Ω … 4,37 kΩ’a açılır (öneri 3,3 kΩ). Çekme dirençlerini gerçek kapasitansla yeniden hesaplayın ve yükselme süresini osiloskopla ölçün. Mesafe metreleri buluyorsa diferansiyel bir veri yoluna geçin.

[[calc:i2c?mode=fm&vdd=3.3&vdd_u=V&cm=est&n=4&pinc=10&pinc_u=pF&len=20&len_u=cm&cpl=1&cpl_u=pF%2Fcm&cx=10&cx_u=pF|Kart içi I²C: 70 pF]] [[calc:i2c?mode=fm&vdd=3.3&vdd_u=V&cm=dir&n=4&cbd=270&cbd_u=pF|5 m kabloyla, Fast mode]] [[calc:i2c?mode=sm&vdd=3.3&vdd_u=V&cm=dir&n=4&cbd=270&cbd_u=pF|Aynı hat, Standard mode]]

## Senaryo: sahada hata veren bir RS-485 hattı

Bir sera otomasyonunda 5 V’luk ana kart, 400 m’lik hat üzerindeki 14 düğümü Modbus ile 19,2 kbit/s’de sorguluyor. Hız ve uzunluk kuralı sağlanıyor (400 · 19 200 = 7,7·10⁶ ≤ 10⁷); yine de tezgâhta iki düğümle sorunsuz çalışan sistem sahada ara sıra CRC hatası veriyor, en uçtaki pompa binasındaki düğümün alıcı-vericisi iki kez yanmış.

1. **Sonlandırma sayısı.** Besleme kapalıyken iki hat arasında 40 Ω okunuyor: 120 / 3, yani üç sonlandırma. Ortadaki bir düğümün atlama teli takılı kalmış; çıkarılınca okuma 60 Ω oluyor.
2. **Saplamalar.** Bir düğüm ana kabloya 5 m’lik bir kolla bağlı; alıcı-vericinin yükselme süresi 100 ns, sınır yaklaşık 2 m. Ana kablo düğümün klemensine getirilip oradan sürdürülür ya da 500 ns’lik bir parçaya geçilir (sınır yaklaşık 12 m).
3. **Boştaki hat.** Osiloskop çerçeveler arasında V_AB ≈ 0 V ve alıcı çıkışında gürültü darbeleri gösteriyor. Ana karta iki adet 523 Ω’luk kutuplama direnci eklenir: boştaki fark yaklaşık 0,25 V olur. Alıcı-vericiler 1/8 birim yüklüdür: ana kartla birlikte 15 parça 15 / 8 ≈ 1,9 birim yük eder; kutuplamanın 20’siyle yaklaşık 21,9 ≤ 32.
4. **Toprak farkı.** Pompa çalışırken o binanın toprağı ile hattın referansı arasında 15 V tepe ölçülüyor: −7 V … +12 V aralığının dışında. Düğüm yalıtılmış alıcı-verici ve yalıtımlı DC/DC ile yeniden tasarlanır; hattın tek toprak referansı ana kartta kalır.

Hata sayacı artık sıfırda; düzeltmelerin hiçbiri yazılımda değildi.

## Sık yapılan hatalar

- Her düğüme sonlandırma koymak ya da hiç koymamak; sayıyı multimetreyle (60 Ω) doğrulamamak.
- Yıldız ya da ağaç bağlantı; düşük hızlı hatta en hızlı alıcı-vericiyi seçmek (saplama sınırını kenar hızı belirler).
- RS-485’te boştaki hattı kutuplamadan bırakmak ya da her düğüme bir kutuplama ağı koymak.
- Toprak farkını yok saymak: uzak düğümleri yalıtmamak, uzak toprakları bir iletkenle birleştirmek.
- TVS’yi ortak mod aralığına bakmadan seçmek; korumayı konnektörden uzağa koymak.
- I²C’yi metrelerce kabloyla taşımak ve çekme dirençlerini kart içi değerlerde bırakmak.

> [!QUIZ] Besleme kapalıyken CANH ile CANL arasında 120 Ω ölçtünüz. Ne anlama gelir; hat böyle çalışır mı?
> İki sonlandırma paralel 60 Ω vermeliydi; 120 Ω hatta tek sonlandırma olduğunu söyler: bir uç açıktır ya da kablo o uca varmadan kopmuştur. Açık uçta dalganın neredeyse tamamı geri yansır. Kısa ve yavaş bir hatta fark edilmeyebilir; uzun hatta ya da yüksek hızda ara sıra gelen hatalar olarak görünür.

> [!QUIZ] RS-485 hattınız 250 m ve 115,2 kbit/s isteniyor. Temkinli kural ne der, ne yaparsınız?
> 250 · 115 200 = 2,9·10⁷ > 10⁷: kural sağlanmıyor (250 m’de en çok 10⁷ / 250 = 40 kbit/s). Bu "çalışmaz" demek değildir: iyi bir kablonun eğrisi 1,2·10⁸’e kadar çıkar. Ama pay kalmamıştır: ya hızı 38,4 kbit/s’ye indirin (250 · 38 400 = 9,6·10⁶) ya da kablonun verileriyle ve sahada ölçerek doğrulayın.

> [!QUIZ] Kutuplama ağı olan bir RS-485 hattına 20 düğüm bağlanacak. Tam birim yüklü alıcı-vericilerle olur mu; 1/8 yüklülerle?
> Kutuplama 20 birim yüke kadar yer; düğümlere 32 − 20 = 12 kalır. Tam yüklü 20 düğüm sığmaz. 1/8 yüklü parçalarla 20 / 8 = 2,5 birim yük eder ve rahatça sığar; bu parçalarla sınır 12 · 8 = 96 düğümdür.

> [!QUIZ] 500 kbit/s’de çalışan bir CAN hattının 100 m’den 250 m’ye uzatılması isteniyor. Olur mu?
> Olmaz: 500 kbit/s en çok 100 m’dir ve pratik kural da aşılır (0,5 · 250 = 125 > 50). Sebep zamanlamadır: 250 m’de yalnızca kablonun gidiş-dönüş gecikmesi 2 · 250 · 5 ns/m = 2500 ns eder; 500 kbit/s’de bit 2000 ns sürer ve uzak düğümün yanıtı aynı bite sığmaz. Kural 250 m için en çok 50 / 250 = 0,2 Mbit/s verir.

> [!QUIZ] İki bina arasındaki RS-485 hattında toprakların arasında 20 V tepe ölçtünüz; ortak mod aralığı −7 V … +12 V. Toprakları kalın bir iletkenle birleştirmek mi, yalıtım mı?
> 20 V aralığın dışındadır. Toprakları birleştirmek bir toprak döngüsü kurar; aradaki gerilim o iletkenden akım geçirir. Doğru çözüm yalıtımdır: uzak düğümün alıcı-vericisi ve beslemesi yalıtılır, tek toprak referansı yalıtılmamış düğümde kalır ve 20 V bariyerin üzerinde durur.

## Kontrol listesi

- Tek hat: ana kablo düğümden düğüme gidiyor; saplamalar alıcı-vericinin kenar hızına göre kısa.
- Yalnızca iki uçta 120 Ω; her kartta seçenek olarak var; besleme kapalıyken 60 Ω ölçüldü.
- Hız ve uzunluk denetlendi (RS-485: m × bit/s ≤ 10⁷; CAN: Mbit/s × m ≤ 50).
- CAN bit zamanlaması hesaplandı: yayılma süresi yayılma dilimine sığıyor, her düğümün saati izin verilen toleransın içinde.
- RS-485’te tek bir kutuplama ağı var ve birim yük bütçesine katıldı.
- Toprak farkı düşünüldü: tek referans; gerekiyorsa yalıtılmış alıcı-verici ve besleme.
- Konnektörde ortak mod aralığını kapsayan TVS; çift kısa ve birlikte.
- I²C kart içinde; karttan çıkıyorsa kapasitans hesaplandı, hız düşürüldü, çekme dirençleri yeniden seçildi.

## Sırada ne var?

Bir RS-485 portunun ve bir I²C sensörünün gerçek bir karta nasıl yerleştiğini [[lesson:example-project|uçtan uca örnek proje]] gösterir; sıradaki ders [[lesson:rf-antennas|PCB antenleri ve NFC bobinleri]].
`,
    en: `
## Why it matters

The USB, Ethernet and DDR of the [[lesson:highspeed-routing|high-speed interfaces]] lesson are fast but short: they stay on the board. This lesson is about the opposite: buses that are **slow but long**. CAN and RS-485 connect dozens of nodes over cables of up to hundreds of metres; every node sits on another board, on another supply and usually at another ground point. I²C is the bus that should stay on the board, yet is often taken off it on a cable.

The rates are low, so the subject looks easy; still the same three failures happen again and again:

- **It works on the bench and fails in the field:** a line that is flawless with two nodes and two metres of cable gives errors at a hundred metres with ten nodes.
- **Intermittent errors:** a missing or an extra termination resistor, a long stub, a line left indeterminate while idle.
- **Dead transceivers:** the ground potential difference between nodes, or ESD and surges arriving on the cable.

> [!NOTE] The part values are example values; the datasheet of your own transceiver always takes precedence.

## Three buses at a glance

| Property | RS-485 | CAN | I²C |
|---|---|---|---|
| Signalling | differential, A/B | differential, CANH/CANL | single-ended, open-drain |
| Wires | twisted pair and a common reference | twisted pair and a common reference | SDA, SCL and ground |
| Reach and rate | 100 kbit/s at 1200 m, 10 Mbit/s at 12 m | 50 kbit/s at 1000 m, 1 Mbit/s at 40 m | on the board; 100 kbit/s, 400 kbit/s, 1 Mbit/s |
| Number of nodes | 32 unit loads; 256 with 1/8-load parts | 30 in the standard (1 Mbit/s, 40 m) | set by capacitance: 400 pF |
| Who talks when? | the protocol is yours (e.g. Modbus) | anyone; the bus resolves collisions | the controller starts, the addressed device answers |

I²C is simple and cheap, but it stays on the board. RS-485 is a physical layer only: TIA/EIA-485-A defines the driver and the receiver; who talks when is set by the protocol you choose (e.g. Modbus). CAN comes with its protocol: arbitration and the acknowledgement (ACK) of every frame are inside the controller; ISO 11898-2 defines the physical layer.

[[calc:interfaces?iface=rs485|RS-485 rules]] [[calc:interfaces?iface=can|CAN rules]] [[calc:interfaces?iface=i2c|I²C rules]]

## Why is a differential line robust?

A long cable picks up noise; on a single-ended signal that noise lands directly on the signal. On a differential line the signal is the **difference** between two wires: the two wires of a twisted pair take the same route and pick up the same noise, and the receiver looks only at the difference. A voltage that rises on both wires together (**common mode**) does not change it.

[[fig:diff-levels]]

**RS-485.** A compliant driver gives at least 1.5 V of difference across a 54 Ω load; a receiver detects a difference of 200 mV. The 1.3 V in between is the margin left for cable attenuation and noise. The receiver does this with a common-mode voltage on the lines anywhere from −7 V to +12 V.

**CAN.** In the **recessive** state no node drives the bus: both lines sit near half the supply (2–3 V) and the difference is near zero. In the **dominant** state the driver pulls CANH up (2.75–4.5 V) and CANL down (0.5–2.25 V); into a 50–65 Ω load the difference is 1.5–3 V (TI TCAN1044A-Q1). The receiver takes 0.9 V and above as dominant, 0.5 V and below as recessive.

The bus is a **wired-AND** connection: the dominant bit of a single node overrides the recessive bits of all others. Arbitration rests on it: a node that sends recessive and reads dominant backs off. The nodes that receive a frame acknowledge it with a dominant bit; a node alone on the bus gets no acknowledgement: on the bench you need at least two nodes.

## Topology: one line, short stubs

An edge travelling along the cable is partly reflected wherever the impedance changes ([[lesson:signal-integrity|signal integrity]]); every point where the cable branches is such a place. So both buses want **one line**: the trunk cable runs from node to node (a daisy chain), every node connects to it with a short **stub**, and only the two ends are terminated. In a star or a tree every arm is a long unterminated stub.

[[fig:bus-topology]]

How short must a stub be? The measure is the speed of the edge: if the reflection from the end of the stub returns before the edge has finished, it disappears inside the edge.

- **RS-485 (TI SLLA272D):** the electrical length of a stub should be shorter than a tenth of the rise time: L ≤ t_r · v · c / 10. On a cable with a velocity of 78 % of the speed of light (εeff = 1 / 0.78² ≈ 1.64) a 100 ns edge occupies 23.4 m; a tenth of that is 2.3 m. TI’s table gives about 2 / 6 / 12 m for 100 / 250 / 500 ns.
- **CAN:** ISO 11898 limits an unterminated stub to 0.3 m at 1 Mbit/s. Rule of thumb (TI SLLA270): a third of the critical length. With a 50 ns edge and 10 ns/m down and back (2 · 5 ns/m) the critical length is 50 / 10 = 5 m and the stub at most 5 / 3 ≈ 1.67 m.

[[calc:signal?tr=100&tr_u=ns&er=1.64&L=200&L_u=cm|How much cable does a 100 ns edge occupy?]]

> [!TIP] The edge rate is set by the transceiver, not by the data rate: a 10 Mbit/s part produces the same fast edge at 9600 bit/s. Choose the slowest-edged (slew-rate limited) part that is fast enough for your rate: it allows long stubs and radiates less ([[lesson:emi|EMI]]).

## Termination: 120 Ω at both ends

A wave arriving at the end of the cable is absorbed if it finds a resistor equal to the characteristic impedance of the cable there; if not, it is reflected. The cable of both buses is 120 Ω: one 120 Ω resistor goes between the two wires at **each of the two ends** of the line. A resistor at a node in between loads the bus for nothing and is a reflection point itself.

- **The multimeter check:** with the power off you should read 120 / 2 = **60 Ω** between the two lines. 120 Ω says one terminator is missing, 40 Ω (120 / 3) that there is one too many.
- **An extra terminator:** a third 120 Ω in the middle of the line appears as 60 Ω, in parallel with the cable that continues. Γ = (60 − 120) / (60 + 120) = −0.33: a third of the arriving wave (11.11 % of the power) returns with inverted sign. The driver also drives 40 Ω instead of 60 Ω, and the differential voltage drops.
- **A missing terminator:** the open end holds only a receiver input (Γ = 11 880 / 12 120 = 0.98 for 12 kΩ): almost the whole wave comes back.
- **An option on every board:** which board ends up at the end of the line is usually decided in the field; put the terminator on every board with a jumper or as a not-fitted (DNP) resistor.

[[calc:reflection?mode=load&z0=120&z0_u=ohm&r=60&r_u=ohm&x=0&x_u=ohm|The reflection of one extra 120 Ω]]

**Why does it work on the bench without termination?** By the calculator’s rule of thumb a line behaves as a lumped element as long as its one-way delay does not exceed t_r / 6. At 78 % velocity (4.27 ns/m) the critical length for a 100 ns edge is 3.9 m: the 2 m cable on the bench (8.54 ns ≤ 16.7 ns) works without resistors, the 100 m line in the field (100 · 4.27 = 427 ns) does not. CAN needs termination on a short bus too: it is what sets the recessive state.

[[calc:termination?mode=parallel&z0=120&z0_u=ohm&rout=20&rout_u=ohm&vdd=3.3&vdd_u=V&tr=100&tr_u=ns&len=200&len_u=cm&tpd=4.27&tpd_u=psmm|A 2 m cable: is termination needed?]]

**Split termination:** instead of 120 Ω, two 60 Ω resistors in series (matched, 1 %) with a capacitor from their centre to ground. The differential signal still sees 120 Ω; common-mode noise flows to ground through the capacitor. On CAN the typical value is 4.7 nF, which also lowers emissions and has its 3 dB point at 1.1 Mbit/s (TI SLLA270); on RS-485 the same circuit is recommended for noisy places.

## Rate and length

**RS-485.** For a conventional cable the two ends of TI’s curve are 10 Mbit/s at 12 m and 100 kbit/s at 1200 m; at both, length × rate = 1.2·10⁸. At the short end the limit is the edge rate of the driver, at the long end the resistance of the cable: the resistance of a 22 AWG, 120 Ω unshielded twisted pair approaches the termination value at about 1200 m and halves the signal (−6 dB).

In between, the rule of thumb is **length (m) × rate (bit/s) ≤ 10⁷**. In TI’s own words it is far more conservative than what today’s cables do: a twelfth of the product at the ends of the curve. Use the rule for a first estimate and the curve as the upper bound for a good cable. Example: for a 400 m line the rule gives 10⁷ / 400 = 25 kbit/s, so 19.2 kbit/s is comfortable.

**CAN (classic).** ISO 11898 and TI SLLA270: 40 m at 1 Mbit/s, 100 m at 500 kbit/s, 500 m at 100 kbit/s, 1000 m at 50 kbit/s. A conservative rule for buses longer than 100 m: rate (Mbit/s) × length (m) ≤ 50 (0.5 · 100, 0.1 · 500 and 0.05 · 1000 agree with it).

**Why is CAN shorter?** At the same 100 kbit/s the RS-485 curve allows 1200 m and CAN 500 m. On RS-485 one node talks at a time. On CAN, arbitration and acknowledgement need the nodes to see each other **within the same bit**: the bit time has to cover the delay down and back between the two most distant nodes plus the delays into and out of the nodes. A twisted pair has a typical delay of 5 ns/m: 40 m is 40 · 5 = 200 ns one way and 400 ns down and back; at 1 Mbit/s a bit lasts 1000 ns, and the rest goes to the delays of the transceivers and controllers and to the sample point.

**Bit timing.** The controller divides every bit into equal time quanta. The first quantum is for synchronisation; of the others, some cover this delay (the propagation segment) and the rest go to the phase segments on either side of the sample point. The phase segments absorb the difference between the clocks of the nodes. As the bus gets longer, the propagation segment grows, the phase segments shrink and the tolerance left for the clocks narrows. Example: 500 kbit/s, 100 m, a delay of 150 ns per node (an example value) and a 16 MHz clock. Down and back takes 2 · (100 · 5 + 150) = 1300 ns: 65 % of the 2000 ns bit. For a controller that takes the propagation segment and the first phase segment as one number, the calculator divides the bit into 16 quanta, gives 11 of them to propagation, puts the sample point at 87.5 % and leaves a tolerance of ±0.49 % for the clock of every node. A crystal meets that easily; a ceramic resonator that is accurate to ±0.5 % and drifts a further ±0.5 % does not ([[lesson:clock-sources|clock sources]]). With the same clock at 125 kbit/s and 40 m the limit widens to ±1.49 %, and the ±1 % of that resonator fits inside it.

[[calc:canbit?f=16&f_u=MHz&rate=500&rate_u=kbps&len=100&seg=sum|CAN bit timing: 500 kbit/s over 100 m]] [[calc:canbit?f=16&f_u=MHz&rate=125&rate_u=kbps&len=40|125 kbit/s over 40 m]]

**CAN FD** speeds up only the data part of the frame: after arbitration a single transmitter is left and the down-and-back condition no longer applies. The data phase goes up to 5 Mbit/s, 8 Mbit/s in simple networks (ISO 11898-2:2016); the bus length is still set by arbitration, which stays at the classic rate.

## The idle bus and fail-safe biasing

On RS-485, when no driver is active (between frames) the termination resistors pull the two lines together: the difference is near zero, inside the ±200 mV band where the receiver is **indeterminate**. The receiver output follows the noise; the UART takes that for a start bit and reads garbage bytes.

- **Built-in fail-safe:** modern transceivers read an idle bus as a defined level. But the worst-case noise margin is only 10 mV (TI SLLA272D): enough on a quiet bench, not in a noisy plant.
- **External bias resistors:** one line is pulled to the supply through a resistor (a pull-up), the other to ground. With the terminators the two resistors form a divider that leaves a difference of V_AB = 200 mV + the expected noise on the idle bus.

TI’s example: a minimum supply of 4.75 V, V_AB = 0.25 V and Z0 = 120 Ω give R_B = 528 Ω; two 523 Ω resistors are the standard value. A rough check: the two terminators in parallel are 60 Ω, and on an unloaded bus 4.75 · 60 / (523 + 60 + 523) ≈ 0.26 V remains across them.

> [!WARN] The bias network loads the bus with up to 20 unit loads. A bus has **one** bias network: two networks are 40 unit loads and exceed the driver’s limit of 32 on their own.

CAN and I²C need no biasing: on CAN the termination brings both lines to the same voltage, which is the defined recessive state; on I²C the pull-up resistors hold an idle line high.

## How many nodes?

RS-485 counts the current each receiver draws from the bus in **unit loads**: one unit load is about 12 kΩ, and a driver must be able to drive 32 of them. With 1/8-unit-load transceivers (12 kΩ · 8 = 96 kΩ) the same bus takes 32 · 8 = 256 nodes. The bias network eats into this budget: if 20 unit loads go to it, 32 − 20 = 12 remain for the nodes: 12 full-load nodes or 12 · 8 = 96 nodes of 1/8 load. For CAN, ISO 11898 specifies up to 30 nodes at 1 Mbit/s on a 40 m bus; for more, look at the transceiver’s datasheet.

## Ground differences and isolation

Distant nodes are fed from different panels and different earthing points. Load and fault currents in the earth conductors drop voltage between those points: the "0 V" of two nodes is not the same. To the receiver this **ground potential difference** adds to the common-mode voltage of the lines.

[[fig:ground-isolation]]

- **The ranges:** an RS-485 receiver works from −7 V to +12 V. For CAN the standard asks for −2 V to +7 V; modern transceivers go further (TI TCAN1044A-Q1: receiver ±12 V, bus fault protection ±58 V). Beyond the range the data fails first, then the part.
- **One point:** the local earth is not a reliable return path, and joining remote grounds directly with a separate conductor creates a large ground loop whose current couples into the data lines as common-mode noise (TI SLLA272D; [[lesson:grounding-emc|grounding and return paths]]). Have a single return path between the nodes, and ground the network and the cable shield at a single point, so that no current flows in the shield (TI SLLA270). The [[lesson:emc|EMC]] lesson asks for the shield to be bonded to the enclosure all the way round; on a long line with a ground difference, a shield grounded at both ends also carries the current that difference drives. Where the two conflict, decide by how the installation is earthed.
- **Isolation:** the real cure is galvanic isolation of the transceiver’s signals and supply: the signals pass through a digital isolator, the supply through an isolated DC/DC converter. The ground difference stays across the barrier; a single non-isolated node gives the bus its one ground reference (TI SLLA272D).

## Protection and board layout

A cable brings ESD and surges onto the board; the arrangement behind the connector is that of the [[lesson:esd-protection|ESD and protection]] lesson.

- **A TVS right at the connector,** its ground pad straight into the plane. Its working voltage (V_RWM) must cover the common-mode range, or the diode conducts in normal operation: bidirectional and at least 12 V for RS-485.
- **The clamping voltage below the limit of the pin.** Example: a CAN transceiver whose bus pins withstand ±58 V, a common-mode range of ±12 V and a TVS (V_RWM = 15 V, V_BR = 16.7 V, V_C = 24.4 V at 16.4 A). In an 8 kV contact discharge (IEC 61000-4-2) the first current peak is 30 A; the calculator finds a clamping voltage of 30.8 V, which leaves a margin of 27.2 V to 58 V.
- **A common-mode choke (optional):** on CAN it goes in series with the lines to lower emissions; leave its place in the schematic ([[lesson:emc|EMC]]).
- **The pair together and short:** route the two lines from the transceiver to the connector side by side and short. Put the terminator at the connector as well: a trace on the board is part of the stub.

[[calc:protection?mode=tvs&vl=12&vl_u=V&vabs=58&vabs_u=V&vrwm=15&vrwm_u=V&vbr=16.7&vbr_u=V&vc=24.4&vc_u=V&ipp=16.4&ipp_u=A&ev=esd&kv=8&kv_u=kV|A TVS on a CAN line: an 8 kV discharge]]

## I²C: the limits of an on-board bus

On I²C the devices only ever pull a line low (open-drain outputs); when they release it, a **pull-up resistor** takes the line high. The rising edge is therefore an RC charging curve: the larger the resistor and the capacitance of the line, the slower the edge. There is no controlled impedance and no termination; the bus is a lumped capacitive load (NXP UM10204). The resistor is chosen between two limits:

\`\`\`
R_p(max) = t_r / (0.8473 · C_b)        R_p(min) = (V_DD − V_OL) / I_OL
\`\`\`

For Standard (100 kbit/s), Fast (400 kbit/s) and Fast-mode Plus (1 Mbit/s), t_r is at most 1000 / 300 / 120 ns, C_b at most 400 / 400 / 550 pF and I_OL is 3 / 3 / 20 mA.

Example: 3.3 V, Fast mode, four devices (4 · 10 pF), 20 cm of trace (1 pF/cm) and 10 pF of other capacitance: C_b = 70 pF. The calculator finds a window of 967 Ω … 5.06 kΩ and recommends 3.9 kΩ (t_r = 231 ns).

**Why does it not like cables?** Even a low-capacitance twisted pair brings 40 pF per metre. 5 m of cable adds 5 · 40 = 200 pF: C_b = 270 pF. In Fast mode the window narrows to 967 Ω … 1.31 kΩ; with the recommended 1 kΩ the line carries 2.9 mA while low, just under the 3 mA limit. At 10 m the cable alone is 10 · 40 = 400 pF; with the 70 pF of the board the limit is exceeded. On top of that the signal is single-ended and read against ground: the noise the cable picks up and the ground difference between its two ends add directly to the signal.

**If it has to leave the board,** lower the rate first: in Standard mode the same 270 pF opens the window to 967 Ω … 4.37 kΩ (recommendation 3.3 kΩ). Recalculate the pull-ups with the real capacitance and measure the rise time with an oscilloscope. Once the distance reaches metres, change to a differential bus.

[[calc:i2c?mode=fm&vdd=3.3&vdd_u=V&cm=est&n=4&pinc=10&pinc_u=pF&len=20&len_u=cm&cpl=1&cpl_u=pF%2Fcm&cx=10&cx_u=pF|On-board I²C: 70 pF]] [[calc:i2c?mode=fm&vdd=3.3&vdd_u=V&cm=dir&n=4&cbd=270&cbd_u=pF|With 5 m of cable, Fast mode]] [[calc:i2c?mode=sm&vdd=3.3&vdd_u=V&cm=dir&n=4&cbd=270&cbd_u=pF|The same bus, Standard mode]]

## Scenario: an RS-485 line that fails in the field

In a greenhouse automation system a 5 V master polls 14 nodes on a 400 m line with Modbus at 19.2 kbit/s. The rate-and-length rule is met (400 · 19 200 = 7.7·10⁶ ≤ 10⁷); yet the system, which ran without trouble on the bench with two nodes, gives occasional CRC errors in the field, and the transceiver of the node in the pump house at the far end has burnt out twice.

1. **Terminator count.** With the power off the reading between the two lines is 40 Ω: 120 / 3, that is three terminators. A node in the middle still has its jumper fitted; with it removed the reading is 60 Ω.
2. **Stubs.** One node hangs on the trunk through a 5 m drop; the rise time of its transceiver is 100 ns, so the limit is about 2 m. The trunk is brought to the node’s terminal block and continued from there, or the node gets a 500 ns part (limit about 12 m).
3. **The idle bus.** The oscilloscope shows V_AB ≈ 0 V between frames and noise pulses at the receiver output. Two 523 Ω bias resistors are added on the master: the idle difference becomes about 0.25 V. The transceivers are 1/8 unit load: with the master there are 15 of them, 15 / 8 ≈ 1.9 unit loads; with the 20 of the biasing about 21.9 ≤ 32.
4. **Ground difference.** With the pump running, 15 V peak is measured between the ground of that building and the reference of the bus: outside the −7 V … +12 V range. The node is redesigned with an isolated transceiver and an isolated DC/DC converter; the single ground reference of the bus stays on the master.

The error counter now stays at zero; none of the fixes was in the software.

## Common mistakes

- A terminator on every node, or on none; not checking the count with a multimeter (60 Ω).
- Star or tree wiring; the fastest transceiver on a slow bus (the edge rate sets the stub limit).
- Leaving the idle RS-485 bus unbiased, or putting a bias network on every node.
- Ignoring the ground difference: no isolation for remote nodes, remote grounds joined with a conductor.
- Choosing the TVS without looking at the common-mode range; putting the protection far from the connector.
- Carrying I²C over metres of cable and leaving the pull-ups at their on-board values.

> [!QUIZ] With the power off you measure 120 Ω between CANH and CANL. What does it mean, and will the bus work like this?
> Two terminators in parallel should give 60 Ω; 120 Ω says there is only one on the bus: one end is open, or the cable is broken before it reaches that end. At an open end almost the whole wave is reflected. On a short, slow bus this may go unnoticed; on a long bus or at a high rate it shows up as intermittent errors.

> [!QUIZ] Your RS-485 line is 250 m long and 115.2 kbit/s is wanted. What does the conservative rule say, and what do you do?
> 250 · 115 200 = 2.9·10⁷ > 10⁷: the rule is not met (at 250 m it allows at most 10⁷ / 250 = 40 kbit/s). That does not mean "it will not work": the curve of a good cable goes up to 1.2·10⁸. But no margin is left: either lower the rate to 38.4 kbit/s (250 · 38 400 = 9.6·10⁶) or check against the cable data and measure in the field.

> [!QUIZ] An RS-485 bus with a bias network is to carry 20 nodes. Does that work with full-unit-load transceivers, and with 1/8-load ones?
> The biasing takes up to 20 unit loads, leaving 32 − 20 = 12 for the nodes. Twenty full-load nodes do not fit. With 1/8-load parts they are 20 / 8 = 2.5 unit loads and fit easily; with such parts the limit is 12 · 8 = 96 nodes.

> [!QUIZ] A CAN bus running at 500 kbit/s is to be extended from 100 m to 250 m. Can it be done?
> No: 500 kbit/s goes to 100 m at most, and the rule of thumb is exceeded too (0.5 · 250 = 125 > 50). The reason is timing: at 250 m the down-and-back delay of the cable alone is 2 · 250 · 5 ns/m = 2500 ns; a bit at 500 kbit/s lasts 2000 ns, so the answer of the far node does not fit into the same bit. For 250 m the rule gives at most 50 / 250 = 0.2 Mbit/s.

> [!QUIZ] On an RS-485 line between two buildings you measure 20 V peak between the grounds; the common-mode range is −7 V … +12 V. Join the grounds with a thick conductor, or isolate?
> 20 V is outside the range. Joining the grounds creates a ground loop; the voltage between them drives current through that conductor. The right cure is isolation: the transceiver and supply of the remote node are isolated, the single ground reference stays at the non-isolated node, and the 20 V sits across the barrier.

## Checklist

- One line: the trunk runs from node to node; stubs are short for the edge rate of the transceiver.
- 120 Ω at the two ends only; present as an option on every board; 60 Ω measured with the power off.
- Rate and length checked (RS-485: m × bit/s ≤ 10⁷; CAN: Mbit/s × m ≤ 50).
- CAN bit timing calculated: the propagation time fits into the propagation segment and the clock of every node is within the tolerance allowed.
- RS-485 has one bias network, and it is counted in the unit-load budget.
- The ground difference has been considered: one reference; an isolated transceiver and supply where needed.
- A TVS at the connector that covers the common-mode range; the pair short and together.
- I²C stays on the board; if it leaves it, the capacitance was calculated, the rate lowered and the pull-ups chosen again.

## What next?

The [[lesson:example-project|project from start to finish]] shows how an RS-485 port and an I²C sensor are designed into a real board; the next lesson is [[lesson:rf-antennas|PCB antennas and NFC coils]].
`,
  },
};
