#!/usr/bin/env bash
# src/ altındaki parçaları tek dosyalık index.html'e birleştirir.
set -e
cd "$(dirname "$0")"
# JS dosyaları bu sırayla birleştirilir (.claude/testharness.js de bu satırı okur)
JS_FILES="data gercek kadro core audio ui models3d hareket3d salon3d arena3d shotlogic moments3d ogretici minigames match screens activities look season"
{
cat <<'EOF'
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="theme-color" content="#0b1f3a">
<title>Voleybol Yıldızı – Türkiye Kariyeri</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 108 108'%3E %3Cdefs%3E %3ClinearGradient id='bg' x1='0' y1='0' x2='1' y2='1'%3E %3Cstop offset='0' stop-color='%2317407A'/%3E %3Cstop offset='1' stop-color='%23081830'/%3E %3C/linearGradient%3E %3CradialGradient id='glow' cx='0.5' cy='0.5' r='0.5'%3E %3Cstop offset='0' stop-color='%23FF8A2B' stop-opacity='.35'/%3E %3Cstop offset='1' stop-color='%23FF8A2B' stop-opacity='0'/%3E %3C/radialGradient%3E %3CclipPath id='ball'%3E%3Ccircle cx='56' cy='55' r='19'/%3E%3C/clipPath%3E %3C/defs%3E %3Crect width='108' height='108' fill='url(%23bg)'/%3E %3Ccircle cx='56' cy='55' r='30' fill='url(%23glow)'/%3E %3Cg stroke='%23FF7A1A' stroke-linecap='round' fill='none'%3E %3Cpath d='M27 66 L37 62' stroke-width='3.2'/%3E %3Cpath d='M24 74 L36 69' stroke-width='3.2' opacity='.75'/%3E %3Cpath d='M30 81 L39 76' stroke-width='3.2' opacity='.5'/%3E %3C/g%3E %3Ccircle cx='56' cy='55' r='19' fill='%23FFFFFF'/%3E %3Cg clip-path='url(%23ball)'%3E %3Cg transform='translate(56 55) rotate(0)'%3E%3Cpath d='M0 0 C9 -3 15 -11 14 -22' stroke='%230B1F3A' stroke-width='10.5' fill='none' stroke-linecap='round'/%3E%3Cpath d='M0 0 C9 -3 15 -11 14 -22' stroke='%23FF7A1A' stroke-width='7.4' fill='none' stroke-linecap='round'/%3E%3C/g%3E %3Cg transform='translate(56 55) rotate(120)'%3E%3Cpath d='M0 0 C9 -3 15 -11 14 -22' stroke='%230B1F3A' stroke-width='10.5' fill='none' stroke-linecap='round'/%3E%3Cpath d='M0 0 C9 -3 15 -11 14 -22' stroke='%23FFC933' stroke-width='7.4' fill='none' stroke-linecap='round'/%3E%3C/g%3E %3Cg transform='translate(56 55) rotate(240)'%3E%3Cpath d='M0 0 C9 -3 15 -11 14 -22' stroke='%230B1F3A' stroke-width='10.5' fill='none' stroke-linecap='round'/%3E%3Cpath d='M0 0 C9 -3 15 -11 14 -22' stroke='%23FFFFFF' stroke-width='7.4' fill='none' stroke-linecap='round'/%3E%3C/g%3E %3C/g%3E %3Ccircle cx='56' cy='55' r='19' fill='none' stroke='%230B1F3A' stroke-width='2'/%3E %3Cpath d='M77 31 L78.6 35.4 L83 37 L78.6 38.6 L77 43 L75.4 38.6 L71 37 L75.4 35.4 Z' fill='%23FFC933'/%3E %3C/svg%3E ">
<style>
EOF
cat vendor/fonts.css
cat src/style.css
echo "</style>"
echo "</head>"
echo "<body>"
echo '<div id="app"></div>'
echo "<script>"
cat vendor/three.min.js
echo
echo "</script>"
echo "<script>"
# FAZ 14: sürüm bilgisi Android versionName'den alınır; oyunda menünün altında ve Ayarlar'da görünür
VER=$(grep -o "versionName '[^']*'" android/app/build.gradle | cut -d"'" -f2)
echo "const BUILD_INFO={ver:\"${VER:-?}\",built:\"$(date -u +%Y-%m-%dT%H:%MZ)\"};"
for f in $JS_FILES; do
  echo "/* ===== src/$f.js ===== */"
  cat "src/$f.js"
done
echo "applyRM();menu();"
echo "</script>"
echo "</body>"
echo "</html>"
} > index.html
echo "index.html oluşturuldu ($(wc -c < index.html) bayt)"
