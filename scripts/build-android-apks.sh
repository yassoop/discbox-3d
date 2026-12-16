#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="/home/yassir/Projects/xbox-disc-player"
OUT_DIR="${1:-/run/media/yassir/FBDB-1C14/X360-Disc-Player-Android}"
USB_CACHE="/run/media/yassir/FBDB-1C14/.android-build-cache"
TOOL_DIR="/tmp/android-toolchain"
JDK_DIR="$TOOL_DIR/jdk17"
SDK_DIR="$TOOL_DIR/sdk"
WORK_DIR="$TOOL_DIR/build-work"
KEYSTORE="$PROJECT_ROOT/android-native/x360-release.jks"

mkdir -p "$TOOL_DIR" "$SDK_DIR" "$WORK_DIR" "$OUT_DIR" "$USB_CACHE"

echo "=== 1. Generating Android Icons & TV Banner ==="
python3 "$PROJECT_ROOT/scripts/generate-android-icons.py"

echo "=== 2. Preparing Portable JDK 17 (cached on USB for 10s future rebuilds) ==="
JDK_CACHE_TAR="$USB_CACHE/temurin17.tar.gz"
if [ ! -x "$JDK_DIR/bin/javac" ]; then
  if [ ! -f "$JDK_CACHE_TAR" ]; then
    JDK_URL="https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse"
    echo "Downloading Temurin JDK 17 to USB cache..."
    curl -fSL --retry 3 -o "$JDK_CACHE_TAR.tmp" "$JDK_URL"
    mv "$JDK_CACHE_TAR.tmp" "$JDK_CACHE_TAR"
  else
    echo "Using cached Temurin JDK 17 from USB!"
  fi
  mkdir -p "$JDK_DIR"
  tar -xzf "$JDK_CACHE_TAR" -C "$JDK_DIR" --strip-components=1
fi
export JAVA_HOME="$JDK_DIR"
export PATH="$JAVA_HOME/bin:$PATH"
javac -version

echo "=== 3. Preparing Android API 34 SDK + Build Tools 34.0.0 (cached on USB) ==="
SDK_CACHE_TAR="$USB_CACHE/android-sdk-api34.tar.gz"
if [ ! -f "$SDK_DIR/platforms/android-34/android.jar" ] || [ ! -x "$SDK_DIR/build-tools/34.0.0/aapt2" ]; then
  if [ -f "$SDK_CACHE_TAR" ]; then
    echo "Unpacking cached Android API 34 SDK from USB..."
    tar -xzf "$SDK_CACHE_TAR" -C "$SDK_DIR"
  else
    CMD_CACHE_ZIP="$USB_CACHE/cmdline-tools.zip"
    if [ ! -f "$CMD_CACHE_ZIP" ]; then
      CMD_URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
      echo "Downloading Android cmdline-tools to USB cache..."
      curl -fSL --retry 3 -o "$CMD_CACHE_ZIP.tmp" "$CMD_URL"
      mv "$CMD_CACHE_ZIP.tmp" "$CMD_CACHE_ZIP"
    fi
    rm -rf "$SDK_DIR/cmdline-tools"
    mkdir -p "$SDK_DIR/cmdline-tools"
    unzip -q "$CMD_CACHE_ZIP" -d "$SDK_DIR/cmdline-tools"
    mv "$SDK_DIR/cmdline-tools/cmdline-tools" "$SDK_DIR/cmdline-tools/latest"

    export ANDROID_HOME="$SDK_DIR"
    export ANDROID_SDK_ROOT="$SDK_DIR"
    echo "Installing Android Platform 34 & Build Tools 34.0.0..."
    yes | "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$SDK_DIR" --licenses >/dev/null 2>&1 || true
    "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$SDK_DIR" "platforms;android-34" "build-tools;34.0.0"

    echo "Saving minimal API 34 SDK archive to USB cache for instant future rebuilds..."
    tar -czf "$SDK_CACHE_TAR.tmp" -C "$SDK_DIR" platforms/android-34 build-tools/34.0.0
    mv "$SDK_CACHE_TAR.tmp" "$SDK_CACHE_TAR"
  fi
fi

ANDROID_JAR="$SDK_DIR/platforms/android-34/android.jar"
AAPT2="$SDK_DIR/build-tools/34.0.0/aapt2"
D8="$SDK_DIR/build-tools/34.0.0/d8"
ZIPALIGN="$SDK_DIR/build-tools/34.0.0/zipalign"
APKSIGNER="$SDK_DIR/build-tools/34.0.0/apksigner"

echo "=== 4. Preparing Signing Keystore ==="
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storetype PKCS12 \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -alias x360disc \
    -storepass x360discpass \
    -keypass x360discpass \
    -dname "CN=X360 Disc Player, OU=Mobile, O=Yassir, L=Local, ST=Local, C=MA" >/dev/null 2>&1
fi

build_variant() {
  local VARIANT="$1"
  local IS_TV_BOOL="$2"
  local MANIFEST="$3"
  local PKG_OVERRIDE="$4"
  local APK_NAME="$5"

  echo "=== 5. Building Variant: $VARIANT ($APK_NAME) ==="
  local VDIR="$WORK_DIR/$VARIANT"
  rm -rf "$VDIR"
  mkdir -p "$VDIR/res/values" "$VDIR/compiled-res" "$VDIR/gen" "$VDIR/classes" "$VDIR/dex" "$VDIR/assets/www"

  cp -r "$PROJECT_ROOT/android-native/res/"* "$VDIR/res/"
  cat > "$VDIR/res/values/bools.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <bool name="is_tv_build">$IS_TV_BOOL</bool>
</resources>
EOF

  cp -r "$PROJECT_ROOT/dist/"* "$VDIR/assets/www/"

  "$AAPT2" compile --dir "$VDIR/res" -o "$VDIR/compiled-res/res.zip"

  local LINK_ARGS=(
    link
    -I "$ANDROID_JAR"
    --manifest "$MANIFEST"
    --java "$VDIR/gen"
    -A "$VDIR/assets"
    -o "$VDIR/unaligned.apk"
    "$VDIR/compiled-res/res.zip"
  )
  if [ -n "$PKG_OVERRIDE" ]; then
    LINK_ARGS+=(--rename-manifest-package "$PKG_OVERRIDE")
  fi
  "$AAPT2" "${LINK_ARGS[@]}"

  javac --release 11 \
    -classpath "$ANDROID_JAR" \
    -d "$VDIR/classes" \
    "$VDIR/gen/com/yassir/x360discplayer/R.java" \
    "$PROJECT_ROOT/android-native/src/com/yassir/x360discplayer/LocalMediaServer.java" \
    "$PROJECT_ROOT/android-native/src/com/yassir/x360discplayer/MainActivity.java"

  "$D8" --min-api 24 --lib "$ANDROID_JAR" --output "$VDIR/dex" \
    $(find "$VDIR/classes" -name '*.class')

  (cd "$VDIR/dex" && zip -q "$VDIR/unaligned.apk" classes.dex)

  "$ZIPALIGN" -f -p 4 "$VDIR/unaligned.apk" "$VDIR/aligned.apk"
  "$APKSIGNER" sign \
    --ks "$KEYSTORE" \
    --ks-key-alias x360disc \
    --ks-pass pass:x360discpass \
    --key-pass pass:x360discpass \
    --out "$OUT_DIR/$APK_NAME" \
    "$VDIR/aligned.apk"

  echo "Verifying $APK_NAME..."
  "$APKSIGNER" verify --print-certs "$OUT_DIR/$APK_NAME"
  ls -lh "$OUT_DIR/$APK_NAME"
}

build_variant "phone" "false" \
  "$PROJECT_ROOT/android-native/AndroidManifest.phone.xml" \
  "" \
  "X360-Disc-Player-Phone.apk"

build_variant "tv" "true" \
  "$PROJECT_ROOT/android-native/AndroidManifest.tv.xml" \
  "com.yassir.x360discplayer.tv" \
  "X360-Disc-Player-AndroidTV.apk"

echo "=== Cleaning up /tmp/android-toolchain ==="
rm -rf "$TOOL_DIR"
echo "ALL DONE! Smooth Mobile & TV APKs saved in: $OUT_DIR"
