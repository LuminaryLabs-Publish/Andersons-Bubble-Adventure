#!/bin/sh
set -eu
# Materialize historical native sources outside the application and build graph.
rev=b05957890f514356d2ce42e2510bbba6f424e3c9
repo=${1:-.tmp/experiments}
if [ ! -d "$repo/.git" ]; then
 git clone --no-checkout --single-branch https://github.com/LuminaryLabs-Dev/NexusEngine-Experiments.git "$repo"
fi
mkdir -p .tmp/history
git -C "$repo" archive "$rev" native/spatial-authoring-openxr-apk experiments/vr-platformer-board experiments/_kits/vr-platformer-board | tar -x -C .tmp/history
git -C "$repo" show 80bc12be:native/spatial-authoring-openxr-apk/app/src/main/cpp/vr_platformer_board_openxr.cpp >.tmp/history/original.cpp
git -C "$repo" show 51d6cf50:experiments/vr-platformer-board/index.html >.tmp/history/original.html
