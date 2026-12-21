# Voleybol Yıldızı – İlerleme Notları

## Durum: TAM SÜRÜM TAMAMLANDI ✅ (20 Aralık 2026)

Oynamak için `index.html` dosyasını tarayıcıda (Chrome/Edge) aç. Tek dosyadır, telefona da kopyalanabilir.

## Yapı
- Kaynak kod `src/` klasöründe parçalar halinde. **Düzenlemeyi `src/` içinde yap, sonra `bash build.sh` çalıştır.**
  - `style.css` – görünüm
  - `data.js` – ligler (TR, PL, IT, BR, JP – kurgusal kulüpler), mağaza, sponsorlar, aktiviteler, 28 olay, 30 başarım, hedef şablonları, manşetler
  - `core.js` – durum, kayıt/göç, ilişkiler, ekonomi, haftalık döngü, hedefler, başarımlar, günlük ödül, ses, efektler
  - `minigames.js` – zamanlama, refleks, hızlı tıklama, vuruş (yön+falso+güç)
  - `match.js` – maç motoru, yedek kulübesi, kritik anlar, sakatlık, Avrupa Kupası, milli takım
  - `screens.js` – ana menü, 5 sekme, zam isteme
  - `season.js` – sezon sonu ödülleri, milli turnuva, yaşlanma, transfer, emeklilik, Efsaneler Salonu
- `build.sh` → hepsini `index.html`'e birleştirir.
- `yedek/index_v0_orijinal.html` – ilk sürüm, `yedek/index_v1_tam_surum.html` – bu sürüm.
- `.claude/testharness.js` – otomatik test (mini oyunları taklit edip sezonlar oynar), `.claude/serve.js` – test sunucusu.

## Yapılanlar
- [x] İlişkiler: hoca (ilk 6 / zam), takım (maçta sana gelen top), taraftar (hype/sponsor), aile & partner (moral), milli hoca (davet). Her hafta azalır.
- [x] Yedek kalma riski (hoca, form, enerji), kulübe tepkisi seçimi
- [x] Antrenman: yetenek yükseldikçe zorlaşan mini oyunlar + azalan gelişim; 4 farklı mini oyun türü
- [x] Enerji ekonomisi: kahvaltı/masaj haftada 1, fiyatlar maaşla artar
- [x] Yıldız seviyesi (hype) → mağaza kilitleri, personel maaşı, sponsor seviyeleri; hype azalan getiri + haftalık düşüş
- [x] Lüks eşyalar eskir, bakım gerekir; lüks yaşam puanı → sponsorlar (11 kademe)
- [x] Personel (antrenör, fizyo, diyetisyen, menajer, PR) haftalık maaşlı
- [x] Sakatlık (3 tür), doping/men cezası, borç/yatırım gibi gecikmeli sonuçlar
- [x] 28 olay (riskli seçenekler, partner, kaptanlık, bahis skandalı…)
- [x] Maçta set sayısında ⚡ KRİTİK AN, MVP, gazete manşeti, taraftar yorumu, form çipleri
- [x] Avrupa Kupası (ilk 2), Milletler Ligi, sezon sonu Olimpiyat/Avrupa/Dünya turnuvası + madalyalar
- [x] Yurt dışı transfer (4 lig), sözleşme süresi/yenileme, zam isteme, maaş tavanı
- [x] Sezon hedefleri (bitince yenisi gelir), 30 başarım, günlük ödül serisi, Efsaneler Salonu + miras puanı
- [x] Ses efektleri (kapatılabilir), konfeti, bildirimler, hızlı maç modu
- [x] Eski (v2) kayıtların göçü, JSON yedekle/yükle
- [x] Otomatik denge testi: 4 pozisyon × farklı beceri seviyeleri, 4–12 sezon, hatasız

## Sonra dönülecek (tasarım / insan testi gerekli)
- Mini oyunların zorluğu gerçek parmakla denenmeli (özellikle refleks süresi ve vuruştaki savunmacı menzilleri).
- Maç uzunluğu: set 15'e, en fazla 20'de biter. Uzun/kısa gelirse `match.js` içindeki 15/20 değerleri.
- Geç kariyerde iyi oyuncu çok domine edebilir (uzun galibiyet serileri). Gerekirse `starAdj` artırılır.
- Grafik: sahadaki oyuncular basit daireler. İleride sprite/animasyon eklenebilir.

---
## v2 – Kariyer oyunu akışı (20.12.2026)
Kullanıcının gönderdiği ekran görüntülerindeki akış voleybola uyarlandı (isim/marka/görünüm kopyalanmadı, gerçek parayla mağaza yok).
- **Ev**: ◀ ▶ ile Durum / İstatistik (Sezon-Kariyer-Milli) / Sözleşme (maaş, sayı primi, as-blok primi, transfer değeri, menajer/antrenör) / Sponsorlar (10 kategori, maç başı toplam, menajer+kaptan primi)
- **Alt bar**: Lig • Yetenek • Hayat • Oyna, üstünde "Yıl • Sonraki maç • Hafta" şeridi
- **Lig**: Tablo (▲▼ ile 7 lig arasında gezinme, yükselme/düşme/Avrupa renkleri), Fikstür (lig + kupa maçları, sonuç, İ/D)
- **Lig basamakları**: 2. Lig → 1. Lig → Sultanlar/Efeler Ligi; ilk 2 yükselir, son 2 düşer. Oyuncu 16 yaşında 2. Lig'de (Konya Anadolu Spor) başlar. **Türkiye Kupası** (tüm Türk ligleri, dev avcılığı bonusu).
- **Yetenek**: Yetenek puanı (YP) sistemi – Alıştırma (mini oyunlar) ve maç puanıyla YP kazanılır, ▶ ile istenen yeteneğe harcanır; Sıralama (kritik anlardaki başarı oranları); İç (enerji içeceği)
- **Hayat**: ilişki satırları + ▶ ile ilişkiye özel aktiviteler; partner bulma; Lüks (Eşyalar/Araçlar/Gayrimenkul), Kumar (yalnız oyun parası, kasa avantajlı, skandal riski), Ödüller (% başarı)
- **Dükkan**: Ayakkabı (giyilir, maçta aşınır; yoksa ceza), Enerji içeceği kutuları, Ekipman, Personel, Hizmet
- **Oyna**: haftanın tüm maçları → maç öncesi ekranı (maç sponsoru, maç topu, enerji, içecek) → maç. Maçta 💪 Çalışkanlık / 🎯 Odak ayarları, ralli ralli azalan enerji, maç içinde içecek.
- Kayıt v4; v3 ve daha eski kayıtlar otomatik dönüştürülür (gerçek v3 kaydıyla test edildi).
- Test: `.claude/testharness.js` yeni akışa göre yazıldı; 4 pozisyon, 0.3–0.75 beceri, 5–9 sezon – hata yok. Gerçek bir v3 kaydından devam edilerek 3 sezon oynatıldı (yükselme/düşme dahil) – hata yok. Başlangıç takımı 2. Lig'in en zayıfı: orta seviye bot 2. Lig'den 2. sezonda çıkıyor ve 8 sezonda 4 yıldızda kalıyor; güçlü bot 4. sezonda 5 yıldıza ulaşıyor. Bot testinde Libero diğer pozisyonlardan güçlü görünüyor (mini oyun taklidinden kaynaklanıyor olabilir).
- Kaynak yedeği: `yedek/src_v1/`, derlenmiş yedek: `yedek/index_v2_kariyer_akisi.html`

### Sonra dönülecek (v2)
- Tasarım (kullanıcı şimdilik önemsiz dedi): NSS'e benzemeyen kendi görsel kimliğimiz
- Gerçek parmakla denge: Odak/Çalışkanlık enerji maliyeti, alıştırma YP miktarı, YP maliyet eğrisi
- Libero gerçek oyunda da fazla güçlü mü? kontrol et. Kumar 18 yaş altına kapalı.

## v2.1 – Maç anı, maç sonu, haftalık güncelleme (20.12.2026)
- **Maç anı**: üstte lig kodu + set bilgisi + hız okları (▶ Yavaş / ▶▶ Orta / ▶▶▶ Hızlı, tıklayınca döner; ayar `vs_speed` olarak kaydedilir). Saha küçüldü, altına renkli yorum akışı geldi (bizim sayı kırmızı, rakip mavi, senin fırsatın sarı; solda sayı sonrası skor). Hızlı modda animasyon yok, maç ~2 sn.
- **Maç İstatistikleri**: Fırsatlar, Sayılar, Asistler, As, Blok, Kurtarış, Hata, Maç Puanı; Antrenör/Takım/Taraftar değişim çubukları; Yıldız Puanı çubuğu (+hype); Paylaş (manşet + taraftar yorumu) ve Sıralama düğmeleri.
- **Haftalık Güncelleme** (lig maçından ya da sakat/cezalı geçen haftadan sonra): Maaş (+galibiyet primi), Sayı Primi (n), As/Blok Primi (n), Sponsorlar (+menajer/kaptan payı), Personel giderleri, Toplam; Enerji: dinlenme, ev/eşyalar, diyetisyen, toplam + büyük enerji çubuğu; Menajer ve Diyetisyen tutma düğmeleri.
- **Sıralama**: çubuklar artık %50 orta çizgisinden sağa (yeşil) ya da sola (kırmızı) sapıyor.
- Yedek: `yedek/index_v2_1_mac_ekranlari.html`

## v2.2 – Android uygulaması (20.12.2026)
- `android/` klasörü: Android Studio'da **File > Open > android** ile açılır. Ek kütüphane yok; tek Activity içinde tam ekran WebView (`MainActivity.java`).
- Her derlemede kökteki `index.html` otomatik olarak `app/src/main/assets/` içine kopyalanır (Gradle `copyGame` görevi). Yani akış: `src/` düzenle → `bash build.sh` → Android Studio'da ▶ Run.
- Paket: `com.voleybolyildizi.app`, minSdk 26 (Android 8), targetSdk 36, sürüm 2.1. Dikey ekran, kenardan kenara ekran için sistem çubuğu boşlukları ayarlı.
- Kayıt: WebView localStorage (uygulama verisi). Uygulama kapanınca/arkaya alınınca kayıt yapılır. 💾 Yedekle → telefonun **İndirilenler** klasörüne .json yazar; Kayıt Yükle → Android dosya seçici.
- Geri tuşu: açık pencereyi kapatır (zorunlu seçimlerde bir şey yapmaz), alt ekranlardan Ev'e döner, maç sırasında yok sayılır, Ev'de "Oyundan çık?" sorar. Android 13+ için OnBackInvokedCallback kullanılıyor (targetSdk 36'da eski onBackPressed çağrılmıyor).
- Oyun tarafı değişiklikleri: `androidBack()`, `exportSave` Android köprüsü, alt şerit + gezinme çubuğu tek blokta (`.foot`), başlangıç parası 450 ₺ (ilk ayakkabı alınabilsin), maç sonu ilişki bildirimleri kaldırıldı (rapor ekranında zaten var).
- Emülatörde (Medium_Phone, Android 16) test edildi: menü, yeni kariyer, eğitim, ana ekran, Lig, maç (dokunma + bas-tut mini oyunlar), maç istatistikleri, haftalık güncelleme, geri tuşu, zorla kapatıp açınca kayıt, yedekleme ve kayıt yükleme.
- Test APK'sı: `VoleybolYildizi-test.apk` (debug imzalı; telefona doğrudan kurulabilir, Play Store için değil).
### Sonra (Android)
- Play Store için imzalı release (AAB) + gerçek ikon/ekran görüntüleri; gizlilik politikası.
- Kumar bölümü mağaza kurallarında (simüle kumar) yaş sınırı/etiket gerektirir – yayından önce karar verilmeli.

## v2.3 – Maç hızı yeniden ayarlandı (3 kademe)
- Hızlı = eski Orta (~0,4 sn/ralli), Orta = eski Yavaş (~1 sn/ralli), Yavaş = yeni (~2,5 sn/ralli). Her kademe bir öncekinin ~2,5 katı.
- Eski "anında" mod kaldırıldı; daha önce Hızlı seçmiş oyuncular yeni Hızlı'ya geçer.
- Ayarlar `src/match.js` içinde `SPD_ST` (top animasyon adımı), `SPD_GAP` (ralli arası bekleme), `SPD_MOM` (kritik an sonrası bekleme).

---
## v3 – Gece sürümü (20–21.12.2026)
Gece boyunca otonom çalışıldı. Her faz ayrı commit (`git log`). Kendi verdiğim kararlar: `KARARLAR.md`.

### Nasıl test edilir
- `bash build.sh` → kökte `index.html` (tarayıcıda açınca oynanır).
- `node .claude/testharness.js [sezon] [pozisyon] [beceri]` → tarayıcısız otomatik sezon testi (bağımlılık yok). Varsayılan: 4 pozisyon × 3 beceri × 5 sezon; hata varsa çıkış kodu 1.
- `npm install` sonra `node .claude/gez.js etiket` → Playwright (makinedeki Edge) ile menü → kariyer → maç → kritik anlar → maç sonu turu; ekran görüntüleri `.claude/shots/`. `--maç=3` birden çok maç, `--3d=0` 2D mod, `--fps` FPS ölçümü.

- Ek tur seçenekleri: `--poz=0..3` (Smaçör/Pasör/Orta/Libero), `--3d=0` (2D yedek), `--fps`, `--ekran=0` (ekran turunu atla), `--akt=hepsi` (yan aktiviteleri oynat), `--ses` (sesi açık çalıştır), `--hız=0|1|2`, `--maç=18` (tam sezon).

### Sabah özeti (v3)
- **Hepsi yapıldı:** Faz 1–9 (APK hariç – Android SDK yok). Her faz ayrı commit; Faz 9 maddeleri ayrı ayrı commit edildi. Yedekler `yedek/index_v3_faz1..9.html`.
- **Oynamak için:** kökteki `index.html`'i aç. Ayarlar'dan 3D açılıp kapatılabilir (2D yedek tam çalışır).
- **Öne çıkanlar:** 5 setlik gerçek skor; Three.js 3D salon ve oyuncular; first-person smaç/servis (güç çubuğu + çizgi çekerek nişan, blok okuma, ağır çekim tekrar); blok/defans/pas anları; TV yayını sunumu; tamamen yeni "TV grafikleri" arayüzü + SVG ikonlar; 7 yan aktivite (plaj 2v2, tavla, pist, servis meydan okuması, basın, reklam, çocuk kampı); sentezlenmiş sesler + yükselen seyirci; maç sonu "Anın Tekrarı"; oyuncu görünümü; maç büyüklüğüne göre atmosfer; 12 yeni başarım.

### Faz 1 – Gerçek voleybol skor sistemi ✅
- Maç 5 set (3 kazanan). Set 25, tie-break 15 sayı, 2 fark. Sonsuz deuce olmasın diye 35'e (tie-break'te 25'e) ilk ulaşan seti alır.
- **Set hızlı ileri sarma**: setin ilk kısmı aynı olasılık modeliyle anında simüle edilir; önde olan takım 16–18'e (sabit `FF_START=17`, ±1) gelince oynanabilir kısım başlar. Tie-break `FF_TB=8` civarından başlar. Ekranda "Setin ilk bölümü: 17-15 • Son düzlük!" kartı çıkar.
- Simüle edilen kısımda da senin katkın yarı oranda hesaplanır (sayı/as/blok/kurtarış/asist ve hata), enerji %35 oranında azalır, maç puanına 0.4 ağırlıkla yansır.
- Kritik an artık genel "set sayısı" fonksiyonuyla (`setPointFor`): 24'te, deuce'ta ve tie-break'te 14'te; maç sayısında "MATCH POINT" etiketi.
- Ralli olasılığı gerçek voleybola yaklaştırıldı (fark ralli başına daha küçük, set başına küçük "form" dalgalanması). Önceden 25-9 gibi tek taraflı setler çoktu; şimdi 25-21, 27-25, 3-2 maçlar (%20–35 tie-break) görülüyor.
- Lig puanı: 3-0/3-1 = 3 puan, 3-2 = 2/1. `simSets` 5 set.
- Set canavarı eşiği 5 → 4 kritik sayı (oynanabilir kısım daha kısa).
- Test düzeneği: `.claude/testharness.js` (yeni, Node) + `.claude/testbot.js` (bot). Set skoru geçerliliğini de kontrol eder.

### Faz 2 – 3D altyapı (Three.js, internetsiz) ✅
- `vendor/three.min.js`: three r187'den yalnızca kullanılan sınıflar esbuild ile tek IIFE'ye paketlendi (576 KB, gzip 143 KB). `build.sh` bunu `<script>` olarak gömer. Yeniden üretme: `node vendor/build-vendor.mjs`.
- Font: Barlow + Barlow Condensed (OFL) base64 olarak `vendor/fonts.css` içinde (`node vendor/build-fonts.mjs`). CDN yok, uçak modunda çalışır.
- `src/arena3d.js`:
  - Tek kalıcı `WebGLRenderer` + tek `<canvas>` (`a3mount(host)` ile DOM'da taşınır, `a3unmount()` ile gizlenir; her kritik anda yeniden oluşturulmaz). Render döngüsü `a3tick(fn)` aboneleriyle.
  - Salon: gerçek ölçü saha (18×9, hücum çizgileri), ağ yüksekliği `S.gender`'a göre 2.43/2.24 (`setNetHeight`), antenler, direkler, tribün basamakları + kalabalık şeritleri (tek doku, iki mesh; sayıda zıplarlar), LED reklam panoları (kurgusal sponsorlar `SP_CATS`/`MATCH_BALLS`'tan, kayan), tavan ışıkları, makaslar, ortada skor küpü (`setBoard`). Temalar: normal / final / milli / plaj (`setTheme`).
  - Oyuncular kodla üretilir: tek `SkinnedMesh`, 16 kemik (eklemler ayrı), şort/forma/yan şerit/dizlik/çorap/ayakkabı/saç stili, forma numarası (CanvasTexture, göğüs+sırt). Oyuncu başına ~1 çizim çağrısı.
  - Animasyon: poz kütüphanesi + keyframe klipleri, klipler arası yumuşak geçiş. Klipler: bekleme (hafif zıplama), koşu, yan adım, smaç (3 adım yaklaşma + sıçrama + kol savuruşu + iniş), blok, manşet, plonjon, parmak pası, sıçrayarak pas, servis, sıçrayarak servis, sevinç, yumruk, hayal kırıklığı.
  - First-person kollar: ayrı sahnede (ağa/oyunculara gömülmez), iki kemikli IK, parmaklı eller, forma kolu ve bilek bandı; poz kütüphanesi (smaç nişan/vuruş, servis atışı, blok, manşet, pas).
  - Kamera: tween, yürüme sallantısı, sarsıntı (`camShake`), FOV atışı (`camKick`). Ekran↔zemin dönüşümü (`screenToFloor`, `worldToScreen`).
  - Gölgeler: tek InstancedMesh blob gölge (ışık gölgesi yok).
  - FPS izleme: düşükse çözünürlük (pixel ratio) kademeli düşer; 1'de hâlâ <20 FPS ise 3D kapanır ve 2D'ye dönülür. WebGL yoksa otomatik 2D.
  - 3D portre (`a3portrait`): ev ekranı için ayrı küçük renderer'da sabit render, önbellekli.
- Ayarlar (Ev → Ayarlar): 3D grafik Açık/Kapalı, ses, titreşim, "3D salonu önizle".
- Android: manifestte `hardwareAccelerated="true"`, WebView katmanı `LAYER_TYPE_HARDWARE`, titreşim izni. Ayrıca onPause kaydı hiç çalışmıyordu (`window.S` her zaman undefined) → düzeltildi.
- Ekran görüntüleri: `.claude/shots/faz2_demo_*.png`. Masaüstünde (Edge) ~144 FPS, 16 çizim çağrısı.

### Faz 3 ✅ – Smaç & servis yeniden tasarımı
- **Ortak kural motoru** `src/shotlogic.js`: 3D sahne, 2D yedek ve test botu aynı kuralları kullanır (blok dizilimi 1/2/3, boşluklu/çizgi açık/çapraz açık blok, geç kalan orta oyuncu, savunmacı erişimi, file/anten/aut, blok-out, plase).
- **First-person smaç** (`src/moments3d.js`): sinematik bantlarla giriş, pasörün kaldırdığı top, koşu (kafa sallanması) ve sıçrama, ardından **mermi zamanı**. Ekranda bloklar ve okuma ipuçları ("GEÇ KALIYOR ➜", "ÇİZGİ AÇIK", "ARA", "ÜÇLÜ BLOK").
- **Dikey güç çubuğu** (sağ kenar, sayı yok): yeşil = plase, sarı/turuncu = kontrollü, kırmızı = sert, en üst taralı bölge = aşırı güç (çok riskli). İbre hızı beceri/enerji/Odak/kritik an/rakip farkına göre değişir. Ekrana dokunmak gücü kilitler.
- **Çizgi nişanı**: parmağı sürükle → hedef halka + tahmini yörünge (3D ve köşedeki mini harita), çizginin kavisi = falso. Uyarılar: "BLOĞA ÇARPAR", "🖐 ELİ KULLAN – BLOK-OUT", "FİLEYE TAKILIR", "AUT RİSKİ". Süre dolarsa "geç vuruş" (sapma artar).
- Vuruş: FP kol savuruşu, kamera sarsıntısı + FOV vuruşu, titreşim, balistik + kavisli top; blok/savunma/aut sonucu 3D'de görülür, sayıda kısa **yavaş çekim tekrar**.
- **Servis** aynı sistem: atış animasyonu → servisçinin arkasından yükselen kamera, yeşil = float, kırmızı = smaç servis.
- 3D kapalı/yoksa **2D kuşbakışı yedek** aynı güç çubuğu + çizgi ile oynanır. Antrenman (smaç/servis drilleri) de yeni sistemi kullanır.
- İlk kritik anda kısa öğretici şerit: "Bloğa bak › Dokun: güç › Çizgi çek, bırak".
- Ekran görüntüleri: `.claude/shots/faz3_11_nisan_smac.png`, `faz3_11_nisan_servis.png`, `faz3_2d_11_nisan_smac.png`, `faz3_12_sonuc_*.png`.

### Faz 4 ✅ – Blok, defans ve pas anları
- **Blok (orta oyuncunun anı)**: first-person, file önünde. Rakip pasör topu kaldırır, smaççı ve yem koşucular gelir (yavaş çekim). Ekrana **basılı tut → ağ boyunca kay**, **bırak → zıpla**. Zıplama zamanı, el konumu ve son kayış yönü (çizgi/çapraz eğimi) sonucu belirler: stuff blok / yumuşak blok / dokunuş / "eli kullandı" (tool) / kaçtı. Kendi FP kolların havaya kalkar.
- **Defans/kurtarış (libero)**: alçak FP kamera, smaççının gövde/kol yönü okunur (yüksek defans statında "OKU: KOL YÖNÜ" ipucu), **sürükle → yerini al** (hız statla sınırlı, vuruştan hemen önce hareket başlar), **bırak → manşet**. Konum + zamanlama = pas kalitesi (mükemmel/iyi/zor/sekti/yetişemedin) → sonraki hücumu etkiler (q).
- **Pas (pasör)**: FP pasör bakışı (file boyunca sol antene), karşılama topu gelir, smaççılar koşar, rakip blok kayar ("BLOK ⬅ SOLA KAYIYOR"). **Smaççıya doğru kaydır** (sol kanat / orta hızlı / sağ kanat (arkaya) / arka çizgi), **zamanlama halkası kapanınca bırak**. Az blok olan seçenek + iyi zamanlama = mükemmel pas; çok erken/geç = çift vuruş.
- Hepsi `shotlogic.js` kurallarıyla; 3D yoksa 2D kuşbakışı aynı girişle oynanır. POS[].m ağırlıkları korundu.

### Faz 5 ✅ – Maç sunumu (yayın kamerası, TV skorbordu, kritik an girişi)
- 3D açıkken maç ekranında **kalıcı 3D salon**: ralliler yayın kamerasıyla (yüksek, sahanın arkası – dikey ekrana uygun) oynanır; oyuncular koşar, servis/karşılama/pas/smaç/blok/plonjon animasyonları, top yay çizer. Yavaş hızda tam ralli, orta hızda pas→smaç, hızlıda sadece bitiriş. Sayıdan sonra kazanan takım sevinir, kaybeden üzülür, seyirci coşar. Senin oyuncunun altında sarı halka.
- Kritik anlarda aynı WebGL tuvali tam ekrana taşınır (tek renderer), an bitince maç sahnesine geri döner.
- **TV skorbordu**: takım kısaltmaları (KON/SİV), set sayıları, servis göstergesi (sarı nokta), sayı sayaç animasyonu ve flaş, oynanan setlerin skorları, "SET POINT"/"MATCH POINT" (kırmızı) etiketi. Salondaki asılı skorbord da güncellenir.
- Sayı sonrası sahne kenarında altın/kırmızı flaş; set/maç sayısında **altın ekran kenarı** parlar.
- **Kritik an girişi**: ekran kararır, sinematik bantlar, "⚡ KRİTİK AN" yazısı, alçalan ses + titreşim (Ayarlar → Titreşim ile kapatılabilir), sonra FP an.
- 3D yoksa eski 2D kort korunur (aynı skorbordla).
- FPS ölçümü: masaüstü Edge (SwiftShader değil) 144 fps, ~70–104 çizim çağrısı, ~20k üçgen.

### Faz 6 ✅ – Arayüzün "spor yayını / TV grafikleri" tarzında yeniden tasarımı
- Koyu taban, tek güçlü vurgu (**turuncu #ff5b1f**) + ikincil **turkuaz**, ödüller için altın. Eğik şeritler, çapraz kesik köşeli kartlar, gömülü **Barlow Condensed** başlıklar, tabular rakamlar.
- **Emojiler kaldırıldı → tutarlı SVG ikon seti** (`src/ui.js`, ~90 ikon, tek renk/currentColor). Oyun metinlerindeki emojiler çizim anında otomatik olarak ikona çevrilir (MutationObserver), eşlenmeyen emoji silinir; böylece eski metinlerin hepsi tek seferde dönüştü.
- **Kalıcı alt sekme çubuğu** (Ev • Lig • OYNA • Yetenek • Hayat) + yaylanarak kayan turuncu gösterge; ortada eğik büyük OYNA düğmesi. Dükkan sağ üstte sepet düğmesinde. Alt ekran eylemleri (Tablo/Fikstür, Alıştırma, Lüks/Şans Oyunları/Ödüller…) üstte kaydırılabilir eğik şeritte (scroll-snap), "Geri" düğmesiyle.
- Geçişler: sekmeler arası kaydır+soldur (yöne göre), kartlar sırayla belirir, düğmeye basınca küçülür + gölge kaybolur, bakiye sayaç animasyonu, modallar alttan yaylanarak gelir; `prefers-reduced-motion` desteklenir.
- **Yeni ev ekranı**: 3D portre (kendi oyuncun, prosedürel), büyük GENEL GÜÇ rozeti, pozisyon, form çipleri, enerji ve "Sıradaki maç" kartı (KON – ÇAN, sıralar, iç saha/deplasman, OYNA).
- Tüm ekranlar dönüştürüldü: menü, Ev (Durum/İstatistik/Sözleşme/Sponsorlar segmentli), Lig, Yetenek, Sıralama, Hayat, Lüks, Şans Oyunları (eski Kumar, 18+ kilidi sürüyor), Ödüller, Dükkan, maç öncesi, maç, maç sonu, haftalık güncelleme, modallar.
- Erişilebilirlik: dokunma hedefleri ≥44px, 412px genişlikte taşma yok.
- Önce/sonra: `.claude/shots/faz6_once_*.png` ↔ `faz6_*.png`, `faz6_ekran_*.png`.

### Faz 7 ✅ – Yan aktiviteler (Hayat → Aktiviteler)
Yeni `src/activities.js`. Hayat ekranının bağlam şeridinde **Aktiviteler** (haftada en çok 2 yan aktivite, her biri haftada bir). Kumar → **Şans Oyunları** (18+ kilidi sürüyor).
- **Plaj Voleybolu 2v2** (cilalı): 3D an motoru plaj temasında; sahada 2'ye 2 (tek blokçu + tek arka savunmacı / 2 karşılayıcı). 5 sayılık maç, servisi kazanan atar; ralli sonuçları savunma+pas becerine göre. Kazanınca para ödülü, hype, mutluluk.
- **Kahvehane Tavlası** (cilalı): 4'er pullu hızlı tavla – vurma, kapı, bar'dan giriş, toplama, mars. Rakip yapay zekâsı tüm zar sıralamalarını değerlendirir; her 3 galibiyette daha usta bir rakip (Rıza Usta → Muhtar Cemil Bey).
- **Pist Günü** (cilalı): Lüks'ten araba gerekir (Şehir/SUV/Spor). Perspektif yol + devir göstergesi; yeşilde vites, virajda fren bölgesi. Tur süresi rekoru, kötü frende tamir masrafı.
- **Servis Meydan Okuması** (cilalı): 5 gerçek 3D servis, as 3 / saha içi 1 puan, rekor ve viral sponsor bonusu.
- **Basın Toplantısı**: bağlama göre 3 soru (galibiyet/yenilgi/yüksek puan/sözleşme/milli takım), Alçakgönüllü/İddialı/Esprili üslup → hoca, takım, taraftar, hype; manşet haberi. Ayrıca çok iyi/kötü lig maçlarından sonra (Yıldız 2+) basın davet edebilir.
- **Reklam Çekimi**: sponsor gerekir; 3 çekim zamanlaması, ücret kaliteye göre.
- **Çocuk Voleybol Kampı**: top yakalama refleks oyunu; taraftar, aile, mutluluk.
- Kayıt **v5**: `S.act` (aktivite rekorları) eklendi; v4 kayıtlar otomatik taşınır (core.js `migrate`).
- Test: `node .claude/gez.js faz7 --maç=0 --ekran=0 --akt=hepsi` (aktiviteleri tarayıcıda otomatik oynar). Harness botu da haftalık rastgele aktivite yapar.

### Faz 8 ✅ – Test, denge, derleme
- Harness tam matris: **4 pozisyon × 3 beceri (0.30/0.55/0.80) × 5 sezon → hatasız** (geçersiz set skoru / eksik maç kontrolleri dahil). Ortalama maç puanı beceriyle artıyor (≈6.6–7.0 → 8.0–8.3 → 8.7–8.9); maç süresi orta hızda ~3.3–3.9 dk; maç başına ~12 kritik an; tie-break oranı %12–24.
- **Kritik an zorluğu artık lig kademesine ve maçın önemine göre ölçekleniyor** (`MOM_TIER`: 2. Lig −4 … yurt dışı +6/+8; milli +6, kupa +3). Zayıf oyuncunun 5 sezonluk galibiyet oranı %72 → %61.
- Yan aktiviteler kendi içinde ölçekleniyor: plaj rakibi galibiyet/yıldız sayısıyla, tavla ustası her 3 galibiyette, servis meydan okumasında her servis daha zor, pist arabaya ve kondisyona göre.
- İlk an öğreticisi: her an türünde (smaç/servis/blok/defans/pas) ilk seferde vurgulu 3 adımlı ipucu şeridi; aktivitelerde ekran içi kısa kural metni.
- `index.html` ≈ 1.2 MB (< 2 MB hedefi). Çevrimdışı: Three.js ve fontlar gömülü.
- **APK üretilemedi**: makinede Android SDK yok (yalnızca Java 8) → `gradlew assembleDebug` çalıştırılamıyor. `index.html` mevcut Android projesinin `assets/` klasörüne kopyalanıp Android Studio'dan derlenebilir.

### Faz 9 ✅ – Cilalama (her madde ayrı commit)
- **Ses** (`src/audio.js`): tüm sesler Web Audio ile sentezlenir (dosya yok). Topa vuruş (şaplak + tok gövde, sert smaçta daha güçlü), topun yere düşüşü, iki tonlu titreşimli hakem düdüğü, jingle'lar, salon yankısı. **Seyirci uğultusu** maç boyunca çalar (3 bantlı filtrelenmiş gürültü, yavaş dalgalanma); her sayıda tezahürat ya da "ııı" iniltisi, kritik anda davul + uğultu en üste çıkar ve **ritmik, hızlanan alkış** başlar. Maç büyüklüğü uğultu seviyesini belirler.
- **Anın Tekrarı**: maçın en iyi anı (öncelik kritik anda kazanılan sayı) maç sonu raporunda "Anın Tekrarı" düğmesiyle; kritik anda kazanılmışsa rapordan önce otomatik. İki açı: savunmanın arkasından alçak ters açı (ağır çekim) + yan çizgiden yüksek takip, sonunda kutlama. "Geç" düğmesi var.
- **Oyuncu görünümü** (`src/look.js`, `S.look`): ten, saç rengi, saç stili, forma numarası, ayakkabı rengi; canlı 3D portre önizlemesi (WebGL yoksa SVG figür). Kariyer başında sorulur; Ev'de portreye dokunarak değişir. Maçta, first-person kollarda ve portrede kullanılır.
- **Atmosfer**: tribün doluluğu lig kademesi, iç saha, güçlü rakip, hype ve sezon sonuna göre (%30–100); salon vurgusu ve duvar tonu ev sahibinin renginde, zeminde ev sahibinin adı; dolu salonda ışık huzmeleri; kupa/milli maç girişinde, maç sayısında ve galibiyette renk değiştiren **ışık şovu**.
- **12 yeni başarım**: Bloğu Kullan (ilk blok-aut), Usta Dokunuş (ilk plase sayısı), As Makinesi (maçta 5 as), Buz Gibi Sinirler (15 kritik an), Tavla Şampiyonu (10 galibiyet), Mars!, Kumların Hâkimi (5 plaj turnuvası), Pist Canavarı (1:42 altı), Keskin Nişancı (servis 12+), Mikrofonun Sahibi (5 basın toplantısı), Mahallenin Kahramanı (5 kamp), Tarzını Konuştur (görünüm).
- **Tam sezon oynanışı** (Playwright, `node .claude/gez.js sezon --maç=18 --ekran=0 --hız=2`, ~35 dk): 1. sezonun tamamı (14 lig + Türkiye Kupası maçları), sezon sonu, transfer ve 2. sezonun ilk maçı tarayıcıda oynandı – **konsolda hata yok**. Yeni başarımlardan Usta Dokunuş, Bloğu Kullan, Buz Gibi Sinirler ve Tarzını Konuştur gerçek oyunda tetiklendi.
  - Bulunan ve düzeltilen hata: ~70 emoji (ör. "İlk Zafer" ✌️, araçlar, ilişki aktiviteleri) ikon setinde eşlenmediği için boş kalıyordu → hepsi eşlendi; kaynaklarda eşlenmemiş emoji kalmadı.
  - 2D yedek modda (WebGL kapalı) Libero ile 2 maç + plaj/servis/tavla aktiviteleri: hatasız.
  - Kayıt göçü: v4 biçimindeki kariyer açılınca v5'e taşınıyor; isim, hafta, para ve başarımlar korunuyor (`node .claude/goc_testi.js "<klasör>"`).
  - Daha önce bulunan: tavlada sıra rakibe geçerken "Zar At" 450 ms etkin kalıp oyunu kilitliyordu (Faz 7'de düzeltildi).

### Bilinen sorunlar
- APK üretilmedi (Android SDK yok). `index.html` doğrudan Android projesinin `assets/` klasörüne konabilir.
- Ses yalnızca kod düzeyinde doğrulandı (tarayıcıda hatasız çalışıyor); kulakla ayar yapılmadı – seviyeler cihazda denenip `audio.js` içindeki `vol` değerleriyle ince ayar yapılabilir.
- Plaj voleybolunda yalnızca servis ve smaç anları var (blok/defans 6 kişilik dizilişe göre tasarlandı).
- Galibiyet oranı iyi oynayan oyuncuda hâlâ yüksek (%80+); takım simülasyonu (v2'den) ayrıca dengelenebilir.
- 2D yedekte "Anın Tekrarı" yok (yalnızca 3D'de).

### Faz 10 ✅ – Gerçekçi oyuncular, yeni kontroller, modern arayüz (21 Aralık 2026)
- **Oyuncu modelleri** Blender'da üretiliyor: `tools/blender/oyuncu.py` → `src/models3d.js` (kadın/erkek, 5 saç, uzak oyuncular için hafif sürüm). Eklem noktaları `arena3d.js` iskeletiyle birebir aynı olmalı.
- **Animasyonlar** baştan yazıldı: üç adım yaklaşma, yay kol açılımı, blok adımlaması, manşet/plonjon, parmak pas, float ve zıplayarak servis. El topa temas anında denk gelir (`reachFor`, `spikePlan`, `servePlan`, `digTo`).
- **Kamera** kritik anlarda oyuncunun arkasında; first-person kollar kaldırıldı.
- **Kontroller tek parmak:** smaç/servis yukarı çiz-bırak (uzun = sert, kısa/kavisli = plase; servis için önce Float/Zıpla), blok sürükle-bırak = zıpla, manşet halkaya sürükle, pas smaççıya çiz ve yeşilde bırak. Güç çubuğu yok.
- **Tempo:** yaklaşma ve servis atışı 0,8 hız (`M3.PACE`), okuma anları 0,28 (`MOM_TS`), nişan süresi 3,1–6,2 sn.
- **Hücum çeşidi:** sol/sağ kanat, orta hızlı, slayt, pipe (`LANES`, rallide `RALLY_ATT`). Blok tekli ya da ikili (`blockSetup`), smaça karşı 1–3 blokçu.
- **Öğretici:** `src/ogretici.js`; yeni kariyerde, eski kayıtta bir kez, sonra Ayarlar → Kontrolleri öğren.
- **Arayüz:** lacivert, yuvarlak kartlar, cümle düzeninde Barlow (`style.css` sonundaki FAZ 10 bölümü).
- **Test:** `gez.js` yeni hareketlerle oynar; `--ogretici=1` alıştırmaları da oynar. Bot kural motorunu dener, yeni hareketlerin parmakla zorluğunu ölçmez.
- **Salon ve ekipman:** `tools/blender/salon.py` → `src/salon3d.js` (hakem kürsüsü, pedli direk, yedek kulübesi, masa, top arabası, kamera, çatı makası, plaj eşyaları, 12 seyirci × 2 kare). Sabit parçalar tek ağda birleşir (`Static3D`), seyirci formaları oyunda boyanır (`crowdTexture`). Top 18 panelli (`ballGeometry`). Hakem ve rakip antrenör `A3.extras` içinde.
- **Performans:** maçta en çok 69 çizim çağrısı ve ~98 bin üçgen (önce 104 / 75 bin). `index.html` ~2,0 MB.
- **Tanıtım görselleri:** `tanitim/` (ikon, kapak, afiş, 6 gerçek ekran görüntüsü). Yeniden üretmek için sırayla: `node tools/tanitim/veri.js VERI` → `blender --background --factory-startup --python tools/tanitim/sahne.py -- --veri VERI` → `node tools/tanitim/derle.js VERI`.
- **Kalan:** gerçek telefonda hız ve dokunma denemesi; `android/` içindeki oyun kopyası ve APK eski sürüm, yenisi kopyalanıp derlenmeli.

### Sonraki adımlar
- Android SDK kurulup `gradlew assembleDebug` ile APK; WebView'da ses ve titreşim cihaz testi.
- Plaj 2v2 için defans/blok anları, plaj turnuvası takvimi (yaz arası).
- Takım simülasyonunu üst liglerde daha çekişmeli yapmak; sezon başına galibiyet hedefi %55–70.
- Tekrarı paylaşma (kısa GIF/klip) ve tekrar listesi (sezonun en iyi 5 anı).
- Görünüme saç modeli/yüz çeşitliliği (sakal, bant, dizlik) eklemek.

### Birleştirme ve sunum ✅ (21 Aralık 2026)
- İki oturumun sürümü birleştirildi; kadro listesi taşması ve varsayılan yaş gösterimi düzeltildi. Sınama: `testharness.js`, `goc_testi.js` ve iki arayüzün ekran turu hatasız.
- `VoleybolYildizi-test.apk` bu birleştirmeden önce derlendi. Yeni APK için Android derleme araçları olan bilgisayarda `bash build.sh` ardından `android/gradlew assembleDebug` gerekir.
- Hackathon sunumu `sunum/` klasöründe.
