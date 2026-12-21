# Voleybol Yıldızı

16 yaşında başlayan bir voleybolcunun 2. Lig'den millî takıma uzanan mobil kariyer oyunu.

- **Oyna (tarayıcı):** https://talhayakali.github.io/VoleybolYildizi/
- **Android test paketi ve oynanış videosu:** [Sürümler](https://github.com/talhayakali/VoleybolYildizi/releases)

## Öne çıkanlar

- Beş mevkiden biri seçilir: smaçör, pasör, pasör çaprazı, orta oyuncu, libero. Kritik rallide yapılacak iş mevkiye göre değişir.
- Türkiye'nin üç kademeli kadın ve erkek ligleri; Polonya, İtalya, Brezilya ve Japonya ligleri.
- Saha dışı yaşam: sponsorlar, ilişkiler, basın toplantısı, çocuk kampı, plaj voleybolu ve tavla.
- Modern ve Klasik olmak üzere iki arayüz.
- Şans kutusu, bahis ve reklam yok. İnternet bağlantısı gerekmez.

## Çalıştırma

Oyun tek bir HTML dosyasıdır. `index.html` dosyasını tarayıcıda açmak yeterlidir.

Kaynaklar `src/` klasöründedir. Değişiklikten sonra:

```bash
bash build.sh            # src/*.js ve src/style.css → index.html
```

Android paketi için (JDK 17 ve Android SDK gerekir):

```bash
cd android
./gradlew assembleRelease
```

## Klasörler

| Klasör | İçerik |
|---|---|
| `src/` | Oyun kodu (Three.js ile 3 boyutlu maç, kariyer, arayüz) |
| `android/` | Android WebView kabuğu |
| `logo/`, `tanitim/` | Logo ve tanıtım görselleri |
| `sunum/` | Hackathon sunumunun PDF'i |
| `tools/` | Blender ve tanıtım görseli betikleri |

## Haklar

Kulüp ve oyuncu adları gerçek verilere dayanır. Mağazada yayından önce hak sahiplerinden izin alınması gerekir; ayrıntılar `YAYIN_HAKLARI_KONTROL.md` dosyasında. Üçüncü taraf kaynakların lisansları `ASSETS_LISANS.md` dosyasındadır.

Voleybol Yıldızı ekibi: Melik Talha Yakalı, Muhammet Ali Eroğlu, Aydın Özden
