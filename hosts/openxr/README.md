# From board simulation to PICO

M01 tests the same scene on Chromium and a desktop QuickJS-NG 0.15.0 executable. The latter is a feasibility test without a headset, graphics, JNI or real-time scheduling. Run after building from the repository root.

```sh
qjs --std -I hosts/openxr/prelude.js -I dist/simulation.js hosts/openxr/probe.js
```

The CLI test uses bjson for copying plain scene data and a UTF-8 encoder shim. The fallback clone covers only tree-shaped plain records. Do not expose CLI filesystem or OS modules to game content in the Android host. Implement the two primitives in the embedded runtime and compare the same input trace before selecting this execution path. Measure cold start and steady state on ARM64. The desktop probe still exceeds the simulation budget.

## M02 integration sequence

1. Reuse NexusEngine's build target services for Android XR and OpenXR. The pinned Android activity checks package loading. It does not drive this game. Its native input template currently creates select, left/right pose and haptic actions. Registering a descriptor alone does not create live controller bindings.
2. Prove the embedded simulation fits 60 ticks per second with rendering headroom. The desktop test uses the same fixed step and five jump edges as the browser. Profile cloning and contact updates before considering a different host. Do not translate the rules into a parallel C++ simulation.
3. Use the historical NativeActivity, EGL lifecycle and stereo swapchain loop as references. Pin the SDK instead of fetching main. Replace the stale endless contract and app ID. On focus loss clear pending actions. Advance one simulation on elapsed time and present the same snapshot to both eyes at predicted display time. Never tick per eye.
4. Place the 1.6 × 0.9 m local-space board two metres ahead at initial eye height. Use each eye's pose and FOV. Transform valid controller aim into board space for boardHit. Hide the cursor on invalid aim or a miss. The click action emits one burst on its rising edge. Map stick X to movement. Aggregate grip, trigger and primary into one jump with threshold hysteresis. Confirm a distinct click binding against the active PICO interaction profile.
5. Require an installed immersive APK and physical tests of parallax, six-axis head and hand tracking, independent pointer motion, tracking loss, held controls, focus recovery, completion and sustained frame time. Record the APK hash and engine pin. Keep native status unverified until then.
