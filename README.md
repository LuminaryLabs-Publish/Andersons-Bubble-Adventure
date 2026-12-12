# Bubbly Platformer · Sky Lagoon

M02 opens in 3D. Movement stays on the original platforming plane. See the [device test guide](docs/M02-Test.md), [build manifest](docs/M02-builds.json) and [migration proposal](docs/M02-core-migration.md). Native builds are diagnostic. Physical acceptance remains open.

Guide Pip across six islands. Collect the three golden stars, touch the flag and enter the ring before four minutes expire. The orange shuttle carries you between the flag and the final star. Falling returns you to the latest checkpoint with your stars. You can go back for missed stars.

Use **A/D** or **←/→** to move, **Space**, **W** or **↑** to jump, **P** to pause and **R** to restart. Click to make bubbles. Touch controls appear on coarse pointers. Drag to orbit, scroll to zoom and press C to restore the camera. Use Enter VR on a compatible secure origin.

## M02 downloads

Download the [Web and WebXR ZIP](builds/M02/Sky-Lagoon-Web-M02.zip), [Quest APK](builds/M02/Sky-Lagoon-Quest-M02.apk) or [PICO APK](builds/M02/Sky-Lagoon-PICO-M02.apk). Use the raw download button on GitHub. The APKs are signed diagnostic builds for headset testing.

## Build and play

Use Node 24, npm, Git with read access to LuminaryLabs-Dev/NexusEngine and Python 3. From the repository root run

```sh
npm ci
npm run setup
(cd node_modules/nexusengine && npm ci --ignore-scripts --no-audit --no-fund)
npm test
npm start
```

Open [localhost:8080](http://localhost:8080). The setup command fetches the exact engine commit recorded in [.agent/spine.jsonl](.agent/spine.jsonl) and links it into node_modules. After changing that pin repeat the clean install. The engine branch is under active development and its package version alone does not identify this build.

`npm run build` produces a self-contained dist/index.html and a DOM-free dist/simulation.js for host testing. Keep dist/2d.html beside the entry page for the M01 fallback. Keep the game and its bundled dependencies private.

## Reproduce M02

After setup run the following in a Linux x64 checkout with Chromium, Python 3 and the pinned Engine dependencies. Set CHROMIUM to your browser executable. The XR flag runs a separate synthetic session test.

```sh
npm run build
node tools/web.js --live
python3 tests/browser.py --3d
python3 tests/browser.py --3d --xr
(cd dist && zip -q Sky-Lagoon-Web-M02.zip index.html 2d.html NOTICE.txt nexusengine-build-diagnostics.json)
```

For native builds supply Git, curl, zip, unzip, GCC/G++, JDK 21, Gradle 8.10.2, CMake, Ninja, Cargo and rustc on PATH. Use the Android components under the applicable licenses. The provisioning script checks SDK archive hashes and Git revisions. It uses .tmp for the SDK, NDK, OpenXR loader, QuickJS and build intermediates.

```sh
bash tools/provision.sh
source tools/env.sh
node node_modules/nexusengine/bin/nexusengine.mjs toolchain inspect android --json
npm run android
bash tools/worker.sh
```

APKs go to dist. Save the verification results from .tmp/proof.json. A new workspace generates a new private test key. Use LAGOON_KEYSTORE and LAGOON_PASSWORD for a controlled existing test identity. Never commit signing material. Fresh signatures change APK hashes. The worker test runs the native bridge on Linux without Android or a headset.

## Reproduce M01

- Run `node tools/profile.js` for idle snapshot growth and simulation timings.
- Run `CHROMIUM=/path/to/chromium sh tools/record.sh` with Python 3 and FFmpeg installed. The local test substitutes a controlled animation clock, sends keyboard and pointer events and records alternate canvas frames at 30 fps. Output is .tmp/Sky-Lagoon.mp4. Use ISOLATED_SANDBOX=1 only inside a disposable sandbox where Chromium cannot start with nested isolation.
- Optional historical comparison requires Experiments read access. Run `sh tools/recover.sh` then `python3 tools/reference.py` before recording. The test also renders .tmp/legacy.png from the old browser drawing routine with a static layout fixture. The recovered Android project stays under .tmp/history and never enters the game build.
- See [XR integration](hosts/openxr/README.md) and [evidence](docs/M01.md).

## Ownership

The game owns its course, presentation and input mapping. NexusEngine owns tick state, jump buffering, platform motion, contact resolution, pickups, checkpoints and completion. During M02 keep adapters here and the Engine pin read-only. Experiments and the retired Kits repository are historical sources only. Begin with the first line of the project spine. Each line is a separate JSON record. Update related records together and preserve one source.engine pin.
