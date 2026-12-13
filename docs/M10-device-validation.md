# Campaign test record

| Surface | Evidence | Open |
|---|---|---|
| Node | 11 tests passed. Ten complete routes, 30 stars, five pad trials, save reloads, 50 actor IDs and phase cycles | Human difficulty and encounter readability |
| Chromium | WebGL map, selection, jump, return and re-entry passed | Full browser campaign and frame pacing |
| Synthetic WebXR | Classic stereo session, hidden state, pose loss, held input, exit and re-entry passed | Physical WebXR and campaign comfort |
| Android packaging | Both APKs passed signature, ZIP integrity and 16 KiB zipalign checks | Installation, loader, graphics, audio and OS lifecycle |
| APK JavaScript | Identical bundled game code. V8 replay passed ten courses in sequence with 30 stars and zero falls | QuickJS on device and native save I/O |
| Linux QuickJS | Three successful classic runs | Performance gate open |

## Repeat the packaged replay

After setup, use the two trusted preview builds in this repository. The harness runs the extracted program in the local Node process with host hashing and text encoding. Never run it on untrusted downloads.

```sh
mkdir -p .tmp
LAGOON_TRACE=.tmp/routes.json npm test
node tools/check-payload.js .tmp/routes.json builds/M10/*.apk
```

## Hardware acceptance

Quest and PICO are both pending. Use the matching package below for the connected headset. The campaign uses a separate application ID and fresh test certificate so M02 can stay installed. Preserve this signing identity for in-place updates. See [manifest](M10-builds.json).

```sh
adb install -r builds/M10/Sky-Lagoon-Quest-M10.apk
adb install -r builds/M10/Sky-Lagoon-PICO-M10.apk
```

1. Record device, firmware, runtime, browser if applicable, refresh rate, SHA-256 and cold start. Confirm a world-locked stereo board with correct depth while leaning and turning.
2. Move horizontally with either stick. Left vertical adjusts height. Click left stick to recenter, right to return to map. Both clicks together start the automated classic probe.
3. Select with jump or aim and B/Y. Test A/X, grip and trigger separately. Hold through landing, then release and press again. Expect one jump per combined press. Aim with the controller while looking away. Check one burst per pointer click and no gaze fallback.
4. Lose tracking, suspend, resume and reconnect. Check for phantom actions or time jumps. Verify both eyes show the same encounter state. Check sound timing and volume.
5. Fall after a checkpoint, retry, clear each guardian, relaunch between stages and verify locks and progress. Verify the final rainbow and replay earlier courses. Repeat with a clean profile.
6. Attach device logs, timing traces and observed failures per build to the spine. Keep device results separate. Run the [performance checks](M10-performance-report.md) before acceptance.
