import { stage, heldJump, axis, unit } from "../../src/scene/stage.js";
import { boardHit } from "../openxr/board.js";
import { campaign } from "../../src/campaign.js";
import { melody } from "../../src/music.js";
const note = melody();
const world = campaign(globalThis.savedRun, (s) => {
  globalThis.nextSave = s;
});
let game = world;
let hold = false,
  probe = false,
  showTicks = false;
const jumps = [24, 79, 137, 191, 246];
globalThis.advance = function (
  dt,
  x,
  y,
  pressure,
  fire,
  restart,
  focused,
  probeStart,
  valid,
  ox,
  oy,
  oz,
  dx,
  dy,
  dz,
) {
  const tailStart = 12288 - 5;
  if (!focused) {
    game.update(0, { clear: true });
    hold = false;
    const cached = game.draw(null);
    new Float32Array(cached.buffer).fill(0, tailStart);
    return cached.buffer;
  }
  if (probeStart) {
    game = stage();
    probe = true;
    showTicks = true;
  }
  if (restart) {
    game = world;
    world.map();
    probe = false;
    showTicks = false;
  }
  const h = boardHit(
    { valid, origin: [ox, oy, oz], direction: [dx, dy, dz] },
    [0, 0, 0],
  );
  const aim = h
    ? [((h[0] - 0.5) * 1.6) / unit, ((0.5 - h[1]) * 0.9) / unit]
    : null;
  hold = heldJump(hold, pressure);
  if (probe) {
    game.update(1 / 60, { x: 1, jump: jumps.includes(game.tick) });
    if (game.tick >= 300 || game.state.status !== "playing") probe = false;
  } else
    game.update(Math.min(dt, 3 / 60), {
      x: axis(x),
      y: axis(y),
      jump: hold,
      click: fire,
      aim,
    });
  globalThis.lagoonNote = note(game);
  const data = game.draw(aim, showTicks);
  // Fixed scratch space after the instance stream for the native diagnostics.
  const tail = new Float32Array(data.buffer, data.buffer.byteLength - 20, 5);
  tail.set([
    game.tick,
    game.state.score,
    game.state.jumps,
    game.state.respawns,
    game.state.status === "won" ? 1 : 0,
  ]);
  return data.buffer;
};
