import { canbit, roundUp, IPT_VALUES, SEG_MAX, DF_MAX } from '../engine/canbit.js';
import { heroes, rows, block, steps, origin, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, si, esc } from '../ui/format.js';
import { t, locale } from '../i18n.js';
import { svg, text, path, rect } from '../ui/svg.js';

const strings = {
  tr: {
    cn_ex: 'Örnek',
    cn_exInfo: 'Bir örnek seçildiğinde alanlar örneğin değerleriyle doldurulur; sonra istediğiniz alanı değiştirebilirsiniz.',
    cn_exNone: 'Örnek seçin…',
    cn_exAn1: 'NXP AN1798, örnek 1: 8 MHz, 1 Mbit/s, 20 m',
    cn_exAn2: 'NXP AN1798, örnek 2: 8 MHz, 125 kbit/s, 50 m',
    cn_exBosch: 'Bosch, sınır durum (Prop_Seg = 1 tq, faz dilimleri 4 tq, %1,58): 10 MHz, 125 kbit/s, 40 m',
    cn_exLong: '500 kbit/s, 100 m, 16 MHz (TSEG1 tek sayı)',
    cn_secClock: 'Saat ve bit hızı',
    cn_secNote: 'Klasik CAN içindir: CAN FD’nin veri evresi (ikinci bit hızı) hesaplanmaz.',
    cn_f: 'Saat frekansı (fsys)',
    cn_fInfo: 'Baud hızı ön bölücüsüne (BRP) giren saatin frekansı. Tipik olarak osilatör frekansının kendisi ya da yarısıdır (Bosch); bir mikrodenetleyicide CAN biriminin saatidir ve bir PLL’den ya da çevre birimi bölücüsünden geçmiş olabilir. Denetleyicinin veri sayfasına bakın.',
    cn_rate: 'Bit hızı',
    cn_rateInfo: 'Ağdaki bütün düğümlerde aynı olan anma bit hızı. Bu araç klasik CAN içindir: CAN FD’nin veri evresi (ikinci, daha yüksek bit hızı) hesaplanmaz.',
    cn_brpmax: 'En büyük ön bölücü (BRPmax)',
    cn_brpmaxInfo: 'Denetleyicinin ön bölücüsünün (BRP) alabileceği en büyük değer. Klasik iki baytlı yazmaç düzeninde 64’tür; protokolün istediği en küçük aralık 1 … 32’dir (Bosch). Ön bölücü alanı daha geniş olan denetleyiciler daha büyük değerler alır (8 bitlik bir alan 256’ya, 10 bitlik bir alan 1024’e kadar); veri sayfasına bakın.',
    cn_ipt: 'Bilgi işleme süresi (IPT)',
    cn_iptInfo: 'Denetleyicinin, örnekleme noktasından sonra göndereceği sıradaki biti hazırlamak için gereksindiği süre. Phase_Seg2 (faz dilimi 2) bundan kısa olamaz. Gerçeklemeye göre 0 … 2 tq’dur (Bosch); NXP AN1798 kendi denetleyicileri için 2 tq verir. Bilmiyorsanız 2 seçin. AN1798 ayrıca iki eski birimin özel durumlarda 3 tq istediğini belirtir (ön bölücü 1 iken; bit başına üç örnek alınırken); böyle bir denetleyici için tablodan Phase_Seg2’si en az 3 olan bir satır seçin.',
    cn_seg: 'Dilim sınırları',
    cn_segSep: 'Ayrı alanlar: Prop_Seg ve Phase_Seg1 en çok 8 tq',
    cn_segSum: 'Tek sayı (TSEG1): Prop_Seg + Phase_Seg1 en çok 16 tq',
    cn_segHint: 'Her dilim için 1 … 8 tq, protokolün istediği en küçük ayar aralığıdır (Bosch, NXP AN1798). Bosch’un anlattığı iki baytlı yazmaç düzeninde Prop_Seg ile Phase_Seg1 tek sayı (TSEG1) olarak yazılır; denetleyici yalnızca toplamı bilir, bu yüzden yayılmaya ayrılan kısım 8 tq’yu aşabilir. Denetleyicinizin yazmaç tanımına bakın.',
    cn_secBus: 'Hat ve gecikmeler',
    cn_len: 'Hat uzunluğu (L)',
    cn_lenInfo: 'Birbirine en uzak iki düğüm arasındaki kablo uzunluğu.',
    cn_tcab: 'Kablo gecikmesi (tcable)',
    cn_tcabInfo: 'Kablonun yayılma gecikmesi: sinyalin kabloda bir metrede harcadığı süre. 5 ns/m, ışık hızının üçte ikisine karşılık gelir: TI SPRAC35 bükümlü çift kablo için bu hızı varsayar, NXP AN1798’in örnekleri de 5 ns/m kullanır. Kablonuzun veri sayfasında başka bir değer varsa onu girin.',
    cn_tnode: 'Düğüm gecikmesi (tnode)',
    cn_tnodeHint: 'Örnek değer; alıcı-vericinin veri sayfasından alın, yalıtıcı ve denetleyici gecikmelerini ekleyin.',
    cn_tnodeInfo: 'Bir düğümün gönderme yolu ile alma yolunun toplam gecikmesi: denetleyicinin çıkışından hatta, hattan denetleyicinin girişine. 150 ns bir örnek değerdir (NXP AN1798’in örneklerindeki alıcı-verici, 85 °C’de). Kendi değerinizi alıcı-vericinin veri sayfasından alın: gönderme ve alma gecikmelerinin en büyük değerlerinin toplamı. Araya yalıtıcı (izolatör) girmişse iki yöndeki gecikmesini, ayrıca denetleyicinin giriş ve çıkış gecikmesini ekleyin. Düğümler farklıysa en büyük değeri girin.',
    cn_secPick: 'Dilimlerin seçimi',
    cn_mode: 'Seçim ölçütü',
    cn_modeTol: 'En büyük osilatör toleransı',
    cn_modeSp: 'Hedef örnekleme noktası',
    cn_modeInfo: 'Her bit süresinde (8 … 25 tq) kuantumların dilimlere nasıl paylaştırılacağı. “En büyük osilatör toleransı”: aralıkların içindeki bütün paylaşımlar denenir ve en büyük toleransa izin veren alınır (Bosch: birden çok yapılandırma mümkünse toleransı en büyük olan seçilir). “Hedef örnekleme noktası”: Phase_Seg2, örnekleme noktası hedefe en yakın düşecek biçimde seçilir; kalan kuantumlar Prop_Seg (yayılma dilimi) ile Phase_Seg1 (faz dilimi 1) arasında paylaştırılır ve bit süreleri arasından örnekleme noktası hedefe en yakın olan alınır. Her iki ölçütte de bit hızını tam veren yapılandırmalar önce gelir.',
    cn_sp: 'Örnekleme noktası hedefi',
    cn_spHint: 'Ağınızın ya da üst katman protokolünüzün belirttiği örnekleme noktasını girin.',
    cn_secTol: 'Saat toleransı denetimi',
    cn_tol: 'Bu düğümün saat toleransı (±)',
    cn_tolInfo: 'Bu düğümün saat frekansının anma değerinden en büyük sapması: başlangıç toleransı, sıcaklık ve yaşlanma birlikte. Kristaller ppm ile, seramik rezonatörler ve iç osilatörler yüzde ile verilir; birimi alanın yanından seçin (100 ppm = %0,01). Boş bırakılırsa denetim yapılmaz.',

    cn_hCfg: 'Seçilen yapılandırma',
    cn_hSp: 'Örnekleme noktası',
    cn_hTol: 'Kullanılabilir osilatör toleransı',
    cn_subSegs: 'Sync_Seg 1 · Prop_Seg {prop} · Phase_Seg1 {ps1} · Phase_Seg2 {ps2} · SJW {sjw} (tq)',
    cn_subTarget: 'hedef {x}',
    cn_subTol: '±{ppm} · her düğümün saati için',

    cn_checks: 'Kontroller',
    cn_ckProp: 'Yayılma süresi Prop_Seg’e sığıyor: tprop ≤ Prop_Seg · tq',
    cn_ckHalf: 'Yayılma süresi bit süresinin yarısını aşmıyor (TI SPRAC35’in ölçütü)',
    cn_ckExact: 'Bit hızı tam elde ediliyor',
    cn_ckSample: 'Bit başına üç örnek alınabilir: Phase_Seg1 ≥ 2 tq (NXP AN1798)',
    cn_ckTol: 'Bu düğümün saat toleransı kullanılabilir toleransı aşmıyor',
    cn_margin: 'kalan pay {x}',
    cn_noteNodes: 'Bu sınır ağdaki her düğümün saati içindir: ağın tamamı, toleransı en dar olan düğümle sınırlıdır (Bosch). Saat frekansı farklı olan her düğüm ayrıca hesaplanır; yayılma süresi ise ağın tamamı için bir kez, en uzun gecikmelere göre alınır.',

    cn_rBrp: 'Ön bölücü (BRP)',
    cn_rTq: 'Zaman kuantumu (tq)',
    cn_rNbt: 'Bit süresi (NBT)',
    cn_rRate: 'Gerçek bit hızı',
    cn_rErr: 'Bit hızı hatası',
    cn_rSync: 'Sync_Seg (eşzamanlama dilimi)',
    cn_rProp: 'Prop_Seg (yayılma dilimi)',
    cn_rPs1: 'Phase_Seg1 (faz dilimi 1)',
    cn_rPs2: 'Phase_Seg2 (faz dilimi 2)',
    cn_rSjw: 'SJW (yeniden eşzamanlama sıçrama genişliği)',
    cn_rDf1: 'Koşul I’in izin verdiği tolerans',
    cn_rDf2: 'Koşul II’nin izin verdiği tolerans',
    cn_rDf: 'İzin verilen osilatör toleransı (df)',
    cn_rWin: 'Toleransın arandığı süre (koşul I · koşul II)',
    cn_blkProp: 'Yayılma',
    cn_rTbus: 'Kablonun tek yönlü gecikmesi (L · tcable)',
    cn_rTbit: 'Anma bit süresi (1 / bit hızı)',
    cn_rPropSeg: 'Prop_Seg’in süresi',
    cn_pShare: 'Yayılma süresinin bit süresine oranı',
    cn_blkReg: 'Yazmaç değerleri (klasik iki baytlı düzen)',
    cn_rTseg: 'TSEG1 = Prop_Seg + Phase_Seg1 · TSEG2 = Phase_Seg2',
    cn_rBtr0: 'BTR0 = (SJW − 1) · 64 + (BRP − 1)',
    cn_rBtr1: 'BTR1 = (Phase_Seg2 − 1) · 16 + (Prop_Seg + Phase_Seg1 − 1)',
    cn_noteReg: 'Bu iki bayt, Bosch’un makalesindeki klasik düzendir: her alan, değerinin bir eksiğini saklar. Başka denetleyiciler aynı sayıları (BRP, TSEG1, TSEG2, SJW) başka yazmaçlara ve bit konumlarına yerleştirir; bazıları Prop_Seg ile Phase_Seg1’i ayrı ayrı ister. Denetleyicinizin veri sayfasındaki yazmaç tanımını esas alın.',
    cn_noteRegNone: 'BRP = {brp}, klasik iki baytlı düzenin tutabildiği 64’ten büyük: BTR0 ve BTR1 verilmez. Aynı sayıları denetleyicinizin kendi yazmaç tanımına göre yerleştirin.',
    cn_noteZero: 'Yayılma süresi 0 alındı (hat uzunluğu ve düğüm gecikmesi 0). Gecikmesiz bir ağ yoktur; bu sonuç yalnızca kuramsal bir sınırı gösterir.',
    cn_noteCap: 'Osilatör toleransını Bosch’un makalesinde izin verilen en büyük tolerans olarak verilen değer (%1,58) sınırlıyor; koşul I ve II tek başına {x} verir.',
    cn_noteTseg1: 'Prop_Seg burada 8 tq’dan uzun. Denetleyiciye iki dilim ayrı ayrı değil, toplamları yazılır: TSEG1 = Prop_Seg + Phase_Seg1 = {n} tq.',
    cn_noteSum: 'Dilim sınırları “tek sayı (TSEG1)” olarak alındı. Kaynaklardaki aralık tablosu her dilim için 1 … 8 tq verir; Prop_Seg’in 15 tq’ya kadar uzayabilmesi, bu aracın Bosch’un anlattığı iki baytlı yazmaç düzeninden (TSEG1 = 1 … 16 tq) çıkardığı sonuçtur, kaynakların tablo olarak verdiği bir aralık değildir. Denetleyicinizin yazmaç tanımıyla doğrulayın.',
    cn_altCfg: 'NBT = {nbt}, BRP = {brp}, Prop_Seg {prop}, Phase_Seg1 {ps1}, Phase_Seg2 {ps2}, SJW {sjw} (tq)',
    cn_altOnly: 'TSEG1’i tek sayı olarak alan bir denetleyicide geçerli bir yapılandırma var: {cfg}; örnekleme noktası {sp}, kullanılabilir tolerans ±{tol}.',
    cn_altTol: 'TSEG1’i tek sayı olarak alan bir denetleyicide kullanılabilir tolerans ±{tol} olur (burada ±{now}): {cfg}; örnekleme noktası {sp}.',
    cn_altSp: 'TSEG1’i tek sayı olarak alan bir denetleyicide örnekleme noktası hedefe daha yakın düşer: {sp} (burada {now}). Yapılandırma: {cfg}; kullanılabilir tolerans ±{tol}.',
    cn_altExact: 'TSEG1’i tek sayı olarak alan bir denetleyicide bit hızını tam veren bir yapılandırma var: {cfg}; örnekleme noktası {sp}, kullanılabilir tolerans ±{tol}.',
    cn_altDo: 'Denetleyiciniz Prop_Seg + Phase_Seg1 toplamını tek sayı (TSEG1) olarak programlıyorsa “{field}” alanını değiştirin.',
    cn_altOpen: 'Aynı girdileri “tek sayı (TSEG1)” seçeneğiyle aç',
    cn_noteSp: 'Her bit süresinde örnekleme noktası hedefe en yakın düşecek biçimde seçilir; Phase_Seg2 tam sayıda kuantum olduğundan hedef çoğu zaman tam tutmaz.',

    cn_blkTable: 'Bütün bit süreleri (NBT = 8 … 25)',
    cn_tTol: 'Kullanılabilir tolerans',
    cn_tSeg: 'Prop / PS1 / PS2',
    cn_tSp: 'Örnekleme noktası',
    cn_tErr: 'Hız hatası',
    cn_tagBest: 'seçilen',
    cn_tagInexact: 'tam değil',
    cn_tagInvalid: 'geçersiz',
    cn_tRankTol: 'Bit hızını tam veren satırlar önce gelir, çünkü hız sapmasının bedelini ağdaki her bağlantı öder. Her iki grubun içinde kullanılabilir toleransı büyük olan, eşitlikte NBT’si büyük olan öndedir. Gölgeli ve “{best}” etiketli satır sonuçtur.',
    cn_tRankSp: 'Bit hızını tam veren satırlar önce gelir, çünkü hız sapmasının bedelini ağdaki her bağlantı öder. Her iki grubun içinde örnekleme noktası hedefe en yakın olan, eşitlikte kullanılabilir toleransı büyük olan, sonra NBT’si büyük olan öndedir. Gölgeli ve “{best}” etiketli satır sonuçtur.',
    cn_tNote: 'Prop / PS1 / PS2: Prop_Seg, Phase_Seg1 ve Phase_Seg2’nin tq cinsinden uzunluğu. “{inexact}”: o bit süresinde ön bölücü hedef hızı tam vermez; hata toleranstan düşülmüştür. “{invalid}” satırlar nedenleriyle birlikte en altta, NBT sırasıyla durur.',
    cn_rBrpLow: 'saat yavaş: ön bölücü {x} olmalıydı, en küçük değer 1',
    cn_rBrpHigh: 'ön bölücü {x} olmalıydı, en büyük değer {max}',
    cn_rRateOff: 'BRP = {brp} ile bit hızı {actual} ({err}): tolerans kalmıyor',
    cn_rPropLong: 'BRP = {brp}, tq = {tq}: Prop_Seg {need} tq olmalıydı, en çok 8',
    cn_rPropLongSum: 'BRP = {brp}, tq = {tq}: Prop_Seg {need} tq olmalıydı; TSEG1 = 16 tq en çok 15 tq bırakır',
    cn_rRoom: 'BRP = {brp}, tq = {tq}: Prop_Seg en az {need} tq; faz dilimlerine yer kalmıyor',
    cn_rSpan: 'bu örnekleme noktası Prop_Seg + Phase_Seg1 = {n} tq ister, en çok 16',
    cn_limSep: 'Prop_Seg en çok 8 tq olabilir',
    cn_limSum: 'Prop_Seg + Phase_Seg1 (TSEG1) en çok 16 tq olabilir',

    cn_sTprop: 'Gereken yayılma süresi',
    cn_sTbit: 'Anma bit süresi',
    cn_sQuanta: 'Yayılma süresi, kuantum cinsinden',
    cn_sNeed: 'Prop_Seg’in en kısa değeri',
    cn_stepNeed: '⌈ ⌉ yukarı yuvarlar; Prop_Seg en az 1 tq’dur.',
    cn_sSplitN: 'Dilimler (karşılaştırılan paylaşım sayısı: {n})',
    cn_stepSplit: 'NBT − 1 kuantumun, aralıklara uyan ve Prop_Seg’i yeterince uzun bırakan bütün paylaşımları denenir; df’si en büyük olan alınır. Eşitlikte sırasıyla: en uzun Prop_Seg, eşit faz dilimleri, daha uzun Phase_Seg2.',
    cn_stepCap: 'Bosch’un makalesinde izin verilen en büyük tolerans olarak verilen değer (%1,58) sınırlıyor.',
    cn_sX: 'Phase_Seg2’nin yuvarlanmamış değeri',
    cn_stepPs2: 'En yakın tam sayıya yuvarlanır (yarım, yukarı) ve max(IPT, 1) … 8 aralığında tutulur.',
    cn_sTseg1: 'Örnekleme noktasından önceki kuantumlar (Sync_Seg dışında)',
    cn_stepPropSp: 'Phase_Seg1 en çok 8 tq olabildiği için, 8’i aşan kısım Prop_Seg’e verilir.',
    cn_sTsegSum: 'Denetleyiciye yazılan toplam',
    cn_stepTseg1: 'Prop_Seg 8 tq’dan uzun: denetleyiciye iki dilim ayrı ayrı değil, toplamları TSEG1 = Prop_Seg + Phase_Seg1 yazılır.',
    cn_sDf1: 'Koşul I (hata bayrağından sonraki bit)',
    cn_sDf2: 'Koşul II (iki yeniden eşzamanlama arası, 10 bit)',
    cn_sUse: 'Kullanılabilir tolerans (hız hatası düşülmüş)',
    cn_wBrp: 'baud hızı ön bölücüsü',
    cn_wNbt: 'bir bitteki zaman kuantumu sayısı',
    cn_wProp: 'Prop_Seg, yayılma dilimi (tq)',
    cn_wPs: 'Phase_Seg1 ve Phase_Seg2, faz dilimleri (tq)',
    cn_wSjw: 'yeniden eşzamanlama sıçrama genişliği (tq)',
    cn_wDfMax: 'üst sınır: 4/252, Prop_Seg = 1 ve Phase_Seg1 = Phase_Seg2 = SJW = 4 (NBT = 10) için değer; Bosch’un makalesi bunu %1,58 olarak, olabilecek en büyük tolerans diye verir',
    cn_wSp0: 'hedef örnekleme noktası',
    cn_note: 'Hesaba katılmayanlar: CAN FD’nin veri evresi (ikinci bit hızı ve verici gecikme telafisi); hattaki çınlama ve kenar kalitesi (saplamalar, sonlandırma, düğüm sayısı); PLL’den türetilen bir saatin titreşimi (jitter): NXP AN1798’in belirttiği gibi tolerans yalnızca 10 ile 13 bit süresi boyunca aranır ve bu, kısa sürelerde göreli doğruluğu düşen PLL saatlerinde önem kazanır; düğümden düğüme değişen gecikmeler (en büyüğü girilir); üç örnekli kipin girişe eklediği 1 tq’luk gecikme (Bosch).',
    cn_orgBit: 'Bir CAN düğümü biti kendi saatinden sayar: saat BRP’ye bölünür, bölünmüş saatin bir periyodu zaman kuantumudur (tq) ve bir bit NBT kuantum sürer. Kuantumlar dört dilime ayrılır: kenarın beklendiği Sync_Seg (eşzamanlama dilimi, hep 1 tq), gecikmeleri karşılayan Prop_Seg (yayılma dilimi) ve örnekleme noktasının iki yanındaki Phase_Seg1 ile Phase_Seg2 (faz dilimi 1 ve 2).',
    cn_orgProp: 'Öncelik çözümleme (arbitration) sırasında ve onay (ACK) bitinde gönderen düğüm, hattın öbür ucundaki düğümün bitini kendi örnekleme noktasından önce görmek zorundadır. Öbür düğüm kenarı yayılma gecikmesi kadar geç alır, yanıtı da aynı gecikmeyle geri gelir: Prop_Seg gidişi ve dönüşü birlikte karşılar.',
    cn_orgTol: 'Düğümler yalnızca çekinik düzeyden baskın düzeye geçen kenarlarda yeniden eşzamanlanır ve bir kerede en çok SJW kadar düzeltir. Bit doldurma, böyle iki kenar arasında en çok 10 bit bırakır; toleransın karşı uçlarındaki iki saatin bu sürede biriktirdiği fark SJW’yi aşmamalıdır (koşul II). Bir hata bayrağından sonra, son eşzamanlamadan sonraki 13. bit de doğru örneklenmelidir: biriken fark kısa olan faz diliminden küçük kalmalıdır (koşul I). 2 çarpanı, iki saatin zıt yönlerde sapabilmesindendir.',
    cn_orgLimits: 'İki koşul ideal kenarlar ve kararlı saatler içindir; hattaki çınlama, yavaş kenarlar ve saat titreşimi örnekleme payını ayrıca daraltır.',

    warn_cn_long: 'Yayılma süresi bit süresinin yarısından uzun (tprop = {tprop}, bit süresi {tbit}, oranı {share}): hat bu bit hızı için uzun (TI SPRAC35’in ölçütü). Faz dilimlerine az yer kalır ve izin verilen osilatör toleransı küçülür.',
    warn_cn_noExact: 'Bu saat bu bit hızını tam veremiyor: fsys / bit hızı = {ratio}; bu sayı, 8 … 25 arasındaki bir NBT ile 1 … {max} arasındaki bir ön bölücünün çarpımı değil. Seçilen yapılandırmanın hızı {actual} ({err}); bu hata osilatör toleransından düşülmüştür.',
    warn_cn_inexact: 'Bit hızını tam veren geçerli bir yapılandırma yok: hızı tam veren bit süreleri (NBT = {list}) burada geçersiz; nedenleri tablodaki satırlarında yazılı. Seçilen yapılandırmanın hızı {actual} ({err}); bu hata osilatör toleransından düşülmüştür.',
    warn_cn_spOff: 'Seçilen yapılandırma hedefteki {target} yerine {sp} noktasında örnekliyor: Phase_Seg2 = {ps} tq, max(IPT, 1) … 8 tq aralığının ucunda olduğundan örnekleme noktası hedefe daha fazla yaklaşamıyor.',
    warn_cn_ps1: 'Phase_Seg1 = 1 tq: bu yapılandırmada bit başına yalnızca tek örnek alınabilir; üç örnekli kip Phase_Seg1’in en az 2 tq olmasını ister (NXP AN1798).',
    warn_cn_tolHigh: 'Bu düğümün saat toleransı (±{tol}) bu yapılandırmanın izin verdiğinden (±{max}) büyük. Daha kararlı bir saat kaynağı, daha kısa bir hat ya da daha düşük bir bit hızı gerekir (Bosch).',
    err_cn_noClock: 'Geçerli bir yapılandırma yok: saat frekansı bit hızının 8 katından düşük ({f} < 8 × {rate} = {min}). Bir bit en az 8 zaman kuantumu sürer ve bir kuantum bir saat periyodundan kısa olamaz. Daha yüksek bir saat frekansı ya da daha düşük bir bit hızı gerekir.',
    err_cn_noBrp: 'Geçerli bir yapılandırma yok: ön bölücü yetmiyor. En uzun bit süresinde (25 tq) bile BRP = {x} gerekir; en büyük değer {max}. Daha düşük bir saat frekansı, daha yüksek bir bit hızı ya da ön bölücüsü daha geniş bir denetleyici gerekir.',
    err_cn_noRate: 'Geçerli bir yapılandırma yok: bu saat bu bit hızını yeterince yakın veremiyor. fsys / bit hızı = {ratio}; bu sayı, 8 … 25 arasındaki bir NBT ile bir ön bölücünün çarpımına yeterince yakın değil. En yakın hız {actual} ({err}; NBT = {nbt}, BRP = {brp}); bu hata, dilimlerin izin verdiği toleransın tamamını tüketiyor. fsys / bit hızı böyle bir çarpım olacak biçimde bir saat frekansı seçin (ör. bit hızının 8, 10, 16 ya da 20 katı).',
    err_cn_noProp: 'Geçerli bir yapılandırma yok: yayılma süresi bu bit hızı için fazla uzun. tprop = {tprop}, bit süresi {tbit} (oranı {share}). {limit} ve iki faz dilimine de yer kalmalıdır. Hattı kısaltın, bit hızını düşürün ya da gecikmesi daha kısa bir alıcı-verici kullanın.{alt}',
    err_cn_noSp: 'Hedef örnekleme noktası ({sp}) bu yayılma süresiyle hiçbir bit süresinde tutturulamıyor: ya Phase_Seg1’e kuantum kalmıyor ya da Prop_Seg + Phase_Seg1 16 tq’yu aşıyor. “En büyük osilatör toleransı” ölçütüyle geçerli bir yapılandırma var.{alt}',
    err_cn_positive: 'Saat frekansı ve bit hızı sıfırdan büyük olmalı.',
    err_cn_option: 'Geçersiz seçenek: bilgi işleme süresi 0, 1 ya da 2 tq; dilim sınırları ayrı alanlar ya da tek sayı (TSEG1); seçim ölçütü en büyük tolerans ya da hedef örnekleme noktası olabilir.',
    err_cn_brpmax: 'En büyük ön bölücü 1 ya da daha büyük bir tam sayı olmalı.',
    err_cn_delay: 'Hat uzunluğu, kablo gecikmesi ve düğüm gecikmesi negatif olamaz.',
    err_cn_sp: 'Hedef örnekleme noktası %0’dan büyük ve en çok %100 olmalı.',
    err_cn_tol: 'Tolerans %0 ya da daha büyük ve %100’den küçük olmalı.',
    err_cn_range: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor; girdileri kontrol edin.',

    cn_dgAria: 'Bir CAN biti, zaman kuantumlarına bölünmüş bir çubuk olarak: Sync_Seg, Prop_Seg, Phase_Seg1 ve Phase_Seg2 dilimleri, Phase_Seg1’in sonundaki örnekleme noktası, yeniden eşzamanlama sıçrama genişliği (SJW) ve çubuğun altında, aynı ölçekte, gereken yayılma süresi',
    cn_dgAriaNone: 'Geçerli yapılandırma yok: anma bit süresi bir çubuk olarak ve altında, aynı ölçekte, gereken yayılma süresi',
    cn_dgTitle: 'bir bitin dilimleri',
    cn_dgSp: 'örnekleme noktası {x}',
    cn_dgSpPlain: 'örnekleme noktası',
    cn_dgProp: 'gereken yayılma süresi {t} ≤ Prop_Seg {p}',
    cn_dgPropPlain: 'gereken yayılma süresi (Prop_Seg’e sığmalı)',
    cn_dgNone: 'geçerli yapılandırma yok',
    cn_dgBit: 'anma bit süresi {b}',
    cn_dgNoFit: 'gereken yayılma süresi {t}',
  },
  en: {
    cn_ex: 'Example',
    cn_exInfo: 'Picking an example fills the fields with its values; change any of them afterwards.',
    cn_exNone: 'Pick an example…',
    cn_exAn1: 'NXP AN1798, example 1: 8 MHz, 1 Mbit/s, 20 m',
    cn_exAn2: 'NXP AN1798, example 2: 8 MHz, 125 kbit/s, 50 m',
    cn_exBosch: 'Bosch, limiting case (Prop_Seg = 1 tq, phase segments of 4 tq, 1.58 %): 10 MHz, 125 kbit/s, 40 m',
    cn_exLong: '500 kbit/s over 100 m, 16 MHz (TSEG1 as one number)',
    cn_secClock: 'Clock and bit rate',
    cn_secNote: 'For classical CAN: the data phase of CAN FD (its second bit rate) is not calculated.',
    cn_f: 'Clock frequency (fsys)',
    cn_fInfo: 'The frequency of the clock that feeds the baud rate prescaler (BRP). Typically it is the oscillator frequency itself or half of it (Bosch); on a microcontroller it is the clock of the CAN module, which may have passed a PLL or a peripheral divider. See the datasheet of the controller.',
    cn_rate: 'Bit rate',
    cn_rateInfo: 'The nominal bit rate, the same for every node of the network. This tool is for classical CAN: the data phase of CAN FD (its second, higher bit rate) is not calculated.',
    cn_brpmax: 'Largest prescaler (BRPmax)',
    cn_brpmaxInfo: 'The largest value the prescaler (BRP) of the controller can take. It is 64 in the classic two-byte register layout; the smallest range the protocol asks for is 1 … 32 (Bosch). Controllers with a wider prescaler field take larger values (an 8-bit field up to 256, a 10-bit field up to 1024); see the datasheet.',
    cn_ipt: 'Information processing time (IPT)',
    cn_iptInfo: 'The time the controller needs after the sample point to work out the next bit it sends. Phase_Seg2 (phase buffer segment 2) cannot be shorter. It is 0 … 2 tq depending on the implementation (Bosch); NXP AN1798 gives 2 tq for its own controllers. If in doubt, take 2. AN1798 also names two older modules that need 3 tq in special cases (with a prescaler of 1; with three samples per bit); for such a controller pick a row of the table whose Phase_Seg2 is at least 3.',
    cn_seg: 'Segment limits',
    cn_segSep: 'Separate fields: Prop_Seg and Phase_Seg1 up to 8 tq each',
    cn_segSum: 'One number (TSEG1): Prop_Seg + Phase_Seg1 up to 16 tq',
    cn_segHint: 'For each segment, 1 … 8 tq is the smallest programmable range the protocol requires (Bosch, NXP AN1798). In the two-byte register layout the Bosch paper describes, Prop_Seg and Phase_Seg1 are written as one number (TSEG1); the controller knows only the sum, so the part set aside for propagation may be longer than 8 tq. See the register description of your controller.',
    cn_secBus: 'Bus and delays',
    cn_len: 'Bus length (L)',
    cn_lenInfo: 'The cable length between the two nodes that are furthest apart.',
    cn_tcab: 'Cable delay (tcable)',
    cn_tcabInfo: 'The propagation delay of the cable: the time the signal takes for one metre. 5 ns/m is two thirds of the speed of light: TI SPRAC35 assumes that speed for twisted-pair cable, and the examples of NXP AN1798 use 5 ns/m. If the datasheet of your cable says otherwise, enter that value.',
    cn_tnode: 'Node delay (tnode)',
    cn_tnodeHint: 'An example value; take yours from the transceiver datasheet and add isolator and controller delays.',
    cn_tnodeInfo: 'The delay of the transmit path plus the receive path of one node: from the controller output to the bus and from the bus to the controller input. 150 ns is an example value (the transceiver in the examples of NXP AN1798, at 85 °C). Take your own from the transceiver datasheet: the sum of the maximum transmit and receive delays. Add both directions of an isolator if there is one, and the input and output delay of the controller. If the nodes differ, enter the largest value.',
    cn_secPick: 'Choice of the segments',
    cn_mode: 'Criterion',
    cn_modeTol: 'Largest oscillator tolerance',
    cn_modeSp: 'Target sample point',
    cn_modeInfo: 'How the quanta of each bit time (8 … 25 tq) are shared out among the segments. “Largest oscillator tolerance”: every split inside the ranges is tried and the one that allows the largest tolerance is taken (Bosch: if more than one configuration is possible, take the one with the highest tolerance). “Target sample point”: Phase_Seg2 is chosen so that the sample point comes as close to the target as it goes; the remaining quanta are shared between Prop_Seg (propagation segment) and Phase_Seg1 (phase buffer segment 1), and of the bit times the one whose sample point is closest to the target is taken. With either criterion, configurations that give the bit rate exactly come first.',
    cn_sp: 'Sample point wanted',
    cn_spHint: 'Enter the sample point your network or higher-layer protocol specifies.',
    cn_secTol: 'Clock tolerance check',
    cn_tol: 'Clock tolerance of this node (±)',
    cn_tolInfo: 'The largest deviation of this node’s clock frequency from its nominal value: initial tolerance, temperature and ageing together. Crystals are specified in ppm, ceramic resonators and internal oscillators in percent; pick the unit next to the field (100 ppm = 0.01 %). Left empty, nothing is checked.',

    cn_hCfg: 'Configuration chosen',
    cn_hSp: 'Sample point',
    cn_hTol: 'Usable oscillator tolerance',
    cn_subSegs: 'Sync_Seg 1 · Prop_Seg {prop} · Phase_Seg1 {ps1} · Phase_Seg2 {ps2} · SJW {sjw} (tq)',
    cn_subTarget: 'target {x}',
    cn_subTol: '±{ppm} · for the clock of every node',

    cn_checks: 'Checks',
    cn_ckProp: 'The propagation time fits into Prop_Seg: tprop ≤ Prop_Seg · tq',
    cn_ckHalf: 'The propagation time is not more than half the bit time (the criterion of TI SPRAC35)',
    cn_ckExact: 'The bit rate is met exactly',
    cn_ckSample: 'Three samples per bit are possible: Phase_Seg1 ≥ 2 tq (NXP AN1798)',
    cn_ckTol: 'The clock tolerance of this node is not more than the usable tolerance',
    cn_margin: 'margin {x}',
    cn_noteNodes: 'The limit is for the clock of every node of the network: the network as a whole is limited by the node with the narrowest tolerance range (Bosch). Every node with another clock frequency is calculated on its own; the propagation time is taken once for the whole network, from the longest delays.',

    cn_rBrp: 'Prescaler (BRP)',
    cn_rTq: 'Time quantum (tq)',
    cn_rNbt: 'Bit time (NBT)',
    cn_rRate: 'Actual bit rate',
    cn_rErr: 'Bit rate error',
    cn_rSync: 'Sync_Seg (synchronisation segment)',
    cn_rProp: 'Prop_Seg (propagation segment)',
    cn_rPs1: 'Phase_Seg1 (phase buffer segment 1)',
    cn_rPs2: 'Phase_Seg2 (phase buffer segment 2)',
    cn_rSjw: 'SJW (resynchronisation jump width)',
    cn_rDf1: 'Tolerance allowed by condition I',
    cn_rDf2: 'Tolerance allowed by condition II',
    cn_rDf: 'Oscillator tolerance allowed (df)',
    cn_rWin: 'Time the tolerance has to hold over (condition I · condition II)',
    cn_blkProp: 'Propagation',
    cn_rTbus: 'One-way delay of the cable (L · tcable)',
    cn_rTbit: 'Nominal bit time (1 / bit rate)',
    cn_rPropSeg: 'Duration of Prop_Seg',
    cn_pShare: 'Propagation time as a share of the bit time',
    cn_blkReg: 'Register values (classic two-byte layout)',
    cn_rTseg: 'TSEG1 = Prop_Seg + Phase_Seg1 · TSEG2 = Phase_Seg2',
    cn_rBtr0: 'BTR0 = (SJW − 1) · 64 + (BRP − 1)',
    cn_rBtr1: 'BTR1 = (Phase_Seg2 − 1) · 16 + (Prop_Seg + Phase_Seg1 − 1)',
    cn_noteReg: 'These two bytes are the classic layout of the Bosch paper: every field stores its value minus one. Other controllers put the same numbers (BRP, TSEG1, TSEG2, SJW) into other registers and bit positions; some want Prop_Seg and Phase_Seg1 separately. Go by the register description in the datasheet of your controller.',
    cn_noteRegNone: 'BRP = {brp} is more than the 64 the classic two-byte layout holds: BTR0 and BTR1 are not given. Place the same numbers according to the register description of your controller.',
    cn_noteZero: 'The propagation time is taken as 0 (bus length and node delay are 0). No network is without delay; this result shows a theoretical limit only.',
    cn_noteCap: 'The oscillator tolerance is limited by the value the Bosch paper gives as the largest possible tolerance (1.58 %); conditions I and II alone give {x}.',
    cn_noteTseg1: 'Prop_Seg is longer than 8 tq here. The controller is not given the two segments separately but their sum: TSEG1 = Prop_Seg + Phase_Seg1 = {n} tq.',
    cn_noteSum: 'Segment limits taken as “one number (TSEG1)”. The table of ranges in the sources gives 1 … 8 tq for each segment; that Prop_Seg may be as long as 15 tq is what this tool reads from the two-byte register layout the Bosch paper describes (TSEG1 = 1 … 16 tq), not a range the sources tabulate. Check it against the register description of your controller.',
    cn_altCfg: 'NBT = {nbt}, BRP = {brp}, Prop_Seg {prop}, Phase_Seg1 {ps1}, Phase_Seg2 {ps2}, SJW {sjw} (tq)',
    cn_altOnly: 'On a controller that takes TSEG1 as one number a valid configuration exists: {cfg}; sample point {sp}, usable tolerance ±{tol}.',
    cn_altTol: 'On a controller that takes TSEG1 as one number the usable tolerance becomes ±{tol} (here ±{now}): {cfg}; sample point {sp}.',
    cn_altSp: 'On a controller that takes TSEG1 as one number the sample point comes closer to the target: {sp} (here {now}). The configuration: {cfg}; usable tolerance ±{tol}.',
    cn_altExact: 'On a controller that takes TSEG1 as one number a configuration gives the bit rate exactly: {cfg}; sample point {sp}, usable tolerance ±{tol}.',
    cn_altDo: 'If your controller programs Prop_Seg + Phase_Seg1 as one number (TSEG1), change “{field}”.',
    cn_altOpen: 'Open the same inputs with “one number (TSEG1)”',
    cn_noteSp: 'At every bit time the sample point is put as close to the target as it goes; Phase_Seg2 is a whole number of quanta, so the target is seldom met exactly.',

    cn_blkTable: 'Every bit time (NBT = 8 … 25)',
    cn_tTol: 'Usable tolerance',
    cn_tSeg: 'Prop / PS1 / PS2',
    cn_tSp: 'Sample point',
    cn_tErr: 'Rate error',
    cn_tagBest: 'chosen',
    cn_tagInexact: 'not exact',
    cn_tagInvalid: 'not valid',
    cn_tRankTol: 'Rows that give the bit rate exactly come first, because a rate offset is paid by every link of the network. Within either group the larger usable tolerance comes first, and on a tie the larger NBT. The shaded row tagged “{best}” is the result.',
    cn_tRankSp: 'Rows that give the bit rate exactly come first, because a rate offset is paid by every link of the network. Within either group the row whose sample point is closest to the target comes first, on a tie the larger usable tolerance, then the larger NBT. The shaded row tagged “{best}” is the result.',
    cn_tNote: 'Prop / PS1 / PS2: the length of Prop_Seg, Phase_Seg1 and Phase_Seg2 in tq. “{inexact}”: at that bit time the prescaler does not give the target rate exactly; the error has been subtracted from the tolerance. Rows tagged “{invalid}” follow at the end in the order of NBT, each with its reason.',
    cn_rBrpLow: 'clock too slow: the prescaler would have to be {x}, and 1 is the smallest',
    cn_rBrpHigh: 'the prescaler would have to be {x}, and {max} is the largest',
    cn_rRateOff: 'with BRP = {brp} the bit rate is {actual} ({err}): no tolerance is left',
    cn_rPropLong: 'BRP = {brp}, tq = {tq}: Prop_Seg would have to be {need} tq, and 8 is the longest',
    cn_rPropLongSum: 'BRP = {brp}, tq = {tq}: Prop_Seg would have to be {need} tq, and TSEG1 = 16 tq leaves 15 at most',
    cn_rRoom: 'BRP = {brp}, tq = {tq}: Prop_Seg needs {need} tq; no room is left for the phase segments',
    cn_rSpan: 'this sample point needs Prop_Seg + Phase_Seg1 = {n} tq, and 16 is the most',
    cn_limSep: 'Prop_Seg can be 8 tq at most',
    cn_limSum: 'Prop_Seg + Phase_Seg1 (TSEG1) can be 16 tq at most',

    cn_sTprop: 'Propagation time to be covered',
    cn_sTbit: 'Nominal bit time',
    cn_sQuanta: 'Propagation time in quanta',
    cn_sNeed: 'Shortest Prop_Seg',
    cn_stepNeed: '⌈ ⌉ rounds up; Prop_Seg is at least 1 tq.',
    cn_sSplitN: 'Segments (splits compared: {n})',
    cn_stepSplit: 'Every split of the NBT − 1 quanta that keeps the ranges and leaves Prop_Seg long enough is tried; the one with the largest df is taken. On a tie, in this order: the longest Prop_Seg, equal phase segments, the longer Phase_Seg2.',
    cn_stepCap: 'Limited by the value the Bosch paper gives as the largest possible tolerance (1.58 %).',
    cn_sX: 'Phase_Seg2 before rounding',
    cn_stepPs2: 'Rounded to the nearest whole number (a half goes up) and kept inside max(IPT, 1) … 8.',
    cn_sTseg1: 'Quanta before the sample point (without Sync_Seg)',
    cn_stepPropSp: 'Phase_Seg1 can be 8 tq at most, so what is above 8 goes to Prop_Seg.',
    cn_sTsegSum: 'The sum the controller is given',
    cn_stepTseg1: 'Prop_Seg is longer than 8 tq: the controller is given the sum TSEG1 = Prop_Seg + Phase_Seg1, not the two segments.',
    cn_sDf1: 'Condition I (the bit after an error flag)',
    cn_sDf2: 'Condition II (between two resynchronisations, 10 bits)',
    cn_sUse: 'Usable tolerance (rate error subtracted)',
    cn_wBrp: 'baud rate prescaler',
    cn_wNbt: 'time quanta in one bit',
    cn_wProp: 'Prop_Seg, the propagation segment (tq)',
    cn_wPs: 'Phase_Seg1 and Phase_Seg2, the phase buffer segments (tq)',
    cn_wSjw: 'resynchronisation jump width (tq)',
    cn_wDfMax: 'upper limit: 4/252, the value for Prop_Seg = 1 and Phase_Seg1 = Phase_Seg2 = SJW = 4 (NBT = 10); the Bosch paper gives it as 1.58 %, the largest possible tolerance',
    cn_wSp0: 'target sample point',
    cn_note: 'Not included: the data phase of CAN FD (its second bit rate and the transmitter delay compensation); ringing and edge quality on the bus (stubs, termination, number of nodes); jitter of a clock derived from a PLL: as NXP AN1798 points out, the tolerance has to hold over only 10 to 13 bit times, which matters for PLL clocks, whose relative accuracy is lower over short times; delays that differ from node to node (enter the largest); the extra input delay of 1 tq in three-sample mode (Bosch).',
    cn_orgBit: 'A CAN node counts the bit from its own clock: the clock is divided by BRP, one period of the divided clock is the time quantum (tq), and a bit lasts NBT quanta. They form four segments: Sync_Seg (the synchronisation segment, always 1 tq), where the edge is expected; Prop_Seg (the propagation segment), which covers the delays; and Phase_Seg1 and Phase_Seg2 (phase buffer segments 1 and 2) on either side of the sample point.',
    cn_orgProp: 'During arbitration and in the acknowledge (ACK) bit a transmitter has to see the bit of the node at the far end before its own sample point. That node receives the edge late by the propagation delay, and its answer comes back just as late: Prop_Seg covers the way there and the way back.',
    cn_orgTol: 'Nodes resynchronise only on edges from recessive to dominant, and correct at most SJW at a time. Bit stuffing leaves at most 10 bits between two such edges; what two clocks at opposite ends of the tolerance drift apart in that time must not exceed SJW (condition II). After an error flag the 13th bit after the last resynchronisation must still be sampled correctly: the drift has to stay below the shorter phase segment (condition I). The factor 2 is there because the two clocks can be off in opposite directions.',
    cn_orgLimits: 'Both conditions are for ideal edges and stable clocks; ringing on the bus, slow edges and clock jitter narrow the sampling margin further.',

    warn_cn_long: 'The propagation time is more than half the bit time (tprop = {tprop}, bit time {tbit}, {share} of it): the bus is long for this bit rate (the criterion of TI SPRAC35). Little room is left for the phase segments, and the oscillator tolerance they allow gets small.',
    warn_cn_noExact: 'This clock cannot make this bit rate exactly: fsys / bit rate = {ratio}, which is not the product of an NBT from 8 to 25 and a prescaler from 1 to {max}. The chosen configuration runs at {actual} ({err}); that error has been subtracted from the oscillator tolerance.',
    warn_cn_inexact: 'No valid configuration gives the bit rate exactly: the bit times that do (NBT = {list}) are not valid here; their rows in the table say why. The chosen configuration runs at {actual} ({err}); that error has been subtracted from the oscillator tolerance.',
    warn_cn_spOff: 'The chosen configuration samples at {sp}, not at the target of {target}: its Phase_Seg2 of {ps} tq is at the end of the range max(IPT, 1) … 8 tq, so the sample point cannot move closer to the target.',
    warn_cn_ps1: 'Phase_Seg1 = 1 tq: with this configuration only one sample per bit can be taken; three-sample mode needs a Phase_Seg1 of at least 2 tq (NXP AN1798).',
    warn_cn_tolHigh: 'The clock tolerance of this node (±{tol}) is more than this configuration allows (±{max}). It takes a more stable clock source, a shorter bus or a lower bit rate (Bosch).',
    err_cn_noClock: 'No valid configuration: the clock frequency is below 8 times the bit rate ({f} < 8 × {rate} = {min}). A bit lasts at least 8 time quanta, and a quantum cannot be shorter than one clock period. It takes a higher clock frequency or a lower bit rate.',
    err_cn_noBrp: 'No valid configuration: the prescaler does not reach. Even the longest bit time (25 tq) needs BRP = {x}; the largest value is {max}. It takes a lower clock frequency, a higher bit rate or a controller with a wider prescaler.',
    err_cn_noRate: 'No valid configuration: this clock cannot make this bit rate closely enough. fsys / bit rate = {ratio}, which is not close enough to the product of a prescaler and an NBT from 8 to 25. The nearest rate is {actual} ({err}; NBT = {nbt}, BRP = {brp}); that error uses up all the tolerance the segments allow. Choose a clock frequency for which fsys / bit rate is such a product (for example 8, 10, 16 or 20 times the bit rate).',
    err_cn_noProp: 'No valid configuration: the propagation time is too long for this bit rate. tprop = {tprop}, bit time {tbit} ({share} of it). {limit}, and both phase segments need room as well. Shorten the bus, lower the bit rate or use a transceiver with a shorter delay.{alt}',
    err_cn_noSp: 'The target sample point ({sp}) cannot be met at any bit time with this propagation time: either no quantum is left for Phase_Seg1, or Prop_Seg + Phase_Seg1 would exceed 16 tq. With the criterion “largest oscillator tolerance” there is a valid configuration.{alt}',
    err_cn_positive: 'The clock frequency and the bit rate must be greater than zero.',
    err_cn_option: 'Not an option: the information processing time is 0, 1 or 2 tq; the segment limits are separate fields or one number (TSEG1); the criterion is the largest tolerance or a target sample point.',
    err_cn_brpmax: 'The largest prescaler must be a whole number of 1 or more.',
    err_cn_delay: 'The bus length, the cable delay and the node delay cannot be negative.',
    err_cn_sp: 'The target sample point must be above 0 % and at most 100 %.',
    err_cn_tol: 'A tolerance must be 0 % or more and below 100 %.',
    err_cn_range: 'With these values the result leaves the number range; check the inputs.',

    cn_dgAria: 'One CAN bit as a bar divided into time quanta: the segments Sync_Seg, Prop_Seg, Phase_Seg1 and Phase_Seg2, the sample point at the end of Phase_Seg1, the resynchronisation jump width (SJW) and, under the bar and to the same scale, the propagation time to be covered',
    cn_dgAriaNone: 'No valid configuration: the nominal bit time as a bar and under it, to the same scale, the propagation time to be covered',
    cn_dgTitle: 'the segments of one bit',
    cn_dgSp: 'sample point {x}',
    cn_dgSpPlain: 'sample point',
    cn_dgProp: 'propagation time to be covered {t} ≤ Prop_Seg {p}',
    cn_dgPropPlain: 'propagation time to be covered (must fit into Prop_Seg)',
    cn_dgNone: 'no valid configuration',
    cn_dgBit: 'nominal bit time {b}',
    cn_dgNoFit: 'propagation time to be covered {t}',
  },
};

const F_MUL = { MHz: 1e6, kHz: 1e3, Hz: 1 };
const RATE_MUL = { kbps: 1e3, Mbps: 1e6, bps: 1 };
const TOL_MUL = { pct: 1e-2, ppm: 1e-6 };

// Display.
const minus = (s) => s.replace(/^-/, '−');
/** A whole number as it is, without separators. */
const int = (m) => (Number.isSafeInteger(m) ? String(m) : fmt(m, 6));
/** A time with an SI prefix. */
const time = (x, sig = 4) => si(x, 's', sig);
/** A bit rate in bit/s, kbit/s or Mbit/s. */
const rate = (x, sig = 6) => (Math.abs(x) >= 1e6 && Math.abs(x) < 1e12 ? `${fmt(x / 1e6, sig)} Mbit/s` : Math.abs(x) >= 1e3 && Math.abs(x) < 1e6 ? `${fmt(x / 1e3, sig)} kbit/s` : `${fmt(x, sig)} bit/s`);
/** A share in the current locale (1.49% / %1,49); a number too large to read as a share is written as it is. */
const percent = (x, opts) => (Math.abs(x) >= 1e7 ? `${minus(fmt(x * 100, 3))} %` : new Intl.NumberFormat(locale(), { style: 'percent', useGrouping: false, ...opts }).format(x).replace('-', '−'));
/** Share without a sign. */
const pctU = (x, sig = 4) => percent(x, { maximumSignificantDigits: sig });
/** Signed share (+1.59% / −%1,54). */
const pctS = (x, sig = 3) => percent(x, { signDisplay: 'exceptZero', maximumSignificantDigits: sig });
/** A tolerance in parts per million. */
const ppm = (x, sig = 5) => `${fmt(x * 1e6, sig)} ppm`;
/** A tolerance the reader gave: as a share, with ppm for a small one. */
const tolText = (x) => `${pctU(x)}${x > 0 && x < 1e-3 ? ` (${ppm(x)})` : ''}`;
/** A register byte in hexadecimal. */
const hex = (n) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`;

// ---------------------------------------------------------------------------
// Diagram: one bit as a bar of time quanta
// ---------------------------------------------------------------------------

const clamp = (x, lo, hi) => (x > hi ? hi : x >= lo ? x : lo);
/** A coordinate with one decimal, as the drawing kit writes it. */
const n1 = (x) => Math.round(x * 10) / 10;
/** Fill of the four segments, in their order in the bit. */
const SEG_CLASS = ['soft', 'diel', 'zone', 'cu faded'];
const SEG_NAME = ['Sync_Seg', 'Prop_Seg', 'Phase_Seg1', 'Phase_Seg2'];
/** Rough width of a label in the drawing (px), to keep it inside. */
const labelWidth = (s) => String(s).length * 6.4;

const W = 440;
const X0 = 24; // start of the bit
const X1 = 416; // end of the bit
const Y_BAR = 60;
const H_BAR = 26;

/**
 * The bar with its four segments. `seg` = quanta of Sync_Seg, Prop_Seg, Phase_Seg1 and Phase_Seg2,
 * `sjw` the jump width; `spLabel` and `sjwLabel` are the texts at the sample point and at the bracket.
 */
function bitBar(seg, sjw, spLabel, sjwLabel) {
  const nbt = seg.reduce((a, b) => a + b, 0);
  const qw = (X1 - X0) / nbt;
  const X = (q) => X0 + q * qw;
  let out = '';
  let at = 0;
  seg.forEach((n, i) => {
    out += rect(X(at), Y_BAR, n * qw, H_BAR, SEG_CLASS[i]);
    at += n;
  });
  // The quanta, and the outline of the bit.
  let ticks = '';
  for (let i = 1; i < nbt; i++) ticks += `M${n1(X(i))},${Y_BAR}V${Y_BAR + H_BAR}`;
  out += (ticks ? path(ticks, 'dimline') : '') + rect(X0, Y_BAR, X1 - X0, H_BAR, 'line');
  // The sample point, at the end of Phase_Seg1.
  const xs = X(seg[0] + seg[1] + seg[2]);
  const half = labelWidth(spLabel) / 2;
  out += path(`M${n1(xs)},34V${Y_BAR + H_BAR + 6}`, 'wave')
    + text(clamp(xs, 8 + half, W - 8 - half), 29, spLabel, { cls: 'val' });
  // The jump width, from the sample point into Phase_Seg2: a bracket with its label beside it.
  const xe = X(seg[0] + seg[1] + seg[2] + sjw);
  const right = xe + 6 + labelWidth(sjwLabel) <= W - 6;
  out += path(`M${n1(xs)},50H${n1(xe)}M${n1(xe)},45V55`, 'dimline')
    + text(right ? xe + 6 : xs - 6, 54, sjwLabel, { anchor: right ? 'start' : 'end' });
  return { out, X, qw };
}

/** The names of the segments with a swatch each, in two rows of two; `counts` adds their length in quanta. */
function legend(y, counts) {
  let out = '';
  SEG_NAME.forEach((name, i) => {
    const x = i % 2 ? 224 : X0;
    const yi = y + (i > 1 ? 16 : 0);
    out += rect(x, yi - 8, 10, 8, SEG_CLASS[i]) + rect(x, yi - 8, 10, 8, 'line')
      + text(x + 14, yi, counts ? `${name} ${counts[i]} tq` : name, { anchor: 'start' });
  });
  return out;
}

function diagram(v, u, r) {
  const title = text(8, 14, t('cn_dgTitle'), { cls: 'title', anchor: 'start' });
  const yProp = Y_BAR + H_BAR + 10; // the bar of the propagation time
  const b = r?.best;
  if (b) {
    const seg = [1, b.prop, b.ps1, b.ps2];
    const bar = bitBar(seg, b.sjw, t('cn_dgSp', { x: pctU(b.sp, 3) }), `SJW ${b.sjw} tq`);
    // Under Prop_Seg, to the same scale: the time it has to cover.
    const wProp = clamp(b.quanta, 0, b.prop) * bar.qw;
    const body = title
      + text(W - 8, 14, `BRP ${int(b.brp)} · NBT ${b.nbt} · tq ${time(b.tq, 3)}`, { cls: 'name', anchor: 'end' })
      + bar.out
      + path(`M${n1(bar.X(1))},${Y_BAR + H_BAR}V${yProp + 12}M${n1(bar.X(1 + b.prop))},${Y_BAR + H_BAR}V${yProp + 12}`, 'ext')
      + (wProp >= 0.5 ? rect(bar.X(1), yProp, wProp, 7, 'zone-ok') : '')
      + text(X0, yProp + 26, t('cn_dgProp', { t: time(r.tProp, 3), p: time(b.prop * b.tq, 3) }), { anchor: 'start' })
      + legend(yProp + 46, seg);
    return svg(W, yProp + 70, body, t('cn_dgAria'), { wide: true });
  }
  if (r) {
    // No configuration: the nominal bit time and the propagation time, to one scale.
    const span = Math.max(r.tBit, r.tProp);
    const wBit = Math.max((r.tBit / span) * (X1 - X0), 2);
    const wProp = (r.tProp / span) * (X1 - X0);
    const body = title
      + text(W - 8, 14, t('cn_dgNone'), { cls: 'badt', anchor: 'end' })
      + text(X0, Y_BAR - 8, t('cn_dgBit', { b: time(r.tBit, 3) }), { anchor: 'start' })
      + rect(X0, Y_BAR, wBit, H_BAR, 'soft')
      + (wProp >= 0.5 ? rect(X0, yProp, wProp, 7, r.none === 'prop' || r.none === 'sp' ? 'zone-bad' : 'zone') : '')
      + text(X0, yProp + 26, t('cn_dgNoFit', { t: time(r.tProp, 3) }), { anchor: 'start' });
    return svg(W, yProp + 36, body, t('cn_dgAriaNone'), { wide: true });
  }
  // Without a result: the structure of a bit, without numbers.
  const bar = bitBar([1, 3, 3, 3], 2, t('cn_dgSpPlain'), 'SJW');
  const body = title
    + bar.out
    + path(`M${n1(bar.X(1))},${Y_BAR + H_BAR}V${yProp + 12}M${n1(bar.X(4))},${Y_BAR + H_BAR}V${yProp + 12}`, 'ext')
    + rect(bar.X(1), yProp, 2.2 * bar.qw, 7, 'zone')
    + text(X0, yProp + 26, t('cn_dgPropPlain'), { anchor: 'start' })
    + legend(yProp + 46, null);
  return svg(W, yProp + 70, body, t('cn_dgAria'), { wide: true });
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

/** A share in percent as the steps write it: the number, then the sign of percent. */
const P = (x, sig = 4) => tx(`${minus(fmt(x * 100, sig))} %`);
/** The same with a plus sign for a positive value. */
const PS = (x, sig = 4) => tx(`${x > 0 ? '+' : ''}${minus(fmt(x * 100, sig))} %`);
const TM = (x, sig = 6) => tx(time(x, sig));
const RT = (x, sig = 7) => tx(rate(x, sig));
/** A whole number inside a formula. */
const I = (m) => (Number.isSafeInteger(m) ? String(m) : tx(fmt(m, 6)));
/**
 * A quotient that is rounded up next: a value the engine counts as a whole number is shown as that
 * number, any other with the decimals that tell it apart from one (4.0003 is not shown as 4 before ⌈ ⌉).
 */
function quot(q) {
  const up = roundUp(q);
  if (up !== Math.ceil(q) || Number.isInteger(q)) return tx(fmt(up, 15));
  for (let d = 4; d <= 15; d++) {
    const x = Number(q.toPrecision(d));
    if (!Number.isInteger(x)) return tx(fmt(x, d));
  }
  return tx(fmt(q, 4));
}
/** Digits of the bit rates in the steps: enough for their ratio to give the error that is shown. */
const rateDigits = (err) => (err === 0 ? 7 : Math.min(15, Math.max(7, Math.ceil(-Math.log10(Math.abs(err))) + 5)));

const REFS = [
  'F. Hartwich, A. Bassemir (Robert Bosch GmbH), “The Configuration of the CAN Bit Timing”, 6th International CAN Conference, 1999',
  'NXP (Freescale) AN1798, “CAN Bit Timing Requirements”',
  'TI SPRAC35, “Calculator for CAN Bit Timing Parameters”',
];

function cnSteps(r) {
  const b = r.best;
  const F = tx(si(r.fHz, 'Hz', 9));
  const T0 = RT(r.rate, 12); // the target as it was typed
  const TP = TM(r.tProp);
  const list = [
    { label: 'cn_sTprop', sym: 't_{prop} = 2 \\cdot (L \\cdot t_{cable} + t_{node})',
      num: `2 \\cdot (${tx(`${fmt(r.lenM, 9)} m`)} \\cdot ${tx(`${fmt(r.tCable * 1e9, 9)} ns/m`)} + ${TM(r.tNode, 9)})`, res: TP },
  ];
  const given = [
    ['L', 'cn_len', 'len'],
    ['t_{cable}', 'cn_tcab', 'tcab'],
    ['t_{node}', 'cn_tnode', 'tnode'],
    ['f_0', 'cn_rate', 'rate'],
  ];
  if (!b) {
    // No configuration to show: the propagation time against the bit time.
    list.push(
      { label: 'cn_sTbit', sym: 't_{bit} = \\frac{1}{f_0}', num: `\\frac{1}{${T0}}`, res: TM(r.tBit) },
      { label: 'cn_pShare', sym: '\\frac{t_{prop}}{t_{bit}}', num: `\\frac{${TP}}{${TM(r.tBit)}}`, res: P(r.propShare) },
    );
    return steps(list, { note: 'cn_note', refs: REFS, where: given });
  }
  const nd = rateDigits(b.err);
  const sp = r.mode === 'sp';
  list.push(
    { label: 'cn_rTq', sym: 't_q = \\frac{BRP}{f_{sys}}', num: `\\frac{${I(b.brp)}}{${F}}`, res: TM(b.tq) },
    { label: 'cn_sQuanta', sym: 'q = \\frac{t_{prop}}{t_q}', num: `\\frac{${TP}}{${TM(b.tq)}}`, res: quot(b.quanta) },
    { label: 'cn_sNeed', sym: 'Prop \\ge \\max(1, ⌈q⌉)', res: I(Math.max(1, b.need)), note: 'cn_stepNeed' },
    { label: 'cn_rRate', sym: 'f_{bit} = \\frac{f_{sys}}{BRP \\cdot NBT}', num: `\\frac{${F}}{${I(b.brp)} \\cdot ${I(b.nbt)}}`, res: RT(b.actual, nd) },
    !b.exact && { label: 'cn_rErr', sym: 'ε = \\frac{f_{bit}}{f_0} − 1', num: `\\frac{${RT(b.actual, nd)}}{${T0}} − 1`, res: PS(b.err) },
  );
  if (sp) {
    list.push(
      { label: 'cn_sX', sym: 'x = NBT \\cdot (1 − SP_0)', num: `${I(b.nbt)} \\cdot (1 − ${P(r.sp, 6)})`, res: tx(fmt(b.ps2Ideal, 6)) },
      { label: 'cn_rPs2', sym: 'PS_2', res: I(b.ps2), note: 'cn_stepPs2' },
      { label: 'cn_sTseg1', sym: 'TSEG1 = NBT − 1 − PS_2', num: `${I(b.nbt)} − 1 − ${I(b.ps2)}`, res: I(b.tseg1) },
      { label: 'cn_rProp', sym: 'Prop = \\max(1, ⌈q⌉, TSEG1 − 8)', num: `\\max(1, ${I(b.need)}, ${I(b.tseg1)} − ${SEG_MAX})`, res: I(b.prop), note: 'cn_stepPropSp' },
      // A Prop_Seg of more than 8 tq (segment limits "one number") reaches the controller only as a part of TSEG1.
      { label: 'cn_rPs1', sym: 'PS_1 = TSEG1 − Prop', num: `${I(b.tseg1)} − ${I(b.prop)}`, res: I(b.ps1), note: b.prop > SEG_MAX ? 'cn_stepTseg1' : undefined },
    );
  } else {
    list.push(
      { labelRaw: t('cn_sSplitN', { n: int(b.tried) }), sym: `Prop = ${I(b.prop)}, \\quad PS_1 = ${I(b.ps1)}, \\quad PS_2 = ${I(b.ps2)}`, note: 'cn_stepSplit' },
      b.prop > SEG_MAX && { label: 'cn_sTsegSum', sym: 'TSEG1 = Prop + PS_1', num: `${I(b.prop)} + ${I(b.ps1)}`, res: I(b.tseg1), note: 'cn_stepTseg1' },
    );
  }
  // The difference of two shares that lie close together needs more digits than either of them.
  const du = b.exact ? 4 : Math.min(15, 5 + Math.max(0, Math.ceil(Math.log10(b.df / b.usable))));
  list.push(
    { label: 'cn_rSjw', sym: 'SJW = \\min(4, PS_1, PS_2)', num: `\\min(4, ${I(b.ps1)}, ${I(b.ps2)})`, res: I(b.sjw) },
    { label: 'cn_sDf1', sym: 'df_I = \\frac{\\min(PS_1, PS_2)}{2 \\cdot (13 \\cdot NBT − PS_2)}',
      num: `\\frac{${I(Math.min(b.ps1, b.ps2))}}{2 \\cdot (13 \\cdot ${I(b.nbt)} − ${I(b.ps2)})}`, res: P(b.df1) },
    { label: 'cn_sDf2', sym: 'df_{II} = \\frac{SJW}{20 \\cdot NBT}', num: `\\frac{${I(b.sjw)}}{20 \\cdot ${I(b.nbt)}}`, res: P(b.df2) },
    // The two conditions with their own values, and the upper limit next to them; the note names it when it is what limits.
    { label: 'cn_rDf', sym: 'df = \\min(df_I, df_{II}, df_{max})', num: `\\min(${P(b.df1)}, ${P(b.df2)}, ${P(DF_MAX)})`, res: P(b.df), note: b.capped ? 'cn_stepCap' : undefined },
    !b.exact && { label: 'cn_sUse', sym: 'df − {|ε|}', num: `${P(b.df, du)} − ${P(Math.abs(b.err), du)}`, res: P(b.usable) },
    { label: 'cn_hSp', sym: 'SP = \\frac{1 + Prop + PS_1}{NBT}', num: `\\frac{1 + ${I(b.prop)} + ${I(b.ps1)}}{${I(b.nbt)}}`, res: P(b.sp) },
    r.reg && { labelRaw: 'BTR0', sym: 'BTR0 = (SJW − 1) \\cdot 64 + (BRP − 1)', num: `(${I(b.sjw)} − 1) \\cdot 64 + (${I(b.brp)} − 1)`, res: `${I(r.reg.btr0)} = ${tx(hex(r.reg.btr0))}` },
    r.reg && { labelRaw: 'BTR1', sym: 'BTR1 = (PS_2 − 1) \\cdot 16 + (Prop + PS_1 − 1)', num: `(${I(b.ps2)} − 1) \\cdot 16 + (${I(b.prop)} + ${I(b.ps1)} − 1)`, res: `${I(r.reg.btr1)} = ${tx(hex(r.reg.btr1))}` },
  );
  return steps(list, {
    note: 'cn_note',
    refs: REFS,
    where: [
      ...given.slice(0, 3),
      ['f_{sys}', 'cn_f', 'f'],
      !b.exact && given[3],
      ['BRP', 'cn_wBrp'],
      ['NBT', 'cn_wNbt'],
      ['Prop', 'cn_wProp'],
      ['PS_1, PS_2', 'cn_wPs'],
      ['SJW', 'cn_wSjw'],
      ['df_{max}', 'cn_wDfMax'],
      sp && ['SP_0', 'cn_wSp0', 'sp'],
      !b.exact && ['ε', 'cn_rErr'],
    ],
  });
}

/** Where the formulas come from: the quantum, the round trip, and the drift between two resynchronisations. */
const derivation = () => origin([
  'cn_orgBit',
  { tex: 't_q = \\frac{BRP}{f_{sys}}, NBT = 1 + Prop + PS_1 + PS_2' },
  'cn_orgProp',
  { tex: 't_{prop} = 2 \\cdot (L \\cdot t_{cable} + t_{node}) \\to Prop \\ge \\frac{t_{prop}}{t_q}' },
  'cn_orgTol',
  { tex: '2 \\cdot df \\cdot 10 \\cdot NBT \\le SJW \\to df \\le \\frac{SJW}{20 \\cdot NBT}' },
  { tex: '2 \\cdot df \\cdot (13 \\cdot NBT − PS_2) \\le \\min(PS_1, PS_2) \\to df \\le \\frac{\\min(PS_1, PS_2)}{2 \\cdot (13 \\cdot NBT − PS_2)}' },
  'cn_orgLimits',
]);

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const note = (key, vars) => `<p class="note">${esc(t(key, vars))}</p>`;

/** Why a bit time is of no use. */
function reason(r, x) {
  const at = { brp: int(x.brp), tq: time(x.tq, 3) };
  switch (x.reason) {
    case 'brpLow': return t('cn_rBrpLow', { x: fmt(x.ideal, 3) });
    case 'brpHigh': return t('cn_rBrpHigh', { x: fmt(x.ideal, 4), max: int(r.brpMax) });
    case 'prop': return t(r.seg === 'sum' ? 'cn_rPropLongSum' : 'cn_rPropLong', { ...at, need: int(x.need) });
    case 'room': return t('cn_rRoom', { ...at, need: int(Math.max(1, x.need)) });
    case 'span': return t('cn_rSpan', { n: int(x.tseg1) });
    default: return t('cn_rRateOff', { brp: int(x.brp), actual: rate(x.actual, 4), err: pctS(x.err) });
  }
}

/** Every bit time: the valid ones in their ranking, then the others with their reason. */
function configTable(r) {
  const left = ' style="text-align:left"';
  // The tolerance first: on a phone it is the column that must not scroll out of view.
  const heads = [t('cn_tTol'), 'BRP', 'tq', t('cn_tSeg'), 'SJW', t('cn_tSp'), t('cn_tErr')];
  const head = `<th scope="col"${left}>NBT</th>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}`;
  const tag = (key) => ` <span class="badge">${esc(t(key))}</span>`;
  const valid = r.ranked.map((x) => {
    const best = x === r.best;
    return `<tr${best ? ' class="on-row"' : ''}><th scope="row"${best ? ' style="font-weight:700;color:var(--text)"' : ''}>${x.nbt}</th>`
      + `<td>±${esc(pctU(x.usable))}${best ? tag('cn_tagBest') : ''}</td><td>${esc(int(x.brp))}</td><td>${esc(time(x.tq, 3))}</td>`
      + `<td>${x.prop} / ${x.ps1} / ${x.ps2}</td><td>${x.sjw}</td><td>${esc(pctU(x.sp, 3))}</td>`
      + `<td>${esc(pctS(x.err))}${x.exact ? '' : tag('cn_tagInexact')}</td></tr>`;
  }).join('');
  const others = r.rows.filter((x) => !x.valid).map((x) => `<tr><th scope="row">${x.nbt}</th>`
    + `<td colspan="${heads.length}" style="text-align:left;white-space:normal"><span class="badge">${esc(t('cn_tagInvalid'))}</span> ${esc(reason(r, x))}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="grid"><thead><tr>${head}</tr></thead><tbody>${valid}${others}</tbody></table></div>`;
}

const NONE = { clock: 'cn_noClock', brp: 'cn_noBrp', rate: 'cn_noRate', prop: 'cn_noProp', sp: 'cn_noSp' };
/** What puts the configuration with TSEG1 as one number ahead of the result (engine: altWhy). */
const ALT = { tol: 'cn_altTol', sp: 'cn_altSp', exact: 'cn_altExact' };

/**
 * A link to this page with the inputs as they are, but for `change`: the parameters the calculator keeps in
 * the address, so fields at their default are left out. So is the example: it only fills the other fields.
 */
function sameInputs(v, u, change) {
  const q = new URLSearchParams();
  for (const f of page.sections.flatMap((s) => s.fields)) {
    if (f.key === 'ex') continue;
    const val = change[f.key] ?? v[f.key];
    if (f.type !== 'number') {
      if (String(val) !== String(f.default)) q.set(f.key, String(val));
    } else if (Number.isFinite(val)) {
      const first = f.units?.[0]; // a field without units has none to keep
      const unit = u[f.key] ?? first;
      if (String(val) === String(f.default) && unit === first) continue;
      q.set(f.key, String(val));
      if (f.units?.length > 1) q.set(`${f.key}_u`, unit);
    }
  }
  const query = q.toString();
  return `#/${page.id}${query ? `?${query}` : ''}`;
}

function render(r, v, u) {
  if (!r.ok) return invalid(r.errors);
  const b = r.best;
  const sp = r.mode === 'sp';
  const prop = { tprop: time(r.tProp), tbit: time(r.tBit), share: pctU(r.propShare, 3) };
  const near = r.nearest;
  const warn = messages('warn', r.warnings, {
    cn_long: prop,
    cn_noExact: b && { ratio: fmt(r.fHz / r.rate, 7), max: int(r.brpMax), actual: rate(b.actual), err: pctS(b.err) },
    cn_inexact: b && { actual: rate(b.actual), err: pctS(b.err), list: r.rows.filter((x) => x.exact).map((x) => x.nbt).join(', ') },
    cn_spOff: r.spMiss && { sp: pctU(b.sp, 4), target: pctU(r.sp, 4), ps: String(b.ps2) },
    cn_tolHigh: b && r.tol !== null && { tol: tolText(r.tol), max: pctU(b.usable) },
  });
  // Under the table: how the rows are ranked (exact bit rates first, then the criterion of the mode), what the tags mean,
  // and, with TSEG1 as one number, that this limit is the tool's reading of the register layout.
  const table = block('cn_blkTable', configTable(r)
    + note(sp ? 'cn_tRankSp' : 'cn_tRankTol', { best: t('cn_tagBest') })
    + note('cn_tNote', { inexact: t('cn_tagInexact'), invalid: t('cn_tagInvalid') })
    + (sp ? note('cn_noteSp') : '')
    + (r.seg === 'sum' ? note('cn_noteSum') : ''));
  // With separate fields: the configuration a controller that is given TSEG1 as one number could use, and a link to it.
  const a = r.alt;
  const altVars = a && { cfg: t('cn_altCfg', { nbt: String(a.nbt), brp: int(a.brp), prop: String(a.prop), ps1: String(a.ps1), ps2: String(a.ps2), sjw: String(a.sjw) }), tol: pctU(a.usable) };
  const altDo = a && t('cn_altDo', { field: t('cn_seg') });
  const altLink = a && v ? `<a href="${esc(sameInputs(v, u, { seg: 'sum' }))}">${esc(t('cn_altOpen'))}</a>` : '';
  const propRows = [
    ['cn_rTbus', esc(time(r.tBus))],
    ['cn_sTprop', esc(time(r.tProp)), true],
    ['cn_rTbit', esc(time(r.tBit))],
    ['cn_pShare', esc(pctU(r.propShare, 3))],
  ];
  const zero = r.tProp === 0 ? note('cn_noteZero') : '';

  if (!b) {
    // Numbers that are valid, but no bit time that works: the reason, and every bit time with its own. One more sentence
    // when TSEG1 as one number would give a configuration.
    const only = a ? ` ${t('cn_altOnly', { ...altVars, sp: pctU(a.sp, 4) })} ${altDo}` : '';
    const why = messages('error', [NONE[r.none]], {
      cn_noClock: { f: si(r.fHz, 'Hz', 6), rate: rate(r.rate), min: si(8 * r.rate, 'Hz', 6) },
      cn_noBrp: { x: fmt(r.rows[r.rows.length - 1].ideal, 4), max: int(r.brpMax) },
      cn_noRate: near && { ratio: fmt(r.fHz / r.rate, 7), actual: rate(near.actual), err: pctS(near.err), nbt: String(near.nbt), brp: int(near.brp) },
      cn_noProp: { ...prop, limit: t(r.seg === 'sum' ? 'cn_limSum' : 'cn_limSep'), alt: only },
      cn_noSp: sp && { sp: pctU(r.sp, 3), alt: only },
    });
    return why + warn + (altLink ? `<p class="note">${altLink}</p>` : '') + cnSteps(r) + derivation() + block('cn_blkProp', rows(propRows) + zero) + table;
  }

  const head = heroes([
    ['cn_hCfg', `<span class="u">BRP</span> ${esc(int(b.brp))} · <span class="u">NBT</span> ${b.nbt}`, esc(t('cn_subSegs', { prop: String(b.prop), ps1: String(b.ps1), ps2: String(b.ps2), sjw: String(b.sjw) }))],
    ['cn_hSp', esc(pctU(b.sp, 4)), esc([`${1 + b.prop + b.ps1} / ${b.nbt} tq`, sp && t('cn_subTarget', { x: pctU(r.sp, 4) })].filter(Boolean).join(' · '))],
    ['cn_hTol', esc(`±${pctU(b.usable)}`), esc(t('cn_subTol', { ppm: ppm(b.usable) }))],
  ]);

  const tSeg = b.prop * b.tq; // what Prop_Seg lasts
  const spare = tSeg - r.tProp > 1e-9 * tSeg ? tSeg - r.tProp : 0; // and what the propagation time leaves of it
  // The first check holds for every result; the next three caution, they never fail; the last one is the reader's own clock.
  const list = block('cn_checks', checks([
    [true, esc(t('cn_ckProp')), esc(`${time(r.tProp)} ≤ ${b.prop} · ${time(b.tq)} = ${time(tSeg)} · ${t('cn_margin', { x: time(spare, 3) })}`)],
    [r.long ? 'warn' : true, esc(t('cn_ckHalf')), esc(`${time(r.tProp)} ${r.long ? '>' : '≤'} ${time(r.tBit)} / 2 = ${time(r.tBit / 2)}`)],
    [b.exact ? true : 'warn', esc(t('cn_ckExact')), esc(b.exact ? rate(b.actual) : `${rate(b.actual)} ≠ ${rate(r.rate, 9)} · ${pctS(b.err)}`)],
    [b.ps1 >= 2 ? true : 'warn', esc(t('cn_ckSample')), esc(`Phase_Seg1 = ${b.ps1} tq`)],
    r.tol !== null && [r.tolOk, esc(t('cn_ckTol')), esc(`±${tolText(r.tol)} ${r.tolOk ? '≤' : '>'} ±${pctU(b.usable)}`)],
  ]) + note('cn_noteNodes')
    // What TSEG1 as one number would change: by the rule of the ranking that puts that configuration ahead.
    + (a ? `<p class="note">${esc(`${t(ALT[r.altWhy], { ...altVars, sp: pctU(a.sp, 4), now: r.altWhy === 'sp' ? pctU(b.sp, 4) : pctU(b.usable) })} ${altDo}`)}${altLink ? ` ${altLink}` : ''}</p>` : ''));

  const tq = (n) => `${n} tq = ${time(n * b.tq)}`;
  const results = block('results', rows([
    ['cn_rBrp', esc(int(b.brp)), true],
    ['cn_rTq', esc(time(b.tq))],
    ['cn_rNbt', esc(tq(b.nbt)), true],
    ['cn_rRate', esc(b.exact ? rate(b.actual) : `${rate(b.actual)} · ${t('cn_subTarget', { x: rate(r.rate, 9) })}`)],
    !b.exact && ['cn_rErr', esc(`${pctS(b.err, 4)} (${b.err < 0 ? '−' : '+'}${ppm(Math.abs(b.err), 4)})`)],
    ['cn_rSync', esc(tq(1))],
    ['cn_rProp', esc(tq(b.prop)), true],
    ['cn_rPs1', esc(tq(b.ps1)), true],
    ['cn_rPs2', esc(tq(b.ps2)), true],
    ['cn_rSjw', esc(tq(b.sjw)), true],
    ['cn_hSp', esc(`${pctU(b.sp, 4)} (${1 + b.prop + b.ps1} / ${b.nbt} tq = ${time((1 + b.prop + b.ps1) * b.tq)})${sp ? ` · ${t('cn_subTarget', { x: pctU(r.sp, 4) })}` : ''}`), true],
    ['cn_rDf1', esc(pctU(b.df1))],
    ['cn_rDf2', esc(pctU(b.df2))],
    ['cn_rDf', esc(`±${pctU(b.df)}`)],
    ['cn_hTol', esc(`±${pctU(b.usable)} (±${ppm(b.usable)})`), true],
    ['cn_rWin', esc(`${time(b.win1)} · ${time(b.win2)}`)],
  ])
    // The two conditions keep their own values in the rows above; when the upper limit is what limits, it is said here.
    + (b.capped ? note('cn_noteCap', { x: pctU(Math.min(b.df1, b.df2)) }) : '')
    // A Prop_Seg of more than 8 tq exists for the controller only as a part of TSEG1.
    + (b.prop > SEG_MAX ? note('cn_noteTseg1', { n: String(b.tseg1) }) : ''));

  const propagation = block('cn_blkProp', rows([
    ...propRows,
    ['cn_rPropSeg', esc(`${tq(b.prop)} · ${t('cn_margin', { x: time(spare, 3) })}`)],
  ]) + zero);

  const registers = block('cn_blkReg', r.reg
    ? rows([
      ['cn_rTseg', esc(`${b.tseg1} · ${b.ps2}`)],
      ['cn_rBtr0', esc(`${r.reg.btr0} (${hex(r.reg.btr0)})`), true],
      ['cn_rBtr1', esc(`${r.reg.btr1} (${hex(r.reg.btr1)})`), true],
    ]) + note('cn_noteReg')
    : rows([['cn_rTseg', esc(`${b.tseg1} · ${b.ps2}`)]]) + note('cn_noteRegNone', { brp: int(b.brp) }));

  return head + warn + list + cnSteps(r) + derivation() + results + propagation + registers + table;
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

// Examples: every field the calculation uses is set, so an example does not depend on what was entered before.
const REST = { tcab: 5, tnode: 150, brpmax: 64, ipt: '2', seg: 'sep', mode: 'tol', sp: 80, tol: '' };
const EXAMPLES = {
  // NXP AN1798, example 1: prescaler 1, 8 tq; PROP_SEG 4, PHASE_SEG1 1, PHASE_SEG2 2, RJW 1; 0.49 %.
  an1: { f: 8, f_u: 'MHz', rate: 1, rate_u: 'Mbps', len: 20, ...REST },
  // NXP AN1798, example 2: prescaler 8, 8 tq; PROP_SEG 1, PHASE_SEG1 3, PHASE_SEG2 3, RJW 3; 1.485 %.
  an2: { f: 8, f_u: 'MHz', rate: 125, rate_u: 'kbps', len: 50, ...REST },
  // Bosch, section 4: Prop_Seg = 1 and Phase_Seg1 = Phase_Seg2 = SJW = 4 (10 tq), 1.58 %; the paper names 125 kbit/s
  // and a bus of 40 m for it. 10 MHz gives the 800 ns quantum; with 5 ns/m and 150 ns the propagation time is 700 ns.
  bosch: { f: 10, f_u: 'MHz', rate: 125, rate_u: 'kbps', len: 40, ...REST },
  // A length and rate pair that needs more than 8 quanta for the propagation: 2 · (500 ns + 150 ns) = 1300 ns are 10.4 quanta
  // of 125 ns. With TSEG1 as one number: 16 tq, Prop_Seg 11, Phase_Seg1 2, Phase_Seg2 2, SJW 2; 0.485 %.
  long: { f: 16, f_u: 'MHz', rate: 500, rate_u: 'kbps', len: 100, ...REST, seg: 'sum' },
};

const page = {
  id: 'canbit',
  strings,
  // Parameter plot (ui/sweep.js): results that can be drawn against one input.
  plot: {
    x: ['len', 'rate', 'f', 'tnode', 'tcab', 'sp'],
    y: [
      { key: 'tol', label: 'cn_hTol', unit: '%', get: (r) => r.best?.usable * 100 },
      { key: 'sp', label: 'cn_hSp', unit: '%', get: (r) => r.best?.sp * 100 },
      { key: 'nbt', label: 'cn_rNbt', unit: 'tq', get: (r) => r.best?.nbt },
      { key: 'brp', label: 'cn_rBrp', unit: '', get: (r) => r.best?.brp },
      { key: 'tq', label: 'cn_rTq', unit: 's', get: (r) => r.best?.tq },
      { key: 'tprop', label: 'cn_sTprop', unit: 's', get: (r) => r.tProp },
      { key: 'share', label: 'cn_pShare', unit: '%', get: (r) => r.propShare * 100 },
    ],
  },
  diagram,
  render,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'ex', type: 'select', label: 'cn_ex', default: 'none', info: 'cn_exInfo',
          options: [
            { value: 'none', label: 'cn_exNone' },
            { value: 'an1', label: 'cn_exAn1', set: EXAMPLES.an1 },
            { value: 'an2', label: 'cn_exAn2', set: EXAMPLES.an2 },
            { value: 'bosch', label: 'cn_exBosch', set: EXAMPLES.bosch },
            { value: 'long', label: 'cn_exLong', set: EXAMPLES.long },
          ] },
      ],
    },
    {
      title: 'cn_secClock',
      // Said in the form itself, where it is read before a bit rate is typed.
      note: 'cn_secNote',
      fields: [
        { key: 'f', type: 'number', label: 'cn_f', default: 8, units: ['MHz', 'kHz', 'Hz'], info: 'cn_fInfo',
          presets: [8, 16, 20, 40].map((x) => ({ label: `${x} MHz`, value: x, unit: 'MHz' })) },
        { key: 'rate', type: 'number', label: 'cn_rate', default: 125, units: ['kbps', 'Mbps', 'bps'], info: 'cn_rateInfo',
          presets: [...[10, 20, 50, 125, 250, 500].map((x) => ({ label: `${x} kbit/s`, value: x, unit: 'kbps' })), { label: '1 Mbit/s', value: 1, unit: 'Mbps' }] },
        { key: 'brpmax', type: 'number', label: 'cn_brpmax', default: 64, integer: true, min: 1, info: 'cn_brpmaxInfo',
          presets: [32, 64, 256, 1024].map((x) => ({ label: String(x), value: x })) },
        { key: 'ipt', type: 'choice', label: 'cn_ipt', default: '2', info: 'cn_iptInfo',
          options: IPT_VALUES.map((n) => ({ value: String(n), label: `${n} tq`, raw: true })) },
        { key: 'seg', type: 'select', label: 'cn_seg', default: 'sep', hint: 'cn_segHint',
          options: [{ value: 'sep', label: 'cn_segSep' }, { value: 'sum', label: 'cn_segSum' }] },
      ],
    },
    {
      title: 'cn_secBus',
      fields: [
        { key: 'len', type: 'number', label: 'cn_len', default: 50, units: ['m'], valid: 'nonneg', info: 'cn_lenInfo' },
        { key: 'tcab', type: 'number', label: 'cn_tcab', default: 5, units: ['ns/m'], valid: 'nonneg', info: 'cn_tcabInfo' },
        { key: 'tnode', type: 'number', label: 'cn_tnode', default: 150, units: ['ns'], valid: 'nonneg', hint: 'cn_tnodeHint', info: 'cn_tnodeInfo' },
      ],
    },
    {
      title: 'cn_secPick',
      fields: [
        { key: 'mode', type: 'choice', label: 'cn_mode', default: 'tol', info: 'cn_modeInfo',
          options: [{ value: 'tol', label: 'cn_modeTol' }, { value: 'sp', label: 'cn_modeSp' }] },
        { key: 'sp', type: 'number', label: 'cn_sp', default: 80, units: ['pct'], max: 100, hint: 'cn_spHint', show: (v) => v.mode === 'sp' },
      ],
    },
    {
      title: 'cn_secTol',
      optional: true,
      fields: [
        { key: 'tol', type: 'number', label: 'cn_tol', default: '', optional: true, valid: 'nonneg', units: ['pct', 'ppm'], info: 'cn_tolInfo',
          // Getter: the label follows the current language when the form renders (±0,5 %).
          presets: [[50, 'ppm'], [100, 'ppm'], [0.5, 'pct'], [1, 'pct']].map(([value, unit]) => ({ get label() { return `±${fmt(value)} ${unit === 'pct' ? '%' : unit}`; }, value, unit })) },
      ],
    },
  ],

  compute(v, u) {
    // The unit factor can leave rounding noise in the product (33.3 MHz → 33299999.999999996 Hz): twelve digits are kept.
    const tidy = (x) => (Number.isFinite(x) ? Number(x.toPrecision(12)) : x);
    return canbit({
      fHz: tidy(v.f * (F_MUL[u.f] ?? NaN)),
      rate: tidy(v.rate * (RATE_MUL[u.rate] ?? NaN)),
      lenM: v.len,
      tCable: tidy(v.tcab * 1e-9),
      tNode: tidy(v.tnode * 1e-9),
      ipt: Number(v.ipt),
      brpMax: v.brpmax,
      seg: v.seg,
      mode: v.mode,
      // The target belongs to its mode; an optional field left empty is not passed on.
      sp: v.mode === 'sp' ? tidy(v.sp / 100) : undefined,
      tol: Number.isFinite(v.tol) ? tidy(v.tol * (TOL_MUL[u.tol] ?? NaN)) : undefined,
    });
  },
};

export default page;
