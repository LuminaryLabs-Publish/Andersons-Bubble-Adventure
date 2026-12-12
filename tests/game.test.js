import test from "node:test";
import assert from "node:assert/strict";
import { createGame, step } from "../src/game.js";
const jumps = [24, 79, 137, 191, 246];
function play(g, a, b, inputs = jumps) {
  for (let i = a; i < b; i++)
    g.step(step, { x: 1, y: 0, jump: inputs.includes(i) });
}
test("five presses collect three stars, activate checkpoint and reach gate", () => {
  const g = createGame();
  play(g, 0, 140);
  assert.equal(g.state.checkpoint, "flag");
  const snap = g.getSnapshot();
  play(g, 140, 300);
  const victory = structuredClone(g.state);
  assert.equal(victory.status, "won");
  assert.equal(victory.score, 3);
  assert.equal(victory.jumps, 5);
  assert.equal(victory.respawns, 0);
  g.loadSnapshot(snap);
  play(g, 140, 300);
  assert.deepEqual(g.state, victory);
  assert.ok(JSON.stringify(g.getSnapshot()).length < 32000);
  g.reset();
  assert.equal(g.state.checkpoint, null);
  assert.deepEqual(g.state.collected, []);
});
test("fall after checkpoint retains stars and returns to the flag", () => {
  const g = createGame();
  play(g, 0, 147, [24, 79]);
  for (let i = 0; i < 75 && !g.state.respawns; i++)
    g.step(step, { x: 0, y: 0 });
  assert.equal(g.state.respawns, 1);
  assert.equal(g.state.score, 2);
  assert.equal(g.state.position[0], 15.35);
});
test("shuttle carries idle rider", () => {
  const g = createGame();
  play(g, 0, 188);
  for (let i = 0; i < 20; i++) g.step(step, { x: 0, y: 0 });
  const [x] = g.state.position,
    base = g.state.platforms.lift[0];
  for (let i = 0; i < 45; i++) g.step(step, { x: 0, y: 0 });
  assert.ok(Math.abs(g.state.platforms.lift[0] - base) > 0.02);
  assert.ok(
    Math.abs(g.state.position[0] - x - (g.state.platforms.lift[0] - base)) <
      0.03,
  );
});
