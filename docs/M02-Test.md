# Sky Lagoon • M02 test guide

Use the three files named in [M02-builds.json](M02-builds.json). Compare SHA-256 before installing. These private ARM64 APKs contain the game and a diagnostic replay. Neither has been launched on hardware. Desktop QuickJS exceeded the simulation budget. Watch for delayed controls and slow motion even if head tracking looks smooth.

## Play in a browser

Extract the web ZIP. Open index.html for WebGL 2 or 2d.html for M01. For local HTTP run `python3 -m http.server 8080 --bind 127.0.0.1` inside the extracted folder and visit http://localhost:8080/. Test a reload, resize, and switching offline after load.

Move with A/D or arrows. Jump with Space, W or Up. Press P to pause and R to reset. Drag to orbit, scroll to zoom, C to restore the view. Click the board to make bubbles. Check the touch buttons and a standard gamepad separately. Move both ways and look from both sides and above. Watch the soles, landing edges, star reflections and the moving platform for clipping.

For WebXR serve that same folder on a trusted private HTTPS origin. For example, on a computer with Caddy and a certificate trusted by the headset, point the certificate hostname to that computer on the test network and run the following with your own hostname and files.

```sh
caddy file-server --root . --listen :8443 --cert /path/fullchain.pem --key /path/privkey.pem
```

Keep keys outside the served folder. Visit https://your-hostname:8443/ in the headset browser. Choose **Enter VR**. Check both eyes, exit via the session menu, play in the ordinary page, then re-enter. Record browser version and any errors. A missing button or rejected session should leave the flat game usable. The automated WebXR fixture exercises browser logic with simulated views only.

## Install one APK at a time

Use a developer-enabled headset with an authorized USB debugging connection. Run the matching install command with one device connected. If signatures conflict stop and preserve existing data. A new test key cannot update an app signed with another key.

```sh
adb devices -l
# Quest
adb install -r Sky-Lagoon-Quest-M02.apk
# PICO
adb install -r Sky-Lagoon-PICO-M02.apk
```

Launch Sky Lagoon from the headset's installed apps or unknown sources. Start logging before launch in a second terminal. Replace DEVICE with a short target label. Stop logging with Ctrl+C. For memory samples run the matching meminfo command at the start and end.

```sh
adb logcat -v threadtime -s SkyLagoon AndroidRuntime > DEVICE-M02.log
adb shell dumpsys meminfo dev.luminarylabs.bubbly.quest
adb shell dumpsys meminfo dev.luminarylabs.bubbly.pico
```

If the headset shows a flat window, black view or frozen board, record elapsed time, platform and logs. Treat a package install, a visible startup scene and responsive gameplay as separate checks.

## Test the native replay first

Press both thumbsticks together after startup. This resets the current run. The diagnostic display shows milestone 2 and tick progress. Expect rightward movement, jumps at ticks 24, 79, 137, 191 and 246, then a log with tick 290, stars 3, jumps 5, falls 0 and won 1. Record time to first interaction and simulation p50/p95/p99. Right stick click returns to manual play. The worker limits catch-up to one step per call. If 290 ticks take much longer than 4.83 seconds, report the wall time. Check logs for missing controller paths if the replay never starts.

## Manual acceptance on every XR surface

1. Check independent eye images and depth. Lean, turn and move vertically. The islands must stay anchored while the course scrolls. Click the left stick to recenter. Move that stick vertically to adjust height seated and standing.
2. Move horizontally with a stick. Hold trigger, grip and A/X separately through a landing, then press two together. Expect one jump until release. Test brief taps and stick drift.
3. Keep your head still. Aim with each controller. Hold B/Y over the board for one burst. Miss, lose tracking, disconnect and reconnect. The pointer should disappear on loss and never follow gaze. Note the actual profile and button labels.
4. Collect stars, touch the flag and fall. Confirm recovery with stars retained. Ride the orange shuttle without moving. Collect all three and enter the ring before four minutes. Restart with right stick click. Check for stale particles and repeated jumps.
5. Suspend, resume, recenter and repeat for ten minutes if comfortable. Record lost frames, refresh rate, CPU/GPU timing where available, memory, heat and comfort. Stop on discomfort. Target simulation p95 below 8 ms with no sustained backlog against 16.67 ms. Evaluate display timing separately at the actual refresh rate.

| Surface | Install or entry | Manual finish | Tracking and controls | Ten minutes |
|---|---|---|---|---|
| Quest native | Pending | Pending | Pending | Pending |
| PICO native | Pending | Pending | Pending | Pending |
| Quest WebXR | Pending | Pending | Pending | Pending |
| PICO WebXR | Pending | Pending | Pending | Pending |

Record tester, date, model, OS, runtime/browser, refresh, input profile, artifact hash, steps, expected and observed behavior, logs and decision. Attach evidence to the corresponding spine entry. Keep a failure on one surface visible even if another passes. Return to the 2D page for comparison. Keep prior signed builds and original data intact.
