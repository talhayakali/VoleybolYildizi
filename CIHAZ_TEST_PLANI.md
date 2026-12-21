# Gerçek Cihaz Test Planı (Faz 14)

**Durum (21.12.2026):** Gerçek Android ya da iOS cihazda test **yapılmadı**. Bilgisayara bağlı telefon yok, kurulu emülatör (AVD) da yok.
Bu belge testi yapacak kişi için hazırlandı. Masaüstü tarayıcı sonuçları mobil testin yerine geçmez.

## Test edilecek paket
- `VoleybolYildizi-test.apk`: sürüm **3.1** (versionCode 3), 21.12.2026'da derlendi.
- APK (1.028.684 bayt, temiz derleme 21.12.2026, yeni logo ve gerçek kadrolarla) içindeki `assets/index.html` güncel web derlemesiyle bayt bayt aynı (2.150.827 bayt). Tekrar videosu için `saveBinary` köprüsü eklendi.
- Oyunun ana menüsünün altında "Sürüm 3.1 • derleme 2026-12-21" yazmalı. Yazmıyorsa eski paket kuruludur.
- Kurulum: telefonda "Bilinmeyen kaynaklar"a izin ver, APK'yı aç. Eski sürümün üstüne kurulur; kayıtlar silinmez.
  Uygulamanın `DATA_VERSION` kuralı yalnız 2.x'ten kalma veriyi temizler.
- iOS: projede iOS paketi yok. iOS'ta Safari'de `index.html` açılarak yalnız web davranışı denenebilir.

## Cihaz matrisi (doldurulacak)

| # | Cihaz modeli | İşletim sistemi | WebView / tarayıcı sürümü | Ekran (px, oran) | Sınıf | Sonuç |
|---|---|---|---|---|---|---|
| 1 | | Android 13+ | | | Orta | |
| 2 | | Android 8–10 | | | Düşük (≤3 GB RAM) | |
| 3 | | Android 14+ | | 20:9 ya da daha uzun | Yüksek | |
| 4 | | iOS 17+ (Safari) | | | | |
| 5 | Tablet | Android | | 4:3 / 16:10 | | |

WebView sürümü: Ayarlar → Uygulamalar → Android System WebView.

## Senaryolar (her cihazda)

| Alan | Adımlar | Beklenen |
|---|---|---|
| Açılış | Uygulamayı soğuk aç, süreyi ölç | Menü 3 sn içinde gelir; sürüm 3.1 yazar |
| Kayıt | Kariyere devam et; Ayarlar → Kariyer yedeği al; dosyayı başka cihaza at, "Kayıt Yükle" ile aç | Karşılaştırma penceresi çıkar; yüklenince kariyer aynı; "Önceki kaydı geri yükle" çalışır |
| Bozuk yedek | Yedek dosyasını bir metin düzenleyicide değiştir, yüklemeyi dene | "Bütünlük denetimi başarısız"; mevcut kayıt değişmez |
| Dokunma | Smaç ve serviste sürükleme, blokta basılı tutma, pasta çizme; iki parmakla dokunma | Kaydırma sayfayı oynatmaz; ikinci parmak vuruşu bozmaz |
| Güvenli alan | Çentikli ya da delikli ekranda maç, aktivite (✕ Çık düğmesi), alt menü | Hiçbir düğme çentik ya da hareket çubuğu altında kalmaz |
| Geri tuşu | Ana ekranda, açık pencerede, maçta, aktivitede bas | Pencere kapanır; aktivitede çıkış onayı gelir; ana ekranda çıkış sorulur |
| Arka plan | Maç ortasında ana ekrana dön, 1 dk bekle, geri gel | Maç kaldığı yerden sürer; kayıt bozulmaz |
| Döndürme | Maçta ve menüde telefonu yan çevir | Düzen bozulmaz ya da dikey kalır |
| Ağ | Uçak modunda aç ve oyna | Her şey çalışır (oyun çevrimdışıdır) |
| Ses | Ses kapalı / açık, telefon sessizde | Ses kapalıyken oyun işlevleri aynı |
| Uzun oturum | 3 tam maç + 1 sezon atlatma (30 dk) | Isınma ve pil düşüşünü not et; kare hızı belirgin düşmemeli |
| Düşük donanım | Ayarlar → 3D grafik Açık; bir maç oyna | FPS düşükse oyun 3D'yi kendiliğinden kapatır ve söyler |
| Tekrar videosu | Maç raporu → 🎬 Video kaydet → Kaydet; İndirilenler'den videoyu aç | Düğme görünür; ≤12 sn, ~2–3 MB webm; dosya oynar. Düğme yoksa WebView'da MediaRecorder yok demektir: not et |
| Tezahürat ve ses kanalları | Ayarlar → Tribün sesi %50, Tezahürat %0; maçta 3 sayı seri yap | Tezahürat duyulmaz, tribün uğultusu yarı sesle sürer |
| Kısa açılış | Uygulama verisini sil, yeni kariyer başlat | Tek karşılama kartı; Ev'de ipucu kartı; "Anladım" sonrası bir daha çıkmaz |

## Ölçüm
- FPS: Ayarlar'da 3D açıkken maç ekranında FPS sayacı yok. Chrome uzaktan hata ayıklama ile (`chrome://inspect`) Performance kaydı alın.
- Bellek: `adb shell dumpsys meminfo com.voleybolyildizi.app`. Maç başında ve 3 maç sonra karşılaştırın; sürekli artış sızıntı belirtisidir.
- Pil: `adb shell dumpsys batterystats --reset`, 30 dk oyun, ardından `adb shell dumpsys batterystats com.voleybolyildizi.app`.

## Rapor biçimi
Her cihaz için: model, OS, WebView sürümü, açılış süresi, maç içi ortalama FPS, 30 dk sonunda pil düşüşü ve sıcaklık hissi,
bulunan hatalar (ekran görüntüsüyle).
