# Sky Lagoon performance check

## 2026-12-13 Engine cutover

The current preview uses Engine `2f262169adb5c061041c829d9134a2802a7c33d9`. Three standalone Linux QuickJS worker runs completed the classic course with three stars and no falls. Run medians were 5.13, 5.12 and 5.10 ms. The p95 values were 19.22, 19.94 and 21.52 ms. Both budgets remain open. The launch, campaign and simulated WebXR checks do not establish headset performance. The measurements below describe the previous preview.

## Earlier measurements

**M03 remains open.** The 4 ms median and 8 ms p95 targets were missed. Hold full content production until representative gameplay sustains the budget. These timings cover the classic diagnostic route on Linux x64 with QuickJS. Every run finished at tick 290 with three stars, five jumps and zero falls.

| Worker | First output (s) | p50 (ms) | p95 (ms) | p99 (ms) | Finish (s) |
|---|---:|---:|---:|---:|---:|
| M02 local reference | 4.387 | 16.34 | 24.17 | 54.67 | 9.762 |
| Preview 1 | 0.421 | 5.08 | 9.68 | 147.27 | 5.667 |
| Preview 2 | 0.407 | 4.76 | 14.37 | 74.88 | 5.546 |
| Preview 3 | 0.445 | 5.00 | 16.34 | 92.54 | 5.588 |

Relative to the single local reference, the median of the three p50 values fell 69% and the median p95 fell 41%. Every p99 got worse. One baseline run and shared CPU scheduling limit confidence. The original plan’s 54.23 / 97.37 ms historical measurement comes from a different run. First worker output excludes Android launch, graphics and headset startup. The route runs under an automated probe. It cannot establish sustained simulation frequency.

## Reproduce and investigate

Use the README native build steps on the baseline and preview revisions recorded in the spine. Run bash tools/worker.sh on each and repeat .tmp/linux/worker with the same CPU allocation. The preview skips unused sequence node updates, supplies native hashing for the pinned bundle, reuses effect storage and shares a frame between eyes. These changes were measured together.

Run node tools/benchmark.js 300 for the [Node CPU sample](M10-benchmark.json). It separates world update and instance packing. B04 samples IDs 1, 3 and 5. B05 places three actors together. B06 scales to 16 and peaked at 501 instances. B07 combines a guardian and effects. This covers synthetic CPU load only. The ten-course replay covers correctness during transitions.

Next, correlate outliers with garbage collection, portable state checks, snapshot copies and worker scheduling. Track allocations, queue age and actual elapsed ticks. Isolate one change per run and repeat identical input traces. Reject any divergence in checkpoint, encounter or save state. Repeat B01–B10 on hardware, including five launches, ten-minute idle and intensive runs, repeated transitions, every actor and each final course. Record peak memory, thermal behavior, input latency, CPU/GPU frame times, missed frames and draw calls. The full 245-record matrix, sustained 60 Hz simulation, 60 FPS Web, 72–90 FPS immersive presentation and two-second interactive startup remain unqualified.
