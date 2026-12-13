#!/bin/bash
set -eu
mkdir -p .tmp/linux
node tools/digest.js
for f in quickjs libregexp libunicode dtoa; do
 if [ ! -e ".tmp/linux/$f.o" ];then gcc -O2 -D_GNU_SOURCE -c ".tmp/quickjs/$f.c" -o ".tmp/linux/$f.o" & fi
done
wait
g++ -O2 -std=c++17 -I.tmp/quickjs tests/worker.cpp .tmp/linux/*.o -lm -ldl -lpthread -o .tmp/linux/worker
.tmp/linux/worker
