// Controlled CPU and scene-packing benchmark. No GPU or display timing is inferred.
import { stage } from "../src/scene/stage.js";
import { courses } from "../src/courses.js";
import { createGame, step } from "../src/game.js";
import { performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
const ticks = Number(process.argv[2] || 300);
if (!Number.isSafeInteger(ticks) || ticks < 60)
  throw Error("Pass at least 60 samples");
const results = [];
function stats(values) {
  values.sort((a, b) => a - b);
  return Object.fromEntries(
    [50, 95, 99, 100].map((q) => [
      "p" + q,
      Number(values[Math.ceil((values.length * q) / 100) - 1].toFixed(3)),
    ]),
  );
}
function measure(label, actors = [], engineOnly = false) {
  const start = performance.now();
  // Place all test actors within the working set, on their own artificial shelf.
  const fixture = {
    ...courses[0],
    actors: actors.map((id, i) => ({
      id,
      x: 4 + (i % 5) * 0.6,
      top: 1 + Math.floor(i / 5),
      deck: 1,
    })),
  };
  const g = engineOnly ? createGame() : stage(actors.length ? fixture : null);
  const startup = performance.now() - start;
  const logic = [],
    pack = [],
    total = [];
  let peak = 0,
    particles = 0;
  for (let i = -60; i < ticks; i++) {
    const t = performance.now();
    if (engineOnly) g.step(step, { x: 0, y: 0 });
    else
      g.update(step, { jump: i % 70 === 0, click: i % 6 === 0, aim: [1, 2] });
    const p = performance.now();
    const frame = engineOnly ? null : g.draw(null);
    const end = performance.now();
    if (i >= 0) {
      logic.push(p - t);
      pack.push(end - p);
      total.push(end - t);
      peak = Math.max(peak, frame ? (frame.length - 14) / 12 : 0);
      particles = Math.max(particles, g.effects || 0);
    }
  }
  results.push({
    label,
    actors,
    startup,
    peak,
    particles,
    logic: stats(logic),
    pack: stats(pack),
    total: stats(total),
  });
}
measure("Engine", [], true);
measure("Stage");
for (const id of [1, 3, 5]) measure("B04-" + id, [id]);
measure("B05", [1, 3, 5]);
for (const n of [1, 2, 4, 8, 16])
  measure(
    "B06-" + n,
    Array.from({ length: n }, (_, i) => [1, 3, 5, 6][i % 4]),
  );
measure("B07", [10, 1, 5]);
const report = {
  runtime: process.version,
  arch: process.arch,
  units: "ms",
  ticks,
  results,
};
writeFileSync(".tmp/benchmark.json", JSON.stringify(report, null, 2));
console.table(
  results.map((x) => ({ test: x.label, instances: x.peak, ...x.total })),
);
