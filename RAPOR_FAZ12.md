# Faz 12 Raporu: Animasyon, Arayüz, Kulüp ve Oyuncu Adları

Bu rapor iki isteği kapsıyor: `Voleybol_Oyunu_Tek_Parca_Gelistirme_Promptu.md` (Aşama 1–6) ve 5. madde (oyuncu görünümü, "Ad S." biçimi, kısaltılmış takım adları).

---

## AŞAMA 1: Mevcut projenin teknik analizi

Analiz değişikliklerden önce, dosyalar okunarak yapıldı. Bu yazılı rapor ise değişikliklerden sonra hazırlandı; bulgular o ilk incelemeye dayanıyor.

### 1. Mimari ve kütüphaneler
- **Dil ve yapı:** Saf HTML, CSS ve JavaScript.
  - Kaynak `src/` altında parçalar halinde duruyor.
  - `build.sh` bunları tek dosyalık `index.html` içinde birleştiriyor (yaklaşık 2 MB, çevrimdışı çalışıyor).
  - Framework ve paket yöneticisi bağımlılığı çalışma anında yok.
- **3D:** Three.js 0.187, `vendor/three.min.js` içinde gömülü (`package.json` → `three`). WebGL yoksa 2D canvas yedeği devreye giriyor.
- **Yazı tipleri:** Barlow ve Barlow Condensed, gömülü (`vendor/fonts.css`).
- **Ses:** Dosya yok; tamamı Web Audio ile sentezleniyor (`src/audio.js`).
- **Mobil paket:** Android WebView kabuğu (`android/`, minSdk 26).
  - **iOS için projede bir kabuk veya yapılandırma yok.** Oyun iOS'ta yalnızca Safari'den web sayfası olarak açılabilir.
  - PWA dosyası (manifest, service worker) da yok.
- **Ekran oluşturma:**
  - Menüler DOM/CSS ile çiziliyor.
  - Maç sahnesi Three.js WebGL ile, yedek görünüm Canvas 2D ile.
  - İkonlar SVG; emoji→SVG dönüştürücü `src/ui.js` içinde.
- **Oyun döngüsü ve zamanlama:** `src/arena3d.js` → `a3start` / `a3frame`.
  - Tek `requestAnimationFrame` zinciri kullanılıyor.
  - Delta-time 0,05 sn ile sınırlı; `A3.timeScale` ile yavaş çekim yapılıyor.
  - `document.hidden` olduğunda döngü duruyor.
- **Fizik ve sonuç:** Top yayı `arcPos` ve `ballArc` ile (`src/match.js`) çiziliyor.
  - Kritik an kuralları ve olasılıklar görselden ayrı bir motorda: `src/shotlogic.js`.
  - Skor ve set akışı `src/match.js` içinde.
- **Kayıt:** `localStorage` (`vs_save`), sürüm göçü `src/core.js` → `migrate` (v5).
  - Takımlar sıra numarasıyla tutuluyor (`S.team`, `S.L[lig].teams`).

### 2. Karakterler ve animasyon yöntemi
- **Karakterler 3D.**
  - Ağ (mesh) Blender'da bir Python betiğiyle üretiliyor (`tools/blender/oyuncu.py`) ve `src/models3d.js` içine veri olarak gömülüyor.
  - İskelet (kemikler) ve skinning Three.js tarafında, JS ile kuruluyor (`Player3D`).
- **Animasyonlar Blender'da değil, JS'te tanımlı:**
  - `src/arena3d.js` → `POSES`: eklem açıları.
  - `CLIPS`: anahtar kare zaman çizelgeleri.
  - `mkClip` ve `evalClip`: tek yönlü kübik Hermite ara değerleme ve gerçek parabol sıçrama.
- **Geçişler:** `Player3D.play(...,{blend})` ile çapraz geçiş (crossfade).
- **Ayaklar:** Yere otomatik oturtuluyor (`groundHip`).
- **Top senkronu:** `contactOf` temas anında elin yerini klipten hesaplıyor. `reachFor` ve `digTo` oyuncuyu ve sıçrama yüksekliğini buna göre ayarlıyor. Böylece temas, klipteki `hit` zamanına bağlı.

### 3. Manşet ve blok
| Klip | Yer | Tetikleyenler |
|---|---|---|
| `dig` (manşet) | `arena3d.js` → `CLIPS.dig` (hit .36) | `moments3d.js` → `digTo` (göreli `c.hit` ile), defans anı (`CLIPS.dig.hit*.3`) |
| `dive` (uzak manşet) | `CLIPS.dive` (hit .42) | `digTo(...,far)` |
| `block` | `CLIPS.block` (hit .62, sıçrama .32–.94) | `moments3d.js` (çok sayıda **sabit** zaman: `from:.27` + `Tc-.36`, `.64` tutma, `from:.62-pre` …), `match.js:184` |

**Önemli risk:** Blok çağrıları temas anına sabit sayılarla zamanlanıyor. Bu yüzden blokta .27 ile .62 arası korunmalı.

### 4. Arayüz
- **Ekranlar:**
  - Giriş menüsü ve Ev → Durum, İstatistik, Sözleşme, Sponsorlar sekmeleri: `src/screens.js`.
  - Lig, Yetenek ve Hayat ekranları, maç ekranı (`match.js` → `matchView`) ve kritik an HUD'u (`moments3d.js`).
- **Stil:** `src/style.css` üst üste binen tema katmanlarından oluşuyor (Faz 6, 10, 11). Değişkenler `:root` içinde (`--bg*`, `--tx*`, `--ac` …). Güvenli alan (`env(safe-area-inset-*)`) kullanılıyor.
- **Tespit edilen sorunlar:**
  - **Durum ekranı:** İki büyük sarı düğme, "Oyna" ve "Günlük Ödülünü Al", yarışıyor. Günlük ödül sonsuz nabız efektiyle (`.pulse`) dikkat çalıyor.
  - **Tüm turuncu düğmeler:** Beyaz yazı, `#ff6a2b` zemin üzerinde. Kontrast **2,86:1**, WCAG AA için gereken 4,5:1'in altında.
  - **Tekrar ekranı:** "TEKRAR" rozeti 1,2 sn'de sonsuza kadar yanıp sönüyor. `.banner` afişi ve kritik anlardaki altın kenar da sonsuz animasyonlu.
  - **Küçük yazılar:** 9–10 px yazılar var (`.ovr-mini small`, `.tmon small`, `.act-hud small`, `.m3-lbl small`, `.spd span`). Tavlada sayı etiketleri %35 opak.
  - **Hareket azaltma:**
    - CSS `@media (prefers-reduced-motion)` ile var.
    - JS hareketleri (sayaç, konfeti, ışık şovu, kamera sarsıntısı) bu tercihi dikkate almıyordu.
    - Kullanıcıya bir seçenek sunulmuyordu.
- **Kontrast ölçümü (hesaplanan):**
  - Ana yazı `--tx`: 12,97–17,52.
  - İkincil yazı `--tx2`: 6,58–8,89. Yeterli.

### 5. Performans ve mobil riskler
- **Halihazırda alınmış önlemler:**
  - Tek rAF zinciri.
  - Düşük FPS'de otomatik 2D'ye geçiş (`fpsTrack`).
  - Uzak oyuncular için LOD.
  - Salonun tek çizim çağrısında birleşmesi (`Static3D`).
  - Seyirci dokusunun önbelleğe alınması.
- **Riskler:**
  - 2 MB tek dosya, ilk açılışta tek seferde ayrıştırılıyor.
  - Gölge ve parlama efektleri: CSS'te 98 adet `box-shadow` ve 2 `backdrop-filter`.
  - Seyirci dokusu her salon kurulumunda canvas üzerinde yeniden boyanıyor.
- **Ölçüm notları:**
  - Bu makinede gerçek Android veya iOS cihazı yok.
  - Tarayıcı paneli arka plandayken `requestAnimationFrame` kısıtlandığı için oradan FPS ölçülemez.
  - Ölçüm yalnızca masaüstü Edge (Playwright) turu ile yapıldı. Değerleri Aşama 6'da.

### 6. Blender gerekli mi?
**Hayır.**
- Animasyonlar JS anahtar kareleriyle tanımlı. Blender betikleri yalnızca ağı üretiyor.
- Blender'da animasyon yapıp GLB, `GLTFLoader` ve `AnimationMixer` ile içeri almak şu anlama gelir:
  - Yeni bir yükleyici ve animasyon altyapısı.
  - Kemik adlarının ve eksenlerin yeniden eşlenmesi.
  - Daha büyük dosya.
  - Tüm temas, `reachFor` ve sıçrama hesaplarının yeniden yazılması.
- Bu, istemin yasakladığı türden bir mimari değişiklik olur.
- Hedeflenen iyileştirme (zamanlama, eklem uyumu, iniş) mevcut JS anahtar karelerinde güvenle yapılabiliyor.

### 7. Önerilen çözümler
- **Manşet ve blok:**
  - Temas (`hit`) ve sıçrama penceresini sabit tut.
  - Platformu temastan önce kur.
  - Kolları kalkışla birlikte kaldır.
  - Simetrik bir blok iniş pozu ekle.
  - Toparlanmayı kısalt.
  - Kısa mesafede kayma yerine savunma adımı kullan.
- **Arayüz:**
  - Kontrastı düzelt.
  - Sonsuz efektleri sınırla.
  - Küçük yazıları büyüt.
  - Günlük ödülü ikincil düğmeye al.
  - "Hareketleri azalt" ayarını ekle ve JS efektlerini buna bağla.
- **5. madde:**
  - Üst ligde gerçek kulüpleri kısaltılmış adlarla göster (kullanıcı seçimi).
  - Kadro sistemi kur, "Ad S." biçimini uygula, isimleri forma sırtına yaz.
  - Gerçek kadro verisi kullanıcıdan gelecek (`src/kadro.js` → `KADRO`).

### 8. Değişecek dosyalar ve riskler
- **Değişecek dosyalar:** `src/arena3d.js` (klipler, forma, kadro), `src/moments3d.js` (`digTo`), `src/style.css`, `src/screens.js`, `src/core.js` (göç v6), `src/match.js`, yeni `src/kadro.js`, `build.sh`.
- **Riskler:**
  - Blokta sabit zamanlar. Korunarak çözüldü.
  - Eski kayıtlarda takım adları. Göçle çözüldü; tablo sıra numarasına bağlı olduğu için bozulmuyor.
  - Gerçek kulüp ve kişi adlarının kısaltılması da hukuki riski tamamen ortadan kaldırmaz. Kullanıcı bilgilendirildi ve bu yolu seçti.

---

## AŞAMA 2–5: Yapılanlar

### Manşet ve blok (Aşama 2)
Tüm değerler `src/arena3d.js` → `CLIPS` içinde merkezi olarak duruyor, açıklamalarıyla birlikte. Ölçümler tarayıcıda, gerçek modelle (`contactOf`, `evalClip`) alındı.

| | Eski | Yeni |
|---|---|---|
| Blok toplam süre | 1,35 sn | **1,18 sn** |
| Blok: kolların tam uzanması (omuz ≥ 2,8 rad) | 0,42 sn | **0,39 sn** |
| Blok temas anı / el noktası | 0,62 sn / (0, 2,006, −0,566) | **aynı** (senkron korunur) |
| Blok sıçrama penceresi | 0,32–0,94 | aynı |
| Blok inişi | smaç iniş pozu (asimetrik kollar) | yeni simetrik `blockDown` → `blockLand` (kollar önde, dizler yükü alıyor) |
| Manşet toplam süre | 0,95 sn | **0,80 sn** |
| Manşet temas anı | 0,36 sn | aynı |
| Manşet: temasta kol açısal hızı | 2,29 rad/sn | **1,43 rad/sn** (platform temas öncesi 0,24'te kuruluyor, temasta daha sabit) |
| Manşet temas yüksekliği | 0,916 m | 0,825 m (bacaklar daha derin; `reachFor` ayak yerini otomatik ayarlıyor) |
| Uzak manşet (dive) toplam | 1,95 sn | 1,75 sn (temas aynı) |
| Kısa mesafede topa gitme | hazır pozunda kayma | ≤ 0,9 m savunma adımı (`defmove`), uzakta koşu |

**Bilerek değiştirilmeyenler:**
- Top yörüngesi, temas anları, başarı olasılıkları (`shotlogic.js`) ve skor.
- Blok çağrılarındaki sabit zamanlar (`from:.27`, `.64` tutma vb.) geçerliliğini koruyor.

**Zamanlama altyapısı zaten istenen durumda; yeniden yazılmadı:**
- Delta-time kullanılıyor, `dt` 0,05 sn ile sınırlı.
- `timeScale` ile yavaş çekim yapılıyor.
- Arka planda döngü duruyor.

### Arayüz (Aşama 3)
- **Kontrast:** Birincil turuncu düğme `#ff6a2b` → `#c9470f`; beyaz yazı kontrastı 2,86 → **4,78** (WCAG AA). Gradyan ve gölge kaldırıldı.
- **Hiyerarşi:** "Günlük Ödülünü Al" sarı ve sonsuz nabızlı olmaktan çıktı, altın çerçeveli ikincil düğme oldu. Ev ekranında tek sarı ana eylem "Oyna".
- **Yanıp sönme:**
  - "TEKRAR" rozeti ve afiş artık sabit.
  - Nabız efekti 3 kez, altın kenar 2 kez oynayıp duruyor.
- **Okunabilirlik:** Maç, kritik an ve aktivite ekranlarındaki 9–10 px yazılar 11 px'e çıktı. Tavladaki küçük sayı etiketleri 9 px → 10 px oldu, opaklıkları %35 → %62.
- **Hareket azaltma:**
  - Ayarlar → "Hareketleri azalt: Açık / Otomatik". Otomatik, telefonun ayarına uyar.
  - JS tarafında sayaçlar, konfeti, salon ışık şovu ve kamera sarsıntısı (%25'e iniyor) bu ayara bağlandı.
- **Taşma:** Uzun kısa adlar ("NİLÜFER BLD") sığsın diye maç kartında küçük yazı tipi ve "…" kullanılıyor. Salon skor küpü de yazıyı sığana kadar küçültüyor.

### Blender (Aşama 4)
- Kullanılmadı. Gerekçe Aşama 1 / 6. maddede.
- `.blend` ya da `.glb` dosyası **üretilmedi**.

### Kulüp ve oyuncu adları (5. madde)
- **Kulüpler:** Türkiye üst liginde (Sultanlar ve Efeler) gerçek kulüpler, sonu kısaltılmış büyük harfli adlarla yer alıyor. Liste cinsiyete göre ayrı:

  | Lig | Kulüpler |
  |---|---|
  | Kadınlar | VAKIFBAN, FENERBAH, ECZACIBA, GALATASA, TÜRK HAVA, ZEREN SP, NİLÜFER BLD, ARAS KAR |
  | Erkekler | HALKBAN, ZİRAAT BK, FENERBAH, GALATASA, ARKAS SP, SPOR TOT, CİZRE BLD, ALANYA BLD |

  Güç ve maaş değerleri eski kurgusal takımlarla aynı sırada. Alt ligler ve yurt dışı ligleri zaten kurgusal; adları değişmedi.
- **Tek kısa ad kuralı (`teamShort`):** Skor tabelası, maç ekranı, kritik an HUD'u, salon skor küpü, maç sonu ve listelerde aynı kural geçerli:
  - Gerçek kulüp adı aynen yazılıyor.
  - Diğer takımlarda ilk kelime büyük harfle ve en çok 9 harf ("KONYA").
- **Oyuncular:**
  - Her takımın 12 kişilik kadrosu var ("Ad S." biçiminde, numara, pozisyon, ten ve saç).
  - İsimler forma sırtında da yazıyor, kendi oyuncunda da ("TEST O.").
  - Kadro penceresi iki yerden açılıyor: Ev'deki "Kadrolar ›" ve Lig tablosunda takım adına dokunarak. "İLK 6" ve "Sen" işaretleri var.
- **Gerçek kadrolar senden gelecek:**
  - `src/kadro.js` → `KADRO` içine `["Ad Soyad","Pasör",7,ten,saç]` biçiminde girilecek. Ad soyad tam yazılsa da oyunda yalnızca "Ad S." gösterilir.
  - Boş takımlar için ülkeye uygun kurgusal isim ve görünüm üretiliyor; milli takım ünlülerinin belirgin adları havuza alınmadı.
  - **Ten ve saç renkleri, sen gerçek kadroyu girene kadar gerçek oyuncularla eşleşmez.** Uydurmamak için böyle bırakıldı.
- **Libero forması:** Yalnızca kendi oyuncun liberoysa farklı renk giyiyor; bu davranış değişmedi.
- **Kayıt:**
  - Sürüm v6'ya çıktı. Eski kayıtlarda kulüp adları otomatik değişiyor.
  - Tablo, sözleşme ve takım sıra numarasıyla tutulduğu için bozulmuyor.
  - Göç testinde v4 → v6, ilerleme korundu.

---

## AŞAMA 6: Son rapor

### 1. Özet
| Hedef | Durum |
|---|---|
| Manşet ve blok | Tamam |
| Arayüz sadeleştirme ve erişilebilirlik | Tamam |
| Blender | Gerekmedi; gerekçesi yukarıda |
| Kısaltılmış kulüp adları ve "Ad S." isimleri | Tamam |
| Oyuncuların ten ve saç renginin gerçek oyuncularla eşleşmesi | **Bekliyor:** gerçek kadro verisi (`KADRO`) senden gelecek |

### 2. Değiştirilen dosyalar
| Dosya | Amaç |
|---|---|
| `src/arena3d.js` | Blok ve manşet klipleri, yeni pozlar (`digSet`, `blockRise`, `blockDown`, `blockLand`); kadrodan oyuncu kurma; sırtta isim; kulüp renkleri; skor küpünde yazıyı sığdırma; ışık şovu ve sarsıntının hareket azaltmaya uyması |
| `src/moments3d.js` | `digTo`: kısa mesafede savunma adımı |
| `src/kadro.js` (yeni) | Kulüp listesi, `adS`, `teamShort`, kadro üretimi, `KADRO` şablonu |
| `src/core.js` | Kayıt v6 göçü (`clubNames`), cinsiyete göre lig adları, `reduceMotion` / `applyRM`, konfetinin hareket azaltmaya uyması |
| `src/match.js` | Kısa ad kuralı (`abbr` → `teamShort`), sayacın hareket azaltmaya uyması |
| `src/screens.js` | Kadro penceresi, dokunulabilir takım adları, günlük ödül düğmesi, Ayarlar'da "Hareketleri azalt", hizmet döngüsü koruması |
| `src/style.css` | Faz 12 katmanı (kontrast, efekt sınırları, yazı boyutları, kadro, taşma) |
| `build.sh` | `kadro.js` eklendi, açılışta `applyRM()` |
| `KARARLAR.md`, `RAPOR_FAZ12.md`, `rapor/` | Kararlar, bu rapor, önce/sonra görüntüleri |

### 6. Gerçekten çalıştırılan testler
- **`npm test`:**
  - Düzenleme turlarından sonra tekrar tekrar çalıştırıldı.
  - 4 pozisyon × 3 beceri düzeyi × 5 sezon: "Tüm koşular hatasız".
- **`node .claude/goc_testi.js`:** v4 kayıt → v6. Hafta, para, başarımlar ve görünüm korundu; hata yok.
- **Tarayıcı turu (Playwright + Edge, 412×915, headless) önce ve sonra:**
  - Menü, yeni kariyer, maç, kritik anlar, maç sonu, haftalık rapor. Konsolda hata yok.
  - Öğretici turunda blok "Duvar gibi! Bloğun değdi.", manşet "Top pasörün elinde, harika manşet." sonucunu verdi. Yani yeni kliplerle temas mantığı çalışıyor.
- **Uygulama içi tarayıcıda (375×812):**
  - Eski kayıt göçü: erkek kaydında üst lig = HALKBAN, ZİRAAT BK …
  - `adS` ve `teamShort` çıktıları.
  - Kadro penceresi ve formada isimler (bkz. `rapor/ornek_*`).
  - Uzun adların taşmaması (`scrollWidth` = `clientWidth`).
  - Hareket azaltma: `.pulse` süresi ~0 sn'ye iniyor.
  - Birincil düğme rengi `rgb(201,71,15)`.
- **Önce/sonra görüntü çiftleri** (`rapor/`):
  - `once_01_menu` ↔ `sonra_01_menu`
  - `once_03_ev` ↔ `sonra_03_ev`
  - `once_09_mac_0` ↔ `sonra_09_mac_0`
  - `once_12_sonuc_smac` ↔ `sonra_12_sonuc_smac`
  - Blok ve manşet anları: `once_10_an_blok` / `once_12_sonuc_blok` / `once_10_an_defans` ↔ `sonra_ogretici_blok`, `sonra_ogretici_manset`
  - `ornek_ustlig_durum` üst lig görünümünü göstermek için oyun durumu elle değiştirilerek çekildi. Bu yüzden önceki bir ekranla birebir eşi yok.

### 7. Performans (yalnızca ölçülebilen)
Ölçüm masaüstü Edge'de headless, yazılımsal WebGL (SwiftShader) ile yapıldı; aynı tur önce ve sonra çalıştırıldı.

| | Önce | Sonra |
|---|---|---|
| Maç sahnesi FPS (örnek sayısı) | 38 örneğin tamamı 60 | 414 örneğin 403ü 59–61, 11 örnek 55–59 |
| Çizim çağrısı / üçgen (tipik kare) | 68 / 98.900 | 68 / 97.698 (formada isim çizim çağrısı eklemedi) |
| `index.html` boyutu | 2.013.715 B | 2.032.866 B (+19 KB; çoğu yeni kadro ve isim kodu) |

**Gerçek Android veya iOS cihazda ölçüm yapılmadı;** bu makinede cihaz yok.

### 8. Bilinen sorunlar ve doğrulanamayanlar
- **Gerçek oyuncu kadroları boş.**
  - Ten ve saç renkleri, sen `KADRO`'yu doldurana kadar gerçek oyuncularla eşleşmez. Şimdilik kurgusal isimler gösteriliyor.
- **Kulüp listesi kullanıcı tarafından onaylandı** (21.12.2026). Listedeki sıra kulübün gücünü ve maaşını belirliyor: ilk sıradaki en zayıf, ikinci sıradaki en güçlü.
- **Eski kayıtlarda adlar.** Eski kayıtta haber ve geçmiş metinleri eski kurgusal adları korur; yalnızca takım adları değişir.
- **Hukuki risk.** Kısaltılmış adlar kulübü ve kişiyi hâlâ tanınır kılar; marka ve kişilik hakkı riski tamamen ortadan kalkmaz.
- **APK yeniden derlenmedi** (Android SDK yok).
- **iOS için kabuk yok;** oyun iOS'ta yalnızca tarayıcıdan açılır.
- **Rotasyonda libero servis atabiliyor** (Faz 11'den kalan bilinen sınırlama).
- **Commit yapılmadı:** git kimliği ayarlı değil.

### 9. Geri alma
- Değişikliklerden önceki kaynaklar `yedek/2026-12-21-faz12-oncesi/` klasöründe (`src/`, `build.sh`, `index.html`).
- Geri almak için `src/` ve `build.sh` dosyalarını oradan kopyalayıp `bash build.sh` çalıştır.
- `faz-12-animasyon-arayuz-kadro` dalında henüz commit yok. Bu yüzden `git checkout main` tek başına bir şeyi geri getirmez.
- **Önemli:** v6'ya göç etmiş bir kayıt, geri alınan sürümde yeni kulüp adlarıyla açılır. Tablo sıra numarasına bağlı olduğu için oyun bozulmaz.

### 10. Sonraki gerçekten gerekli işler
1. `KADRO` için gerçek kadroların girilmesi (isim, pozisyon, numara, ten, saç).
2. Gerçek bir Android cihazda FPS ve dokunmatik kontrol denemesi, ardından APK'nın yeniden derlenmesi.
3. Değişikliklerin bir git kimliğiyle commit edilmesi.
