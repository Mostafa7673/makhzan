#!/bin/bash
# Builds and signs makhzan.apk without Android Studio.
# TOOLS holds r8.jar and android-34.jar; KEYS holds makhzan.jks and makhzan.pass (never commit them).
set -euo pipefail
cd "$(dirname "$0")"
TOOLS=${TOOLS:?} KEYS=${KEYS:?} OUT=${OUT:-/tmp/apk/out} CODE=${CODE:-1}
rm -rf "$OUT" && mkdir -p "$OUT/gen" "$OUT/cls" "$OUT/dex" "$OUT/assets/www"
# The program itself goes inside the app, so it opens without internet from the first time.
(cd .. && cp index.html fb.js config.js qr.js scan.js paper.js words.js zxing_reader.wasm manifest.json icon.png items.csv "$OUT/assets/www/")
aapt2 compile --dir res -o "$OUT/res.zip"
aapt2 link -I "$TOOLS/android-34.jar" --manifest AndroidManifest.xml --java "$OUT/gen" --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$CODE" --version-name "$CODE.0" --auto-add-overlay -A "$OUT/assets" -o "$OUT/base.apk" "$OUT/res.zip"
find src "$OUT/gen" -name '*.java' > "$OUT/files"
javac -nowarn -encoding UTF-8 --release 11 -cp "$TOOLS/android-34.jar" -d "$OUT/cls" @"$OUT/files"
java -cp "$TOOLS/r8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib "$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")" --lib "$TOOLS/android-34.jar" --output "$OUT/dex" $(find "$OUT/cls" -name '*.class')
(cd "$OUT/dex" && zip -q -X "$OUT/base.apk" classes.dex)
zipalign -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYS/makhzan.jks" --ks-pass "file:$KEYS/makhzan.pass" --min-sdk-version 24 --out "$OUT/makhzan.apk" "$OUT/aligned.apk"
apksigner verify --min-sdk-version 24 --print-certs "$OUT/makhzan.apk" | head -2
