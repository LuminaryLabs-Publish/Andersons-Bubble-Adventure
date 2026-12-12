#!/bin/sh
set -eu
python3 tests/browser.py
ffmpeg -loglevel error -y -framerate 30 -i .tmp/frames/%03d.jpg -frames:v 166 -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart .tmp/Sky-Lagoon.mp4
