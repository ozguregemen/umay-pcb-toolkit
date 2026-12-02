# Benzer araçlarla karşılaştırma

Bu belge, Umay PCB Toolkit'i yaygın PCB ve elektronik hesaplayıcılarıyla karşılaştırır, onların daha iyi yaptığı şeyleri ve bu sürümde eklenenleri listeler. İnceleme Kasım 2026'da yapıldı; bilgiler üreticilerin sayfaları, belgeleri ve kaynak kodlarından derlenmiştir.

## İncelenen araçlar

| Araç | Platform / lisans | Öne çıkan yanı |
|---|---|---|
| **Saturn PCB Toolkit** (v8.48) | Windows, ücretsiz, kapalı kaynak | En kapsamlı masaüstü PCB hesaplayıcısı; 20'ye yakın sekme, malzeme kütüphanesi, protokol hazır ayarları |
| **KiCad PCB Calculator** | Masaüstü, GPL-3 | 15 panel; TransLine (9 hat yapısı, analiz/sentez, kayıp), regülatör, zayıflatıcı, renk kodu, kablo, IEC 60664 (geliştirme sürümü) |
| **Sierra Circuits (protoexpress)** | Web, ücretsiz | 2B alan çözücülü empedans, IPC-2152 iz genişliği, via, PDN analizörü, stack-up tasarımcısı |
| **Altium** | Web hesaplayıcılar ücretsiz; katman yığını yöneticisi ücretli | Alan çözücü, lehim maskesi ve pürüzlülük, kapsamlı makaleler |
| **Polar Si9000e** | Windows, ticari | 100+ yapı, alan çözücü, kayıp ve pürüzlülük modelleri, S-parametre |
| **Rogers MWI** | Web, ücretsiz | RF hatları, dispersiyon, pürüzlülük, Rogers laminat kütüphanesi |
| **JLCPCB / PCBWay / Eurocircuits / NextPCB** | Web, ücretsiz | Üreticinin gerçek katman yığınlarına bağlı empedans, DFM kontrolü |
| **Digi-Key** | Web, ücretsiz | ~31 genel elektronik hesaplayıcı (Ohm, bölücü, LED, 555, filtre, SMD kodu) |
| **mbedded.ninja (NinjaCalc)** | Web, ücretsiz | Her hesaplayıcı bir anlatım makalesinin içinde; buck/boost, Sallen-Key |
| **Omni Calculator** | Web, reklamlı | Her hesaplayıcının etrafında açıklayıcı makale |
| **Broadcom AppCAD, wcalc** | Masaüstü | RF hat ve sistem hesapları |

## Özellik karşılaştırması

✓ var · ◐ kısmen · ✗ yok · **yeni** = bu sürümde eklendi

| Özellik | Umay | Saturn | KiCad | Sierra (web) |
|---|---|---|---|---|
| İz genişliği IPC-2221 | ✓ | ✓ | ✓ | ✓ |
| IPC-2152 düzeltme katsayılarıyla | ✓ (yöntem açık) | ✓ (yöntem belgesiz) | ✗ | ✓ |
| Genişlik / akım / ΔT yönünde çözüm | ✓ üç yön | ◐ iki yön | ◐ | ◐ |
| Aşındırma faktörü ve kaplama | ✓ **yeni** | ✓ | ✗ | ✓ |
| Deri kalınlığı ve AC direnç | ✓ **yeni** | ◐ yalnız deri kalınlığı | ◐ | ✗ |
| Empedans yapı sayısı | 9 | 6 + diferansiyeller | 9 | çok sayıda (alan çözücü) |
| Hedef empedanstan genişlik (sentez) | ✓ | ✗ | ✓ | ✓ |
| Tolerans penceresi, geçti/kaldı | ✓ **yeni** | ✓ | ✗ | ◐ |
| Kayıp: dielektrik, iletken, pürüzlülük | ✓ (pürüzlülük **yeni**) | ✗ | ✓ | ✓ |
| Koaksiyel ve iki telli hat | ✓ **yeni** | ✗ | ✓ | ✗ |
| Lehim maskesi etkisi | ✗ | ✗ | ◐ | ✓ |
| Kenardan kuplajlı dışındaki diferansiyeller (broadside) | ✗ | ✓ | ✗ | ✓ |
| Via: DC, termal, L/C, adım yanıtı | ✓ | ✓ | ✓ | ✓ |
| Via saplama (stub) rezonansı | ✓ **yeni** | ◐ (diferansiyel via) | ✗ | ✓ |
| Diferansiyel via empedansı (Simonovich yöntemi) | ✓ **yeni** (düzlemsiz üst sınırla birlikte; üç açıklık biçimi) | ✓ (aynı denklemler) | ✗ | ✓ (alan çözücü) |
| Pad ve halka (IPC-2221/2222/6012) | ✓ | ✓ | ◐ | ◐ |
| Pad arası iz geçişi (BGA) | ✓ **yeni** | ✓ | ✗ | ✗ |
| SMD pad boyutu (IPC-7351 yöntemi: Z, G, X) | ✓ **yeni** (çip, gull-wing, QFN/DFN) | ◐ (yalnız BGA land çapı) | ✗ | — (incelenmedi) |
| Gömülü direnç (tabaka direnci, kare sayısı) | ✓ **yeni** (tolerans penceresi, güç yoğunluğu, TCR ile) | ✓ | ✗ | — (incelenmedi) |
| İletken aralığı (IPC-2221 Tablo 6-1) + ters çözüm | ✓ IPC-2221C ve 2221B, iki değer yan yana | ✓ (2221C) | ✓ (2221C) | ✓ |
| Eritme akımı | ✓ | ✓ | ✓ | ✗ |
| Karışma | ✓ | ◐ (desteklenmiyor) | ✗ | ✓ |
| PDN hedef empedansı + empedans grafiği | ✓ | ◐ | ✗ | ✓ |
| Termal (Tj, soğutucu) | ✓ | ✓ | ✗ | ◐ |
| DC-DC buck/boost güç katı | ✓ **yeni** | ✗ | ✗ | ✗ |
| Ohm, bölücü, LED, RC, E-serisi | ✓ | ✓ | ◐ | ✗ |
| Bileşen toleransı analizi | ✓ **yeni** | ✗ | ✗ | ✗ |
| Renk kodu ve SMD kodu | ✓ **yeni** | ✗ | ◐ (renk) | ✗ |
| RF zayıflatıcı | ✓ **yeni** | ✓ | ✓ | ✗ |
| Düzlemsel spiral bobin | ✓ **yeni** | ✓ | ✗ | ✗ |
| Kristal yük kapasitesi, PPM | ✓ **yeni** | ✓ | ✗ | ✗ |
| Seri/paralel eşdeğer | ✓ **yeni** | ✓ | ✗ | ✗ |
| 555 zamanlayıcı | ✓ **yeni** | ✗ | ✗ | ✗ |
| Yansıma, VSWR, geri dönüş kaybı | ✓ **yeni** | ✗ | ✗ | ✓ |
| Vida deliği ve matkap tabloları | ✓ **yeni** (ISO 273 delik, baş ve pul çapı, yasak bölge; metrik, kesirli ve numara/harf matkap) | ✓ (matkap ve diş tabloları) | ✗ | ✗ |
| Dikdörtgen ↔ kutupsal dönüşüm | ✓ **yeni** (eşlenik ve 1/z ile) | ✓ | ✗ | ✗ |
| IPC kabul kriterleri özeti | ✓ | ✗ | ◐ | ◐ (blog) |
| **Öğrenme yolu, rehberli dersler** | ✓ **yeni** | ✗ (yardım PDF'i) | ✗ | ◐ (makaleler) |
| Her sonuçla formül ve kaynak | ✓ | ◐ | ◐ | ◐ |
| Paylaşılabilir bağlantı, metin özeti, yazdırma | ✓ | ◐ (yazdırma) | ✗ | ◐ (hesapla kayıt) |
| Platform | Her tarayıcı, mobil, açık kaynak (MIT) | Yalnız Windows, kapalı | Masaüstü, GPL | Web |
| Stack-up tasarımcısı | ✓ **yeni** (kapalı form) | ✗ | ✗ | ✓ |
| Empedans eşleştirme, Smith abağı | ✓ **yeni** | ✗ | ✗ | — (incelenmedi) |
| Üretici kabiliyet kontrolü | ✓ **yeni** (JLCPCB, PCBWay, Eurocircuits) | ✗ | ✗ | ◐ (kendi üretimi) |
| Alan çözücü | ✗ | ✗ | ✗ | ✓ |

## Onların daha iyi yaptığı ve bu sürümde eklenenler

- **Saturn:** diferansiyel çift hazır ayarları ve toleranslı geçti/kaldı ışığı → empedansta arayüz hedefleri (RF 50, USB 90, PCIe 85, Ethernet/LVDS/HDMI 100 Ω) ve tolerans kontrolü; sentezde toleransı sağlayan genişlik aralığı.
- **Saturn:** aşındırma faktörü, kaplama, akım yoğunluğu, deri kalınlığı → iz genişliğine eklendi; ayrıca AC direnç tahmini.
- **Saturn:** birim uzunluk L ve C, via rezonans frekansı → eklendi.
- **Saturn:** kristal yük kondansatörleri ve PPM, seri/paralel R-L-C, spiral bobin, Pi/T zayıflatıcı, pad arası iz geçişi → ayrı hesaplayıcılar olarak eklendi.
- **Saturn:** gömülü direnç, mekanik tablolar (matkap ve vida) ve dikdörtgen ↔ kutupsal dönüşüm → eklendi. Gömülü dirençte toleransların direnci ne kadar oynattığı ve güç yoğunluğu; vidada kartın üstüne oturan baş, pul ya da somunun çapı ve çevresindeki yasak bölge de hesaplanır.
- **Saturn:** diferansiyel via empedansı → eklendi. Yöntem Saturn'ün kullandığı Simonovich denklemleridir; makaledeki örnekte iki araç aynı sonucu verir (via başına 31,78 Ω, etkin Dk 6,75). Umay ayrıca yöntemin geçerlilik sınırını ve az düzlemli kartların yaklaştığı üst sınırı gösterir.
- **KiCad:** koaksiyel ve iki telli hat, köprülü T zayıflatıcı, renk kodu → eklendi.
- **Sierra / Polar / Rogers:** bakır pürüzlülüğünün iletken kaybına etkisi (Hammerstad modeli), via saplama rezonansı, yansıma hesaplayıcısı → eklendi.
- **Digi-Key / mbedded.ninja:** 555 zamanlayıcı, SMD direnç kodları, buck/boost güç katı → eklendi.
- **Omni / mbedded.ninja / Sierra:** hesaplayıcıları anlatımla birlikte sunmak → öğrenme yolu ve her hesaplayıcıdan ilgili derse bağlantı.

## Umay'ın öne çıktığı yerler

- **Öğrenme yolu:** incelenen araçların hiçbirinde sıralı ders, rehberli örnek ve "kendini sına" soruları yok. Umay'da 35 ders var; her ders örnek değerlerle hesaplayıcıyı açar ve dersteki sayılar hesaplayıcıyla doğrulanmıştır.
- **Sonraki adım ve grafik:** bir sonucun altındaki kartlar, o değerin genellikle götürüldüğü hesaplayıcıyı değerler dolu olarak açar (iz genişliği → eritme akımı, DC-DC → MOSFET kayıpları, ani akım → sigorta darbe kontrolü). 24 hesaplayıcıda bir sonucun tek bir girdiyle nasıl değiştiği grafik olarak çizilir. İncelenen araçlarda hesaplar birbirinden bağımsız sayfalardır.
- **Üretim notu oluşturucu:** Gerber dosyalarının söylemediklerini sorar ve üretim çizimine girecek numaralı notları İngilizce ya da Türkçe yazar; incelenen hesaplayıcılarda karşılığı yoktur.
- **Formülün kaynağı:** 26 hesaplayıcıda, hesap adımlarının altında "Bu formül nereden geliyor?" kutusu ana formülün dayandığı yasayı ya da ölçümü, ona götüren adımı ve geçerlilik sınırını verir. İncelenen araçlar formülü en fazla adıyla anar.
- **Hesap adımları:** bütün hesaplayıcılar sonucun hemen altında hesabı adım adım gösterir: simgelerle formül, aynı formül girilen sayılarla ve çıkan değer. İncelenen araçların hiçbiri sayıları formüle yerleştirip göstermez; kullanıcı sonucu elle doğrulayabilir.
- **Tolerans ve bütçe araçları:** empedans tolerans analizi (her parametrenin payı, en kötü durum, RSS) ve güç ağacı (her regülatörün akımı, kaybı, sıcaklığı) tek formülden öte tasarım kararı verir; Saturn'de karşılığı yoktur. Aynı türden iki araç daha: sonlandırma ve zamanlama bütçesi (sonlandırma değerleri, alıcıdaki seviyeler, kurulum ve tutma payı) ile koruma elemanı seçimi (TVS, sigorta, PTC ve ters kutup korumasının veri sayfası değerleriyle çapraz kontrolü).
- **Şeffaflık:** IPC-2152 yöntemi ve tüm formüller açık; Saturn'ün IPC-2152 yöntemi belgelenmemiştir ve kullanıcılar sonuçları sorgulamaktadır.
- **Doğrulama:** motor testleri ve tüm şemaların TR/EN testi her değişiklikte otomatik çalışır; değerler elle veya tam çözümlerle hesaplanmıştır.
- **Tolerans analizi:** bileşen toleranslarının çıktıya etkisi (en kötü durum ve RSS) incelenen araçlarda yoktur.
- **Erişim:** kurulum gerektirmez, her işletim sisteminde ve telefonda çalışır, açık kaynaktır, sonuçlar bağlantıyla paylaşılır.
- **Tasarım raporu ve KiCad'e aktarım:** bir projenin kayıtlı hesapları, girdileri, sonuçları ve hesap adımlarıyla yazdırılabilir tek bir rapora dönüşür; üretici sınırları ve net sınıfları KiCad'in özel tasarım kuralı dosyası olarak dışa aktarılır. İncelenen hesaplayıcılarda ikisi de yoktur.
- **Bulma ve saklama:** arama yalnız araç adlarını değil ders metinlerini ve sözlük terimlerini de tarar; araçlar sık kullanılanlara eklenir, hesaplar adıyla ve projesiyle kaydedilip dosya olarak dışa aktarılır (Saturn'de proje ya da kayıt kavramı yoktur).

## Henüz eklenmeyenler (gelecek iş)

| Özellik | Neden şimdi değil |
|---|---|
| Alan çözücü, lehim maskesi etkisi, broadside ve dual stripline | Kapalı form denklemler güvenilir değil; 2B sayısal çözüm gerekir |
| IEC 60664-1 / IEC 62368-1 creepage ve clearance | Ücretli standart tabloları; doğrulanmış kaynak gerekir |
| Kablo akım taşıma kapasitesi (AWG ampacity) | Değerler kurulum koşuluna göre değişir, ortak bir standart yok |
| Dönüş vialarının ve padlerin via empedansına etkisi, S-parametre / Touchstone çıktısı | Sayısal modelleme gerektirir; diferansiyel via aracı bunları bilerek dışarıda bırakır |
| Galvanik korozyon tablosu | Faydalı ama daha düşük öncelikli |
| Malzeme kütüphanesi (Dk/Df frekansa göre) | Üretici verileri lisans ve doğrulama ister; şimdilik hazır değer çipleri var |
| BGA land çapı (top çapından) | Saturn'de var; Umay yalnızca pratik kuralı not olarak verir. Doğrulanmış tablo gerekir |
| Kılavuz (tap) matkap çapları, havşa başlı vidalar, inç vidaların boşluk sınıfları | Saturn'de diş tabloları var. Yayımlanmış inç boşluk tabloları birbirini tutmuyor; doğrulanmış kaynak gerekir |
