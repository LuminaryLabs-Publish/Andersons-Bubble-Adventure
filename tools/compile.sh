#!/bin/bash
set -eu
SDK=$PWD/.tmp/sdk
NDK=$SDK/android-ndk-r27c
BIN=$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin
QJS=${QJS_SRC:-$PWD/.tmp/quickjs}
GLUE=$NDK/sources/android/native_app_glue
OBJ=$PWD/.tmp/obj
mkdir -p "$OBJ"
node tools/digest.js
cc="$BIN/aarch64-linux-android29-clang"
test -x "$BIN/clang" || { echo "Missing Android NDK r27c" >&2; exit 1; }
for file in quickjs libregexp libunicode dtoa;do
 if [ ! -e "$OBJ/$file.o" ] || [ "$QJS/$file.c" -nt "$OBJ/$file.o" ];then
 "$cc" -O3 -fPIC -ffunction-sections -fdata-sections -c "$QJS/$file.c" -o "$OBJ/$file.o" &
 fi
done
wait
"$cc" -fPIC -O2 -c "$GLUE/android_native_app_glue.c" -o "$OBJ/glue.o"
if [ "${1:-}" = prepare ];then exit;fi
"$BIN/aarch64-linux-android29-clang++" -std=c++17 -fPIC -O3 -shared -static-libstdc++ -I"$GLUE" -I"$QJS" -I"$SDK/loader/prefab/modules/headers/include" -I.tmp/openxr/src/common hosts/android/host.cpp "$OBJ"/{glue,quickjs,libregexp,libunicode,dtoa}.o -L"$SDK/loader/jni/arm64-v8a" -lopenxr_loader -llog -landroid -laaudio -lEGL -lGLESv3 -lm -Wl,--no-undefined,--gc-sections,-z,max-page-size=16384,-soname,liblagoon.so -o "$OBJ/liblagoon.so"
"$BIN/llvm-strip" "$OBJ/liblagoon.so"
