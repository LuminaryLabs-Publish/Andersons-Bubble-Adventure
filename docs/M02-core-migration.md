# M02 • Core migration proposal

Status on 2026-12-12 is provisional. Apply the [device protocol](M02-Test.md) before deciding what to promote. [Build records](M02-builds.json) identify the game and Engine revisions. No upstream change is included.

## What the game proved

The same game step drives desktop WebGL, simulated WebXR and a Linux replay of the packaged Android worker. Android uses the registered android-xr provider with a game packageBuilder. Its default validation activity did not supply the Sky Lagoon program, render loop or assets. The host now links the loader and consumes the same mesh atlas, shaders and instance layout as the browser. Two signed packages prove payload delivery. Two variants of one game count as one gameplay consumer.

The M01 simulation and replay already cover motion, checkpoints, pickup rules, collision, time and win state. Keep that ownership. Leave Pip, island art, scoring choices, controller presets and vendor manifests with the game or optional host. No universal Core primitive is justified yet.

## Decisions by dependency

| Stage and local source | Gap and proposed owner | Boundary and evidence required | Compatibility and rollback |
|---|---|---|---|
| 1. hosts/openxr/board.js and host transforms | Existing ray test handles board-local coordinates. Reuse it. Consider a Spatial interaction helper for anchor conversion only. | Pose, scale and ray to UV or miss. Compare translated and rotated corners, invalid and backward rays in both hosts with a 0.00001 m positional tolerance. | Check units, handedness and recenter. Fall back to host inverse transforms. |
| 1. src/scene/stage.js, hosts/web/main.js, hosts/android/runtime.js | Platform samples need common pressure thresholds and edges. Merge pure normalization into existing Interaction input services if reusable. | Per-hand samples to axis, jump and burst. Test press above 0.65, release at 0.32, one held burst, dropout, simultaneous controls and two real profiles. | Keep button paths in optional adapters. Revert to local axis and heldJump. |
| 2. src/scene/stage.js and src/scene/board.* | Both providers need one immutable view of the current draw batches. Review Rendering contracts. | One update to many views. Validate identical batches at 60, 72, 90 and 120 Hz, eye order, finite values and frame age. | The local buffer is reused. Version and validate its length before sharing across asynchronous APIs. Keep the current per-host copy until proven. |
| 2. tools/geometry.js | A procedural mesh needs consistent WebGL and GLES storage. Keep game-local pending a second scene. Later consider an optional Build asset converter. | Atlas bytes, mesh offsets and material slots to matched renders. Compare hashes, loading cost and device screenshots. | Preserve geometry order and shader attributes. Roll back to the pinned atlas generator. |
| 3. hosts/web/main.js and tests/webxr-*.js | Session timing and browser restoration belong in an optional browser provider. | Enter, frame, suspend, end with injected views and input. Require real exit, rejection, re-entry and disconnect results as well as the fixture. | Preserve flat fallback and one scheduler. Switch back to the local session handler. |
| 3. hosts/android/sim.hpp and runtime.js | The default validation host lacks the game worker. Keep local until ARM64 qualification. Consider optional Build JS fallback and native host services. | Bundle plus input to bounded frame copy. Compare tests/worker.cpp against M01 and the exact device trace. Measure queue delay, allocation, startup and frame age. | Isolate JS thread, clear stale edges, preserve clone semantics. Revert to the original bundle and host, never duplicate rules in C++. |
| 4. tools/android.js, compile.sh, provision.sh and hosts/android/host.cpp | Keep packageBuilder as extension. Evaluate an optional android-xr builder after a second app. | Target plan plus profile, payload and signing reference to APK and verification record. Require two device launches, negative payload tests and reproducible clean installs. | Keep signing private. Preserve IDs, SDK rules and device manifest overrides. Restore local builder and prior signed APK on regression. |

## Cost and gate order

The scene uses 14 counts followed by 12 floats per instance, one shared scratch buffer of 49,152 bytes and a five-float native diagnostics tail. One game unit spans 0.094 m. X runs right, Y up and positive Z toward the viewer. Aiming uses the board plane. Browser and native submit per-eye transforms without stepping gameplay. The packed stream is an internal layout. A public versioned semantic frame with stable event identities across runs remains future work.

Linux x64 QuickJS-NG took 7.991 s to first frame, then completed the scripted run at 24.812 s from startup. Simulation p50/p95/p99 were 54.23/97.37/119.99 ms. This includes scene preparation. Individual adapter costs, headset GPU and thermal costs are unmeasured. The Build Domain inspected the packaged program as index.js in an isolated module project. It chose JavaScript with valid IR, zero Rust exports and semanticParity false. Do not substitute that lowering.

1. Capture real device profiles and replay logs. Split timing into Engine step, draw packing, transfer, GPU submission and input latency. Profile receipt allocation before changing any rules. Budget 16.67 ms per tick with p95 below 8 ms as the target. A responsive compositor alone cannot qualify the game.
2. Recheck the current Engine equivalents. Require a second independent consumer, a failing fixture and a measured improvement before extracting each candidate. Start with value contracts, then host adapters, then packaging. Reassess Rust only with supported operations and equality on the entire replay.
3. Under future authorization, test the candidate upstream, install it in the game and compare the four surfaces at both pins. Require identical discrete state, event order, checkpoint recovery, shuttle motion and win tick. Keep screenshots and cost deltas with the decision.
4. Advance the single spine pin only on parity. Preserve the old pin and local implementation until the updated build passes the device matrix. Revert both together if any surface regresses. Remove the duplicate after adoption.
