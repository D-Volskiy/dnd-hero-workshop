#!/bin/bash
# android/build.sh [--new-key] -> android/build/hero-workshop-<version>.apk, signed. Run android/setup.sh once before.
# --new-key makes the signing key. Only for the very first build: an apk signed with another key does not install over the old one.
set -euo pipefail
cd "$(dirname "$0")"
export JAVA_HOME="$PWD/.tools/jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PWD/.tools/sdk/build-tools/34.0.0:$PATH"
JAR=.tools/sdk/platforms/android-34/android.jar KEY=.keys/release.keystore PASS=.keys/password
[ -f "$JAR" ] || { echo "No Android SDK, run android/setup.sh"; exit 1; }
if [ "${1:-}" = --new-key ]; then
  [ ! -e "$KEY" ] || { echo "$KEY already exists"; exit 1; }
  (umask 077; mkdir -p .keys; openssl rand -hex 24 > "$PASS"
  keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -storepass:file "$PASS" -alias release -keyalg RSA -keysize 4096 -validity 20000 -dname "CN=Hero Workshop")
fi
[ -f "$KEY" ] || { echo "No signing key in android/.keys. Restore it from the backup"; exit 1; }
VERSION=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
OUT=build/hero-workshop-$VERSION.apk

rm -rf build; mkdir -p build/{assets,gen,classes,dex}
node ../build.js
node -e '
const fs = require("fs"), h = fs.readFileSync("../index.html", "utf8"), k = "<meta charset=\"utf-8\">";
if (!h.includes(k)) throw Error("no place for shim.js in index.html");
fs.writeFileSync("build/assets/index.html", h.replace(k, () => k + "\n<script>\n" + fs.readFileSync("shim.js", "utf8") + "</script>"));'
aapt2 compile --dir res -o build/res.zip
aapt2 link -I "$JAR" --manifest AndroidManifest.xml -A build/assets --java build/gen -o build/raw.apk build/res.zip
javac --release 11 -Xlint:-options -cp "$JAR" -d build/classes $(find src build/gen -name '*.java')
d8 --release --min-api 26 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
zip -qj build/raw.apk build/dex/classes.dex
zipalign -p 4 build/raw.apk "$OUT"
apksigner sign --ks "$KEY" --ks-pass "file:$PASS" --v4-signing-enabled false "$OUT"
apksigner verify "$OUT"
echo "android/$OUT, version $VERSION"
