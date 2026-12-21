# Yayın Öncesi Haklar ve Uyumluluk Kontrol Listesi (Faz 14)

Bu liste hukuki görüş değildir. Yayın kararı için hak sahibi izni ya da nitelikli hukuk görüşü alınmalıdır.

## Gerçek kulüp ve oyuncu adları
- [x] Kullanıcı kararı (21.12.2026): **tüm liglerde gerçek kulüpler (kısaltılmış) ve gerçek oyuncular ("Ad S.")** kullanılıyor; `GERCEK_AD=true`, seçenek kaldırıldı. Veri ve kaynakları `src/gercek.js`.
- [x] Kurgu ad üretilmiyor; kadrosu yayımlanmamış kulüplerde oyuncular yalnız forma numarasıyla görünüyor.
- [x] Gerçek kulüplere logo/arma çizilmiyor; uygulama logosu özgün (`logo/logo.svg`), kulüp veya marka öğesi içermiyor.
- [ ] **Risk:** Mağazada yayın için kulüplerin, ligin/federasyonun ve oyuncu adları için gerekirse oyuncu sendikası/kulüplerin izni gerekir. Kısaltma bu riski kaldırmaz. İzin alınamazsa yayın öncesi kurgu adlara dönmek için `build.sh` sırasından `gercek` çıkarılıp `kadro.js` yedekten alınabilir.
- [ ] Gerçek adlarla yayın yapılacaksa her kulüpten (ve gerekiyorsa federasyondan) yazılı izin alınmalı.
  Kapsam: kulüp adı, kısaltma, renkler, logo, forma tasarımı ve oyuncu adları.
- [ ] Kısaltma ("FENERBAH" vb.) tek başına riski kaldırmaz.
- [ ] `KADRO` (gerçek oyuncu listesi) boş. Gerçek oyuncu adı eklenirse kişilik hakları ve izin ayrıca değerlendirilmeli.
- [x] Gerçek kulüp renkleri (`CLUB_COL`) yalnız gerçek adlı kariyerlerde kullanılır.

## Markalar
- [x] Maç topları özgün ad ve tasarımda; Mikasa adı ya da logosu oyunda yok.
- [x] Reklam panolarındaki sponsor adları oyun içi kurgu adlar.

## Şans oyunları
- [x] "Şans Oyunları" (rulet ve bahis) kaldırıldı, yerine bahissiz Mini Oyunlar bölümü geldi.
- [x] Mini oyunlarda para yatırma ya da çekme, bahis, oran, kasa, nakit ödül ve ücretli şans kutusu yok.
- [ ] Mağaza yaş derecelendirmesi (Google Play IARC, App Store) yayın öncesi güncel resmî kaynaktan yeniden kontrol edilmeli.
  Olaylardaki "bahis sitesi teklifi" hikâyesi reddedilebilen bir anlatı öğesi, yine de derecelendirme formunda belirtilmeli.

## Sesler ve görseller
- [x] Sesler WebAudio ile kod içinde üretiliyor; kayıtlı tezahürat ya da melodi yok.
- [x] 3D salon ve modeller proje içinde üretildi (`ASSETS_LISANS.md`).

## Veri ve gizlilik
- [x] Kayıtlar yalnız cihazda. Yedek dosyası yalnız kullanıcı istediğinde oluşturulur, hiçbir sunucuya gönderilmez.
- [ ] Bulut yedeği eklenirse gizlilik politikası, hesap sistemi, sunucu maliyeti ve veri silme hakkı gerekir. Şu an eklenmedi.
