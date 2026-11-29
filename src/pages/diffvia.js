import {
  diffVia, C_MM_PER_NS, MM_PER_INCH, L_NH_PER_INCH, C_PF_PER_INCH, ANISOTROPY_PCT, TARGET_OHM, TARGET_TOL_PCT, STUB_MM_PER_GBPS, SHAPES,
} from '../engine/diffvia.js';
import { toMm, lengthUnits, MM_PER_MIL } from '../engine/units.js';
import { heroes, rows, block, steps, origin, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, si, siHtml, esc } from '../ui/format.js';
import { t, locale } from '../i18n.js';
import { isImperial } from '../prefs.js';
import { svg, rect, circle, text, dimH, dimV, callout } from '../ui/svg.js';

// Every key starts with dfv_ ("dv_" belongs to the voltage divider page).
const strings = {
  tr: {
    dfv_ex: 'Örnek',
    dfv_exHint: 'Bir örnek seçildiğinde ölçüler ve malzeme o örneğin değerleriyle dolar; hedef empedans olduğu gibi kalır. Değerleri sonra tek tek değiştirebilirsiniz.',
    dfv_exBga10: 'BGA altında via çifti, adım 1,0 mm',
    dfv_exBga08: 'BGA altında via çifti, adım 0,8 mm',
    dfv_exPaper: 'Makaledeki 26 katmanlı test kartı',
    dfv_exOwn: 'Kendi değerlerim',
    dfv_secPair: 'Via çifti',
    dfv_d: 'Matkap çapı (d)',
    dfv_dInfo: 'Viayı açan matkabın çapı, yani kaplanmış gövdenin dış çapı. Bitmiş delik çapı değildir: kaplama deliği daralttığı için matkap bitmiş delikten büyüktür. Hangi matkabın kullanılacağını PCB üreticinize sorun.',
    dfv_s: 'Via aralığı, merkezden merkeze (s)',
    dfv_secAp: 'Düzlem açıklığı (antipad)',
    dfv_ap: 'Açıklığın biçimi',
    dfv_apInfo: 'Yuvarlak: her vianın çevresinde ayrı bir yuvarlak açıklık vardır. Oval: her vianın çevresinde ayrı bir oval (ya da dikdörtgen) açıklık vardır. Ortak oval: tek bir açıklık iki viayı birlikte sarar; hesapta her via bu açıklığın yarısını görür (b = B / 2).',
    dfv_apRound: 'Yuvarlak',
    dfv_apOval: 'Oval',
    dfv_apShared: 'Ortak oval',
    dfv_a: 'Açıklık çapı (A)',
    dfv_ow: 'Açıklık, iki viayı birleştiren doğrultuda (b)',
    dfv_oh: 'Açıklık, buna dik doğrultuda (W′)',
    dfv_sl: 'Ortak açıklığın toplam boyu (B)',
    dfv_slInfo: 'Boy, iki viayı birleştiren doğrultuda ölçülür ve iki viayı birden içine alır; en buna diktir. Hesapta her via bu boyun yarısını görür (b = B / 2).',
    dfv_sh: 'Ortak açıklığın eni (W′)',
    dfv_secMat: 'Malzeme',
    dfv_er: 'Dielektrik sabiti, veri sayfasından (Dkz)',
    dfv_erInfo: 'Laminatın veri sayfasındaki dielektrik sabiti. Bu değer, alan karta dikken ölçülür (Dkz). İki via arasındaki alan ise kart düzleminin içindedir; cam elyaf takviyeli laminatlarda o yöndeki değer daha yüksektir ve aşağıdaki anizotropi ile hesaba katılır.',
    dfv_ani: 'Anizotropi (düzlem içi Dk’nin fazlası)',
    dfv_aniInfo: 'Cam elyaf takviyeli laminatlarda kart düzlemi içindeki dielektrik sabiti (Dkxy), veri sayfasındaki değerden %15–20 yüksektir; yöntemin yazarları %18 kullanır. Takviyesiz, homojen bir malzeme için 0 girin.',
    dfv_secTarget: 'Hedef',
    dfv_zt: 'Hedef diferansiyel empedans (Zt)',
    dfv_tol: 'Hedefin toleransı (±)',
    dfv_secStub: 'Saplama (stub) ve gecikme',
    dfv_secStubNote: 'Üç alan da boş bırakılabilir. Saplama uzunluğu çeyrek dalga rezonansını, bit hızı Nyquist frekansını ve saplama kuralını, uzunluk ise via boyunca gecikmeyi verir.',
    dfv_stub: 'Saplama (stub) uzunluğu',
    dfv_stubInfo: 'Sinyalin ayrıldığı katmandan sonra kalan, kullanılmayan via gövdesi. Çeyrek dalga boyunda rezonansa girer ve o frekansın çevresinde sinyali zayıflatır. Arka delme (back-drill) ya da kör via ile kısaltılır.',
    dfv_br: 'Bit hızı',
    dfv_len: 'Sinyalin viada kat ettiği uzunluk',

    dfv_zdiff: 'Diferansiyel empedans Zdiff',
    dfv_heroZ: 'çok düzlemli kart için tahmin · Zvia = {zvia} · hedefe göre {dev}',
    dfv_dkeff: 'Etkin dielektrik sabiti Dkeff',
    dfv_heroDk: 'gecikme {t}',
    dfv_zvia: 'Tek mod (odd-mode) empedansı Zvia (via başına)',
    dfv_dev: 'Hedeften sapma (Zdiff / Zt − 1)',
    dfv_devSub: '{dev} · hedef {zt} ± {tol}: {min} … {max}',
    dfv_ztwin: 'Düzlemsiz üst sınır: iki telli hat Ztwin',
    dfv_delay: 'Birim uzunluk başına gecikme t′',
    dfv_dkxy: 'Düzlem içi dielektrik sabiti Dkxy',
    dfv_dkavg: 'Ortalama dielektrik sabiti Dkavg',
    dfv_lp: 'Tek mod endüktansı L′ (birim uzunluk başına)',
    dfv_cp: 'Tek mod kapasitesi C′ (birim uzunluk başına)',
    dfv_ratio: 'Açıklığın en-boy oranı (büyük ölçü : küçük ölçü)',
    dfv_between: 'Zdiff, gövde boyunca sık aralıklı çok sayıda düzlem bulunan bir kart içindir. Düzlemi az, düzlemler arası dielektriği kalın bir kartta gerçek empedans iki değerin arasında kalır: {z} (çok düzlem) ile {zt} (hiç düzlem olmadan iki telli hat).',
    dfv_betweenOver: 'Bu ölçülerle model, hiç düzlem yokken geçerli olan iki telli hat sınırını ({zt}) aşıyor. Gerçek empedans bu sınırı geçemez; sonucu {zt} ile sınırlı sayın.',
    dfv_ratioInfo: 'Açıklığın en-boy oranı {r}. Yazarların alan çözücüyle karşılaştırmasında formülün verdiği Dkeff, 1,2 : 1’e kadar yaklaşık %1, 1,4 : 1’de yaklaşık %5, 1,5 : 1’de yaklaşık %7,5 düşük çıkmıştır; empedans da buna bağlı olarak biraz yüksek görünür.',
    dfv_blkCheck: 'Kontroller',
    dfv_cTarget: 'Zdiff hedef aralığında: {min} … {max}',
    dfv_cStub: 'Saplama ≤ {lim} (7,62 mm / bit hızı kuralı)',
    dfv_blkFit: 'Hedefi veren açıklık',
    dfv_fitA: '{zt} için yuvarlak açıklık çapı (At)',
    dfv_fitYes: 'İki açıklık via aralığına ({s}) sığar: aralarında {gap} genişliğinde bakır kalır.',
    dfv_fitNo: 'Bu çap via aralığından ({s}) küçük değil: iki ayrı açıklık birleşir. Hedefe, iki viayı saran ortak bir açıklıkla, daha büyük bir via aralığıyla ya da daha küçük bir matkapla yaklaşılır.',
    dfv_fitNote: 'Modelde açıklık yalnızca (W′ + b) / 2 ortalamasıyla yer alır: bu ortalaması {a} olan oval ya da ortak bir açıklık aynı empedansı verir (ortak açıklıkta b, toplam boyun yarısıdır).',
    dfv_fitNone: 'Bu hedef için gereken açıklık anlamsız ölçüde büyük çıkıyor; hedef empedansı kontrol edin.',
    dfv_blkStub: 'Saplama ve gecikme',
    dfv_f0: 'Saplamanın çeyrek dalga rezonansı f0',
    dfv_fn: 'Nyquist frekansı fN (bit hızının yarısı)',
    dfv_f0n: 'f0 / fN',
    dfv_lmax: 'Kurala göre en uzun saplama (7,62 mm / bit hızı)',
    dfv_td: 'Via boyunca gecikme',
    dfv_stubNote: 'Saplama, rezonans frekansı f0 çevresinde iletimde derin bir çentik açar; f0 Nyquist frekansından ne kadar yukarıdaysa etkisi o kadar azdır. Bit hızı başına 7,62 mm (300 mil), yöntemin yazarının pratik kuralıdır.',
    dfv_blkNotes: 'Notlar',
    dfv_n1: 'Kapasite modeli, gövde boyunca sık aralıklı çok sayıda düzlem ister (kalın, çok katmanlı kartlar ve backplane’ler). Az düzlemli bir kartta gerçek empedans, bu sonuç ile iki telli hat sınırı arasında kalır.',
    dfv_n2: 'Padler hesaba katılmaz: bağlantısı olmayan (işlevsiz) iç katman padlerinin kaldırıldığı varsayılır. Çiftin yanındaki toprak dönüş viaları da modelde yoktur; oysa gerçek empedans onlara duyarlıdır.',
    dfv_n3: 'Yazarlar formülü Dk = 1 için 3 boyutlu alan çözücüyle karşılaştırmıştır: Dkeff, en-boy oranı 1,2 : 1’e kadar olan açıklıklarda yaklaşık %1, 1,4 : 1’de yaklaşık %5, 1,5 : 1’de yaklaşık %7,5 farklıdır (uzun ovallerde formül daha düşük Dkeff, yani daha yüksek empedans verir). Ayrıca 26 katmanlı tek bir kartta, yaklaşık 13 GHz’e kadar ölçümle karşılaştırılmıştır.',
    dfv_n4: 'Yazarlar yöntemi bir ilk yaklaşım olarak sunar; empedans payı az olduğunda 3 boyutlu alan çözücü önerirler.',
    dfv_n5: 'Yöntemin yazarına göre Saturn PCB Toolkit’in diferansiyel via hesabı da aynı denklemleri kullanır; bu yüzden makaledeki örnekte iki araç aynı sonucu verir.',

    ok_dfv_target: 'Zdiff = {z}; hedef {zt} ± {tol} aralığının ({min} … {max}) içinde.',
    warn_dfv_low: 'Zdiff = {z}; hedef aralığının ({min} … {max}) altında. Empedansı yükseltmek için düzlem açıklığını büyütün, via aralığını artırın ya da daha küçük bir matkap seçin.',
    warn_dfv_high: 'Zdiff = {z}; hedef aralığının ({min} … {max}) üstünde. Empedansı düşürmek için düzlem açıklığını küçültün, via aralığını azaltın ya da daha büyük bir matkap seçin.',
    warn_dfv_overlap: 'Ayrı çizilen iki açıklık birbirine değiyor ya da üst üste biniyor ({v}, via aralığı {s}): gerçekte tek bir açıklık oluşur. Biçim olarak “Ortak oval” seçin ve açıklığın toplam boyunu girin.',
    warn_dfv_ratio: 'Açıklığın en-boy oranı {r}; 1,5 : 1’in üstünde. Yazarlar formülü alan çözücüyle yalnızca 1,5 : 1’e kadar karşılaştırmıştır; orada bile formül Dkeff’i yaklaşık %7,5 düşük, yani empedansı yüksek veriyordu. Bu oranın ötesinde sonuca güvenmeyin.',
    warn_dfv_overTwin: 'Açıklık via aralığına göre çok büyük: model, hiç düzlem yokken geçerli olan iki telli hat sınırından ({zt}) yüksek bir empedans veriyor. Gerçek empedans bu sınırı aşamaz; üst sınır olarak {zt} alın.',
    warn_dfv_stubLong: 'Saplama {l}; {br} için 7,62 mm / bit hızı kuralının verdiği {lim} sınırından uzun. Saplamayı arka delme (back-drill) ya da kör via ile kısaltın.',
    err_dfv_positive: 'Matkap çapı, via aralığı ve açıklık ölçüleri sıfırdan büyük birer sayı olmalı.',
    err_dfv_touch: 'Via aralığı matkap çapından büyük olmalı: s ≤ d olduğunda iki via gövdesi birbirine değer.',
    err_dfv_opening: 'Açıklığın her ölçüsü matkap çapından büyük olmalı: aksi halde düzlem via gövdesine değer.',
    err_dfv_shared: 'Ortak açıklığın toplam boyu, via aralığı ile matkap çapının toplamından (s + d) büyük olmalı: aksi halde açıklık iki gövdeyi birden içine almaz.',
    err_dfv_dk: 'Dielektrik sabiti 1 ya da daha büyük, anizotropi sıfır ya da pozitif bir sayı olmalı.',
    err_dfv_target: 'Hedef empedans sıfırdan büyük, tolerans %0 ile %100 arasında (%100 hariç) olmalı.',
    err_dfv_optional: 'Saplama uzunluğu, bit hızı ve via uzunluğu, girildiyse, sıfırdan büyük birer sayı olmalı.',
    err_dfv_range: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor ya da anlamını yitiriyor; girdileri kontrol edin.',

    dfv_sB: 'Her vianın gördüğü açıklık: ortak açıklığın yarısı',
    dfv_sK: 'İki telli hat terimi K',
    dfv_sG: 'Koaksiyel hat terimi G',
    dfv_sLc: 'Kontrol: √(L′ / C′)',
    dfv_stepLc: '5,08 nH/in ve 1,41 pF/in yuvarlanmış sabitlerdir; sonuç bu yüzden 60 katsayılı formülün verdiği Zvia’dan yaklaşık %0,04 farklıdır. Zvia olarak 60 katsayılı formülün sonucu kullanılır.',
    dfv_sZmin: 'Hedef aralığının alt sınırı',
    dfv_sZmax: 'Hedef aralığının üst sınırı',
    dfv_sCmp: 'Hedef aralığıyla karşılaştırma',
    dfv_sFit: 'Hedefi veren yuvarlak açıklık çapı',
    dfv_sFitCmp: 'Via aralığıyla karşılaştırma',
    dfv_sStubCmp: 'Saplama kuralıyla karşılaştırma',
    dfv_stepsNote: 'Adımlarda uzunluklar mm olarak yazılır; K ve G birimsizdir. Tabloya bakılan bir adım yoktur: bütün değerler girdilerden hesaplanır.',
    dfv_whC: 'Işık hızı, 299,792 mm/ns',
    dfv_orgL: 'İki via gövdesi diferansiyel sürüldüğünde manyetik alan gövdelerin çevresinde dolanır ve düzlemlerdeki açıklıklardan geçer: düzlemler onu perdelemez. Bu yüzden endüktans, aynı çapta ve aynı aralıkta iki paralel telin (iki telli hat) endüktansından alınır; via başına düşen pay bunun yarısıdır:',
    dfv_orgC: 'Elektrik alan ise gövdeden en yakın iletkene, yani düzlem açıklıklarının kenarlarına gider. Sık aralıklı düzlemler bu yüzden koaksiyel bir hattın dış iletkeni gibi davranır; yuvarlak olmayan açıklık için eliptik koaksiyel hat yaklaşımı (Gunston) kullanılır:',
    dfv_orgZ: 'Kayıpsız her hatta olduğu gibi empedans bu ikisinin oranından çıkar; diferansiyel empedans bunun iki katıdır:',
    dfv_orgLimits: 'Geçerlilik: kapasite modeli gövde boyunca çok sayıda sık düzlem ister; az düzlemli bir kartta gerçek empedans iki telli hat değerine yaklaşır. Padler ve çiftin yanındaki dönüş viaları modelde yoktur. Yazarlar formülü, en-boy oranı 1,5 : 1’e kadar olan açıklıklarda alan çözücüyle karşılaştırmış ve bir ilk yaklaşım olarak sunmuştur.',

    dfv_dgAria: 'Bir düzlem katmanının üstten görünümü: bakır düzlem, içindeki açıklıklar (antipad) ve iki via gövdesi; via aralığı s, matkap çapı d ve açıklık ölçüleri işaretli',
    dfv_dgTitle: 'üstten görünüm · bir düzlem katmanı · ölçekli',
    dfv_dgTitleNts: 'üstten görünüm · bir düzlem katmanı · ölçekli değil',
    dfv_dgPlane: 'bakır düzlem',
    dfv_dgOpen: 'düzlem açıklığı (antipad)',
    dfv_dgVia: 'via gövdesi',
  },
  en: {
    dfv_ex: 'Example',
    dfv_exHint: 'Picking an example fills in its dimensions and material; the target impedance stays as it is. Every value can be changed afterwards.',
    dfv_exBga10: 'Via pair under a BGA, 1.0 mm pitch',
    dfv_exBga08: 'Via pair under a BGA, 0.8 mm pitch',
    dfv_exPaper: 'The 26-layer test board of the paper',
    dfv_exOwn: 'My own values',
    dfv_secPair: 'Via pair',
    dfv_d: 'Drill diameter (d)',
    dfv_dInfo: 'The diameter of the drill that makes the via, that is, the outer diameter of the plated barrel. It is not the finished hole: plating narrows the hole, so the drill is larger than the finished hole. Ask your fabricator which drill will be used.',
    dfv_s: 'Via pitch, centre to centre (s)',
    dfv_secAp: 'Plane opening (antipad)',
    dfv_ap: 'Shape of the opening',
    dfv_apInfo: 'Round: each via has its own round opening. Oval: each via has its own oval (or rectangular) opening. Shared oval: one opening surrounds both vias; in the calculation each via sees half of it (b = B / 2).',
    dfv_apRound: 'Round',
    dfv_apOval: 'Oval',
    dfv_apShared: 'Shared oval',
    dfv_a: 'Opening diameter (A)',
    dfv_ow: 'Opening along the line joining the vias (b)',
    dfv_oh: 'Opening across that line (W′)',
    dfv_sl: 'Total length of the shared opening (B)',
    dfv_slInfo: 'The length is measured along the line joining the vias and spans both of them; the width is across it. In the calculation each via sees half of the length (b = B / 2).',
    dfv_sh: 'Width of the shared opening (W′)',
    dfv_secMat: 'Material',
    dfv_er: 'Dielectric constant from the datasheet (Dkz)',
    dfv_erInfo: 'The dielectric constant on the datasheet of the laminate. It is measured with the field normal to the board (Dkz). The field between two vias lies in the plane of the board; in glass-reinforced laminates the value in that direction is higher, which the anisotropy below accounts for.',
    dfv_ani: 'Anisotropy (in-plane Dk above the datasheet value)',
    dfv_aniInfo: 'In glass-reinforced laminates the dielectric constant in the plane of the board (Dkxy) is 15–20 % higher than the datasheet value; the authors of the method use 18 %. Enter 0 for an unreinforced, homogeneous material.',
    dfv_secTarget: 'Target',
    dfv_zt: 'Target differential impedance (Zt)',
    dfv_tol: 'Tolerance of the target (±)',
    dfv_secStub: 'Stub and delay',
    dfv_secStubNote: 'All three fields may stay empty. The stub length gives the quarter-wave resonance, the bit rate the Nyquist frequency and the stub rule, the length the delay through the via.',
    dfv_stub: 'Stub length',
    dfv_stubInfo: 'The unused part of the barrel beyond the layer where the signal leaves. It resonates at a quarter wavelength and attenuates the signal around that frequency. Back-drilling or blind vias shorten it.',
    dfv_br: 'Bit rate',
    dfv_len: 'Length the signal travels in the via',

    dfv_zdiff: 'Differential impedance Zdiff',
    dfv_heroZ: 'estimate for a board with many planes · Zvia = {zvia} · {dev} against the target',
    dfv_dkeff: 'Effective dielectric constant Dkeff',
    dfv_heroDk: 'delay {t}',
    dfv_zvia: 'Odd-mode impedance Zvia (per via)',
    dfv_dev: 'Deviation from the target (Zdiff / Zt − 1)',
    dfv_devSub: '{dev} · target {zt} ± {tol}: {min} … {max}',
    dfv_ztwin: 'Upper limit without planes: twin-rod line Ztwin',
    dfv_delay: 'Delay per length t′',
    dfv_dkxy: 'In-plane dielectric constant Dkxy',
    dfv_dkavg: 'Average dielectric constant Dkavg',
    dfv_lp: 'Odd-mode inductance L′ (per length)',
    dfv_cp: 'Odd-mode capacitance C′ (per length)',
    dfv_ratio: 'Aspect ratio of the opening (larger : smaller dimension)',
    dfv_between: 'Zdiff is for a board with many closely spaced planes along the barrel. On a board with few planes and thick dielectric between them the real impedance lies between the two values: {z} (many planes) and {zt} (twin-rod line with no plane at all).',
    dfv_betweenOver: 'With these dimensions the model exceeds the twin-rod limit ({zt}) that holds with no plane at all. The real impedance cannot pass that limit; treat the result as capped at {zt}.',
    dfv_ratioInfo: 'The aspect ratio of the opening is {r}. In the authors’ comparison with a field solver the Dkeff of the formula came out about 1 % low up to 1.2 : 1, about 5 % at 1.4 : 1 and about 7.5 % at 1.5 : 1; the impedance reads slightly high accordingly.',
    dfv_blkCheck: 'Checks',
    dfv_cTarget: 'Zdiff within the target range: {min} … {max}',
    dfv_cStub: 'Stub ≤ {lim} (rule: 7.62 mm / bit rate)',
    dfv_blkFit: 'Opening that gives the target',
    dfv_fitA: 'Round opening diameter for {zt} (At)',
    dfv_fitYes: 'Two such openings fit inside the via pitch ({s}): a copper web of {gap} is left between them.',
    dfv_fitNo: 'This diameter is not smaller than the via pitch ({s}): two separate openings would merge. The target can be approached with one shared opening around both vias, a larger via pitch or a smaller drill.',
    dfv_fitNote: 'The model sees the opening only through the mean (W′ + b) / 2: an oval or a shared opening whose mean is {a} gives the same impedance (in a shared opening b is half of the total length).',
    dfv_fitNone: 'The opening this target would need is absurdly large; check the target impedance.',
    dfv_blkStub: 'Stub and delay',
    dfv_f0: 'Quarter-wave resonance of the stub f0',
    dfv_fn: 'Nyquist frequency fN (half the bit rate)',
    dfv_f0n: 'f0 / fN',
    dfv_lmax: 'Longest stub by the rule (7.62 mm / bit rate)',
    dfv_td: 'Delay through the via',
    dfv_stubNote: 'Around its resonance f0 the stub cuts a deep notch into the transmission; the further f0 lies above the Nyquist frequency, the less it matters. 7.62 mm (300 mil) per Gbit/s is the rule of thumb of the author of the method.',
    dfv_blkNotes: 'Notes',
    dfv_n1: 'The capacitance model needs many closely spaced planes along the barrel (thick multilayer boards and backplanes). On a board with few planes the real impedance lies between this result and the twin-rod limit.',
    dfv_n2: 'Pads are not modelled: non-functional inner-layer pads are assumed to be removed. Ground return vias next to the pair are not modelled either, although the real impedance is sensitive to them.',
    dfv_n3: 'The authors compared the formula with a 3-D field solver for Dk = 1: Dkeff differs by about 1 % for openings up to 1.2 : 1, about 5 % at 1.4 : 1 and about 7.5 % at 1.5 : 1 (for long ovals the formula gives a lower Dkeff, that is, a higher impedance). It was also compared with measurements on one 26-layer board up to about 13 GHz.',
    dfv_n4: 'The authors present the method as a first approximation and recommend a 3-D field solver when the impedance margin is small.',
    dfv_n5: 'According to the author of the method, the differential via calculator of Saturn PCB Toolkit uses the same equations; the two tools therefore agree on the example of the paper.',

    ok_dfv_target: 'Zdiff = {z}; inside the target range {zt} ± {tol} ({min} … {max}).',
    warn_dfv_low: 'Zdiff = {z}; below the target range ({min} … {max}). To raise the impedance enlarge the plane opening, increase the via pitch or choose a smaller drill.',
    warn_dfv_high: 'Zdiff = {z}; above the target range ({min} … {max}). To lower the impedance reduce the plane opening, decrease the via pitch or choose a larger drill.',
    warn_dfv_overlap: 'The two openings drawn separately touch or overlap ({v}, via pitch {s}): in fact they form one opening. Choose the shape “Shared oval” and enter the total length of the opening.',
    warn_dfv_ratio: 'The aspect ratio of the opening is {r}, above 1.5 : 1. The authors compared the formula with a field solver only up to 1.5 : 1; even there it gave a Dkeff about 7.5 % low, that is, an impedance that is too high. Do not rely on the result beyond that ratio.',
    warn_dfv_overTwin: 'The opening is very large for this via pitch: the model gives more than the twin-rod limit ({zt}) that holds with no plane at all. The real impedance cannot pass that limit; take {zt} as the upper bound.',
    warn_dfv_stubLong: 'The stub is {l}, longer than the {lim} the rule of 7.62 mm / bit rate allows at {br}. Shorten it by back-drilling or with a blind via.',
    err_dfv_positive: 'Drill diameter, via pitch and the opening dimensions must be numbers greater than zero.',
    err_dfv_touch: 'The via pitch must be larger than the drill diameter: with s ≤ d the two barrels touch.',
    err_dfv_opening: 'Every dimension of the opening must be larger than the drill diameter: otherwise the plane touches the barrel.',
    err_dfv_shared: 'The total length of the shared opening must be larger than the via pitch plus the drill diameter (s + d): otherwise the opening does not contain both barrels.',
    err_dfv_dk: 'The dielectric constant must be 1 or more, the anisotropy zero or a positive number.',
    err_dfv_target: 'The target impedance must be greater than zero, the tolerance between 0 % and 100 % (100 % excluded).',
    err_dfv_optional: 'Stub length, bit rate and via length, when given, must be numbers greater than zero.',
    err_dfv_range: 'With these values the result leaves the number range or stops making sense; check the inputs.',

    dfv_sB: 'Opening as one via sees it: half of the shared opening',
    dfv_sK: 'Twin-rod term K',
    dfv_sG: 'Coaxial term G',
    dfv_sLc: 'Check: √(L′ / C′)',
    dfv_stepLc: '5.08 nH/in and 1.41 pF/in are rounded constants; this is why the result differs by about 0.04 % from the Zvia of the formula with the factor 60. Zvia is taken from the formula with the factor 60.',
    dfv_sZmin: 'Lower limit of the target range',
    dfv_sZmax: 'Upper limit of the target range',
    dfv_sCmp: 'Comparison with the target range',
    dfv_sFit: 'Round opening diameter that gives the target',
    dfv_sFitCmp: 'Comparison with the via pitch',
    dfv_sStubCmp: 'Comparison with the stub rule',
    dfv_stepsNote: 'Lengths in the steps are in mm; K and G have no unit. No step uses a table: every value is calculated from the inputs.',
    dfv_whC: 'Speed of light, 299.792 mm/ns',
    dfv_orgL: 'When the two barrels are driven differentially, the magnetic field circles the barrels and passes through the openings in the planes: the planes do not shield it. The inductance is therefore that of two parallel rods of the same diameter and pitch (a twin-rod line); the share of one via is half of it:',
    dfv_orgC: 'The electric field goes from the barrel to the nearest conductor, the edges of the plane openings. Closely spaced planes therefore act like the outer conductor of a coaxial line; for an opening that is not round the approximation for an elliptic coaxial line (Gunston) is used:',
    dfv_orgZ: 'As in any lossless line the impedance follows from the ratio of the two; the differential impedance is twice that:',
    dfv_orgLimits: 'Validity: the capacitance model needs many closely spaced planes along the barrel; on a board with few planes the real impedance approaches the twin-rod value. Pads and the return vias next to the pair are not in the model. The authors compared the formula with a field solver for openings up to 1.5 : 1 and present it as a first approximation.',

    dfv_dgAria: 'Top view of one plane layer: the copper plane, the openings (antipads) in it and the two via barrels, with the via pitch s, the drill diameter d and the opening dimensions',
    dfv_dgTitle: 'top view · one plane layer · to scale',
    dfv_dgTitleNts: 'top view · one plane layer · not to scale',
    dfv_dgPlane: 'copper plane',
    dfv_dgOpen: 'plane opening (antipad)',
    dfv_dgVia: 'via barrel',
  },
};

const LEN = ['mm', 'mil'];

// Display. A deviation below the target carries a real minus sign.
const n = (x, sig = 4) => fmt(x, sig).replace('-', '−');
const mmT = (x, sig = 4) => `${n(x, sig)} mm`;
const milT = (x, sig = 4) => `${n(x / MM_PER_MIL, sig)} mil`;
const both = (x) => (isImperial() ? `${milT(x)} · ${mmT(x)}` : `${mmT(x)} · ${milT(x)}`);
const short = (x) => (isImperial() ? milT(x, 3) : mmT(x, 3));
const inUnit = (x) => (isImperial() ? milT(x) : mmT(x));
const ohmT = (x, sig = 4) => si(x, 'Ω', sig);
const hzT = (ghz, sig = 4) => si(ghz * 1e9, 'Hz', sig);
const psT = (ps, sig = 4) => si(ps * 1e-12, 's', sig);
const rateT = (x) => `${n(x)} Gbit/s`;
const ratioT = (x) => `${n(x, 3)} : 1`;
/** A value per mm with the same value per inch, the unit of the source. */
const perLen = (x, unit) => `${n(x)} ${unit}/mm · ${n(x * MM_PER_INCH)} ${unit}/in`;
/** A percentage in the current locale (13.29% / %13,29); `signed` adds the plus sign. */
const pctT = (x, signed = false) => new Intl.NumberFormat(locale(), {
  style: 'percent', maximumSignificantDigits: 4, useGrouping: false, signDisplay: signed ? 'exceptZero' : 'auto',
}).format(x / 100).replace('-', '−');

// ---------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------

// An example sets the whole geometry and the material, so it does not depend on what
// was entered before; the target stays as entered. The openings of the two shapes an
// example does not use are filled in to match, so that changing the shape afterwards
// starts from numbers that can be built (for the test board: a round opening as wide
// as its oval is along the pair, and a shared one of twice that length).
const EXAMPLES = {
  bga10: { d: 0.25, s: 1, ap: 'round', a: 0.8, ow: 0.8, oh: 1.1, sl: 1.8, sh: 0.9, er: 4.3, ani: ANISOTROPY_PCT },
  bga08: { d: 0.2, s: 0.8, ap: 'round', a: 0.65, ow: 0.65, oh: 0.9, sl: 1.45, sh: 0.75, er: 4.3, ani: ANISOTROPY_PCT },
  paper: {
    d: 28, d_u: 'mil', s: 59, s_u: 'mil', ap: 'oval', ow: 53, ow_u: 'mil', oh: 73, oh_u: 'mil',
    a: 53, a_u: 'mil', sl: 106, sl_u: 'mil', sh: 73, sh_u: 'mil', er: 3.65, ani: 18,
  },
};
const DEFAULT = EXAMPLES.bga10;

// ---------------------------------------------------------------------------
// Diagram: top view of one plane layer with its opening(s) and the two barrels
// ---------------------------------------------------------------------------

const clamp = (x, lo, hi) => (x > hi ? hi : x >= lo ? x : lo);
const n1 = (x) => Math.round(x * 10) / 10;

/** Without a result: the default pair with the chosen opening shape, labelled with symbols. */
function sketch(v) {
  const shape = SHAPES.includes(v?.ap) ? v.ap : 'round';
  return diffVia({
    shape,
    drillMm: DEFAULT.d,
    pitchMm: DEFAULT.s,
    openingMm: DEFAULT.a,
    alongMm: shape === 'shared' ? DEFAULT.sl : DEFAULT.ow,
    acrossMm: shape === 'shared' ? DEFAULT.sh : DEFAULT.oh,
    dkZ: DEFAULT.er,
  });
}

function draw(g, live) {
  const CX = 234; // centre of the pair
  const CY = 120;
  const MAXW = 220; // room along the pair
  const MAXH = 100; // room across it
  const round = g.shape === 'round';
  const shared = g.shape === 'shared';
  const d = g.drillMm;
  const s = g.pitchMm;
  const lenMm = shared ? g.totalAlongMm : g.bMm; // length of one drawn opening along the pair
  // To scale; with extreme proportions the smallest shapes are kept visible.
  const k = Math.min(MAXW / (shared ? Math.max(lenMm, s + d) : s + Math.max(lenMm, d)), MAXH / Math.max(g.wMm, d));
  const dPx = clamp(d * k, 5, MAXH - 6);
  const sPx = clamp(s * k, dPx + 3, MAXW);
  const wPx = clamp(g.wMm * k, dPx + 4, MAXH);
  const bPx = round ? wPx : shared ? clamp(lenMm * k, sPx + dPx + 4, MAXW + 12) : clamp(lenMm * k, dPx + 4, MAXW);
  const exact = (px, mm) => Math.abs(px - mm * k) < 0.05;
  const toScale = exact(dPx, d) && exact(sPx, s) && exact(wPx, g.wMm) && exact(bPx, lenMm);

  const xL = CX - sPx / 2;
  const xR = CX + sPx / 2;
  const half = shared ? bPx / 2 : (sPx + bPx) / 2; // half of the drawn extent along the pair
  const top = CY - wPx / 2;
  const bottom = CY + wPx / 2;
  const cls = live ? 'val' : 'sym';
  const lbl = (sym, mm) => (live ? `${sym} = ${short(mm)}` : sym);

  // The plane, the opening(s) cut out of it, and the two barrels.
  const rx = ` rx="${n1(Math.min(bPx, wPx) / 2)}"`;
  const openings = (c) => (round
    ? circle(xL, CY, bPx / 2, c) + circle(xR, CY, bPx / 2, c)
    : shared
      ? rect(CX - bPx / 2, top, bPx, wPx, c, rx)
      : rect(xL - bPx / 2, top, bPx, wPx, c, rx) + rect(xR - bPx / 2, top, bPx, wPx, c, rx));
  const barrel = (x) => circle(x, CY, dPx / 2, 'cu') + (dPx >= 9 ? circle(x, CY, dPx * 0.3, 'hole') : '');
  let b = rect(16, 24, 448, 192, 'cu plane') + openings('diel') + openings('line') + barrel(xL) + barrel(xR);

  // Dimensions: the pitch above, the opening below and at the right, the drill at the left.
  const x0 = shared ? CX - bPx / 2 : xL - bPx / 2;
  b += dimH(xL, xR, top - 12, lbl('s', s), { extFrom: CY - dPx / 2 - 2, cls })
    + dimH(x0, x0 + bPx, bottom + 14, lbl(round ? 'A' : shared ? 'B' : 'b', lenMm), { below: true, extFrom: CY, cls });
  if (!round) b += dimV(top, bottom, CX + half + 14, lbl('W′', g.wMm), { extFrom: CX + half - Math.min(bPx, wPx) / 2, cls });
  b += callout(xL - dPx / 2, CY, CX - half - 14, CY + 4, lbl('d', d), { cls, anchor: 'end' });

  // Caption, the result in one line, legend.
  b += text(8, 14, t(toScale ? 'dfv_dgTitle' : 'dfv_dgTitleNts'), { cls: 'title', anchor: 'start' })
    + text(8, 236, live ? `Zdiff = ${ohmT(g.zDiffOhm)} · Dkeff = ${n(g.dkEff)}` : 'Zvia = √(L′ / C′)', { cls, anchor: 'start' })
    + rect(8, 245, 11, 10, 'cu plane') + text(24, 254, t('dfv_dgPlane'), { anchor: 'start' })
    + rect(104, 245, 11, 10, 'diel') + rect(104, 245, 11, 10, 'line') + text(120, 254, t('dfv_dgOpen'), { anchor: 'start' })
    + circle(319.5, 250, 5.5, 'cu') + circle(319.5, 250, 2.2, 'hole') + text(330, 254, t('dfv_dgVia'), { anchor: 'start' });
  const out = svg(480, 262, b, t('dfv_dgAria'), { wide: true });
  return /NaN|Infinity|undefined/.test(out) ? null : out;
}

function diagram(v, u, r) {
  return (r && draw(r, true)) || draw(sketch(v), false);
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

const REFS = [
  'L. Simonovich, E. Bogatin, Y. Cao, "Differential Via Modeling Methodology", IEEE Trans. CPMT, 2011 (doi 10.1109/TCPMT.2010.2103313)',
  'L. Simonovich, "The Poor Man’s PCB Via Modeling Methodology", design note, 2011',
  'M. A. R. Gunston, Microwave Transmission Line Impedance Data (elliptic coaxial line)',
];

// The engine works in mm, so the steps use mm whatever unit a length was entered in.
const nq = (x, sig = 6) => tx(n(x, sig));
const mmq = (x, sig = 7) => tx(mmT(x, sig));
const ohmq = (x, sig = 5) => tx(ohmT(x, sig));
const pq = (x) => tx(`${n(x)} %`);
const sq = (s) => `{(${s})}^{2}`;

function dfvSteps(r) {
  const round = r.shape === 'round';
  const shared = r.shape === 'shared';
  const tg = r.target;
  const st = r.stub;
  const d = mmq(r.drillMm);
  const s = mmq(r.pitchMm);
  const K = nq(r.twinTerm);
  const G = nq(r.coaxTerm);
  const dkAvg = nq(r.dkAvg);
  const dkEff = nq(r.dkEff);
  const c = tx(`${n(C_MM_PER_NS, 6)} mm/ns`);
  const inch = tx(`${n(MM_PER_INCH)} mm/in`);
  const lp = tx(`${n(r.lNhMm, 6)} nH/mm`);
  const cp = tx(`${n(r.cPfMm, 6)} pF/mm`);
  const delay = tx(`${n(r.delayPsMm, 6)} ps/mm`);
  const zt = ohmq(tg.ohm, 6);
  const hasStub = !!st && st.lengthMm !== null;
  const hasRate = !!st && st.bitRateGbps !== null;
  const rate = hasRate ? tx(rateT(st.bitRateGbps)) : '';
  const f0 = hasStub ? tx(hzT(st.f0GHz, 5)) : '';
  const fN = hasRate ? tx(hzT(st.nyquistGHz, 5)) : '';
  return steps([
    { label: 'dfv_dkxy', sym: 'Dk_{xy} = Dk_z \\cdot (1 + a_{xy})', num: `${nq(r.dkZ)} \\cdot (1 + ${pq(r.anisotropyPct)})`, res: nq(r.dkXy) },
    { label: 'dfv_dkavg', sym: 'Dk_{avg} = \\frac{Dk_{xy} + Dk_z}{2}', num: `\\frac{${nq(r.dkXy)} + ${nq(r.dkZ)}}{2}`, res: dkAvg },
    { label: 'dfv_sK', sym: 'K = \\cosh^{−1}(\\frac{s}{d})', num: `\\cosh^{−1}(\\frac{${s}}{${d}})`, res: K },
    shared && { label: 'dfv_sB', sym: 'b = \\frac{B}{2}', num: `\\frac{${mmq(r.totalAlongMm)}}{2}`, res: mmq(r.bMm) },
    round
      ? { label: 'dfv_sG', sym: 'G = \\ln\\frac{A}{d}', num: `\\ln\\frac{${mmq(r.openingMm)}}{${d}}`, res: G }
      : { label: 'dfv_sG', sym: 'G = \\ln\\frac{W′ + b}{2 \\cdot d}', num: `\\ln\\frac{${mmq(r.wMm)} + ${mmq(r.bMm)}}{2 \\cdot ${d}}`, res: G },
    { label: 'dfv_lp', sym: `L′ = \\frac{${n(L_NH_PER_INCH)} \\cdot K}{${n(MM_PER_INCH)}}`,
      num: `\\frac{${tx(`${n(L_NH_PER_INCH)} nH/in`)} \\cdot ${K}}{${inch}}`, res: lp },
    { label: 'dfv_cp', sym: `C′ = \\frac{${n(C_PF_PER_INCH)} \\cdot Dk_{avg}}{${n(MM_PER_INCH)} \\cdot G}`,
      num: `\\frac{${tx(`${n(C_PF_PER_INCH)} pF/in`)} \\cdot ${dkAvg}}{${inch} \\cdot ${G}}`, res: cp },
    { label: 'dfv_sLc', sym: '\\sqrt{\\frac{L′}{C′}}', num: `\\sqrt{\\frac{${lp}}{${cp}}}`, res: ohmq(r.zLcOhm), note: 'dfv_stepLc' },
    { label: 'dfv_zvia', sym: 'Z_{via} = \\frac{60}{\\sqrt{Dk_{avg}}} \\cdot \\sqrt{K \\cdot G}',
      num: `\\frac{${tx('60 Ω')}}{\\sqrt{${dkAvg}}} \\cdot \\sqrt{${K} \\cdot ${G}}`, res: ohmq(r.zViaOhm) },
    { label: 'dfv_zdiff', sym: 'Z_{diff} = 2 \\cdot Z_{via}', num: `2 \\cdot ${ohmq(r.zViaOhm, 6)}`, res: ohmq(r.zDiffOhm) },
    { label: 'dfv_dkeff', sym: 'Dk_{eff} = Dk_{avg} \\cdot \\frac{K}{G}', num: `${dkAvg} \\cdot \\frac{${K}}{${G}}`, res: nq(r.dkEff, 5) },
    { label: 'dfv_ztwin', sym: 'Z_{twin} = \\frac{120}{\\sqrt{Dk_{avg}}} \\cdot K', num: `\\frac{${tx('120 Ω')}}{\\sqrt{${dkAvg}}} \\cdot ${K}`, res: ohmq(r.zTwinOhm) },
    { label: 'dfv_delay', sym: 't′ = \\frac{\\sqrt{Dk_{eff}}}{c}', num: `\\frac{\\sqrt{${dkEff}}}{${c}}`, res: tx(`${n(r.delayPsMm, 5)} ps/mm`) },
    { label: 'dfv_sZmin', sym: 'Z_{min} = Z_t \\cdot (1 − p)', num: `${zt} \\cdot (1 − ${pq(tg.tolPct)})`, res: ohmq(tg.minOhm) },
    { label: 'dfv_sZmax', sym: 'Z_{max} = Z_t \\cdot (1 + p)', num: `${zt} \\cdot (1 + ${pq(tg.tolPct)})`, res: ohmq(tg.maxOhm) },
    { label: 'dfv_sCmp', sym: tg.status === 'low'
      ? `Z_{diff} = ${ohmq(r.zDiffOhm)} < Z_{min} = ${ohmq(tg.minOhm)}`
      : tg.status === 'high'
        ? `Z_{diff} = ${ohmq(r.zDiffOhm)} > Z_{max} = ${ohmq(tg.maxOhm)}`
        : `Z_{min} = ${ohmq(tg.minOhm)} \\le Z_{diff} = ${ohmq(r.zDiffOhm)} \\le Z_{max} = ${ohmq(tg.maxOhm)}` },
    r.fit.openingMm !== null && { label: 'dfv_sFit', sym: `A_t = d \\cdot \\exp(\\frac{${sq('\\frac{Z_t}{2} \\cdot \\frac{\\sqrt{Dk_{avg}}}{60}')}}{K})`,
      num: `${d} \\cdot \\exp(\\frac{${sq(`\\frac{${zt}}{2} \\cdot \\frac{\\sqrt{${dkAvg}}}{${tx('60 Ω')}}`)}}{${K}})`, res: mmq(r.fit.openingMm, 5) },
    r.fit.openingMm !== null && { label: 'dfv_sFitCmp', sym: `A_t = ${mmq(r.fit.openingMm, 5)} ${r.fit.fits ? '<' : '\\ge'} s = ${s}` },
    hasStub && { label: 'dfv_f0', sym: 'f_0 = \\frac{c}{4 \\cdot ℓ_s \\cdot \\sqrt{Dk_{eff}}}', num: `\\frac{${c}}{4 \\cdot ${mmq(st.lengthMm)} \\cdot \\sqrt{${dkEff}}}`, res: f0 },
    hasRate && { label: 'dfv_fn', sym: 'f_N = \\frac{BR}{2}', num: `\\frac{${rate}}{2}`, res: fN },
    hasStub && hasRate && { label: 'dfv_f0n', sym: '\\frac{f_0}{f_N}', num: `\\frac{${f0}}{${fN}}`, res: nq(st.f0OverNyquist, 4) },
    hasRate && { label: 'dfv_lmax', sym: `ℓ_{max} = \\frac{${tx(`${n(STUB_MM_PER_GBPS)} mm·Gbit/s`)}}{BR}`,
      num: `\\frac{${tx(`${n(STUB_MM_PER_GBPS)} mm·Gbit/s`)}}{${rate}}`, res: mmq(st.ruleMm, 5) },
    hasStub && hasRate && { label: 'dfv_sStubCmp', sym: `ℓ_s = ${mmq(st.lengthMm)} ${st.pass ? '\\le' : '>'} ℓ_{max} = ${mmq(st.ruleMm, 5)}` },
    r.through && { label: 'dfv_td', sym: 't_d = ℓ_v \\cdot t′', num: `${mmq(r.through.lengthMm)} \\cdot ${delay}`, res: tx(psT(r.through.delayPs, 5)) },
  ], {
    note: 'dfv_stepsNote',
    refs: REFS,
    where: [
      ['d', 'dfv_d', 'd'],
      ['s', 'dfv_s', 's'],
      round && ['A', 'dfv_a', 'a'],
      r.shape === 'oval' && ['b', 'dfv_ow', 'ow'],
      r.shape === 'oval' && ['W′', 'dfv_oh', 'oh'],
      shared && ['B', 'dfv_sl', 'sl'],
      shared && ['W′', 'dfv_sh', 'sh'],
      ['Dk_z', 'dfv_er', 'er'],
      ['a_{xy}', 'dfv_ani', 'ani'],
      ['Z_t', 'dfv_zt', 'zt'],
      ['p', 'dfv_tol', 'tol'],
      ['c', 'dfv_whC'],
      hasStub && ['ℓ_s', 'dfv_stub', 'stub'],
      hasRate && ['BR', 'dfv_br', 'br'],
      r.through && ['ℓ_v', 'dfv_len', 'len'],
    ],
  });
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const note = (key, vars) => `<p class="note">${esc(t(key, vars))}</p>`;

function render(r) {
  if (!r.ok) return invalid(r.errors);
  const tg = r.target;
  const st = r.stub;
  const fit = r.fit;
  const hasStub = !!st && st.lengthMm !== null;
  const hasRate = !!st && st.bitRateGbps !== null;
  const range = { z: ohmT(r.zDiffOhm), zt: ohmT(tg.ohm), tol: pctT(tg.tolPct), min: ohmT(tg.minOhm), max: ohmT(tg.maxOhm) };
  const twin = { zt: ohmT(r.zTwinOhm) };
  const verdict = tg.pass ? messages('ok', ['dfv_target'], { dfv_target: range }) : '';
  const warn = messages('warn', r.warnings, {
    dfv_low: range,
    dfv_high: range,
    dfv_overlap: { v: `${r.shape === 'round' ? 'A' : 'b'} = ${short(r.bMm)}`, s: short(r.pitchMm) },
    dfv_ratio: { r: ratioT(r.ratio) },
    dfv_overTwin: twin,
    dfv_stubLong: hasStub && hasRate ? { l: short(st.lengthMm), lim: short(st.ruleMm), br: rateT(st.bitRateGbps) } : {},
  });
  return heroes([
    ['dfv_zdiff', siHtml(r.zDiffOhm, 'Ω'), esc(t('dfv_heroZ', { zvia: ohmT(r.zViaOhm), dev: pctT(tg.deviationPct, true) }))],
    ['dfv_dkeff', esc(n(r.dkEff)), esc(t('dfv_heroDk', { t: `${n(r.delayPsMm)} ps/mm` }))],
  ])
    + verdict + warn
    + dfvSteps(r)
    // Why the inductance is that of two rods and the capacitance that of a coaxial line.
    + origin([
      'dfv_orgL',
      { tex: 'L′ = \\frac{μ_0}{2π} \\cdot K, K = \\cosh^{−1}(\\frac{s}{d})' },
      'dfv_orgC',
      { tex: 'C′ = \\frac{2π \\cdot ε_0 \\cdot Dk_{avg}}{G}, G = \\ln\\frac{W′ + b}{2 \\cdot d}' },
      'dfv_orgZ',
      { tex: 'Z_{via} = \\sqrt{\\frac{L′}{C′}} = \\frac{60}{\\sqrt{Dk_{avg}}} \\cdot \\sqrt{K \\cdot G}, Z_{diff} = 2 \\cdot Z_{via}' },
      'dfv_orgLimits',
    ], { refs: REFS })
    + block('results', rows([
      ['dfv_zdiff', esc(ohmT(r.zDiffOhm, 5)), true],
      ['dfv_zvia', esc(ohmT(r.zViaOhm, 5))],
      ['dfv_dev', esc(t('dfv_devSub', { ...range, dev: pctT(tg.deviationPct, true) }))],
      ['dfv_ztwin', esc(ohmT(r.zTwinOhm, 5)), true],
      ['dfv_dkeff', esc(n(r.dkEff, 5)), true],
      ['dfv_delay', esc(perLen(r.delayPsMm, 'ps'))],
      ['dfv_dkxy', esc(n(r.dkXy, 5))],
      ['dfv_dkavg', esc(n(r.dkAvg, 5))],
      ['dfv_lp', esc(perLen(r.lNhMm, 'nH'))],
      ['dfv_cp', esc(perLen(r.cPfMm, 'pF'))],
      r.shape !== 'round' && ['dfv_ratio', esc(ratioT(r.ratio))],
    ])
      + (r.aboveTwin ? note('dfv_betweenOver', twin) : note('dfv_between', { z: ohmT(r.zDiffOhm), ...twin }))
      + (r.ratioBand === 'info' ? note('dfv_ratioInfo', { r: ratioT(r.ratio) }) : ''))
    + block('dfv_blkCheck', checks([
      [tg.pass, esc(t('dfv_cTarget', range)), esc(`Zdiff = ${ohmT(r.zDiffOhm)} (${pctT(tg.deviationPct, true)})`)],
      hasStub && hasRate && [st.pass, esc(t('dfv_cStub', { lim: inUnit(st.ruleMm) })), esc(both(st.lengthMm))],
    ]))
    + block('dfv_blkFit', fit.openingMm === null
      ? note('dfv_fitNone')
      : rows([[t('dfv_fitA', { zt: ohmT(tg.ohm) }), esc(both(fit.openingMm)), true, true]])
        + (fit.fits ? note('dfv_fitYes', { s: inUnit(r.pitchMm), gap: inUnit(fit.gapMm) }) : note('dfv_fitNo', { s: inUnit(r.pitchMm) }))
        + note('dfv_fitNote', { a: inUnit(fit.openingMm) }))
    + (st || r.through ? block('dfv_blkStub', rows([
      hasStub && ['dfv_f0', esc(hzT(st.f0GHz)), true],
      hasRate && ['dfv_fn', esc(`${hzT(st.nyquistGHz)} · ${rateT(st.bitRateGbps)}`)],
      hasStub && hasRate && ['dfv_f0n', esc(n(st.f0OverNyquist, 3))],
      hasRate && ['dfv_lmax', esc(both(st.ruleMm))],
      r.through && ['dfv_td', esc(`${psT(r.through.delayPs)} · ${both(r.through.lengthMm)}`), true],
    ]) + (st ? note('dfv_stubNote') : '')) : '')
    + block('dfv_blkNotes', note('dfv_n1') + note('dfv_n2') + note('dfv_n3') + note('dfv_n4') + note('dfv_n5'));
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const shapeIs = (shape) => (v) => v.ap === shape;
const lenField = (key, label, def, extra = {}) => ({ key, type: 'number', label, default: def, units: LEN, pref: 'length', ...extra });

export default {
  id: 'diffvia',
  strings,
  // Parameter plot (ui/sweep.js): results that can be drawn against one input.
  plot: {
    x: ['s', 'd', 'a', 'ow', 'oh', 'sl', 'sh', 'er', 'ani'],
    y: [
      { key: 'zdiff', label: 'dfv_zdiff', unit: 'Ω', get: (r) => r.zDiffOhm },
      { key: 'ztwin', label: 'dfv_ztwin', unit: 'Ω', get: (r) => r.zTwinOhm },
      { key: 'dkeff', label: 'dfv_dkeff', unit: '', get: (r) => r.dkEff },
      { key: 'delay', label: 'dfv_delay', unit: 'ps/mm', get: (r) => r.delayPsMm },
    ],
  },
  diagram,
  render,
  sections: [
    {
      title: 'dfv_secPair',
      fields: [
        { key: 'ex', type: 'select', label: 'dfv_ex', default: 'bga10', hint: 'dfv_exHint',
          options: [
            { value: 'bga10', label: 'dfv_exBga10', set: EXAMPLES.bga10 },
            { value: 'bga08', label: 'dfv_exBga08', set: EXAMPLES.bga08 },
            { value: 'paper', label: 'dfv_exPaper', set: EXAMPLES.paper },
            { value: 'own', label: 'dfv_exOwn' },
          ] },
        lenField('d', 'dfv_d', DEFAULT.d, { info: 'dfv_dInfo' }),
        lenField('s', 'dfv_s', DEFAULT.s),
      ],
    },
    {
      title: 'dfv_secAp',
      fields: [
        { key: 'ap', type: 'choice', label: 'dfv_ap', default: DEFAULT.ap, info: 'dfv_apInfo',
          options: [{ value: 'round', label: 'dfv_apRound' }, { value: 'oval', label: 'dfv_apOval' }, { value: 'shared', label: 'dfv_apShared' }] },
        lenField('a', 'dfv_a', DEFAULT.a, { show: shapeIs('round') }),
        lenField('ow', 'dfv_ow', DEFAULT.ow, { show: shapeIs('oval') }),
        lenField('oh', 'dfv_oh', DEFAULT.oh, { show: shapeIs('oval') }),
        lenField('sl', 'dfv_sl', DEFAULT.sl, { info: 'dfv_slInfo', show: shapeIs('shared') }),
        lenField('sh', 'dfv_sh', DEFAULT.sh, { show: shapeIs('shared') }),
      ],
    },
    {
      title: 'dfv_secMat',
      fields: [
        { key: 'er', type: 'number', label: 'dfv_er', default: DEFAULT.er, min: 1, info: 'dfv_erInfo',
          presets: ['3.0', '3.65', '4.0', '4.3', '4.5'].map((x) => ({ label: x, value: x })) },
        { key: 'ani', type: 'number', label: 'dfv_ani', default: ANISOTROPY_PCT, units: ['pct'], valid: 'nonneg', max: 30, info: 'dfv_aniInfo' },
      ],
    },
    {
      title: 'dfv_secTarget',
      fields: [
        { key: 'zt', type: 'number', label: 'dfv_zt', default: TARGET_OHM, units: ['ohm'],
          presets: [85, 90, 100].map((x) => ({ label: `${x} Ω`, value: x })) },
        { key: 'tol', type: 'number', label: 'dfv_tol', default: TARGET_TOL_PCT, units: ['pct'], valid: 'nonneg', max: 50 },
      ],
    },
    {
      title: 'dfv_secStub',
      optional: true,
      collapsible: true,
      note: 'dfv_secStubNote',
      fields: [
        lenField('stub', 'dfv_stub', '', { optional: true, info: 'dfv_stubInfo' }),
        { key: 'br', type: 'number', label: 'dfv_br', default: '', units: ['Gbit/s'], optional: true },
        lenField('len', 'dfv_len', '', { optional: true }),
      ],
    },
  ],

  compute(v, u) {
    // A required length left empty stays NaN and is reported as an error;
    // an optional field left empty is NaN too and is passed on as "not given".
    const mm = (k) => (lengthUnits.includes(u?.[k]) ? toMm(v[k], u[k]) : NaN);
    const opt = (x) => (Number.isFinite(x) ? x : undefined);
    const shared = v.ap === 'shared';
    return diffVia({
      shape: v.ap,
      drillMm: mm('d'),
      pitchMm: mm('s'),
      openingMm: mm('a'),
      alongMm: shared ? mm('sl') : mm('ow'),
      acrossMm: shared ? mm('sh') : mm('oh'),
      dkZ: v.er,
      anisotropyPct: v.ani,
      targetOhm: v.zt,
      tolPct: v.tol,
      stubMm: opt(mm('stub')),
      bitRateGbps: opt(v.br),
      lengthMm: opt(mm('len')),
    });
  },
};
