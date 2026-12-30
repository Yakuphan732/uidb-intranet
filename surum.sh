#!/bin/sh
# Her yayından önce çalıştırın: dosya içeriğine göre sürüm yazar,
# tarayıcılar eski ve yeni dosyaları karıştıramaz.
cd "$(dirname "$0")" || exit 1
v=$(cat js/*.js css/*.css | sha256sum | cut -c1-10)
sed -i -E "s#(src|href)=\"((js|css)/[a-z]+\.(js|css))(\?v=[0-9a-f]+)?\"#\1=\"\2?v=$v\"#" index.html
echo "Sürüm: $v"
