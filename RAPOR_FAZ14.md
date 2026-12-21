# Faz 14 Teslim Raporu – İnceleme Notları (21.12.2026)

Kaynak: `Voleybol_Oyunu_Inceleme_Notlari_Gelistirme_Promptu.md`. Dosyadaki dört faz sırasıyla uygulandı. Her madde kodda doğrulandı ve test edildi.
Uygulanmayan ya da test edilmeyen her şey açıkça işaretlendi.

**Yedek:** `yedek/2026-12-21-faz14-oncesi/` (src, index.html, build.sh).
**Kayıt sürümü:** `SAVE_VERSION` 6 olarak kaldı. Yeni alanların hepsinin varsayılanı var ya da ilk kullanımda oluşuyor; bozucu bir şema değişikliği yok.

**Gerçek cihaz testi yapılmadı.** Bilgisayara bağlı telefon yok, kurulu emülatör de yok. Aşağıdaki tüm sonuçlar şu ortamlardan geliyor:
- masaüstü Chromium tabanlı uygulama içi tarayıcı,
- başsız (headless) Edge,
- Node test düzeneği.

---

## Faz 1 – Yayın güvenliği

### 1. Tamamlanan işler
- **Kayıt yedeği.** Dışa aktarılan dosya bir zarf içinde: biçim adı, kayıt sürümü, tarih, özet ve FNV-1a bütünlük kodu.
  - İçe aktarırken sırayla şunlar denetlenir: JSON → zarf → bütünlük → zorunlu alanlar → sürüm → göç.
  - Bozuk, yarım, başka oyuna ait ya da daha yeni sürümden gelen dosya **hiçbir şeyin üzerine yazmaz**.
  - Yüklemeden önce iki kariyer yan yana gösterilir. Telefondaki kayıt daha yeniyse uyarılır.
  - Eski kariyer `vs_save_prev` olarak saklanır. *Ayarlar → Önceki kaydı geri yükle* ile geri dönülür.
  - Faz 14 öncesi düz JSON yedekler de açılır.
- **Gerçek ad ayarı.**
  - `GERCEK_AD=false` (`src/kadro.js`): yeni kariyerler oyuna özgü kulüp adlarıyla başlar.
  - Yeni kariyer formunda "gerçek kulüp adlarını kullan" kutusu var, varsayılan olarak kapalı.
  - Mevcut kayıtlar göçte artık **sessizce yeniden adlandırılmıyor**: kayıt hangi adlarla başladıysa (`realNames`) onlarla sürer.
  - Not: Faz 12'de gerçek kulüp adlarını seçmiştin. O kayıtlar gerçek adlarla devam ediyor. Değişen tek şey yeni kariyerlerin varsayılanı.
- **Hak kontrol listesi:** `YAYIN_HAKLARI_KONTROL.md`. Hukuki görüş değildir; kısaltmanın riski kaldırmadığı ve izin gerektiği yazıyor.
- **Şans Oyunları → Mini Oyunlar.**
  - Rulet ve bahis tamamen kaldırıldı.
  - Mini Oyunlar'da kategori yapısı var: *Masa oyunları*'nda tavla, *Beceri*'de Refleks Duvarı.
  - Refleks Duvarı enerji harcamaz, ödül vermez, yalnız rekor tutar.
  - Para yatırma, bahis, oran, nakit ödül ve ücretli kutu yok.
- **Tavla taşındı.** Aktiviteler listesinden çıkarıldı. Kuralları, rekorları ve başarımı aynen sürüyor (haftalık aktivite hakkından sayılır).
- **Android paketi.**
  - Android Studio'nun JDK'sıyla derlendi. `VoleybolYildizi-test.apk` 1.006.181 bayt.
  - Sürüm 3.1, `versionCode` 3.
  - APK içindeki `assets/index.html` güncel derlemeyle **bayt bayt aynı**.
  - Sürüm ve derleme tarihi ana menünün altında görünür (`BUILD_INFO`).
- **Cihaz test planı:** `CIHAZ_TEST_PLANI.md`. İçinde cihaz matrisi, 12 senaryo ve FPS/bellek/pil ölçüm komutları var.

### 2. Değişen dosyalar
- `src/core.js`: yedek zarfı, `parseBackup`, `applyBackup`, `restorePrev`, `GERCEK_AD` ile `freshLeagues`, göçte ad değiştirme kaldırıldı.
- `src/kadro.js`: `GERCEK_AD`.
- `src/screens.js`: Ayarlar'a yedek ve geri yükleme, yeni kariyer formu, `vMini`/`MINI_GAMES`, Hayat menüsü.
- `src/activities.js`: tavla aktivite listesinden çıktı.
- `build.sh`: `BUILD_INFO`.
- `android/app/build.gradle`: 3.1 / 3.
- Testler: `.claude/testbot.js` (kumar çağrısı kaldırıldı, görünüm listesi), `.claude/testharness.js` (`VS_DIFF`).
- Belgeler: `CIHAZ_TEST_PLANI.md`, `YAYIN_HAKLARI_KONTROL.md`.

### 3. Veri/kayıt etkisi
- Yeni alanlar: `realNames` (göçte kayıttan tespit edilir), `mini` (ilk kullanımda oluşur).
- Yeni localStorage anahtarları: `vs_save_prev`, `vs_save_prev_at`.
- `S.c.bet` ve gizli "kumar" başarımı kayıtta duruyor ama artık kazanılamıyor.

### 4. Testler (tarayıcıda, gerçek sonuçlar)
- **Yedek:**
  - Doğru zarf açıldı.
  - Bir sayı değiştirilince "Bütünlük denetimi başarısız" verdi.
  - Yarım dosya, başka biçim, boş nesne ve v99 sürüm reddedildi.
  - Eski düz JSON kabul edildi.
  - Hiçbir reddedilen durumda `vs_save` değişmedi.
- **Karşılaştırma penceresi:** "Yedeği yükle" → kariyer değişti, eskisi `vs_save_prev`'e geçti. "Geri yükle" → asıl kariyer döndü.
- **Ad ayarı:**
  - Yeni kariyer kurgu adlarla, kutu işaretliyken gerçek adlarla başladı.
  - Gerçek adlı v6 kayıt adlarını korudu.
  - Kurgu adlı v5 kayıt kurgu adlarla kaldı.
- **Mini Oyunlar:** Hayat menüsünde "Mini Oyunlar" var. Aktiviteler'de tavla yok. Refleks Duvarı enerji harcamadı.
- **APK:** Gradle derlemesi başarılı. `saveBinary` köprüsü dex içinde.

### 5. Performans
Ölçülmedi. Cihaz yok. `index.html` 2.055.020 → 2.110.583 bayt (+%2,7).

### 6. Bilinen sorunlar
- Gerçek cihaz testi yapılmadı.
- iOS paketi yok.
- APK hata ayıklama imzalı. Mağaza için sürüm imzası gerekir.
- Mağaza yaş derecelendirmesi yeniden kontrol edilmedi.

### 7. Geri alma
`yedek/2026-12-21-faz14-oncesi/src` klasörünü `src/`e kopyalayıp `bash build.sh` çalıştırmak yeterli. Kayıtlar uyumlu kalır.

---

## Faz 2 – Maç mekanikleri

### 1. Tamamlanan işler
- **Oyuncu özellikleri.**
  - Her oyuncunun 8 özelliği var: servis, manşet, pas, hücum, blok, savunma, çeviklik, dayanıklılık.
  - Ağırlıklar pozisyona göre eşit değil: pasörde pas ve çeviklik, ortada blok, liberoda manşet ve savunma öne çıkar.
  - Kadro penceresinde oyuncu adına dokununca **oyuncu kartı** açılır: 8 çubuk, pozisyonun öne çıkan özellikleri vurgulu.
- **Takım arkadaşı etkisi.** Ağırlıklı bir hesap (pasör ×1,6, libero ×1,2):
  - İlk 6'nın yorgunluk düşülmüş puanı → ralli olasılığı.
  - Pasörün pası → senin smaç anın.
  - Liberonun manşeti ve savunması → defans anın.
  - Rakibin en iyi bloklayıcısı, hücumcusu ve karşılayıcısı → ilgili anın zorluğu.
  - Etki ±4 ile sınırlı, sürpriz payı korunuyor. Maç öncesi ekranında "Pasörün" ve "Rakibin yıldızı" gösteriliyor.
- **Zorluk: Kolay / Normal / Zor.** Yeni kariyer formunda ve Ayarlar'da seçilir. Etkileri:
  - rakip gücü farkı,
  - kritik an zamanlama pencereleri,
  - rakip servisçinin zayıf karşılayıcını hedefleme olasılığı (%35/60/80).
- **Mola ve değişiklik (FIVB).**
  - Set başına 2 mola ve 6 değişiklik. Çıkan oyuncu aynı sette yalnız yerine girenin yerine dönebilir.
  - Mola: rakip serisi sıfırlanır, 3 rallilik odak üstünlüğü, yorgunluk −8, enerjin +3.
  - Değişiklik ekranı aynı pozisyondaki adayları önce gösterir. Pozisyon dışı oyuncu verim kaybıyla girer.
  - Yorgunluk dayanıklılığa bağlı. Kenardakiler dinlenir.
  - Momentum: 3 ve üstü sayılık seri ralli başına küçük bir üstünlük verir.
  - Rakip yapay zekâ seride mola alır, çok yorulan oyuncusunu değiştirir.
  - Kendi antrenörün de değiştirir, ama seyrek.
  - Düğmeler maç ekranında: "Mola 2/2" ve "Değişiklik 6/6". İstek sıradaki sayıdan sonra uygulanır, ralli kesilmez.
- **Libero.**
  - Liberonun forması her iki takımda da farklı renkte.
  - Libero ön hatta (2-3-4) geçince kenardaki ikinci orta oyuncu girer, libero değişiklik bölgesinde bekler. Arka hatta düşünce geri döner. Maç akışına yazılır.
  - Sen liberoysan ön hat rallilerinde kenardasın ve kritik an gelmez. Arka hatta an sıklığı ×1,85, böylece maç başı an sayısı korunur.
- **Manşet → hücum seçenekleri (A/B/C).**
  - Kalite önceki dokunuştan (senin manşetin) ya da karşılayan takım arkadaşının manşet puanından gelir.
  - A: tüm hücumlar açık. B: orta hızlı seyrek, pipe azalır. C: yalnız kanatlara yüksek top, blok bir kişi fazla, pas biraz alçak.
  - Pasörken kötü manşette orta ve arka alan seçenekleri kapanır.
  - Akışta "Manşet B (Ad S.): İyi manşet • orta hızlı zor" satırı çıkar, smaç başlığında "B manşet" yazar.
- **Servis hedefi.**
  - Servis türü kartında rakibin üç karşılayıcısı manşet puanlarıyla görünür: Sol / Orta / Sağ.
  - Seçim isteğe bağlı. 6 saniyede seçilmezse varsayılana geçer.
  - Karşılayanın manşeti erişimi (±%4) ve karşılama kalitesini etkiler. Çok kötü karşılamada top doğrudan karşıya geçer ve sayı sizin olur.
  - Hedefin her serviste hata yapması garanti değil.
- **Plaj voleybolu.**
  - Rakip servis atınca önce manşet gelir.
  - Rakip hücumda blok (%40) ya da manşet gelir.
  - Top sizdeyse smaç gelir; manşet kalitesi smaçı etkiler.
  - En çok 4 dokunuş. Sahada yalnız 2'ye 2 oyuncu görünür.

### 2. Değişen dosyalar
- `src/kadro.js`: `PSTAT_*`, `playerStats`, `squad`, `sixStats`.
- `src/match.js`: `teamFx`, mola/değişiklik/yorgunluk, `passQ`, servis karşılama, libero bildirimi, düğmeler.
- `src/shotlogic.js`: `passGrade`, `pickLane(pos,g)`, karşılayıcı erişimi, pasör seçenekleri.
- `src/moments3d.js`: servis hedef kartı, plaj blok/manşet görünürlüğü.
- `src/arena3d.js`: libero yedeği, `liberoSync`, `a3sub`.
- `src/activities.js`: plaj zinciri.
- `src/core.js`: zorluk.
- `src/screens.js`: oyuncu kartı, Ayarlar.
- `src/ui.js`: ⏸ simgesi.
- `src/style.css`.

### 3. Veri/kayıt etkisi
- Yalnız `diff` eklendi (varsayılan 1, göç ekler).
- Oyuncu özellikleri tohumlu üretiliyor, kayda yazılmıyor. Maç içi kadro ve yorgunluk kayda yazılmıyor.

### 4. Testler
- **Test düzeneği (bot kritik anları taklit eder):** 5 pozisyon × 3 beceri × 5 sezon, **hatasız**.
  - Galibiyet: Smaçör 76/79/93, Pasör 68/75/89, Orta 74/74/90, Pasör Çaprazı 67/77/82, Libero 66/74/85.
  - Maç başı an: 13–16,5.
- **Zorluk taraması** (Smaçör, 4 sezon, beceri .30/.55/.80): Kolay %80/93/88, Normal %78/73/76, Zor %45/56/59.
  - Not: bot kritik anları taklit ettiği için zorluğun zamanlama pencereli kısmı bu ölçüme yansımaz.
- **Tarayıcıda gerçek maç:**
  - Mola penceresi açıldı ("Mola 2/2", rakibin yıldızı, en yorgun oyuncu).
  - Rakip mola aldı.
  - Değişiklik: "Ceren M. çıktı, Ayşe E. girdi (1/6)", düğme 5/6.
- **Libero (3D):**
  - Rotasyon 2'de libero kenara (5,6; 4,6) geçti, orta oyuncu 4 numaraya (−3; 1,5) girdi.
  - Rakipte de aynı oldu. Set başında geri döndü.
- **Manşet:** 600'er kurulum.
  - Orta oyuncu orta hızlı: A %64, B %24, C %0.
  - C'de ortalama blok 1,4 → 2,3.
  - Pasörün açık seçenekleri: A LMRB, B LRB, C LR.
- **Servis hedefi:** Görüntülendi. Seçim sarı vurgulandı, sonuçta `target` kaydedildi. Karşılayıcı erişimi: manşet 30 → 0,96, manşet 70 → 1,04.
- **Plaj:** Blok anında sahada 2 rakip ve sen vardın, kumlu salon. Yedek oyuncular gizlendi.

### 5. Performans
Ölçülmedi (FPS). Değişiklik ve mola pencereleri ralli arasında açılır, animasyon çalışmaz.

### 6. Bilinen sorunlar
- Oyuncu değiştirilince 3D'de yeni oyuncu belirir ama ayrı bir değişim animasyonu yok (yalnız akış satırı ve sevinç hareketi).
- Kendi takımında libero değişimi 2D modda yalnız akış satırıyla gösteriliyor.
- Servis hedefi, nişan çizgisini otomatik hedefe çevirmiyor. Hedef karşılama kalitesini etkiler; topu nereye attığın hâlâ sana bağlı.

### 7. Geri alma
- `DIFF_OFF/DIFF_MOM` ile `TO_MAX/SUB_MAX` sabitleri.
- `teamFx` sıfır döndürürse takım etkisi kapanır.
- `passQ` null döndürürse eski davranışa dönülür.

---

## Faz 3 – Kariyer

### 1. Tamamlanan işler
- **Transfer, yaşlanma, genç oyuncular.**
  - Kadro 12 sabit görev yerinden oluşur.
  - Her yerin oyuncusu 3–7 sezon kalır, sonra yerine yenisi gelir. Yeni gelen ya altyapıdan gençtir (18–20 yaş, %40) ya da aynı ülkedeki bir kulüpten transferdir (21–28 yaş).
  - Yaş eğrisi: 25'e kadar gelişim, 26–29 zirve, 30'dan sonra düşüş (dayanıklılık ve çeviklik daha hızlı düşer).
  - İlk 6, pozisyonda en yüksek puanlı oyuncudur; oyuncular geliştikçe ilk 6 da değişir.
  - Kendi takımında sezon başında **"Kadro Değişiklikleri"** duyurusu çıkar: kim emekli oldu, kim nereye gitti, kim nereden geldi.
- **Lig istatistikleri.**
  - Lig → **İstatistik** sekmesinde beş tablo: sayı krallığı, blok, servis ası, savunma, pasör (asist).
  - Ölçüt ekranda yazar: "yalnız lig maçları • sıralama: toplam", ve maç başı ortalama ayrı bir sütun.
  - Senin sayıların yalnız lig maçlarından birikir (`S.sl`); kupa ve milli maçlar karışmaz.
  - Transfer sezon arasında olduğu için bir sezonun istatistiği tek takım ve tek lige aittir.
- **Sezon ödülleri.**
  - Sezon sonunda **Yılın Altısı** seçilir, pozisyon ölçütüne göre maç başı ortalamayla. Seçilirsen ödül ve kupa dolabına kayıt.
  - Geçmiş sezonlar `S.statHist`'te tutulur (en çok 30) ve İstatistik sekmesinin altında görünür.
- **Yurt dışı kulüpler.**
  - Adlar zaten özgündü (şehir + simge, gerçek kulüp adı yok).
  - Yeni olanlar:
    - Her ülkede 8 ayrı renk çifti; aynı ülkede iki kulüp aynı rengi almaz.
    - Özgün geometrik armalar: kalkan, daire, altıgen ya da elmas, üzerine şerit ve iki harf.
    - Armalar lig tablosunda, kadroda ve maç öncesinde görünür.
  - Gerçek ad kipinde gerçek kulüplere **arma çizilmez**.
  - Lisans alınırsa `CLUB_ID` tablosuna gerçek görsel eklenebilir.
- **Ezeli rakip.**
  - Her ligin temel listesindeki çiftler eşleşir. Gerçek ad kipinde de aynı çiftler korunur.
  - Derbi maçlarında:
    - maç öncesi "🔥 EZELİ REKABET" kartı,
    - tribün doluluğu +%25,
    - daha sık tezahürat,
    - maç başında derbi tezahüratı,
    - maç sonunda taraftar tepkisi (+4/−3) ve haber.
  - Bunların hiçbiri **maç sonucunu doğrudan etkilemez**.
- **12 takımlı lig: uygulanmadı, yalnız analiz** (aşağıda).

### 12 takımlı lig analizi
8 takım varsayımı kodda şu yerlerde sabit:
- yükselme/düşme dilimleri: `season.js` `promoteRelegate`, `slice(0,6)`, `slice(2,6)`,
- tablo renkleri (`n>=6`),
- sezon sonu metinleri (`pos>=7`),
- `LEAGUE_WEEKS=14`,
- kupa haftaları (`CUP_WEEKS`, `TCUP_WEEKS`),
- fikstür üretimi.

Önerilen en düşük riskli yol:
1. Lig başına takım sayısını sezon kaydında tut (`S.fmt={n:8|12}`); eski kayıtlarda 8.
2. 12 takımda **tek devreli** lig (11 hafta) + ilk 4 play-off (yarı final + final, 2 hafta) = 13 hafta. Bu, bugünkü 14 haftalık sezondan kısa.
3. Yükselme ve düşme ilk 2 / son 2 olarak sabit kalır, ama dilimler takım sayısından hesaplanır.
4. Kupa haftaları hafta sayısına oranla yeniden dağıtılır.

Bu değişiklik fikstür, tablo, sezon sonu, kupa ve test düzeneğine birlikte dokunduğu için ayrı bir faz olarak yapılmalı.

### 2. Değişen dosyalar
- `src/kadro.js`: `teamRoster` kuşak modeli, `rosterChanges`, yaş eğrisi, `startingSix`, `CLUB_PAL/CLUB_ID/crestSVG`, `RIVAL`.
- `src/core.js`: `S.sl`, `leagueStats`, `statLeaders`, `yearSix`.
- `src/season.js`: Yılın Altısı, `statHist`, kadro duyurusu.
- `src/screens.js`: İstatistik sekmesi, armalar.
- `src/match.js`: derbi.
- `src/arena3d.js`: yurt dışı renkleri.

### 3. Veri/kayıt etkisi
- Yeni alanlar: `S.sl` (ilk lig maçında oluşur) ve `S.statHist`.
- Kadrolar kayda yazılmıyor; takım + sezondan her zaman aynı üretiliyor.
- **Görünür etki:** mevcut kariyerlerde takım arkadaşlarının adları bu sürümle bir kez değişir, çünkü kadro üretimi kuşak modeline geçti. Kayıttaki hiçbir veri değişmez.

### 4. Testler
- **1.120 kadro** (7 lig × 8 takım × 2 cinsiyet × 10 sezon):
  - aynı tam ad 0,
  - aynı forma numarası 0,
  - takımda kalan oyuncunun adının ya da numarasının değişmesi 0,
  - takım başına sezonluk ortalama değişiklik 2,6–2,7.
- **Kadro duyurusu örneği:** "Sena A. → ECZACIBA", "Tuğba K. 19 yaş, altyapıdan", "Ayşe Ö. 32 yaşında emekli oldu".
- **İstatistik ekranı:** tarayıcıda görüntülendi, toplam ve maç başı sütunları doğru.
- **Yılın Altısı:** 6 pozisyon doğru seçildi.
- **Göç testi:** v4 → v6, hatasız.
- **3 ve 4 sezonluk koşular:** sezon sonu akışı hatasız.
- **Armalar:** Serie A1 tablosunda 8 farklı arma ve renk çifti var.

### 5. Performans
İstatistik ekranı 8 takım × 6 oyuncuyu anında hesaplıyor. Ölçülmedi (cihaz).

### 6. Bilinen sorunlar
- Diğer takımların istatistikleri oyuncu özelliklerinden tahmin ediliyor, maç maç simüle edilmiyor.
- Sezon ortası transfer yok.
- Gerçek oyuncu verisi (`KADRO`) hâlâ boş. Dolarsa gerçek oyuncular sabit kalır, yaşlanmaz.

### 7. Geri alma
`teamRoster`'ı yedekteki sürümle değiştirmek eski kadroları geri getirir. İstatistik ve derbi bağımsız kaldırılabilir.

---

## Faz 4 – Sunum

### 1. Tamamlanan işler
- **Kısa açılış.**
  - Eski akış: karşılama + kontroller + 4 bilgi penceresi + görünüm ekranı.
  - Yeni akış: **tek karşılama kartı**. İçinde sözleşme ve 4 satırlık kontrol özeti var, üç seçenekle: "Hemen başla" / "Önce kontrolleri dene" / "Önce görünümümü seçeyim".
  - Ayrıntılı bilgiler ilgili ekrana **ilk girişte** küçük bir ipucu kartı olarak çıkar. "Anladım" ile kapanır, bir daha gösterilmez; "İpuçlarını kapat" hepsini kapatır.
  - Kritik anların ilk kez çıkan ipuçları aynen sürüyor.
  - *Ayarlar → Rehber*: tüm yardım metinleri, kontrol alıştırması ve "ipuçlarını yeniden göster".
  - Görünüm seçilmediyse ilk maç öncesinde "Görünümünü henüz seçmedin – Seç" kartı çıkar.
- **Tavla:** Mini Oyunlar'da (Faz 1).
- **Tezahürat.**
  - Kayıt ya da gerçek melodi yok. Her takımın deseni adından üretiliyor: davul, el çırpma, 3–4 notalık korna motifi ve kalabalık "hey!".
  - Tetikleyiciler: 3 ve üstü sayılık seri, set sayısı, geri dönüş (4 sayı geriden eşitleme), derbi.
  - En az 9 saniye bekleme var, aynı varyasyon arka arkaya gelmez. Ev sahibi tribünü daha yüksek sesli.
  - **Ayrı ses ayarları:** Genel ses, Tribün sesi, Tezahürat (%100 / %50 / %0).
- **Tekrar videosu.**
  - Maç raporunda "Anın Tekrarı"nın yanında "🎬 Video kaydet" var. Onay ister.
  - Tekrar oynarken 3D tuval MediaRecorder ile kaydedilir: yalnız görüntü, 30 fps, ~2 Mbit/sn, en çok 12 sn.
  - Kaydedilen yer: web'de indirme, Android'de İndirilenler (yeni `saveBinary` köprüsü). Desteklenen tarayıcıda isteğe bağlı "Paylaş" çıkar.
  - Otomatik gönderme ya da reklam bağlantısı yok.
  - Desteklenmeyen ortamda düğme görünmez; hafif tekrar her zaman çalışır.

### 2. Değişen dosyalar
- `src/screens.js`: karşılama, `tipCard`, `guideMenu`, Ayarlar.
- `src/match.js`: görünüm hatırlatması, tezahürat tetikleyicileri, video düğmesi.
- `src/audio.js`: ses kanalları, `chant`.
- `src/moments3d.js`: `recStart/recSave`, `replayMoment(...,rec)`.
- `MainActivity.java`: `saveBinary`.
- `src/style.css`.

### 3. Veri/kayıt etkisi
- Kayıt değişmedi.
- Yeni ayar anahtarları: `vs_tip_*`, `vs_tips_off`, `vs_look_nudge`, `vs_vol`, `vs_crowd`, `vs_chant`.

### 4. Testler
- **Yeni kariyer (ayrı adreste, 127.0.0.1):** tek karşılama kartı, "Hemen başla" → Ev ve ipucu kartı. "Anladım" → kart kayboldu, `vs_tip_ev=1`.
- **Video (masaüstü Chromium):**
  - `video/webm;codecs=vp9`, **9,3 sn, 1,9 MB**.
  - Dosyayı indirme adımı çalıştırılmadı (bilgisayarına dosya düşmesin diye); blob üretimi doğrulandı.
- **Tezahürat:**
  - Ses bağlamı "running" durumundaydı, kanallar kuruldu, kod hatasız çalıştı.
  - **Sesin kendisi dinlenerek değerlendirilmedi**: ritmin ve tonun hoşluğunu senin kulağınla kontrol etmen gerekiyor.
- **Android ve iOS'ta video ve paylaşım test edilmedi.**
  - Android WebView'da MediaRecorder genelde desteklenir, ama cihazda doğrulanmadı.
  - iOS'ta (Safari 14.5+) mp4 seçeneği var, doğrulanmadı.

### 5. Performans
- Video kaydı tekrar süresini uzatmadı: 9,3 sn, kayıtsız tekrarla aynı.
- Kayıt sırasındaki FPS ölçülmedi.

### 6. Bilinen sorunlar
- Videoda ses yok.
- Tezahürat kalitesi öznel; ayar gerekebilir.
- Eski `tutorial()` fonksiyonu kodda kaldı ama çağrılmıyor.

### 7. Geri alma
- Karşılama bloğu yedekteki sürüme döndürülebilir.
- `tipCard()` boş döndürürse ipuçları kapanır.
- `chant()` başına `return false` eklenirse tezahürat kapanır.
- `recSupported()` false döndürürse video düğmesi kalkar.

---

## Son regresyon (Faz 4 / madde 22)
- **`testharness.js 5`:** 15 koşu (5 pozisyon × 3 beceri × 5 sezon), **✔ hatasız**.
- **Zorluk taraması:** 3 × 3 koşu, **✔ hatasız**.
- **`goc_testi.js`:** v4 → v6, **✔ hata yok**.
- **`gez.js faz14 --maç=1`** (başsız Edge, yeni kariyer → tüm ekranlar → 1 tam maç, 14 kritik an, tekrar, haftalık özet): 36 ekran görüntüsü, **✔ konsolda hata yok**.
- **APK:** temiz derleme başarılı, oyun dosyası güncel.
- **Gerçek cihazda regresyon: yapılmadı.**

## Not: önizlemedeki kaydın
- Testler sırasında uygulama içi tarayıcıda ("localhost") yeni bir kariyer başlatıldığını gördüm ("Genç Yetenek • Konya Anadolu Spor").
- O kayda yazmadım. Yedeğini `vs_save_user_bak_faz14` anahtarına aldım.
- Ancak test için sayfayı birkaç kez yeniden yükledim; o sırada oynuyorsan akışın kesilmiş olabilir.
- Sonraki testleri ayrı adreste (127.0.0.1) yaptım. Bu adres ayrı kayıt alanı kullanır.

## 8. Sonraki adım
1. `CIHAZ_TEST_PLANI.md` ile en az bir Android telefonda gerçek test: açılış, yedek, maç, mola, video, ses, geri tuşu.
2. 12 takımlı lig: yukarıdaki tek devre + play-off önerisiyle ayrı bir faz.
3. Gerçek oyuncu listesi (`KADRO`) gelirse yaş verisiyle eklemek.
4. Tezahürat seslerini dinleyip ritim ve ses seviyelerini ayarlamak.

---

## Ek – Gerçek kulüpler, gerçek kadrolar ve uygulama logosu (21.12.2026, kullanıcı isteği)

### 1. Tamamlanan işler
- **Gerçek kulüpler, tüm liglerde:** 7 lig × 2 cinsiyet = 112 kulüp, kısaltılmış adla. Kariyer başlangıç takımları: Kadın BEYKENT, Erkek KONYA BŞB (2. Lig).
  - Yeni kariyer formundaki "gerçek ad" seçeneği kaldırıldı; gerçek adlar artık her zaman açık.
- **Gerçek kadrolar:** 80 kulüpte 1.193 oyuncu, 2026–27 sezonu. Kaynaklar resmî lig ve kulüp sayfaları ile Wikipedia; her takımın kaynak adresi `src/gercek.js` içinde.
  - Oyuncular "Ad S." biçiminde görünür. Japon adları kaynaktaki sırayla (soyad önce), Brezilya'da lig sayfasındaki lakaplar kullanıldı.
- **Uydurma ad yok.** Türkiye 1. ve 2. Lig kulüplerinin (32 kulüp) kadroları TVF'de yayımlanmıyor. Bu kulüplerde ve emekli olan oyuncuların yerine gelenlerde oyuncular yalnız forma numarasıyla görünür ("No.7").
  - Yalnız kendi oyuncun özel.
- **Yaşlanma:** Gerçek oyuncular sezonla yaşlanır ve 37 yaşında emekli olur. Doğum yılı yayımlanmamışsa 1. sezonda 26 yaş varsayılır; bu yalnız gelişim eğrisi için kullanılır.
- **Ezeli rakip:** Artık yalnız bilinen gerçek rekabetler (KARARLAR.md).
- **Arma yok:** Gerçek kulüplere arma veya logo çizilmez.
- **Uygulama logosu:** `logo/logo.svg` (kaynak), `logo/logo_512.png` (mağaza boyutu), `logo/logo_onizleme.png`. Logo şu yerlere eklendi:
  - Android uyarlanabilir simgesi: ön katman, arka plan, Android 13+ için tek renk katman.
  - Web sekme simgesi.

### 2. Değişen dosyalar
- Yeni: `src/gercek.js` (veri).
- Kod: `src/kadro.js`, `src/core.js`, `src/screens.js`, `build.sh` (dosya sırası, sekme simgesi).
- Android simgesi: `android/app/src/main/res/drawable/ic_launcher_{foreground,background,monochrome}.xml`, `mipmap-anydpi-v26/ic_launcher.xml`.
- Logo dosyaları: `logo/`.

### 3. Veri/kayıt etkisi
- Mevcut kariyerler ilk açılışta **bir kez** gerçek adlara çevrilir (`realV=2`). Sıralama, puan tablosu ve takım güçleri aynen kalır. Göç tekrar çalışmaz.
- Faz 12'deki "ARKAS SP" ve "CİZRE BLD" adları, 2026–27'deki yerlerine (ONİKİŞUBAT, SUNGURLU) çevrilir.
- Geçmiş sezon kayıtlarında (haberler, istatistik geçmişi) eski adlar olduğu gibi kalır.

### 4. Testler
- **Node:** 7 lig × 2 cinsiyet = 112 kulüp, 1.193 gerçek oyuncu.
  - Aynı numaralı oyuncu yok.
  - 2 cinsiyet × 56 takımın hepsinde ilk 6 tam.
  - 11. sezonda emekliler numarayla dolduruluyor.
- **Göç:** Kurgu adlı erkek kaydı ve Faz 12 adlı kayıt doğru çevrildi. İkinci yüklemede değişiklik olmadı.
- **`testharness.js 3`:** 15 koşu, ✔ hatasız. **`goc_testi.js`:** ✔ hata yok.
- **Tarayıcı (127.0.0.1, ayrı kayıt):** yeni kariyer formu, Efeler tablosu, Fenerbahçe kadrosu doğru; konsolda hata yok. Ekran görüntüsü: `rapor/faz14_gercek_kadro.jpg`.
- **Logo ve APK:**
  - Edge ile 4 boyutta görüntülendi (`rapor/faz14_logo.png`).
  - Web sekme simgesi yüklendi.
  - APK temiz derlendi (1.028.684 bayt) ve içindeki oyun dosyası güncel derlemeyle aynı.
  - Telefonda simge görünümü **test edilmedi**.

### 6. Bilinen sorunlar
- Kadrolar 21.12.2026 tarihli. Sezon ortası transferler ve sonraki sezonlar elle güncellenmeli.
- Japon adlarının sırası kaynaktaki gibi (soyad önce).
- Bazı kaynaklar doğum yılı vermiyor: VakıfBank, Polonya, kadın Serie A1, Brezilya, Japonya, Galatasaray (erkek).
- Kısaltılmış ad kullanmak hukuki izin yerine geçmez. Yayın öncesi `YAYIN_HAKLARI_KONTROL.md` gözden geçirilmeli; bu bir hukuki görüş değildir.

### 7. Geri alma
- `yedek/2026-12-21-faz14-oncesi/` içinde eski simge dosyaları ve Faz 14 öncesi kod var.
- `build.sh` dosya sırasından `gercek` çıkarılıp `kadro.js` yedekteki sürüme döndürülürse kurgu adlara dönülür.
- Ancak göç görmüş kayıtlar gerçek adlarla kalır.
