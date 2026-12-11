#!/bin/zsh
# Usage: build_resume.sh path/to/resume.tex [output-name]
# Compiles with Tectonic, saves <dir>/versions/<name>_<timestamp>.pdf,
# and removes older PDFs in versions/ so only the latest remains.
set -e
TEX="${1:?usage: build_resume.sh path/to/resume.tex [output-name]}"
NAME="${2:-Resume}"
DIR="${TEX:A:h}"
command -v tectonic >/dev/null || { echo "tectonic not found: brew install tectonic"; exit 1; }
mkdir -p "$DIR/versions"
BUILD=$(mktemp -d)
tectonic -X compile "$TEX" --outdir "$BUILD"
OUT="$DIR/versions/${NAME}_$(date +%Y-%m-%d_%H%M%S).pdf"
cp "$BUILD/${TEX:t:r}.pdf" "$OUT"
rm -rf "$BUILD"
for f in "$DIR"/versions/${NAME}_*.pdf; do
  [[ "$f" != "$OUT" ]] && rm -f "$f"
done
echo "Saved $OUT"
