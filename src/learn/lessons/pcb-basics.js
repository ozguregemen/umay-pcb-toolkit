import { figureFrom } from '../figures.js';
import { text, rect, arrow } from '../../ui/svg.js';

const S = {
  tr: {
    cap: 'IPC belgelerinin aileleri. Bir kart soldan sağa ilerler: tasarım kuralları, malzeme şartnameleri, çıplak kartın performansı ve kabulü, montajın süreci ve kabulü. Terimler ve test yöntemleri bütün ailelerin ortağıdır.',
    boxes: [
      ['Tasarım', 'kurallar', ['IPC-2221', '2222 · 2223 · 2226', '2152 · 7351']],
      ['Malzeme', 'şartname', ['IPC-4101', 'IPC-4552', 'IPC-SM-840']],
      ['Çıplak kart', 'performans ve kabul', ['IPC-6012', '6013 · 6018', 'IPC-A-600']],
      ['Montaj', 'süreç ve kabul', ['J-STD-001', 'IPC-A-610', 'IPC-7711/21']],
    ],
    common: 'Hepsinin ortağı: IPC-T-50 (terimler) · IPC-TM-650 (test yöntemleri)',
  },
  en: {
    cap: 'The families of IPC documents. A board moves from left to right: design rules, material specifications, performance and acceptance of the bare board, process and acceptance of the assembly. Terms and test methods are shared by all families.',
    boxes: [
      ['Design', 'rules', ['IPC-2221', '2222 · 2223 · 2226', '2152 · 7351']],
      ['Materials', 'specifications', ['IPC-4101', 'IPC-4552', 'IPC-SM-840']],
      ['Bare board', 'performance, acceptance', ['IPC-6012', '6013 · 6018', 'IPC-A-600']],
      ['Assembly', 'process, acceptance', ['J-STD-001', 'IPC-A-610', 'IPC-7711/21']],
    ],
    common: 'Shared by all: IPC-T-50 (terms) · IPC-TM-650 (test methods)',
  },
};

const FLOW = { cls: 'flow', headCls: 'arrow flow' };

/** Four families of documents in the order a board passes through them, and what they share. */
function standardsMap(lang) {
  const s = S[lang] ?? S.en;
  const W = 94;
  const H = 104;
  const GAP = 14;
  const X0 = 8;
  const Y0 = 10;
  let b = '';
  s.boxes.forEach(([name, sub, docs], i) => {
    const x = X0 + i * (W + GAP);
    b += rect(x, Y0, W, H, 'comp', ' rx="4"')
      + text(x + W / 2, Y0 + 19, name, { cls: 'name' })
      + text(x + W / 2, Y0 + 33, sub, { size: 9 });
    docs.forEach((d, j) => { b += text(x + W / 2, Y0 + 55 + j * 16, d, { cls: 'val', size: 10 }); });
    if (i > 0) b += arrow(x - GAP + 1, Y0 + H / 2, x - 1, Y0 + H / 2, FLOW);
  });
  const total = 4 * W + 3 * GAP;
  b += rect(X0, Y0 + H + 12, total, 24, 'soft', ' rx="4"')
    + text(X0 + total / 2, Y0 + H + 28, s.common, { size: 10 });
  return figureFrom(X0 * 2 + total, Y0 + H + 46, s.cap, b);
}

export default {
  figures: { 'standards-map': standardsMap },
  body: {
    tr: `
## Neden önemli?

Bir baskılı devre kartı şematikten test edilmiş bir montaja kadar bir dizi adımdan geçer ve her adım bir sonrakine veri devreder. Erken yapılan bir hata (yanlış bir footprint, üreticiyle konuşulmamış bir katman yığını) sonraki her adımda daha pahalıya patlar. Üreticiniz ve montajcınız da IPC standartlarına göre çalışır; hepsini ezberlemeniz gerekmez, ama hangi sorunun cevabının hangi belgede olduğunu bilmelisiniz.

## Tasarım akışı

1. **Gereksinimler:** işlev, arayüzler, güç, ortam (sıcaklık, nem, titreşim), beklenen ömür ve maliyet. Kartın sınıfını bunlar belirler.
2. **Şematik:** devreyi çizin, gerçek parça numaralarını seçin, **ERC** (elektriksel kural kontrolü) çalıştırın.
3. **Kütüphane:** her parçanın veri sayfasıyla birebir uyan bir footprint’i olmalı. Yüzey montaj pad desenlerini **IPC-7351**’e göre oluşturun; pin 1’i ve pin numaralarını veri sayfasıyla karşılaştırın.
4. **Kart çerçevesi ve katman yığını:** dış hat, montaj delikleri, konnektör yerleri ve katman yapısı. Katman yığınını üreticiyle netleştirin ([[lesson:stackup|katman yığını dersi]]).
5. **Yerleşim:** önce konnektörler ve mekanik olarak sabit parçalar, sonra güç katları, saat devreleri, hızlı parçalar ve hassas analog.
6. **İz çizimi (routing):** önce kritik netler, sonra geri kalanlar. Tasarım kurallarını üretici kabiliyetine ve [[lesson:spacing|gerilime bağlı aralığa]] göre başlamadan girin.
7. **Kontroller:** **DRC** (tasarım kuralı kontrolü) ve bir başka mühendisin incelemesi.
8. **Üretim çıktıları:** Gerber (tercihen X2), ODB++ veya IPC-2581; delik dosyaları, IPC-D-356 netlist, üretim çizimi, katman yığını. Montaj için BOM, dizgi (pick-and-place) dosyası ve montaj çizimi.
9. **Üretim, montaj ve test:** üreticinin DFM kontrolü ve çıplak kart elektriksel testi; dizgi, reflow ve muayene (AOI, röntgen); devre içi ve fonksiyon testi. Bulunan sorunlar bir sonraki revizyona geri beslenir.

> [!TIP] Katman yığınını, kart sınıfını ve yüzey kaplamasını **iz çizimine başlamadan** üreticiyle konuşun. Bunları yerleşimden sonra değiştirmek empedansı, aralıkları ve padleri yeniden kontrol etmek demektir.

## IPC kimdir?

IPC, 1957’de baskılı devre üreticilerinin kurduğu bir sektör birliğidir; tasarımdan malzemeye, çıplak karttan montaja kadar elektronik üretimin ortak dilini oluşturan standartları yayımlar. Birlik Haziran 2025’te adını **Global Electronics Association** olarak değiştirdi; standartlar ve sertifika programları IPC adını taşımaya devam ediyor. Çizimde ya da siparişte "IPC-6012" yazmanız bu yüzden değişmedi.

Bu standartları yasa değil sözleşme bağlayıcı kılar: üretim çiziminize ve siparişinize yazdığınız belge ile sınıf, üreticiyle aranızdaki ölçüttür.

## IPC belgelerinin haritası

Belgeler ailelere ayrılır ve bir kart bu ailelerden sırayla geçer.

[[fig:standards-map]]

Yeni başlayan için ilk bakılacaklar IPC-2221, IPC-6012, IPC-A-600, IPC-A-610 ve J-STD-001’dir; ötekilere konu açıldıkça gidilir.

### Tasarım

| Belge | Neyi cevaplar? |
|---|---|
| IPC-2221 | Genel tasarım kuralları: gerilime göre aralık (Tablo 6-1), halka, üretim payı, üretilebilirlik seviyeleri |
| IPC-2222 | Rijit organik kartlara özel kurallar, ör. bacak–delik boşluğu |
| IPC-2223 | Esnek kartlara özel tasarım kuralları |
| IPC-2226 | Yüksek yoğunluklu (HDI) kartlar ve mikrovialar için tasarım kuralları |
| IPC-2152 | İletkenlerin akım taşıma kapasitesi, ör. güç izlerinin genişliği |
| IPC-7351 | Yüzey montaj pad desenleri: kılıf ölçüsünden pad ölçüsüne. Aynı konuda daha yeni kılavuz: IPC-7352 |
| IPC-4761 | Viaların korunması: örtme, tıkama ve doldurma tipleri |
| IPC-7525 | Stencil tasarımı: açıklık ölçüsü ve stencil kalınlığı |

### Malzeme ve kaplama

| Belge | Neyi cevaplar? |
|---|---|
| IPC-4101 | Laminat ve prepreg şartnameleri ("slash sheet" numaralarıyla) |
| IPC-4552 | ENIG (akımsız nikel / daldırma altın) kaplamanın şartları |
| IPC-SM-840 | Lehim maskesinin yeterlilik ve performans şartları |

### Çıplak kart

| Belge | Neyi cevaplar? |
|---|---|
| IPC-6012 | Rijit çıplak kartın yeterlilik ve performans şartları: kabul için ne ölçülür |
| IPC-6013 | Aynı şartların esnek kartlar için olanı |
| IPC-6018 | Aynı şartların yüksek frekans (mikrodalga) kartları için olanı |
| IPC-A-600 | Çıplak kartta kabul edilebilir ve edilemez durumların görsel örnekleri |
| IPC-9252 | Montajsız kartın elektriksel testi |

### Montaj

| Belge | Neyi cevaplar? |
|---|---|
| J-STD-001 | Lehimli montaj gereksinimleri: malzeme, süreç, lehimleme |
| IPC-A-610 | Elektronik montajların kabulü: lehim bağlantıları, parça konumu |
| IPC-7711/21 | Montajlı kartta yeniden işleme, değişiklik ve tamir |

### Hepsinin ortağı

| Belge | Neyi cevaplar? |
|---|---|
| IPC-T-50 | Terimler ve tanımlar: "via", "halka", "land" tam olarak ne demek |
| IPC-TM-650 | Test yöntemleri: öteki belgelerin atıf yaptığı ölçümlerin nasıl yapılacağı |
| IPC-2581 | Üretim verisinin tek dosyada aktarımı |

> [!NOTE] Belgeler çiftler hâlinde çalışır. IPC-6012 **neyin ölçüleceğini** ve sınırlarını söyler, IPC-A-600 bunun **nasıl göründüğünü** gösterir. Benzer şekilde J-STD-001 süreç gereksinimi, IPC-A-610 görsel kabul belgesidir.

IPC-2152 ile iz genişliği seçimi [[lesson:trace-current|akım taşıyan izler dersinde]] anlatılır.

## Revizyon harfleri

Bir standardın ilk yayını harf taşımaz; sonraki sürümler A, B, C diye ilerler. IPC-2221 iyi bir örnektir: ilk sürüm 1998’de, A 2003’te, B 2012’de, **C Aralık 2023’te** yayımlandı.

Revizyon bir ayrıntı değildir, sayıları değiştirir. IPC-2221C’de polimer kaplı dış iletkenler arasında 325 V için **1,6 mm** gerekir; IPC-2221B’de bu değer 0,8 mm’ydi.

[[calc:spacing?V=325&loc=poly|İki revizyonu yan yana gör]]

- Hangi revizyonun geçerli olduğu sözleşmede yazılı olsun: belirli bir revizyon ya da sipariş tarihinde yürürlükte olan.
- Eski bir tasarımı incelerken onu, yapıldığı revizyonla karşılaştırın.
- IPC’nin belge listesinde bazı standartlar "artık güncellenmiyor" (no longer maintained) notuyla durur; IPC-2152 (2009) ve IPC-7351B (2010) bunlardandır. Geçersiz sayılmazlar, yalnızca yeni bir revizyon beklenmez.

## Standartlara erişim

IPC belgeleri ücretlidir ve telif hakkıyla korunur; tabloları ve şekilleri izinsiz çoğaltılamaz. Bu sitedeki araçlar bu yüzden standartları yalnızca adlarıyla anar ve her değerin nereden alındığını söyler. IPC-TM-650’deki test yöntemleri ise tek tek ve ücretsiz yayımlanır.

Kritik bir tasarımda son söz standardın kendisindedir: şirketinizdeki ya da üreticinizdeki kopyaya bakın.

## Sınıf 1, 2 ve 3

Sınıf, bitmiş ürünün ne kadar güvenilir olması gerektiğini anlatır. IPC-6011/6012’de tanımlanır; montaj standartları (IPC-A-610, J-STD-001) aynı sınıfları kullanır.

| Sınıf | Anlamı | Tipik ürünler |
|---|---|---|
| 1 | Genel elektronik: temel işlev yeterli | Oyuncaklar, basit tüketici ürünleri |
| 2 | Özel hizmet: uzun ömür istenir, kesinti kritik değil | Endüstriyel kontrol, haberleşme |
| 3 | Yüksek güvenilirlik: kesintiye tahammül yok | Havacılık, yaşam desteği, savunma |

Sınıf, ölçülebilir kabul kriterlerini değiştirir. IPC-6012’den örnekler:

- **Delik bakır kaplaması:** ortalama 20 µm (Sınıf 1–2), 25 µm (Sınıf 3).
- **Halka (annular ring):** Sınıf 1 180°, Sınıf 2 90° delik kırılmasına (breakout) izin verir (Sınıf 2 iç katmanda yalnızca damla/fillet varsa); Sınıf 3 dışta en az 0,050 mm, içte 0,025 mm halka ister.
- **İletken genişliğinde azalma** (izole kusurlar): Sınıf 1’de %30’a, Sınıf 2–3’te %20’ye kadar.

[[calc:ipcref?c=2|IPC kurallarında Sınıf 2’yi vurgula]] [[calc:ipcref?c=3|Sınıf 3 ile karşılaştır]]

Sınıf yükseldikçe muayene artar, süreç sıkılaşır; fiyat ve teslim süresi büyür.

## Üretilebilirlik seviyeleri A, B ve C

Sınıftan **bağımsız** ikinci bir eksen vardır. IPC-2221 bir özelliğin üretim zorluğunu üç seviyeyle anlatır: **A** genel (en kolay), **B** orta, **C** yüksek hassasiyet. Seviye, pad üretim payı (A 0,4 / B 0,25 / C 0,2 mm) ve delik konum toleransı gibi değerleri belirler. Sınıf 3 bir kart Seviye A ile, Sınıf 1 bir telefon kartı Seviye C ile tasarlanabilir.

1,6 mm kartta 0,3 mm bitmiş delikli bir via için pad hesaplayıcısı en küçük pad çapını (dış / iç katman) şöyle verir: **Seviye A** 0,875 / 0,925 mm, **Seviye B** 0,725 / 0,775 mm, **Seviye C** 0,675 / 0,725 mm.

[[calc:padstack?lv=A|Seviye A’yı aç]] [[calc:padstack?lv=C|Seviye C’yi aç]]

> [!WARN] Bunları IPC-7351’in yoğunluk seviyeleriyle karıştırmayın. IPC-7351’de de A/B/C vardır ama padin kılıf dışına ne kadar taştığını anlatır (A en çok, B nominal, C en az). Harfler aynı, anlamları farklı.

## Nasıl seçilir?

1. **Kullanım yerinden ve müşteri sözleşmesinden başlayın.** Ticari ve endüstriyel ürünlerin çoğu Sınıf 2’dir; Sınıf 3’ü yalnızca ürün gerçekten gerektiriyorsa seçin.
2. **Çıplak kart (IPC-6012) ve montaj (IPC-A-610 / J-STD-001) için aynı sınıfı** belirtin.
3. **Yer varsa Seviye A veya B kullanın;** Seviye C’yi yalnızca yoğunluğun zorladığı özelliklerde (ör. BGA altı) seçin.
4. **Üreticinin bu sınıf ve seviyeyi yapabildiğini** kabiliyet tablosundan doğrulayın.

## Örnek: endüstriyel bir sensör kartı

24 V ile beslenen, pano içinde çalışacak bir sensör için 4 katmanlı, 1,6 mm bir kart. Beklenen ömür on yıl; arıza can sıkıcı ama tehlikeli değil. Bu **Sınıf 2** tarifidir. Kart yoğun değil, via ve padler için **Seviye B** yeterli.

[[calc:padstack?lv=B|Seviye B via hesabını aç]]

0,3 mm bitmiş delikli via için dışta en az **0,725 mm**, içte **0,775 mm** pad gerekir. Tahmini matkap 0,4 mm, en-boy oranı **4,0 : 1**; IPC-2221’in tercih ettiği 5:1’in rahatça altında. Üretim çizimine "IPC-6012 Sınıf 2’ye göre üretilecek, IPC-A-600 Sınıf 2’ye göre kabul edilecektir", montaj siparişine "IPC-A-610 Sınıf 2" yazılır.

## Üretim çizimine neler yazılır?

- Dış hat, ölçüler ve toleranslar; bitmiş kart kalınlığı ve toleransı.
- Katman yığını: katman sırası, bakır ağırlıkları, dielektrik kalınlıkları, malzeme (IPC-4101 slash sheet numarası veya laminat adı, Tg).
- Performans sınıfı ve kabul: IPC-6012 Sınıf X, IPC-A-600.
- Delik tablosu: bitmiş çaplar, kaplamalı/kaplamasız, toleranslar.
- Yüzey kaplaması (ENIG, kurşunsuz HASL, OSP…), lehim maskesi ve serigrafi renkleri.
- Kontrollü empedans: hedef, tolerans, katman, referans düzlem.
- Via işlemi (açık, örtülü, tıkalı, dolgulu; IPC-4761 tipi), elektriksel test (IPC-D-356’ya göre %100) ve işaretlemeler.

## Sık yapılan hatalar

- Footprint’i veri sayfasıyla karşılaştırmamak; alttan görünüşü üstten sanmak.
- Sınıfı çizime yazmamak. Üretici bu durumda kendi varsayılanına göre üretir; bu sizin beklediğiniz olmayabilir.
- "Garanti olsun" diye Sınıf 3 istemek: maliyet ve teslim süresi artar.
- IPC-7351 yoğunluk seviyeleriyle IPC-2221 üretilebilirlik seviyelerini karıştırmak.
- Yalnızca Gerber göndermek; delik dosyası, çizim ve katman yığını olmadan üretici tahmin yürütür.
- Revizyonu yok saymak: aynı numaralı standardın iki revizyonu farklı değer verebilir.

> [!QUIZ] Yıllarca çalışması gereken ama kısa bir kesintinin tehlike yaratmadığı bir endüstriyel kontrol kartı hangi sınıftır?
> Sınıf 2. Uzun ömür ve sürekli çalışma beklenir ama kesinti kritik değildir. Sınıf 3, kesintinin kabul edilemediği havacılık ve yaşam desteği gibi uygulamalar içindir.

> [!QUIZ] Sınıf 3 bir kart otomatik olarak Seviye C ile mi tasarlanmalıdır?
> Hayır. Sınıf bitmiş kartın kabul kriterlerini, seviye ise özelliklerin üretim zorluğunu belirler; ikisi bağımsızdır. Yüksek güvenilirlikli bir kartta mümkün olan her yerde Seviye A veya B kullanmak verimi artırır.

> [!QUIZ] Bir lehim bağlantısının kabulüne hangi belgeyle bakılır? Çıplak kartın delik kaplama kalınlığına hangisiyle?
> Lehim bağlantısı için IPC-A-610 (süreç gereksinimleri J-STD-001’de). Delik kaplama kalınlığı çıplak kart kabul kriteridir: IPC-6012.

> [!QUIZ] Aralıkları IPC-2221B’ye göre tasarlanmış eski bir kartı yeni revizyonla kontrol ediyorsunuz. Polimer kaplı dış katmanda hangi fark sizi şaşırtabilir?
> IPC-2221C’de bu kategorinin değerleri büyüdü: 301–500 V satırında 0,8 mm yerine 1,6 mm. Kart hangi revizyona göre kabul edilecekse onunla karşılaştırın.

## Kontrol listesi

- Gereksinimler yazılı, sınıf bunlara göre seçildi.
- Footprint’ler veri sayfalarıyla kontrol edildi.
- Katman yığını, sınıf ve yüzey kaplaması iz çiziminden önce üreticiyle netleştirildi.
- ERC ve DRC temiz, tasarım bir başkası tarafından incelendi.
- Üretim çiziminde sınıf, malzeme, kalınlık, kaplama, delik tablosu ve test şartı var.
- Hangi revizyonların geçerli olduğu sözleşmede ya da çizimde yazılı.
`,
    en: `
## Why it matters

A printed circuit board moves through a chain of steps from the schematic to a tested assembly, and each step hands data to the next. A mistake made early (a wrong footprint, a stack-up nobody checked with the fabricator) becomes more expensive at every step after it. Your fabricator and assembler also work to the IPC standards; you don’t need to memorise them, but you should know which document answers which question.

## The design flow

1. **Requirements:** function, interfaces, power, environment (temperature, humidity, vibration), expected life and cost. These decide the board class.
2. **Schematic:** draw the circuit, choose real part numbers, run the **ERC** (electrical rule check).
3. **Library:** every part needs a footprint that matches its datasheet exactly. Build surface-mount land patterns to **IPC-7351**; check pin 1 and the pin numbering against the datasheet.
4. **Board outline and stack-up:** outline, mounting holes, connector positions and the layer structure. Settle the stack-up with your fabricator ([[lesson:stackup|stack-up lesson]]).
5. **Placement:** connectors and mechanically fixed parts first, then power stages, clocks, high-speed parts and sensitive analog.
6. **Routing:** critical nets first, then the rest. Enter the design rules before you start, based on the fabricator’s capabilities and the [[lesson:spacing|voltage spacing]] you need.
7. **Checks:** the **DRC** (design rule check) and a review by another engineer.
8. **Fabrication outputs:** Gerber (preferably X2), ODB++ or IPC-2581; drill files, IPC-D-356 netlist, fab drawing, stack-up. For assembly: BOM, pick-and-place file and assembly drawing.
9. **Fabrication, assembly and test:** the fabricator’s DFM check and bare-board electrical test; placement, reflow and inspection (AOI, X-ray); in-circuit and functional test. What you learn feeds the next revision.

> [!TIP] Agree the stack-up, the board class and the surface finish with your fabricator **before routing**. Changing them after layout means re-checking impedance, spacing and pads.

## Who is IPC?

IPC is a trade association founded in 1957 by printed-circuit manufacturers. It publishes the standards that give electronics manufacturing a common language, from design and materials to the bare board and the assembly. In June 2025 the association renamed itself the **Global Electronics Association**; the standards and certification programmes keep the IPC name. What you write on a drawing or an order, "IPC-6012", has therefore not changed.

These standards are made binding by a contract, not by law: the document and the class you write on your fabrication drawing and your order are the yardstick between you and the fabricator.

## A map of the IPC documents

The documents fall into families, and a board passes through them in order.

[[fig:standards-map]]

For a beginner the first ones to look at are IPC-2221, IPC-6012, IPC-A-600, IPC-A-610 and J-STD-001; the others follow as the subject comes up.

### Design

| Document | What it answers |
|---|---|
| IPC-2221 | Generic design rules: spacing by voltage (Table 6-1), annular ring, fabrication allowance, producibility levels |
| IPC-2222 | Extra rules for rigid organic boards, e.g. lead-to-hole clearance |
| IPC-2223 | Design rules for flexible boards |
| IPC-2226 | Design rules for high-density (HDI) boards and microvias |
| IPC-2152 | Current-carrying capacity of conductors, e.g. power trace widths |
| IPC-7351 | Surface-mount land patterns: from package dimensions to pad sizes. A newer guideline on the same subject: IPC-7352 |
| IPC-4761 | Protection of vias: the types of tenting, plugging and filling |
| IPC-7525 | Stencil design: aperture size and stencil thickness |

### Materials and finishes

| Document | What it answers |
|---|---|
| IPC-4101 | Laminate and prepreg specifications (by "slash sheet" number) |
| IPC-4552 | Requirements for the ENIG (electroless nickel / immersion gold) finish |
| IPC-SM-840 | Qualification and performance of solder mask |

### Bare board

| Document | What it answers |
|---|---|
| IPC-6012 | Qualification and performance of rigid bare boards: what is measured for acceptance |
| IPC-6013 | The same for flexible boards |
| IPC-6018 | The same for high-frequency (microwave) boards |
| IPC-A-600 | Pictures of acceptable and rejectable bare-board conditions |
| IPC-9252 | Electrical testing of the unpopulated board |

### Assembly

| Document | What it answers |
|---|---|
| J-STD-001 | Requirements for soldered assemblies: materials, process, soldering |
| IPC-A-610 | Acceptability of electronic assemblies: solder joints, part position |
| IPC-7711/21 | Rework, modification and repair of assembled boards |

### Shared by all

| Document | What it answers |
|---|---|
| IPC-T-50 | Terms and definitions: what exactly "via", "annular ring" and "land" mean |
| IPC-TM-650 | Test methods: how the measurements that the other documents refer to are made |
| IPC-2581 | Transfer of the manufacturing data in a single file |

> [!NOTE] The documents work in pairs. IPC-6012 says **what is measured** and the limits; IPC-A-600 shows **what it looks like**. In the same way, J-STD-001 is the process requirement and IPC-A-610 the visual acceptance document.

Choosing trace width with IPC-2152 is covered in the [[lesson:trace-current|current-carrying traces lesson]].

## Revision letters

The first issue of a standard carries no letter; later ones go A, B, C. IPC-2221 is a good example: the first issue appeared in 1998, A in 2003, B in 2012 and **C in December 2023**.

A revision is not a detail; it changes numbers. Between polymer-coated external conductors IPC-2221C asks for **1.6 mm** at 325 V; in IPC-2221B the value was 0.8 mm.

[[calc:spacing?V=325&loc=poly|See the two revisions side by side]]

- Have the contract state which revision applies: a named revision, or the one in force on the date of the order.
- When you review an old design, compare it with the revision it was made to.
- In IPC’s list of documents some standards carry the note "no longer maintained"; IPC-2152 (2009) and IPC-7351B (2010) are among them. They are not withdrawn; no new revision is expected.

## Access to the standards

IPC documents are sold and protected by copyright; their tables and figures may not be reproduced without permission. That is why the tools on this site cite the standards by name only and say where each value was taken from. The test methods of IPC-TM-650, however, are published one by one, free of charge.

On a critical design the standard itself has the last word: look at the copy your company or your fabricator holds.

## Classes 1, 2 and 3

The class describes how reliable the finished product must be. It is defined in IPC-6011/6012, and the assembly standards (IPC-A-610, J-STD-001) use the same classes.

| Class | Meaning | Typical products |
|---|---|---|
| 1 | General electronics: basic function is enough | Toys, simple consumer goods |
| 2 | Dedicated service: long life wanted, interruption not critical | Industrial controls, telecom |
| 3 | High reliability: no downtime tolerated | Aerospace, life support, defence |

The class changes measurable acceptance criteria. Examples from IPC-6012:

- **Hole copper plating:** 20 µm average (Class 1–2), 25 µm (Class 3).
- **Annular ring:** Class 1 accepts 180° and Class 2 90° hole breakout (Class 2 internal only with teardrops/fillets); Class 3 requires at least 0.050 mm external and 0.025 mm internal.
- **Conductor width reduction** (isolated defects): up to 30 % in Class 1, 20 % in Class 2–3.

[[calc:ipcref?c=2|Highlight Class 2 in the IPC rules]] [[calc:ipcref?c=3|Compare with Class 3]]

A higher class means more inspection and a tighter process; price and lead time go up.

## Producibility levels A, B and C

There is a second axis, **independent** of class. IPC-2221 describes how hard a feature is to build with three levels: **A** general (easiest), **B** moderate, **C** high precision. The level sets values such as the land fabrication allowance (A 0.4 / B 0.25 / C 0.2 mm) and hole position tolerance. A Class 3 board can be designed at Level A, and a Class 1 phone board at Level C.

For a 0.3 mm finished-hole via in a 1.6 mm board, the padstack calculator gives these minimum pad diameters (external / internal): **Level A** 0.875 / 0.925 mm, **Level B** 0.725 / 0.775 mm, **Level C** 0.675 / 0.725 mm.

[[calc:padstack?lv=A|Open Level A]] [[calc:padstack?lv=C|Open Level C]]

> [!WARN] Don’t confuse these with the IPC-7351 density levels. IPC-7351 also uses A/B/C, but there they describe how far the pads extend beyond the package (A most, B nominal, C least). Same letters, different meanings.

## How to choose

1. **Start from the end use and the customer contract.** Most commercial and industrial products are Class 2; choose Class 3 only when the product really needs it.
2. **Specify the same class** for the bare board (IPC-6012) and the assembly (IPC-A-610 / J-STD-001).
3. **Use Level A or B where there is room;** choose Level C only for features where density forces it (e.g. under a BGA).
4. **Confirm the fabricator can build that class and level** from its capability sheet.

## Example: an industrial sensor board

A 4-layer, 1.6 mm board for a sensor powered from 24 V, mounted in a control cabinet. Expected life is ten years; a failure is annoying but not dangerous. That is the description of **Class 2**. The board is not dense, so **Level B** is enough for vias and pads.

[[calc:padstack?lv=B|Open the Level B via calculation]]

A 0.3 mm finished-hole via needs at least a **0.725 mm** pad outside and **0.775 mm** inside. The estimated drill is 0.4 mm and the aspect ratio **4.0 : 1**, comfortably below the 5:1 that IPC-2221 prefers. The fab drawing says "Fabricate per IPC-6012 Class 2, accept per IPC-A-600 Class 2", and the assembly order says "IPC-A-610 Class 2".

## What goes on the fab drawing

- Outline, dimensions and tolerances; finished board thickness and tolerance.
- Stack-up: layer order, copper weights, dielectric thicknesses, material (IPC-4101 slash sheet number or laminate name, Tg).
- Performance class and acceptance: IPC-6012 Class X, IPC-A-600.
- Drill table: finished sizes, plated/non-plated, tolerances.
- Surface finish (ENIG, lead-free HASL, OSP…), solder mask and silkscreen colours.
- Controlled impedance: target, tolerance, layer, reference plane.
- Via treatment (open, tented, plugged, filled; IPC-4761 type), electrical test (100 % against IPC-D-356) and markings.

## Common mistakes

- Not checking footprints against the datasheet; reading a bottom view as a top view.
- Leaving the class off the drawing. The fabricator then builds to its own default, which may not be what you expected.
- Asking for Class 3 "just to be safe": cost and lead time rise.
- Mixing up the IPC-7351 density levels with the IPC-2221 producibility levels.
- Sending only Gerbers; without drill files, a drawing and the stack-up, the fabricator has to guess.
- Ignoring the revision: two revisions of the same standard number can give different values.

> [!QUIZ] An industrial control board must run for years, but a short outage is not dangerous. Which class is it?
> Class 2. Long life and continued performance are wanted, but interruption is not critical. Class 3 is for applications where downtime is unacceptable, such as aerospace or life support.

> [!QUIZ] Must a Class 3 board automatically be designed at Level C?
> No. The class sets the acceptance criteria of the finished board; the level sets how hard the features are to build. They are independent. On a high-reliability board, using Level A or B wherever possible improves yield.

> [!QUIZ] Which document tells you whether a solder joint is acceptable? Which one covers the plating thickness in the holes of a bare board?
> For the solder joint, IPC-A-610 (with the process requirements in J-STD-001). Hole plating thickness is a bare-board acceptance criterion: IPC-6012.

> [!QUIZ] You are checking an old board, whose spacings were designed to IPC-2221B, against the new revision. Which difference on a polymer-coated outer layer may surprise you?
> The values of this category grew in IPC-2221C: 1.6 mm instead of 0.8 mm in the 301–500 V row. Compare the board with the revision it will be accepted to.

## Checklist

- Requirements are written down and the class follows from them.
- Footprints are checked against the datasheets.
- Stack-up, class and surface finish are settled with the fabricator before routing.
- ERC and DRC are clean, and someone else has reviewed the design.
- The fab drawing states class, material, thickness, finish, drill table and test requirement.
- The contract or the drawing states which revisions apply.
`,
  },
};
