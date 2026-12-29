# Anderson's Bubble Adventure — Quest 2 + Quest 3

## Runtime architecture

- **Build:** Nexus Engine Build domain, `n:build:target:android-xr`.
- **Execution:** Engine-owned campaign/game JavaScript embedded in QuickJS; native host is not a parallel gameplay engine.
- **Platform:** Android NativeActivity, OpenXR, EGL and OpenGL ES 3, ARM64.
- **Presentation:** One Engine scene stream per frame; same simulation state presented through each eye's independently located view and projection.
- **Spatial interaction:** World-anchored board placed two metres ahead at eye height; six-degree-of-freedom head pose and independently tracked controller aim.
- **Campaign:** Ten worlds, 100 levels, three collectibles per level, encounter progression and persistent unlock state.

## Quest device profiles

| Profile | Android manifest device | ABI | Target |
|---|---|---|---|
| Quest 2 | `quest2` | `arm64-v8a` | `android-xr` |
| Quest 3 | `quest3` | `arm64-v8a` | `android-xr` |

The Build domain resolves both profiles into one universal APK. Profile declarations and a successful package check are not physical hardware proof.

## Controls

- Left stick horizontal: move while playing; select a column on the world map.
- Left stick vertical: select a world row on the map.
- A/X, grip or trigger: one jump on the combined rising edge.
- B/Y: one bubble burst at the valid controller aim point.
- Left stick click: recenter the board.
- Right stick click: return to the world map.
- Both stick clicks: diagnostic probe.

The 15-value QuickJS bridge carries both stick axes and controller-ray data. The world-map scene remains within the native 12,288-float instance-stream ABI.

## Build

```sh
bash tools/provision.sh
npm run android
```

Output: `dist/Andersons-Bubble-Adventure-Quest-2-3.apk`.

The Build target packages the native OpenXR host and the embedded game runtime, then verifies APK structure, ARM64 libraries, signature, zip integrity, 16 KiB alignment and exact payload bytes.

## Physical acceptance gates

1. Install and cold-launch on Quest 2 and Quest 3 separately.
2. Verify immersive session entry, two-eye swapchains, stereo depth and board world-lock.
3. Verify six-DOF head motion and independent left/right controller aim.
4. Verify left-stick 10×10 map navigation and pointer selection across all ten rows.
5. Verify one jump per press, no held-input repeats, and one bubble burst per B/Y press.
6. Complete representative levels from all ten worlds, including boss encounters, checkpoint recovery and save reload.
7. Test focus loss, tracking loss, suspend/resume, recenter and repeated launches.
8. Record APK SHA-256, firmware, runtime, refresh rate, CPU/GPU frame time, simulation p95, memory and thermal behavior.

## Evidence status

- Source integration: implemented in the game repository.
- Build target and device profiles: configured.
- APK build and package proof: pending execution with the provisioned Android toolchain.
- Quest 2 physical verification: pending.
- Quest 3 physical verification: pending.
