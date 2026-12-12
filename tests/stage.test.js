import test from "node:test";
import assert from "node:assert/strict";
import { stage, heldJump, axis } from "../src/scene/stage.js";
import { step } from "../src/game.js";
test("one tick history across presentation rates and per-eye reads", () => {
  let baseline;
  for (const hz of [60, 72, 90, 120]) {
    const s = stage();
    for (let i = 0; i < hz; i++) {
      s.update(1 / hz, { x: 1, jump: i / hz >= 0.25 && i / hz < 0.5 });
      const before = s.tick;
      if (i % 10 === 0) {
        const left = s.draw(null).slice(),
          right = s.draw(null);
        assert.deepEqual(left, right);
        assert.equal(
          left.length,
          14 + 12 * left.slice(0, 14).reduce((a, b) => a + b),
        );
        assert.ok(left.every(Number.isFinite));
      }
      assert.equal(before, s.tick);
    }
    assert.equal(s.tick, 60);
    assert.equal(s.state.jumps, 1);
    baseline ??= structuredClone(s.state);
    assert.deepEqual(s.state, baseline);
  }
});
test("click edges, bounded resume time and hysteresis", () => {
  const s = stage();
  assert.equal(heldJump(false, 0.5), false);
  assert.equal(heldJump(true, 0.5), true);
  assert.equal(axis(0.1), 0);
  for (let i = 0; i < 4; i++) s.update(step, { click: true, aim: [1, 2] });
  assert.equal(s.effects, 12);
  s.update(0, { pause: true });
  s.update(5, {});
  assert.equal(s.tick, 4);
  s.update(2, { pause: true, clear: true });
  assert.equal(s.tick, 10);
  s.reset();
  assert.equal(s.effects, 0);
});
