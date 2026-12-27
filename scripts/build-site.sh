#!/usr/bin/env bash
# Build the static public site into _site/ with content-fingerprinted CSS/JS
# so GitHub Pages can never mix a cached stylesheet with newer HTML.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/site"
OUT="$ROOT/_site"

rm -rf "$OUT"
mkdir -p "$OUT"
cp -R "$SRC/." "$OUT/"

fingerprint() {
  local rel="$1"
  local dir base stem ext hash hashed
  dir="$(dirname "$rel")"
  base="$(basename "$rel")"
  stem="${base%.*}"
  ext=".${base##*.}"
  hash="$(shasum -a 256 "$OUT/$rel" | awk '{print substr($1,1,10)}')"
  if [[ "$dir" == "." ]]; then
    hashed="${stem}.${hash}${ext}"
  else
    hashed="${dir}/${stem}.${hash}${ext}"
  fi
  mv "$OUT/$rel" "$OUT/$hashed"
  find "$OUT" \( -name '*.html' -o -name '*.webmanifest' \) -print0 | xargs -0 perl -pi -e "s{\Q${rel}\E}{${hashed}}g"
  printf '%s -> %s\n' "$rel" "$hashed"
}

fingerprint "styles.css"
fingerprint "app.js"
fingerprint "assets/favicon.svg"
fingerprint "assets/apple-touch-icon.png"
fingerprint "favicon.ico"
if [[ -f "$OUT/assets/og-image.png" ]]; then
  fingerprint "assets/og-image.png"
fi

# Sanity: no un-fingerprinted local asset references left in HTML.
if grep -R -n -E '(href|src)="(styles|app)\.(css|js)"' "$OUT" --include='*.html'; then
  echo "ERROR: un-fingerprinted asset reference found" >&2
  exit 1
fi

echo "Built $OUT"
