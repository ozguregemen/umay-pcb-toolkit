import { uart, frameBits, SAMPLES, DATA_BITS, PARITIES, VOTE, HIGHLIGHT_ERR, BAUD_CLOCKS_HZ } from '../engine/uart.js';
import { heroes, rows, block, steps, origin, messages, invalid, checks } from '../ui/calculator.js';
import { tx } from '../ui/math.js';
import { fmt, si, esc } from '../ui/format.js';
import { t, locale } from '../i18n.js';
import { svg, text, path, poly, rect } from '../ui/svg.js';

const strings = {
  tr: {
    ua_ex: 'Örnek',
    ua_exInfo: 'Bir örnek seçildiğinde alanlar örneğin değerleriyle doldurulur; sonra istediğiniz alanı değiştirebilirsiniz.',
    ua_exNone: 'Örnek seçin…',
    ua_exM16: 'Microchip ATmega: 16 MHz, 115200 bit/s, bit başına 16 örnek',
    ua_exM8: 'Microchip ATmega: 16 MHz, 115200 bit/s, çift hız (8 örnek)',
    ua_exX11: 'Microchip ATmega: 11,0592 MHz kristal, 115200 bit/s',
    ua_exTi: 'TI TL16C550C: 1,8432 MHz, 9600 bit/s',
    ua_exFrac: 'Kesirli bölücü (tinyAVR 1-series, 1/64 adım): 16 MHz, 115200 bit/s',
    ua_secGen: 'Baud hızı üreteci',
    ua_f: 'Saat frekansı (fclk)',
    ua_fInfo: 'Baud hızı üretecine giren saatin frekansı: ATmega’da fOSC, tinyAVR 1-series’te fCLK_PER, TL16C550C’de XIN frekansı. Saat bir ön bölücüden geçiyorsa bölünmüş frekansı girin.',
    ua_baud: 'Hedef baud hızı (f0)',
    ua_s: 'Bit başına örnek sayısı (S)',
    ua_s16: '16 (olağan)',
    ua_s8: '8 (çift hız)',
    ua_sInfo: 'Baud hızı üreteci saati S · DIV’e böler; alıcı da her biti S örnekle değerlendirir. Olağan kipte S = 16’dır. Çift hız kipinde (ATmega’da U2X biti) S = 8 olur: aynı saat iki kat ince adımlarla bölünür, buna karşılık alıcının kabul ettiği hız aralığı daralır.',
    ua_div: 'Bölücünün adımı (1/k)',
    ua_div1: 'Tam sayı bölücü (k = 1)',
    ua_div8: 'Kesirli bölücü: 1/8 adım',
    ua_div16: 'Kesirli bölücü: 1/16 adım',
    ua_div32: 'Kesirli bölücü: 1/32 adım',
    ua_div64: 'Kesirli bölücü: 1/64 adım',
    ua_divInfo: 'Tam sayı bölücüde DIV yalnızca tam sayı olabilir: ATmega’da DIV = UBRR + 1, TL16C550C’de DIV = bölen (divisor) yazmaçlarının değeri. Kesirli bölücüde DIV = M / k’dir; M tam sayıdır ve bölücü 1/k’lik adımlarla ayarlanır. tinyAVR 1-series’te k = 64’tür ve M, BAUD yazmacının değeridir (en düşük altı bit kesir kısmıdır).',
    ua_nmax: 'En büyük bölücü değeri (DIVmax)',
    ua_nmaxInfo: 'İsteğe bağlı: DIV’in alabileceği en büyük değer. ATmega’da 4096 (UBRR = 0…4095), TL16C550C’de 65535, tinyAVR 1-series’te 65535 / 64 = 1023,984375 (BAUD yazmacı en çok 65535). Boş bırakılırsa üst sınır uygulanmaz.',
    ua_secFrame: 'Çerçeve',
    ua_data: 'Veri biti sayısı',
    ua_par: 'Eşlik biti',
    ua_parNone: 'Yok',
    ua_parEven: 'Çift',
    ua_parOdd: 'Tek',
    ua_parInfo: 'Eşlik biti çerçeveyi bir bit uzatır (D = veri biti sayısı + eşlik biti). Alıcının son örneklediği bit başlangıç kenarından o kadar uzaklaşır ve kabul ettiği hız aralığı daralır. Eşliğin çift ya da tek olması bu hesabı değiştirmez.',
    ua_secTol: 'Hata bütçesi',
    ua_tol: 'Bu cihazın saat toleransı (±t1)',
    ua_tolInfo: 'Bu cihazın saat frekansının anma değerinden en büyük sapması: başlangıç toleransı, sıcaklık ve yaşlanma birlikte. Kristaller ppm ile, iç RC osilatörler yüzde ile verilir; birimi alanın yanından seçin (100 ppm = %0,01). Boş bırakılırsa 0 alınır.',
    ua_oth: 'Karşı ucun toplam hatası (±t2)',
    ua_othInfo: 'Karşı ucun gerçek baud hızının hedef hızdan en büyük sapması: kendi bölücü hatası ile kendi saat toleransı birlikte. Boş bırakılırsa 0 alınır: karşı uç tam hedef hızda çalışıyor kabul edilir.',

    ua_hBaud: 'Gerçek baud hızı',
    ua_hErr: 'Baud hızı hatası',
    ua_subReg: 'DIV = {div} (bir eksiğini saklayan yazmaçta {reg})',
    ua_subM: 'M = {m} · DIV = {div}',
    ua_subTarget: 'hedef {x}',
    ua_checks: 'Kontroller',
    ua_ckHl: 'Bölücü hatası |ε| (bilgi: Microchip tabloları {lim} değerinin altındaki ayarları vurgular)',
    ua_ckRec: 'Bu ucun en kötü hatası |ε| + t1 (veri sayfasının önerdiği en büyük alıcı hatasına göre)',
    ua_ckRx: 'Bu cihaz alırken: gelen hız / bu cihazın hızı',
    ua_ckTx: 'Karşı uç alırken: bu cihazın hızı / karşı ucun hızı',
    ua_ckTxSame: 'Karşı uç alırken (aynı türden alıcı varsayılır: S = {s}, D = {d}): bu cihazın hızı / karşı ucun hızı',
    ua_margin: 'kalan pay {x}',

    ua_rIdeal: 'İdeal bölücü fclk / (S · f0)',
    ua_rM: 'Bölücü ayarı M (DIV = M / {k})',
    ua_rDiv: 'Bölücü DIV',
    ua_rReg: 'DIV − 1 (bölücünün bir eksiğini saklayan UART’larda yazmaç değeri; ATmega’da UBRR)',
    ua_rBit: 'Bit süresi',
    ua_rOther: 'Öteki komşu ayar',
    ua_rounding: 'ideal değeri yuvarlamak bu ayarı verirdi',
    ua_limit: 'sınırda',
    ua_rMax: 'Bu saatle en yüksek baud hızı (DIV = 1)',
    ua_rMin: 'En düşük baud hızı (DIV = DIVmax)',
    ua_blkLink: 'Alıcının kabul ettiği aralık ve bağlantı',
    ua_rFrame: 'Çerçeve',
    ua_frame: '1 başlangıç biti + {n} veri biti + bitiş biti · D = {d}',
    ua_frameP: '1 başlangıç biti + {n} veri biti + eşlik biti ({p}) + bitiş biti · D = {d}',
    ua_rSlow: 'Kabul edilen en yavaş gelen hız Rslow',
    ua_rFast: 'Kabul edilen en hızlı gelen hız Rfast',
    ua_rRec: 'Önerilen en büyük alıcı hatası (veri sayfası tablosu)',
    ua_rOwn: 'Bu ucun en kötü hatası |ε| + t1',
    ua_rMismatch: 'İki uç arasındaki en büyük fark',
    ua_noteSame: 'Karşı ucun alıcısı bu cihazınkiyle aynı türden kabul edilir: bit başına {s} örnek, D = {d} ve aynı örnekleme düzeni. Karşı uç farklı çalışıyorsa onun sınırlarını kendi veri sayfasından alın.',
    ua_noteTol0: 'Bu cihazın saat toleransı 0 alındı (alan boş ya da 0): saat tam anma frekansında kabul edilir.',
    ua_noteOth0: 'Karşı ucun hatası 0 alındı (alan boş ya da 0): karşı uç tam hedef baud hızında kabul edilir.',
    ua_noteIdeal: 'Bu sınırlar ideal bir sinyal içindir; kenarlar yavaşladıkça ya da kablo uzadıkça kullanılabilir örnekleme penceresi daralır. Maxim’in 2141 numaralı uygulama notu, 8 veri biti ve 16× örnekleyen bir alıcı için iki uç arasındaki toplam farka, sorunsuz bir bağlantıda yaklaşık ±%3,3, zorlu bir bağlantıda ±%2 kadar yer ayırır.',
    ua_blkTable: 'Standart baud hızları ({f}, S = {s})',
    ua_tBaud: 'Hedef (bit/s)',
    ua_tActual: 'Gerçek (bit/s)',
    ua_tErr: 'Hata',
    ua_tNote: 'Gölgeli ve ✓ işaretli satırlar: hata {lim} değerinin altında (Microchip tablolarının vurguladığı ayarlar). “{tag}”: hedef bu saat ve bölücüyle elde edilemez; satır, bölücünün sınır değerinde verdiği en yakın hızı gösterir. Girdiğiniz hedef hız tablodaysa kalın yazılır.',
    ua_tNoteXtal: 'Seçilen hızda bölücü hatası {lim} değerinin altında değil. Standart baud hızlarının tam katı olan saat frekansları bölücüyü tam sayı yapar: Microchip tablolarındaki {list} MHz (hepsi 16 × 115200 Hz’in katıdır) 115200 bit/s’ye kadarki standart hızlarda hatasız bölünür.',

    ua_sIdeal: 'İdeal bölücü',
    ua_sIdealM: 'İdeal M değeri',
    ua_stepIdeal: 'Tam sayı değil: altındaki ve üstündeki iki ayar denenir.',
    ua_stepWhole: 'Tam sayı: bu ayar hedef hızı hatasız verir.',
    ua_stepHigh: 'Bölücünün alt sınırının altında (DIV en az 1 olabilir): bölücü alt sınırında alınır; bu, saatin verebildiği en yüksek hızdır.',
    ua_stepLow: 'En büyük bölücü değerinin üstünde: bölücü üst sınırında alınır; bu, bu ayarla elde edilebilen en düşük hızdır.',
    ua_sCandRate: '{name} = {n} ile baud hızı',
    ua_sCandErr: '{name} = {n} ile hata',
    ua_sPick: 'Seçilen ayar',
    ua_stepPick: 'İki komşudan, hatasının büyüklüğü küçük olan, yani hızı hedefe daha yakın olan alınır. Bu, ideal değeri yuvarlamakla her zaman aynı sonucu vermez: hız DIV ile değil, 1/DIV ile orantılıdır. Eşitlikte küçük olan bölücü alınır.',
    ua_sReg: 'Yazmaç değeri (bölücünün bir eksiğini saklayan UART’larda)',
    ua_sRec: 'Önerilen en büyük alıcı hatası (S = {s}, D = {d})',
    ua_stepRec: 'Veri sayfasındaki tablodan okunur, hesaplanmaz: tablo bu değeri, toplam hatanın alıcı ile verici arasında eşit paylaşıldığı varsayımıyla verir.',
    ua_sRxMin: 'Bu cihaz alırken en küçük oran (karşı uç en yavaş, bu cihaz en hızlı)',
    ua_sRxMax: 'Bu cihaz alırken en büyük oran (karşı uç en hızlı, bu cihaz en yavaş)',
    ua_sTxMin: 'Karşı uç alırken en küçük oran (bu cihaz en yavaş, karşı uç en hızlı)',
    ua_sTxMax: 'Karşı uç alırken en büyük oran (bu cihaz en hızlı, karşı uç en yavaş)',
    ua_stepNoTol: 'İki tolerans da 0 alındığı için oran tek bir değerdir.',
    ua_wK: 'birim başına bölücü adımı sayısı',
    ua_wD: 'veri biti sayısı + eşlik biti',
    ua_wVote: 'alıcının çoğunluk oylamasındaki ilk ve ortadaki örneğin numarası (S = 16: 8 ve 9; S = 8: 4 ve 5)',
    ua_note: 'Hesaba katılmayanlar: saatlerin titreşimi (jitter), kenarların yükselme ve düşme süreleri, kablonun ve hat sürücülerinin etkisi, alıcının girişindeki kısa darbe (glitch) süzgeci, otomatik baud hızı algılama ve karşı ucun alıcısı farklı çalışıyorsa onun kendi sınırları. Alıcı sınırları Microchip AVR veri sayfalarındaki örnekleme düzeni içindir: alıcı başlangıç kenarında eşzamanlanır ve her bitin ortasındaki üç örnekle çoğunluk oylaması yapar.',
    ua_orgGen: 'UART hatta saat taşımaz: verici de alıcı da bit süresini kendi saatinden sayarak üretir. Baud hızı üreteci saati DIV’e böler ve her bite bölünmüş saatin S vuruşunu ayırır; bir bit bu yüzden S · DIV saat periyodu sürer. DIV yalnızca belirli adımlarla ayarlanabildiği için elde edilen hız hedeften ε kadar sapar:',
    ua_orgRx: 'Alıcı her çerçevede başlangıç bitinin düşen kenarında yeniden eşzamanlanır ve sonraki örnekleri kendi saatiyle sayar; her bitin değerini ortasındaki üç örneğin çoğunluğu belirler. İki ucun hızı farklıysa örnekleme noktası her bitte biraz daha kayar; kayma son örneklenen bitte, yani bitiş bitinde en büyüktür. İki sınır, örnek aralıklarıyla yapılan bir sayımı ifade eder: yavaş bir vericide bitiş bitinin ilk oylama örneği (SF) bit başlamadan gelmemeli, hızlı bir vericide ortadaki oylama örneği (SM) bit bittikten sonra gelmemelidir. Gelen hızın alıcının kendi hızına oranı olarak yazıldığında:',
    ua_orgLimits: 'Sınırlar ideal bir sinyal içindir: kenarlar dik, hat gürültüsüz, iki saat de kararlı kabul edilir; başlangıç kenarının bir örnek aralığına kadar geç görülmesi hesaba katılmıştır. Gerçek bir bağlantıda yavaş kenarlar, kablo ve titreşim örnekleme penceresini daraltır; bu yüzden aralığın tamamı kullanılmaz ve hata iki uç arasında paylaştırılır.',

    warn_ua_baudHigh: 'Hedef baud hızı bu saatin verebildiği en yüksek hızın üstünde: bölücü 1’in altına inemez (hedef için {div} gerekirdi) ve sınırında alındı. Bu saat ve örnek sayısıyla en yüksek baud hızı {max} olur (fclk / S); hata ve aşağıdaki kontroller bu hız içindir. Hedefe ulaşmak için daha yüksek bir saat frekansı seçin; bit başına 16 örnek kullanılıyorsa çift hız en yüksek hızı ikiye katlar.',
    warn_ua_baudLow: 'Hedef baud hızı bu ayarla elde edilebilen en düşük hızın altında: gereken bölücü ({div}) en büyük bölücü değerini ({nmax}) aşıyor ve bölücü sınırında alındı. Bu ayarla en düşük baud hızı {min} olur; hata ve aşağıdaki kontroller bu hız içindir. Hedefe ulaşmak için daha düşük bir saat frekansı seçin.',
    warn_ua_rxFail: 'Bu cihaz karşı ucun gönderdiğini güvenle alamaz: gelen hızın bu cihazın hızına oranı {r}, alıcının kabul ettiği aralık ise {slow} … {fast}. Bölücü hatasını küçültün (başka bir saat frekansı, çift hız ya da kesirli bölücü) ya da toleransları daraltın.',
    warn_ua_txFail: 'Karşı uç bu cihazın gönderdiğini güvenle alamaz (aynı türden bir alıcı varsayımıyla): bu cihazın hızının karşı ucun hızına oranı {r}, alıcının kabul ettiği aralık ise {slow} … {fast}. Bölücü hatasını küçültün ya da toleransları daraltın.',
    err_ua_positive: 'Saat frekansı ve hedef baud hızı sıfırdan büyük olmalı; en büyük bölücü değeri girildiyse o da.',
    err_ua_option: 'Geçersiz seçenek: bit başına örnek sayısı 16 ya da 8; bölücü adımı 1, 1/8, 1/16, 1/32 ya da 1/64; veri biti sayısı 5 ile 9 arasında; eşlik biti yok, çift ya da tek olabilir.',
    err_ua_nmax: 'En büyük bölücü değeri en az 1 olmalı: bölücü 1’in altına inemez.',
    err_ua_tol: 'Tolerans %0 ya da daha büyük ve %100’den küçük olmalı.',
    err_ua_range: 'Bu değerlerle sonuç sayı aralığının dışına çıkıyor; girdileri kontrol edin.',

    ua_pRx: 'Bu cihaz alırken kalan pay',
    ua_pTx: 'Karşı uç alırken kalan pay',

    ua_dgAria: 'Bir UART çerçevesi: başlangıç biti, veri bitleri, varsa eşlik biti ve bitiş biti. Altında, alıcının her bitte çoğunluk oylaması için aldığı üç örnek: iki ucun hız farkı örnekleme noktasını her bitte biraz daha kaydırır; kayma bitiş bitinde en büyüktür',
    ua_dgTitle: 'gelen çerçeve ve alıcının örnekleri',
    ua_dgStart: 'başlangıç',
    ua_dgStop: 'bitiş',
    ua_dgPar: 'eşlik',
    ua_dgRx: 'Bu cihaz alırken',
    ua_dgTx: 'Karşı uç alırken',
    ua_dgDrift: 'bitiş bitinde kayma {x} bit',
    ua_dgLegend: 'oylamaya giren üç örnek ({n} örnekten {a}, {b} ve {c} numaralılar)',
  },
  en: {
    ua_ex: 'Example',
    ua_exInfo: 'Picking an example fills the fields with its values; change any of them afterwards.',
    ua_exNone: 'Pick an example…',
    ua_exM16: 'Microchip ATmega: 16 MHz, 115200 bit/s, 16 samples per bit',
    ua_exM8: 'Microchip ATmega: 16 MHz, 115200 bit/s, double speed (8 samples)',
    ua_exX11: 'Microchip ATmega: 11.0592 MHz crystal, 115200 bit/s',
    ua_exTi: 'TI TL16C550C: 1.8432 MHz, 9600 bit/s',
    ua_exFrac: 'Fractional divider (tinyAVR 1-series, steps of 1/64): 16 MHz, 115200 bit/s',
    ua_secGen: 'Baud rate generator',
    ua_f: 'Clock frequency (fclk)',
    ua_fInfo: 'The frequency of the clock that feeds the baud rate generator: fOSC on an ATmega, fCLK_PER on the tinyAVR 1-series, the XIN frequency of a TL16C550C. If the clock passes through a prescaler, enter the divided frequency.',
    ua_baud: 'Target baud rate (f0)',
    ua_s: 'Samples per bit (S)',
    ua_s16: '16 (normal)',
    ua_s8: '8 (double speed)',
    ua_sInfo: 'The baud rate generator divides the clock by S · DIV, and the receiver judges every bit from S samples. Normal mode is S = 16. In double-speed mode (the U2X bit of an ATmega) S = 8: the same clock is divided in steps twice as fine, but the range of rates the receiver accepts gets narrower.',
    ua_div: 'Divider step (1/k)',
    ua_div1: 'Integer divider (k = 1)',
    ua_div8: 'Fractional divider: steps of 1/8',
    ua_div16: 'Fractional divider: steps of 1/16',
    ua_div32: 'Fractional divider: steps of 1/32',
    ua_div64: 'Fractional divider: steps of 1/64',
    ua_divInfo: 'An integer divider takes whole numbers only: DIV = UBRR + 1 on an ATmega, DIV = the value of the divisor latches on a TL16C550C. With a fractional divider DIV = M / k: M is a whole number and the divider moves in steps of 1/k. On the tinyAVR 1-series k = 64 and M is the value of the BAUD register (its six least significant bits are the fraction).',
    ua_nmax: 'Largest divider value (DIVmax)',
    ua_nmaxInfo: 'Optional: the largest value DIV can take. 4096 on an ATmega (UBRR = 0…4095), 65535 on a TL16C550C, 65535 / 64 = 1023.984375 on the tinyAVR 1-series (BAUD register up to 65535). Left empty, there is no upper limit.',
    ua_secFrame: 'Frame',
    ua_data: 'Data bits',
    ua_par: 'Parity bit',
    ua_parNone: 'None',
    ua_parEven: 'Even',
    ua_parOdd: 'Odd',
    ua_parInfo: 'A parity bit makes the frame one bit longer (D = data bits + parity bit). The last bit the receiver samples then lies that much further from the start edge, and the range of rates it accepts gets narrower. Even or odd makes no difference to this calculation.',
    ua_secTol: 'Error budget',
    ua_tol: 'Clock tolerance of this device (±t1)',
    ua_tolInfo: 'The largest deviation of this device’s clock frequency from its nominal value: initial tolerance, temperature and ageing together. Crystals are specified in ppm, internal RC oscillators in percent; pick the unit next to the field (100 ppm = 0.01 %). Left empty, it is taken as 0.',
    ua_oth: 'Total error of the other end (±t2)',
    ua_othInfo: 'The largest deviation of the other end’s actual baud rate from the target: its own divider error and its own clock tolerance together. Left empty, it is taken as 0: the other end is assumed to run exactly at the target rate.',

    ua_hBaud: 'Actual baud rate',
    ua_hErr: 'Baud rate error',
    ua_subReg: 'DIV = {div} ({reg} in a register that stores the divisor minus one)',
    ua_subM: 'M = {m} · DIV = {div}',
    ua_subTarget: 'target {x}',
    ua_checks: 'Checks',
    ua_ckHl: 'Divider error |ε| (for information: the Microchip tables highlight settings below {lim})',
    ua_ckRec: 'Worst error of this end |ε| + t1 (against the datasheet’s recommended maximum receiver error)',
    ua_ckRx: 'This device receiving: incoming rate / rate of this device',
    ua_ckTx: 'The other end receiving: rate of this device / rate of the other end',
    ua_ckTxSame: 'The other end receiving (a receiver of the same kind is assumed: S = {s}, D = {d}): rate of this device / rate of the other end',
    ua_margin: 'margin {x}',

    ua_rIdeal: 'Ideal divider fclk / (S · f0)',
    ua_rM: 'Divider setting M (DIV = M / {k})',
    ua_rDiv: 'Divider DIV',
    ua_rReg: 'DIV − 1 (register value of UARTs that store the divisor minus one; UBRR on an ATmega)',
    ua_rBit: 'Bit time',
    ua_rOther: 'The other neighbouring setting',
    ua_rounding: 'rounding the ideal value would have given this setting',
    ua_limit: 'at the limit',
    ua_rMax: 'Highest baud rate with this clock (DIV = 1)',
    ua_rMin: 'Lowest baud rate (DIV = DIVmax)',
    ua_blkLink: 'What the receiver accepts, and the link',
    ua_rFrame: 'Frame',
    ua_frame: '1 start bit + {n} data bits + stop bit · D = {d}',
    ua_frameP: '1 start bit + {n} data bits + parity bit ({p}) + stop bit · D = {d}',
    ua_rSlow: 'Slowest incoming rate accepted, Rslow',
    ua_rFast: 'Fastest incoming rate accepted, Rfast',
    ua_rRec: 'Recommended maximum receiver error (datasheet table)',
    ua_rOwn: 'Worst error of this end |ε| + t1',
    ua_rMismatch: 'Largest mismatch between the two ends',
    ua_noteSame: 'The receiver of the other end is taken to be of the same kind as this one: {s} samples per bit, D = {d} and the same sampling scheme. If the other end works differently, take its limits from its own datasheet.',
    ua_noteTol0: 'The clock tolerance of this device is taken as 0 (field empty or 0): its clock is assumed to run exactly at its nominal frequency.',
    ua_noteOth0: 'The error of the other end is taken as 0 (field empty or 0): the other end is assumed to run exactly at the target baud rate.',
    ua_noteIdeal: 'These limits are for an ideal signal; with slow edges or a long cable the usable sampling window is narrower. Maxim application note 2141 budgets, for 8 data bits and a 16× receiver, a total mismatch between the two ends of about ±3.3 % on a benign link and ±2 % on a difficult one.',
    ua_blkTable: 'Standard baud rates ({f}, S = {s})',
    ua_tBaud: 'Target (bit/s)',
    ua_tActual: 'Actual (bit/s)',
    ua_tErr: 'Error',
    ua_tNote: 'Shaded rows marked ✓: error below {lim} (the settings the Microchip tables highlight). “{tag}”: this clock and divider cannot make the target; the row shows the nearest rate, that of the divider at its limit. If your target rate is in the table, it is set in bold.',
    ua_tNoteXtal: 'At the chosen rate the divider error is not below {lim}. Clock frequencies that are whole multiples of the standard baud rates make the divider a whole number: {list} MHz of the Microchip tables (all multiples of 16 × 115200 Hz) divide down without error to the standard rates up to 115200 bit/s.',

    ua_sIdeal: 'Ideal divider',
    ua_sIdealM: 'Ideal value of M',
    ua_stepIdeal: 'Not a whole number: the two settings below and above it are tried.',
    ua_stepWhole: 'A whole number: this setting gives the target rate without error.',
    ua_stepHigh: 'Below the lower end of the divider (DIV is at least 1): the divider is put at that end, which gives the highest rate the clock can make.',
    ua_stepLow: 'Above the largest divider value: the divider is put at that end, which gives the lowest rate this setting can make.',
    ua_sCandRate: 'Baud rate with {name} = {n}',
    ua_sCandErr: 'Error with {name} = {n}',
    ua_sPick: 'Setting taken',
    ua_stepPick: 'Of the two neighbours, the one with the smaller error is taken: the one whose rate is closer to the target. That is not always what rounding the ideal value gives: the rate is proportional to 1/DIV, not to DIV. On a tie the smaller divider is taken.',
    ua_sReg: 'Register value (for UARTs that store the divisor minus one)',
    ua_sRec: 'Recommended maximum receiver error (S = {s}, D = {d})',
    ua_stepRec: 'Read from the table in the datasheet, not calculated: the table gives this value on the assumption that receiver and transmitter share the total error equally.',
    ua_sRxMin: 'This device receiving, smallest ratio (other end slowest, this device fastest)',
    ua_sRxMax: 'This device receiving, largest ratio (other end fastest, this device slowest)',
    ua_sTxMin: 'The other end receiving, smallest ratio (this device slowest, other end fastest)',
    ua_sTxMax: 'The other end receiving, largest ratio (this device fastest, other end slowest)',
    ua_stepNoTol: 'Both tolerances are taken as 0, so the ratio is a single value.',
    ua_wK: 'divider steps per unit',
    ua_wD: 'data bits + parity bit',
    ua_wVote: 'number of the first and of the middle sample of the receiver’s majority vote (S = 16: 8 and 9; S = 8: 4 and 5)',
    ua_note: 'Not included: jitter of the clocks, rise and fall time of the edges, the effect of the cable and of line drivers, the glitch filter at the receiver input, automatic baud rate detection, and the limits of the other end’s own receiver if it works differently. The receiver limits are for the sampling scheme of the Microchip AVR datasheets: the receiver synchronises on the start edge and takes a majority vote of three samples in the middle of each bit.',
    ua_orgGen: 'A UART sends no clock: transmitter and receiver each make the bit time by counting their own clock. The baud rate generator divides the clock by DIV and gives every bit S ticks of the divided clock, so one bit lasts S · DIV clock periods. Because DIV moves in steps only, the rate obtained misses the target by ε:',
    ua_orgRx: 'The receiver synchronises anew on the falling edge of every start bit and then counts its own samples; the majority of three samples in the middle of each bit decides its value. If the two ends run at different rates, the sampling point slips a little further with every bit, and most at the last bit sampled, the stop bit. The two limits express a count of sample periods: with a slow sender the first voting sample of the stop bit (SF) must not come before that bit begins, and with a fast sender the middle voting sample (SM) must not come after it ends. Written as the ratio of the incoming rate to the receiver’s own rate:',
    ua_orgLimits: 'The limits are for an ideal signal: square edges, no noise and two stable clocks; that the start edge is seen up to one sample period late is included. On a real link slow edges, the cable and jitter narrow the sampling window, which is why the full range is not used and the error is shared between the two ends.',

    warn_ua_baudHigh: 'The target baud rate is above the highest rate this clock can make: the divider cannot go below 1 (the target would need {div}) and is at its limit. The highest baud rate with this clock and number of samples is {max} (fclk / S); the error and the checks below are for that rate. To reach the target, choose a higher clock frequency; with 16 samples per bit, double speed doubles the highest rate.',
    warn_ua_baudLow: 'The target baud rate is below the lowest rate this setting can make: the divider it needs ({div}) is above the largest divider value ({nmax}), and the divider is at its limit. The lowest baud rate with this setting is {min}; the error and the checks below are for that rate. To reach the target, choose a lower clock frequency.',
    warn_ua_rxFail: 'This device cannot receive reliably what the other end sends: the ratio of the incoming rate to the rate of this device is {r}, while the receiver accepts {slow} … {fast}. Reduce the divider error (another clock frequency, double speed or a fractional divider) or tighten the tolerances.',
    warn_ua_txFail: 'The other end cannot receive reliably what this device sends (assuming a receiver of the same kind): the ratio of the rate of this device to the rate of the other end is {r}, while the receiver accepts {slow} … {fast}. Reduce the divider error or tighten the tolerances.',
    err_ua_positive: 'The clock frequency and the target baud rate must be greater than zero; so must the largest divider value, if one is entered.',
    err_ua_option: 'Not an option: 16 or 8 samples per bit; divider steps of 1, 1/8, 1/16, 1/32 or 1/64; 5 to 9 data bits; parity none, even or odd.',
    err_ua_nmax: 'The largest divider value must be at least 1: the divider cannot go below 1.',
    err_ua_tol: 'A tolerance must be 0 % or more and below 100 %.',
    err_ua_range: 'With these values the result leaves the number range; check the inputs.',

    ua_pRx: 'Margin with this device receiving',
    ua_pTx: 'Margin with the other end receiving',

    ua_dgAria: 'One UART frame: start bit, data bits, the parity bit if there is one, and the stop bit. Below it, the three samples the receiver takes in every bit for its majority vote: the difference between the rates of the two ends moves the sampling point a little further in every bit, and most at the stop bit',
    ua_dgTitle: 'incoming frame and the receiver’s samples',
    ua_dgStart: 'start',
    ua_dgStop: 'stop',
    ua_dgPar: 'parity',
    ua_dgRx: 'This device receiving',
    ua_dgTx: 'The other end receiving',
    ua_dgDrift: 'slip at the stop bit {x} bit',
    ua_dgLegend: 'the three voting samples (numbers {a}, {b} and {c} of {n})',
  },
};

const F_MUL = { MHz: 1e6, kHz: 1e3, Hz: 1 };
const TOL_MUL = { pct: 1e-2, ppm: 1e-6 };

// Display.
const minus = (s) => s.replace(/^-/, '−');
/** A whole number as it is, without separators. */
const int = (m) => (Number.isSafeInteger(m) ? String(m) : fmt(m, 15));
/** A baud rate with its unit. */
const rate = (x, sig = 6) => `${fmt(x, sig)} bit/s`;
const percent = (x, opts) => new Intl.NumberFormat(locale(), { style: 'percent', useGrouping: false, ...opts }).format(x).replace('-', '−');
/** Signed share in the current locale (−3.55% / −%3,55). */
const pctS = (x, sig = 3) => percent(x, { signDisplay: 'exceptZero', maximumSignificantDigits: sig });
/** Share without a sign (3.55% / %3,55). */
const pctU = (x, sig = 3) => percent(x, { maximumSignificantDigits: sig });
/** A ratio of two rates as the datasheet tables print it: two decimals (95.36% / %95,36). */
const ratio = (x) => percent(x, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** An error in parts per million, signed. */
const ppmS = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${fmt(Math.abs(x) * 1e6, 3)} ppm`;
/** An error small enough to be read better in ppm. */
const isSmall = (x) => x !== 0 && Math.abs(x) < 1e-3;
/** "8 + 44/64": the whole part of DIV and its fraction in steps. */
const divParts = (r) => `${int(r.divInt)}${r.divFrac ? ` + ${int(r.divFrac)}/${r.k}` : ''}`;
const divText = (r) => (r.divFrac ? `${divParts(r)} = ${fmt(r.div, 9)}` : int(r.divInt));

// ---------------------------------------------------------------------------
// Diagram: one frame as it arrives, and where the receiver samples it
// ---------------------------------------------------------------------------

const n1 = (x) => Math.round(x * 10) / 10;
const clamp = (x, lo, hi) => (x > hi ? hi : x >= lo ? x : lo);
const PARITY_LETTER = { none: 'N', even: 'E', odd: 'O' };

/** Levels of the frame drawn: start bit, data bits 1-0-1-0… (first bit sent first), the parity bit that goes with them, stop bit. */
function frameLevels(dataBits, parity) {
  const data = Array.from({ length: dataBits }, (_, i) => (i % 2 === 0 ? 1 : 0));
  const ones = data.reduce((a, b) => a + b, 0);
  const par = parity === 'even' ? [ones % 2] : parity === 'odd' ? [1 - (ones % 2)] : [];
  return [0, ...data, ...par, 1];
}

/**
 * Time of sample `j` (1 … S) of bit `n` after the start edge, in bit times of
 * the incoming data. `ratio` is incoming rate over receiver rate: a receiver
 * bit lasts `ratio` incoming bits. The edge is taken as seen half a sample
 * period late, the middle of what can happen.
 */
const sampleAt = (n, j, s, ratio) => ((n * s + j - 0.5) / s) * ratio;

function diagram(v, u, r) {
  // Without a result the frame is drawn as the form describes it, with equal rates.
  const dataBits = r ? r.dataBits : DATA_BITS.includes(Number(v.data)) ? Number(v.data) : 8;
  const parity = r ? r.parity : PARITIES.includes(v.par) ? v.par : 'none';
  const s = r ? r.s : SAMPLES.includes(Number(v.s)) ? Number(v.s) : 16;
  const { sF, sM } = VOTE[s];
  const d = frameBits(dataBits, parity);
  const levels = frameLevels(dataBits, parity);
  const bits = levels.length; // start + D + stop
  const W = 440;
  const xS = 62; // the start edge
  const xE = 404; // end of the stop bit
  const bw = (xE - xS) / bits;
  const yHi = 46;
  const yLo = 68;
  const X = (bitTimes) => n1(clamp(xS + bitTimes * bw, 0, W - 4));
  const edge = (i) => n1(xS + i * bw);

  // The frame: idle high, start bit low, the bits, stop bit high, idle again.
  const wavePts = [[30, yHi], [xS, yHi]];
  levels.forEach((level, i) => {
    const y = level ? yHi : yLo;
    wavePts.push([xS + i * bw, y], [xS + (i + 1) * bw, y]);
  });
  wavePts.push([W - 8, yHi]);
  // Bit boundaries, through the frame and the two rows of samples (not through their captions).
  let grid = '';
  for (let i = 0; i <= bits; i++) grid += `M${edge(i)},40V72M${edge(i)},92V108M${edge(i)},128V144`;
  // Names of the bits.
  let names = text(xS + bw - 3, 34, t('ua_dgStart'), { anchor: 'end', size: 10 })
    + text(xE - bw + 3, 34, t('ua_dgStop'), { anchor: 'start', size: 10 });
  for (let i = 0; i < dataBits; i++) names += text(xS + (i + 1.5) * bw, 34, String(i), { size: 10 });
  if (parity !== 'none') names += text(xS + (dataBits + 1.5) * bw, 34, t('ua_dgPar'), { size: 10 });

  // One row per direction, drawn for the end of its range that is nearer to a limit.
  const tLast = sampleAt(d + 1, sM, s, 1); // the middle voting sample of the stop bit with equal rates
  const row = (yc, labelKey, link) => {
    const rt = link ? (link.marginSlow < link.marginFast ? link.min : link.max) : 1;
    const [zone, tick, label] = link ? (link.ok ? ['zone-ok', 'wire good', 'okt'] : ['zone-bad', 'wire bad', 'badt']) : ['zone', 'wire', 'lbl'];
    let marks = '';
    let ticks = '';
    for (let n = 0; n < bits; n++) {
      const first = xS + sampleAt(n, sF, s, rt) * bw;
      if (!(first < W - 6)) break; // off the drawing: the rates are far apart
      const x1 = X(sampleAt(n, sF, s, rt));
      const x2 = X(sampleAt(n, sF + 2, s, rt));
      marks += rect(x1, yc - 4, Math.max(x2 - x1, 1), 8, zone);
      ticks += `M${X(sampleAt(n, sM, s, rt))},${yc - 7}V${yc + 7}`;
    }
    const slip = tLast * (rt - 1);
    const slipText = `${slip > 0 ? '+' : slip < 0 ? '−' : ''}${fmt(Math.abs(slip), 2)}`;
    return text(30, yc - 12, link ? `${t(labelKey)} · ${t('ua_dgDrift', { x: slipText })}` : t(labelKey), { cls: label, anchor: 'start' })
      // Where the middle sample of the stop bit would be with equal rates.
      + path(`M${X(tLast)},${yc - 9}V${yc + 9}`, 'ext')
      + marks + (ticks ? path(ticks, tick) : '');
  };

  const b = text(8, 14, t('ua_dgTitle'), { cls: 'title', anchor: 'start' })
    + text(W - 8, 14, `${dataBits}${PARITY_LETTER[parity]}1 · S = ${s}`, { cls: 'val', anchor: 'end' })
    + path(grid, 'ext')
    + names
    + poly(wavePts, 'wave')
    + row(100, 'ua_dgRx', r?.link.rx)
    + row(136, 'ua_dgTx', r?.link.tx)
    + rect(30, 158, 10, 8, 'zone') + path('M35,155V169', 'wire')
    + text(46, 166, t('ua_dgLegend', { n: String(s), a: String(sF), b: String(sF + 1), c: String(sF + 2) }), { anchor: 'start' });
  return svg(W, 176, b, t('ua_dgAria'), { wide: true });
}

// ---------------------------------------------------------------------------
// Calculation steps
// ---------------------------------------------------------------------------

/** A share in percent as the steps write it: the number, then the sign of percent. */
const P = (x, sig = 4) => tx(`${minus(fmt(x * 100, sig))} %`);
/** The same with a plus sign for a positive value. */
const PS = (x, sig = 4) => tx(`${x > 0 ? '+' : ''}${minus(fmt(x * 100, sig))} %`);
/** A ratio of two rates in percent, with six digits: it is compared with a limit that lies close to it. */
const PR = (x) => P(x, 6);
const B = (x, sig = 7) => tx(rate(x, sig));
const NUM = (x, sig = 7) => tx(fmt(x, sig));
/** A whole number inside a formula. */
const I = (m) => (Number.isSafeInteger(m) ? String(m) : tx(fmt(m, 15)));
/**
 * The size of a share as it stands in "1 + x" or "1 − x": four digits, and more
 * when x is close to 100 % (a rate far from its target, a very large tolerance),
 * so that what is left of 1 − x still has four digits of its own.
 */
const PX = (x) => {
  const rest = Math.abs(1 - Math.abs(x));
  return P(Math.abs(x), rest > 0 && rest < 1 ? Math.min(15, 4 + Math.floor(-Math.log10(rest))) : 4);
};
/** 1 + x with the sign of x written out. */
const onePlus = (x) => `1 ${x < 0 ? '−' : '+'} ${PX(x)}`;
/**
 * Digits of the baud rates in the steps: enough for the ratio of the actual
 * rate to the target to give the error that is shown, however small it is.
 */
const rateDigits = (err) => (err === 0 ? 7 : Math.min(15, Math.max(7, Math.ceil(-Math.log10(Math.abs(err))) + 5)));

const REFS = [
  'Microchip ATmega324PB datasheet, “Internal Clock Generation – The Baud Rate Generator”',
  'Microchip ATmega8A datasheet, “Examples of Baud Rate Setting”',
  'Microchip megaAVR datasheets, “Asynchronous Operational Range”',
  'Microchip tinyAVR 1-series datasheet (ATtiny212/214/412/414), “The Fractional Baud Rate Generator” and “Error Tolerance”',
  'TI TL16C550C datasheet (SLLS177), “Programming Baud Generator”',
  'Maxim application note 2141',
];

function uaSteps(r) {
  const frac = r.k > 1;
  const name = frac ? 'M' : 'DIV';
  const nd = rateDigits(r.err);
  const F = tx(si(r.fclkHz, 'Hz', 9));
  const T = B(r.baud, 12); // the target as it was typed
  const S = String(r.s);
  const D = String(r.d);
  const topSym = frac ? 'k \\cdot f_{clk}' : 'f_{clk}';
  const top = frac ? `${r.k} \\cdot ${F}` : F;
  // The rate and the error of one setting; `sub` names it (f_{9}, ε_{9}) while there are two to compare.
  const rateOf = (c, sub) => ({ sym: `f_{${sub ?? 'baud'}} = \\frac{${topSym}}{S \\cdot ${sub ?? name}}`, num: `\\frac{${top}}{${S} \\cdot ${I(c.m)}}`, res: B(c.actual, nd) });
  const errOf = (c, sub) => ({ sym: `ε${sub ? `_{${sub}}` : ''} = \\frac{f_{${sub ?? 'baud'}}}{f_0} − 1`, num: `\\frac{${B(c.actual, nd)}}{${T}} − 1`, res: PS(c.err) });
  const g = r.err;
  const { rx, tx: txd } = r.link;
  const noTol = r.t1 === 0 && r.t2 === 0;
  const own = `(${onePlus(g)})`;
  const T1 = PX(r.t1);
  const T2 = PX(r.t2);

  const list = [
    { label: frac ? 'ua_sIdealM' : 'ua_sIdeal', sym: `x = \\frac{${topSym}}{S \\cdot f_0}`, num: `\\frac{${top}}{${S} \\cdot ${T}}`, res: NUM(r.idealM),
      // Two neighbours to compare, a whole number, or a value outside the range of the divider.
      note: r.other ? 'ua_stepIdeal' : r.limit === 'high' ? 'ua_stepHigh' : r.limit === 'low' ? 'ua_stepLow' : 'ua_stepWhole' },
  ];
  if (r.other) {
    // The two neighbours of the ideal value, the smaller divider first: the rate and the error of each,
    // then the one whose error is smaller. Each absolute value is a group of its own, so that the sign
    // next to it is read as an operator.
    for (const c of [r, r.other].sort((a, b) => a.m - b.m)) {
      const vars = { name, n: int(c.m) };
      list.push({ labelRaw: t('ua_sCandRate', vars), ...rateOf(c, I(c.m)) }, { labelRaw: t('ua_sCandErr', vars), ...errOf(c, I(c.m)) });
    }
    list.push({
      label: 'ua_sPick',
      sym: `{|ε_{${I(r.m)}}|} ${Math.abs(r.err) === Math.abs(r.other.err) ? '=' : '<'} {|ε_{${I(r.other.m)}}|} \\to ${name} = ${I(r.m)}, \\quad ε = ε_{${I(r.m)}}`,
      note: 'ua_stepPick',
    });
  } else {
    list.push({ label: 'ua_hBaud', ...rateOf(r) }, { label: 'ua_hErr', ...errOf(r) });
  }
  list.push(
    frac
      ? { label: 'ua_rDiv', sym: 'DIV = \\frac{M}{k}', num: `\\frac{${I(r.m)}}{${r.k}}`, res: NUM(r.div, 9) }
      : { label: 'ua_sReg', sym: 'DIV − 1', num: `${I(r.m)} − 1`, res: I(r.reg) },
    { label: 'ua_rSlow', sym: 'R_{slow} = \\frac{S \\cdot (D + 1)}{S \\cdot (D + 1) + S_F − 1}',
      num: `\\frac{${S} \\cdot (${D} + 1)}{${S} \\cdot (${D} + 1) + ${r.rx.sF} − 1}`, res: PR(r.rx.slow) },
    { label: 'ua_rFast', sym: 'R_{fast} = \\frac{S \\cdot (D + 2)}{S \\cdot (D + 1) + S_M}',
      num: `\\frac{${S} \\cdot (${D} + 2)}{${S} \\cdot (${D} + 1) + ${r.rx.sM}}`, res: PR(r.rx.fast) },
    { labelRaw: t('ua_sRec', { s: S, d: D }), sym: `E_{rec} = ${tx(`±${fmt(r.rx.rec * 100, 3)} %`)}`, note: 'ua_stepRec' },
    { label: 'ua_rOwn', sym: '{|ε|} + t_1', num: `${P(Math.abs(g))} + ${P(r.t1)}`, res: P(r.ownWorst) },
  );
  if (noTol) {
    list.push(
      { label: 'ua_ckRx', sym: 'r_{rx} = \\frac{1}{1 + ε}', num: `\\frac{1}{${onePlus(g)}}`, res: PR(rx.min), note: 'ua_stepNoTol' },
      { label: 'ua_ckTx', sym: 'r_{tx} = 1 + ε', num: onePlus(g), res: PR(txd.min) },
    );
  } else {
    list.push(
      { label: 'ua_sRxMin', sym: 'r_{rx,min} = \\frac{1 − t_2}{(1 + ε) \\cdot (1 + t_1)}', num: `\\frac{1 − ${T2}}{${own} \\cdot (1 + ${T1})}`, res: PR(rx.min) },
      { label: 'ua_sRxMax', sym: 'r_{rx,max} = \\frac{1 + t_2}{(1 + ε) \\cdot (1 − t_1)}', num: `\\frac{1 + ${T2}}{${own} \\cdot (1 − ${T1})}`, res: PR(rx.max) },
      { label: 'ua_sTxMin', sym: 'r_{tx,min} = \\frac{(1 + ε) \\cdot (1 − t_1)}{1 + t_2}', num: `\\frac{${own} \\cdot (1 − ${T1})}{1 + ${T2}}`, res: PR(txd.min) },
      { label: 'ua_sTxMax', sym: 'r_{tx,max} = \\frac{(1 + ε) \\cdot (1 + t_1)}{1 − t_2}', num: `\\frac{${own} \\cdot (1 + ${T1})}{1 − ${T2}}`, res: PR(txd.max) },
    );
  }
  return steps(list, {
    note: 'ua_note',
    refs: REFS,
    where: [
      ['f_{clk}', 'ua_f', 'f'],
      ['f_0', 'ua_baud', 'baud'],
      ['S', 'ua_s', 's'],
      frac && ['k', 'ua_wK', 'div'],
      ['D', 'ua_wD', 'data'],
      ['S_F, S_M', 'ua_wVote'],
      ['t_1', 'ua_tol', 'tol'],
      !noTol && ['t_2', 'ua_oth', 'oth'],
    ],
  });
}

/** Where the formulas come from: the divided clock, and the count of samples up to the stop bit. */
const derivation = () => origin([
  'ua_orgGen',
  { tex: 'f_{baud} = \\frac{f_{clk}}{S \\cdot DIV}, ε = \\frac{f_{baud}}{f_0} − 1' },
  'ua_orgRx',
  { tex: 'R_{slow} = \\frac{S \\cdot (D + 1)}{S \\cdot (D + 1) + S_F − 1}, R_{fast} = \\frac{S \\cdot (D + 2)}{S \\cdot (D + 1) + S_M}' },
  'ua_orgLimits',
]);

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const note = (key, vars) => `<p class="note">${esc(t(key, vars))}</p>`;

/** The standard baud rates with this clock: divider setting, actual rate and error of each. */
function ratesTable(r) {
  const frac = r.k > 1;
  const left = ' style="text-align:left"';
  const cols = frac ? ['M', 'DIV'] : ['DIV', 'DIV − 1'];
  const head = `<th scope="col"${left}>${esc(t('ua_tBaud'))}</th>`
    + [t('ua_tErr'), ...cols, t('ua_tActual')].map((h) => `<th scope="col">${esc(h)}</th>`).join(''); // the error first: on a phone it is the column that must not scroll out of view
  // A target the divider cannot make shows the nearest rate; the cell that holds DIV says that the divider is at its limit.
  const atLimit = ` <span class="badge">${esc(t('ua_limit'))}</span>`;
  const body = r.table.map((x) => {
    const mark = x.limit ? atLimit : '';
    // The rate that was asked for is set in bold.
    const th = `<th scope="row"${x.baud === r.baud ? ' style="font-weight:700;color:var(--text)"' : ''}>${esc(fmt(x.baud, 9))}</th>`;
    const setting = frac ? [esc(int(x.m)), esc(fmt(x.div, 9)) + mark] : [esc(int(x.m)) + mark, esc(int(x.m - 1))];
    return `<tr${x.highlight ? ' class="on-row"' : ''}>${th}<td>${esc(pctS(x.err))}${x.highlight ? ' ✓' : ''}</td>${setting.map((c) => `<td>${c}</td>`).join('')}`
      + `<td>${esc(fmt(x.actual, 6))}</td></tr>`;
  }).join('');
  return `<div class="table-scroll"><table class="grid"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function render(r) {
  if (!r.ok) return invalid(r.errors);
  const frac = r.k > 1;
  const name = frac ? 'M' : 'DIV';
  const { rx, tx: txd } = r.link;
  const noTol = r.t1 === 0 && r.t2 === 0;
  const errText = (x, sig) => `${pctS(x, sig)}${isSmall(x) ? ` (${ppmS(x)})` : ''}`;
  // The divider at an end of its range, because the target lies beyond what it can make.
  const limitTag = r.limit ? ` · ${t('ua_limit')}` : '';

  const head = heroes([
    ['ua_hBaud', `${esc(fmt(r.actual, 6))} <span class="u">bit/s</span>`,
      esc((frac ? t('ua_subM', { m: int(r.m), div: divText(r) }) : t('ua_subReg', { div: int(r.m), reg: int(r.reg) })) + limitTag)],
    ['ua_hErr', esc(pctS(r.err)), esc([isSmall(r.err) && ppmS(r.err), t('ua_subTarget', { x: rate(r.baud, 9) })].filter(Boolean).join(' · '))],
  ]);

  const limits = { slow: ratio(r.rx.slow), fast: ratio(r.rx.fast) };
  // The ratios of one direction: a range, or a single value when no tolerance moves it.
  const span = (x) => (noTol ? ratio(x.min) : `${ratio(x.min)} … ${ratio(x.max)}`);
  const warn = messages('warn', r.warnings, {
    // The divider the target would need, and the rate at the end of the range.
    ua_baudHigh: { div: fmt(r.ideal, 4), max: rate(r.maxBaud, 7) },
    ua_baudLow: { div: fmt(r.ideal, 6), nmax: fmt(r.nmax ?? NaN, 9), min: rate(r.minBaud ?? NaN, 7) },
    ua_rxFail: { r: span(rx), ...limits },
    ua_txFail: { r: span(txd), ...limits },
  });

  // The range between the two limits, each comparison as it turned out.
  const between = (x) => `${limits.slow} ${x.slowOk ? '≤' : '>'} ${span(x)} ${x.fastOk ? '≤' : '>'} ${limits.fast} · ${t('ua_margin', { x: pctU(x.margin, 2) })}`;
  const lim = pctU(HIGHLIGHT_ERR);
  // The first two lines are hints (the datasheet's highlight and its recommendation): they caution, they never fail.
  const list = block('ua_checks', checks([
    [r.highlight ? true : 'warn', esc(t('ua_ckHl', { lim })), esc(`${pctU(Math.abs(r.err), 4)} ${r.highlight ? '<' : '≥'} ${lim}`)],
    [r.recOk ? true : 'warn', esc(t('ua_ckRec')), esc(`${pctU(r.ownWorst, 4)} ${r.recOk ? '≤' : '>'} ${pctU(r.rx.rec)} · S = ${r.s}, D = ${r.d}`)],
    [rx.ok, esc(t('ua_ckRx')), esc(between(rx))],
    [txd.ok, esc(t('ua_ckTxSame', { s: String(r.s), d: String(r.d) })), esc(between(txd))],
  ]));

  const results = block('results', rows([
    ['ua_rIdeal', esc(fmt(r.ideal, 7))],
    frac && [t('ua_rM', { k: String(r.k) }), esc(int(r.m)), true, true],
    ['ua_rDiv', esc(divText(r) + limitTag), true],
    !frac && ['ua_rReg', esc(int(r.reg))],
    ['ua_hBaud', esc(rate(r.actual, 7)), true],
    ['ua_hErr', esc(errText(r.err, 4)), true],
    ['ua_rBit', esc(`${si(r.bitS, 's', 5)} · ${t('ua_subTarget', { x: si(1 / r.baud, 's', 5) })}`)],
    r.other && ['ua_rOther', esc(`${name} = ${int(r.other.m)} → ${rate(r.other.actual, 7)} (${pctS(r.other.err)})${r.roundingDiffers ? ` · ${t('ua_rounding')}` : ''}`)],
    ['ua_rMax', esc(rate(r.maxBaud, 7))],
    r.minBaud !== null && ['ua_rMin', esc(rate(r.minBaud, 7))],
  ]));

  const frame = r.parity === 'none'
    ? t('ua_frame', { n: String(r.dataBits), d: String(r.d) })
    : t('ua_frameP', { n: String(r.dataBits), d: String(r.d), p: t(r.parity === 'even' ? 'ua_parEven' : 'ua_parOdd').toLowerCase() });
  const link = block('ua_blkLink', rows([
    ['ua_rFrame', esc(frame)],
    ['ua_rSlow', esc(limits.slow)],
    ['ua_rFast', esc(limits.fast)],
    ['ua_rRec', esc(`±${pctU(r.rx.rec)}`)],
    ['ua_rOwn', esc(pctU(r.ownWorst))],
    ['ua_ckRx', esc(span(rx)), true],
    ['ua_ckTx', esc(span(txd)), true],
    ['ua_rMismatch', esc(pctU(r.mismatch))],
  ])
    + note('ua_noteSame', { s: String(r.s), d: String(r.d) })
    + (r.t1 === 0 ? note('ua_noteTol0') : '')
    + (r.t2 === 0 ? note('ua_noteOth0') : '')
    + note('ua_noteIdeal'));

  const table = block(t('ua_blkTable', { f: si(r.fclkHz, 'Hz', 9), s: String(r.s) }), ratesTable(r)
    + note('ua_tNote', { lim, tag: t('ua_limit') })
    // Clock frequencies that divide down to the standard rates exactly, when this one does not. Not with the divider at a
    // limit: there the error comes from the range of the divider, and the warning above says what helps.
    + (r.highlight || r.limit ? '' : note('ua_tNoteXtal', { lim, list: BAUD_CLOCKS_HZ.map((f) => fmt(f / 1e6, 6)).join(' · ') })), true);

  return head + warn + list + uaSteps(r) + derivation() + results + link + table;
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

// Examples: every field the calculation uses is set, so an example does not depend on what was entered before.
// The frame is 8N1 and the tolerances are cleared.
const REST = { data: '8', par: 'none', tol: '', oth: '' };
const EXAMPLES = {
  // Microchip ATmega8A, "Examples of Baud Rate Setting": 16 MHz, 115.2k → UBRR = 8, −3.5 %; with U2X: UBRR = 16, 2.1 %.
  m16: { f: 16, f_u: 'MHz', baud: 115200, s: '16', div: '1', nmax: 4096, ...REST },
  m8: { f: 16, f_u: 'MHz', baud: 115200, s: '8', div: '1', nmax: 4096, ...REST },
  // … and 11.0592 MHz: UBRR = 5, 0.0 %.
  x11: { f: 11.0592, f_u: 'MHz', baud: 115200, s: '16', div: '1', nmax: 4096, ...REST },
  // TI TL16C550C, "Programming Baud Generator": 1.8432 MHz, 9600 → divisor 12.
  ti: { f: 1.8432, f_u: 'MHz', baud: 9600, s: '16', div: '1', nmax: 65535, ...REST },
  // The fractional generator of the tinyAVR 1-series on the clock and rate of the first example: BAUD = 64 … 65535.
  frac: { f: 16, f_u: 'MHz', baud: 115200, s: '16', div: '64', nmax: 65535 / 64, ...REST },
};

/** A tolerance in percent or in ppm; presets = [[value, unit], …], labelled in the current language (±0,5 %). */
const tolerance = (key, label, info, presets) => ({
  key, type: 'number', label, default: '', optional: true, valid: 'nonneg', units: ['pct', 'ppm'], info,
  presets: presets.map(([value, unit]) => ({ get label() { return `±${fmt(value)} ${unit === 'pct' ? '%' : unit}`; }, value, unit })),
});

export default {
  id: 'uart',
  strings,
  // Parameter plot (ui/sweep.js): results that can be drawn against one input.
  plot: {
    x: ['f', 'baud', 'tol', 'oth'],
    y: [
      { key: 'err', label: 'ua_hErr', unit: '%', get: (r) => r.err * 100 },
      { key: 'baud', label: 'ua_hBaud', unit: 'bit/s', si: true, get: (r) => r.actual },
      { key: 'div', label: 'ua_rDiv', unit: '', get: (r) => r.div },
      { key: 'mrx', label: 'ua_pRx', unit: '%', get: (r) => r.link.rx.margin * 100 },
      { key: 'mtx', label: 'ua_pTx', unit: '%', get: (r) => r.link.tx.margin * 100 },
    ],
  },
  diagram,
  render,
  sections: [
    {
      title: 'sectionSetup',
      fields: [
        { key: 'ex', type: 'select', label: 'ua_ex', default: 'none', info: 'ua_exInfo',
          options: [
            { value: 'none', label: 'ua_exNone' },
            { value: 'm16', label: 'ua_exM16', set: EXAMPLES.m16 },
            { value: 'm8', label: 'ua_exM8', set: EXAMPLES.m8 },
            { value: 'x11', label: 'ua_exX11', set: EXAMPLES.x11 },
            { value: 'ti', label: 'ua_exTi', set: EXAMPLES.ti },
            { value: 'frac', label: 'ua_exFrac', set: EXAMPLES.frac },
          ] },
      ],
    },
    {
      title: 'ua_secGen',
      fields: [
        { key: 'f', type: 'number', label: 'ua_f', default: 16, units: ['MHz', 'kHz', 'Hz'], info: 'ua_fInfo',
          // Getter: the label follows the current language when the form renders (11,0592 MHz).
          presets: [8, 11.0592, 16, 20].map((x) => ({ get label() { return `${fmt(x, 6)} MHz`; }, value: x, unit: 'MHz' })) },
        { key: 'baud', type: 'number', label: 'ua_baud', default: 115200, units: ['bit/s'],
          presets: [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600].map((x) => ({ label: String(x), value: x })) },
        { key: 's', type: 'choice', label: 'ua_s', default: '16', info: 'ua_sInfo',
          options: [{ value: '16', label: 'ua_s16' }, { value: '8', label: 'ua_s8' }] },
        { key: 'div', type: 'select', label: 'ua_div', default: '1', info: 'ua_divInfo',
          options: [1, 8, 16, 32, 64].map((k) => ({ value: String(k), label: `ua_div${k}` })) },
        { key: 'nmax', type: 'number', label: 'ua_nmax', default: '', optional: true, min: 1, info: 'ua_nmaxInfo',
          presets: [4096, 65535].map((x) => ({ label: String(x), value: x })) },
      ],
    },
    {
      title: 'ua_secFrame',
      fields: [
        { key: 'data', type: 'choice', label: 'ua_data', default: '8',
          options: DATA_BITS.map((n) => ({ value: String(n), label: String(n), raw: true })) },
        { key: 'par', type: 'choice', label: 'ua_par', default: 'none', info: 'ua_parInfo',
          options: [{ value: 'none', label: 'ua_parNone' }, { value: 'even', label: 'ua_parEven' }, { value: 'odd', label: 'ua_parOdd' }] },
      ],
    },
    {
      title: 'ua_secTol',
      optional: true,
      fields: [
        tolerance('tol', 'ua_tol', 'ua_tolInfo', [[50, 'ppm'], [0.5, 'pct'], [1, 'pct'], [2, 'pct']]),
        tolerance('oth', 'ua_oth', 'ua_othInfo', [[0.5, 'pct'], [1, 'pct'], [2, 'pct']]),
      ],
    },
  ],

  compute(v, u) {
    // The unit factor can leave rounding noise in the product (33.3 MHz → 33299999.999999996 Hz): twelve digits are kept.
    const tidy = (x) => (Number.isFinite(x) ? Number(x.toPrecision(12)) : x);
    // An optional field left empty is not passed on.
    const share = (x, unit) => (Number.isFinite(x) ? tidy(x * (TOL_MUL[unit] ?? NaN)) : undefined);
    return uart({
      fclkHz: tidy(v.f * (F_MUL[u.f] ?? NaN)),
      baud: v.baud,
      s: Number(v.s),
      k: Number(v.div),
      nmax: Number.isFinite(v.nmax) ? v.nmax : undefined,
      dataBits: Number(v.data),
      parity: v.par,
      tol: share(v.tol, u.tol),
      tolOther: share(v.oth, u.oth),
    });
  },
};
