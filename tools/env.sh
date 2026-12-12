export ANDROID_SDK_ROOT="$PWD/.tmp/sdk"
export ANDROID_NDK_HOME="$ANDROID_SDK_ROOT/android-ndk-r27c"
export PYTHONPATH="$ANDROID_SDK_ROOT/py:${PYTHONPATH:-}"
if [ -x "$ANDROID_SDK_ROOT/java/bin/javac" ];then export JAVA_HOME="$ANDROID_SDK_ROOT/java";fi
export PATH="$ANDROID_SDK_ROOT/java/bin:$ANDROID_SDK_ROOT/py/bin:$ANDROID_SDK_ROOT/rustc-dir/bin:$ANDROID_SDK_ROOT/cargo-dir/bin:$ANDROID_SDK_ROOT/gradle-8.10.2/bin:$ANDROID_SDK_ROOT/android-15:$PATH"
