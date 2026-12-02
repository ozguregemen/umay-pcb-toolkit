import { hysteresis, cornerOf, MODES, DEFAULT_SERIES, RPU_SHARE, RF_HIGH_OHM } from '../engine/hysteresis.js';
import { TOLERANCE } from '../engine/eseries.js';
import { heroes, rows, block, steps, origin, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, si, siHtml, esc } from '../ui/format.js';
import { t, locale } from '../i18n.js';
import { svg, text, path, poly, wire, node, ground, terminal, twoTerm, opamp, axes, block as icBlock } from '../ui/svg.js';

const strings = {
  tr: {
    hy_mode: 'Devre',
    hy_mInv: 'Eviren karşılaştırıcı',
    hy_mNoninv: 'Evirmeyen karşılaştırıcı',
    hy_mUvlo: 'UVLO bölücüsü',
    hy_modeInfo: 'Eviren: sinyal − girişe gelir; giriş üst eşiği aşınca çıkış düşüğe geçer. Evirmeyen: sinyal R1 üzerinden + girişe gelir; giriş yükselen eşiği aşınca çıkış yükseğe geçer. UVLO bölücüsü: beslemeden bir EN ya da UVLO pinine giden bölücü; düşük gerilim kilitleme (UVLO) için açılma ve kapanma gerilimini belirler.',
    hy_solve: 'Hesaplanacak değer',
    hy_sDesign: 'Dirençler',
    hy_sAnalyze: 'Eşikler',
    hy_solveInfo: 'Dirençler: istenen eşikler ve sizin seçtiğiniz bir direnç için öteki dirençler hesaplanır (eviren devrede R2, evirmeyen devrede Rf ya da R1, sabit eşikli UVLO pininde R2 seçilir), en yakın standart değere yuvarlanır ve eşikler bu değerlerle yeniden hesaplanır. Eşikler: eldeki dirençlerle oluşan eşikler hesaplanır.',
    hy_ex: 'Örnek',
    hy_exInfo: 'Bir örnek seçildiğinde ilgili alanlar kaynak belgedeki değerlerle doldurulur; sonra istediğiniz alanı değiştirebilirsiniz.',
    hy_exNone: 'Örnek seçin…',
    hy_exTidu: 'TI TIDU020A: eviren, push-pull, 5 V; eşikler 2,3 V ve 2,7 V',
    hy_exSnoa: 'TI SNOA997A: eviren, açık dren, 3 V; eşikler 2,2 V ve 2,5 V',
    hy_exSboa: 'TI SBOA313A: evirmeyen, açık dren, 3 V; eşikler 1,3 V ve 1,7 V',
    hy_exTps: 'TI TPS54360: UVLO, açılma 8 V, kapanma 6,25 V',
    hy_exTpsA: 'TI TPS54360: 523 kΩ ve 84,5 kΩ ile açılma ve kapanma gerilimi',
    hy_secOut: 'Karşılaştırıcı çıkışı',
    hy_out: 'Çıkış tipi',
    hy_oPp: 'Push-pull',
    hy_oOd: 'Açık dren',
    hy_outInfo: 'Push-pull: çıkış hem yüksek hem düşük seviyeyi kendisi sürer. Açık dren (ya da açık kolektör): çıkış yalnızca düşüğe çeker; yüksek seviyeyi çekme (pull-up) direnci verir. Çıkış yüksekken geri besleme yolu bu yüzden Rf + Rpu olur ve Vpu’ya gider.',
    hy_voh: 'Yüksek çıkış seviyesi (VOH)',
    hy_vohInfo: 'Çıkışın yüksek durumdaki gerilimi. Raydan raya çıkışlarda beslemeye yakındır; yük altında düşer. Veri sayfasındaki VOH değerini kullanın.',
    hy_vpu: 'Çekme (pull-up) gerilimi (Vpu)',
    hy_rpu: 'Çekme (pull-up) direnci (Rpu)',
    hy_rpuInfo: 'Çıkışı Vpu’ya bağlayan direnç. Geri besleme direncine göre küçük seçilir; büyüdükçe eşikleri kaydırır.',
    hy_vol: 'Düşük çıkış seviyesi (VOL)',
    hy_volInfo: 'Çıkışın düşük durumdaki gerilimi; çoğu hesapta 0 V alınır. Çıkışın çektiği akımla birlikte biraz yükselir.',
    hy_secTh: 'Referans ve eşikler',
    hy_vref: 'Referans gerilimi (Vref)',
    hy_vrefInfo: 'R1’in bağlandığı gerilim: çoğu devrede besleme gerilimi (VCC) ya da ayrı bir referans.',
    hy_ref: 'Giriş ağı',
    hy_rFree: 'R2 yok',
    hy_rFixed: 'R2 var',
    hy_refInfo: 'R2 yok: sinyal R1 üzerinden + girişe gelir (TI SBOA313A devresi). Tasarımda Rf seçilir; R1 ve − girişe verilmesi gereken referans gerilimi hesaplanır. R2 var: + giriş ile toprak arasında bir direnç daha vardır ve referans sabittir (iç referanslı karşılaştırıcı ya da gerilim gözetleyici, yani reset entegresi). Tasarımda R1 seçilir; R2 ve Rf hesaplanır.',
    hy_vth: 'Referans gerilimi (Vth)',
    hy_vthInfo: '− girişteki referans gerilimi; iç referanslı parçalarda veri sayfasındaki eşik gerilimi.',
    hy_fVhInv: 'Üst eşik VH (giriş yükselirken çıkış düşer)',
    hy_fVlInv: 'Alt eşik VL (giriş düşerken çıkış yükselir)',
    hy_fVhNon: 'Yükselen eşik VH (çıkış yükselir)',
    hy_fVlNon: 'Düşen eşik VL (çıkış düşer)',
    hy_secPin: 'EN / UVLO pini',
    hy_ut: 'Pin tipi',
    hy_uFixed: 'Sabit eşikli',
    hy_uIhys: 'Histerezis akımlı',
    hy_utInfo: 'Sabit eşikli: pinin kendi yükselen ve düşen eşiği vardır; bölücü ikisini aynı oranda ölçekler. Histerezis akımlı: pin, eşiğinin üstündeyken dışarıya ek bir akım verir (TI TPS54360 ailesindeki düzen); histerezisi R1 belirler.',
    hy_venr: 'Pinin yükselen eşiği (VEN,r)',
    hy_venf: 'Pinin düşen eşiği (VEN,f)',
    hy_venfInfo: 'Pinin kendi histerezisi yoksa yükselen eşikle aynı değeri girin.',
    hy_ven: 'Pin eşiği (VEN)',
    hy_i1: 'Pinin çekme (pull-up) akımı (I1)',
    hy_i1Info: 'Pinden her zaman dışarı akan akım. Yoksa 0 girin.',
    hy_ihys: 'Histerezis akımı (IHYS)',
    hy_ihysInfo: 'Pin eşiğinin üstündeyken pinden dışarı akan ek akım.',
    hy_fVStart: 'Açılma gerilimi Vstart (yükselen)',
    hy_fVStop: 'Kapanma gerilimi Vstop (düşen)',
    hy_vinmax: 'En yüksek giriş gerilimi (Vin,max)',
    hy_vinmaxInfo: 'İsteğe bağlı. Girilirse bu giriş geriliminde pinde oluşan gerilim hesaplanır.',
    hy_vpinmax: 'Pinin mutlak en yüksek gerilimi',
    hy_vpinmaxInfo: 'İsteğe bağlı: veri sayfasındaki mutlak en yüksek değer. Girilirse en yüksek giriş gerilimindeki pin gerilimi bununla karşılaştırılır.',
    hy_secR: 'Dirençler',
    hy_r1Inv: 'R1 (Vref → + giriş)',
    hy_r1Non: 'R1 (sinyal → + giriş)',
    hy_r1Uv: 'R1 (VIN → pin)',
    hy_r2Node: 'R2 (+ giriş → GND)',
    hy_r2Uv: 'R2 (pin → GND)',
    hy_rfLbl: 'Geri besleme direnci Rf (çıkış → + giriş)',
    hy_ser: 'E-serisi',
    hy_serInfo: 'Hesaplanan dirençler bu serinin en yakın standart değerine yuvarlanır.',
    hy_secTol: 'Tolerans',
    hy_tolr: 'Direnç toleransı',
    hy_tolrInfo: 'Her direnç birbirinden bağımsız olarak bu kadar sapabilir (açık dren çıkışta Rpu da). Boş bırakılırsa hesaba katılmaz.',
    hy_tolvRef: 'Referans geriliminin toleransı',
    hy_tolvPin: 'Pin eşiğinin toleransı',
    hy_tolvInfo: 'Eviren devrede Vref’in, evirmeyen devrede Vth’nin, UVLO bölücüsünde pin eşiğinin toleransı. Boş bırakılırsa hesaba katılmaz.',
    hy_toli: 'Pin akımlarının toleransı',
    hy_toliInfo: 'I1 ve IHYS birbirinden bağımsız olarak bu kadar sapabilir. Veri sayfasındaki iki aralıktan büyük olanını girin. Örnek: TPS54360’ta histerezis akımı 2,2 / 3,4 / 4,5 µA (en az / tipik / en çok). Boş bırakılırsa akımlar tipik değerlerinde alınır.',

    hy_vhInv: 'Üst eşik VH',
    hy_vlInv: 'Alt eşik VL',
    hy_vhNon: 'Yükselen eşik VH',
    hy_vlNon: 'Düşen eşik VL',
    hy_vStart: 'Açılma gerilimi Vstart',
    hy_vStop: 'Kapanma gerilimi Vstop',
    hy_hys: 'Histerezis VH − VL',
    hy_hysUv: 'Histerezis Vstart − Vstop',
    hy_centre: 'Eşiklerin ortası',
    hy_noFb: 'Geri beslemesiz eşik',
    hy_iDiv: 'Bölücü akımı',
    hy_iDivUv: 'Açılma anında beslemeden çekilen bölücü akımı',
    hy_share: 'Rpu / Rf',
    hy_vPin: 'En yüksek giriş geriliminde pin gerilimi',
    hy_hR1: 'R1',
    hy_hR2: 'R2',
    hy_hRf: 'Geri besleme direnci Rf',
    hy_hVth: 'Referans gerilimi Vth',
    hy_subStd: '{es} · tam değer {x}',
    hy_subVth: 'gereken referans',
    hy_subDev: 'hedef {x} · sapma {d}',
    hy_subStop: 'pin eşiklerinden gelir',
    hy_subTol: 'en kötü durum {min} … {max}',
    hy_blkStd: 'Standart değerlerle ({es})',
    hy_blkExact: 'Tam değerler',
    hy_blkTol: 'En kötü durum',
    hy_checks: 'Kontroller',
    hy_tagChosen: 'seçilen',
    hy_tagStd: 'standart değer',
    hy_tagCalc: 'hesaplanan',
    hy_target: 'hedef',
    hy_dev: 'sapma',
    hy_tolCorners: 'Toleranslar',
    hy_tolSet: 'dirençler {r}, {name} {v}',
    hy_tolSetI: 'dirençler {r}, {name} {v}, pin akımları {i}',
    hy_none: 'yok',
    hy_withStd: 'standart değerlerle',
    hy_min: 'en küçük',
    hy_max: 'en büyük',
    hy_ckRpu: 'Çekme direncinin geri besleme direncine oranı Rpu / Rf (ipucu)',
    hy_ckRf: 'Geri besleme direnci Rf (ipucu)',
    hy_ckNoLimit: 'mutlak en yüksek değer girilmedi',
    hy_at: '{vin} girişte',

    hy_sD: 'Yardımcı terim D',
    hy_sRf0: 'Çekme direnci olmasaydı gereken Rf (Rf0)',
    hy_sK: 'Katsayı k',
    hy_sM: 'Katsayı m',
    hy_sRho: 'Yol oranı ρ',
    hy_sB: 'Yardımcı terim b',
    hy_sX: 'Oran x = R1 / Rf',
    hy_sRf: 'Geri besleme direnci Rf (tam değer)',
    hy_sR1: 'R1 (tam değer)',
    hy_sR2: 'R2 (tam değer)',
    hy_sVth: 'Gereken referans gerilimi Vth',
    hy_sStd: 'En yakın standart değerler',
    hy_stepStd: 'Hesaplanan dirençler seçilen serinin en yakın standart değerine yuvarlanır; seçtiğiniz direnç girildiği gibi kalır. Aşağıdaki eşikler bu değerlerle hesaplanır: gerçekte elde edeceğiniz değerler bunlardır.',
    hy_stepRoot: 'İkinci derece denklemin büyük kökü: Rpu sıfıra giderken push-pull çözümüne dönüşen kök budur.',
    hy_stepRootLow: 'İkinci derece denklemin küçük kökü: büyük kökle dirençlerden biri için pozitif bir değer çıkmıyor.',
    hy_stepVth: 'Referans gerilimi hesaplanan değerinde bırakılır; onu üreten bölücü ya da referans bu hesabın dışındadır.',
    hy_stepStop: 'Kapanma gerilimi ayrıca seçilemez: açılma geriliminin VEN,f / VEN,r katıdır.',
    hy_noteCmp: 'Türetme: + giriş düğümünde Kirchhoff’un akım yasası, çıkışın iki durumu için ayrı ayrı yazılır. Varsayımlar: karşılaştırıcı idealdir; giriş kayma (offset) gerilimi, parçanın kendi iç histerezisi ve giriş akımı hesaba katılmaz; çıkış seviyeleri girdiğiniz değerlerdedir. Giriş akımı ve kart üzerindeki kaçaklar, dirençler büyüdükçe eşikleri daha çok kaydırır. Girişler karşılaştırıcının ortak mod aralığında kalmalıdır.',
    hy_noteUvFixed: 'Bölücü, pin gerilimini giriş geriliminin R2 / (R1 + R2) katına indirir; pin kendi eşiklerine ulaştığındaki giriş gerilimleri açılma ve kapanma gerilimleridir. Kapanma gerilimi ayrıca seçilemez. Pinin giriş (kaçak) akımı modellenmez; dirençler büyüdükçe eşikleri kaydırır.',
    hy_noteUvIhys: 'Eşikte pin düğümündeki akım dengesi: R1’den gelen akım ile pinin dışarı verdiği akım, R2’den toprağa akan akıma eşittir. Pin eşiğin üstüne çıkınca verdiği ek IHYS akımı düğümü yukarıda tutar; kapanma gerilimi bu yüzden açılma geriliminin R1 · IHYS kadar altındadır. Pin eşiği ve akımları için tipik değerleri girin; eşiğin ve akımların yayılımı tolerans alanlarına girilir.',
    hy_notePin: 'Pinin sınırları sizin sorumluluğunuzdadır: en yüksek giriş geriliminde pindeki gerilim (sabit eşikli pinde Vin · R2 / (R1 + R2)) pinin mutlak en yüksek değerinin altında kalmalıdır. Kalmıyorsa pin bir zener diyotla kenetlenir (TPS54360 veri sayfasının önerisi). En yüksek giriş gerilimini girerseniz pin gerilimi hesaplanır.',
    hy_tolNote: 'En kötü durum: her direnç bağımsız olarak toleransının alt ya da üst ucunda (açık dren çıkışta Rpu da), referans gerilimi ya da pin eşiği de kendi toleransının ucunda alınır ve bütün köşeler hesaplanır ({n} köşe). Köşeler yukarıdaki dirençler için, tasarımda yani standart değerler için hesaplanır. Sabit eşikli pinde yükselen ve düşen eşik birlikte kaydırılır. Hesaba katılmayanlar: karşılaştırıcının giriş kayma gerilimi ve iç histerezisi, giriş akımı, çıkış seviyelerinin ve Vpu’nun toleransı, sıcaklık katsayıları.',
    hy_tolNoteIhys: 'En kötü durum: R1 ve R2 birbirinden bağımsız olarak toleranslarının alt ya da üst ucunda, pin eşiği kendi toleransının ucunda, pin akımlarının toleransı girildiyse I1 ve IHYS de birbirinden bağımsız olarak kendi toleranslarının ucunda alınır ve bütün köşeler hesaplanır ({n} köşe). Pin akımlarının toleransı boş bırakılırsa akımlar tipik değerlerinde kalır. Köşeler yukarıdaki dirençler için, tasarımda yani standart değerler için hesaplanır. Hesaba katılmayan: sıcaklık katsayıları.',

    hy_orgInv: 'Karşılaştırıcının + girişinden akım akmadığı kabul edilirse düğüme üç direnç üzerinden üç kaynak bağlıdır: R1 üzerinden referans, R2 üzerinden toprak ve geri besleme yolu üzerinden çıkış. Düğüm gerilimi, Kirchhoff’un akım yasasına göre bu kaynakların iletkenlikle ağırlıklı ortalamasıdır; − girişteki sinyal bu gerilimi geçtiği anda çıkış durum değiştirir.',
    hy_orgNoninv: 'Sinyal R1 üzerinden + girişe gelir, referans − giriştedir. Çıkış, + giriş düğümü referansa eşit olduğu anda durum değiştirir. O anda düğümde Kirchhoff’un akım yasası yazılır: R1’den gelen akım, R2’den toprağa ve geri besleme yolundan çıkışa giden akımların toplamıdır. Denklem giriş gerilimi için çözülünce eşik çıkar.',
    hy_orgStates: 'Çıkış, düğüme iki durumda farklı görünür: düşükken Rf’nin ardında VOL; yüksekken push-pull çıkışta Rf’nin ardında VOH, açık dren çıkışta Rf + Rpu’nun ardında Vpu. Her durum için ayrı bir eşik çıkar; aralarındaki fark histerezistir. Tasarımda aynı iki denklem bilinmeyen dirençler için çözülür.',
    hy_orgLimits: 'Karşılaştırıcı ideal alınır: giriş kayma gerilimi, iç histerezis, giriş akımı ve yayılma gecikmesi yoktur; çıkış seviyeleri sabittir. Çok büyük dirençlerde giriş akımı, kaçaklar ve kaçak kapasite bu varsayımı bozar.',
    hy_orgUvFixed: 'Pine akım girmediği kabul edilirse iki dirençten aynı akım geçer ve pin gerilimi, giriş geriliminin R2 / (R1 + R2) katıdır (gerilim bölücü). Pin yükselen eşiğine ulaştığındaki giriş gerilimi açılma gerilimi, düşen eşiğine indiğindeki giriş gerilimi kapanma gerilimidir.',
    hy_orgUvIhys: 'Pin dışarıya akım verir; eşikte pin düğümündeki akım dengesi yazılır: R1’den gelen akım ile pinin verdiği akım, R2’den toprağa akan akıma eşittir. Pin eşiğin üstüne çıktığında ek olarak IHYS akımını da verir; düğümü eşikte tutmak için R1’den o kadar az akım gerekir ve kapanma gerilimi R1 · IHYS kadar düşer.',
    hy_orgUvLimits: 'Pin eşikleri ve akımları veri sayfasındaki değerlerdir ve parçadan parçaya değişir; sabit eşikli pinde pinin giriş akımı modellenmez. Giriş gerilimi yavaş değişiyorsa eşiğin yakınında gürültü önem kazanır; histerezis bunun içindir.',

    warn_hy_negHys: 'Bu değerlerle histerezis oluşmuyor (üst eşik alt eşikten büyük değil): çıkışın yüksek seviyesi düğüme, düşük seviyesinden daha zayıf ulaşıyor. Çıkış seviyelerini ve çekme direncini kontrol edin.',
    warn_hy_latch: 'Düşen eşik 0 V’un üstünde değil ({v}): çıkış bir kez yükseldikten sonra giriş 0 V’a inse bile geri dönmez (kilitlenir). R1 / Rf oranını küçültün ya da referansı yükseltin.',
    warn_hy_rpuBig: 'Çekme direnci, geri besleme direncinin {p} kadarı: çıkış yüksekken geri besleme yolu Rf + Rpu olduğundan o durumdaki eşik belirgin biçimde kayar. Bu hesap Rpu’yu içerir; Rpu’nun toleransı ve çıkışa bağlı öteki yükler de eşiği etkiler. Bu bir sınır değil, ipucudur ({lim} üzerinde gösterilir).',
    warn_hy_rfHigh: 'Geri besleme direnci {lim} değerinin üstünde ({rf}): kart yüzeyindeki kaçak akımlar ve kaçak kapasite eşikleri etkileyebilir. Pratik bir ipucudur: daha küçük dirençlerle aynı oranları kurmayı düşünün.',
    warn_hy_uvNoHys: 'Pinin histerezisi yok (yükselen ve düşen eşik aynı): açılma ve kapanma gerilimi eşittir. Eşiğin yakınında yavaş değişen ya da gürültülü bir giriş, çıkışı art arda açıp kapatabilir.',
    warn_hy_uvStop: 'Kapanma gerilimi 0 V’un üstünde değil ({v}): devre bir kez açıldıktan sonra bu pin üzerinden kapanmaz. R1’i küçültün (histerezis = R1 · IHYS).',
    warn_hy_pinOver: '{vin} girişte pin gerilimi {v} olur ve pinin mutlak en yüksek değerini ({lim}) aşar. Pini bir zener diyotla kenetleyin.',
    warn_hy_tolINone: 'Pin akımları tipik değerlerinde alındı. Veri sayfasındaki aralık geniş olabilir (TPS54360’ta histerezis akımı 2,2 / 3,4 / 4,5 µA): pin akımlarının toleransını da girin.',
    err_hy_positive: 'Gerilimler, dirençler ve histerezis akımı sıfırdan büyük; düşük çıkış seviyesi ile pinin çekme akımı sıfır ya da pozitif bir sayı olmalı.',
    err_hy_levels: 'Çıkışın yüksek seviyesi düşük seviyesinden büyük olmalı.',
    err_hy_order: 'Üst (yükselen, açılma) eşik, alt (düşen, kapanma) eşikten büyük olmalı: histerezis negatif olamaz.',
    err_hy_vhHigh: 'Üst eşik bu devreyle elde edilemez: + giriş düğümü, referans gerilimi ile çıkışın yüksek seviyesinden büyük olanına ulaşamaz. Üst eşiği düşürün ya da referansı yükseltin.',
    err_hy_vlHigh: 'Alt eşik bu devreyle elde edilemez: çıkış düşükken + giriş düğümü referans geriliminin üstüne çıkamaz (çıkışın düşük seviyesi referanstan yüksekse onun üstüne). Alt eşiği düşürün ya da referansı yükseltin.',
    err_hy_noSolution: 'Bu eşikler bu devreyle ve bu çıkış seviyeleriyle elde edilemiyor: dirençlerden biri için pozitif bir değer çıkmıyor. Eşikleri, referansı ve çıkış seviyelerini kontrol edin.',
    err_hy_vhLow: 'Yükselen eşik referans geriliminden büyük olmalı: R1, R2 ve geri besleme, girişin referansa ulaşması için gereken gerilimi yalnızca yükseltir.',
    err_hy_r2Neg: 'R2 için pozitif bir değer çıkmıyor: bu histerezis için gereken geri besleme, yükselen eşiği R2 olmadan bile istenen değere ya da üstüne taşıyor. Histerezisi küçültün, yükselen eşiği yükseltin ya da R2’siz devreyi seçin.',
    err_hy_enOrder: 'Pinin düşen eşiği yükselen eşiğinden büyük olamaz.',
    err_hy_startLow: 'Açılma gerilimi pinin yükselen eşiğinden büyük olmalı: bölücü giriş gerilimini yalnızca küçültür.',
    err_hy_uvR2: 'R2 için pozitif bir değer çıkmıyor: istenen açılma gerilimi, R2 olmadan oluşan değerin (VEN − R1 · I1) altında kalıyor. Açılma gerilimini pin eşiğinin üstünde seçin.',
    err_hy_uvOn: 'Bu dirençlerle pinin çekme akımı, giriş 0 V iken bile pini eşiğinin üstünde tutuyor: açılma gerilimi tanımlı değil. Dirençleri küçültün.',
    err_hy_tol: 'Tolerans %0 ya da daha büyük ve %100’den küçük olmalı.',
    err_hy_range: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor; girdileri kontrol edin.',

    hy_pVh: 'Üst eşik (VH ya da Vstart)',
    hy_pVl: 'Alt eşik (VL ya da Vstop)',
    hy_pHys: 'Histerezis',
    hy_pR1: 'R1 (hesaplanan tam değer)',
    hy_pR2: 'R2 (hesaplanan tam değer)',
    hy_pRf: 'Rf (hesaplanan tam değer)',

    hy_dgInv: 'Histerezisli eviren karşılaştırıcı: R1 referanstan + girişe, R2 + girişten toprağa, Rf çıkıştan + girişe; yanında çıkışın girişe göre histerezis döngüsü',
    hy_dgNoninv: 'Histerezisli evirmeyen karşılaştırıcı: sinyal R1 üzerinden + girişe, Rf çıkıştan + girişe, referans − girişte; yanında çıkışın girişe göre histerezis döngüsü',
    hy_dgUvlo: 'Beslemeden EN ya da UVLO pinine giden bölücü: R1 beslemeden pine, R2 pinden toprağa; yanında açılma ve kapanma gerilimini gösteren histerezis döngüsü',
    hy_dgOn: 'açık',
  },
  en: {
    hy_mode: 'Circuit',
    hy_mInv: 'Inverting comparator',
    hy_mNoninv: 'Non-inverting comparator',
    hy_mUvlo: 'UVLO divider',
    hy_modeInfo: 'Inverting: the signal goes to the − input; the output goes low when the input rises above the upper threshold. Non-inverting: the signal reaches the + input through R1; the output goes high when the input rises above the rising threshold. UVLO divider: a divider from the supply onto an EN or UVLO pin; it sets the start and stop voltage of an undervoltage lockout (UVLO).',
    hy_solve: 'Solve for',
    hy_sDesign: 'Resistors',
    hy_sAnalyze: 'Thresholds',
    hy_solveInfo: 'Resistors: for the thresholds you want and one resistor you choose, the others are calculated (you choose R2 in the inverting circuit, Rf or R1 in the non-inverting one, R2 for a UVLO pin with fixed thresholds), rounded to the nearest standard value, and the thresholds are calculated again with those values. Thresholds: the thresholds that given resistors produce.',
    hy_ex: 'Example',
    hy_exInfo: 'Picking an example fills the fields it concerns with the values of the source document; change any of them afterwards.',
    hy_exNone: 'Pick an example…',
    hy_exTidu: 'TI TIDU020A: inverting, push-pull, 5 V; thresholds 2.3 V and 2.7 V',
    hy_exSnoa: 'TI SNOA997A: inverting, open-drain, 3 V; thresholds 2.2 V and 2.5 V',
    hy_exSboa: 'TI SBOA313A: non-inverting, open-drain, 3 V; thresholds 1.3 V and 1.7 V',
    hy_exTps: 'TI TPS54360: UVLO, start 8 V, stop 6.25 V',
    hy_exTpsA: 'TI TPS54360: start and stop voltage with 523 kΩ and 84.5 kΩ',
    hy_secOut: 'Comparator output',
    hy_out: 'Output type',
    hy_oPp: 'Push-pull',
    hy_oOd: 'Open-drain',
    hy_outInfo: 'Push-pull: the output drives both the high and the low level itself. Open-drain (or open-collector): the output only pulls low; the pull-up resistor provides the high level. With the output high, the feedback path is therefore Rf + Rpu and ends at Vpu.',
    hy_voh: 'Output high level (VOH)',
    hy_vohInfo: 'The output voltage in the high state. Close to the supply for rail-to-rail outputs; it falls under load. Use VOH from the datasheet.',
    hy_vpu: 'Pull-up voltage (Vpu)',
    hy_rpu: 'Pull-up resistor (Rpu)',
    hy_rpuInfo: 'The resistor from the output to Vpu. It is chosen small against the feedback resistor; the larger it is, the more it shifts the thresholds.',
    hy_vol: 'Output low level (VOL)',
    hy_volInfo: 'The output voltage in the low state; most calculations take 0 V. It rises a little with the current the output sinks.',
    hy_secTh: 'Reference and thresholds',
    hy_vref: 'Reference voltage (Vref)',
    hy_vrefInfo: 'The voltage R1 is connected to: in most circuits the supply (VCC), or a separate reference.',
    hy_ref: 'Input network',
    hy_rFree: 'Without R2',
    hy_rFixed: 'With R2',
    hy_refInfo: 'Without R2: the signal reaches the + input through R1 (the circuit of TI SBOA313A). In design you choose Rf; R1 and the reference voltage the − input needs are calculated. With R2: there is one more resistor from the + input to ground and the reference is fixed (a comparator with an internal reference, or a voltage supervisor). In design you choose R1; R2 and Rf are calculated.',
    hy_vth: 'Reference voltage (Vth)',
    hy_vthInfo: 'The reference voltage on the − input; for parts with an internal reference, the threshold voltage in the datasheet.',
    hy_fVhInv: 'Upper threshold VH (input rising, output goes low)',
    hy_fVlInv: 'Lower threshold VL (input falling, output goes high)',
    hy_fVhNon: 'Rising threshold VH (output goes high)',
    hy_fVlNon: 'Falling threshold VL (output goes low)',
    hy_secPin: 'EN / UVLO pin',
    hy_ut: 'Pin type',
    hy_uFixed: 'Fixed thresholds',
    hy_uIhys: 'Hysteresis current',
    hy_utInfo: 'Fixed thresholds: the pin has a rising and a falling threshold of its own; the divider scales both by the same ratio. Hysteresis current: the pin sources an extra current while it is above its threshold (the scheme of the TI TPS54360 family); R1 sets the hysteresis.',
    hy_venr: 'Rising threshold of the pin (VEN,r)',
    hy_venf: 'Falling threshold of the pin (VEN,f)',
    hy_venfInfo: 'If the pin has no hysteresis of its own, enter the same value as the rising threshold.',
    hy_ven: 'Pin threshold (VEN)',
    hy_i1: 'Pull-up current of the pin (I1)',
    hy_i1Info: 'The current that always flows out of the pin. Enter 0 if there is none.',
    hy_ihys: 'Hysteresis current (IHYS)',
    hy_ihysInfo: 'The extra current that flows out of the pin while it is above its threshold.',
    hy_fVStart: 'Start voltage Vstart (rising)',
    hy_fVStop: 'Stop voltage Vstop (falling)',
    hy_vinmax: 'Highest input voltage (Vin,max)',
    hy_vinmaxInfo: 'Optional. When given, the voltage on the pin at this input voltage is calculated.',
    hy_vpinmax: 'Absolute maximum voltage of the pin',
    hy_vpinmaxInfo: 'Optional: the absolute maximum rating in the datasheet. When given, the pin voltage at the highest input voltage is compared with it.',
    hy_secR: 'Resistors',
    hy_r1Inv: 'R1 (Vref → + input)',
    hy_r1Non: 'R1 (signal → + input)',
    hy_r1Uv: 'R1 (VIN → pin)',
    hy_r2Node: 'R2 (+ input → GND)',
    hy_r2Uv: 'R2 (pin → GND)',
    hy_rfLbl: 'Feedback resistor Rf (output → + input)',
    hy_ser: 'E-series',
    hy_serInfo: 'The calculated resistors are rounded to the nearest standard value of this series.',
    hy_secTol: 'Tolerance',
    hy_tolr: 'Resistor tolerance',
    hy_tolrInfo: 'Every resistor may be off by this much, independently of the others (Rpu too, for an open-drain output). Left empty, it is not taken into account.',
    hy_tolvRef: 'Tolerance of the reference voltage',
    hy_tolvPin: 'Tolerance of the pin threshold',
    hy_tolvInfo: 'Tolerance of Vref in the inverting circuit, of Vth in the non-inverting circuit, of the pin threshold for a UVLO divider. Left empty, it is not taken into account.',
    hy_toli: 'Tolerance of the pin currents',
    hy_toliInfo: 'I1 and IHYS may each be off by this much, independently of each other. Enter the larger of the two datasheet spreads. Example: TPS54360 hysteresis current 2.2 / 3.4 / 4.5 µA (min / typ / max). Left empty, the currents are taken at their typical values.',

    hy_vhInv: 'Upper threshold VH',
    hy_vlInv: 'Lower threshold VL',
    hy_vhNon: 'Rising threshold VH',
    hy_vlNon: 'Falling threshold VL',
    hy_vStart: 'Start voltage Vstart',
    hy_vStop: 'Stop voltage Vstop',
    hy_hys: 'Hysteresis VH − VL',
    hy_hysUv: 'Hysteresis Vstart − Vstop',
    hy_centre: 'Centre of the thresholds',
    hy_noFb: 'Threshold without feedback',
    hy_iDiv: 'Divider current',
    hy_iDivUv: 'Divider current drawn from the supply at Vstart',
    hy_share: 'Rpu / Rf',
    hy_vPin: 'Pin voltage at the highest input voltage',
    hy_hR1: 'R1',
    hy_hR2: 'R2',
    hy_hRf: 'Feedback resistor Rf',
    hy_hVth: 'Reference voltage Vth',
    hy_subStd: '{es} · exact value {x}',
    hy_subVth: 'reference required',
    hy_subDev: 'target {x} · deviation {d}',
    hy_subStop: 'follows from the pin thresholds',
    hy_subTol: 'worst case {min} … {max}',
    hy_blkStd: 'With standard values ({es})',
    hy_blkExact: 'Exact values',
    hy_blkTol: 'Worst case',
    hy_checks: 'Checks',
    hy_tagChosen: 'chosen',
    hy_tagStd: 'standard value',
    hy_tagCalc: 'calculated',
    hy_target: 'target',
    hy_dev: 'deviation',
    hy_tolCorners: 'Tolerances',
    hy_tolSet: 'resistors {r}, {name} {v}',
    hy_tolSetI: 'resistors {r}, {name} {v}, pin currents {i}',
    hy_none: 'none',
    hy_withStd: 'with standard values',
    hy_min: 'lowest',
    hy_max: 'highest',
    hy_ckRpu: 'Pull-up resistor as a share of the feedback resistor, Rpu / Rf (hint)',
    hy_ckRf: 'Feedback resistor Rf (hint)',
    hy_ckNoLimit: 'no absolute maximum entered',
    hy_at: 'at {vin} input',

    hy_sD: 'Auxiliary term D',
    hy_sRf0: 'Rf needed if there were no pull-up resistor (Rf0)',
    hy_sK: 'Coefficient k',
    hy_sM: 'Coefficient m',
    hy_sRho: 'Path ratio ρ',
    hy_sB: 'Auxiliary term b',
    hy_sX: 'Ratio x = R1 / Rf',
    hy_sRf: 'Feedback resistor Rf (exact)',
    hy_sR1: 'R1 (exact)',
    hy_sR2: 'R2 (exact)',
    hy_sVth: 'Reference voltage required Vth',
    hy_sStd: 'Nearest standard values',
    hy_stepStd: 'The calculated resistors are rounded to the nearest standard value of the chosen series; the resistor you chose stays as entered. The thresholds below are calculated with these values: they are what you will actually get.',
    hy_stepRoot: 'The larger root of the quadratic: it is the one that turns into the push-pull solution as Rpu goes to zero.',
    hy_stepRootLow: 'The smaller root of the quadratic: with the larger one a resistor would not be positive.',
    hy_stepVth: 'The reference voltage is left at its calculated value; the divider or reference that produces it is outside this calculation.',
    hy_stepStop: 'The stop voltage cannot be chosen on its own: it is the start voltage times VEN,f / VEN,r.',
    hy_noteCmp: 'Derivation: Kirchhoff’s current law at the + input node, written once for each of the two output states. Assumptions: the comparator is ideal; its input offset voltage, its own internal hysteresis and its input bias current are not included; the output levels are the values you entered. Input bias current and leakage on the board shift the thresholds more as the resistors get larger. The inputs must stay inside the common-mode range of the comparator.',
    hy_noteUvFixed: 'The divider scales the pin voltage to R2 / (R1 + R2) of the input voltage; the input voltages at which the pin reaches its own thresholds are the start and stop voltage. The stop voltage cannot be chosen on its own. The input (leakage) current of the pin is not modelled; it shifts the thresholds as the resistors get larger.',
    hy_noteUvIhys: 'Current balance at the pin node at the threshold: the current through R1 plus the current the pin sources equals the current through R2 to ground. Once the pin is above its threshold, the extra current IHYS holds the node up; the stop voltage therefore lies R1 · IHYS below the start voltage. Enter the typical values of the pin threshold and currents; the spread of the threshold and of the currents goes into the tolerance fields.',
    hy_notePin: 'The limits of the pin are your job: at the highest input voltage the voltage on the pin (Vin · R2 / (R1 + R2) for a pin with fixed thresholds) must stay below the absolute maximum of the pin. If it does not, the pin is clamped with a zener diode (the recommendation of the TPS54360 datasheet). Enter the highest input voltage to have the pin voltage calculated.',
    hy_tolNote: 'Worst case: every resistor is taken at the lower or upper end of its tolerance independently of the others (Rpu too, for an open-drain output), the reference voltage or pin threshold at an end of its own tolerance, and all corners are calculated ({n} corners). The corners are those of the resistors shown above: in design, of the standard values. For a pin with fixed thresholds the rising and the falling threshold move together. Not included: input offset voltage and internal hysteresis of the comparator, input bias current, tolerance of the output levels and of Vpu, temperature coefficients.',
    hy_tolNoteIhys: 'Worst case: R1 and R2 are taken at the lower or upper end of their tolerance independently of each other, the pin threshold at an end of its own tolerance and, when a tolerance of the pin currents is given, I1 and IHYS each at an end of theirs, independently of each other; all corners are calculated ({n} corners). With the tolerance of the pin currents left empty, the currents stay at their typical values. The corners are those of the resistors shown above: in design, of the standard values. Not included: temperature coefficients.',

    hy_orgInv: 'If no current flows into the + input of the comparator, three sources reach that node through three resistors: the reference through R1, ground through R2 and the output through the feedback path. By Kirchhoff’s current law the node voltage is the mean of those sources weighted by conductance, and the output changes state at the moment the signal on the − input crosses it.',
    hy_orgNoninv: 'The signal reaches the + input through R1 and the reference sits on the − input. The output changes state at the moment the + input node equals the reference. Kirchhoff’s current law is written for the node at that moment: the current through R1 is the sum of the current through R2 to ground and the current through the feedback path to the output. Solved for the input voltage, it gives the threshold.',
    hy_orgStates: 'The output looks different to the node in its two states: low, it is VOL behind Rf; high, it is VOH behind Rf for a push-pull output and Vpu behind Rf + Rpu for an open-drain output. Each state has its own threshold, and the difference between the two is the hysteresis. In design the same two equations are solved for the unknown resistors.',
    hy_orgLimits: 'The comparator is taken as ideal: no input offset voltage, no internal hysteresis, no input bias current and no propagation delay, with constant output levels. With very large resistors, bias current, leakage and stray capacitance break that assumption.',
    hy_orgUvFixed: 'If no current flows into the pin, both resistors carry the same current and the pin voltage is R2 / (R1 + R2) of the input voltage (a voltage divider). The input voltage at which the pin reaches its rising threshold is the start voltage, and the one at which it falls to its falling threshold is the stop voltage.',
    hy_orgUvIhys: 'The pin sources current, so the current balance at the pin node is written at the threshold: the current through R1 plus the current from the pin equals the current through R2 to ground. Above the threshold the pin adds IHYS; R1 then has to deliver that much less to hold the node at the threshold, and the stop voltage falls by R1 · IHYS.',
    hy_orgUvLimits: 'The pin thresholds and currents are datasheet values and vary from part to part; for a pin with fixed thresholds its input current is not modelled. When the input voltage changes slowly, noise near the threshold matters; that is what the hysteresis is for.',

    warn_hy_negHys: 'These values give no hysteresis (the upper threshold is not above the lower one): the high level of the output reaches the node more weakly than its low level. Check the output levels and the pull-up resistor.',
    warn_hy_latch: 'The falling threshold is not above 0 V ({v}): once the output has gone high it does not come back even with the input at 0 V (it latches). Lower the ratio R1 / Rf or raise the reference.',
    warn_hy_rpuBig: 'The pull-up resistor is {p} of the feedback resistor: with the output high the feedback path is Rf + Rpu, so the threshold of that state moves noticeably. This calculation includes Rpu; the tolerance of Rpu and any other load on the output affect the threshold too. A hint, not a limit (shown above {lim}).',
    warn_hy_rfHigh: 'The feedback resistor is above {lim} ({rf}): leakage on the board surface and stray capacitance can affect the thresholds. A practical hint: consider the same ratios with smaller resistors.',
    warn_hy_uvNoHys: 'The pin has no hysteresis (rising and falling threshold are the same): start and stop voltage are equal. A slow or noisy input near the threshold can switch the output on and off repeatedly.',
    warn_hy_uvStop: 'The stop voltage is not above 0 V ({v}): once started, the circuit is not switched off through this pin. Lower R1 (hysteresis = R1 · IHYS).',
    warn_hy_pinOver: 'At {vin} input the pin voltage is {v}, above the absolute maximum of the pin ({lim}). Clamp the pin with a zener diode.',
    warn_hy_tolINone: 'The pin currents are taken at their typical values. Their datasheet range can be wide (TPS54360 hysteresis current: 2.2 / 3.4 / 4.5 µA): enter the tolerance of the pin currents as well.',
    err_hy_positive: 'Voltages, resistors and the hysteresis current must be greater than zero; the output low level and the pull-up current of the pin must be zero or a positive number.',
    err_hy_levels: 'The high level of the output must be above its low level.',
    err_hy_order: 'The upper (rising, start) threshold must be above the lower (falling, stop) threshold: the hysteresis cannot be negative.',
    err_hy_vhHigh: 'This circuit cannot make the upper threshold: the + input node cannot reach the larger of the reference voltage and the high level of the output. Lower the upper threshold or raise the reference.',
    err_hy_vlHigh: 'This circuit cannot make the lower threshold: with the output low, the + input node cannot rise above the reference voltage (or above the low level of the output, if that is higher). Lower the lower threshold or raise the reference.',
    err_hy_noSolution: 'These thresholds cannot be made with this circuit and these output levels: one of the resistors would not be positive. Check the thresholds, the reference and the output levels.',
    err_hy_vhLow: 'The rising threshold must be above the reference voltage: R1, R2 and the feedback only raise the input voltage needed to reach the reference.',
    err_hy_r2Neg: 'R2 would not be positive: the feedback this hysteresis needs already puts the rising threshold at or above the wanted value without R2. Reduce the hysteresis, raise the rising threshold or choose the circuit without R2.',
    err_hy_enOrder: 'The falling threshold of the pin cannot be above its rising threshold.',
    err_hy_startLow: 'The start voltage must be above the rising threshold of the pin: a divider only scales the input voltage down.',
    err_hy_uvR2: 'R2 would not be positive: the start voltage wanted lies below the value that results without R2 (VEN − R1 · I1). Choose a start voltage above the pin threshold.',
    err_hy_uvOn: 'With these resistors the pull-up current of the pin keeps the pin above its threshold even with the input at 0 V: there is no start voltage. Use smaller resistors.',
    err_hy_tol: 'A tolerance must be 0 % or more and below 100 %.',
    err_hy_range: 'With these values the result leaves the number range; check the inputs.',

    hy_pVh: 'Upper threshold (VH or Vstart)',
    hy_pVl: 'Lower threshold (VL or Vstop)',
    hy_pHys: 'Hysteresis',
    hy_pR1: 'R1 (exact value calculated)',
    hy_pR2: 'R2 (exact value calculated)',
    hy_pRf: 'Rf (exact value calculated)',

    hy_dgInv: 'Inverting comparator with hysteresis: R1 from the reference to the + input, R2 from the + input to ground, Rf from the output to the + input; next to it the hysteresis loop of the output against the input',
    hy_dgNoninv: 'Non-inverting comparator with hysteresis: the signal through R1 to the + input, Rf from the output to the + input, the reference on the − input; next to it the hysteresis loop of the output against the input',
    hy_dgUvlo: 'Divider from the supply onto an EN or UVLO pin: R1 from the supply to the pin, R2 from the pin to ground; next to it the hysteresis loop with the start and stop voltage',
    hy_dgOn: 'on',
  },
};

const I_MUL = { uA: 1e-6, mA: 1e-3 };
const SERIES_LIST = ['E12', 'E24', 'E48', 'E96', 'E192'];

// Names of the thresholds per circuit: result labels, field labels and symbols.
const TH = {
  inv: { h: 'hy_vhInv', l: 'hy_vlInv', hys: 'hy_hys', fh: 'hy_fVhInv', fl: 'hy_fVlInv', hs: 'H', ls: 'L', hp: 'VH', lp: 'VL' },
  noninv: { h: 'hy_vhNon', l: 'hy_vlNon', hys: 'hy_hys', fh: 'hy_fVhNon', fl: 'hy_fVlNon', hs: 'H', ls: 'L', hp: 'VH', lp: 'VL' },
  uvlo: { h: 'hy_vStart', l: 'hy_vStop', hys: 'hy_hysUv', fh: 'hy_fVStart', fl: 'hy_fVStop', hs: 'start', ls: 'stop', hp: 'Vstart', lp: 'Vstop' },
};
const modeOf = (v) => (MODES.includes(v.mode) ? v.mode : 'inv');
const R_LABEL = {
  r1: { inv: 'hy_r1Inv', noninv: 'hy_r1Non', uvlo: 'hy_r1Uv' },
  r2: { inv: 'hy_r2Node', noninv: 'hy_r2Node', uvlo: 'hy_r2Uv' },
  rf: { inv: 'hy_rfLbl', noninv: 'hy_rfLbl', uvlo: 'hy_rfLbl' },
};
const R_HERO = { r1: 'hy_hR1', r2: 'hy_hR2', rf: 'hy_hRf' };
const R_SYM = { r1: 'R_1', r2: 'R_2', rf: 'R_f' };
const R_STEP = { r1: 'hy_sR1', r2: 'hy_sR2', rf: 'hy_sRf' };
/** The name of the reference a tolerance moves, per circuit. */
const REF_NAME = { inv: 'Vref', noninv: 'Vth', uvlo: 'VEN' };
const CORNER_NAME = { r1: 'R1', r2: 'R2', rf: 'Rf', rPu: 'Rpu', i1: 'I1', ihys: 'IHYS' };

// Display.
const volt = (x, sig = 4) => si(x, 'V', sig).replace(/^-/, '−');
const ohm = (x, sig = 4) => si(x, 'Ω', sig);
const pctT = (x, digits = 1) => new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: digits, useGrouping: false }).format(x);
/** Signed share in the current locale (+0.4 % / −%0,4). */
const signedPct = (x) => new Intl.NumberFormat(locale(), { style: 'percent', signDisplay: 'exceptZero', maximumSignificantDigits: 3, useGrouping: false })
  .format(Math.abs(x) < 5e-7 ? 0 : x).replace('-', '−');
/** Series tolerance as a locale percentage (±1 % / ±%1). */
const tolPct = (s) => `±${pctT(TOLERANCE[s].pct / 100)}`;
// Getter: the option label follows the current language when the form renders.
const SERIES_OPTS = SERIES_LIST.map((s) => ({ value: s, raw: true, get label() { return `${s} (${tolPct(s)})`; } }));

// ---------------------------------------------------------------------------
// Diagram: the circuit with its values, and the hysteresis loop
// ---------------------------------------------------------------------------

/**
 * Output against input, with the two thresholds: the input rising switches at
 * the upper one, falling at the lower one. Fixed geometry (a pictogram, not to scale).
 */
function loop(x0, y0, { inverting, lo, hi, yLabel, top }) {
  const w = 96;
  const h = 40;
  const xL = x0 + 30;
  const xH = x0 + 66;
  const yHi = y0 - h + 8;
  const yLo = y0 - 6;
  const left = inverting ? yHi : yLo; // output level below the thresholds
  const right = inverting ? yLo : yHi; // output level above them
  return axes(x0, y0, w, h, { yLabel })
    + poly([[x0, left], [xH, left], [xH, right], [x0 + w - 4, right]], 'wave')
    + poly([[xH, right], [xL, right], [xL, left]], 'wave')
    + path(`M${xL},${y0}v4M${xH},${y0}v4`, 'axis')
    + text(xL - 4, y0 + 15, lo) + text(xH + 4, y0 + 15, hi)
    + (top ? text(x0 + w - 4, yHi - 5, top, { anchor: 'end' }) : '');
}

function diagram(v, u, r) {
  const mode = r?.mode ?? modeOf(v);
  const n = r?.net;
  const T = TH[mode];
  const val = (x, unit) => (n && Number.isFinite(x) ? si(x, unit, 4) : undefined);
  const named = (name, x, unit) => (n && Number.isFinite(x) ? `${name} = ${si(x, unit, 4)}` : name);
  const res = (name, x) => ({ name, value: val(x, 'Ω') });
  // The result in two short lines at the lower left, clear of the loop whatever the numbers.
  const live = r
    ? text(16, 192, `${T.hp} = ${volt(r.vH)} · ${T.lp} = ${volt(r.vL)}`, { cls: 'val', anchor: 'start' }) + text(16, 206, `ΔV = ${volt(r.hys)}`, { cls: 'val', anchor: 'start' })
    : '';

  if (mode === 'uvlo') {
    const ihys = (r ? r.pin : v.ut) === 'ihys';
    const sub = !n ? 'VEN' : ihys ? `VEN = ${volt(n.ven)}` : `${volt(n.venR)} ↑ · ${volt(n.venF)} ↓`;
    const b = terminal(120, 36, 'VIN', 'top')
      + twoTerm('R', 120, 36, 120, 100, res('R1', n?.r1))
      + node(120, 100)
      + twoTerm('R', 120, 100, 120, 164, res('R2', n?.r2))
      + ground(120, 164)
      + wire([120, 100], [230, 100])
      + icBlock(230, 62, 130, 76, 'EN / UVLO', sub)
      + (ihys ? text(295, 54, n ? `I1 = ${si(n.i1, 'A', 3)} · IHYS = ${si(n.ihys, 'A', 3)}` : 'I1 · IHYS', { cls: n ? 'val' : 'lbl' }) : '')
      + loop(330, 190, { inverting: false, lo: T.lp, hi: T.hp, top: t('hy_dgOn') })
      + live;
    return svg(440, 212, b, t('hy_dgUvlo'), { wide: true });
  }

  const od = (r ? r.out : v.out) === 'od';
  const levels = (od ? [] : [named('VOH', n?.vHi, 'V')]).concat(named('VOL', n?.vol, 'V'))
    .map((s, i) => text(432, 112 + 14 * i, s, { cls: n ? 'val' : 'lbl', anchor: 'end' })).join('');

  if (mode === 'noninv') {
    const withR2 = r ? n.r2 !== null : v.ref === 'fixed';
    // R1 carries its value above the wire and R2 its labels on the left, so that they stay clear of each other;
    // the reference comes up from below the comparator.
    const b = terminal(40, 76, 'Vin', 'top')
      + twoTerm('R', 40, 76, 140, 76, { ...res('R1', n?.r1), flip: true })
      + node(140, 76) + wire([140, 76], [230, 76])
      + opamp(230, 88, { size: 48, plusTop: true })
      + wire([230, 100], [204, 100], [204, 128]) + terminal(204, 128, named('Vth', n?.vth, 'V'), 'bottom', n ? 'val' : 'name')
      + wire([278, 88], [396, 88]) + terminal(396, 88, 'Vout', 'right')
      + node(310, 88) + wire([310, 88], [310, 36])
      + twoTerm('R', 310, 36, 140, 36, res('Rf', n?.rf))
      + wire([140, 36], [140, 76])
      + (withR2 ? twoTerm('R', 140, 76, 140, 150, { ...res('R2', n?.r2), flip: true }) + ground(140, 150) : '')
      + (od ? node(350, 88) + twoTerm('R', 350, 36, 350, 88, res('Rpu', n?.rPu)) + terminal(350, 36, named('Vpu', n?.vHi, 'V'), 'top', n ? 'val' : 'name') : '')
      + levels
      + loop(330, 190, { inverting: false, lo: T.lp, hi: T.hp, yLabel: 'Vout' })
      + live;
    return svg(440, 212, b, t('hy_dgNoninv'), { wide: true });
  }

  const b = terminal(110, 40, named('Vref', n?.vref, 'V'), 'top', n ? 'val' : 'name')
    + twoTerm('R', 110, 40, 110, 100, res('R1', n?.r1))
    + node(110, 100)
    + twoTerm('R', 110, 100, 110, 164, { ...res('R2', n?.r2), flip: true })
    + ground(110, 164)
    + wire([110, 100], [230, 100]) + node(150, 100)
    + opamp(230, 88, { size: 48 })
    + terminal(190, 76, 'Vin', 'top') + wire([190, 76], [230, 76])
    + wire([278, 88], [384, 88]) + terminal(384, 88, 'Vout', 'right')
    + node(310, 88) + wire([310, 88], [310, 140])
    + twoTerm('R', 310, 140, 150, 140, res('Rf', n?.rf))
    + wire([150, 140], [150, 100])
    + (od ? twoTerm('R', 310, 36, 310, 88, res('Rpu', n?.rPu)) + terminal(310, 36, named('Vpu', n?.vHi, 'V'), 'top', n ? 'val' : 'name') : '')
    + levels
    + loop(330, 190, { inverting: true, lo: T.lp, hi: T.hp, yLabel: 'Vout' })
    + live;
  return svg(440, 212, b, t('hy_dgInv'), { wide: true });
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

// Six digits: the thresholds are subtracted from each other.
const V = (x) => tx(si(x, 'V', 6).replace(/^-/, '−'));
const R = (x) => tx(si(x, 'Ω', 6));
const A = (x) => tx(si(x, 'A', 6));
const N = (x) => tx(fmt(x, 6).replace(/^-/, '−'));
const sq = (s) => `{(${s})}^{2}`;
/** A value that may be negative, where it follows an operator: in parentheses then. */
const signed = (x, s) => (x < 0 ? `(${s})` : s);

const REFS = {
  inv: ['TI TIDU020A (TIPD144) “Comparator with Hysteresis Reference Design”', 'TI SNOA997A “Inverting Comparator With Hysteresis Circuit”'],
  noninv: ['TI SBOA313A “Non-Inverting Comparator with Hysteresis Circuit”', 'TI SLVAE47A “Voltage Supervisors (Reset ICs): Frequently Asked Questions”'],
  uvlo: ['TI TPS54360 datasheet (SLVSBB4), “Enable and Adjusting Undervoltage Lockout”'],
};
/** The sources of the page, those of the circuit shown first. */
const refsFor = (mode) => [...REFS[mode], ...Object.keys(REFS).filter((m) => m !== mode).flatMap((m) => REFS[m]), 'IEC 60063:2015 (E-series)'];

/**
 * Right-hand side of a threshold of a network, in symbols and with its numbers.
 * which: 'H' (upper / rising / start) or 'L' (lower / falling / stop).
 */
function thFormula(n, od, which) {
  const R1 = R(n.r1);
  const R2 = n.r2 === null ? '' : R(n.r2);
  if (n.mode === 'uvlo') {
    if (n.pin === 'ihys') {
      const more = which === 'H' ? ['', ''] : [' − I_{HYS}', ` − ${A(n.ihys)}`];
      return {
        sym: `V_{EN} + R_1 \\cdot (\\frac{V_{EN}}{R_2} − I_1${more[0]})`,
        num: `${V(n.ven)} + ${R1} \\cdot (\\frac{${V(n.ven)}}{${R2}} − ${A(n.i1)}${more[1]})`,
      };
    }
    const [s, x] = which === 'H' ? ['V_{EN,r}', n.venR] : ['V_{EN,f}', n.venF];
    return { sym: `${s} \\cdot (1 + \\frac{R_1}{R_2})`, num: `${V(x)} \\cdot (1 + \\frac{${R1}}{${R2}})` };
  }
  // The source the feedback path ends in for this threshold, and the resistance of the path.
  const high = (n.mode === 'inv') === (which === 'H');
  const srcSym = high ? (od ? 'V_{pu}' : 'V_{OH}') : 'V_{OL}';
  const srcNum = V(high ? n.vHi : n.vol);
  const pathSym = high && od ? 'R_f + R_{pu}' : 'R_f';
  const pathNum = high && od ? `${R(n.rf)} + ${R(n.rPu)}` : R(n.rf);
  if (n.mode === 'inv') {
    return {
      sym: `\\frac{\\frac{V_{ref}}{R_1} + \\frac{${srcSym}}{${pathSym}}}{\\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{${pathSym}}}`,
      num: `\\frac{\\frac{${V(n.vref)}}{${R1}} + \\frac{${srcNum}}{${pathNum}}}{\\frac{1}{${R1}} + \\frac{1}{${R2}} + \\frac{1}{${pathNum}}}`,
    };
  }
  if (n.r2 === null) {
    return {
      sym: `V_{th} \\cdot (1 + \\frac{R_1}{${pathSym}}) − ${srcSym} \\cdot \\frac{R_1}{${pathSym}}`,
      num: `${V(n.vth)} \\cdot (1 + \\frac{${R1}}{${pathNum}}) − ${srcNum} \\cdot \\frac{${R1}}{${pathNum}}`,
    };
  }
  return {
    sym: `R_1 \\cdot (V_{th} \\cdot (\\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{${pathSym}}) − \\frac{${srcSym}}{${pathSym}})`,
    num: `${R1} \\cdot (${V(n.vth)} \\cdot (\\frac{1}{${R1}} + \\frac{1}{${R2}} + \\frac{1}{${pathNum}}) − \\frac{${srcNum}}{${pathNum}})`,
  };
}

/** One threshold of a network as a step. */
function thStep(n, od, which, name, value, label) {
  const f = thFormula(n, od, which);
  return { ...label, sym: `${name} = ${f.sym}`, num: f.num, res: V(value) };
}

/** Steps that lead from the wanted thresholds to the exact resistor values. */
function designSteps(r) {
  const n = r.net;
  const e = r.exact;
  const od = r.out === 'od';
  const hiSym = od ? 'V_{pu}' : 'V_{OH}';
  const VHi = V(n.vHi);
  const VOL = V(n.vol);
  if (r.mode === 'uvlo') {
    const Vs = V(r.target.vH);
    if (r.pin === 'fixed') {
      return [{ label: 'hy_sR1', sym: 'R_1 = R_2 \\cdot (\\frac{V_{start}}{V_{EN,r}} − 1)', num: `${R(n.r2)} \\cdot (\\frac{${Vs}}{${V(n.venR)}} − 1)`, res: R(e.r1) }];
    }
    return [
      { label: 'hy_sR1', sym: 'R_1 = \\frac{V_{start} − V_{stop}}{I_{HYS}}', num: `\\frac{${Vs} − ${V(r.target.vL)}}{${A(n.ihys)}}`, res: R(e.r1) },
      { label: 'hy_sR2', sym: 'R_2 = \\frac{V_{EN}}{\\frac{V_{start} − V_{EN}}{R_1} + I_1}', num: `\\frac{${V(n.ven)}}{\\frac{${Vs} − ${V(n.ven)}}{${R(e.r1)}} + ${A(n.i1)}}`, res: R(e.r2) },
    ];
  }
  const VH = V(r.target.vH);
  const VL = V(r.target.vL);
  const dSym = '(V_H − V_L)';
  const dNum = `(${VH} − ${VL})`;
  // R_f from the push-pull value and the pull-up resistor: a root of R_f² − (R_f0 − R_pu)·R_f − c·R_pu·R_x = 0,
  // the larger one unless only the smaller one gives positive resistors.
  const pm = r.aux?.root < 0 ? '−' : '+';
  const root = (cSym, cNum, rxSym, rxNum, rf0) => ({
    label: 'hy_sRf',
    sym: `R_f = \\frac{R_{f0} − R_{pu} ${pm} \\sqrt{{(R_{f0} − R_{pu})}^{2} + 4 \\cdot ${cSym} \\cdot R_{pu} \\cdot ${rxSym}}}{2}`,
    num: `\\frac{${R(rf0)} − ${R(n.rPu)} ${pm} \\sqrt{${sq(`${R(rf0)} − ${R(n.rPu)}`)} + 4 \\cdot ${cNum} \\cdot ${R(n.rPu)} \\cdot ${rxNum}}}{2}`,
    res: R(e.rf),
    note: r.aux?.root < 0 ? 'hy_stepRootLow' : 'hy_stepRoot',
  });
  if (r.mode === 'inv') {
    const Vref = V(n.vref);
    const D = tx(`${fmt(r.aux.d, 6).replace(/^-/, '−')} V²`);
    const rfSym = `R_2 \\cdot \\frac{D}{V_{ref} \\cdot ${dSym}}`;
    const rfNum = `${R(n.r2)} \\cdot \\frac{${D}}{${Vref} \\cdot ${dNum}}`;
    return [
      { label: 'hy_sD', sym: `D = (V_{ref} − V_L) \\cdot (${hiSym} − V_H) + (V_L − V_{OL}) \\cdot (V_{ref} − V_H)`,
        num: `(${Vref} − ${VL}) \\cdot (${VHi} − ${VH}) + (${VL} − ${VOL}) \\cdot (${Vref} − ${VH})`, res: D },
      od
        ? { label: 'hy_sRf0', sym: `R_{f0} = ${rfSym}`, num: rfNum, res: R(r.aux.rf0) }
        : { label: 'hy_sRf', sym: `R_f = ${rfSym}`, num: rfNum, res: R(e.rf) },
      od && { label: 'hy_sK', sym: `k = \\frac{(V_{ref} − V_H) \\cdot (V_L − V_{OL})}{V_{ref} \\cdot ${dSym}}`,
        num: `\\frac{(${Vref} − ${VH}) \\cdot (${VL} − ${VOL})}{${Vref} \\cdot ${dNum}}`, res: N(r.aux.k) },
      od && root('k', signed(r.aux.k, N(r.aux.k)), 'R_2', R(n.r2), r.aux.rf0),
      { label: 'hy_sR1', sym: 'R_1 = \\frac{V_{ref} − V_L}{\\frac{V_L}{R_2} + \\frac{V_L − V_{OL}}{R_f}}',
        num: `\\frac{${Vref} − ${VL}}{\\frac{${VL}}{${R(n.r2)}} + \\frac{${VL} − ${VOL}}{${R(e.rf)}}}`, res: R(e.r1) },
    ];
  }
  if (r.ref === 'free') {
    const span = `(${hiSym} − V_{OL})`;
    const spanNum = `(${VHi} − ${VOL})`;
    return [
      od && { label: 'hy_sRho', sym: 'ρ = 1 + \\frac{R_{pu}}{R_f}', num: `1 + \\frac{${R(n.rPu)}}{${R(n.rf)}}`, res: N(r.aux.rho) },
      od && { label: 'hy_sB', sym: `b = ${hiSym} − V_H + ρ \\cdot (V_L − V_{OL})`, num: `${VHi} − ${VH} + ${N(r.aux.rho)} \\cdot (${VL} − ${VOL})`, res: V(r.aux.b) },
      od && { label: 'hy_sX', sym: `x = \\frac{\\sqrt{b^{2} + 4 \\cdot ${span} \\cdot ρ \\cdot ${dSym}} − b}{2 \\cdot ${span}}`,
        num: `\\frac{\\sqrt{${sq(V(r.aux.b))} + 4 \\cdot ${spanNum} \\cdot ${N(r.aux.rho)} \\cdot ${dNum}} − ${signed(r.aux.b, V(r.aux.b))}}{2 \\cdot ${spanNum}}`, res: N(r.aux.x), note: 'hy_stepRoot' },
      od
        ? { label: 'hy_sR1', sym: 'R_1 = x \\cdot R_f', num: `${N(r.aux.x)} \\cdot ${R(n.rf)}`, res: R(e.r1) }
        : { label: 'hy_sR1', sym: `R_1 = R_f \\cdot \\frac{V_H − V_L}{${hiSym} − V_{OL}}`, num: `${R(n.rf)} \\cdot \\frac{${VH} − ${VL}}{${VHi} − ${VOL}}`, res: R(e.r1) },
      { label: 'hy_sVth', sym: 'V_{th} = \\frac{V_H \\cdot R_f + V_{OL} \\cdot R_1}{R_f + R_1}',
        num: `\\frac{${VH} \\cdot ${R(n.rf)} + ${VOL} \\cdot ${R(e.r1)}}{${R(n.rf)} + ${R(e.r1)}}`, res: V(e.vth), note: 'hy_stepVth' },
    ];
  }
  const Vth = V(n.vth);
  const rfSym = `R_1 \\cdot \\frac{${hiSym} − V_{OL}}{V_H − V_L}`;
  const rfNum = `${R(n.r1)} \\cdot \\frac{${VHi} − ${VOL}}{${VH} − ${VL}}`;
  return [
    od
      ? { label: 'hy_sRf0', sym: `R_{f0} = ${rfSym}`, num: rfNum, res: R(r.aux.rf0) }
      : { label: 'hy_sRf', sym: `R_f = ${rfSym}`, num: rfNum, res: R(e.rf) },
    od && { label: 'hy_sM', sym: 'm = \\frac{V_{th} − V_{OL}}{V_H − V_L}', num: `\\frac{${Vth} − ${VOL}}{${VH} − ${VL}}`, res: N(r.aux.m) },
    od && root('m', signed(r.aux.m, N(r.aux.m)), 'R_1', R(n.r1), r.aux.rf0),
    { label: 'hy_sR2', sym: 'R_2 = \\frac{V_{th}}{\\frac{V_H − V_{th}}{R_1} − \\frac{V_{th} − V_{OL}}{R_f}}',
      num: `\\frac{${Vth}}{\\frac{${VH} − ${Vth}}{${R(n.r1)}} − \\frac{${Vth} − ${VOL}}{${R(e.rf)}}}`, res: R(e.r2) },
  ];
}

/** "R1 −1 %, Rf +1 %, Vref +2 %, IHYS +35 %": the corner of the tolerances a worst-case value comes from. */
function cornerText(mode, signs, tol) {
  const part = (name, s, x) => `${name} ${s > 0 ? '+' : '−'}${pctT(x, 2)}`;
  return Object.entries(signs).map(([k, s]) => {
    if (k === 'ref') return part(REF_NAME[mode], s, tol.tolV);
    return part(CORNER_NAME[k], s, k === 'i1' || k === 'ihys' ? tol.tolI : tol.tolR);
  }).join(', ');
}

function hySteps(r) {
  const n = r.net;
  const T = TH[r.mode];
  const od = r.out === 'od';
  const design = r.solve === 'design';
  const uv = r.mode === 'uvlo';
  const nameH = `V_{${T.hs}}`;
  const nameL = `V_{${T.ls}}`;
  const withStd = (key) => (design ? { labelRaw: `${t(key)} · ${t('hy_withStd')}` } : { label: key });
  const calculated = ['r1', 'r2', 'rf'].filter((k) => design && r.exact[k] !== null && k !== r.chosen);
  const list = design ? designSteps(r) : [];
  if (design) {
    list.push({
      labelRaw: `${t('hy_sStd')} (${r.series})`,
      sym: calculated.map((k) => `${R_SYM[k]} = ${tx(ohm(n[k], 6))}`).join(', \\quad '),
      note: 'hy_stepStd',
    });
  }
  list.push(
    thStep(n, od, 'H', nameH, r.vH, withStd(T.h)),
    { ...thStep(n, od, 'L', nameL, r.vL, withStd(T.l)), note: design && r.pin === 'fixed' ? 'hy_stepStop' : undefined },
    { label: T.hys, sym: `ΔV = ${nameH} − ${nameL}`, num: `${V(r.vH)} − ${V(r.vL)}`, res: V(r.hys) },
  );
  if (r.mode === 'inv') {
    list.push(
      { label: 'hy_noFb', sym: 'V_0 = V_{ref} \\cdot \\frac{R_2}{R_1 + R_2}', num: `${V(n.vref)} \\cdot \\frac{${R(n.r2)}}{${R(n.r1)} + ${R(n.r2)}}`, res: V(r.vNoFb) },
      { label: 'hy_iDiv', sym: 'I = \\frac{V_{ref}}{R_1 + R_2}', num: `\\frac{${V(n.vref)}}{${R(n.r1)} + ${R(n.r2)}}`, res: A(r.iDivA) },
    );
  } else if (r.mode === 'noninv' && n.r2 !== null) {
    list.push({ label: 'hy_noFb', sym: 'V_0 = V_{th} \\cdot (1 + \\frac{R_1}{R_2})', num: `${V(n.vth)} \\cdot (1 + \\frac{${R(n.r1)}}{${R(n.r2)}})`, res: V(r.vNoFb) });
  } else if (uv) {
    const [s, x] = r.pin === 'ihys' ? ['V_{EN}', n.ven] : ['V_{EN,r}', n.venR];
    list.push({ label: 'hy_iDivUv', sym: `I = \\frac{V_{start} − ${s}}{R_1}`, num: `\\frac{${V(r.vH)} − ${V(x)}}{${R(n.r1)}}`, res: A(r.iDivA) });
  }
  if (r.pinAtMax) {
    const Vm = V(r.pinAtMax.vinMax);
    list.push(r.pin === 'ihys'
      ? { label: 'hy_vPin', sym: 'V_{pin} = \\frac{\\frac{V_{in,max}}{R_1} + I_1 + I_{HYS}}{\\frac{1}{R_1} + \\frac{1}{R_2}}',
        num: `\\frac{\\frac{${Vm}}{${R(n.r1)}} + ${A(n.i1)} + ${A(n.ihys)}}{\\frac{1}{${R(n.r1)}} + \\frac{1}{${R(n.r2)}}}`, res: V(r.pinAtMax.vPin) }
      : { label: 'hy_vPin', sym: 'V_{pin} = V_{in,max} \\cdot \\frac{R_2}{R_1 + R_2}', num: `${Vm} \\cdot \\frac{${R(n.r2)}}{${R(n.r1)} + ${R(n.r2)}}`, res: V(r.pinAtMax.vPin) });
  }
  if (r.tol) {
    // The same formulas at the corners that give the lowest and the highest threshold.
    const corner = (which, end) => {
      const range = r.tol[which === 'H' ? 'vH' : 'vL'];
      const signs = end === 'min' ? range.atMin : range.atMax;
      const key = which === 'H' ? T.h : T.l;
      return thStep(cornerOf(n, signs, r.tol.tolR, r.tol.tolV, r.tol.tolI), od, which, `V_{${which === 'H' ? T.hs : T.ls},${end}}`, range[end],
        { labelRaw: `${t(key)}, ${t(end === 'min' ? 'hy_min' : 'hy_max')} (${cornerText(r.mode, signs, r.tol)})` });
    };
    list.push(corner('H', 'min'), corner('H', 'max'), corner('L', 'min'), corner('L', 'max'));
  }

  // What each symbol stands for: the inputs of this circuit and direction.
  const level = od ? [['V_{pu}', 'hy_vpu', 'vpu'], ['R_{pu}', 'hy_rpu', 'rpu']] : [['V_{OH}', 'hy_voh', 'voh']];
  const entered = (k) => n[k] !== null && (!design || k === r.chosen) && [R_SYM[k], R_LABEL[k][r.mode], k];
  let where;
  if (uv) {
    where = [
      ...(r.pin === 'ihys' ? [['V_{EN}', 'hy_ven', 'ven'], ['I_1', 'hy_i1', 'i1'], ['I_{HYS}', 'hy_ihys', 'ihys']] : [['V_{EN,r}', 'hy_venr', 'venr'], ['V_{EN,f}', 'hy_venf', 'venf']]),
      design && ['V_{start}', 'hy_fVStart', 'vstart'],
      design && r.pin === 'ihys' && ['V_{stop}', 'hy_fVStop', 'vstop'],
      entered('r1'), entered('r2'),
      r.pinAtMax && ['V_{in,max}', 'hy_vinmax', 'vinmax'],
    ];
  } else {
    where = [
      r.mode === 'inv' && ['V_{ref}', 'hy_vref', 'vref'],
      r.mode === 'noninv' && !(design && r.ref === 'free') && ['V_{th}', 'hy_vth', 'vth'],
      design && ['V_H', T.fh, 'vh'], design && ['V_L', T.fl, 'vl'],
      entered('r1'), entered('r2'), entered('rf'),
      ...level, ['V_{OL}', 'hy_vol', 'vol'],
    ];
  }
  return steps(list, { note: uv ? (r.pin === 'ihys' ? 'hy_noteUvIhys' : 'hy_noteUvFixed') : 'hy_noteCmp', refs: refsFor(r.mode), where });
}

/** Where the formulas come from: the current balance at the node, for the circuit shown. */
function derivation(r) {
  if (r.mode === 'uvlo') {
    return origin(r.pin === 'ihys'
      ? ['hy_orgUvIhys', { tex: '\\frac{V_{start} − V_{EN}}{R_1} + I_1 = \\frac{V_{EN}}{R_2} \\to V_{start} = V_{EN} + R_1 \\cdot (\\frac{V_{EN}}{R_2} − I_1)' }, 'hy_orgUvLimits']
      : ['hy_orgUvFixed', { tex: 'V_{pin} = V_{in} \\cdot \\frac{R_2}{R_1 + R_2} \\to V_{start} = V_{EN,r} \\cdot (1 + \\frac{R_1}{R_2})' }, 'hy_orgUvLimits']);
  }
  return origin(r.mode === 'inv'
    ? ['hy_orgInv', { tex: 'V_{+} = \\frac{\\frac{V_{ref}}{R_1} + \\frac{V_{out}}{R_{fb}}}{\\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_{fb}}}' }, 'hy_orgStates', 'hy_orgLimits']
    : ['hy_orgNoninv', { tex: '\\frac{V_{in} − V_{th}}{R_1} = \\frac{V_{th}}{R_2} + \\frac{V_{th} − V_{out}}{R_{fb}}' }, 'hy_orgStates', 'hy_orgLimits']);
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const note = (key, vars) => `<p class="note">${esc(t(key, vars))}</p>`;

function render(r) {
  if (!r.ok) return invalid(r.errors);
  const n = r.net;
  const T = TH[r.mode];
  const design = r.solve === 'design';
  const uv = r.mode === 'uvlo';
  const range = (x) => (x ? `${volt(x.min, 5)} … ${volt(x.max, 5)}` : '');
  const tolSub = (x) => (x ? t('hy_subTol', { min: volt(x.min), max: volt(x.max) }) : '');
  const sub = (...parts) => esc(parts.filter(Boolean).join(' · '));
  const dev = (d, want) => signedPct(d / want);
  const calculated = ['r1', 'r2', 'rf'].filter((k) => design && r.exact[k] !== null && k !== r.chosen);

  const head = design
    ? heroes([
      ...calculated.map((k) => [R_HERO[k], siHtml(n[k], 'Ω'), esc(t('hy_subStd', { es: r.series, x: ohm(r.exact[k]) }))]),
      r.mode === 'noninv' && r.ref === 'free' && ['hy_hVth', siHtml(n.vth, 'V'), esc(t('hy_subVth'))],
      [T.h, siHtml(r.vH, 'V'), sub(t('hy_subDev', { x: volt(r.exact.vH), d: dev(r.devH, r.exact.vH) }), tolSub(r.tol?.vH))],
      [T.l, siHtml(r.vL, 'V'), sub(r.target.vL === null ? t('hy_subStop') : t('hy_subDev', { x: volt(r.exact.vL), d: dev(r.devL, r.exact.vL) }), tolSub(r.tol?.vL))],
    ])
    : heroes([
      [T.h, siHtml(r.vH, 'V'), sub(tolSub(r.tol?.vH))],
      [T.l, siHtml(r.vL, 'V'), sub(tolSub(r.tol?.vL))],
      [T.hys, siHtml(r.hys, 'V'), sub(tolSub(r.tol?.hys))],
    ]);

  const pin = r.pinAtMax;
  const warn = messages('warn', r.warnings, {
    hy_latch: { v: volt(r.vL) },
    hy_rpuBig: { p: pctT(r.rpuShare ?? 0), lim: pctT(RPU_SHARE) },
    hy_rfHigh: { rf: ohm(n.rf ?? 0), lim: ohm(RF_HIGH_OHM) },
    hy_uvStop: { v: volt(r.vL) },
    hy_pinOver: { vin: volt(pin?.vinMax ?? 0), v: volt(pin?.vPin ?? 0), lim: volt(pin?.vPinMax ?? 0) },
  });

  // Each line names what is compared and shows the comparison; the two hints pass with a caution, never fail.
  const cmp = (left, pass, right) => `${left} ${pass ? '≤' : '>'} ${right}`;
  const atMax = pin ? t('hy_at', { vin: volt(pin.vinMax) }) : '';
  const list = block('hy_checks', checks([
    [r.hys > 0, esc(t(T.hys)), esc(`${volt(r.hys)} ${r.hys > 0 ? '>' : '≤'} 0 V`)],
    r.rpuShare !== null && [r.rpuShare <= RPU_SHARE ? true : 'warn', esc(t('hy_ckRpu')), esc(cmp(pctT(r.rpuShare), r.rpuShare <= RPU_SHARE, pctT(RPU_SHARE)))],
    !uv && [n.rf <= RF_HIGH_OHM ? true : 'warn', esc(t('hy_ckRf')), esc(cmp(ohm(n.rf), n.rf <= RF_HIGH_OHM, ohm(RF_HIGH_OHM)))],
    pin && [pin.ok, esc(t('hy_vPin')), esc(pin.ok === null
      ? `${volt(pin.vPin)} · ${atMax} · ${t('hy_ckNoLimit')}`
      : `${cmp(volt(pin.vPin), pin.ok, volt(pin.vPinMax))} · ${atMax}`)],
  ]));

  const tag = (k) => (design ? ` (${t(k === r.chosen ? 'hy_tagChosen' : 'hy_tagStd')})` : '');
  const withDev = (x, d, want) => (design && want !== null ? `${volt(x, 5)} (${t('hy_dev')} ${dev(d, want)})` : volt(x, 5));
  const values = rows([
    ...['r1', 'r2', 'rf'].filter((k) => n[k] !== null).map((k) => [R_HERO[k], esc(`${ohm(n[k])}${tag(k)}`)]),
    r.out === 'od' && ['hy_rpu', esc(ohm(n.rPu))],
    r.mode === 'noninv' && ['hy_hVth', esc(`${volt(n.vth, 5)}${design && r.ref === 'free' ? ` (${t('hy_tagCalc')})` : ''}`)],
    [T.h, esc(withDev(r.vH, r.devH, design ? r.exact.vH : null)), true],
    [T.l, esc(withDev(r.vL, r.devL, design && r.target.vL !== null ? r.exact.vL : null)), true],
    [T.hys, esc(volt(r.hys, 5)), true],
    !uv && ['hy_centre', esc(volt(r.centre, 5))],
    r.vNoFb !== null && ['hy_noFb', esc(volt(r.vNoFb, 5))],
    r.iDivA !== null && [uv ? 'hy_iDivUv' : 'hy_iDiv', esc(si(r.iDivA, 'A'))],
    r.rpuShare !== null && ['hy_share', esc(pctT(r.rpuShare))],
    pin && ['hy_vPin', esc(`${volt(pin.vPin)} · ${t('hy_at', { vin: volt(pin.vinMax) })}`)],
  ]);
  const results = design
    ? block(t('hy_blkStd', { es: r.series }), values, true)
      + block('hy_blkExact', rows([
        ...calculated.map((k) => [R_STEP[k], esc(ohm(r.exact[k], 6))]),
        r.mode === 'noninv' && r.ref === 'free' && ['hy_sVth', esc(volt(r.exact.vth, 6))],
        [T.h, esc(`${volt(r.exact.vH, 6)}${r.target.vH !== null ? ` (${t('hy_target')})` : ''}`)],
        [T.l, esc(`${volt(r.exact.vL, 6)}${r.target.vL !== null ? ` (${t('hy_target')})` : ''}`)],
      ]))
    : block('results', values);

  const ihysPin = r.pin === 'ihys';
  const moved = (x) => (x > 0 ? `±${pctT(x, 2)}` : t('hy_none'));
  const tol = r.tol
    ? block('hy_blkTol', rows([
      [T.h, esc(range(r.tol.vH)), true],
      [T.l, esc(range(r.tol.vL)), true],
      [T.hys, esc(range(r.tol.hys))],
      // What was moved: the pin currents are named for the one pin type that has them.
      ['hy_tolCorners', esc(t(ihysPin ? 'hy_tolSetI' : 'hy_tolSet', { r: moved(r.tol.tolR), name: REF_NAME[r.mode], v: moved(r.tol.tolV), i: moved(r.tol.tolI) }))],
    ]) + note(ihysPin ? 'hy_tolNoteIhys' : 'hy_tolNote', { n: String(r.tol.corners) }))
    : '';

  return head + warn + list + hySteps(r) + derivation(r) + results + tol + (uv ? note('hy_notePin') : '');
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const isUv = (v) => v.mode === 'uvlo';
const isCmp = (v) => !isUv(v);
const isNon = (v) => v.mode === 'noninv';
const isInv = (v) => isCmp(v) && !isNon(v);
const isAnalyze = (v) => v.solve === 'analyze';
const isDesign = (v) => !isAnalyze(v);
const isOd = (v) => v.out === 'od';
const hasR2 = (v) => v.ref === 'fixed';
const isIhys = (v) => v.ut === 'ihys';
const given = (x) => (Number.isFinite(x) ? x : undefined);

// Examples from the source documents: every field the calculation uses is set, so an example does not depend on what was entered before.
const CLEAR = { ser: DEFAULT_SERIES, tolr: '', tolv: '', toli: '' };
const EXAMPLES = {
  tidu: { mode: 'inv', solve: 'design', out: 'pp', voh: 5, vol: 0, vref: 5, vh: 2.7, vl: 2.3, r2: '100k', ...CLEAR },
  snoa: { mode: 'inv', solve: 'design', out: 'od', vpu: 3, rpu: '100k', vol: 0, vref: 3, vh: 2.5, vl: 2.2, r2: '500k', ...CLEAR },
  sboa: { mode: 'noninv', solve: 'design', ref: 'free', out: 'od', vpu: 3, rpu: '100k', vol: 0, vh: 1.7, vl: 1.3, rf: '2M', ...CLEAR },
  tps: { mode: 'uvlo', solve: 'design', ut: 'ihys', ven: 1.2, i1: 1.2, ihys: 3.4, vstart: 8, vstop: 6.25, vinmax: '', vpinmax: '', ...CLEAR },
  // The two resistors the datasheet goes on with.
  tpsa: { mode: 'uvlo', solve: 'analyze', ut: 'ihys', ven: 1.2, i1: 1.2, ihys: 3.4, r1: '523k', r2: '84k5', vinmax: '', vpinmax: '', ...CLEAR },
};

const volts = (key, label, def, extra = {}) => ({ key, type: 'number', label, default: def, units: ['V'], ...extra });
const ohms = (key, label, def, extra = {}) => ({ key, type: 'number', label, default: def, units: ['ohm'], si: true, ...extra });

export default {
  id: 'hysteresis',
  strings,
  // Parameter plot (ui/sweep.js): results that can be drawn against one input.
  plot: {
    // First in each list is what the plot opens with: the feedback resistor against a wanted threshold in design,
    // the hysteresis against the feedback resistor in analysis.
    x: ['rf', 'vh', 'vl', 'vstart', 'vstop', 'r1', 'r2', 'vref', 'vth', 'voh', 'vpu', 'rpu', 'venr', 'venf', 'ven', 'i1', 'ihys'],
    y: [
      // The exact value of a resistor the design calculates (not of the one the reader chose).
      ...['rf', 'r1', 'r2'].map((k) => ({ key: k, label: { r1: 'hy_pR1', r2: 'hy_pR2', rf: 'hy_pRf' }[k], unit: 'Ω', get: (r) => (r.exact && r.chosen !== k ? r.exact[k] : NaN) })),
      { key: 'hys', label: 'hy_pHys', unit: 'V', get: (r) => r.hys },
      { key: 'vh', label: 'hy_pVh', unit: 'V', get: (r) => r.vH },
      { key: 'vl', label: 'hy_pVl', unit: 'V', get: (r) => r.vL },
    ],
  },
  diagram,
  render,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'mode', type: 'choice', label: 'hy_mode', default: 'inv', info: 'hy_modeInfo',
          options: [{ value: 'inv', label: 'hy_mInv' }, { value: 'noninv', label: 'hy_mNoninv' }, { value: 'uvlo', label: 'hy_mUvlo' }] },
        { key: 'solve', type: 'choice', label: 'hy_solve', default: 'design', info: 'hy_solveInfo',
          options: [{ value: 'design', label: 'hy_sDesign' }, { value: 'analyze', label: 'hy_sAnalyze' }] },
        { key: 'ex', type: 'select', label: 'hy_ex', default: 'none', info: 'hy_exInfo',
          options: [
            { value: 'none', label: 'hy_exNone' },
            { value: 'tidu', label: 'hy_exTidu', set: EXAMPLES.tidu },
            { value: 'snoa', label: 'hy_exSnoa', set: EXAMPLES.snoa },
            { value: 'sboa', label: 'hy_exSboa', set: EXAMPLES.sboa },
            { value: 'tps', label: 'hy_exTps', set: EXAMPLES.tps },
            { value: 'tpsa', label: 'hy_exTpsA', set: EXAMPLES.tpsa },
          ] },
      ],
    },
    {
      title: 'hy_secOut',
      show: isCmp,
      fields: [
        { key: 'out', type: 'choice', label: 'hy_out', default: 'pp', info: 'hy_outInfo',
          options: [{ value: 'pp', label: 'hy_oPp' }, { value: 'od', label: 'hy_oOd' }] },
        volts('voh', 'hy_voh', 5, { info: 'hy_vohInfo', show: (v) => !isOd(v) }),
        volts('vpu', 'hy_vpu', 5, { show: isOd }),
        ohms('rpu', 'hy_rpu', '10k', { info: 'hy_rpuInfo', show: isOd }),
        volts('vol', 'hy_vol', 0, { valid: 'nonneg', info: 'hy_volInfo' }),
      ],
    },
    {
      title: 'hy_secTh',
      show: isCmp,
      fields: [
        volts('vref', 'hy_vref', 5, { info: 'hy_vrefInfo', show: isInv }),
        { key: 'ref', type: 'choice', label: 'hy_ref', default: 'free', info: 'hy_refInfo', show: isNon,
          options: [{ value: 'free', label: 'hy_rFree' }, { value: 'fixed', label: 'hy_rFixed' }] },
        volts('vth', 'hy_vth', 1.2, { info: 'hy_vthInfo', show: (v) => isNon(v) && (isAnalyze(v) || hasR2(v)) }),
        volts('vh', (v) => TH[modeOf(v)].fh, 2.7, { show: isDesign }),
        volts('vl', (v) => TH[modeOf(v)].fl, 2.3, { show: isDesign }),
      ],
    },
    {
      title: 'hy_secPin',
      show: isUv,
      fields: [
        { key: 'ut', type: 'choice', label: 'hy_ut', default: 'fixed', info: 'hy_utInfo',
          options: [{ value: 'fixed', label: 'hy_uFixed' }, { value: 'ihys', label: 'hy_uIhys' }] },
        volts('venr', 'hy_venr', 1.2, { show: (v) => !isIhys(v) }),
        volts('venf', 'hy_venf', 1.1, { info: 'hy_venfInfo', show: (v) => !isIhys(v) }),
        volts('ven', 'hy_ven', 1.2, { show: isIhys }),
        { key: 'i1', type: 'number', label: 'hy_i1', default: 1.2, units: ['uA', 'mA'], valid: 'nonneg', info: 'hy_i1Info', show: isIhys },
        { key: 'ihys', type: 'number', label: 'hy_ihys', default: 3.4, units: ['uA', 'mA'], info: 'hy_ihysInfo', show: isIhys },
        volts('vstart', 'hy_fVStart', 8, { show: isDesign }),
        volts('vstop', 'hy_fVStop', 6.25, { show: (v) => isDesign(v) && isIhys(v) }),
        volts('vinmax', 'hy_vinmax', '', { optional: true, info: 'hy_vinmaxInfo' }),
        volts('vpinmax', 'hy_vpinmax', '', { optional: true, info: 'hy_vpinmaxInfo' }),
      ],
    },
    {
      title: 'hy_secR',
      fields: [
        ohms('r1', (v) => R_LABEL.r1[modeOf(v)], '100k', { show: (v) => isAnalyze(v) || (isNon(v) && hasR2(v)) }),
        ohms('r2', (v) => R_LABEL.r2[modeOf(v)], '100k', { show: (v) => (isUv(v) ? isAnalyze(v) || !isIhys(v) : isInv(v) || (isAnalyze(v) && hasR2(v))) }),
        ohms('rf', 'hy_rfLbl', '576k', { show: (v) => isCmp(v) && (isAnalyze(v) || (isNon(v) && !hasR2(v))) }),
        { key: 'ser', type: 'select', label: 'hy_ser', default: DEFAULT_SERIES, info: 'hy_serInfo', options: SERIES_OPTS, show: isDesign },
      ],
    },
    {
      title: 'hy_secTol',
      optional: true,
      fields: [
        { key: 'tolr', type: 'number', label: 'hy_tolr', default: '', optional: true, valid: 'nonneg', max: 50, units: ['pct'], info: 'hy_tolrInfo',
          presets: [0.1, 0.5, 1, 5].map((x) => ({ label: `${x} %`, value: x })) },
        { key: 'tolv', type: 'number', label: (v) => (isUv(v) ? 'hy_tolvPin' : 'hy_tolvRef'), default: '', optional: true, valid: 'nonneg', max: 50, units: ['pct'], info: 'hy_tolvInfo' },
        // Only a pin with a hysteresis current has pin currents.
        { key: 'toli', type: 'number', label: 'hy_toli', default: '', optional: true, valid: 'nonneg', max: 90, units: ['pct'], info: 'hy_toliInfo', show: (v) => isUv(v) && isIhys(v) },
      ],
    },
  ],

  compute(v, u) {
    return hysteresis({
      mode: v.mode,
      solve: v.solve,
      out: v.out,
      voh: v.voh,
      vpu: v.vpu,
      rpuOhm: v.rpu,
      vol: v.vol,
      vref: v.vref,
      vth: v.vth,
      ref: v.ref,
      vH: v.vh,
      vL: v.vl,
      r1Ohm: v.r1,
      r2Ohm: v.r2,
      rfOhm: v.rf,
      pin: v.ut,
      venR: v.venr,
      venF: v.venf,
      ven: v.ven,
      i1A: v.i1 * (I_MUL[u.i1] ?? NaN),
      ihysA: v.ihys * (I_MUL[u.ihys] ?? NaN),
      vStart: v.vstart,
      vStop: v.vstop,
      vinMax: given(v.vinmax), // optional fields left empty
      vPinMax: given(v.vpinmax),
      series: v.ser,
      tolR: Number.isFinite(v.tolr) ? v.tolr / 100 : undefined,
      tolV: Number.isFinite(v.tolv) ? v.tolv / 100 : undefined,
      // A value left in the field while it is hidden (another circuit or pin type) is not passed on.
      tolI: isUv(v) && isIhys(v) && Number.isFinite(v.toli) ? v.toli / 100 : undefined,
    });
  },
};
