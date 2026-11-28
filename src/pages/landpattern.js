import { landPattern, FAMILIES, FAB_TOL_MM, PLACE_TOL_MM, GAP_MIN_MM } from '../engine/landpattern.js';
import { toMm, lengthUnits, MM_PER_MIL } from '../engine/units.js';
import { heroes, rows, block, steps, origin, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, esc } from '../ui/format.js';
import { t } from '../i18n.js';
import { isImperial } from '../prefs.js';
import { svg, rect, path, text, dimH, dimV } from '../ui/svg.js';

const strings = {
  tr: {
    lp_ex: 'Örnek',
    lp_exHint: 'Örnekler tipik paket ölçüleridir; asıl değerleri kullandığınız parçanın veri sayfası belirler.',
    lp_exNone: 'Örnek seçin…',
    lp_exR0603: '0603 (1608) çip direnç',
    lp_exC0402: '0402 (1005) çip kondansatör',
    lp_exSoic8: 'SOIC-8, adım 1,27 mm',
    lp_exQfn32: 'QFN-32, 5 × 5 mm, adım 0,5 mm',
    lp_fam: 'Uç tipi',
    lp_famInfo: 'Lehim payı hedefleri (burun, topuk, yan), courtyard payı ve yuvarlama adımı uç tipine göre tablodan alınır. Çipte ve bacaksız (QFN/DFN) parçada topuk payı hedefi 0’dır. İnce adımlı (fine-pitch) parçalarda yan pay hedefi negatiftir: pad uçtan dar kalır. “Lehim paylarını elle gir” seçeneğinde hedefleri siz yazarsınız.',
    lp_famChip: 'Çip, 0603 (1608) ve büyüğü',
    lp_famChips: 'Çip, 0603’ten küçük',
    lp_famGull: 'Martı kanadı (gull-wing), adım > 0,625 mm',
    lp_famGullf: 'Martı kanadı (gull-wing), adım ≤ 0,625 mm',
    lp_famQfn: 'Bacaksız (QFN/DFN), burun dolgulu',
    lp_famOwn: 'Lehim paylarını elle gir',
    lp_den: 'Yoğunluk seviyesi',
    lp_denInfo: 'En az (C): en küçük padler; çok sıkışık kartlar içindir, lehim ve tamir payı azalır. Nominal (B): çoğu kart için varsayılandır. En çok (A): en büyük padler; elle lehim ve tamir kolaydır.',
    lp_denLeast: 'En az (C)',
    lp_denNom: 'Nominal (B)',
    lp_denMost: 'En çok (A)',
    lp_secPart: 'Parça ölçüleri (veri sayfasından)',
    lp_lmin: 'Toplam uzunluk, en küçük (Lmin)',
    lp_lmax: 'Toplam uzunluk, en büyük (Lmax)',
    lp_lInfo: 'Uçlar dahil toplam uzunluk, burundan buruna: martı kanadı bacaklı parçada karşılıklı bacak uçları arasındaki açıklık, çipte ve QFN’de gövde uzunluğu. Veri sayfasındaki en küçük ve en büyük değeri girin; nominal değer yetmez.',
    lp_sby: 'Topuklar arası uzaklık (S)',
    lp_sbyInfo: 'S, karşılıklı iki ucun iç (topuk) kenarları arasındaki uzaklıktır. Veri sayfaları çoğu zaman S’yi değil uç uzunluğu T’yi verir; o durumda S, L ve T’den hesaplanır. Veri sayfası S’yi en küçük ve en büyük değeriyle veriyorsa doğrudan girin.',
    lp_sbyT: 'L ve T’den hesapla',
    lp_sbyS: 'Doğrudan gir',
    lp_tmin: 'Uç uzunluğu, en küçük (Tmin)',
    lp_tmax: 'Uç uzunluğu, en büyük (Tmax)',
    lp_tInfo: 'Tek bir ucun karta basan uzunluğu: çipte uç kaplamasının, martı kanadı bacakta ayağın, QFN’de alttaki ucun uzunluğu.',
    lp_smin: 'Topuklar arası uzaklık, en küçük (Smin)',
    lp_smax: 'Topuklar arası uzaklık, en büyük (Smax)',
    lp_wmin: 'Uç genişliği, en küçük (Wmin)',
    lp_wmax: 'Uç genişliği, en büyük (Wmax)',
    lp_wInfo: 'Ucun genişliği: çipte gövde genişliği, bacaklı parçada bacak genişliği.',
    lp_e: 'Adım, pitch (e)',
    lp_eHint: 'Yalnızca çok bacaklı parçalarda anlamlıdır: girilirse komşu padler arasında kalan bakır aralığı (e − X) kontrol edilir.',
    lp_secTol: 'Toleranslar ve yuvarlama',
    lp_f: 'Kart üretim toleransı (F)',
    lp_fInfo: 'Bakır desenin kart üzerindeki boyut ve konum toleransı. Bir süreç değeridir; PCB üreticinize sorun. Varsayılan 0,1 mm, KiCad kütüphane üretecinin kullandığı değerdir.',
    lp_p: 'Yerleşim toleransı (P)',
    lp_pInfo: 'Dizgi makinesinin parçayı padlere yerleştirme toleransı. Bir süreç değeridir; dizgi firmanıza sorun. Varsayılan 0,05 mm, KiCad kütüphane üretecinin kullandığı değerdir.',
    lp_scv: 'En büyük S’nin (Smax) seçimi',
    lp_scvInfo: 'L ve T’den hesaplanan S’nin en kötü durum aralığı (Smin … Smax,wc) geniştir; iki uç birbirinden bağımsız olduğu için istatistiksel aralık (CS) daha dardır. “Ortalanmış”: dar aralık en kötü durum aralığının ortasına yerleştirilir. KiCad’in footprint üreteci böyle yapar; sonuç KiCad kütüphanesindeki footprint’lerle aynı çıkar. “Smin + CS”: dar aralık Smin’den başlatılır; padler en uzun ucun iç kenarına kadar uzanır, yani padler uzar ve aradaki aralık küçülür.',
    lp_scvIpc: 'Smin + CS',
    lp_scvCenter: 'Ortalanmış (KiCad kütüphanesi)',
    lp_rnd: 'Z, G ve X yuvarlansın mı?',
    lp_rndInfo: 'Z, G ve X ayrı ayrı, uç tipinin yuvarlama adımının (0,05 mm; 0603’ten küçük çipte 0,02 mm) en yakın katına yuvarlanır; Y ve C yuvarlanmış değerlerden hesaplanır. Yuvarlanmamış değerler de her zaman gösterilir.',
    lp_rndYes: 'Evet',
    lp_rndNo: 'Hayır',
    lp_secOwn: 'Lehim payı hedefleri',
    lp_jt: 'Burun (toe) payı hedefi (JT)',
    lp_jh: 'Topuk (heel) payı hedefi (JH)',
    lp_js: 'Yan (side) payı hedefi (JS)',
    lp_jInfo: 'Negatif değer girilebilir: pad o yönde ucun içinde biter.',
    lp_cy: 'Courtyard payı',
    lp_secCheck: 'Kontrol',
    lp_gmin: 'İzin verilen en küçük pad aralığı',
    lp_gminInfo: 'İki pad arasında (G) ve adım girildiyse komşu padler arasında (e − X) kalması istenen en küçük bakır aralığı. Varsayılan 0,2 mm bir kılavuz değerdir; PCB üreticinizin en küçük bakır aralığına ve lehim maskesi köprüsüne göre değiştirin.',

    lp_land: 'Pad boyutu (X × Y)',
    lp_landSub: 'genişlik X × uzunluk Y',
    lp_centre: 'Pad merkezleri arası uzaklık (C)',
    lp_centreSub: 'pad merkezleri ±{h}',
    ok_lp_gap: 'Padler arası aralık G = {g}; izin verilen en küçük aralık {min}. İki pad ayrı ayrı üretilebilir.',
    err_lp_gapSmall: 'Padler arası aralık G = {g}, izin verilen en küçük aralığın ({min}) altında: lehim köprüsü riski artar, arada lehim maskesi köprüsü kalmayabilir. Topuk payı daha küçük olan seviyeyi (En az, C) deneyin, uç uzunluğu T’yi veri sayfasından doğrulayın ya da veri sayfasında önerilen pad desenini kullanın.',
    err_lp_gapNone: 'G = {g}: iki pad birbirine değiyor ya da üst üste biniyor; bu ölçülerle iki ayrı pad çizilemez. Topuk payı daha küçük olan seviyeyi (En az, C) deneyin, uç uzunluğu T’yi veri sayfasından doğrulayın ya da veri sayfasında önerilen pad desenini kullanın.',
    warn_lp_pitchGap: 'Komşu padler arasında e − X = {gap} bakır aralığı kalıyor; izin verilen en küçük aralık {min}. İnce adımlı parçalarda padler bu yüzden çoğu zaman daraltılır: pad genişliğini küçültün ya da veri sayfasında önerilen pad desenini kullanın.',
    warn_lp_pitchOverlap: 'Pad genişliği X = {x}, adımdan (e = {e}) küçük değil: komşu padler birbirine değer. Adımı ve uç genişliğini kontrol edin; ince adımlı parçalarda padler daraltılır.',
    warn_lp_famPitch: 'Adım {e}: martı kanadı bacaklarda 0,625 mm ve altında ince adım hedefleri, üstünde normal hedefler geçerlidir. Uç tipini adıma göre seçin.',
    warn_lp_toeNeg: 'En uzun parçada (Lmax) burun payı negatif ({v}): uç padin dışına taşar ve burun dolgusu oluşmaz. L ölçülerini ve burun payı hedefini kontrol edin.',
    warn_lp_sideNeg: 'En geniş uçta (Wmax) yan pay negatif ({v}): pad uçtan dar kalır, yan dolgu oluşmaz. Yan pay hedefi negatif olan seçimlerde (ince adım, bacaksız parça, en az seviye) bu bilerek böyledir; öyle değilse W ölçülerini kontrol edin.',
    err_lp_missing: 'L, W ve T (ya da S) ölçüleri sıfırdan büyük; F, P ve en küçük pad aralığı sıfır ya da pozitif birer sayı olmalı.',
    err_lp_order: 'En büyük değer en küçük değerden küçük olamaz: L, T (ya da S) ve W için girilen en küçük ve en büyük değerleri kontrol edin.',
    err_lp_tLong: 'Uç uzunluğu T, toplam uzunluk L için fazla büyük: Smin = Lmin − 2·Tmax sıfır ya da negatif çıkıyor. T tek bir ucun uzunluğudur; değerleri kontrol edin.',
    err_lp_sLong: 'Topuklar arası uzaklık S, toplam uzunluk L’den küçük olmalı (Smin < Lmin ve Smax < Lmax).',
    err_lp_own: 'Burun, topuk ve yan pay hedefleri birer sayı; courtyard payı sıfır ya da pozitif bir sayı olmalı.',
    err_lp_noLand: 'Bu değerlerle pad oluşmuyor: Z, X ve pad uzunluğu Y sıfırdan büyük çıkmalı. Lehim payı hedeflerini ve ölçüleri kontrol edin.',
    err_lp_range: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor; girdileri kontrol edin.',

    lp_rZ: 'Z: iki padin dış kenarları arası',
    lp_rG: 'G: iki pad arasındaki aralık',
    lp_rX: 'X: pad genişliği',
    lp_rY: 'Y: pad uzunluğu, (Z − G) / 2',
    lp_rC: 'C: pad merkezleri arası, (Z + G) / 2',
    lp_raw: '{v} · yuvarlanmamış {raw}',
    lp_notRounded: '{v} · yuvarlanmadı',
    lp_rStep: 'Yuvarlama adımı',
    lp_rGoals: 'Lehim payı hedefleri: burun / topuk / yan',
    lp_rCy: 'Courtyard payı',
    lp_rCourt: 'Courtyard dikdörtgeni',
    lp_rCourtSub: '{a} × {b} · pad deseni ile gövdeden büyük olanı, her yanda {cy} payla',
    lp_rS: 'Topuklar arası uzaklık S, hesapta (en küçük … en büyük)',
    lp_rSwc: '{a} … {b} · en kötü durumda en büyük {wc}',
    lp_rPitchGap: 'Komşu padler arası bakır aralığı (e − X)',
    lp_blkFillets: 'Uç ölçülerdeki parçalarda oluşan lehim payı',
    lp_fToe: 'Burun (toe): en uzun parçada (Lmax) … en kısa parçada (Lmin)',
    lp_fHeel: 'Topuk (heel): en küçük S’de … en büyük S’de (en kötü durum)',
    lp_fSide: 'Yan (side): en geniş uçta (Wmax) … en dar uçta (Wmin)',
    lp_filletNote: 'Pay, pad kenarı ile uç kenarı arasındaki uzaklıktır: burunda (Z − L) / 2, topukta (S − G) / 2, yanda (X − W) / 2. Negatif değer padin o yönde ucun içinde bittiğini gösterir. Tolerans payı ve yuvarlama yüzünden en uç parçada kalan pay hedeften biraz farklı çıkar.',
    lp_blkChecks: 'Kontroller',
    lp_cGap: 'Padler arası aralık G ≥ {min}',
    lp_cPitch: 'Komşu padler arası aralık e − X ≥ {min}',
    lp_cToe: 'En uzun parçada burun payı ≥ 0',
    lp_cSide: 'En geniş uçta yan pay ≥ 0',
    lp_blkNotes: 'Notlar',
    lp_n1: 'Parçanın veri sayfasında önerilen bir pad deseni varsa o önceliklidir. Bu hesap, öneri olmadığında ya da bir öneriyi denetlemek için kullanılır.',
    lp_n2: 'Kapsam: uçları karşılıklı iki kenarda olan parçalar ve iki uçlu çipler. BGA, uçları içeri çekik (pull-back) bacaksız paketler, J bacaklı ve kalıplanmış (moulded) gövdeli parçalar ile termal padler kapsam dışındadır.',
    lp_n3: 'F ve P süreç değerleridir: PCB üreticinize ve dizgi firmanıza sorun. Varsayılanlar KiCad kütüphane üretecinin kullandığı değerlerdir.',
    lp_n4: 'Lehim payı hedefleri tablosu KiCad üretecinin veri dosyalarından alınmıştır; IPC-7351B’nin kendi metniyle karşılaştırılmamıştır.',
    lp_n5: 'Varsayılan ayarlarla hesap, KiCad kütüphanesindeki footprint’leri verir: R_0603_1608Metric (0,80 × 0,95 mm; uzunluk Y × genişlik X, merkezler ±0,825 mm’de) ve SOIC-8 örneğiyle SOIC-8_3.9x4.9mm_P1.27mm (1,95 × 0,60 mm, ±2,475 mm’de).',

    lp_sCl: 'Toplam uzunluğun tolerans aralığı',
    lp_sCt: 'Uç uzunluğunun tolerans aralığı',
    lp_sCw: 'Uç genişliğinin tolerans aralığı',
    lp_sSmin: 'Topuklar arası en küçük uzaklık',
    lp_sSwc: 'Topuklar arası en büyük uzaklık, en kötü durum',
    lp_stepSwc: 'En kötü durum: en uzun parça ile en kısa iki uç bir arada.',
    lp_sStol: 'S’nin istatistiksel tolerans aralığı',
    lp_stepStol: 'S’yi parçanın uzunluğu ve iki uç belirler; iki uç birbirinden bağımsız olduğu için T’nin aralığı iki kez girer.',
    lp_sSmax: 'Hesapta kullanılan en büyük S',
    lp_stepCenter: 'İstatistiksel aralık, en kötü durum aralığının ortasına yerleştirilir (KiCad üretecinin yaptığı gibi).',
    lp_sCs: 'S’nin tolerans aralığı',
    lp_sZr: 'Z, yuvarlama adımına yuvarlanmış',
    lp_sGr: 'G, yuvarlama adımına yuvarlanmış',
    lp_sXr: 'X, yuvarlama adımına yuvarlanmış',
    lp_stepRound: '[ ] en yakın tam sayıya yuvarlar; r yuvarlama adımıdır.',
    lp_sY: 'Pad uzunluğu',
    lp_sC: 'Pad merkezleri arası uzaklık',
    lp_sToe: 'En uzun parçada kalan burun payı',
    lp_sHeel: 'En küçük S’de kalan topuk payı',
    lp_sSide: 'En geniş uçta kalan yan pay',
    lp_sCyL: 'Courtyard uzunluğu',
    lp_sCyW: 'Courtyard genişliği',
    lp_stepCy: 'Pad deseni ile en büyük gövdeden büyük olanı alınır ve her yana courtyard payı eklenir.',
    lp_whR: 'Yuvarlama adımı',
    lp_orgMix: 'Denklem en küçük ve en büyük değerleri bilerek karıştırır. Z en kısa parçadan (Lmin) başlar; üstüne burun payı hedefinin iki katı ve tolerans aralığının tamamı, istatistiksel olarak, eklenir. Böylece pad en uzun parçayı da kapsar; en kısa parçada dolgu hedeften büyük olur:',
    lp_orgG: 'G’de aynı düşünce ters yönde işler: en büyük S’den başlanır, topuk payı hedefinin iki katı ve tolerans payı çıkarılır; aralık küçüldükçe padler içeri doğru uzar. X, Z gibi kurulur:',
    lp_orgRss: 'Toleranslar neden kareleri alınarak toplanır? Parçanın ölçü sapması (C), kart üretiminin sapması (F) ve yerleşim sapması (P) birbirinden bağımsızdır; üçünün aynı anda en uç değerinde olması seyrektir. Düz toplam en kötü durumu verir ve padi gereğinden büyütür; kareler toplamının karekökü daha küçük, gerçekçi bir paydır:',
    lp_orgLimits: 'Sınır: hesap yalnızca bakır padi verir; lehim maskesi ve pasta açıklıkları ayrı kurallarla belirlenir. Lehim payı hedefleri türetilmiş değildir, lehimleme deneyimine dayanan tablo değerleridir.',
    lp_ref1: 'IPC-7351B, Generic Requirements for Surface Mount Design and Land Pattern Standard (yöntem)',
    lp_ref2: 'KiCad footprint üreteci: ipc_pad_size_calculators.py, ipc_definitions.yaml, ipc7351B_smd_two_terminal_chip.yaml (KiCad kütüphanesinde kullanılan denklemler ve lehim payı hedefleri)',

    lp_dgAria: 'İki padin ölçekli üstten görünümü: nominal ölçüleriyle parça ve uçları; Z, G, C, X ve Y ölçüleri işaretli',
    lp_dgTitle: 'üstten görünüm · ölçekli',
    lp_dgLand: 'pad',
    lp_dgTerm: 'uç (nominal)',
    lp_dgBody: 'gövde (nominal)',
    lp_dgEdge: 'gövde kenarı (nominal)',
    lp_dgOverlap: 'padler üst üste biniyor',
  },
  en: {
    lp_ex: 'Example',
    lp_exHint: 'The examples are typical package dimensions; the datasheet of the part you actually use decides.',
    lp_exNone: 'Pick an example…',
    lp_exR0603: '0603 (1608) chip resistor',
    lp_exC0402: '0402 (1005) chip capacitor',
    lp_exSoic8: 'SOIC-8, 1.27 mm pitch',
    lp_exQfn32: 'QFN-32, 5 × 5 mm, 0.5 mm pitch',
    lp_fam: 'Terminal type',
    lp_famInfo: 'The fillet goals (toe, heel, side), the courtyard excess and the round-off step are taken from a table by terminal type. Chips and no-lead parts (QFN/DFN) have a heel goal of 0. Fine-pitch parts have a negative side goal: the land is narrower than the terminal. With “Enter the fillet goals by hand” you set the goals yourself.',
    lp_famChip: 'Chip, 0603 (1608) and larger',
    lp_famChips: 'Chip, smaller than 0603',
    lp_famGull: 'Gull-wing leads, pitch > 0.625 mm',
    lp_famGullf: 'Gull-wing leads, pitch ≤ 0.625 mm',
    lp_famQfn: 'No-lead (QFN/DFN) with a toe fillet',
    lp_famOwn: 'Enter the fillet goals by hand',
    lp_den: 'Density level',
    lp_denInfo: 'Least (C): the smallest lands, for very dense boards; less margin for soldering and rework. Nominal (B): the default for most boards. Most (A): the largest lands, easy to hand-solder and rework.',
    lp_denLeast: 'Least (C)',
    lp_denNom: 'Nominal (B)',
    lp_denMost: 'Most (A)',
    lp_secPart: 'Component dimensions (from the datasheet)',
    lp_lmin: 'Overall length, minimum (Lmin)',
    lp_lmax: 'Overall length, maximum (Lmax)',
    lp_lInfo: 'Overall length over the terminals, toe to toe: the lead span of a gull-wing part, the body length of a chip or a QFN. Enter the minimum and the maximum from the datasheet; the nominal value is not enough.',
    lp_sby: 'Distance between the heels (S)',
    lp_sbyInfo: 'S is the distance between the inner (heel) ends of two opposite terminals. Datasheets usually give the terminal length T instead of S; S is then derived from L and T. If the datasheet lists S with a minimum and a maximum, enter it directly.',
    lp_sbyT: 'Derive from L and T',
    lp_sbyS: 'Enter directly',
    lp_tmin: 'Terminal length, minimum (Tmin)',
    lp_tmax: 'Terminal length, maximum (Tmax)',
    lp_tInfo: 'Length of one terminal where it rests on the board: the end cap of a chip, the foot of a gull-wing lead, the bottom terminal of a QFN.',
    lp_smin: 'Distance between the heels, minimum (Smin)',
    lp_smax: 'Distance between the heels, maximum (Smax)',
    lp_wmin: 'Terminal width, minimum (Wmin)',
    lp_wmax: 'Terminal width, maximum (Wmax)',
    lp_wInfo: 'Width of the terminal: the body width of a chip, the lead width of a leaded part.',
    lp_e: 'Pitch (e)',
    lp_eHint: 'Only meaningful for multi-pin parts: when given, the copper gap left between neighbouring lands (e − X) is checked.',
    lp_secTol: 'Tolerances and rounding',
    lp_f: 'PCB fabrication tolerance (F)',
    lp_fInfo: 'Size and position tolerance of the copper pattern on the board. It is a process value; ask your fabricator. The default of 0.1 mm is the value KiCad’s library generator uses.',
    lp_p: 'Placement tolerance (P)',
    lp_pInfo: 'Tolerance with which the pick-and-place machine puts the part on its lands. It is a process value; ask your assembler. The default of 0.05 mm is the value KiCad’s library generator uses.',
    lp_scv: 'Choice of the largest S (Smax)',
    lp_scvInfo: 'The worst-case range of an S derived from L and T (Smin … Smax,wc) is wide; because the two terminals are independent, the statistical range (CS) is narrower. “Centred”: the narrow range is placed in the middle of the worst-case range. This is what KiCad’s footprint generator does; the result reproduces the footprints of the KiCad library. “Smin + CS”: the narrow range starts at Smin; the lands reach the inner end of the longest terminal, that is, longer lands and a smaller gap.',
    lp_scvIpc: 'Smin + CS',
    lp_scvCenter: 'Centred (KiCad library)',
    lp_rnd: 'Round Z, G and X?',
    lp_rndInfo: 'Z, G and X are each rounded to the nearest multiple of the round-off step of the terminal type (0.05 mm; 0.02 mm for chips smaller than 0603); Y and C are calculated from the rounded values. The unrounded values are always shown as well.',
    lp_rndYes: 'Yes',
    lp_rndNo: 'No',
    lp_secOwn: 'Fillet goals',
    lp_jt: 'Toe fillet goal (JT)',
    lp_jh: 'Heel fillet goal (JH)',
    lp_js: 'Side fillet goal (JS)',
    lp_jInfo: 'A negative value is allowed: the land then ends inside the terminal on that side.',
    lp_cy: 'Courtyard excess',
    lp_secCheck: 'Check',
    lp_gmin: 'Smallest allowed gap between lands',
    lp_gminInfo: 'The smallest copper gap wanted between the two lands (G) and, when a pitch is given, between neighbouring lands (e − X). The default of 0.2 mm is a guideline value; change it to match your fabricator’s minimum copper spacing and solder mask web.',

    lp_land: 'Land size (X × Y)',
    lp_landSub: 'width X × length Y',
    lp_centre: 'Land centre spacing (C)',
    lp_centreSub: 'land centres at ±{h}',
    ok_lp_gap: 'The gap between the lands is G = {g}; the smallest allowed gap is {min}. The two lands can be made as separate lands.',
    err_lp_gapSmall: 'The gap between the lands, G = {g}, is below the smallest allowed gap ({min}): solder bridges become more likely and no solder mask web may be left in between. Try the level with the smaller heel goal (Least, C), confirm the terminal length T in the datasheet, or use the land pattern recommended in the datasheet.',
    err_lp_gapNone: 'G = {g}: the two lands touch or overlap; two separate lands cannot be drawn with these dimensions. Try the level with the smaller heel goal (Least, C), confirm the terminal length T in the datasheet, or use the land pattern recommended in the datasheet.',
    warn_lp_pitchGap: 'A copper gap of e − X = {gap} is left between neighbouring lands; the smallest allowed gap is {min}. This is why fine-pitch lands are commonly narrowed: reduce the land width or use the land pattern recommended in the datasheet.',
    warn_lp_pitchOverlap: 'The land width X = {x} is not smaller than the pitch (e = {e}): neighbouring lands touch. Check the pitch and the terminal width; fine-pitch lands are narrowed.',
    warn_lp_famPitch: 'Pitch {e}: for gull-wing leads the fine-pitch goals apply at 0.625 mm and below, the normal goals above. Choose the terminal type that matches the pitch.',
    warn_lp_toeNeg: 'The toe fillet at the longest part (Lmax) is negative ({v}): the terminal reaches beyond the land and no toe fillet forms. Check the L dimensions and the toe goal.',
    warn_lp_sideNeg: 'The side fillet at the widest terminal (Wmax) is negative ({v}): the land is narrower than the terminal and no side fillet forms. With a negative side goal (fine pitch, no-lead parts, the least level) this is intended; otherwise check the W dimensions.',
    err_lp_missing: 'The dimensions L, W and T (or S) must be greater than zero; F, P and the smallest gap between lands must be zero or positive numbers.',
    err_lp_order: 'A maximum cannot be smaller than its minimum: check the minimum and maximum entered for L, T (or S) and W.',
    err_lp_tLong: 'The terminal length T is too long for the overall length L: Smin = Lmin − 2·Tmax is zero or negative. T is the length of one terminal; check the values.',
    err_lp_sLong: 'The distance between the heels S must be smaller than the overall length L (Smin < Lmin and Smax < Lmax).',
    err_lp_own: 'The toe, heel and side goals must be numbers; the courtyard excess must be zero or a positive number.',
    err_lp_noLand: 'These values leave no land: Z, X and the land length Y must come out greater than zero. Check the fillet goals and the dimensions.',
    err_lp_range: 'With these values the result leaves the number range; check the inputs.',

    lp_rZ: 'Z: over the outer edges of the two lands',
    lp_rG: 'G: gap between the two lands',
    lp_rX: 'X: land width',
    lp_rY: 'Y: land length, (Z − G) / 2',
    lp_rC: 'C: land centre spacing, (Z + G) / 2',
    lp_raw: '{v} · unrounded {raw}',
    lp_notRounded: '{v} · not rounded',
    lp_rStep: 'Round-off step',
    lp_rGoals: 'Fillet goals: toe / heel / side',
    lp_rCy: 'Courtyard excess',
    lp_rCourt: 'Courtyard rectangle',
    lp_rCourtSub: '{a} × {b} · the larger of land pattern and body, plus {cy} on every side',
    lp_rS: 'Distance between the heels S, as used (smallest … largest)',
    lp_rSwc: '{a} … {b} · worst-case largest {wc}',
    lp_rPitchGap: 'Copper gap between neighbouring lands (e − X)',
    lp_blkFillets: 'Fillet that results at the extreme parts',
    lp_fToe: 'Toe: at the longest part (Lmax) … at the shortest part (Lmin)',
    lp_fHeel: 'Heel: at the smallest S … at the largest S (worst case)',
    lp_fSide: 'Side: at the widest terminal (Wmax) … at the narrowest terminal (Wmin)',
    lp_filletNote: 'The fillet is the distance from the land edge to the terminal edge: (Z − L) / 2 at the toe, (S − G) / 2 at the heel, (X − W) / 2 at the side. A negative value means the land ends inside the terminal on that side. Because of the tolerance term and the rounding, the fillet left at the extreme part differs slightly from the goal.',
    lp_blkChecks: 'Checks',
    lp_cGap: 'Gap between the lands G ≥ {min}',
    lp_cPitch: 'Gap between neighbouring lands e − X ≥ {min}',
    lp_cToe: 'Toe fillet at the longest part ≥ 0',
    lp_cSide: 'Side fillet at the widest terminal ≥ 0',
    lp_blkNotes: 'Notes',
    lp_n1: 'A land pattern recommended in the datasheet of the part takes priority. This calculation is for parts without a recommendation, or for checking one.',
    lp_n2: 'Scope: parts with terminals on two opposite sides and two-terminal chips. BGAs, pull-back no-lead packages, J-lead and moulded-body parts and thermal pads are not covered.',
    lp_n3: 'F and P are process values: ask your fabricator and your assembler. The defaults are the values KiCad’s library generator uses.',
    lp_n4: 'The table of fillet goals was taken from the data files of KiCad’s generator; it has not been compared with the text of IPC-7351B itself.',
    lp_n5: 'With the default settings the calculation gives the KiCad library footprints R_0603_1608Metric (0.80 × 0.95 mm, length Y × width X, centres at ±0.825 mm) and, with the SOIC-8 example, SOIC-8_3.9x4.9mm_P1.27mm (1.95 × 0.60 mm at ±2.475 mm).',

    lp_sCl: 'Tolerance range of the overall length',
    lp_sCt: 'Tolerance range of the terminal length',
    lp_sCw: 'Tolerance range of the terminal width',
    lp_sSmin: 'Smallest distance between the heels',
    lp_sSwc: 'Largest distance between the heels, worst case',
    lp_stepSwc: 'Worst case: the longest part together with the two shortest terminals.',
    lp_sStol: 'Statistical tolerance range of S',
    lp_stepStol: 'S is set by the length of the part and by two terminals; the terminals are independent of each other, so the range of T enters twice.',
    lp_sSmax: 'Largest S used in the calculation',
    lp_stepCenter: 'The statistical range is placed in the middle of the worst-case range (as KiCad’s generator does).',
    lp_sCs: 'Tolerance range of S',
    lp_sZr: 'Z, rounded to the round-off step',
    lp_sGr: 'G, rounded to the round-off step',
    lp_sXr: 'X, rounded to the round-off step',
    lp_stepRound: '[ ] rounds to the nearest whole number; r is the round-off step.',
    lp_sY: 'Land length',
    lp_sC: 'Land centre spacing',
    lp_sToe: 'Toe fillet left at the longest part',
    lp_sHeel: 'Heel fillet left at the smallest S',
    lp_sSide: 'Side fillet left at the widest terminal',
    lp_sCyL: 'Courtyard length',
    lp_sCyW: 'Courtyard width',
    lp_stepCy: 'The larger of the land pattern and the largest body is taken, and the courtyard excess is added on every side.',
    lp_whR: 'Round-off step',
    lp_orgMix: 'The equation mixes minimum and maximum on purpose. Z starts from the shortest part (Lmin); twice the toe goal and the whole tolerance range are added, the range statistically. The land therefore still covers the longest part, and the shortest part gets a fillet larger than the goal:',
    lp_orgG: 'G works the same way in the other direction: it starts from the largest S and subtracts twice the heel goal and the tolerance term; the smaller the gap, the further the lands reach inwards. X is built like Z:',
    lp_orgRss: 'Why are the tolerances added as squares? The deviations of the part (C), of board fabrication (F) and of placement (P) are independent, and all three rarely peak together. A plain sum would be the worst case and would make the land larger than needed; the root of the sum of the squares is a smaller, realistic allowance:',
    lp_orgLimits: 'Limit: the calculation gives the copper land only; solder mask and paste openings follow their own rules. The fillet goals are not derived: they are table values based on soldering experience.',
    lp_ref1: 'IPC-7351B, Generic Requirements for Surface Mount Design and Land Pattern Standard (the method)',
    lp_ref2: 'KiCad footprint generator: ipc_pad_size_calculators.py, ipc_definitions.yaml, ipc7351B_smd_two_terminal_chip.yaml (equations and fillet goals as used for the KiCad library)',

    lp_dgAria: 'Top view of the two lands to scale: the component and its terminals at nominal size, with the dimensions Z, G, C, X and Y',
    lp_dgTitle: 'top view · to scale',
    lp_dgLand: 'land',
    lp_dgTerm: 'terminal (nominal)',
    lp_dgBody: 'body (nominal)',
    lp_dgEdge: 'body edge (nominal)',
    lp_dgOverlap: 'the lands overlap',
  },
};

const LEN = ['mm', 'mil'];

// Display. Negative values (a land that ends inside the terminal) carry a real minus sign.
const n = (x, sig = 4) => fmt(x, sig).replace('-', '−');
const mmT = (x, sig = 4) => `${n(x, sig)} mm`;
const milT = (x, sig = 4) => `${n(x / MM_PER_MIL, sig)} mil`;
const lenT = (x, sig = 4) => (isImperial() ? `${milT(x, sig)} · ${mmT(x, sig)}` : mmT(x, sig));
const short = (x) => (isImperial() ? milT(x, 3) : mmT(x));
const otherT = (x) => (isImperial() ? mmT(x) : milT(x));
/** Half the centre spacing is typed into the CAD tool as the land position: no digit is dropped (±2.4125 mm). */
const halfT = (x) => (isImperial() ? milT(x, 5) : mmT(x, 6));
const posT = (x) => (isImperial() ? `${halfT(x)} · ${mmT(x, 6)}` : halfT(x));
const unitHtml = () => `<span class="u">${isImperial() ? 'mil' : 'mm'}</span>`;
const inUnit = (x) => n(isImperial() ? x / MM_PER_MIL : x);

const FAM_LABEL = { chip: 'lp_famChip', chips: 'lp_famChips', gull: 'lp_famGull', gullf: 'lp_famGullf', qfn: 'lp_famQfn', own: 'lp_famOwn' };
const DEN_LABEL = { least: 'lp_denLeast', nominal: 'lp_denNom', most: 'lp_denMost' };

// Typical package dimensions (mm); the datasheet of the actual part decides.
const PARTS = {
  r0603: { fam: 'chip', lmin: 1.5, lmax: 1.7, tmin: 0.1, tmax: 0.4, wmin: 0.7, wmax: 0.9, e: '' },
  c0402: { fam: 'chips', lmin: 0.95, lmax: 1.05, tmin: 0.15, tmax: 0.35, wmin: 0.45, wmax: 0.55, e: '' },
  soic8: { fam: 'gull', lmin: 5.8, lmax: 6.2, tmin: 0.4, tmax: 1.27, wmin: 0.31, wmax: 0.51, e: 1.27 },
  qfn32: { fam: 'qfn', lmin: 4.9, lmax: 5.1, tmin: 0.3, tmax: 0.5, wmin: 0.18, wmax: 0.3, e: 0.5 },
};
const r4 = (x) => Number(x.toFixed(4));
// An example sets the whole part, so it does not depend on what was entered before:
// S is derived from L and T, and the S fields get the worst-case range of the same part.
// Level, tolerances, rounding and the smallest gap stay as entered.
const example = (p) => ({ ...p, sby: 't', smin: r4(p.lmin - 2 * p.tmax), smax: r4(p.lmax - 2 * p.tmin) });
const DEFAULT = example(PARTS.r0603);

// ---------------------------------------------------------------------------
// Diagram: top view of the two lands with the component at nominal size
// ---------------------------------------------------------------------------

const clamp = (x, lo, hi) => (x > hi ? hi : x >= lo ? x : lo);
const n1 = (x) => Math.round(x * 10) / 10;

/** Without a result: the example part of the chosen terminal type, labelled with symbols. */
const SKETCH = { chip: 'r0603', chips: 'c0402', gull: 'soic8', gullf: 'soic8', qfn: 'qfn32', own: 'r0603' };
function sketch(v) {
  const p = PARTS[Object.keys(SKETCH).includes(v?.fam) ? SKETCH[v.fam] : 'r0603'];
  return landPattern({
    family: p.fam, density: 'nominal', lMinMm: p.lmin, lMaxMm: p.lmax, sBy: 't', tMinMm: p.tmin, tMaxMm: p.tmax, wMinMm: p.wmin, wMaxMm: p.wmax,
  });
}

function draw(d, live) {
  const CX = 190; // centre of the pattern
  const CY = 112;
  const MAXW = 280; // room for the larger of Z and the component length
  const MAXH = 84; // room for the larger of X and the terminal width
  const halfX = Math.max(d.zMm, d.lNomMm) / 2;
  const halfY = Math.max(d.xMm, d.wNomMm) / 2;
  // To scale; with extreme proportions the smallest shapes are kept visible.
  const s = Math.min(MAXW / (2 * halfX), MAXH / (2 * halfY));
  const px = (mm) => clamp(mm * s, -MAXW / 2, MAXW / 2);
  const cls = live ? 'val' : 'sym';
  const lbl = (sym, mm) => (live ? `${sym} = ${short(mm)}` : sym);

  // The two lands: outer edges at ±Z/2, inner edges at ±G/2.
  const hLand = clamp(d.xMm * s, 4, MAXH);
  const yT = CY - hLand / 2;
  const yB = CY + hLand / 2;
  const xOut = px(d.zMm / 2);
  const xIn = px(d.gMm / 2); // negative when the lands overlap
  const wLand = Math.max(xOut - xIn, 3);
  let b = rect(CX - xOut, yT, wLand, hLand, 'cu') + rect(CX + xOut - wLand, yT, wLand, hLand, 'cu');

  // The component at nominal size: terminals from ±S/2 to ±L/2, W wide.
  const xL = px(d.lNomMm / 2);
  const xS = px(d.sNomMm / 2);
  const hTerm = clamp(d.wNomMm * s, 3, MAXH);
  const wTerm = Math.max(xL - xS, 2);
  const yTerm = CY - hTerm / 2;
  b += rect(CX - xL, yTerm, wTerm, hTerm, 'soft faded') + rect(CX + xL - wTerm, yTerm, wTerm, hTerm, 'soft faded');
  const qfn = d.family === 'qfn';
  if (d.hasBody) {
    // A chip: the body is as wide as its end caps.
    b += rect(CX - xL, yTerm, 2 * xL, hTerm, 'line');
  } else if (qfn) {
    // A no-lead part: the terminals end at the body edges; the body width is not known.
    const y1 = n1(CY - MAXH / 2 - 6);
    const y2 = n1(CY + MAXH / 2 + 6);
    b += path(`M${n1(CX - xL)},${y1}V${y2}M${n1(CX + xL)},${y1}V${y2}`, 'dim');
  }

  // Dimensions: Z and C above, G and Y below, X at the right.
  const xC = xOut - wLand / 2;
  b += dimH(CX - xOut, CX + xOut, 34, lbl('Z', d.zMm), { extFrom: yT - 2, cls })
    + dimH(CX - xC, CX + xC, 54, lbl('C', d.cMm), { extFrom: yT - 2, cls });
  if (xIn > 0) {
    b += dimH(CX - xIn, CX + xIn, 172, lbl('G', d.gMm), { below: true, extFrom: yB + 2, cls: live && !d.gapOk ? 'badt' : cls });
  } else {
    b += text(CX, 185, live ? `${t('lp_dgOverlap')} · G = ${short(d.gMm)}` : 'G', { cls: live ? 'badt' : cls });
  }
  b += dimH(CX - xOut, CX - xOut + wLand, 196, lbl('Y', d.yMm), { below: true, extFrom: yB + 2, cls });
  const xR = CX + Math.max(xOut, xL);
  b += dimV(yT, yB, xR + 16, lbl('X', d.xMm), { extFrom: xR + 2, cls });

  // Caption and legend.
  b += text(8, 14, t('lp_dgTitle'), { cls: 'title', anchor: 'start' })
    + rect(8, 223, 11, 10, 'cu') + text(24, 232, t('lp_dgLand'), { anchor: 'start' })
    + rect(70, 223, 11, 10, 'soft') + text(86, 232, t('lp_dgTerm'), { anchor: 'start' });
  if (d.hasBody) b += rect(206, 223, 11, 10, 'line') + text(222, 232, t('lp_dgBody'), { anchor: 'start' });
  else if (qfn) b += path('M206,228H220', 'dim') + text(226, 232, t('lp_dgEdge'), { anchor: 'start' });
  const out = svg(480, 244, b, t('lp_dgAria'), { wide: true });
  return /NaN|Infinity|undefined/.test(out) ? null : out;
}

function diagram(v, u, r) {
  return (r && draw(r, true)) || draw(sketch(v), false);
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

const refs = () => [t('lp_ref1'), t('lp_ref2')];

// The engine works in mm and the equations are written for mm, so the steps use mm,
// to six decimals (a nanometre); values below a micrometre keep their significant digits.
const mmq = (x) => tx(`${Math.abs(x) >= 1e-3 ? fmt(Number(x.toFixed(6)), 12) : fmt(x, 7)} mm`.replace('-', '−'));
/** A value that may be negative, in parentheses when it is. */
const par = (x) => (x < 0 ? `(${mmq(x)})` : mmq(x));
const sq = (x) => `{(${mmq(x)})}^{2}`;

function lpSteps(r) {
  const fromT = r.sBy === 't';
  const own = r.family === 'own';
  const g = r.goals;
  const F = r.fabTolMm;
  const P = r.placeTolMm;
  const root = (c) => `\\sqrt{${sq(c)} + ${sq(F)} + ${sq(P)}}`;
  // The equations give Z_max, G_min and X_max; rounded to the step they are Z, G and X.
  const Z = r.rounded ? 'Z' : 'Z_{max}';
  const G = r.rounded ? 'G' : 'G_{min}';
  const X = r.rounded ? 'X' : 'X_{max}';
  const step = mmq(r.roundMm);
  const whole = (k) => (k < 0 ? `(−${fmt(-k, 12)})` : fmt(k, 12));
  const round = (label, sym, rawSym, raw, val, note) => r.rounded && {
    label,
    sym: `${sym} = r \\cdot [\\frac{${rawSym}}{r}] = r \\cdot [${tx(fmt(raw / r.roundMm, 5).replace('-', '−'))}]`,
    num: `${step} \\cdot ${whole(Math.round(val / r.roundMm))}`,
    res: mmq(val),
    note,
  };
  const c = r.courtyard;
  const f = r.fillets;
  return steps([
    { label: 'lp_sCl', sym: 'C_L = L_{max} − L_{min}', num: `${mmq(r.lMaxMm)} − ${mmq(r.lMinMm)}`, res: mmq(r.cLMm) },
    fromT && { label: 'lp_sCt', sym: 'C_T = T_{max} − T_{min}', num: `${mmq(r.tMaxMm)} − ${mmq(r.tMinMm)}`, res: mmq(r.cTMm) },
    { label: 'lp_sCw', sym: 'C_W = W_{max} − W_{min}', num: `${mmq(r.wMaxMm)} − ${mmq(r.wMinMm)}`, res: mmq(r.cWMm) },
    fromT && { label: 'lp_sSmin', sym: 'S_{min} = L_{min} − 2 \\cdot T_{max}', num: `${mmq(r.lMinMm)} − 2 \\cdot ${mmq(r.tMaxMm)}`, res: mmq(r.sMinMm) },
    fromT && { label: 'lp_sSwc', sym: 'S_{max,wc} = L_{max} − 2 \\cdot T_{min}', num: `${mmq(r.lMaxMm)} − 2 \\cdot ${mmq(r.tMinMm)}`, res: mmq(r.sMaxWcMm), note: 'lp_stepSwc' },
    fromT && { label: 'lp_sStol', sym: 'C_S = \\sqrt{C_L^{2} + 2 \\cdot C_T^{2}}', num: `\\sqrt{${sq(r.cLMm)} + 2 \\cdot ${sq(r.cTMm)}}`, res: mmq(r.cSMm), note: 'lp_stepStol' },
    fromT && (r.convention === 'center'
      ? { label: 'lp_sSmax', sym: 'S_{max} = S_{max,wc} − \\frac{(S_{max,wc} − S_{min}) − C_S}{2}',
        num: `${mmq(r.sMaxWcMm)} − \\frac{(${mmq(r.sMaxWcMm)} − ${mmq(r.sMinMm)}) − ${mmq(r.cSMm)}}{2}`, res: mmq(r.sMaxMm), note: 'lp_stepCenter' }
      : { label: 'lp_sSmax', sym: 'S_{max} = S_{min} + C_S', num: `${mmq(r.sMinMm)} + ${mmq(r.cSMm)}`, res: mmq(r.sMaxMm) }),
    !fromT && { label: 'lp_sCs', sym: 'C_S = S_{max} − S_{min}', num: `${mmq(r.sMaxMm)} − ${mmq(r.sMinMm)}`, res: mmq(r.cSMm) },
    { label: 'lp_rZ', sym: 'Z_{max} = L_{min} + 2 \\cdot J_T + \\sqrt{C_L^{2} + F^{2} + P^{2}}',
      num: `${mmq(r.lMinMm)} + 2 \\cdot ${par(g.toeMm)} + ${root(r.cLMm)}`, res: mmq(r.zRawMm) },
    { label: 'lp_rG', sym: 'G_{min} = S_{max} − 2 \\cdot J_H − \\sqrt{C_S^{2} + F^{2} + P^{2}}',
      num: `${mmq(r.sMaxMm)} − 2 \\cdot ${par(g.heelMm)} − ${root(r.cSMm)}`, res: mmq(r.gRawMm) },
    { label: 'lp_rX', sym: 'X_{max} = W_{min} + 2 \\cdot J_S + \\sqrt{C_W^{2} + F^{2} + P^{2}}',
      num: `${mmq(r.wMinMm)} + 2 \\cdot ${par(g.sideMm)} + ${root(r.cWMm)}`, res: mmq(r.xRawMm) },
    round('lp_sZr', 'Z', 'Z_{max}', r.zRawMm, r.zMm, 'lp_stepRound'),
    round('lp_sGr', 'G', 'G_{min}', r.gRawMm, r.gMm),
    round('lp_sXr', 'X', 'X_{max}', r.xRawMm, r.xMm),
    { label: 'lp_sY', sym: `Y = \\frac{${Z} − ${G}}{2}`, num: `\\frac{${mmq(r.zMm)} − ${par(r.gMm)}}{2}`, res: mmq(r.yMm) },
    { label: 'lp_sC', sym: `C = \\frac{${Z} + ${G}}{2}`, num: `\\frac{${mmq(r.zMm)} + ${par(r.gMm)}}{2}`, res: mmq(r.cMm) },
    { label: 'lp_sToe', sym: `\\frac{${Z} − L_{max}}{2}`, num: `\\frac{${mmq(r.zMm)} − ${mmq(r.lMaxMm)}}{2}`, res: mmq(f.toeAtLMaxMm) },
    { label: 'lp_sHeel', sym: `\\frac{S_{min} − ${G}}{2}`, num: `\\frac{${mmq(r.sMinMm)} − ${par(r.gMm)}}{2}`, res: mmq(f.heelAtSMinMm) },
    { label: 'lp_sSide', sym: `\\frac{${X} − W_{max}}{2}`, num: `\\frac{${mmq(r.xMm)} − ${mmq(r.wMaxMm)}}{2}`, res: mmq(f.sideAtWMaxMm) },
    c && { label: 'lp_sCyL', sym: `\\max(${Z}, L_{max}) + 2 \\cdot c_y`, num: `${mmq(Math.max(r.zMm, r.lMaxMm))} + 2 \\cdot ${mmq(g.courtyardMm)}`, res: mmq(c.lengthMm), note: 'lp_stepCy' },
    c && { label: 'lp_sCyW', sym: `\\max(${X}, W_{max}) + 2 \\cdot c_y`, num: `${mmq(Math.max(r.xMm, r.wMaxMm))} + 2 \\cdot ${mmq(g.courtyardMm)}`, res: mmq(c.widthMm) },
    r.pitchMm !== null && { label: 'lp_rPitchGap', sym: `e − ${X}`, num: `${mmq(r.pitchMm)} − ${mmq(r.xMm)}`, res: mmq(r.pitchGapMm) },
  ], {
    refs: refs(),
    where: [
      ['L_{min}', 'lp_lmin', 'lmin'],
      ['L_{max}', 'lp_lmax', 'lmax'],
      fromT && ['T_{min}', 'lp_tmin', 'tmin'],
      fromT && ['T_{max}', 'lp_tmax', 'tmax'],
      !fromT && ['S_{min}', 'lp_smin', 'smin'],
      !fromT && ['S_{max}', 'lp_smax', 'smax'],
      ['W_{min}', 'lp_wmin', 'wmin'],
      ['W_{max}', 'lp_wmax', 'wmax'],
      ['J_T', 'lp_jt', own ? 'jt' : 'fam'],
      ['J_H', 'lp_jh', own ? 'jh' : 'fam'],
      ['J_S', 'lp_js', own ? 'js' : 'fam'],
      ['F', 'lp_f', 'f'],
      ['P', 'lp_p', 'p'],
      r.rounded && ['r', 'lp_whR', 'fam'],
      c && ['c_y', 'lp_cy', 'fam'],
      r.pitchMm !== null && ['e', 'lp_e', 'e'],
    ],
  });
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const note = (key) => `<p class="note">${esc(t(key))}</p>`;

function render(r) {
  if (!r.ok) return invalid(r.errors);
  const g = r.goals;
  const f = r.fillets;
  const min = short(r.gapMinMm);
  const gap = { g: short(r.gMm), min };
  const verdict = r.gapOk
    ? messages('ok', ['lp_gap'], { lp_gap: gap })
    : messages('error', [r.gapStatus === 'none' ? 'lp_gapNone' : 'lp_gapSmall'], { lp_gapNone: gap, lp_gapSmall: gap });
  const pitched = r.pitchMm !== null;
  const warn = messages('warn', r.warnings, {
    lp_pitchGap: pitched ? { gap: short(r.pitchGapMm), min } : {},
    lp_pitchOverlap: pitched ? { x: short(r.xMm), e: short(r.pitchMm) } : {},
    lp_famPitch: pitched ? { e: short(r.pitchMm) } : {},
    lp_toeNeg: { v: short(f.toeAtLMaxMm) },
    lp_sideNeg: { v: short(f.sideAtWMaxMm) },
  });
  // A rounded value with its unrounded one; without rounding the value is the unrounded one.
  const withRaw = (val, raw) => (r.rounded
    ? t('lp_raw', { v: lenT(val), raw: mmT(raw, 5) })
    : t('lp_notRounded', { v: lenT(val, 5) }));
  const span = (a, b) => `${n(a)} … ${mmT(b)}`;
  const level = r.density ? `${t(FAM_LABEL[r.family])}, ${t(DEN_LABEL[r.density])}` : t(FAM_LABEL[r.family]);
  return heroes([
    ['lp_land', `${esc(inUnit(r.xMm))} × ${esc(inUnit(r.yMm))} ${unitHtml()}`, esc(`${t('lp_landSub')} · ${otherT(r.xMm)} × ${otherT(r.yMm)}`)],
    ['lp_centre', `${esc(inUnit(r.cMm))} ${unitHtml()}`, esc(`${t('lp_centreSub', { h: halfT(r.cMm / 2) })} · ${otherT(r.cMm)}`)],
  ])
    + verdict + warn
    + lpSteps(r)
    // Why the equations mix minimum and maximum, and why the tolerances add as squares.
    + origin([
      'lp_orgMix',
      { tex: 'Z_{max} = L_{min} + 2 \\cdot J_T + \\sqrt{C_L^{2} + F^{2} + P^{2}}' },
      'lp_orgG',
      { tex: 'G_{min} = S_{max} − 2 \\cdot J_H − \\sqrt{C_S^{2} + F^{2} + P^{2}}' },
      { tex: 'X_{max} = W_{min} + 2 \\cdot J_S + \\sqrt{C_W^{2} + F^{2} + P^{2}}' },
      'lp_orgRss',
      { tex: '\\sqrt{C^{2} + F^{2} + P^{2}} \\le C + F + P' },
      'lp_orgLimits',
    ], { refs: refs() })
    + block('results', rows([
      ['lp_land', esc(`${lenT(r.xMm)} × ${lenT(r.yMm)}`), true],
      ['lp_rC', esc(`${lenT(r.cMm)} · ${t('lp_centreSub', { h: posT(r.cMm / 2) })}`), true],
      ['lp_rZ', esc(withRaw(r.zMm, r.zRawMm))],
      ['lp_rG', esc(withRaw(r.gMm, r.gRawMm))],
      ['lp_rX', esc(withRaw(r.xMm, r.xRawMm))],
      ['lp_rY', esc(withRaw(r.yMm, r.yRawMm))],
      r.rounded && ['lp_rStep', esc(mmT(r.roundMm))],
      ['lp_rGoals', esc(`${n(g.toeMm)} / ${n(g.heelMm)} / ${mmT(g.sideMm)} · ${level}`)],
      ['lp_rCy', esc(mmT(g.courtyardMm))],
      r.courtyard && ['lp_rCourt', esc(t('lp_rCourtSub', { a: n(r.courtyard.lengthMm), b: mmT(r.courtyard.widthMm), cy: mmT(g.courtyardMm) }))],
      ['lp_rS', esc(r.sBy === 't'
        ? t('lp_rSwc', { a: n(r.sMinMm), b: mmT(r.sMaxMm), wc: mmT(r.sMaxWcMm) })
        : span(r.sMinMm, r.sMaxMm))],
      pitched && ['lp_rPitchGap', esc(lenT(r.pitchGapMm))],
    ]))
    + block('lp_blkFillets', rows([
      ['lp_fToe', esc(span(f.toeAtLMaxMm, f.toeAtLMinMm))],
      ['lp_fHeel', esc(span(f.heelAtSMinMm, f.heelAtSMaxMm))],
      ['lp_fSide', esc(span(f.sideAtWMaxMm, f.sideAtWMinMm))],
    ]) + note('lp_filletNote'))
    + block('lp_blkChecks', checks([
      [r.gapOk, esc(t('lp_cGap', { min: mmT(r.gapMinMm) })), esc(`G = ${mmT(r.gMm)}`)],
      pitched && [r.pitchStatus === 'ok' ? true : r.pitchStatus === 'small' ? 'warn' : false,
        esc(t('lp_cPitch', { min: mmT(r.gapMinMm) })), esc(`e − X = ${mmT(r.pitchGapMm)}`)],
      [f.toeAtLMaxMm < 0 ? 'warn' : true, esc(t('lp_cToe')), esc(`(Z − Lmax) / 2 = ${mmT(f.toeAtLMaxMm)}`)],
      [f.sideAtWMaxMm < 0 ? 'warn' : true, esc(t('lp_cSide')), esc(`(X − Wmax) / 2 = ${mmT(f.sideAtWMaxMm)}`)],
    ]))
    + block('lp_blkNotes', note('lp_n1') + note('lp_n2') + note('lp_n3') + note('lp_n4') + note('lp_n5'));
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const isOwn = (v) => v.fam === 'own';
const derived = (v) => v.sby !== 's'; // S from L and T (not entered directly)
const lenField = (key, label, def, extra = {}) => ({ key, type: 'number', label, default: def, units: LEN, pref: 'length', ...extra });
const OWN = FAMILIES.chip.nominal; // the hand-entered goals start from the nominal chip values

export default {
  id: 'landpattern',
  strings,
  diagram,
  render,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'ex', type: 'select', label: 'lp_ex', default: 'none', hint: 'lp_exHint',
          options: [
            { value: 'none', label: 'lp_exNone' },
            { value: 'r0603', label: 'lp_exR0603', set: example(PARTS.r0603) },
            { value: 'c0402', label: 'lp_exC0402', set: example(PARTS.c0402) },
            { value: 'soic8', label: 'lp_exSoic8', set: example(PARTS.soic8) },
            { value: 'qfn32', label: 'lp_exQfn32', set: example(PARTS.qfn32) },
          ] },
        { key: 'fam', type: 'select', label: 'lp_fam', default: DEFAULT.fam, info: 'lp_famInfo',
          options: Object.keys(FAM_LABEL).map((k) => ({ value: k, label: FAM_LABEL[k] })) },
        { key: 'den', type: 'choice', label: 'lp_den', default: 'nominal', info: 'lp_denInfo', show: (v) => !isOwn(v),
          options: Object.keys(DEN_LABEL).map((k) => ({ value: k, label: DEN_LABEL[k] })) },
      ],
    },
    {
      title: 'lp_secPart',
      fields: [
        lenField('lmin', 'lp_lmin', DEFAULT.lmin, { info: 'lp_lInfo' }),
        lenField('lmax', 'lp_lmax', DEFAULT.lmax),
        { key: 'sby', type: 'choice', label: 'lp_sby', default: 't', info: 'lp_sbyInfo',
          options: [{ value: 't', label: 'lp_sbyT' }, { value: 's', label: 'lp_sbyS' }] },
        lenField('tmin', 'lp_tmin', DEFAULT.tmin, { info: 'lp_tInfo', show: derived }),
        lenField('tmax', 'lp_tmax', DEFAULT.tmax, { show: derived }),
        lenField('smin', 'lp_smin', DEFAULT.smin, { show: (v) => !derived(v) }),
        lenField('smax', 'lp_smax', DEFAULT.smax, { show: (v) => !derived(v) }),
        lenField('wmin', 'lp_wmin', DEFAULT.wmin, { info: 'lp_wInfo' }),
        lenField('wmax', 'lp_wmax', DEFAULT.wmax),
        lenField('e', 'lp_e', '', { optional: true, hint: 'lp_eHint' }),
      ],
    },
    {
      title: 'lp_secTol',
      fields: [
        lenField('f', 'lp_f', FAB_TOL_MM, { valid: 'nonneg', info: 'lp_fInfo' }),
        lenField('p', 'lp_p', PLACE_TOL_MM, { valid: 'nonneg', info: 'lp_pInfo' }),
        // The default gives the lands of the KiCad library (see the note lp_n5 and its test).
        { key: 'scv', type: 'choice', label: 'lp_scv', default: 'center', info: 'lp_scvInfo', show: derived,
          options: [{ value: 'center', label: 'lp_scvCenter' }, { value: 'ipc', label: 'lp_scvIpc' }] },
        { key: 'rnd', type: 'choice', label: 'lp_rnd', default: 'yes', info: 'lp_rndInfo',
          options: [{ value: 'yes', label: 'lp_rndYes' }, { value: 'no', label: 'lp_rndNo' }] },
      ],
    },
    {
      title: 'lp_secOwn',
      show: isOwn,
      fields: [
        lenField('jt', 'lp_jt', OWN.toeMm, { valid: 'any', info: 'lp_jInfo', show: isOwn }),
        lenField('jh', 'lp_jh', OWN.heelMm, { valid: 'any', show: isOwn }),
        lenField('js', 'lp_js', OWN.sideMm, { valid: 'any', show: isOwn }),
        lenField('cy', 'lp_cy', OWN.courtyardMm, { valid: 'nonneg', show: isOwn }),
      ],
    },
    {
      title: 'lp_secCheck',
      fields: [
        lenField('gmin', 'lp_gmin', GAP_MIN_MM, { valid: 'nonneg', info: 'lp_gminInfo' }),
      ],
    },
  ],

  compute(v, u) {
    // A field left empty is NaN: it is passed on as "not given".
    const mm = (k) => (Number.isFinite(v[k]) && lengthUnits.includes(u[k]) ? toMm(v[k], u[k]) : undefined);
    return landPattern({
      family: v.fam,
      density: v.den,
      lMinMm: mm('lmin'),
      lMaxMm: mm('lmax'),
      sBy: v.sby,
      tMinMm: mm('tmin'),
      tMaxMm: mm('tmax'),
      sMinMm: mm('smin'),
      sMaxMm: mm('smax'),
      wMinMm: mm('wmin'),
      wMaxMm: mm('wmax'),
      pitchMm: mm('e'),
      fabTolMm: mm('f'),
      placeTolMm: mm('p'),
      convention: v.scv,
      round: v.rnd !== 'no',
      toeMm: mm('jt'),
      heelMm: mm('jh'),
      sideMm: mm('js'),
      courtyardMm: mm('cy'),
      gapMinMm: mm('gmin'),
    });
  },
};
