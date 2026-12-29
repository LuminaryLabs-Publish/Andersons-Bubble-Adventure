# Bubbly Platformer · Sky Lagoon

## Campaign preview

Pick an unlocked island, collect three stars and reach the exit. On even-numbered courses land on the highlighted pads in order during openings. Jump again after winning to return to the map. Progress stays on this browser origin or in the installed app. A new platform starts a separate campaign.

Download the [Web and WebXR ZIP](builds/M10/Sky-Lagoon-Web-M10.zip), [Quest APK](builds/M10/Sky-Lagoon-Quest-M10.apk) or [PICO APK](builds/M10/Sky-Lagoon-PICO-M10.apk) with GitHub’s raw download button. Extract the ZIP and run `python3 -m http.server 8080` inside it. Open [localhost](http://localhost:8080). Use HTTPS for remote WebXR.

The ten routes are playable prototypes. The five guardians share a timed pad mechanic. Each course uses a common terrain pattern with its own heights, gaps, colors and encounters. Final creature models, motion sets, bespoke boss mechanics, audio and accessibility work remain open. See [test results and controls](docs/M10-device-validation.md), [timings](docs/M10-performance-report.md), [build hashes](docs/M10-builds.json), [content register](docs/M10-content-register.json) and [migration plan](docs/M10-core-migration.md).

Select with left or right and jump, or click an unlocked island. Press M or Escape for the map. Open `/?classic` for the original 3D route or `/2d.html` for the 2D game.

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

## Reproduce the campaign preview

After setup run the following in a Linux x64 checkout with Chromium, Python 3 and the pinned Engine dependencies. Set CHROMIUM to your browser executable. The XR flag runs a separate synthetic session test.

```sh
npm run build
node tools/web.js --live
python3 tests/browser.py --3d
python3 tests/browser.py --3d --map
python3 tests/browser.py --3d --xr
(cd dist && zip -q Sky-Lagoon-Web-M10.zip index.html 2d.html NOTICE.txt nexusengine-build-diagnostics.json)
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

The game owns its course, presentation and input mapping. NexusEngine owns tick state, jump buffering, platform motion, contact resolution, pickups, checkpoints and completion. Keep adapters here and the Engine pin read-only. Experiments and the retired Kits repository are historical sources only. Begin with the first line of the project spine. Each line is a separate JSON record. Update related records together and preserve one source.engine pin.


## 100-level factory campaign

The campaign now contains ten themed worlds with ten levels each. Fifty deterministic content factories produce typed scene, platform, mechanic, character, reward, level, VFX, audio, progression and polish descriptors. The level composer combines all 50 outputs into each course; the game consumes the generated route, actor encounters, collectibles, world palette and factory-generated scenery.

Use the arrow keys to navigate the 10×10 world map; press Space to enter the selected unlocked level. Existing version-1 saves remain valid for the original ten levels and are upgraded to version 2 as new progress is saved.

Factory and campaign documentation: [50 factories](docs/50-factories.md), [100-level campaign](docs/100-level-campaign.md).


## Native Quest 2 + Quest 3 build

The Android XR package is produced through Nexus Engine's Build domain (`n:build:target:android-xr`). The target resolves explicit Quest 2 and Quest 3 ARM64 device profiles and emits one APK whose Oculus manifest declares both supported devices. The game simulation, campaign, encounters and progression remain in the Engine-owned JavaScript runtime embedded in QuickJS; the native OpenXR host owns Android lifecycle, stereo swapchains, head/controller tracking, input adaptation and frame presentation.

Provision the pinned Android/OpenXR toolchain, then run:

```sh
bash tools/provision.sh
npm run android
```

Expected artifact: `dist/Andersons-Bubble-Adventure-Quest-2-3.apk`. Package integrity checks are separate from physical headset qualification. See [Quest 2 + Quest 3 XR build and acceptance](docs/quest-2-quest-3.md).
