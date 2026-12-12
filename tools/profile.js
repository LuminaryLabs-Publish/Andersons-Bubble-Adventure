import { createGame, step } from "../src/game.js";
const g = createGame();
for (let i = 1; i <= 5; i++) {
  const t = performance.now();
  for (let j = 0; j < 50; j++) g.step(step, { x: 0, y: 0 });
  console.log({
    ticks: i * 50,
    msPerTick: (performance.now() - t) / 50,
    snapshotBytes: Buffer.byteLength(JSON.stringify(g.getSnapshot())),
  });
}
