# Faz 13 – Teslim Raporu (21.12.2026)

Kaynak promptlar: `Voleybol_Oyunu_Ek_Ozellikler_Promptu.md` ve `Voleybol_Oyunu_Yeni_Ozellikler_Promptu_2.md`.
Yedek: `yedek/2026-12-21-faz13-oncesi/` (src, index.html, build.sh). Henüz hiçbir şey commit edilmedi (git kimliği bekleniyor).

## 1. Analiz özeti (değişiklik öncesi)

| Konu | Bulunan durum | Neden |
|---|---|---|
| Ralli devamı | `match.js` maç döngüsünde an "ralli" ile bitince sonuç hemen tek bir olasılıkla (`pw`) belirleniyordu; kullanıcı bir daha topa dokunmuyordu. | Döngüde zincir yoktu. |
| Pasör çaprazı | `POS`'ta yoktu. Kadro üretimi (`kadro.js`) bu pozisyonu takım arkadaşları için zaten kullanıyordu; oyuncu seçemiyordu. | – |
| Maç topu | `MATCH_BALLS` yalnız isim listesiydi; 3D top tek renk düzenindeydi. | – |
| Salonlar | Faz 9'da yalnız ev sahibinin rengi duvara/aksana yansıyordu; zemin, koltuk ve ışık her salonda aynıydı. | – |
| Lüks görselleri | Ürünler yalnız metin başında emoji ile gösteriliyordu; emoji→ikon dönüştürücü birçok ürünü aynı ikona eşliyordu (ör. bisiklet, motor, SUV hep "araba"). | – |
| Aktivite çıkışı | Tavla, pist, plaj, servis, reklam, kamp oyunlarında çıkış yoktu; Android geri tuşu aktivitede bir şey yapmıyordu. | – |
| Hayat sekmesi turuncu | `screens.js` `vHayat`: "Aktiviteler" düğmesine **sabit** `cls:"on"` verilmişti, bu yüzden Hayat'a her girişte seçili görünüyordu. Alt sekme mantığı (`tabOf(VIEW)`) doğruydu. | Kodda sabit sınıf. |

## 2. Tamamlanan işler

### 2.1 Pasör Çaprazı (opposite)
- `data.js` `POS["Pasör Çaprazı"]`: ağırlıklar smaç 2, blok 1.3 (diğerleriyle aynı toplam). An ağırlıkları: smaç .5, blok .22, servis .2, defans .08, pas 0 (servis karşılamada az görev).
- Hücum: önde **sağ kanat (2 numara)** %70; arkada yeni **`back1` (1 numara arka alan)** %30 (`shotlogic.js` `LANES`, `pickLane`). Arka alan hücumunda blok sayısı ve vuruş yüksekliği pipe ile aynı kuralla hesaplanır.
- Blok: sağ ön blokçu olarak rakibin sol kanat (smaçör) hücumuna bakar (`blockSetup`, `right`).
- Savunma yeri ve 3D yuvası: sağ arka / takımda 3 numaralı yuva (`momSlot`, `digSetup` home). Rotasyon ve servis kuralları değişmedi.
- Pozisyon seçimi (yeni kariyer), profil, kadro, maç öncesi, istatistik ve sezon hedefleri (as, blok, setStar) bu pozisyonu tanıyor. Varsayılan forma no: 9.
- Kayıt: pozisyon metin olarak saklanıyor; eski kayıtlar etkilenmez.

### 2.2 Smaç savunulunca ralli devamı
- `match.js` `rallyNext` + `RALLY_CHAIN={base:.34,decay:.55,max:3}` (dosyada **ayarlanabilir**: base = ilk devam olasılığı, decay = her halkadaki azalma, max = en çok ek dokunuş).
- Topun kimde olduğu anın türünden gelir: smaç/servis/pas "ralli" → rakip karşıladı → sıradaki an **blok veya manşet**; blok/manşet "ralli" → top bizde → **smaç veya pas**. Seçim pozisyonun an ağırlıklarıyla.
- Devam olasılığı rastgele değil; önceki dokunuşun kalitesi (`q`), oyuncunun stat'ı, rakip gücü ve zincir uzunluğuna bağlı. Devam olmazsa ralli eski modelle biter.
- Sonsuz döngü olamaz (en çok 4 dokunuş). Sayı, servis sırası ve rotasyon **yalnız zincir bitince bir kez** güncellenir. Uzun rallide ekranda "↻ Ralli sürüyor / 🔥 UZUN RALLİ" ve tribün sesi yükselir.
- İstatistik: her dokunuş kendi an türüne sayılır; uzun rallileri kazanmak "maçın en iyi anı" adayı olur; `S.c.longRallies` sayacı eklendi (ilk uzun rallide oluşturulur; eski kayıtlarda alan yoksa sorun çıkmaz).

### 2.3 Maç öncesi top seçimi ve açılan toplar
- 6 özgün top (`data.js` `BALLS`): Yıldız Klasik, Antrenman Beyaz, Gece Lacivert, Uluslararası Sarı-Mavi, Kıta Ligi Yeşil-Sarı, Ay-Yıldız Kırmızı-Beyaz. **Logo, yazı, marka deseni yok**, 18 panelli gerçekçi salon topu düzeni, neon/fantastik renk yok.
- Mikasa doğrulaması: resmî sayfalardan V200W-CEV için "Green and Yellow" metinle doğrulandı. **V200W'nin rengi sayfa metninde yazmıyor** (yalnız görselde), sarı-mavi düzen genel bilgiye dayanıyor. Mikasasport.eu katalogunun yalnız 1. sayfası okunabildi.
- Açılma koşulları mevcut ilerlemeye bağlı (yeni para birimi yok): 5 resmî maç, "Tanınan Oyuncu" yıldızı, en üst lig ya da şampiyonluk, kupa ya da "Yıldız", milli forma. Açılan top `S.balls` içinde **kalıcı**, seçim `S.ball` olarak kaydedilir ve sonraki maçta varsayılandır. Yeni açılınca kısa bildirim çıkar.
- 3D'de gerçekten kullanılır (`applyBallSkin`); top boyutu, fiziği ve sonuç hesabı aynı. Önizlemeler hafif inline SVG.

### 2.4 İç saha / deplasman salonları
- `match.js` `venueOf(takım)` → deterministik ev salonu (`takım → ev salonu → tema`), `data.js` `VENUE_FLOORS` merkezî liste: zemin rengi/deseni (6 düzen, biri ahşap parke), koltuk rengi (takım rengi, çok koyuysa gri), reklam panosu sırası, ışık düzeyi (±%6), salon adı ("KONYA Spor Salonu").
- Kendi takımının salonu hep aynı; deplasmanda rakibin salonu. Kupa maçları mevcut tarafsız "final" salonunda, milli maçlar milli salonda.
- Saha ölçüsü, çizgiler, file, antenler ve fizik **değişmedi**; çizgiler ve top tüm zeminlerde görünür (mavi ve kırmızı zeminde kontrol edildi). Yeni geometri yok, yalnız doku rengi: mobil yükü artmadı.
- Maç öncesi kartında "🏠 İç saha • X Spor Salonu" / "✈️ Deplasman • Y Spor Salonu".

### 2.5 Lüks ürün görselleri
- 19 ürünün hepsine **oyuna özgü** çizgi piktogram (48×48, aynı stil ve boyut, kategori rengi zemin: eşya mor, araç turuncu, ev petrol). Görsel yoksa yedek: hediye kutusu ikonu (`.lx-ic.fb`).
- Satın alma, fiyat, envanter ve kayıt mantığı değişmedi (yalnız görünüm ve kısa bildirim).

### 2.6 Aktiviteden çıkış
- Her aktivitede sağ üstte **✕ Çık** düğmesi → "Aktiviteden çıkmak istiyor musun?" → **Devam Et / Çıkış Yap**. Onay açıkken nişan süresi ve 3D sahne durur.
- Çıkış Yap: bu aktivitede başlayan 3D sayaçlar/animasyonlar, döngüler, gecikmeler ve pencereler durdurulur; oyun yarıda kalır. **Ödül verilmez, tamamlanmış sayılmaz, rekor/galibiyet yazılmaz**; enerji ve haftalık hak iade edilir; kullanıcıya açıkça yazılır.
- Android geri tuşu aktivitede aynı onayı açar; onay açıkken geri tuşu "Devam Et" sayılır.

### 2.7 Hayat sekmesi turuncu vurgu
- Sabit `cls:"on"` kaldırıldı. Artık yalnız gerçekten seçili alt sekme (Hayat) vurgulu.

### 2.8 Oyun hissi (gözden geçirme ve hafif düzenlemeler)
Ekran ekran bulunanlar ve yapılanlar:
- **Lüks / Dükkân:** satın alma sonrası yalnız para yazısı uçuyordu → alınan satır kısa yeşil parlamayla vurgulanıyor ve "X artık senin!" bildirimi geliyor. Kilitli ürüne dokununca tepki yoktu → hangi yıldız seviyesinin gerektiğini söyleyen kısa bildirim ve ses.
- **Maç öncesi:** seçili top, diğer seçili öğelerle aynı vurgu rengini (aksan turuncusu) kullanıyor; dokunuşta küçük ölçek geri bildirimi ve ses.
- **Maç:** ralli devamında kısa yüzen yazı ve tribün tepkisi (aşırı parıltı/parçacık yok).
- **Aktiviteler:** çıkış ve onay tutarlı düğme stilinde.
- "Hareketleri azalt" açıkken yeni animasyonlar da kapanıyor.
- Öneri olarak bırakılanlar (uygulanmadı): sekme geçişlerinde ortak bir sayfa geçiş süresi standardı ve ödül ekranlarının tek bir bileşende toplanması.

## 3. Değişen dosyalar
- `src/data.js`: Pasör Çaprazı pozisyonu, hedef pozisyon listeleri, `BALLS`, `VENUE_FLOORS`.
- `src/shotlogic.js`: `back1` hücum yolu, `pickLane`, blok ve savunma yeri.
- `src/moments3d.js`: `momSlot` (yuva 3), arka alan kamera ve hücum açısı, servis seçiminin çıkıştan sonra kendiliğinden ilerlememesi, onay sırasında nişan süresinin durması.
- `src/arena3d.js`: `ballGeometry` renk parametresi, `applyBallSkin`, salon ışığı (`A3.hemi`/`A3.dir`), koltuk rengi, reklam sırası, ahşap zemin deseni, varsayılan forma no.
- `src/core.js`: `ball`/`balls` kayıt alanları, `ballsSync`, `curBall`, `ballSVG`.
- `src/match.js`: ralli zinciri (`RALLY_CHAIN`, `rallyNext`, maç döngüsü), `rallyOn` görünümü, `venueOf`, `matchAtmos`, `venueLine`, maç öncesi top seçici.
- `src/activities.js`: `ACT_RUN`, `aSleep`, `aWait`, `actConfirm`, `actAskExit`, `actAbort`, `runSide` çıkış ve geri alma.
- `src/minigames.js`: `timing` döngüsü kapandığında durur.
- `src/screens.js`: Android geri tuşu, Hayat düğmesi düzeltmesi, `LUX_ART`/`luxArt`, satın alma vurgusu, kilitli ürün bildirimi.
- `src/style.css`: Faz 13 katmanı (top seçici, çıkış/onay, lüks görselleri, satın alma vurgusu).
- `.claude/testharness.js`: 5 pozisyon. `KARARLAR.md`, `RAPOR_FAZ13.md`, `rapor/faz13_*.png`, `index.html` (2.055.020 bayt; Faz 12'de 2.032.866).

## 4. Kayıt etkisi
- Kayıt sürümü değişmedi (v6). Yeni alanlar `ball` ve `balls` eski kayıtlarda varsayılan değerle (klasik top) otomatik ekleniyor; `c.longRallies` ilk kullanımda oluşuyor.
- `goc_testi.js`: v4 kaydı → v6; isim, hafta 5, para 12345, başarımlar korunuyor; **hata yok**.

## 5. Testler (gerçek sonuçlar)
- `node .claude/testharness.js 5`: 5 pozisyon × 3 beceri × 5 sezon, **"✔ Tüm koşular hatasız"**. Pasör çaprazının galibiyet oranları (%70 / %67 / %93) diğer pozisyonların aralığında (%61–%90).
- Maç başına kritik an: Faz 13 öncesi ortalama ~12.5, sonrası ~15 (ralli zinciri nedeniyle). İlk ayarda ~18–22'ye çıkınca olasılık düşürüldü.
- Tarayıcı (Edge/Chromium, masaüstü, 412×915):
  - Ralli zinciri, anlar zorla "ralli" döndürülerek denendi. Sıra pas → blok → smaç → blok (4. dokunuşta bitiyor), sayı gelince zincir kesiliyor.
  - Top seçimi: kilitli top tıklanamıyor; seçim kayda yazılıyor; 3D topta doğru renk.
  - Salonlar: deplasman kırmızı zemin, ev mavi zemin; çizgiler ve top görünür.
  - Aktiviteden çıkış: tavla, plaj, servis, reklam, pist ve kamp için ayrı ayrı denendi. Devam Et sürdürüyor, geri tuşu onayı açıyor, Çıkış Yap sonrası 3D sahne, HUD ve pencere kalmıyor. Plaj/servis için 8 sn beklendi, sahne geri gelmedi. Enerji, haftalık hak ve sayaç eski değerinde; ödül ve kayıt yok; **sayfa hatası yok**.
  - Lüks ekranı: 7 eşya ve 7 araçta görsel var, yedek görsel kullanılmadı.
  - Hayat ekranı: yalnız alt "Hayat" sekmesi vurgulu.
- Otomatik tur `node .claude/gez.js faz13 --maç=1`: 20 kritik anlı tam maç, **konsolda hata yok**.
- **Test edilmedi:**
  - Gerçek Android/iOS cihaz, dokunmatik ve Android geri tuşunun cihazda çalışması (yalnız `androidBack()` tarayıcıda çağrıldı).
  - 2D yedek modda top rengi (2D çizim değişmedi, eski renkte kalır).
  - APK yeniden derlenmedi (Android SDK yok).

## 6. Performans
Yeni geometri eklenmedi; salon farkı yalnız mevcut dokuların rengi ve deseni. Faz 13 için ayrıca FPS ölçülmedi (Faz 12'de 59–61 fps). Ahşap zemin deseni, salon değişince bir kez çizilen dokuya ~840 küçük dikdörtgen ekliyor.

## 7. Bilinen sorunlar ve notlar
- V200W renk düzeni resmî sayfa metniyle doğrulanamadı (yalnız görselde).
- 2D yedek modda top seçimi görünmez.
- Kupa maçlarının hepsi (yalnız final değil) mevcut "final" tarafsız salonunu kullanıyor; bu Faz 13 öncesi davranış ve korunuyor.
- Test sırasında tarayıcı önizlemesindeki eski bir kariyer kaydı ("efsd • Konya Anadolu Spor", Yıl 1) test kaydıyla üzerine yazıldı. Bu yalnız geliştirme önizlemesinin kaydıydı; telefondaki kayıtlar etkilenmedi. Bundan sonra test öncesi önizleme kaydı ayrıca yedeklenecek.

## 8. Geri alma
`yedek/2026-12-21-faz13-oncesi/` içindeki `src/`, `index.html` ve `build.sh` geri kopyalanıp `bash build.sh` çalıştırılır. Ayrı ayrı geri almak için:
- Ralli: `RALLY_CHAIN.base=0` ralliyi eski davranışa döndürür.
- Top: `S.ball="klasik"` varsayılan topa döner.
- Salon: `matchAtmos`'taki `venueOf` satırı kaldırılır.

## 9. Sonraki adım
`Voleybol_Oyunu_Inceleme_Notlari_Gelistirme_Promptu.md` ayrı bir aşama (Faz 14) olarak ele alınacak. Kendi önerdiği sırayla: önce yayın güvenliği (cihaz test planı, Android paketi, kayıt yedekleme, gerçek ad ayarı, Şans Oyunları), sonra maç mekanikleri.
