import { fMax, stitching, slot, lcFilter, lcGain, radiated, C0, RAD_LOOP, RAD_CABLE, RAD_LIMITS } from '../engine/emc.js';
import { toMm } from '../engine/units.js';
import { heroes, rows, block, steps, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, fixed, si, siHtml, unitLabel, esc } from '../ui/format.js';
import { svg, text, path, rect, circle, ring, axes, wave, dimH, dimV, arrow, poly, callout, twoTerm, wire, node, ground, terminal } from '../ui/svg.js';
import { t } from '../i18n.js';
import { isImperial } from '../prefs.js';

const FARAD = 'farad'; // 'F' would render as °F

const strings = {
  tr: {
    em_mode: 'Hesap',
    em_via: 'Dikiş via aralığı',
    em_slot: 'Yarık / açıklık',
    em_lc: 'LC / ferrit filtre',
    em_secVia: 'Dikiş viaları',
    em_fsrc: 'En yüksek frekans',
    em_fromTr: 'Yükselme süresinden',
    em_fromClk: 'Saat harmoniğinden',
    em_direct: 'Doğrudan',
    em_tr: 'Yükselme süresi tr (10–90 %)',
    em_trInfo: 'Kart üzerindeki en hızlı kenar. Saat frekansı düşük olsa bile hızlı kenarlar yüksek frekans içeriği üretir: f ≈ 0,35/tr.',
    em_fclk: 'Saat frekansı',
    em_harm: 'Harmonik sayısı',
    em_harmInfo: 'Dikkate alınacak en yüksek harmonik (ör. 5. harmonik). Kare dalgada tek harmonikler baskındır.',
    em_f: 'Frekans',
    em_er: 'Dielektrik sabiti εr',
    em_erInfo: 'Düzlemler arasındaki malzemenin εr değeri; dalga boyu dielektrik içinde √εr kat kısalır.',
    em_rule: 'Kural',
    em_l20: 'λ/20 (önerilen)',
    em_l10: 'λ/10 (en geniş)',
    em_edge: 'Kenar uzunluğu',
    em_edgeInfo: 'İsteğe bağlı: bu kenar boyunca gereken via sayısı hesaplanır.',
    em_secSlot: 'Yarık',
    em_len: 'Yarık uzunluğu (en uzun boyut)',
    em_lenInfo: 'Açıklığın en uzun boyutu: havalandırma yarığı, panel birleşim yeri veya dönüş yolunu kesen düzlem yarığı. Alan değil, uzunluk belirleyicidir.',
    em_eeff: 'Etkin dielektrik sabiti εeff',
    em_eeffInfo: 'Kutu duvarındaki açıklık için 1 (hava). Kart düzlemindeki yarık için yaklaşık (εr + 1)/2.',
    em_fs: 'İlgilenilen frekans',
    em_target: 'Hedef ekranlama',
    em_targetInfo: 'İsteğe bağlı: bu ekranlama için izin verilen en uzun yarık hesaplanır.',
    em_secLc: 'LC alçak geçiren filtre',
    em_l: 'Endüktans L (bobin / ferrit boncuk)',
    em_lInfo: 'Ferrit boncukta düşük frekans endüktansı: empedans eğrisinin endüktif bölümünden L = Z/(2πf). DC akım bu değeri belirgin şekilde düşürür.',
    em_c: 'Kapasite C',
    em_cInfo: 'Filtre çıkışındaki toplam kapasite; seramikte DC öngerilim etkisini hesaba katın.',
    em_rs: 'Seri direnç (kaynak + DCR)',
    em_rsInfo: 'Kaynak direnci, bobin/boncuk DC direnci ve kondansatör ESR’sinin toplamı. Sönüm sağlayan tek direnç çoğu zaman budur.',
    em_rl: 'Yük direnci',
    em_rlInfo: 'İsteğe bağlı: yükün eşdeğer direnci V/I. Boş bırakılırsa yük yok (en kötü durum, en yüksek Q).',
    em_fx: 'Zayıflatma istenen frekans',
    em_fxInfo: 'Ör. bastırmak istediğiniz DC-DC anahtarlama frekansı veya saat frekansı.',
    em_damp: 'Sönüm',
    em_none: 'Yok',
    em_rc: 'Rd–Cd ekle',
    em_rd: 'Sönüm direnci Rd',
    em_cd: 'Sönüm kondansatörü Cd',
    em_cdInfo: 'Rd ile seri, C’ye paralel; DC akım taşımaz. Cd ≥ 4·C tipik başlangıçtır.',
    em_pitch: 'En büyük via aralığı',
    em_fmax: 'En yüksek frekans',
    em_lambda: 'Dielektrik içinde dalga boyu λ',
    em_count: 'Kenar boyunca via sayısı',
    em_fres: 'Yarık rezonansı (L = λ/2)',
    em_se: 'Tahmini ekranlama',
    em_seNone: 'yok (≤ 0 dB)',
    em_lambdaF: 'Bu frekansta dalga boyu λ',
    em_ratio: 'L / λ',
    em_lmax: 'Hedef için en uzun yarık',
    em_f0: 'Rezonans (kesim) frekansı f0',
    em_att: 'Zayıflatma',
    em_z0: 'Karakteristik empedans √(L/C)',
    em_q: 'Kalite faktörü Q',
    em_peak: 'Rezonans tepesi',
    em_peakAt: '{f} frekansında',
    em_attBare: 'Sönümsüz zayıflatma',
    em_suggest: 'Önerilen sönüm (n = Cd/C = 4)',
    em_suggestV: 'Cd = {cd}, Rd = {rd}',
    em_resp: 'Filtre',
    em_c0: 'Işığın boşluktaki hızı',
    em_stepFres: 'Yük bağlıyken rezonans frekansı',
    em_stepDamped: 'Rd–Cd kolu ile transfer fonksiyonu üçüncü derecedendir; f_x frekansında (ω = 2π·f_x) karmaşık sayılarla hesaplanır ve DC kazancına oranlanır.',
    warn_em_peaking: 'Rezonans tepesi: f0 civarındaki gürültü bastırılmaz, büyütülür. Rd–Cd sönümü, kayıplı bir ferrit boncuk veya daha fazla seri direnç kullanın (ADI AN-1368).',
    warn_em_fxLow: 'İlgilenilen frekans f0’ın altında veya yakınında: filtre burada zayıflatmaz.',
    warn_em_slotRes: 'Yarık bu frekansta rezonansta veya üzerinde: neredeyse hiç ekranlama yok, verimli bir anten gibi ışıyabilir.',
    warn_em_tr: 'Not: 0,35/tr tek kutuplu bant genişliğidir; spektrum bu frekansın üzerinde de azalarak sürer. Kritik ürünlerde payı artırın.',
    em_noteVia: 'Kart kenarı ve düzlem çiftleri boyunca dikiş viaları, düzlemler arası rezonansları ve kenardan ışımayı sınırlar. λ/20 yaygın bir tasarım kuralıdır (λ/10 en geniş sınır); fiziksel bir eşik değil, ölçüm ve deneyime dayalı bir başlangıçtır.',
    em_noteSlot: 'Tek açıklık için kaba tahmin: SE ≈ 20·log10(λ/(2L)) (Ott). Gerçek ekranlama malzemeye, birleşim kalitesine, kablolara ve çoklu açıklıklara bağlıdır; ölçümle doğrulayın ve ~20 dB pay bırakın.',
    em_noteLc: 'İkinci dereceden alçak geçiren: kaynak direnci ve yük direnciyle Q hesaplanır, zayıflatma DC kazancına göre verilir. Ferrit boncuğun endüktansı frekansa ve DC akıma bağlıdır; yüksek frekansta boncuk dirençli davranır ve bu hesaptan daha iyi zayıflatabilir. Sonuç ideal elemanlar içindir (kondansatör ESL’si yüksek frekansta zayıflatmayı sınırlar).',
    em_dgViaAria: 'Kart kenarı boyunca dikiş viaları; dielektrik içindeki bir dalga boyuna kaç via aralığı sığdığı',
    em_dgSlotAria: 'Metal yüzeyde yarık ve yarım dalga boyu karşılaştırması',
    em_dgLcAria: 'LC filtre şeması ve frekans yanıtı (dB, logaritmik frekans)',
    em_dgEdge: 'kart kenarı',
    em_dgPlane: 'toprak düzlemi',
    em_dgSlot: 'yarık',
    em_dgHalf: 'λ/2',
    em_dgBare: 'sönümsüz',
    em_dgDamped: 'sönümlü',

    // Radiated emission (mode "rad")
    em_rad: 'Yayılan emisyon',
    em_secRad: 'Yayılan emisyon tahmini',
    em_rSrc: 'Kaynak',
    em_rCable: 'Kablo (ortak mod akım)',
    em_rLoop: 'Akım döngüsü (kart üzerinde)',
    em_rSrcInfo: 'Kablo: karttan çıkan bir kablo ya da tel üzerindeki ortak mod akım; kablo kısa bir anten gibi ışır. Akım döngüsü: kart üzerinde sinyalin gidiş ve dönüş yolunun çevrelediği küçük alan (diferansiyel mod akım).',
    em_rF: 'Frekans',
    em_rFInfo: 'Alan şiddetinin hesaplanacağı tek frekans, örneğin saatin bir harmoniği. Girilen akım da bu frekanstaki bileşen olmalıdır.',
    em_rIc: 'Ortak mod akım (akım kıskacının okuduğu)',
    em_rIcInfo: 'Akım kıskacı kablonun tamamını, yani bütün iletkenlerini birlikte sarar: gidiş ve dönüş akımları birbirini götürür, geriye ortak mod akım kalır. İki telli bir kabloda kıskaç, tel başına ortak mod akımın iki katını okur (I = 2·I_C). Değeri spektrum analizörüyle, ilgilenilen frekansta okuyun.',
    em_rL: 'Kablo uzunluğu',
    em_rId: 'Döngü akımı',
    em_rIdInfo: 'Döngüde dolaşan akımın bu frekanstaki bileşeni (etkin değer). Bir saat işaretinde harmoniğin akımı, işaretin tepe akımından küçüktür.',
    em_rA: 'Döngü alanı',
    em_rAInfo: 'Sinyal yolu ile dönüş yolunun çevrelediği alan: yaklaşık olarak iz uzunluğu × izin dönüş düzleminden yüksekliği. Kesintisiz bir toprak düzleminin hemen üstündeki izde bu alan çok küçüktür.',
    em_rD: 'Ölçüm mesafesi',
    em_rDInfo: 'Cihaz ile ölçüm anteni arasındaki mesafe. Başka bir mesafe için tanımlanmış sınır bu mesafeye dönüştürülür.',
    em_rG: 'Zemin yansıması',
    em_rGYes: 'Var (en kötü durum)',
    em_rGNo: 'Yok (boş uzay)',
    em_rGInfo: 'Ölçüm alanının zemini iletken bir düzlemdir. Antene doğrudan gelen dalga ile zeminden yansıyan dalga aynı fazda toplandığında alan iki katına çıkar; ölçümde anten yüksekliği taranarak bu en büyük değer aranır.',
    em_rLim: 'Karşılaştırılacak sınır',
    em_rLimInfo: 'B sınıfı konutlarda, A sınıfı ticari ve sanayi ortamlarında kullanılan cihazlar içindir. Parantez içindeki mesafe, sınırın tanımlandığı ölçüm mesafesidir.',
    em_rLimFccb: 'FCC Bölüm 15, B sınıfı (3 m)',
    em_rLimFcca: 'FCC Bölüm 15, A sınıfı (10 m)',
    em_rLimC32b: 'CISPR 32 / EN 55032, B sınıfı (10 m)',
    em_rLimC32a: 'CISPR 32 / EN 55032, A sınıfı (10 m)',
    em_rLimNone: 'Yok (yalnızca alan şiddeti)',
    em_rNameFccb: 'FCC B sınıfı',
    em_rNameFcca: 'FCC A sınıfı',
    em_rNameC32b: 'CISPR 32 B sınıfı',
    em_rNameC32a: 'CISPR 32 A sınıfı',
    em_rAbove: '{f} üstü',
    em_rFrom: '{f} ve üstü',
    em_rE: 'Alan şiddeti (en büyük değerin tahmini)',
    em_rESub: '{e} · {d} mesafede · {g}',
    em_rWith: 'zemin yansımasıyla',
    em_rWithout: 'boş uzayda',
    em_rMargin: 'Sınıra göre pay',
    em_rMarginSub: 'sınır {l} ({u}) · {name}',
    em_rRowE: 'Alan şiddeti',
    em_rRowFree: 'Boş uzayda alan şiddeti (yansımasız)',
    em_rRowLim: 'Bu frekans ve mesafede sınır',
    em_rRowTab: 'Sınırın tablodaki değeri',
    em_rTabV: '{v} · {d} mesafede · {band} · {name}',
    em_rNoLimV: 'bu frekans için tabloda sınır yok',
    em_rRowMargin: 'Pay (sınır − alan şiddeti)',
    em_rRowImax: 'Sınırı tutturan en büyük kıskaç akımı',
    em_rRowIcmax: 'Bunun tel başına karşılığı I_C',
    em_rRowIdmax: 'Sınırı tutturan en büyük döngü akımı',
    em_rRowAmax: 'Bu akımda sınırı tutturan en büyük döngü alanı',
    em_rRowIc: 'Tel başına ortak mod akım I_C = I / 2',
    em_rRowQuarter: 'Çeyrek dalga boyu λ/4',
    em_rRowTenth: 'Dalga boyunun onda biri λ/10',
    em_rRowSide: 'Döngünün kenarı √A',
    em_rRowNear: 'Uzak alan sınırı λ/(2π)',
    em_rBlkCheck: 'Kontroller',
    em_rCLimit: 'Alan şiddeti sınırı aşmıyor: {l}',
    em_rCLimitD: 'E = {e} · pay {m}',
    em_rCNoLimit: 'Bu frekans için sınır yok: karşılaştırma yapılmadı',
    em_rCNoLimitD: '{name}: {range}',
    em_rCShort: 'Kablo elektriksel olarak kısa: L ≤ λ/4 = {q}',
    em_rCLoop: 'Döngü elektriksel olarak küçük: √A ≤ λ/10 = {t}',
    em_rCFar: 'Ölçüm noktası uzak alanda: d ≥ λ/(2π) = {b}',
    em_rBlkNotes: 'Notlar',
    em_rN1: 'Sonuç, en büyük alan şiddetinin bir tahminidir; gerçek ölçüm tipik olarak bunun birkaç katı içinde kalır. Formüller, uzak alandaki elektriksel olarak kısa yapılar içindir.',
    em_rN2: 'Gerçek kablo nadiren düzdür ve üzerindeki akım kablo boyunca aynı kalmaz; formül ise düz bir kablo ve boyunca değişmeyen bir akım varsayar.',
    em_rN3: 'Kıskaç akımını spektrum analizörüyle, ilgilenilen frekansta okuyun. Geniş bantlı bir okuma bütün frekansların toplamını verir ve bu hesapta kullanılamaz.',
    em_rN3Loop: 'Döngü akımı, akımın bu frekanstaki bileşenidir; işaretin tepe akımı ya da geniş bantlı bir okuma bu hesapta kullanılamaz.',
    em_rN4: '30 MHz ile 1 GHz arasında sınırlar, yarı tepe (quasi-peak) dedektörü ve 120 kHz bant genişliğiyle yapılan ölçüm içindir.',
    em_rN5: 'CISPR 32 / EN 55032 için kullanılan değerler (10 m’de B sınıfı 30 ve 37 dBµV/m, A sınıfı 40 ve 47 dBµV/m) yaygın olarak yayımlanan değerlerdir; standardın kendisinden değil, ikincil kaynaklardan alınmıştır.',
    em_rN6: 'İki bandın sınırındaki frekansta düşük (sıkı) olan sınır geçerlidir (FCC 15.109(c)). Ölçüm mesafesi sınırın tanımlandığı mesafeden farklıysa sınır, mesafenin her on katı için 20 dB ile dönüştürülür (alan şiddeti 1/d ile değişir; FCC 15.31(f)(1), aynı katsayı 15.109(g)(2)’de de kullanılır).',
    em_rN7: 'Tablolarda 30 MHz’in altı için sınır yoktur; CISPR 32 değerleri 1 GHz’e kadardır. Bu aralıkların dışında alan şiddeti gösterilir, sınırla karşılaştırma yapılmaz.',
    em_noteRadCable: 'Formül SI birimleriyle yazılır: E V/m, I_C A, f Hz, L ve d m. 1,257·10⁻⁶ katsayısı tel başına ortak mod akım (I_C) içindir; akım kıskacı kablonun tamamında I = 2·I_C okur.',
    em_noteRadLoop: 'Formül SI birimleriyle yazılır: E V/m, I A, f Hz, A m², d m.',
    em_rSIc: 'Tel başına ortak mod akım',
    em_rSFree: 'Boş uzayda alan şiddeti',
    em_rSField: 'Alan şiddeti',
    em_rSRefl: 'Zemin yansımasıyla alan şiddeti (en kötü durum)',
    em_rStepRefl: 'Doğrudan gelen dalga ile zeminden yansıyan dalga aynı fazda toplanırsa alan iki katına çıkar; anten yüksekliği taranarak aranan en kötü durum budur.',
    em_rSLevel: 'Alan şiddetinin düzeyi',
    em_rSTab: 'Tablodaki sınır: {name}, {band}, {d} mesafede',
    em_rSLimUv: 'Sınırın alan şiddeti olarak karşılığı',
    em_rSLimD: 'Sınırın ölçüm mesafesine dönüştürülmesi',
    em_rStepDist: 'Uzak alanda alan şiddeti 1/d ile azalır: mesafenin her on katı 20 dB eder. FCC 15.31(f)(1) başka mesafeye dönüşümü bu katsayıyla tanımlar; aynı katsayı 15.109(g)(2)’de de kullanılır.',
    em_rSLimDb: 'Sınırın düzeyi',
    em_rSMargin: 'Pay (sınır − alan şiddeti)',
    em_rSCmp: 'Sınırla karşılaştırma',
    em_rSImax: 'Sınırı tutturan en büyük kıskaç akımı',
    em_rSIcmax: 'Bunun tel başına karşılığı',
    em_rSIdmax: 'Sınırı tutturan en büyük döngü akımı',
    em_rSAmax: 'Girilen akımda sınırı tutturan en büyük döngü alanı',
    em_rSQuarter: 'Çeyrek dalga boyu',
    em_rSShort: 'Kablo elektriksel olarak kısa mı?',
    em_rSSide: 'Döngünün kenarı (kare sayılarak)',
    em_rSTenth: 'Dalga boyunun onda biri',
    em_rSSmall: 'Döngü elektriksel olarak küçük mü?',
    em_rSNear: 'Uzak alan sınırı',
    em_rSFar: 'Ölçüm noktası uzak alanda mı?',
    em_rWhDtab: 'Sınırın tanımlandığı ölçüm mesafesi',
    ok_em_rUnder: 'Tahmin edilen alan şiddeti sınırın {m} altında: {e}, sınır {l}. Bu bir tahmindir; ölçüm birkaç kat farklı çıkabilir, payı buna göre değerlendirin.',
    warn_em_rOverCable: 'Tahmin edilen alan şiddeti sınırın {m} üstünde: {e}, sınır {l}. Sınırı aşmamak için kıskaçla ölçülen ortak mod akım en çok {i} olmalı.',
    warn_em_rOverLoop: 'Tahmin edilen alan şiddeti sınırın {m} üstünde: {e}, sınır {l}. Sınırı aşmamak için döngü akımı en çok {i} ya da döngü alanı en çok {a} olmalı.',
    warn_em_rLong: 'Kablo ({l}) çeyrek dalga boyundan (λ/4 = {q}) uzun. Formül elektriksel olarak kısa kablolar içindir: bu uzunluktan sonra alan kablo boyuyla artmaz ve tahmin gerçek değerden yüksek çıkar. Sonucu daha uzun kablolara uzatmayın.',
    warn_em_rLoopBig: 'Döngünün kenarı (√A = {s}) dalga boyunun onda birinden (λ/10 = {t}) büyük. Formül elektriksel olarak küçük döngüler içindir; bu boyutta sonuca güvenmeyin.',
    warn_em_rNear: 'Ölçüm mesafesi ({d}) uzak alan sınırından (λ/(2π) = {b}) kısa: ölçüm noktası yakın alanda kalır. Formül yalnızca uzak alanda geçerlidir.',
    warn_em_rNoLimit: '{name} tablosunda {f} için sınır yok (tablonun kapsadığı aralık: {range}). Alan şiddeti gösterilir, sınırla karşılaştırma yapılmaz.',
    err_em_rPositive: 'Frekans, akım, kablo uzunluğu (ya da döngü alanı) ve ölçüm mesafesi sıfırdan büyük birer sayı olmalı.',
    err_em_rRange: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor; girdileri kontrol edin.',
    em_dgRadAriaCable: 'Cihazdan çıkan kablo, kablonun çevresindeki akım kıskacı ve ölçüm mesafesindeki anten; ölçekli olmayan şematik gösterim',
    em_dgRadAriaLoop: 'Kart üzerindeki akım döngüsü ve ölçüm mesafesindeki anten; ölçekli olmayan şematik gösterim',
    em_dgRadTitle: 'şematik gösterim · ölçekli değil',
    em_dgDev: 'cihaz',
    em_dgClamp: 'akım kıskacı',
    em_dgBoard: 'kart',
    em_dgLoopL: 'akım döngüsü',
    em_dgAnt: 'ölçüm anteni',
    em_dgDirect: 'doğrudan dalga',
    em_dgRefl: 'yansıyan dalga',
    em_dgGround: 'iletken zemin',
    em_dgFree: 'boş uzay',
  },
  en: {
    em_mode: 'Calculation',
    em_via: 'Stitching-via spacing',
    em_slot: 'Slot / aperture',
    em_lc: 'LC / ferrite filter',
    em_secVia: 'Stitching vias',
    em_fsrc: 'Highest frequency',
    em_fromTr: 'From rise time',
    em_fromClk: 'From clock harmonic',
    em_direct: 'Direct',
    em_tr: 'Rise time tr (10–90 %)',
    em_trInfo: 'The fastest edge on the board. Fast edges create high-frequency content even with a slow clock: f ≈ 0.35/tr.',
    em_fclk: 'Clock frequency',
    em_harm: 'Harmonic number',
    em_harmInfo: 'The highest harmonic to consider (e.g. the 5th). Odd harmonics dominate in a square wave.',
    em_f: 'Frequency',
    em_er: 'Dielectric constant εr',
    em_erInfo: 'εr of the material between the planes; the wavelength in the dielectric is √εr times shorter.',
    em_rule: 'Rule',
    em_l20: 'λ/20 (recommended)',
    em_l10: 'λ/10 (widest)',
    em_edge: 'Edge length',
    em_edgeInfo: 'Optional: the number of vias needed along this edge is calculated.',
    em_secSlot: 'Slot',
    em_len: 'Slot length (longest dimension)',
    em_lenInfo: 'The longest dimension of the opening: a vent slot, a panel seam, or a plane slot cutting a return path. The length matters, not the area.',
    em_eeff: 'Effective dielectric constant εeff',
    em_eeffInfo: '1 (air) for an enclosure opening. About (εr + 1)/2 for a slot in a board plane.',
    em_fs: 'Frequency of interest',
    em_target: 'Target shielding',
    em_targetInfo: 'Optional: the longest slot allowed for this shielding is calculated.',
    em_secLc: 'LC low-pass filter',
    em_l: 'Inductance L (inductor / ferrite bead)',
    em_lInfo: 'For a ferrite bead use the low-frequency inductance: L = Z/(2πf) on the inductive part of its impedance curve. DC current reduces it considerably.',
    em_c: 'Capacitance C',
    em_cInfo: 'Total capacitance at the filter output; allow for the DC-bias loss of ceramics.',
    em_rs: 'Series resistance (source + DCR)',
    em_rsInfo: 'Source resistance, inductor/bead DC resistance and capacitor ESR together. Often the only damping in the circuit.',
    em_rl: 'Load resistance',
    em_rlInfo: 'Optional: the load’s equivalent resistance V/I. Leave empty for no load (worst case, highest Q).',
    em_fx: 'Frequency to attenuate',
    em_fxInfo: 'E.g. the DC-DC switching frequency or clock you want to suppress.',
    em_damp: 'Damping',
    em_none: 'None',
    em_rc: 'Add Rd–Cd',
    em_rd: 'Damping resistor Rd',
    em_cd: 'Damping capacitor Cd',
    em_cdInfo: 'In series with Rd, across C; it carries no DC current. Cd ≥ 4·C is a typical start.',
    em_pitch: 'Maximum via pitch',
    em_fmax: 'Highest frequency',
    em_lambda: 'Wavelength in the dielectric λ',
    em_count: 'Vias along the edge',
    em_fres: 'Slot resonance (L = λ/2)',
    em_se: 'Estimated shielding',
    em_seNone: 'none (≤ 0 dB)',
    em_lambdaF: 'Wavelength at this frequency λ',
    em_ratio: 'L / λ',
    em_lmax: 'Longest slot for the target',
    em_f0: 'Resonance (cut-off) frequency f0',
    em_att: 'Attenuation',
    em_z0: 'Characteristic impedance √(L/C)',
    em_q: 'Quality factor Q',
    em_peak: 'Resonance peak',
    em_peakAt: 'at {f}',
    em_attBare: 'Attenuation without damping',
    em_suggest: 'Suggested damping (n = Cd/C = 4)',
    em_suggestV: 'Cd = {cd}, Rd = {rd}',
    em_resp: 'Filter',
    em_c0: 'Speed of light in vacuum',
    em_stepFres: 'Resonant frequency with the load connected',
    em_stepDamped: 'With the Rd–Cd branch the transfer function is third order; it is evaluated with complex numbers at f_x (ω = 2π·f_x) and referred to the DC gain.',
    warn_em_peaking: 'Resonant peak: noise around f0 is amplified, not attenuated. Use Rd–Cd damping, a lossy ferrite bead or more series resistance (ADI AN-1368).',
    warn_em_fxLow: 'The frequency of interest is below or near f0: the filter does not attenuate there.',
    warn_em_slotRes: 'The slot is at or above resonance at this frequency: almost no shielding, and it can radiate like an efficient antenna.',
    warn_em_tr: 'Note: 0.35/tr is the single-pole bandwidth; the spectrum continues, falling, above it. Add margin for critical products.',
    em_noteVia: 'Stitching vias along the board edge and between plane pairs limit plane resonances and edge radiation. λ/20 is a common design rule (λ/10 the widest limit); it is a starting point from measurements and experience, not a physical threshold.',
    em_noteSlot: 'Rough single-aperture estimate: SE ≈ 20·log10(λ/(2L)) (Ott). Real shielding depends on the material, seam quality, cables and multiple apertures; verify by measurement and keep about 20 dB of margin.',
    em_noteLc: 'Second-order low-pass: Q follows from the source and load resistance, and the attenuation is relative to the DC gain. A ferrite bead’s inductance depends on frequency and DC current; at high frequency the bead turns resistive and may attenuate better than this. Ideal parts are assumed (capacitor ESL limits the attenuation at high frequency).',
    em_dgViaAria: 'Stitching vias along a board edge; how many via pitches fit in one wavelength in the dielectric',
    em_dgSlotAria: 'A slot in a metal surface compared with half a wavelength',
    em_dgLcAria: 'LC filter schematic and frequency response (dB versus log frequency)',
    em_dgEdge: 'board edge',
    em_dgPlane: 'ground plane',
    em_dgSlot: 'slot',
    em_dgHalf: 'λ/2',
    em_dgBare: 'undamped',
    em_dgDamped: 'damped',

    // Radiated emission (mode "rad")
    em_rad: 'Radiated emission',
    em_secRad: 'Radiated emission estimate',
    em_rSrc: 'Source',
    em_rCable: 'Cable (common-mode current)',
    em_rLoop: 'Current loop (on the board)',
    em_rSrcInfo: 'Cable: the common-mode current on a cable or wire leaving the board; the cable radiates like a short antenna. Current loop: the small area enclosed by a signal path and its return path on the board (differential-mode current).',
    em_rF: 'Frequency',
    em_rFInfo: 'The single frequency the field strength is calculated at, for example a harmonic of the clock. The current entered must be the component at this frequency.',
    em_rIc: 'Common-mode current (current-clamp reading)',
    em_rIcInfo: 'A current clamp closes around the whole cable, that is, around all of its conductors: the signal and return currents cancel and the common-mode current remains. On a two-wire cable the clamp reads twice the common-mode current per conductor (I = 2·I_C). Take the reading with a spectrum analyser, at the frequency of interest.',
    em_rL: 'Cable length',
    em_rId: 'Loop current',
    em_rIdInfo: 'The component of the current in the loop at this frequency (RMS). In a clock signal the current of a harmonic is smaller than the peak current of the signal.',
    em_rA: 'Loop area',
    em_rAInfo: 'The area enclosed by the signal path and its return path: about trace length × height of the trace above its return plane. For a trace right above an unbroken ground plane this area is very small.',
    em_rD: 'Measurement distance',
    em_rDInfo: 'The distance between the device and the measuring antenna. A limit defined for another distance is converted to this one.',
    em_rG: 'Ground reflection',
    em_rGYes: 'Yes (worst case)',
    em_rGNo: 'No (free space)',
    em_rGInfo: 'The floor of the test site is a conducting plane. When the wave that reaches the antenna directly and the wave reflected from the floor add in phase, the field doubles; the antenna height is scanned during the measurement to find this maximum.',
    em_rLim: 'Limit to compare with',
    em_rLimInfo: 'Class B is for equipment used in homes, Class A for commercial and industrial environments. The distance in parentheses is the measurement distance the limit is defined for.',
    em_rLimFccb: 'FCC Part 15, Class B (3 m)',
    em_rLimFcca: 'FCC Part 15, Class A (10 m)',
    em_rLimC32b: 'CISPR 32 / EN 55032, Class B (10 m)',
    em_rLimC32a: 'CISPR 32 / EN 55032, Class A (10 m)',
    em_rLimNone: 'None (field strength only)',
    em_rNameFccb: 'FCC Class B',
    em_rNameFcca: 'FCC Class A',
    em_rNameC32b: 'CISPR 32 Class B',
    em_rNameC32a: 'CISPR 32 Class A',
    em_rAbove: 'above {f}',
    em_rFrom: '{f} and above',
    em_rE: 'Field strength (estimate of the maximum)',
    em_rESub: '{e} · at {d} · {g}',
    em_rWith: 'with ground reflection',
    em_rWithout: 'in free space',
    em_rMargin: 'Margin to the limit',
    em_rMarginSub: 'limit {l} ({u}) · {name}',
    em_rRowE: 'Field strength',
    em_rRowFree: 'Field strength in free space (no reflection)',
    em_rRowLim: 'Limit at this frequency and distance',
    em_rRowTab: 'Limit as the table states it',
    em_rTabV: '{v} at {d} · {band} · {name}',
    em_rNoLimV: 'no limit in the table for this frequency',
    em_rRowMargin: 'Margin (limit − field strength)',
    em_rRowImax: 'Largest clamp current that meets the limit',
    em_rRowIcmax: 'The same per conductor, I_C',
    em_rRowIdmax: 'Largest loop current that meets the limit',
    em_rRowAmax: 'Largest loop area that meets the limit at this current',
    em_rRowIc: 'Common-mode current per conductor I_C = I / 2',
    em_rRowQuarter: 'Quarter wavelength λ/4',
    em_rRowTenth: 'A tenth of the wavelength λ/10',
    em_rRowSide: 'Side of the loop √A',
    em_rRowNear: 'Far-field boundary λ/(2π)',
    em_rBlkCheck: 'Checks',
    em_rCLimit: 'Field strength does not exceed the limit: {l}',
    em_rCLimitD: 'E = {e} · margin {m}',
    em_rCNoLimit: 'No limit for this frequency: nothing was compared',
    em_rCNoLimitD: '{name}: {range}',
    em_rCShort: 'The cable is electrically short: L ≤ λ/4 = {q}',
    em_rCLoop: 'The loop is electrically small: √A ≤ λ/10 = {t}',
    em_rCFar: 'The measuring point is in the far field: d ≥ λ/(2π) = {b}',
    em_rBlkNotes: 'Notes',
    em_rN1: 'The result is an estimate of the maximum field strength; a real measurement is typically within a factor of a few of it. The formulas are for electrically short structures in the far field.',
    em_rN2: 'A real cable is rarely straight, and the current on it is rarely the same along its length; the formula assumes a straight cable with a uniform current.',
    em_rN3: 'Read the clamp current with a spectrum analyser, at the frequency of interest. A broadband reading is the sum over all frequencies and cannot be used here.',
    em_rN3Loop: 'The loop current is the component of the current at this frequency; the peak current of the signal or a broadband reading cannot be used here.',
    em_rN4: 'Between 30 MHz and 1 GHz the limits refer to a measurement with a quasi-peak detector and a bandwidth of 120 kHz.',
    em_rN5: 'The values used for CISPR 32 / EN 55032 (at 10 m, Class B 30 and 37 dBµV/m, Class A 40 and 47 dBµV/m) are the widely published ones; they are taken from secondary sources and not from the standard itself.',
    em_rN6: 'At a frequency on the edge between two bands the lower (stricter) limit applies (FCC 15.109(c)). When the measurement distance differs from the distance the limit is defined for, the limit is converted with 20 dB per decade of distance (field strength varies as 1/d; FCC 15.31(f)(1), the same factor is used in 15.109(g)(2)).',
    em_rN7: 'The tables have no limit below 30 MHz; the CISPR 32 values end at 1 GHz. Outside these ranges the field strength is shown without a comparison.',
    em_noteRadCable: 'The formula is written in SI units: E in V/m, I_C in A, f in Hz, L and d in m. The constant 1.257·10⁻⁶ is for the common-mode current per conductor (I_C); a current clamp around the whole cable reads I = 2·I_C.',
    em_noteRadLoop: 'The formula is written in SI units: E in V/m, I in A, f in Hz, A in m², d in m.',
    em_rSIc: 'Common-mode current per conductor',
    em_rSFree: 'Field strength in free space',
    em_rSField: 'Field strength',
    em_rSRefl: 'Field strength with the ground reflection (worst case)',
    em_rStepRefl: 'When the direct wave and the wave reflected from the ground add in phase the field doubles; this is the worst case a height scan of the antenna looks for.',
    em_rSLevel: 'Level of the field strength',
    em_rSTab: 'Limit from the table: {name}, {band}, at {d}',
    em_rSLimUv: 'The limit as a field strength',
    em_rSLimD: 'Limit converted to the measurement distance',
    em_rStepDist: 'In the far field the field strength falls as 1/d: every decade of distance is 20 dB. FCC 15.31(f)(1) defines the conversion to another distance with this factor; the same factor is used in 15.109(g)(2).',
    em_rSLimDb: 'Level of the limit',
    em_rSMargin: 'Margin (limit − field strength)',
    em_rSCmp: 'Comparison with the limit',
    em_rSImax: 'Largest clamp current that meets the limit',
    em_rSIcmax: 'The same per conductor',
    em_rSIdmax: 'Largest loop current that meets the limit',
    em_rSAmax: 'Largest loop area that meets the limit at the current entered',
    em_rSQuarter: 'Quarter wavelength',
    em_rSShort: 'Is the cable electrically short?',
    em_rSSide: 'Side of the loop (taken as a square)',
    em_rSTenth: 'A tenth of the wavelength',
    em_rSSmall: 'Is the loop electrically small?',
    em_rSNear: 'Far-field boundary',
    em_rSFar: 'Is the measuring point in the far field?',
    em_rWhDtab: 'Measurement distance the limit is defined for',
    ok_em_rUnder: 'The estimated field strength is {m} below the limit: {e}, limit {l}. This is an estimate; a measurement can differ by a factor of a few, so judge the margin accordingly.',
    warn_em_rOverCable: 'The estimated field strength is {m} above the limit: {e}, limit {l}. To stay within the limit the common-mode current read by the clamp must not exceed {i}.',
    warn_em_rOverLoop: 'The estimated field strength is {m} above the limit: {e}, limit {l}. To stay within the limit the loop current must not exceed {i}, or the loop area {a}.',
    warn_em_rLong: 'The cable ({l}) is longer than a quarter wavelength (λ/4 = {q}). The formula is for electrically short cables: beyond this length the field no longer grows with the length and the estimate is too high. Do not extrapolate the result to longer cables.',
    warn_em_rLoopBig: 'The side of the loop (√A = {s}) is larger than a tenth of the wavelength (λ/10 = {t}). The formula is for electrically small loops; do not rely on the result at this size.',
    warn_em_rNear: 'The measurement distance ({d}) is shorter than the far-field boundary (λ/(2π) = {b}): the measuring point is in the near field. The formula holds in the far field only.',
    warn_em_rNoLimit: 'The {name} table has no limit at {f} (the table covers {range}). The field strength is shown without a comparison.',
    err_em_rPositive: 'Frequency, current, cable length (or loop area) and measurement distance must be numbers greater than zero.',
    err_em_rRange: 'With these values the result leaves the number range; check the inputs.',
    em_dgRadAriaCable: 'A cable leaving the device, the current clamp around the cable and the antenna at the measurement distance; schematic sketch, not to scale',
    em_dgRadAriaLoop: 'A current loop on the board and the antenna at the measurement distance; schematic sketch, not to scale',
    em_dgRadTitle: 'schematic sketch · not to scale',
    em_dgDev: 'device',
    em_dgClamp: 'current clamp',
    em_dgBoard: 'board',
    em_dgLoopL: 'current loop',
    em_dgAnt: 'measuring antenna',
    em_dgDirect: 'direct wave',
    em_dgRefl: 'reflected wave',
    em_dgGround: 'conducting ground',
    em_dgFree: 'free space',
  },
};

const FMUL = { Hz: 1, kHz: 1e3, MHz: 1e6, GHz: 1e9 };
const isMode = (m) => (v) => v.mode === m;
const isSrc = (s) => (v) => v.mode === 'via' && v.fsrc === s;
const lenM = (x, unit) => toMm(x, unit) / 1000;
const lenStr = (m) => {
  const mm = m * 1000;
  return isImperial() ? `${fmt(mm / 25.4, 3)} in · ${fmt(mm, 4)} mm` : `${fmt(mm, 4)} mm · ${fmt(mm / 0.0254, 4)} mil`;
};
const lenShort = (m) => (isImperial() ? `${fmt((m * 1000) / 0.0254, 3)} mil` : `${fmt(m * 1000, 3)} mm`);
const val = (x, unit) => (Number.isFinite(x) && x > 0 ? si(x, unit, 3) : '?');
/** Decibels with a true minus sign. */
const dbText = (d, dec) => (d < 0 ? `−${fixed(-d, dec)}` : fixed(d, dec));

// ---- Radiated emission: units of the inputs and display of the results ----
const IMUL = { uA: 1e-6, mA: 1e-3, A: 1 };
const LMUL = { m: 1, cm: 1e-2, mm: 1e-3 };
const AMUL = { cm2: 1e-4, mm2: 1e-6 };
const radSrc = (s) => (v) => v.rxs === s;
const areaUnit = (u) => (Object.hasOwn(AMUL, u?.ra) ? u.ra : 'cm2');
/** A number with a true minus sign. */
const num = (x, sig = 4) => fmt(x, sig).replace('-', '−');
/** Fixed decimals with a true minus sign (and a plus sign when asked); no sign on a value that rounds to zero. */
function signed(x, dec, plus = false) {
  const s = fixed(Math.abs(x), dec);
  return /[1-9]/.test(s) ? `${x < 0 ? '−' : plus ? '+' : ''}${s}` : s;
}
/** Field strength (V/m) in µV/m, the unit of the limits. */
const uvT = (vm, sig = 5) => `${num(vm * 1e6, sig)} µV/m`;
const dbuT = (db, dec = 2) => `${signed(db, dec)} dBµV/m`;
/** A margin in dB with its sign: positive = below the limit. */
const marginT = (m, dec = 2) => `${signed(m, dec, true)} dB`;
/** A length in metres, written in km, m or mm as it reads best. */
const metres = (m, sig = 4) => (m >= 1000 ? `${num(m / 1000, sig)} km` : m >= 0.1 ? `${num(m, sig)} m` : m >= 1e-4 ? `${num(m * 1000, sig)} mm` : si(m, 'm', sig));
/** An area (m²) in the unit the loop area was entered in. */
const areaIn = (m2, unit, sig = 4) => `${num(m2 / AMUL[unit], sig)} ${unitLabel(unit)}`;
/** A frequency band of a limit table; `to` = null: no upper end. */
const bandT = (from, to, open = 'em_rAbove') => (to === null ? t(open, { f: si(from, 'Hz') }) : `${si(from, 'Hz')} – ${si(to, 'Hz')}`);
const RAD_NAME = { fccb: 'em_rNameFccb', fcca: 'em_rNameFcca', c32b: 'em_rNameC32b', c32a: 'em_rNameC32a' };
const RAD_REFS = [
  'C. R. Paul, Introduction to Electromagnetic Compatibility, 2nd ed., Wiley 2006 (maximum emission of differential-mode and common-mode currents)',
  'H. W. Ott, Electromagnetic Compatibility Engineering, Wiley 2009',
  'B. Adamczyk, In Compliance Magazine, 2020 (8 µA per conductor on a 1 m cable at 30 MHz: 100 µV/m at 3 m)',
  'FCC 47 CFR 15.109 and 15.31(f)',
  'CISPR 32 / EN 55032 (limit values as widely published, from secondary sources)',
];

function fOf(v, u) {
  return fMax({
    mode: v.fsrc,
    tr: v.tr * (u.tr === 'ps' ? 1e-12 : 1e-9),
    fClk: v.fclk * FMUL[u.fclk],
    harmonic: v.harm,
    f: v.f * FMUL[u.f],
  });
}

// ---------------------------------------------------------------------------
// Diagrams
// ---------------------------------------------------------------------------

/** One wavelength in the dielectric drawn as a sine above a board edge with N = 20 (or 10) via pitches under it. */
function viaDiagram(v, r) {
  const n = v.rule === '10' ? 10 : 20;
  const x0 = 40;
  const W = 360;
  const step = W / n;
  const pts = [];
  for (let k = 0; k <= 120; k++) pts.push([x0 + (W * k) / 120, 56 - 18 * Math.sin((2 * Math.PI * k) / 120)]);
  let b = path(`M${x0},56H${x0 + W}`, 'ext') + wave(pts)
    + path(`M${x0},30V84M${x0 + W},30V84`, 'ext')
    + dimH(x0, x0 + W, 24, `λ = ${r ? lenShort(r.lambda) : '?'}  (εr = ${Number.isFinite(v.er) ? fmt(v.er, 3) : '?'})`, { cls: 'val' });
  // Board: plane with an edge at the top, vias along it.
  b += rect(20, 104, 400, 52, 'cu plane') + path('M20,104H420', 'wire')
    + text(420, 98, t('em_dgEdge'), { anchor: 'end' }) + text(420, 172, t('em_dgPlane'), { anchor: 'end' });
  for (let k = 0; k <= n; k++) b += ring(x0 + k * step, 122, 4.5, 2.2, 'cu') + circle(x0 + k * step, 122, 2.2, 'hole');
  b += path(`M${x0},84V114M${x0 + step},84V114M${x0},128V172M${x0 + step},128V172`, 'ext')
    + dimH(x0, x0 + step, 168, '') + text(x0 + step + 18, 172, `λ/${n} = ${r ? lenShort(r.pitch) : '?'}`, { cls: 'val', anchor: 'start' });
  return svg(440, 186, b, t('em_dgViaAria'), { wide: true });
}

/** Slot of length L in a metal surface with its half-wave resonant field, against λ/2 at the frequency of interest. */
function slotDiagram(v, u, r) {
  const L = r ? lenM(v.len, u.len) : 0.03;
  const half = r ? r.lambda / 2 : 0.09;
  const x0 = 40;
  const maxW = 340;
  const clipHalf = half > 12 * L;
  const span = clipHalf ? 12 * L : Math.max(L, half);
  const sc = maxW / span;
  const wS = Math.max(10, L * sc);
  const wH = Math.min(maxW, half * sc);
  let b = rect(20, 92, 400, 50, 'cu plane') + text(420, 158, t('em_dgPlane'), { anchor: 'end' })
    + rect(x0, 112, wS, 10, 'air') + rect(x0, 112, wS, 10, 'wire');
  // Field across the slot: half a sine, peak at the centre (the slot's resonant mode).
  const pts = [];
  for (let k = 0; k <= 40; k++) pts.push([x0 + (wS * k) / 40, 106 - 22 * Math.sin((Math.PI * k) / 40)]);
  b += wave(pts, 'wave2') + text(x0 + wS / 2, 80, 'E', { cls: 'sym' })
    + dimH(x0, x0 + wS, 172, `L = ${r ? lenShort(L) : '?'}`, { cls: 'val', below: false, extFrom: 124 });
  // λ/2 at the frequency of interest, same scale
  b += path(`M${x0},40H${x0 + wH}`, 'rad') + path(`M${x0},34V46M${x0 + wH},34V46`, 'wire')
    + text(x0, 26, `${t('em_dgHalf')} @ ${val(r?.fHz, 'Hz')} = ${r ? lenShort(half) : '?'}`, { cls: 'val', anchor: 'start' });
  if (clipHalf) b += path(`M${x0 + wH - 18},48L${x0 + wH - 12},32M${x0 + wH - 11},48L${x0 + wH - 5},32`, 'wire');
  if (r) {
    const se = r.se > 0 ? `SE ≈ ${fixed(r.se, 1)} dB` : `SE ${t('em_seNone')}`;
    b += text(420, 62, `f_res = ${si(r.fRes, 'Hz', 3)}`, { cls: 'val', anchor: 'end' })
      + text(420, 78, se, { cls: r.se > 0 ? 'val' : 'badt', anchor: 'end' });
  }
  return svg(440, 186, b, t('em_dgSlotAria'), { wide: true });
}

/** LC section schematic and |H| in dB over f0/100 … 100·f0 (bare dashed, damped solid). */
function lcDiagram(v, r) {
  const damped = v.damp === 'rc';
  const yT = 34;
  const yG = 96;
  let b = twoTerm('AC', 50, yT, 50, yG, { name: 'Vin', flip: true })
    + twoTerm('R', 50, yT, 112, yT, { name: 'Rs', value: Number.isFinite(v.rs) ? si(v.rs, 'Ω', 3) : '?' })
    + twoTerm('L', 112, yT, 190, yT, { name: 'L', value: val(v.l, 'H') })
    + wire([190, yT], [400, yT]) + node(210, yT)
    + twoTerm('C', 210, yT, 210, yG, { name: 'C', value: val(v.c, 'F') });
  if (damped) {
    b += node(280, yT) + twoTerm('R', 280, yT, 280, 65, { name: 'Rd', value: val(v.rd, 'Ω'), hi: true })
      + twoTerm('C', 280, 65, 280, yG, { name: 'Cd', value: val(v.cd, 'F'), hi: true });
  }
  const hasLoad = v.rl > 0;
  if (hasLoad) b += node(350, yT) + twoTerm('R', 350, yT, 350, yG, { name: 'RL', value: si(v.rl, 'Ω', 3) });
  b += wire([50, yG], [hasLoad ? 350 : damped ? 280 : 210, yG]) + ground(120, yG) + node(210, yG)
    + terminal(400, yT, 'Vout', 'top');

  // Response
  const x0 = 64;
  const y0 = 282;
  const W = 330;
  const H = 150;
  const f0 = r ? r.f0 : 1;
  const lo = f0 / 100;
  const hi = f0 * 100;
  const peakDb = r && Number.isFinite(r.peakDb) ? r.peakDb : 40;
  const dbTop = Math.min(60, Math.max(20, Math.ceil((peakDb + 6) / 20) * 20));
  const dbBot = dbTop - 120;
  const X = (f) => x0 + ((Math.log10(f) - Math.log10(lo)) / 4) * W;
  const Y = (db) => y0 - ((Math.min(dbTop, Math.max(dbBot, db)) - dbBot) / (dbTop - dbBot)) * H;
  // Near the right edge the label goes below-left of the point, where a
  // low-pass curve leaves room; otherwise above-right.
  const fxLabel = (x, y, s) => (x > x0 + W - 110
    ? text(x - 6, Math.min(y + 16, y0 - 4), s, { cls: 'val', anchor: 'end' })
    : text(x + 6, Math.max(y - 8, y0 - H + 12), s, { cls: 'val', anchor: 'start' }));
  const curve = (p) => {
    const pts = [];
    for (let k = 0; k <= 200; k++) {
      const f = lo * 10 ** ((4 * k) / 200);
      const g = lcGain(f, p);
      pts.push([X(f), Y(Number.isFinite(g) && g > 0 ? 20 * Math.log10(g) : dbTop)]);
    }
    return pts;
  };
  for (let d = dbBot; d <= dbTop; d += 20) {
    b += path(`M${x0},${Y(d)}H${x0 + W}`, 'grid-l') + text(x0 - 5, Y(d) + 4, `${dbText(d, 0)} dB`, { anchor: 'end' });
  }
  for (let e = 0; e <= 4; e++) {
    const f = lo * 10 ** e;
    b += path(`M${X(f)},${y0}V${y0 - H}`, 'grid-l')
      + text(X(f), y0 + 14, e === 2 ? 'f0' : `f0${e < 2 ? '/' : '·'}${10 ** Math.abs(e - 2)}`, { cls: e === 2 ? 'name' : 'lbl' });
  }
  b += axes(x0, y0, W + 6, H + 6) + text(x0 - 5, y0 - H - 8, '|H|', { cls: 'sym', anchor: 'end' });
  if (r) {
    if (damped) b += wave(curve(r.base), 'wave2') + wave(curve(r.net));
    else b += wave(curve(r.base));
    if (r.fx >= lo && r.fx <= hi) {
      const gx = 20 * Math.log10(r.gainX);
      b += path(`M${X(r.fx)},${y0}V${y0 - H}`, 'dimline') + circle(X(r.fx), Y(gx), 3.2, 'node')
        + fxLabel(X(r.fx), Y(gx), `${dbText(gx, 1)} dB @ ${si(r.fx, 'Hz', 3)}`);
    }
    b += text(x0 + W, y0 + 28, `f0 = ${si(r.f0, 'Hz', 3)}`, { cls: 'val', anchor: 'end' });
    if (damped) {
      b += wave([[x0 + 4, y0 + 24], [x0 + 26, y0 + 24]], 'wave2') + text(x0 + 30, y0 + 28, t('em_dgBare'), { anchor: 'start' })
        + wave([[x0 + 110, y0 + 24], [x0 + 132, y0 + 24]]) + text(x0 + 136, y0 + 28, t('em_dgDamped'), { anchor: 'start' });
    }
  }
  return svg(440, 318, b, t('em_dgLcAria'), { wide: true });
}

/**
 * Radiated emission, a sketch that is not to scale: the source (a cable with
 * the current clamp around it, or a current loop on the board), the measuring
 * antenna at distance d, the direct wave and, above a conducting ground, the
 * reflected one. With a result the values are written in; without one, the symbols.
 */
function radDraw(v, u, r) {
  const loop = v.rxs === 'loop';
  const refl = v.rg !== 'no';
  const cls = r ? 'val' : 'sym';
  const lab = (sym, value) => (r ? `${sym} = ${value()}` : sym);
  const yG = 166; // top of the ground
  const xA = 372; // antenna mast
  const xE = 362; // where the waves arrive
  const xS = loop ? 100 : 104; // centre of the source
  const [x1, y1, y1r] = loop ? [148, 97, 104] : [104, 128, 134]; // where the waves leave it
  const xM = (x1 + xE) / 2;
  let b = text(8, 14, t('em_dgRadTitle'), { cls: 'title', anchor: 'start' });
  if (loop) {
    b += rect(30, 40, 140, 100, 'soft', ' rx="3"') + text(38, 54, t('em_dgBoard'), { anchor: 'start' })
      + rect(52, 74, 96, 46, 'wire hi', ' rx="6"')
      + arrow(92, 74, 108, 74, { cls: 'wire hi' }) + arrow(108, 120, 92, 120, { cls: 'wire hi' })
      + text(100, 68, lab('I', () => si(r.currentA, 'A', 3)), { cls })
      + text(100, 101, lab('A', () => areaIn(r.areaM2, areaUnit(u), 3)), { cls })
      + text(100, 134, t('em_dgLoopL'));
  } else {
    b += rect(68, 30, 72, 28, 'comp', ' rx="3"') + text(104, 48, t('em_dgDev'), { cls: 'name' })
      + rect(94, 66, 20, 10, 'comp', ' rx="5"') + path('M104,58V146', 'wire hi')
      + callout(114, 71, 128, 73, t('em_dgClamp'))
      + arrow(114, 84, 114, 108) + text(120, 100, lab('I', () => si(r.currentA, 'A', 3)), { cls, anchor: 'start' })
      + dimV(58, 146, 82, lab('L', () => metres(r.lengthM, 3)), { left: true, cls });
  }
  b += path(`M${xA},${yG}V54M${xA - 12},54L${xA},70L${xA + 12},54`, 'wire')
    // The value ends above the mast: the enlarge button sits in the top right corner.
    + text(xA, 44, t('em_dgAnt')) + text(xA + 12, 30, lab('E', () => `${signed(r.levelDb, 1)} dBµV/m`), { cls, anchor: 'end' })
    + arrow(x1, y1, xE, 73, { cls: 'flow', headCls: 'arrow flow' })
    + text(xM, (y1 + 73) / 2 - 8, t('em_dgDirect'));
  if (refl) {
    b += rect(16, yG, 408, 5, 'cu plane') + poly([[x1, y1r], [xM, yG], [xE, 82]], 'wave2')
      + text(282, 160, t('em_dgRefl'), { anchor: 'start' }) + text(112, 184, t('em_dgGround'), { anchor: 'start' });
  } else {
    b += text(112, 184, t('em_dgFree'), { anchor: 'start' });
  }
  b += dimH(xS, xA, 191, lab('d', () => metres(r.distanceM, 3)), { cls, extFrom: 174, below: true });
  return svg(440, 210, b, t(loop ? 'em_dgRadAriaLoop' : 'em_dgRadAriaCable'), { wide: true });
}

function radDiagram(v, u, r) {
  // A result of another source than the one chosen (or none) gives the sketch with symbols only.
  const live = r && r.mode === 'rad' && r.source === (v.rxs === 'loop' ? 'loop' : 'cable') ? radDraw(v, u, r) : '';
  return live && !/NaN|Infinity|undefined|—/.test(live) ? live : radDraw(v, u, null);
}

function diagram(v, u, r) {
  if (v.mode === 'slot') return slotDiagram(v, u, r);
  if (v.mode === 'lc') return lcDiagram(v, r);
  if (v.mode === 'rad') return radDiagram(v, u, r);
  return viaDiagram(v, r);
}

// ---------------------------------------------------------------------------
// Radiated emission: result
// ---------------------------------------------------------------------------

const noteP = (key) => `<p class="note">${esc(t(key))}</p>`;

/** The steps work in SI units (V/m, A, Hz, m, m²); values are written with a prefix the reader knows (µV/m, MHz). */
function radSteps(r, aUnit) {
  const loop = r.source === 'loop';
  const lim = r.limit;
  const hz = tx(si(r.fHz, 'Hz', 5));
  const amp = (x) => tx(si(x, 'A', 5));
  const len = (x) => tx(metres(x, 5));
  const uv = (x) => tx(uvT(x, 5));
  const db = (x) => tx(`${num(x, 5)} dBµV/m`);
  const area = (x) => tx(areaIn(x, aUnit, 5));
  const one = tx('1 µV/m');
  const d = len(r.distanceM);
  const e0 = r.reflection ? 'E_0' : 'E';
  const kLoop = `${fmt(RAD_LOOP * 1e14, 4)} \\cdot 10^{−14}`;
  const kCable = `${fmt(RAD_CABLE * 1e6, 4)} \\cdot 10^{−6}`;
  const list = [
    { label: 'em_lambdaF', sym: 'λ = \\frac{c}{f}', num: `\\frac{${tx(`${fmt(C0, 9)} m/s`)}}{${hz}}`, res: len(r.lambda) },
    !loop && { label: 'em_rSIc', sym: 'I_C = \\frac{I}{2}', num: `\\frac{${amp(r.currentA)}}{2}`, res: amp(r.icA) },
    loop
      ? { label: r.reflection ? 'em_rSFree' : 'em_rSField', sym: `${e0} = ${kLoop} \\cdot \\frac{I \\cdot f^{2} \\cdot A}{d}`,
        num: `${kLoop} \\cdot \\frac{${amp(r.currentA)} \\cdot {(${hz})}^{2} \\cdot ${area(r.areaM2)}}{${d}}`, res: uv(r.freeVm) }
      : { label: r.reflection ? 'em_rSFree' : 'em_rSField', sym: `${e0} = ${kCable} \\cdot \\frac{I_C \\cdot f \\cdot L}{d}`,
        num: `${kCable} \\cdot \\frac{${amp(r.icA)} \\cdot ${hz} \\cdot ${len(r.lengthM)}}{${d}}`, res: uv(r.freeVm) },
    r.reflection && { label: 'em_rSRefl', sym: 'E = 2 \\cdot E_0', num: `2 \\cdot ${uv(r.freeVm)}`, res: uv(r.fieldVm), note: 'em_rStepRefl' },
    { label: 'em_rSLevel', sym: `L_E = 20 \\cdot \\log_{10}(\\frac{E}{${one}})`, num: `20 \\cdot \\log_{10}(\\frac{${uv(r.fieldVm)}}{${one}})`, res: db(r.levelDb) },
  ];
  if (lim) {
    // The table value, converted to a field strength (CISPR is stated in dBµV/m) and to the measurement distance.
    const conv = lim.converted;
    const eTab = conv ? 'E_{tab}' : 'E_{lim}';
    const lTab = conv ? 'L_{tab}' : 'L_{lim}';
    const tabVm = lim.tableUv * 1e-6;
    const tabLabel = t('em_rSTab', { name: t(RAD_NAME[lim.id]), band: bandT(lim.fromHz, lim.toHz), d: metres(lim.tableDistanceM) });
    const ratio = `\\frac{${uv(lim.fieldVm)}}{${uv(r.fieldVm)}}`;
    list.push(
      lim.unit === 'dB' ? { labelRaw: tabLabel, sym: lTab, res: db(lim.tableDb) } : { labelRaw: tabLabel, sym: eTab, res: uv(tabVm) },
      lim.unit === 'dB' && { label: 'em_rSLimUv', sym: `${eTab} = 10^{\\frac{${lTab}}{20}} \\cdot ${one}`,
        num: `10^{\\frac{${num(lim.tableDb, 5)}}{20}} \\cdot ${one}`, res: uv(tabVm) },
      conv && { label: 'em_rSLimD', sym: 'E_{lim} = E_{tab} \\cdot \\frac{d_{tab}}{d}',
        num: `${uv(tabVm)} \\cdot \\frac{${len(lim.tableDistanceM)}}{${d}}`, res: uv(lim.fieldVm), note: 'em_rStepDist' },
      (conv || lim.unit !== 'dB') && { label: 'em_rSLimDb', sym: `L_{lim} = 20 \\cdot \\log_{10}(\\frac{E_{lim}}{${one}})`,
        num: `20 \\cdot \\log_{10}(\\frac{${uv(lim.fieldVm)}}{${one}})`, res: db(lim.levelDb) },
      { label: 'em_rSMargin', sym: 'M = L_{lim} − L_E = 20 \\cdot \\log_{10}(\\frac{E_{lim}}{E})',
        num: `20 \\cdot \\log_{10}(${ratio})`, res: tx(`${num(lim.marginDb, 4)} dB`) },
      { label: 'em_rSCmp', sym: `E = ${uv(r.fieldVm)} ${lim.pass ? '\\le' : '>'} E_{lim} = ${uv(lim.fieldVm)}` },
      // The field is proportional to the current (and to the loop area), so the largest value follows from the ratio.
      { label: loop ? 'em_rSIdmax' : 'em_rSImax', sym: 'I_{max} = I \\cdot \\frac{E_{lim}}{E}', num: `${amp(r.currentA)} \\cdot ${ratio}`, res: amp(lim.maxCurrentA) },
      loop
        ? { label: 'em_rSAmax', sym: 'A_{max} = A \\cdot \\frac{E_{lim}}{E}', num: `${area(r.areaM2)} \\cdot ${ratio}`, res: area(lim.maxAreaM2) }
        : { label: 'em_rSIcmax', sym: 'I_{C,max} = \\frac{I_{max}}{2}', num: `\\frac{${amp(lim.maxCurrentA)}}{2}`, res: amp(lim.maxIcA) },
    );
  }
  // Validity: an electrically short source, observed in the far field.
  if (loop) {
    list.push(
      { label: 'em_rSSide', sym: '\\sqrt{A}', num: `\\sqrt{${area(r.areaM2)}}`, res: len(r.sideM) },
      { label: 'em_rSTenth', sym: '\\frac{λ}{10}', num: `\\frac{${len(r.lambda)}}{10}`, res: len(r.tenthM) },
      { label: 'em_rSSmall', sym: `\\sqrt{A} = ${len(r.sideM)} ${r.short ? '\\le' : '>'} \\frac{λ}{10} = ${len(r.tenthM)}` },
    );
  } else {
    list.push(
      { label: 'em_rSQuarter', sym: '\\frac{λ}{4}', num: `\\frac{${len(r.lambda)}}{4}`, res: len(r.quarterM) },
      { label: 'em_rSShort', sym: `L = ${len(r.lengthM)} ${r.short ? '\\le' : '>'} \\frac{λ}{4} = ${len(r.quarterM)}` },
    );
  }
  list.push(
    { label: 'em_rSNear', sym: '\\frac{λ}{2π}', num: `\\frac{${len(r.lambda)}}{2π}`, res: len(r.nearM) },
    { label: 'em_rSFar', sym: `d = ${d} ${r.farField ? '\\ge' : '<'} \\frac{λ}{2π} = ${len(r.nearM)}` },
  );
  return steps(list, {
    note: loop ? 'em_noteRadLoop' : 'em_noteRadCable',
    refs: RAD_REFS,
    where: [
      ['f', 'em_rF', 'rf'],
      loop ? ['I', 'em_rId', 'rid'] : ['I', 'em_rIc', 'ric'],
      loop ? ['A', 'em_rA', 'ra'] : ['L', 'em_rL', 'rxl'],
      ['d', 'em_rD', 'rxd'],
      ['c', 'em_c0'],
      !loop && ['I_C', 'em_rSIc'],
      r.reflection && ['E_0', 'em_rSFree'],
      lim && ['E_{lim}', 'em_rRowLim'],
      lim?.converted && ['d_{tab}', 'em_rWhDtab'],
    ],
  });
}

function radRender(r, u) {
  const loop = r.source === 'loop';
  const lim = r.limit;
  const aUnit = areaUnit(u);
  const hasTable = r.limitId !== 'none';
  const name = hasTable ? t(RAD_NAME[r.limitId]) : '';
  const bands = hasTable ? RAD_LIMITS[r.limitId].bands : [];
  const range = hasTable ? bandT(bands[0][0], bands[bands.length - 1][1], 'em_rFrom') : '';
  const level = dbuT(r.levelDb);
  // Messages: the verdict first, then what limits the validity of the estimate.
  const verdict = lim ? {
    m: `${fixed(Math.abs(lim.marginDb), 2)} dB`, e: `${level} (${uvT(r.fieldVm)})`, l: `${dbuT(lim.levelDb)} (${uvT(lim.fieldVm)})`,
    i: si(lim.maxCurrentA, 'A'), a: loop ? areaIn(lim.maxAreaM2, aUnit) : '',
  } : {};
  const vars = {
    em_rOverCable: verdict,
    em_rOverLoop: verdict,
    em_rLong: loop ? {} : { l: metres(r.lengthM), q: metres(r.quarterM) },
    em_rLoopBig: loop ? { s: metres(r.sideM), t: metres(r.tenthM) } : {},
    em_rNear: { d: metres(r.distanceM), b: metres(r.nearM) },
    em_rNoLimit: { name, f: si(r.fHz, 'Hz'), range },
  };
  return heroes([
    ['em_rE', `${esc(signed(r.levelDb, 2))} <span class="u">dBµV/m</span>`,
      esc(t('em_rESub', { e: uvT(r.fieldVm), d: metres(r.distanceM), g: t(r.reflection ? 'em_rWith' : 'em_rWithout') }))],
    lim && ['em_rMargin', `${esc(signed(lim.marginDb, 2, true))} <span class="u">dB</span>`,
      esc(t('em_rMarginSub', { l: dbuT(lim.levelDb), u: uvT(lim.fieldVm), name }))],
  ])
    + (lim?.pass ? messages('ok', ['em_rUnder'], { em_rUnder: verdict }) : '')
    + messages('warn', r.warnings, vars)
    + radSteps(r, aUnit)
    + block('results', rows([
      ['em_rRowE', esc(`${level} · ${uvT(r.fieldVm)}`), true],
      r.reflection && ['em_rRowFree', esc(`${dbuT(r.freeDb)} · ${uvT(r.freeVm)}`)],
      lim && ['em_rRowLim', esc(`${dbuT(lim.levelDb)} · ${uvT(lim.fieldVm)}`), true],
      lim && ['em_rRowTab', esc(t('em_rTabV', {
        v: lim.unit === 'dB' ? dbuT(lim.tableDb, 0) : uvT(lim.tableUv * 1e-6), d: metres(lim.tableDistanceM), band: bandT(lim.fromHz, lim.toHz), name,
      }))],
      !lim && hasTable && ['em_rRowLim', esc(t('em_rNoLimV'))],
      lim && ['em_rRowMargin', esc(marginT(lim.marginDb)), true],
      lim && [loop ? 'em_rRowIdmax' : 'em_rRowImax', esc(si(lim.maxCurrentA, 'A')), true],
      lim && !loop && ['em_rRowIcmax', esc(si(lim.maxIcA, 'A'))],
      lim && loop && ['em_rRowAmax', esc(areaIn(lim.maxAreaM2, aUnit)), true],
      !loop && ['em_rRowIc', esc(si(r.icA, 'A'))],
      ['em_lambdaF', esc(metres(r.lambda))],
      ['em_rRowQuarter', esc(metres(r.quarterM))],
      loop && ['em_rRowTenth', esc(metres(r.tenthM))],
      loop && ['em_rRowSide', esc(metres(r.sideM))],
      ['em_rRowNear', esc(metres(r.nearM))],
    ]))
    + block('em_rBlkCheck', checks([
      lim && [lim.pass, esc(t('em_rCLimit', { l: `${dbuT(lim.levelDb)} (${uvT(lim.fieldVm)})` })), esc(t('em_rCLimitD', { e: level, m: marginT(lim.marginDb) }))],
      !lim && hasTable && [null, esc(t('em_rCNoLimit')), esc(t('em_rCNoLimitD', { name, range }))],
      loop
        ? [r.short || 'warn', esc(t('em_rCLoop', { t: metres(r.tenthM) })), esc(`√A = ${metres(r.sideM)}`)]
        : [r.short || 'warn', esc(t('em_rCShort', { q: metres(r.quarterM) })), esc(`L = ${metres(r.lengthM)}`)],
      [r.farField || 'warn', esc(t('em_rCFar', { b: metres(r.nearM) })), esc(`d = ${metres(r.distanceM)}`)],
    ]))
    + block('em_rBlkNotes', ['em_rN1', !loop && 'em_rN2', loop ? 'em_rN3Loop' : 'em_rN3', 'em_rN4', 'em_rN5', 'em_rN6', 'em_rN7'].filter(Boolean).map(noteP).join(''));
}

export default {
  diagram,
  id: 'emc',
  strings,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'mode', type: 'choice', label: 'em_mode', default: 'via',
          options: [{ value: 'via', label: 'em_via' }, { value: 'slot', label: 'em_slot' }, { value: 'lc', label: 'em_lc' }, { value: 'rad', label: 'em_rad' }] },
      ],
    },
    {
      title: 'em_secVia',
      show: isMode('via'),
      fields: [
        { key: 'fsrc', type: 'choice', label: 'em_fsrc', default: 'tr',
          options: [{ value: 'tr', label: 'em_fromTr' }, { value: 'clk', label: 'em_fromClk' }, { value: 'f', label: 'em_direct' }] },
        { key: 'tr', type: 'number', label: 'em_tr', default: 1, units: ['ns', 'ps'], info: 'em_trInfo', show: isSrc('tr'),
          presets: [{ label: '200 ps', value: 200, unit: 'ps' }, { label: '1 ns', value: 1, unit: 'ns' }, { label: '5 ns', value: 5, unit: 'ns' }] },
        { key: 'fclk', type: 'number', label: 'em_fclk', default: 100, units: ['MHz', 'kHz', 'GHz'], show: isSrc('clk') },
        { key: 'harm', type: 'number', label: 'em_harm', default: 5, integer: true, info: 'em_harmInfo', show: isSrc('clk'),
          presets: [3, 5, 7, 11].map((x) => ({ label: `${x}.`, value: x })) },
        { key: 'f', type: 'number', label: 'em_f', default: 1, units: ['GHz', 'MHz'], show: isSrc('f') },
        { key: 'er', type: 'number', label: 'em_er', default: 4.3, min: 1, info: 'em_erInfo',
          presets: [{ label: 'FR-4 4.3', value: 4.3 }, { label: 'RO4350B 3.66', value: 3.66 }, { label: 'air 1', value: 1 }] },
        { key: 'rule', type: 'choice', label: 'em_rule', default: '20',
          options: [{ value: '20', label: 'em_l20' }, { value: '10', label: 'em_l10' }] },
        { key: 'edge', type: 'number', label: 'em_edge', default: 100, units: ['mm', 'mil', 'in'], pref: 'length', optional: true, info: 'em_edgeInfo' },
      ],
    },
    {
      title: 'em_secSlot',
      show: isMode('slot'),
      fields: [
        { key: 'len', type: 'number', label: 'em_len', default: 30, units: ['mm', 'mil', 'in'], pref: 'length', info: 'em_lenInfo' },
        { key: 'eeff', type: 'number', label: 'em_eeff', default: 1, min: 1, info: 'em_eeffInfo',
          presets: [{ label: 'air 1', value: 1 }, { label: 'FR-4 plane 2.65', value: 2.65 }] },
        { key: 'fs', type: 'number', label: 'em_fs', default: 1, units: ['GHz', 'MHz'] },
        { key: 'tgt', type: 'number', label: 'em_target', default: 20, units: ['dB'], optional: true, info: 'em_targetInfo' },
      ],
    },
    {
      title: 'em_secLc',
      show: isMode('lc'),
      fields: [
        { key: 'l', type: 'number', label: 'em_l', default: '1u', units: ['H'], si: true, info: 'em_lInfo' },
        { key: 'c', type: 'number', label: 'em_c', default: '10u', units: [FARAD], si: true, info: 'em_cInfo' },
        { key: 'rs', type: 'number', label: 'em_rs', default: 0.05, units: ['ohm'], valid: 'nonneg', info: 'em_rsInfo' },
        { key: 'rl', type: 'number', label: 'em_rl', default: '', units: ['ohm'], optional: true, info: 'em_rlInfo' },
        { key: 'fx', type: 'number', label: 'em_fx', default: 1, units: ['MHz', 'kHz', 'GHz'], info: 'em_fxInfo' },
        { key: 'damp', type: 'choice', label: 'em_damp', default: 'none',
          options: [{ value: 'none', label: 'em_none' }, { value: 'rc', label: 'em_rc' }] },
        { key: 'rd', type: 'number', label: 'em_rd', default: 0.2, units: ['ohm'], show: (v) => v.damp === 'rc' },
        { key: 'cd', type: 'number', label: 'em_cd', default: '47u', units: [FARAD], si: true, info: 'em_cdInfo', show: (v) => v.damp === 'rc' },
      ],
    },
    {
      // Keys start with r; rxs, rxl and rxd carry an x because rs, rl and rd belong to the LC filter.
      title: 'em_secRad',
      show: isMode('rad'),
      fields: [
        { key: 'rxs', type: 'choice', label: 'em_rSrc', default: 'cable', info: 'em_rSrcInfo',
          options: [{ value: 'cable', label: 'em_rCable' }, { value: 'loop', label: 'em_rLoop' }] },
        { key: 'rf', type: 'number', label: 'em_rF', default: 50, units: ['MHz', 'GHz', 'kHz'], info: 'em_rFInfo' },
        { key: 'ric', type: 'number', label: 'em_rIc', default: 5, units: ['uA', 'mA'], info: 'em_rIcInfo', show: radSrc('cable') },
        { key: 'rxl', type: 'number', label: 'em_rL', default: 1, units: ['m', 'cm', 'mm'], show: radSrc('cable') },
        { key: 'rid', type: 'number', label: 'em_rId', default: 20, units: ['mA', 'uA', 'A'], info: 'em_rIdInfo', show: radSrc('loop') },
        { key: 'ra', type: 'number', label: 'em_rA', default: 1, units: ['cm2', 'mm2'], info: 'em_rAInfo', show: radSrc('loop') },
        { key: 'rxd', type: 'number', label: 'em_rD', default: 3, units: ['m'], info: 'em_rDInfo',
          presets: [{ label: '3 m', value: 3 }, { label: '10 m', value: 10 }] },
        { key: 'rg', type: 'choice', label: 'em_rG', default: 'yes', info: 'em_rGInfo',
          options: [{ value: 'yes', label: 'em_rGYes' }, { value: 'no', label: 'em_rGNo' }] },
        { key: 'rlim', type: 'select', label: 'em_rLim', default: 'fccb', info: 'em_rLimInfo',
          options: [{ value: 'fccb', label: 'em_rLimFccb' }, { value: 'fcca', label: 'em_rLimFcca' }, { value: 'c32b', label: 'em_rLimC32b' },
            { value: 'c32a', label: 'em_rLimC32a' }, { value: 'none', label: 'em_rLimNone' }] },
      ],
    },
  ],

  compute(v, u) {
    if (v.mode === 'rad') {
      const loop = v.rxs === 'loop';
      return {
        mode: 'rad',
        ...radiated({
          source: loop ? 'loop' : 'cable',
          fHz: v.rf * FMUL[u.rf],
          currentA: loop ? v.rid * IMUL[u.rid] : v.ric * IMUL[u.ric],
          lengthM: v.rxl * LMUL[u.rxl],
          areaM2: v.ra * AMUL[u.ra],
          distanceM: v.rxd,
          reflection: v.rg !== 'no',
          limit: v.rlim,
        }),
      };
    }
    if (v.mode === 'slot') {
      const fHz = v.fs * FMUL[u.fs];
      const r = { ok: true, mode: 'slot', fHz, ...slot({ lengthM: lenM(v.len, u.len), erEff: v.eeff, fHz, targetDb: v.tgt }) };
      r.warnings = r.se <= 0 ? ['em_slotRes'] : [];
      return r;
    }
    if (v.mode === 'lc') {
      const r = { mode: 'lc', ...lcFilter({ l: v.l, c: v.c, rs: v.rs, rl: v.rl, fx: v.fx * FMUL[u.fx], ...(v.damp === 'rc' ? { rd: v.rd, cd: v.cd } : {}) }) };
      if (r.fx < 1.5 * r.fRes) r.warnings.push('em_fxLow');
      return r;
    }
    const fHz = fOf(v, u);
    const r = { ok: true, mode: 'via', fHz, ...stitching({ fHz, er: v.er, divisor: v.rule === '10' ? 10 : 20, edgeM: v.edge > 0 ? lenM(v.edge, u.edge) : 0 }) };
    r.warnings = v.fsrc === 'tr' ? ['em_tr'] : [];
    return r;
  },

  render(r, v, u) {
    if (!r.ok) return invalid(r.errors);
    if (r.mode === 'rad') return radRender(r, u);
    // Calculation steps: c in mm/ns with f in GHz (1/ns) and lengths in mm, so the units cancel as written.
    const C = tx(`${fmt(299.792458, 4)} mm/ns`);
    const fG = (hz) => tx(`${fmt(hz / 1e9, 4)} GHz`);
    const mmQ = (m) => tx(`${fmt(m * 1000, 4)} mm`);
    const Hz = (x) => tx(si(x, 'Hz'));
    const dB = (x) => tx(`${dbText(x, 1)} dB`);
    if (r.mode === 'slot') {
      const Ls = mmQ(lenM(v.len, u.len));
      const ee = fmt(v.eeff, 4);
      return heroes([
        ['em_fres', siHtml(r.fRes, 'Hz', 3)],
        ['em_se', r.se > 0 ? `${fixed(r.se, 1)} <span class="u">dB</span>` : t('em_seNone')],
      ])
        + messages('warn', r.warnings)
        + steps([
          { label: 'em_fres', sym: 'f_{res} = \\frac{c}{2 \\cdot L \\cdot \\sqrt{ε_{eff}}}', num: `\\frac{${C}}{2 \\cdot ${Ls} \\cdot \\sqrt{${ee}}}`, res: Hz(r.fRes) },
          { label: 'em_lambdaF', sym: 'λ = \\frac{c}{f \\cdot \\sqrt{ε_{eff}}}', num: `\\frac{${C}}{${fG(r.fHz)} \\cdot \\sqrt{${ee}}}`, res: mmQ(r.lambda) },
          { label: 'em_se', sym: 'SE ≈ 20 \\cdot \\log_{10}(\\frac{λ}{2 \\cdot L})', num: `20 \\cdot \\log_{10}(\\frac{${mmQ(r.lambda)}}{2 \\cdot ${Ls}})`, res: dB(r.se) },
          r.lMax !== undefined && { label: 'em_lmax', sym: 'L_{max} = \\frac{λ}{2 \\cdot 10^{SE_t / 20}}',
            num: `\\frac{${mmQ(r.lambda)}}{2 \\cdot 10^{${fmt(v.tgt, 4)} / 20}}`, res: mmQ(r.lMax) },
        ], { note: 'em_noteSlot', refs: ['H. W. Ott, Electromagnetic Compatibility Engineering, Wiley 2009, ch. 6'],
          where: [['L', 'em_len', 'len'], ['ε_{eff}', 'em_eeff', 'eeff'], ['f', 'em_fs', 'fs'], r.lMax !== undefined && ['SE_t', 'em_target', 'tgt'], ['c', 'em_c0']] })
        + block('results', rows([
          ['em_lambdaF', lenStr(r.lambda)],
          ['em_ratio', fmt(r.ratio, 3)],
          r.lMax !== undefined && ['em_lmax', lenStr(r.lMax), true],
        ]));
    }
    if (r.mode === 'lc') {
      const peak = Number.isFinite(r.peakDb)
        ? `${fixed(r.peakDb, 1)} dB${Number.isFinite(r.peakF) && r.peakDb > 0.05 ? ` · ${t('em_peakAt', { f: si(r.peakF, 'Hz', 3) })}` : ''}`
        : '∞';
      const O = (x) => tx(si(x, 'Ω'));
      const L = tx(si(v.l, 'H'));
      const Cap = tx(si(v.c, 'F'));
      const rs = O(v.rs > 0 ? v.rs : 0);
      const load = v.rl > 0;
      const hasQ = Number.isFinite(r.q);
      const Q = tx(fmt(r.q, 4));
      // Bare L–C section at f_x: |H| of the second-order low-pass, referred to its DC gain.
      const fr = load ? 'f_{res}' : 'f_0';
      const frQ = Hz(load ? r.fRes : r.f0);
      const fx = Hz(r.fx);
      const bare = Number.isFinite(r.attBareDb) && {
        label: r.damped ? 'em_attBare' : 'em_att',
        sym: `A = 10 \\cdot \\log_{10}((1 − (\\frac{f_x}{${fr}})^{2})^{2}${hasQ ? ` + (\\frac{f_x}{${fr} \\cdot Q})^{2}` : ''})`,
        num: `10 \\cdot \\log_{10}((1 − (\\frac{${fx}}{${frQ}})^{2})^{2}${hasQ ? ` + (\\frac{${fx}}{${frQ} \\cdot ${Q}})^{2}` : ''})`,
        res: dB(r.attBareDb),
      };
      return heroes([
        ['em_f0', siHtml(r.f0, 'Hz', 3)],
        r.attDb !== undefined && ['em_att', `${fixed(r.attDb, 1)} <span class="u">dB</span>`, `@ ${si(r.fx, 'Hz', 3)}`],
      ])
        + messages('warn', r.warnings)
        + steps([
          { label: 'em_f0', sym: 'f_0 = \\frac{1}{2π \\cdot \\sqrt{L \\cdot C}}', num: `\\frac{1}{2π \\cdot \\sqrt{${L} \\cdot ${Cap}}}`, res: Hz(r.f0) },
          { label: 'em_z0', sym: 'Z_0 = \\sqrt{\\frac{L}{C}}', num: `\\sqrt{\\frac{${L}}{${Cap}}}`, res: O(r.z0) },
          load && { label: 'em_stepFres', sym: 'f_{res} = f_0 \\cdot \\sqrt{1 + \\frac{R_s}{R_L}}', num: `${Hz(r.f0)} \\cdot \\sqrt{1 + \\frac{${rs}}{${O(v.rl)}}}`, res: Hz(r.fRes) },
          hasQ && (load
            ? { label: 'em_q', sym: 'Q = \\frac{\\sqrt{L \\cdot C \\cdot (1 + \\frac{R_s}{R_L})}}{\\frac{L}{R_L} + R_s \\cdot C}',
              num: `\\frac{\\sqrt{${L} \\cdot ${Cap} \\cdot (1 + \\frac{${rs}}{${O(v.rl)}})}}{\\frac{${L}}{${O(v.rl)}} + ${rs} \\cdot ${Cap}}`, res: Q }
            : { label: 'em_q', sym: 'Q = \\frac{\\sqrt{L \\cdot C}}{R_s \\cdot C}', num: `\\frac{\\sqrt{${L} \\cdot ${Cap}}}{${rs} \\cdot ${Cap}}`, res: Q }),
          !r.damped && hasQ && r.q > Math.SQRT1_2 && { label: 'em_peak', sym: 'A_{pk} = 20 \\cdot \\log_{10}(\\frac{Q}{\\sqrt{1 − \\frac{1}{4 \\cdot Q^{2}}}})',
            num: `20 \\cdot \\log_{10}(\\frac{${Q}}{\\sqrt{1 − \\frac{1}{4 \\cdot {${Q}}^{2}}}})`, res: dB(r.peakDb) },
          bare,
          r.damped && Number.isFinite(r.attDb) && { label: 'em_att',
            sym: `\\frac{1}{Z_p} = j ω C + \\frac{1}{R_d + \\frac{1}{j ω C_d}}${load ? ' + \\frac{1}{R_L}' : ''}, \\quad H = \\frac{Z_p}{R_s + j ω L + Z_p}, \\quad A = −20 \\cdot \\log_{10}(\\frac{|H(f_x)|}{|H(0)|})`,
            res: dB(r.attDb), note: 'em_stepDamped' },
          { label: 'em_suggest', sym: 'C_{d,opt} = n \\cdot C', num: `4 \\cdot ${Cap}`, res: tx(si(r.suggest.cd, 'F')) },
          { label: 'em_suggest', sym: 'R_{d,opt} = Z_0 \\cdot \\sqrt{\\frac{(2 + n) \\cdot (4 + 3 \\cdot n)}{2 \\cdot n^{2} \\cdot (4 + n)}}',
            num: `${O(r.z0)} \\cdot \\sqrt{\\frac{(2 + 4) \\cdot (4 + 3 \\cdot 4)}{2 \\cdot 4^{2} \\cdot (4 + 4)}}`, res: O(r.suggest.rd) },
        ], { note: 'em_noteLc', refs: [
          'Analog Devices AN-1368 “Ferrite Bead Demystified”',
          'R. W. Erickson, D. Maksimović, Fundamentals of Power Electronics, §10.4',
          'H. W. Ott, Electromagnetic Compatibility Engineering (2009)',
        ], where: [['L', 'em_l', 'l'], ['C', 'em_c', 'c'], ['R_s', 'em_rs', 'rs'], load && ['R_L', 'em_rl', 'rl'], ['f_x', 'em_fx', 'fx'],
          r.damped && ['R_d', 'em_rd', 'rd'], r.damped && ['C_d', 'em_cd', 'cd']] })
        + block('em_resp', rows([
          ['em_z0', si(r.z0, 'Ω', 3)],
          ['em_q', Number.isFinite(r.q) ? fmt(r.q, 3) : '∞'],
          ['em_peak', peak],
          r.damped && r.attBareDb !== undefined && ['em_attBare', `${fixed(r.attBareDb, 1)} dB`],
          ['em_suggest', t('em_suggestV', { cd: si(r.suggest.cd, 'F', 3), rd: si(r.suggest.rd, 'Ω', 3) })],
        ]));
    }
    const div = v.rule === '10' ? 10 : 20;
    const src = v.fsrc;
    return heroes([
      ['em_pitch', `${fmt(r.pitch * 1000, 3)} <span class="u">mm</span>`, isImperial() ? `${fmt((r.pitch * 1000) / 0.0254, 3)} mil` : ''],
      ['em_fmax', siHtml(r.fHz, 'Hz', 3)],
    ])
      + messages('warn', r.warnings)
      + steps([
        src === 'tr' && { label: 'em_fmax', sym: `f_{max} = \\frac{${fmt(0.35)}}{t_r}`,
          num: `\\frac{${fmt(0.35)}}{${tx(si(v.tr * (u.tr === 'ps' ? 1e-12 : 1e-9), 's'))}}`, res: Hz(r.fHz) },
        src === 'clk' && { label: 'em_fmax', sym: 'f_{max} = n \\cdot f_{clk}', num: `${fmt(v.harm, 4)} \\cdot ${Hz(v.fclk * FMUL[u.fclk])}`, res: Hz(r.fHz) },
        { label: 'em_lambda', sym: 'λ = \\frac{c}{f_{max} \\cdot \\sqrt{ε_r}}', num: `\\frac{${C}}{${fG(r.fHz)} \\cdot \\sqrt{${fmt(v.er, 4)}}}`, res: mmQ(r.lambda) },
        { label: 'em_pitch', sym: `p = \\frac{λ}{${div}}`, num: `\\frac{${mmQ(r.lambda)}}{${div}}`, res: mmQ(r.pitch) },
        r.count !== undefined && { label: 'em_count', sym: 'N = ⌈\\frac{l_{edge}}{p}⌉ + 1',
          num: `⌈\\frac{${mmQ(lenM(v.edge, u.edge))}}{${mmQ(r.pitch)}}⌉ + 1`, res: String(r.count) },
      ], { note: 'em_noteVia', refs: [
        'M. K. Armstrong, “PCB design techniques for lowest-cost EMC compliance”, IEE ECEJ 11(4), 1999',
        'H. W. Ott, Electromagnetic Compatibility Engineering, Wiley 2009',
        'H. Johnson, M. Graham, High-Speed Digital Design (1993)',
      ], where: [src === 'tr' && ['t_r', 'em_tr', 'tr'], src === 'clk' && ['f_{clk}', 'em_fclk', 'fclk'], src === 'clk' && ['n', 'em_harm', 'harm'],
        src === 'f' && ['f_{max}', 'em_f', 'f'], ['ε_r', 'em_er', 'er'], r.count !== undefined && ['l_{edge}', 'em_edge', 'edge'], ['c', 'em_c0']] })
      + block('results', rows([
        ['em_lambda', lenStr(r.lambda)],
        ['λ / 10', lenStr(r.l10), false, true],
        ['λ / 20', lenStr(r.l20), false, true],
        r.count !== undefined && ['em_count', `${r.count}`, true],
      ]));
  },
};
