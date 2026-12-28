#!/usr/bin/env bash
# Installs a project-local Android build toolchain into android/.tools (macOS arm64).
# Safe to re-run: installed parts are skipped.
# Running it accepts the Android SDK licences.
set -euo pipefail

TOOLS="$(cd "$(dirname "$0")" && pwd)/.tools"
DL="$TOOLS/downloads"
JDK="$TOOLS/jdk"
SDK="$TOOLS/sdk"
CLT="$SDK/cmdline-tools/latest"

# Temurin 17.0.21.1+2
JDK_URL="https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_aarch64_mac_hotspot_17.0.21.1_2.tar.gz"
JDK_SHA256="2a88ccb044a8fb00957be93245da6357c11b55717511509d147cbcc5d93b2109"
# Command line tools 19.0: the last releases wrap an unpinned, self-downloading "Android CLI".
# SHA-1 is what Google's repository2-3.xml publishes.
CLT_URL="https://dl.google.com/android/repository/commandlinetools-mac-13114758_latest.zip"
CLT_SHA1="c3e06a1959762e89167d1cbaa988605f6f7c1d24"

[ "$(uname -s)-$(uname -m)" = "Darwin-arm64" ] || { echo "macOS arm64 only" >&2; exit 1; }
mkdir -p "$DL" "$SDK" "$TOOLS/user-home"

# fetch URL FILE ALGORITHM CHECKSUM
fetch() {
  curl --retry 5 --retry-all-errors -fL -sS -o "$2" "$1"
  echo "$4  $2" | shasum -a "$3" -c -
}

jdk_pid="" clt_pid=""
if [ ! -x "$JDK/Contents/Home/bin/javac" ]; then
  fetch "$JDK_URL" "$DL/jdk.tar.gz" 256 "$JDK_SHA256" & jdk_pid=$!
fi
if [ ! -x "$CLT/bin/sdkmanager" ]; then
  fetch "$CLT_URL" "$DL/clt.zip" 1 "$CLT_SHA1" & clt_pid=$!
fi
[ -z "$jdk_pid" ] || wait "$jdk_pid"
[ -z "$clt_pid" ] || wait "$clt_pid"

if [ -n "$jdk_pid" ]; then
  rm -rf "$JDK" && mkdir -p "$JDK"
  tar -xzf "$DL/jdk.tar.gz" -C "$JDK" --strip-components=1
fi
if [ -n "$clt_pid" ]; then
  rm -rf "$CLT" "$DL/clt" && mkdir -p "$DL/clt" "$(dirname "$CLT")"
  unzip -q "$DL/clt.zip" -d "$DL/clt"
  mv "$DL/clt/cmdline-tools" "$CLT"
fi
rm -rf "$DL"

# Keep everything the SDK tools write inside .tools
export JAVA_HOME="$JDK/Contents/Home"
export ANDROID_HOME="$SDK"
export ANDROID_USER_HOME="$TOOLS/user-home"
export JAVA_TOOL_OPTIONS="-Duser.home=\"$TOOLS/user-home\""

if [ ! -f "$SDK/platforms/android-34/android.jar" ] || [ ! -x "$SDK/build-tools/34.0.0/aapt2" ]; then
  # `yes` dies of SIGPIPE, so pipefail is off for these pipelines
  set +o pipefail
  yes | "$CLT/bin/sdkmanager" --sdk_root="$SDK" --licenses >/dev/null
  yes | "$CLT/bin/sdkmanager" --sdk_root="$SDK" "platforms;android-34" "build-tools;34.0.0"
  set -o pipefail
fi

echo "Android toolchain ready in $TOOLS"
