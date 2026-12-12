import {
  createOpenXrInputService,
  createOpenXrRenderService,
} from "nexusengine/domains/build/target/openxr";
import assert from "node:assert/strict";
import test from "node:test";
import { actions, boardHit } from "../hosts/openxr/board.js";
test("Engine action descriptions and stereo contract", () => {
  const inputs = createOpenXrInputService();
  inputs.registerActionSet({ id: "bubbly", actions });
  assert.equal(inputs.snapshot()[0].actions.length, 6);
  const render = createOpenXrRenderService();
  const views = [-0.032, 0.032].map((x, i) => ({
    pose: { position: [x, 1.6, 0], orientation: [0, 0, 0, 1] },
    swapchainImage: i,
    fov: { left: -0.8, right: 0.8, up: 0.8, down: -0.8 },
  }));
  assert.throws(() =>
    render.createFrameSubmission({ views: views.slice(0, 1) }),
  );
  const frame = render.createFrameSubmission({
    views,
    frame: 1,
    displayTime: 10,
  });
  assert.equal(frame.views[1].swapchainImage, 1);
});
test("world-space aim conversion rejects invalid poses, misses and backwards rays", () => {
  assert.equal(boardHit(null), null);
  const ray = { origin: [0, 1.6, 0], direction: [0, 0, -1], valid: true };
  assert.deepEqual(boardHit(ray), [0.5, 0.5]);
  assert.equal(boardHit({ ...ray, valid: false }), null);
  assert.equal(boardHit({ ...ray, direction: [1, 0, 0] }), null);
  assert.equal(boardHit({ ...ray, direction: [0, 0, 1] }), null);
  assert.equal(boardHit({ ...ray, origin: [2, 1.6, 0] }), null);
});
