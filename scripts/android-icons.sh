#!/usr/bin/env bash
# Génère les icônes Android (mipmap-*) à partir de assets/logo.svg.
# Prérequis : rsvg-convert (librsvg) et ImageMagick (convert).
set -euo pipefail
cd "$(dirname "$0")/.."
RES=android/app/src/main/res
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# Avant-plan de l'icône adaptative : la croche seule, dans la zone sûre (~61 % du centre)
sed -e 's/viewBox="0 0 120 120" width="120" height="120"/viewBox="-20 -18 160 160" width="160" height="160"/' \
    -e '/<rect width="120" height="120"/d' assets/logo.svg > "$TMP/fg.svg"

declare -A LEGACY=([mdpi]=48 [hdpi]=72 [xhdpi]=96 [xxhdpi]=144 [xxxhdpi]=192)
declare -A FG=([mdpi]=108 [hdpi]=162 [xhdpi]=216 [xxhdpi]=324 [xxxhdpi]=432)
for d in "${!LEGACY[@]}"; do
  s=${LEGACY[$d]}
  rsvg-convert -w "$s" -h "$s" assets/logo.svg -o "$RES/mipmap-$d/ic_launcher.png"
  # version ronde : même dessin découpé en disque
  convert "$RES/mipmap-$d/ic_launcher.png" \( -size "${s}x${s}" xc:none -fill white -draw "circle $((s/2)),$((s/2)) $((s/2)),0" \) \
    -compose DstIn -composite "$RES/mipmap-$d/ic_launcher_round.png"
  rsvg-convert -w "${FG[$d]}" -h "${FG[$d]}" "$TMP/fg.svg" -o "$RES/mipmap-$d/ic_launcher_foreground.png"
done
echo "Icônes générées dans $RES/mipmap-*"

# Écrans de démarrage : fond jaune, croche au centre (40 % du plus petit côté)
for f in "$RES"/drawable*/splash.png; do
  read -r w h < <(identify -format '%w %h\n' "$f")
  m=$(( (w < h ? w : h) * 2 / 5 ))
  rsvg-convert -w "$m" -h "$m" "$TMP/fg.svg" -o "$TMP/splash-fg.png"
  convert -size "${w}x${h}" xc:'#FFD23F' "$TMP/splash-fg.png" -gravity center -composite "$f"
done
echo "Écrans de démarrage générés"
