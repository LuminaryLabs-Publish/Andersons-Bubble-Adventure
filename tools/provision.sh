#!/bin/bash
# Linux x64. Run only with SDK/NDK use authorized under the applicable licenses.
set -euo pipefail
mkdir -p .tmp/sdk/{build-tools,ndk,platforms}
getrepo(){
 if ! [ -d ".tmp/$1" ];then git clone --quiet --depth 1 --branch "$3" "https://github.com/$2.git" ".tmp/$1";fi
 test "$(git -C ".tmp/$1" rev-parse HEAD)" = "$4"
}
getrepo quickjs quickjs-ng/quickjs v0.15.0 433941b99fb3c5e7f98b7ebd78727972bcf467ee
getrepo openxr KhronosGroup/OpenXR-SDK-Source release-1.1.58 45df0ea7769e586de4a627ccded70ec9e3b4d4ac
cd .tmp/sdk
get(){
 if ! [ -f "$1" ];then curl --fail --location --retry 2 "${3:-https://dl.google.com/android/repository/$1}" -o "$1.part";mv "$1.part" "$1";fi
 echo "$2  $1" | sha256sum -c -
}
get android-ndk-r27c-linux.zip 59c2f6dc96743b5daf5d1626684640b20a6bd2b1d85b13156b90333741bad5cc
get build-tools_r35_linux.zip bd3a4966912eb8b30ed0d00b0cda6b6543b949d5ffe00bea54c04c81e1561d88
get platform-35_r02.zip 0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0
get loader.aar 7aca6ea1c717d55735e62e93bea6f1339e57b785f3c8f1ad11e84a4210526aa4 https://repo.maven.apache.org/maven2/org/khronos/openxr/openxr_loader_for_android/1.1.58/openxr_loader_for_android-1.1.58.aar
test -d android-ndk-r27c || unzip -q android-ndk-r27c-linux.zip
test -d android-15 || unzip -q build-tools_r35_linux.zip
test -d android-35 || unzip -q platform-35_r02.zip
test -d loader || unzip -q loader.aar -d loader
ln -sfn ../android-15 build-tools/35.0.0
ln -sfn ../android-35 platforms/android-35
ln -sfn ../android-ndk-r27c ndk/27.2.12479018
