#!/bin/sh
# Oyuncunun ödev sayfasının kullandığı tahta ve 3D dosyalarını sunucu deposuna kopyalar (site/izle/v-SÜRÜM).
# Kullanım: araclar/izle-paketi.sh ../webfabrik-yonetim   (Uygulama sürümü değişince, sunucu paketinden önce çalıştır.)
set -e
cd "$(dirname "$0")/.."
hedef="${1:?sunucu deposunun yolu gerekli}/site/izle"; v=$(node -p "require('./app.config.json').versionName")
test -f "$hedef/odev.js" || { echo "$hedef içinde ödev sayfası yok" >&2; exit 1; }
rm -rf "$hedef"/v-*; mkdir -p "$hedef/v-$v/js" "$hedef/v-$v/lang" "$hedef/v-$v/css" "$hedef/v-$v/img"
for f in i18n core orders olcu show three beden figur view3d; do cp "www/js/$f.js" "$hedef/v-$v/js/"; done
cp www/lang/tr.js "$hedef/v-$v/lang/"; cp www/css/taktik.css "$hedef/v-$v/css/"; cp www/img/logo.png "$hedef/v-$v/img/"
printf "<?php return '%s';\n" "$v" > "$hedef/surum.php"
echo "$hedef/v-$v"
