import {
  mountingHole, inchHole, drillFinder, METRIC_SCREWS, INCH_SCREWS, GAUGE_DRILLS, FITS, HEADS, METRIC_STEP_MM, METRIC_STEPS_MM, MM_PER_IN,
} from '../engine/mechanical.js';
import { toMm, lengthUnits, MM_PER_MIL } from '../engine/units.js';
import { heroes, rows, block, steps, messages, invalid } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, fixed, esc, unitLabel } from '../ui/format.js';
import { t } from '../i18n.js';
import { isImperial } from '../prefs.js';
import { svg, circle, polygon, path, text, callout } from '../ui/svg.js';

const strings = {
  tr: {
    mc_mode: 'Hesap türü',
    mc_modeScrew: 'Metrik vida deliği',
    mc_modeInch: 'İnç vida deliği',
    mc_modeDrill: 'Matkap bul',
    mc_secScrew: 'Vida ve karta oturan parça',
    mc_secInch: 'İnç vida ve boşluk',
    mc_secDrill: 'Çap ve matkap adımı',
    mc_sz: 'Vida ölçüsü',
    mc_fit: 'Delik serisi (ISO 273)',
    mc_fitFine: 'İnce',
    mc_fitMedium: 'Orta',
    mc_fitCoarse: 'Kaba',
    mc_fitInfo: 'ISO 273 her vida ölçüsü için üç boşluk deliği verir. Orta seri genel amaçlıdır. İnce seride vida deliğe daha az boşlukla girer: kart daha iyi konumlanır, ama delik konumlarının da o kadar hassas olması gerekir. Kaba seri delik konumlarındaki hatayı karşılamak içindir; bu seride kartı vidalar konumlandırmaz.',
    mc_hd: 'Karta oturan parça',
    mc_hdCap: 'Silindir başlı imbus vida (ISO 4762)',
    mc_hdPan: 'Bombe başlı vida (DIN 7985)',
    mc_hdWasher: 'Düz pul (DIN 125 / ISO 7089)',
    mc_hdNut: 'Altıgen somun (ISO 4032)',
    mc_hdNone: 'Yok: yalnız delik',
    mc_hdInfo: 'Kartın bu yüzünde deliğin çevresine oturan parça. Oturma çapı ve yasak bölge bu parçaya göre bulunur. Kartın iki yüzünde farklı parçalar varsa (bir yüzde vida başı, öbür yüzde somun) hesabı her yüz için ayrı yapın.',
    mc_kc: 'Yasak bölge payı (k)',
    mc_kcInfo: 'Oturan parçanın çevresinde her yönde bırakılan ek boşluk. Parçanın ve deliğin konum hatasını, tornavidanın ya da lokma anahtarın yerini karşılar. Sıfır girilebilir.',
    mc_usz: 'Vida ölçüsü (UNC / UNF)',
    mc_cl: 'İstenen çap boşluğu (c)',
    mc_clInfo: 'Delik çapı ile vidanın dış çapı arasındaki fark. İnç vidalar için yayımlanmış boşluk sınıfı tabloları (sıkı / normal / bol) birbirini tutmadığından araç bir sınıf önermez; boşluğu siz girersiniz. Sıfır girilebilir.',
    mc_d: 'Çap (d)',
    mc_step: 'Metrik matkap adımı (s)',
    mc_step005: '0,05 mm',
    mc_step01: '0,1 mm',
    mc_stepInfo: 'Metrik matkaplar üreticiye göre 0,05 mm ya da 0,1 mm adımlarla bulunur. Üreticinizin hangi adımı stokladığını sorun.',

    mc_hole: 'Vida deliği çapı (D)',
    mc_holeSub: '{size}, {fit} seri · {a}: {av} · {b}: {bv}',
    mc_keepout: 'Yasak bölge çapı (dk)',
    mc_keepoutSub: 'oturma çapı {ds} + 2 × {k}',
    mc_rFits: 'ISO 273 delikleri: ince / orta / kaba',
    mc_rScrew: 'Vidanın anma çapı (d) · adım, pitch (P)',
    mc_clear: 'Çap boşluğu, D − d',
    mc_play: 'Yarıçap yönündeki boşluk, (D − d) / 2',
    mc_playSub: '{v} · vida delikte her yöne bu kadar oynar',
    mc_seat: 'Oturma çapı (ds)',
    mc_seatNut: '{v} · altıgenin köşelerinden geçen çember, s = {s} · tablodaki e min: {e}',
    mc_ring: 'Oturma halkası, (ds − D) / 2',
    mc_ringSub: '{v} · parçanın delik kenarından dışarı taştığı pay',
    mc_rMetricUp: 'D’den küçük olmayan ilk metrik matkap ({s} adım)',
    mc_rFracUp: 'D’den küçük olmayan ilk kesirli inç matkap',
    mc_rGaugeUp: 'D’den küçük olmayan ilk numara / harf matkap',
    mc_noGaugeUp: 'yok: en büyük harf matkap Z ({z})',
    mc_noGaugeDown: 'yok: en küçük numara matkap #80 ({a})',
    mc_noMetricDown: 'yok: çap bir adımdan ({s}) küçük',
    mc_noFracDown: 'yok: çap 1/64 in’den ({a}) küçük',
    mc_exact: 'tam eşleşme',
    mc_isNearest: 'en yakın',
    mc_diff: 'fark {v}',

    mc_holeInch: 'Delik çapı (D)',
    mc_holeInchSub: '{name} · dış çap {d} + boşluk {c}',
    mc_nearUp: 'D’den küçük olmayan en yakın matkap',
    mc_major: 'Vidanın dış çapı (d)',
    mc_tpi: 'İnç başına diş sayısı: UNC / UNF',
    mc_pitch: 'Adım (pitch): UNC / UNF',
    mc_noUnc: '#0 ölçüsünde kaba diş (UNC) serisi yoktur',

    mc_nearest: 'En yakın matkap',
    mc_nearestUp: 'd’den küçük olmayan en yakın matkap',
    mc_rTarget: 'Aranan çap (d)',
    mc_rMetricB: 'Metrik: d’den büyük olmayan en büyük matkap',
    mc_rMetricA: 'Metrik: d’den küçük olmayan en küçük matkap',
    mc_rFracB: 'Kesirli inç: d’den büyük olmayan en büyük matkap',
    mc_rFracA: 'Kesirli inç: d’den küçük olmayan en küçük matkap',
    mc_rGaugeB: 'Numara / harf: d’den büyük olmayan en büyük matkap',
    mc_rGaugeA: 'Numara / harf: d’den küçük olmayan en küçük matkap',
    mc_rOther: 'Tam eşleşme dışındaki en yakın matkap',
    mc_sysMetric: 'metrik',
    mc_sysFrac: 'kesirli inç',
    mc_sysNumber: 'numara',
    mc_sysLetter: 'harf',

    mc_blkMetric: 'Metrik vida tablosu (mm)',
    mc_capMetric: 'ISO 273 delikleri; baş, pul ve somun ölçüleri',
    mc_blkInch: 'İnç vida tablosu',
    mc_capInch: 'Unified Thread Standard: dış çap ve inç başına diş sayısı',
    mc_blkNear: 'Komşu matkaplar (çapa göre sıralı)',
    mc_capNear: 'Metrik ({s} adım), kesirli inç ve numara / harf matkaplar bir arada',
    mc_blkNotes: 'Notlar',
    mc_tSize: 'Vida',
    mc_tPitch: 'Adım (pitch)',
    mc_tFine: 'Delik: ince',
    mc_tMedium: 'Delik: orta',
    mc_tCoarse: 'Delik: kaba',
    mc_tCap: 'İmbus başı',
    mc_tPan: 'Bombe baş',
    mc_tWasher: 'Pul',
    mc_tNutS: 'Somun s',
    mc_tNutE: 'Somun e min',
    mc_tMajorIn: 'Dış çap (in)',
    mc_tMajorMm: 'Dış çap (mm)',
    mc_tUnc: 'UNC (diş/inç)',
    mc_tUnf: 'UNF (diş/inç)',
    mc_tPUnc: 'UNC adımı (mm)',
    mc_tPUnf: 'UNF adımı (mm)',
    mc_tDrill: 'Matkap',
    mc_tSystem: 'Sistem',
    mc_tMm: 'mm',
    mc_tIn: 'in',
    mc_tDiff: 'Fark (mm)',
    mc_tTarget: 'aranan çap d',

    mc_sHole: 'Vida deliği (ISO 273)',
    mc_stepLookup: 'Hesaplanmaz, tablodan okunur: vida ölçüsünün satırı ile seçilen delik serisinin sütununun kesiştiği değer.',
    mc_sSeat: 'Oturma çapı',
    mc_stepSeat: 'Hesaplanmaz, tablodan okunur: seçilen parçanın bu vida ölçüsündeki dış çapı.',
    mc_sNutS: 'Somunun anahtar ağzı',
    mc_stepNutS: 'Hesaplanmaz, tablodan okunur (ISO 4032).',
    mc_stepNut: 'Anahtar ağzı s olan altıgenin köşelerinden geçen çemberin çapı. Standarttaki e min değeri, köşeler yuvarlatıldığı için bundan biraz küçüktür; yasak bölge için büyük olan alınır.',
    mc_sKeepout: 'Yasak bölge çapı',
    mc_sRing: 'Oturma halkası',
    mc_sMargin: 'Yasak bölge payı, mm olarak',
    mc_sClear: 'Boşluk, mm olarak',
    mc_sDia: 'Çap, mm olarak',
    mc_sMetricN: 'Metrik adım sayısı',
    mc_sFracN: '1/64 in adımlarının sayısı',
    mc_stepUp: 'Yukarı yuvarlanır: çaptan küçük olmayan ilk matkap aranır. Sonuç tam sayıysa aynen alınır.',
    mc_stepBoth: 'Aşağı yuvarlanan tam sayı çaptan büyük olmayan, yukarı yuvarlanan tam sayı çaptan küçük olmayan matkabı verir. Sonuç tam sayıysa ikisi aynı matkaptır.',
    mc_sMetricUp: 'Metrik matkap, üstteki',
    mc_sMetricDown: 'Metrik matkap, alttaki',
    mc_sMetricEq: 'Metrik matkap, tam eşleşme',
    mc_sFracUp: 'Kesirli inç matkap, üstteki',
    mc_sFracDown: 'Kesirli inç matkap, alttaki',
    mc_sFracEq: 'Kesirli inç matkap, tam eşleşme',
    mc_sGaugeUp: 'Numara / harf matkap, üstteki',
    mc_sGaugeDown: 'Numara / harf matkap, alttaki',
    mc_sGaugeEq: 'Numara / harf matkap, tam eşleşme',
    mc_stepGaugeUp: 'Hesaplanmaz, tablodan okunur: çapı aranan çaptan küçük olmayan ilk numara ya da harf matkap.',
    mc_stepGaugeDown: 'Hesaplanmaz, tablodan okunur: çapı aranan çaptan büyük olmayan son numara ya da harf matkap.',
    mc_stepGaugeEq: 'Hesaplanmaz, tablodan okunur: bu çapta bir numara ya da harf matkap var.',
    mc_stepNoGaugeUp: 'Tabloda bundan büyük matkap yok: en büyüğü Z’dir (0,413 in).',
    mc_stepNoGaugeDown: 'Tabloda bundan küçük matkap yok: en küçüğü #80’dir (0,0135 in).',
    mc_stepNoMetricDown: 'Çap bir adımdan küçük: altta metrik matkap yok.',
    mc_stepNoFracDown: 'Çap 1/64 in’den küçük: altta kesirli inç matkap yok.',
    mc_sMajor: 'Vidanın dış çapı (inç)',
    mc_stepMajor: 'Numaralı ölçülerde dış çap bu kuralla bulunur (Unified Thread Standard); N ölçünün numarasıdır.',
    mc_stepQuarter: 'Kesirli ölçülerde anma ölçüsü dış çapın kendisidir; hesap gerekmez.',
    mc_sMajorMm: 'Vidanın dış çapı (mm)',
    mc_sPitchUnc: 'Adım (pitch), UNC',
    mc_sPitchUnf: 'Adım (pitch), UNF',
    mc_stepTpi: 'İnç başına diş sayısı (TPI) tablodan okunur.',
    mc_sHoleInch: 'Delik çapı',
    mc_sHoleIn: 'Delik çapı (inç)',
    mc_sNearest: 'En yakın matkabın aranan çaptan farkı',
    mc_whD: 'Delik çapı',
    mc_whd: 'Vidanın anma çapı',
    mc_whMajor: 'Vidanın dış çapı',
    mc_whDs: 'Oturma çapı',
    mc_whN: 'Vida ölçüsünün numarası',
    mc_whTab: 'Tablo değeri (aşağıdaki tablo)',
    mc_whSteps: 'Adım sayısı (tam sayıya yuvarlanmış)',

    warn_mc_ringLow: 'Oturma halkası {b}: {lim} sınırının altında, parça deliği zor örtüyor. Pul kullanın ya da daha dar bir delik serisi (ince ya da orta) seçin.',
    warn_mc_coarse: 'Kaba seride vidanın delikte çapta {c} boşluğu var (her yöne {j}): kartın konumunu vidalar belirlemez. Kartı başka bir öğeyle (pim, kutunun kenarı, konnektör) konumlandırın.',
    err_mc_option: 'Bilinmeyen vida ölçüsü, delik serisi ya da oturan parça seçimi.',
    err_mc_nonneg: 'Yasak bölge payı ve çap boşluğu sıfır ya da sıfırdan büyük birer sayı olmalı.',
    err_mc_positive: 'Çap sıfırdan büyük bir sayı olmalı.',
    err_mc_step: 'Metrik matkap adımı en az 0,001 mm olmalı.',
    err_mc_range: 'Değer çok büyük: bu araç 1000 mm’ye kadar olan çaplar içindir.',

    mc_n1: 'Kart çiziminde bitmiş delik çapı verilir; kaplamalı bir deliği üretici, kaplama payı kadar daha büyük bir matkapla deler.',
    mc_n2: 'ISO 273’ün orta serisi genel amaçlı seridir. Baş ve pul çapları ile somunun anahtar ağzı, adı geçen standartlardaki en büyük değerlerdir. Havşa başlı vidalar kapsam dışındadır.',
    mc_n3: 'Yalıtılmış kalması gereken bakırı ve bileşenleri yasak bölge çemberinin dışında tutun. Kartı toprağa bağlaması istenen bir vidada ise başın altında açık (maskesiz) bakır bırakılır.',
    mc_n4: 'Numara ve harf matkaplar bir formülle değil, bir tabloyla tanımlıdır; kesirli inç matkaplar 1/64 in adımlarla gider. Metrik matkaplarda üreticinizin hangi adımı stokladığını sorun.',
    mc_nInch: 'İnç vidalar için yayımlanmış boşluk deliği sınıfları (sıkı / normal / bol) bu araca alınmadı: herkese açık tablolar birbirini tutmuyor. Boşluğu siz girersiniz; delik, vidanın dış çapına bu boşluk eklenerek bulunur.',

    mc_dgAriaScrew: 'Vida deliğinin ölçekli üstten görünümü: delik, içinde vidanın anma çapı, oturma çemberi ve kesikli yasak bölge çemberi; çaplar yazılı',
    mc_dgAriaInch: 'İnç vida deliğinin ölçekli üstten görünümü: delik ve içinde vidanın dış çapı; çaplar yazılı',
    mc_dgAriaDrill: 'Aranan çap (kesikli çember) ile bir alttaki ve bir üstteki matkap, ölçekli çemberler olarak; çaplar yazılı',
    mc_dgTop: 'üstten görünüm · ölçekli',
    mc_dgHole: 'delik',
    mc_dgScrew: 'vida',
    mc_dgKeepout: 'yasak bölge',
    mc_dgCap: 'imbus başı',
    mc_dgPan: 'bombe baş',
    mc_dgWasher: 'pul',
    mc_dgNut: 'somun köşeleri',
    mc_dgWanted: 'aranan çap',
    mc_dgBelow: 'alttaki matkap',
    mc_dgAbove: 'üstteki matkap',
    mc_dgExact: 'aranan çap, tam eşleşme',
  },
  en: {
    mc_mode: 'What to calculate',
    mc_modeScrew: 'Metric screw hole',
    mc_modeInch: 'Inch screw hole',
    mc_modeDrill: 'Find a drill',
    mc_secScrew: 'Screw and what sits on the board',
    mc_secInch: 'Inch screw and clearance',
    mc_secDrill: 'Diameter and drill step',
    mc_sz: 'Screw size',
    mc_fit: 'Hole series (ISO 273)',
    mc_fitFine: 'Fine',
    mc_fitMedium: 'Medium',
    mc_fitCoarse: 'Coarse',
    mc_fitInfo: 'ISO 273 gives three clearance holes for every screw size. The medium series is for general use. In the fine series the screw has less room in its hole: the board is located better, but the hole positions must be just as accurate. The coarse series absorbs position errors of the holes; with it the screws do not locate the board.',
    mc_hd: 'What sits on the board',
    mc_hdCap: 'Socket head cap screw (ISO 4762)',
    mc_hdPan: 'Pan head screw (DIN 7985)',
    mc_hdWasher: 'Plain washer (DIN 125 / ISO 7089)',
    mc_hdNut: 'Hexagon nut (ISO 4032)',
    mc_hdNone: 'Nothing: the hole only',
    mc_hdInfo: 'The part that rests on this side of the board around the hole. The seating diameter and the keep-out follow from it. When the two sides carry different parts (a screw head on one, a nut on the other), run the calculation for each side.',
    mc_kc: 'Keep-out margin (k)',
    mc_kcInfo: 'Extra room left all around the part that sits on the board. It covers the position error of the part and of the hole, and the room a screwdriver or a socket needs. Zero is allowed.',
    mc_usz: 'Screw size (UNC / UNF)',
    mc_cl: 'Wanted diametral clearance (c)',
    mc_clInfo: 'The difference between the hole diameter and the major diameter of the screw. The published clearance classes for inch screws (close / normal / loose) disagree with each other, so the tool does not suggest a class; you enter the clearance. Zero is allowed.',
    mc_d: 'Diameter (d)',
    mc_step: 'Metric drill step (s)',
    mc_step005: '0.05 mm',
    mc_step01: '0.1 mm',
    mc_stepInfo: 'Depending on the fabricator, metric drills come in steps of 0.05 mm or 0.1 mm. Ask your fabricator which step it stocks.',

    mc_hole: 'Clearance hole diameter (D)',
    mc_holeSub: '{size}, {fit} series · {a}: {av} · {b}: {bv}',
    mc_keepout: 'Keep-out diameter (dk)',
    mc_keepoutSub: 'seating diameter {ds} + 2 × {k}',
    mc_rFits: 'ISO 273 holes: fine / medium / coarse',
    mc_rScrew: 'Nominal screw diameter (d) · pitch (P)',
    mc_clear: 'Diametral clearance, D − d',
    mc_play: 'Radial play, (D − d) / 2',
    mc_playSub: '{v} · the screw can move this far each way in its hole',
    mc_seat: 'Seating diameter (ds)',
    mc_seatNut: '{v} · circle through the corners of the hexagon, s = {s} · e min in the table: {e}',
    mc_ring: 'Bearing ring, (ds − D) / 2',
    mc_ringSub: '{v} · how far the part reaches beyond the edge of the hole',
    mc_rMetricUp: 'First metric drill not below D (step {s})',
    mc_rFracUp: 'First fractional inch drill not below D',
    mc_rGaugeUp: 'First number / letter drill not below D',
    mc_noGaugeUp: 'none: the largest letter drill is Z ({z})',
    mc_noGaugeDown: 'none: the smallest number drill is #80 ({a})',
    mc_noMetricDown: 'none: the diameter is below one step ({s})',
    mc_noFracDown: 'none: the diameter is below 1/64 in ({a})',
    mc_exact: 'exact match',
    mc_isNearest: 'nearest',
    mc_diff: 'difference {v}',

    mc_holeInch: 'Hole diameter (D)',
    mc_holeInchSub: '{name} · major diameter {d} + clearance {c}',
    mc_nearUp: 'Nearest drill not below D',
    mc_major: 'Major diameter of the screw (d)',
    mc_tpi: 'Threads per inch: UNC / UNF',
    mc_pitch: 'Pitch: UNC / UNF',
    mc_noUnc: 'size #0 has no coarse (UNC) series',

    mc_nearest: 'Nearest drill',
    mc_nearestUp: 'Nearest drill not below d',
    mc_rTarget: 'Wanted diameter (d)',
    mc_rMetricB: 'Metric: largest drill not above d',
    mc_rMetricA: 'Metric: smallest drill not below d',
    mc_rFracB: 'Fractional inch: largest drill not above d',
    mc_rFracA: 'Fractional inch: smallest drill not below d',
    mc_rGaugeB: 'Number / letter: largest drill not above d',
    mc_rGaugeA: 'Number / letter: smallest drill not below d',
    mc_rOther: 'Nearest drill that is not an exact match',
    mc_sysMetric: 'metric',
    mc_sysFrac: 'fractional inch',
    mc_sysNumber: 'number',
    mc_sysLetter: 'letter',

    mc_blkMetric: 'Metric screw table (mm)',
    mc_capMetric: 'ISO 273 holes; head, washer and nut dimensions',
    mc_blkInch: 'Inch screw table',
    mc_capInch: 'Unified Thread Standard: major diameter and threads per inch',
    mc_blkNear: 'Neighbouring drills (sorted by diameter)',
    mc_capNear: 'Metric (step {s}), fractional inch and number / letter drills together',
    mc_blkNotes: 'Notes',
    mc_tSize: 'Screw',
    mc_tPitch: 'Pitch',
    mc_tFine: 'Hole: fine',
    mc_tMedium: 'Hole: medium',
    mc_tCoarse: 'Hole: coarse',
    mc_tCap: 'Cap head',
    mc_tPan: 'Pan head',
    mc_tWasher: 'Washer',
    mc_tNutS: 'Nut s',
    mc_tNutE: 'Nut e min',
    mc_tMajorIn: 'Major dia. (in)',
    mc_tMajorMm: 'Major dia. (mm)',
    mc_tUnc: 'UNC (TPI)',
    mc_tUnf: 'UNF (TPI)',
    mc_tPUnc: 'UNC pitch (mm)',
    mc_tPUnf: 'UNF pitch (mm)',
    mc_tDrill: 'Drill',
    mc_tSystem: 'System',
    mc_tMm: 'mm',
    mc_tIn: 'in',
    mc_tDiff: 'Difference (mm)',
    mc_tTarget: 'wanted diameter d',

    mc_sHole: 'Clearance hole (ISO 273)',
    mc_stepLookup: 'Read from the table, not calculated: the row of the screw size, in the column of the hole series chosen.',
    mc_sSeat: 'Seating diameter',
    mc_stepSeat: 'Read from the table, not calculated: the outside diameter of the chosen part for this screw size.',
    mc_sNutS: 'Width across flats of the nut',
    mc_stepNutS: 'Read from the table, not calculated (ISO 4032).',
    mc_stepNut: 'The diameter of the circle through the corners of a hexagon of width s across the flats. The e min of the standard is slightly smaller because the corners are rounded; the larger value is used for the keep-out.',
    mc_sKeepout: 'Keep-out diameter',
    mc_sRing: 'Bearing ring',
    mc_sMargin: 'Keep-out margin in mm',
    mc_sClear: 'Clearance in mm',
    mc_sDia: 'Diameter in mm',
    mc_sMetricN: 'Number of metric steps',
    mc_sFracN: 'Number of 1/64 in steps',
    mc_stepUp: 'Rounded up: the first drill that is not below the diameter is wanted. A whole number stays as it is.',
    mc_stepBoth: 'Rounded down, the whole number gives the drill not above the diameter; rounded up, the drill not below it. For a whole number both are the same drill.',
    mc_sMetricUp: 'Metric drill above',
    mc_sMetricDown: 'Metric drill below',
    mc_sMetricEq: 'Metric drill, exact match',
    mc_sFracUp: 'Fractional inch drill above',
    mc_sFracDown: 'Fractional inch drill below',
    mc_sFracEq: 'Fractional inch drill, exact match',
    mc_sGaugeUp: 'Number / letter drill above',
    mc_sGaugeDown: 'Number / letter drill below',
    mc_sGaugeEq: 'Number / letter drill, exact match',
    mc_stepGaugeUp: 'Read from the table, not calculated: the first number or letter drill whose diameter is not below the wanted one.',
    mc_stepGaugeDown: 'Read from the table, not calculated: the last number or letter drill whose diameter is not above the wanted one.',
    mc_stepGaugeEq: 'Read from the table, not calculated: there is a number or letter drill of this diameter.',
    mc_stepNoGaugeUp: 'The table has no larger drill: the largest is Z (0.413 in).',
    mc_stepNoGaugeDown: 'The table has no smaller drill: the smallest is #80 (0.0135 in).',
    mc_stepNoMetricDown: 'The diameter is below one step: there is no metric drill below it.',
    mc_stepNoFracDown: 'The diameter is below 1/64 in: there is no fractional inch drill below it.',
    mc_sMajor: 'Major diameter of the screw (inch)',
    mc_stepMajor: 'For numbered sizes the major diameter follows this rule (Unified Thread Standard); N is the number of the size.',
    mc_stepQuarter: 'For fractional sizes the nominal size is the major diameter itself; nothing to calculate.',
    mc_sMajorMm: 'Major diameter of the screw (mm)',
    mc_sPitchUnc: 'Pitch, UNC',
    mc_sPitchUnf: 'Pitch, UNF',
    mc_stepTpi: 'The threads per inch (TPI) are read from the table.',
    mc_sHoleInch: 'Hole diameter',
    mc_sHoleIn: 'Hole diameter (inch)',
    mc_sNearest: 'Difference of the nearest drill from the wanted diameter',
    mc_whD: 'Hole diameter',
    mc_whd: 'Nominal screw diameter',
    mc_whMajor: 'Major diameter of the screw',
    mc_whDs: 'Seating diameter',
    mc_whN: 'Number of the screw size',
    mc_whTab: 'Table value (see the table below)',
    mc_whSteps: 'Number of steps (rounded to a whole number)',

    warn_mc_ringLow: 'The bearing ring is {b}, below the limit of {lim}: the part barely covers the hole. Use a washer or a closer hole series (fine or medium).',
    warn_mc_coarse: 'In the coarse series the screw has {c} of diametral clearance in its hole ({j} each way): the screws do not locate the board. Position it by other features (a pin, the wall of the enclosure, a connector).',
    err_mc_option: 'Unknown screw size, hole series or seating part.',
    err_mc_nonneg: 'The keep-out margin and the diametral clearance must be numbers of zero or more.',
    err_mc_positive: 'The diameter must be a number greater than zero.',
    err_mc_step: 'The metric drill step must be at least 0.001 mm.',
    err_mc_range: 'The value is too large: this tool covers diameters up to 1000 mm.',

    mc_n1: 'A board drawing gives the finished hole diameter; the fabricator drills a plated hole larger by the plating allowance.',
    mc_n2: 'The medium series of ISO 273 is the general-purpose series. The head and washer diameters and the width across flats of the nut are the maxima of the standards named. Countersunk screws are not covered.',
    mc_n3: 'Keep copper that must stay isolated, and components, outside the keep-out circle. A screw meant to ground the board needs exposed copper (no solder mask) under its head instead.',
    mc_n4: 'Number and letter drills are defined by a table, not by a formula; fractional inch drills go in steps of 1/64 in. For metric drills ask your fabricator which step it stocks.',
    mc_nInch: 'The published clearance-hole classes for inch screws (close / normal / loose) are not included: the public tables disagree with each other. You enter the clearance; the hole is the major diameter of the screw plus that clearance.',

    mc_dgAriaScrew: 'Top view of the mounting hole to scale: the hole, the nominal screw diameter inside it, the seating circle and the dashed keep-out circle, with their diameters',
    mc_dgAriaInch: 'Top view of the hole for an inch screw to scale: the hole and the major diameter of the screw inside it, with their diameters',
    mc_dgAriaDrill: 'The wanted diameter (dashed) with the next drill below and the next drill above as circles to scale, with their diameters',
    mc_dgTop: 'top view · to scale',
    mc_dgHole: 'hole',
    mc_dgScrew: 'screw',
    mc_dgKeepout: 'keep-out',
    mc_dgCap: 'cap head',
    mc_dgPan: 'pan head',
    mc_dgWasher: 'washer',
    mc_dgNut: 'nut corners',
    mc_dgWanted: 'wanted diameter',
    mc_dgBelow: 'drill below',
    mc_dgAbove: 'drill above',
    mc_dgExact: 'wanted, exact match',
  },
};

// Sources, shown with the calculation steps of the mode that uses them.
const REF = {
  iso273: 'ISO 273 (DIN EN 20273), clearance holes for bolts and screws',
  heads: 'ISO 4762, DIN 7985, DIN 125 / ISO 7089, ISO 4032: head, washer and nut dimensions (as tabulated by fasteners.eu)',
  iso262: 'ISO 262: coarse pitches',
  uts: 'Unified Thread Standard: major diameter = 0.060 in + 0.013 in × number',
  gauge: 'Number and letter gauge drill sizes (as tabulated in Wikipedia, Drill bit sizes)',
};
export const REFS = {
  screw: [REF.iso273, REF.heads, REF.iso262, REF.gauge],
  inch: [REF.uts, REF.gauge],
  drill: [REF.gauge],
};

const FIT_LABEL = { fine: 'mc_fitFine', medium: 'mc_fitMedium', coarse: 'mc_fitCoarse' };
const FIT_COLUMN = { fine: 'mc_tFine', medium: 'mc_tMedium', coarse: 'mc_tCoarse' };
const HEAD_LABEL = { cap: 'mc_hdCap', pan: 'mc_hdPan', washer: 'mc_hdWasher', nut: 'mc_hdNut', none: 'mc_hdNone' };
const HEAD_COLUMN = { cap: 'mc_tCap', pan: 'mc_tPan', washer: 'mc_tWasher', nut: 'mc_tNutS' };
const HEAD_DRAWN = { cap: 'mc_dgCap', pan: 'mc_dgPan', washer: 'mc_dgWasher', nut: 'mc_dgNut' };
const STEP_LABEL = { 0.05: 'mc_step005', 0.1: 'mc_step01' };
const SMALLEST = GAUGE_DRILLS[0]; // #80
const LARGEST = GAUGE_DRILLS[GAUGE_DRILLS.length - 1]; // Z

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

// Negative differences carry a real minus sign.
const n = (x, sig = 4) => fmt(x, sig).replace('-', '−');
const mmT = (x, sig = 5) => `${n(x, sig)} mm`;
const inT = (x, sig = 5) => `${n(x / MM_PER_IN, sig)} in`;
const milT = (x, sig = 4) => `${n(x / MM_PER_MIL, sig)} mil`;
/** A length of the result: mm and inch; readers who prefer mil get it first. */
const both = (x) => (isImperial() ? `${milT(x)} · ${mmT(x)} · ${inT(x)}` : `${mmT(x)} · ${inT(x)}`);
const short = (x) => (isImperial() ? milT(x) : mmT(x));
const heroLen = (x) => (isImperial()
  ? `${esc(n(x / MM_PER_MIL))} <span class="u">mil</span>`
  : `${esc(n(x, 5))} <span class="u">mm</span>`);
const signed = (x, sig = 3) => (x > 0 ? `+${n(x, sig)}` : n(x, sig));
const diffT = (c) => (c.exact ? t('mc_exact') : t('mc_diff', { v: isImperial() ? `${signed(c.diffMm / MM_PER_MIL)} mil` : `${signed(c.diffMm)} mm` }));
const stepT = (stepMm) => mmT(stepMm);

/** A metric drill is named by its size, a fractional one by its fraction, a gauge drill by its number or letter. */
const drillName = (c) => (c.system === 'metric' ? `${n(c.mm, 6)} mm` : c.system === 'frac' ? `${c.name} in` : c.name);
const drillSizes = (c) => (c.system === 'metric' ? `${n(c.inch, 5)} in` : `${mmT(c.mm)} · ${n(c.inch, 5)} in`);
const systemName = (c) => t(c.system === 'metric' ? 'mc_sysMetric' : c.system === 'frac' ? 'mc_sysFrac' : c.kind === 'letter' ? 'mc_sysLetter' : 'mc_sysNumber');
const drillLine = (c, nearest) => `${drillName(c)} · ${drillSizes(c)} · ${diffT(c)}${c === nearest ? ` · ${t('mc_isNearest')}` : ''}`;
const drillHero = (c) => (c.system === 'metric'
  ? `${esc(n(c.mm, 6))} <span class="u">mm</span>`
  : c.system === 'frac' ? `${esc(c.name)} <span class="u">in</span>` : esc(c.name));
const drillSub = (c) => `${systemName(c)} · ${drillSizes(c)} · ${diffT(c)}`;

const note = (key) => `<p class="note">${esc(t(key))}</p>`;
const notes = (...keys) => block('mc_blkNotes', keys.map(note).join(''));

// ---------------------------------------------------------------------------
// Diagrams: concentric circles to scale, each with its diameter
// ---------------------------------------------------------------------------

const DW = 500;
const DH = 230;
const CX = 118;
const CY = 120;
const RMAX = 94; // radius of the largest circle
const LX = 236; // where the labels start
const RMIN = 1.5; // a circle that would vanish is still drawn

/**
 * items: [{ dMm, cls, label, hex? }], largest first. All radii share one scale,
 * so the circles are to scale against each other.
 */
function rings(items, live, aria) {
  const scale = (2 * RMAX) / Math.max(...items.map((it) => it.dMm));
  const radius = (it) => Math.min(RMAX, Math.max(RMIN, (it.dMm * scale) / 2));
  let b = text(8, 14, t('mc_dgTop'), { cls: 'title', anchor: 'start' })
    + path(`M${CX - RMAX - 6},${CY}H${CX + RMAX + 6}M${CX},${CY - RMAX - 6}V${CY + RMAX + 6}`, 'ext');
  for (const it of items) {
    const r = radius(it);
    if (it.hex) {
      // A hexagon nut: its corners lie on the seating circle.
      b += polygon([0, 1, 2, 3, 4, 5].map((k) => [CX + r * Math.cos((k * Math.PI) / 3), CY + r * Math.sin((k * Math.PI) / 3)]), it.cls)
        + circle(CX, CY, r, 'leader');
    } else {
      b += circle(CX, CY, r, it.cls);
    }
  }
  // Labels in a column at the right, the largest circle at the top; the leaders do not cross.
  const gap = items.length > 1 ? Math.min(44, 150 / (items.length - 1)) : 0;
  const top = CY + 4 - (gap * (items.length - 1)) / 2;
  items.forEach((it, i) => {
    const r = radius(it);
    const ly = top + i * gap;
    const dy = Math.max(-0.8 * r, Math.min(0.8 * r, ly - 4 - CY));
    b += callout(CX + Math.sqrt(r * r - dy * dy), CY + dy, LX, ly, it.label, { cls: live ? 'val' : 'sym', anchor: 'start' });
  });
  return svg(DW, DH, b, aria, { wide: true });
}

const tag = (sym, mm, what, live) => (live ? `${sym} = ${short(mm)} · ${what}` : `${sym} · ${what}`);

function screwDiagram(r, live) {
  const items = [];
  if (r.seat) {
    items.push({ dMm: r.keepoutMm, cls: 'dim', label: tag('dk', r.keepoutMm, t('mc_dgKeepout'), live) });
    items.push({ dMm: r.seat.dMm, cls: 'soft', hex: r.head === 'nut', label: tag('ds', r.seat.dMm, t(HEAD_DRAWN[r.head]), live) });
  }
  items.push({ dMm: r.holeMm, cls: 'hole', label: tag('D', r.holeMm, t('mc_dgHole'), live) });
  items.push({ dMm: r.dMm, cls: 'zone', label: tag('d', r.dMm, `${t('mc_dgScrew')} ${r.size}`, live) });
  return rings(items, live, t('mc_dgAriaScrew'));
}

function inchDiagram(r, live) {
  return rings([
    { dMm: r.holeMm, cls: 'hole', label: tag('D', r.holeMm, t('mc_dgHole'), live) },
    { dMm: r.majorMm, cls: 'zone', label: tag('d', r.majorMm, `${t('mc_dgScrew')} ${r.name}${r.number === null ? ' in' : ''}`, live) },
  ], live, t('mc_dgAriaInch'));
}

/** The wanted diameter between the next smaller and the next larger drill of all systems. */
function drillDiagram(r) {
  const nb = r.neighbours;
  const lo = nb.below[nb.below.length - 1];
  const hi = nb.above[0];
  const names = (row) => row.drills.map(drillName).join(' = ');
  return rings([
    hi && { dMm: hi.mm, cls: 'soft', label: `${names(hi)} · ${t('mc_dgAbove')}` },
    { dMm: r.diameterMm, cls: 'dim', label: `d = ${short(r.diameterMm)} · ${t(nb.exact ? 'mc_dgExact' : 'mc_dgWanted')}` },
    lo && { dMm: lo.mm, cls: 'hole', label: `${names(lo)} · ${t('mc_dgBelow')}` },
  ].filter(Boolean), true, t('mc_dgAriaDrill'));
}

/** Without a result the drill drawing shows the three circles with their symbols only. */
function drillSketch() {
  return rings([
    { dMm: 1.12, cls: 'soft', label: `D↑ · ${t('mc_dgAbove')}` },
    { dMm: 1, cls: 'dim', label: `d · ${t('mc_dgWanted')}` },
    { dMm: 0.88, cls: 'hole', label: `D↓ · ${t('mc_dgBelow')}` },
  ], false, t('mc_dgAriaDrill'));
}

function diagram(v, u, r) {
  if (r?.ok) return r.mode === 'drill' ? drillDiagram(r) : r.mode === 'inch' ? inchDiagram(r, true) : screwDiagram(r, true);
  // Invalid input: the choices still show, with symbols instead of values.
  if (v?.mode === 'drill') return drillSketch();
  if (v?.mode === 'inch') {
    const x = inchHole({ size: v.usz, clearanceMm: 0.3 });
    return inchDiagram(x.ok ? x : inchHole({ size: 'n4', clearanceMm: 0.3 }), false);
  }
  const x = mountingHole({ size: v?.sz, fit: v?.fit, head: v?.hd, marginMm: 0.5 });
  return screwDiagram(x.ok ? x : mountingHole({ size: 'M3', marginMm: 0.5 }), false);
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

// Steps are written in mm (and inch), to six decimals; values below a micrometre keep their digits.
const q6 = (x) => (Math.abs(x) >= 1e-3 ? fmt(Number(x.toFixed(6)), 12) : fmt(x, 7)).replace('-', '−');
const mmq = (x) => tx(`${q6(x)} mm`);
const inq = (x) => tx(`${q6(x)} in`);
const nq = (x) => tx(q6(x));
const perIn = () => tx(`${fmt(MM_PER_IN)} mm/in`);
const tab = (...of) => `d_{tab}(${of.map(tx).join(', ')})`;

/** A value entered in mil or inch, converted to mm; nothing for a value entered in mm. */
function converted(label, sym, value, unit, mm) {
  if (!unit || unit === 'mm' || !Number.isFinite(value)) return null;
  const factor = unit === 'in' ? perIn() : tx(`${fmt(MM_PER_MIL)} mm/mil`);
  return { label, sym, num: `${tx(`${fmt(value, 10)} ${unitLabel(unit)}`)} \\cdot ${factor}`, res: mmq(mm) };
}

/** The gauge drill on one side, read from the table, or the reason there is none. */
function gaugeStep(c, side, sym, dMm) {
  if (side === 'eq') return { label: 'mc_sGaugeEq', sym: `D_g = ${tab(c.name)}`, res: `${inq(c.inch)} = ${mmq(c.mm)}`, note: 'mc_stepGaugeEq' };
  const up = side === 'up';
  if (c) {
    return { label: up ? 'mc_sGaugeUp' : 'mc_sGaugeDown', sym: `D_{g${up ? '↑' : '↓'}} = ${tab(c.name)}`, res: `${inq(c.inch)} = ${mmq(c.mm)}`, note: up ? 'mc_stepGaugeUp' : 'mc_stepGaugeDown' };
  }
  return up
    ? { label: 'mc_sGaugeUp', sym: `${sym} = ${mmq(dMm)} > ${tab(LARGEST.name)} = ${mmq(LARGEST.mm)}`, note: 'mc_stepNoGaugeUp' }
    : { label: 'mc_sGaugeDown', sym: `${sym} = ${mmq(dMm)} < ${tab(SMALLEST.name)} = ${mmq(SMALLEST.mm)}`, note: 'mc_stepNoGaugeDown' };
}

const metricCount = (dr, sym, noteKey) => ({ label: 'mc_sMetricN', sym: `\\frac{${sym}}{s}`, num: `\\frac{${mmq(dr.diameterMm)}}{${mmq(dr.stepMm)}}`, res: nq(dr.metric.ratio), note: noteKey });
const metricSize = (dr, c, label, sym) => ({ label, sym: `${sym} = n \\cdot s`, num: `${c.count} \\cdot ${mmq(dr.stepMm)}`, res: mmq(c.mm) });
const fracCount = (dr, sym, noteKey) => ({ label: 'mc_sFracN', sym: `\\frac{${sym}}{${perIn()}} \\cdot 64`, num: `\\frac{${mmq(dr.diameterMm)}}{${perIn()}} \\cdot 64`, res: nq(dr.frac.ratio), note: noteKey });
const fracSize = (c, label, sym) => ({ label, sym: `${sym} = \\frac{n}{64} \\cdot ${perIn()}`, num: `\\frac{${c.count}}{64} \\cdot ${perIn()}`, res: `${mmq(c.mm)} = ${tx(`${c.name} in`)}` });

/** The first drill at or above a hole diameter: fractional inch and gauge, and metric where the hole is not a metric size. */
function drillsAbove(dr, { metric }) {
  return [
    metric && metricCount(dr, 'D', 'mc_stepUp'),
    metric && metricSize(dr, dr.metric.above, 'mc_sMetricUp', 'D_{m↑}'),
    fracCount(dr, 'D', 'mc_stepUp'),
    fracSize(dr.frac.above, 'mc_sFracUp', 'D_{f↑}'),
    gaugeStep(dr.gauge.above, 'up', 'D', dr.diameterMm),
  ];
}

function screwSteps(r, v, u) {
  const s = r.seat;
  const hole = mmq(r.holeMm);
  const d = mmq(r.dMm);
  const nut = r.head === 'nut';
  return steps([
    { label: 'mc_sHole', sym: `D = ${tab(r.size, t(FIT_COLUMN[r.fit]))}`, res: hole, note: 'mc_stepLookup' },
    { label: 'mc_clear', sym: 'c = D − d', num: `${hole} − ${d}`, res: mmq(r.clearanceMm) },
    { label: 'mc_play', sym: 'j = \\frac{D − d}{2}', num: `\\frac{${hole} − ${d}}{2}`, res: mmq(r.playMm) },
    s && nut && { label: 'mc_sNutS', sym: `s = ${tab(r.size, t('mc_tNutS'))}`, res: mmq(s.acrossFlatsMm), note: 'mc_stepNutS' },
    s && nut && { label: 'mc_sSeat', sym: 'd_s = \\frac{2 \\cdot s}{\\sqrt{3}}', num: `\\frac{2 \\cdot ${mmq(s.acrossFlatsMm)}}{\\sqrt{3}}`, res: mmq(s.dMm), note: 'mc_stepNut' },
    s && !nut && { label: 'mc_sSeat', sym: `d_s = ${tab(r.size, t(HEAD_COLUMN[r.head]))}`, res: mmq(s.dMm), note: 'mc_stepSeat' },
    s && converted('mc_sMargin', 'k', v?.kc, u?.kc, r.marginMm),
    s && { label: 'mc_sKeepout', sym: 'd_k = d_s + 2 \\cdot k', num: `${mmq(s.dMm)} + 2 \\cdot ${mmq(r.marginMm)}`, res: mmq(r.keepoutMm) },
    s && { label: 'mc_sRing', sym: 'b = \\frac{d_s − D}{2}', num: `\\frac{${mmq(s.dMm)} − ${hole}}{2}`, res: mmq(r.ringMm) },
    ...drillsAbove(r.drills, { metric: false }),
  ], {
    refs: REFS.screw,
    where: [
      ['D', 'mc_whD', 'fit'],
      ['d', 'mc_whd', 'sz'],
      ['d_{tab}', 'mc_whTab'],
      s && ['d_s', 'mc_whDs', 'hd'],
      s && ['k', 'mc_kc', 'kc'],
      ['n', 'mc_whSteps'],
    ],
  });
}

function inchSteps(r, v, u) {
  const numbered = r.number !== null;
  return steps([
    numbered
      ? { label: 'mc_sMajor', sym: `d_{in} = ${tx(`${fixed(0.06, 3)} in`)} + ${tx(`${fixed(0.013, 3)} in`)} \\cdot N`,
        num: `${tx(`${fixed(0.06, 3)} in`)} + ${tx(`${fixed(0.013, 3)} in`)} \\cdot ${r.number}`, res: inq(r.majorIn), note: 'mc_stepMajor' }
      : { label: 'mc_sMajor', sym: `d_{in} = ${tx(`${r.name} in`)}`, res: inq(r.majorIn), note: 'mc_stepQuarter' },
    { label: 'mc_sMajorMm', sym: `d = d_{in} \\cdot ${perIn()}`, num: `${inq(r.majorIn)} \\cdot ${perIn()}`, res: mmq(r.majorMm) },
    r.unc && { label: 'mc_sPitchUnc', sym: `P_{UNC} = \\frac{${tx(`${fmt(MM_PER_IN)} mm`)}}{TPI_{UNC}}`, num: `\\frac{${tx(`${fmt(MM_PER_IN)} mm`)}}{${r.unc}}`, res: mmq(r.pitchUncMm), note: 'mc_stepTpi' },
    { label: 'mc_sPitchUnf', sym: `P_{UNF} = \\frac{${tx(`${fmt(MM_PER_IN)} mm`)}}{TPI_{UNF}}`, num: `\\frac{${tx(`${fmt(MM_PER_IN)} mm`)}}{${r.unf}}`, res: mmq(r.pitchUnfMm), note: 'mc_stepTpi' },
    converted('mc_sClear', 'c', v?.cl, u?.cl, r.clearanceMm),
    { label: 'mc_sHoleInch', sym: 'D = d + c', num: `${mmq(r.majorMm)} + ${mmq(r.clearanceMm)}`, res: mmq(r.holeMm) },
    { label: 'mc_sHoleIn', sym: `D_{in} = \\frac{D}{${perIn()}}`, num: `\\frac{${mmq(r.holeMm)}}{${perIn()}}`, res: inq(r.holeIn) },
    ...drillsAbove(r.drills, { metric: true }),
  ], {
    refs: REFS.inch,
    where: [
      ['d', 'mc_whMajor', 'usz'],
      numbered && ['N', 'mc_whN', 'usz'],
      ['c', 'mc_cl', 'cl'],
      ['D', 'mc_whD'],
      ['s', 'mc_step'],
      ['n', 'mc_whSteps'],
      ['d_{tab}', 'mc_whTab'],
    ],
  });
}

function drillSteps(r, v, u) {
  const { metric, frac, gauge } = r;
  const list = [converted('mc_sDia', 'd', v?.d, u?.d, r.diameterMm), metricCount(r, 'd', 'mc_stepBoth')];
  if (metric.below && metric.below === metric.above) {
    list.push(metricSize(r, metric.below, 'mc_sMetricEq', 'D_m'));
  } else {
    list.push(metric.below
      ? metricSize(r, metric.below, 'mc_sMetricDown', 'D_{m↓}')
      : { label: 'mc_sMetricDown', sym: `d = ${mmq(r.diameterMm)} < s = ${mmq(r.stepMm)}`, note: 'mc_stepNoMetricDown' });
    list.push(metricSize(r, metric.above, 'mc_sMetricUp', 'D_{m↑}'));
  }
  list.push(fracCount(r, 'd', 'mc_stepBoth'));
  if (frac.below && frac.below === frac.above) {
    list.push(fracSize(frac.below, 'mc_sFracEq', 'D_f'));
  } else {
    list.push(frac.below
      ? fracSize(frac.below, 'mc_sFracDown', 'D_{f↓}')
      : { label: 'mc_sFracDown', sym: `d = ${inq(r.diameterIn)} < ${tx('1/64 in')}`, note: 'mc_stepNoFracDown' });
    list.push(fracSize(frac.above, 'mc_sFracUp', 'D_{f↑}'));
  }
  if (gauge.below && gauge.below === gauge.above) {
    list.push(gaugeStep(gauge.below, 'eq'));
  } else {
    list.push(gaugeStep(gauge.below, 'down', 'd', r.diameterMm), gaugeStep(gauge.above, 'up', 'd', r.diameterMm));
  }
  list.push({ label: 'mc_sNearest', sym: 'Δ = D_n − d', num: `${mmq(r.nearest.mm)} − ${mmq(r.diameterMm)}`, res: mmq(r.nearest.diffMm) });
  return steps(list, {
    refs: REFS.drill,
    where: [
      ['d', 'mc_d', 'd'],
      ['s', 'mc_step', 'step'],
      ['n', 'mc_whSteps'],
      ['d_{tab}', 'mc_whTab'],
      ['D_n', 'mc_nearest'],
    ],
  });
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

const grid = (caption, head, body) => `<div class="table-scroll"><table class="grid"><caption>${esc(caption)}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
const th = (key, on) => `<th scope="col"${on ? ' class="on-col"' : ''}>${esc(t(key))}</th>`;

/** All metric sizes; the row of the screw and the column of the hole series are marked. */
function metricTable(r) {
  const cols = [
    ['mc_tPitch', (s) => s.pitchMm],
    ...FITS.map((fit) => [FIT_COLUMN[fit], (s) => s.holeMm[fit], fit]),
    ['mc_tCap', (s) => s.capMm], ['mc_tPan', (s) => s.panMm], ['mc_tWasher', (s) => s.washerMm],
    ['mc_tNutS', (s) => s.nutSMm], ['mc_tNutE', (s) => s.nutEMinMm],
  ];
  const head = th('mc_tSize') + cols.map(([key, , fit]) => th(key, fit === r.fit)).join('');
  const body = METRIC_SCREWS.map((s) => {
    const on = s.size === r.size;
    const cells = cols.map(([, get, fit]) => {
      const cls = fit === r.fit ? (on ? 'hit' : 'on-col') : '';
      return `<td${cls ? ` class="${cls}"` : ''}>${fmt(get(s))}</td>`;
    }).join('');
    return `<tr${on ? ' class="on-row"' : ''}><th scope="row">${esc(s.size)}</th>${cells}</tr>`;
  }).join('');
  return grid(t('mc_capMetric'), head, body);
}

const inchName = (s) => (s.number === null ? `${s.name} in` : s.name);

/** All inch sizes; the row of the screw is marked. */
function inchTable(r) {
  const head = ['mc_tSize', 'mc_tMajorIn', 'mc_tMajorMm', 'mc_tUnc', 'mc_tUnf', 'mc_tPUnc', 'mc_tPUnf'].map((k) => th(k)).join('');
  const body = INCH_SCREWS.map((s) => {
    const on = s.key === r.size;
    const cells = [
      fixed(s.majorIn, 3), fmt(s.majorIn * MM_PER_IN, 5), s.unc ?? '–', s.unf, s.unc ? fmt(MM_PER_IN / s.unc) : '–', fmt(MM_PER_IN / s.unf),
    ].map((x, i) => `<td${on && i === 0 ? ' class="hit"' : ''}>${esc(x)}</td>`).join('');
    return `<tr${on ? ' class="on-row"' : ''}><th scope="row">${esc(inchName(s))}</th>${cells}</tr>`;
  }).join('');
  return grid(t('mc_capInch'), head, body);
}

/** The drills of all systems around the wanted diameter, smallest first; the wanted diameter is marked. */
function nearTable(r) {
  const head = ['mc_tDrill', 'mc_tSystem', 'mc_tMm', 'mc_tIn', 'mc_tDiff'].map((k) => th(k)).join('');
  const line = (row) => {
    const name = row.drills.map(drillName).join(' = ');
    const cells = `<td>${esc(row.drills.map(systemName).join(' / '))}</td><td${row.exact ? ' class="hit"' : ''}>${esc(n(row.mm, 6))}</td><td>${esc(n(row.inch, 5))}</td><td>${esc(row.exact ? '0' : signed(row.diffMm))}</td>`;
    return `<tr${row.exact ? ' class="on-row"' : ''}><th scope="row">${esc(row.exact ? `${name} · ${t('mc_tTarget')}` : name)}</th>${cells}</tr>`;
  };
  const nb = r.neighbours;
  const target = nb.exact
    ? line(nb.exact)
    : `<tr class="on-row"><th scope="row">${esc(t('mc_tTarget'))}</th><td>–</td><td class="hit">${esc(n(r.diameterMm, 6))}</td><td>${esc(n(r.diameterIn, 5))}</td><td>0</td></tr>`;
  return grid(t('mc_capNear', { s: stepT(r.stepMm) }), head, nb.below.map(line).join('') + target + nb.above.map(line).join(''));
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

/** A drill as a row value, or the reason this side has none. */
const drillOr = (c, nearest, none) => esc(c ? drillLine(c, nearest) : none);
const noGaugeUp = () => t('mc_noGaugeUp', { z: `${n(LARGEST.inch)} in` });
const noGaugeDown = () => t('mc_noGaugeDown', { a: `${n(SMALLEST.inch)} in` });

function renderScrew(r, v, u) {
  const s = r.seat;
  const others = FITS.filter((f) => f !== r.fit);
  const warn = messages('warn', r.warnings, {
    mc_ringLow: s ? { b: mmT(r.ringMm), lim: mmT(r.ringMinMm) } : {},
    mc_coarse: { c: mmT(r.clearanceMm), j: mmT(r.playMm) },
  });
  const dr = r.drills;
  return heroes([
    ['mc_hole', heroLen(r.holeMm), esc(t('mc_holeSub', {
      size: r.size, fit: t(FIT_LABEL[r.fit]), a: t(FIT_LABEL[others[0]]), av: short(r.holesMm[others[0]]), b: t(FIT_LABEL[others[1]]), bv: short(r.holesMm[others[1]]),
    }))],
    s && ['mc_keepout', heroLen(r.keepoutMm), esc(t('mc_keepoutSub', { ds: short(s.dMm), k: short(r.marginMm) }))],
  ])
    + warn
    + screwSteps(r, v, u)
    + block('results', rows([
      ['mc_hole', esc(`${both(r.holeMm)} · ${r.size}, ${t(FIT_LABEL[r.fit])}`), true],
      ['mc_rFits', esc(`${n(r.holesMm.fine)} / ${n(r.holesMm.medium)} / ${mmT(r.holesMm.coarse)}`)],
      ['mc_rScrew', esc(`${mmT(r.dMm)} · ${mmT(r.pitchMm)}`)],
      ['mc_clear', esc(both(r.clearanceMm))],
      ['mc_play', esc(t('mc_playSub', { v: both(r.playMm) }))],
      s && ['mc_seat', esc(r.head === 'nut'
        ? t('mc_seatNut', { v: both(s.dMm), s: mmT(s.acrossFlatsMm), e: mmT(s.acrossCornersMinMm) })
        : `${both(s.dMm)} · ${t(HEAD_LABEL[r.head])}`)],
      s && ['mc_keepout', esc(both(r.keepoutMm)), true],
      s && ['mc_ring', esc(t('mc_ringSub', { v: both(r.ringMm) }))],
      ['mc_rFracUp', drillOr(dr.frac.above, null, '')],
      ['mc_rGaugeUp', drillOr(dr.gauge.above, null, noGaugeUp())],
    ]))
    + block('mc_blkMetric', metricTable(r))
    + notes('mc_n1', 'mc_n2', 'mc_n3', 'mc_n4');
}

function renderInch(r, v, u) {
  const dr = r.drills;
  const name = r.number === null ? `${r.name} in` : r.name;
  const up = dr.nearestAbove;
  return heroes([
    ['mc_holeInch', heroLen(r.holeMm), esc(`${t('mc_holeInchSub', { name, d: short(r.majorMm), c: short(r.clearanceMm) })} · ${isImperial() ? mmT(r.holeMm) : inT(r.holeMm)}`)],
    ['mc_nearUp', drillHero(up), esc(drillSub(up))],
  ])
    + inchSteps(r, v, u)
    + block('results', rows([
      ['mc_holeInch', esc(both(r.holeMm)), true],
      ['mc_major', esc(`${name} · ${fixed(r.majorIn, 3)} in · ${mmT(r.majorMm)}`)],
      ['mc_tpi', esc(r.unc ? `${r.unc} / ${r.unf}` : `– / ${r.unf} · ${t('mc_noUnc')}`)],
      ['mc_pitch', esc(r.unc ? `${n(r.pitchUncMm)} / ${mmT(r.pitchUnfMm, 4)}` : `– / ${mmT(r.pitchUnfMm, 4)}`)],
      ['mc_cl', esc(both(r.clearanceMm))],
      [t('mc_rMetricUp', { s: stepT(dr.stepMm) }), drillOr(dr.metric.above, up, ''), false, true],
      ['mc_rFracUp', drillOr(dr.frac.above, up, '')],
      ['mc_rGaugeUp', drillOr(dr.gauge.above, up, noGaugeUp())],
    ]))
    + block('mc_blkInch', inchTable(r))
    + notes('mc_n1', 'mc_nInch', 'mc_n4');
}

function renderDrill(r, v, u) {
  const near = r.nearest;
  const strong = (c) => !!c && c === near;
  return heroes([
    ['mc_nearest', drillHero(near), esc(drillSub(near))],
    ['mc_nearestUp', drillHero(r.nearestAbove), esc(drillSub(r.nearestAbove))],
  ])
    + drillSteps(r, v, u)
    + block('results', rows([
      ['mc_rTarget', esc(both(r.diameterMm))],
      ['mc_rMetricB', drillOr(r.metric.below, near, t('mc_noMetricDown', { s: stepT(r.stepMm) })), strong(r.metric.below)],
      ['mc_rMetricA', drillOr(r.metric.above, near, ''), strong(r.metric.above)],
      ['mc_rFracB', drillOr(r.frac.below, near, t('mc_noFracDown', { a: mmT(MM_PER_IN / 64) })), strong(r.frac.below)],
      ['mc_rFracA', drillOr(r.frac.above, near, ''), strong(r.frac.above)],
      ['mc_rGaugeB', drillOr(r.gauge.below, near, noGaugeDown()), strong(r.gauge.below)],
      ['mc_rGaugeA', drillOr(r.gauge.above, near, noGaugeUp()), strong(r.gauge.above)],
      near.exact && r.nearestOther && ['mc_rOther', esc(drillLine(r.nearestOther, null))],
    ]))
    + block('mc_blkNear', nearTable(r))
    + notes('mc_n1', 'mc_n4');
}

function render(r, v, u) {
  if (!r.ok) return invalid(r.errors);
  if (r.mode === 'drill') return renderDrill(r, v, u);
  if (r.mode === 'inch') return renderInch(r, v, u);
  return renderScrew(r, v, u);
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const isScrew = (v) => v.mode !== 'inch' && v.mode !== 'drill';
const isInch = (v) => v.mode === 'inch';
const isDrill = (v) => v.mode === 'drill';

export default {
  id: 'mechanical',
  strings,
  diagram,
  render,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'mode', type: 'choice', label: 'mc_mode', default: 'screw',
          options: [{ value: 'screw', label: 'mc_modeScrew' }, { value: 'inch', label: 'mc_modeInch' }, { value: 'drill', label: 'mc_modeDrill' }] },
      ],
    },
    {
      title: 'mc_secScrew',
      show: isScrew,
      fields: [
        { key: 'sz', type: 'select', label: 'mc_sz', default: 'M3', show: isScrew,
          options: METRIC_SCREWS.map((s) => ({ value: s.size, label: s.size, raw: true })) },
        { key: 'fit', type: 'choice', label: 'mc_fit', default: 'medium', info: 'mc_fitInfo', show: isScrew,
          options: FITS.map((f) => ({ value: f, label: FIT_LABEL[f] })) },
        { key: 'hd', type: 'select', label: 'mc_hd', default: 'washer', info: 'mc_hdInfo', show: isScrew,
          options: HEADS.map((h) => ({ value: h, label: HEAD_LABEL[h] })) },
        { key: 'kc', type: 'number', label: 'mc_kc', default: 0.5, units: ['mm', 'mil'], pref: 'length', valid: 'nonneg', info: 'mc_kcInfo',
          show: (v) => isScrew(v) && v.hd !== 'none' },
      ],
    },
    {
      title: 'mc_secInch',
      show: isInch,
      fields: [
        { key: 'usz', type: 'select', label: 'mc_usz', default: 'n4', show: isInch,
          options: INCH_SCREWS.map((s) => ({ value: s.key, label: inchName(s), raw: true })) },
        { key: 'cl', type: 'number', label: 'mc_cl', default: 0.3, units: ['mm', 'mil', 'in'], pref: 'length', valid: 'nonneg', info: 'mc_clInfo', show: isInch },
      ],
    },
    {
      title: 'mc_secDrill',
      show: isDrill,
      fields: [
        { key: 'd', type: 'number', label: 'mc_d', default: 3.2, units: ['mm', 'in', 'mil'], pref: 'length', show: isDrill },
        { key: 'step', type: 'choice', label: 'mc_step', default: String(METRIC_STEP_MM), info: 'mc_stepInfo', show: isDrill,
          options: METRIC_STEPS_MM.map((s) => ({ value: String(s), label: STEP_LABEL[s] })) },
      ],
    },
  ],

  compute(v, u) {
    // A field that is empty or not a number is NaN; the engine reports it.
    const mm = (k) => (Number.isFinite(v[k]) && lengthUnits.includes(u?.[k]) ? toMm(v[k], u[k]) : NaN);
    if (v.mode === 'inch') return inchHole({ size: v.usz, clearanceMm: mm('cl') });
    if (v.mode === 'drill') return drillFinder({ diameterMm: mm('d'), stepMm: Number(v.step) });
    return mountingHole({ size: v.sz, fit: v.fit, head: v.hd, marginMm: mm('kc') });
  },
};
