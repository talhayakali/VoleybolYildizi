# Kullanılan hazır varlıklar ve lisansları
Oyuncu modelleri bu proje için Blender'da betikle üretilir (`tools/blender/oyuncu.py` → `src/models3d.js`). Salon ekipmanı, plaj eşyaları ve seyirciler de aynı yolla üretilir (`tools/blender/salon.py` → `src/salon3d.js`); `tanitim/` görselleri bu modellerle çizilir. Top, ağ ipi, dokular (zemin, duvar, LED panolar) ve sesler **kodla, prosedürel olarak** üretilir; dışarıdan alınmış model/ses dosyası yoktur.
Kulüp ve sponsor adlarının tamamı kurgusaldır.

| Varlık | Kaynak | Lisans | Nerede |
|---|---|---|---|
| three.js r187 (yalnızca kullanılan sınıflar, esbuild ile paketlenmiş) | https://threejs.org – npm `three` | MIT © 2010-2025 three.js authors | `vendor/three.min.js` → `index.html` içine gömülü |
| Barlow (500, 700) | npm `@fontsource/barlow` – The Barlow Project Authors | SIL Open Font License 1.1 | `vendor/fonts.css` (base64) → `index.html` |
| Barlow Condensed (600, 800, 800 italik) | npm `@fontsource/barlow-condensed` – The Barlow Project Authors | SIL Open Font License 1.1 | `vendor/fonts.css` (base64) → `index.html` |

Yeniden üretmek için: `npm install` → `node vendor/build-vendor.mjs` ve `node vendor/build-fonts.mjs`.

### MIT Lisansı (three.js)
Copyright © 2010-2025 three.js authors. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.

### SIL Open Font License 1.1 (Barlow)
Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow). This Font Software is licensed under the SIL Open Font License, Version 1.1 (https://openfontlicense.org). Fontlar ayrı olarak satılamaz; oyun içinde gömülü kullanım serbesttir.
