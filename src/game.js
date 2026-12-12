import { createSceneRuntime } from "nexusengine/kits/simulation/configured-scene-runtime";
import { compositionFor } from "nexusengine/kits/simulation/configured-scene-runtime/composition";
export const radius = 0.46,
  step = 1 / 60;
// left, top, width. Positive Y points up. Lift offset is supplied by Nexus.
export const shelves = [
  [0, 1, 5.3],
  [6.3, 2.35, 4.1],
  [11.8, 3.5, 4.5],
  [17.5, 2.2, 3.6],
  [23, 2.4, 3.5],
  [28, 1.55, 5],
];
export const pearls = [
  [8, 3.1],
  [14, 4.25],
  [24.8, 3.15],
];
export const checkpoint = 15.35,
  finish = 31;
export function createGame() {
  const bindings = {
    pip: { player: true, speed: 7 },
    lift: {
      movingPlatform: true,
      travel: [0.65, 0, 0],
      travelSeconds: 1.45,
      pauseSeconds: 0.22,
    },
  };
  const geometry = {
    pip: { position: [1.5, 1 + radius, 0], radius },
    lift: { collisionPosition: [19.3, 2, 0], position: [17.5, 2.2, 0] },
  };
  function marker(id, x, y, h, b) {
    bindings[id] = b;
    geometry[id] = {
      position: [x, y, 0],
      collisionPosition: [x, y, 0],
      halfExtents: [0.3, h, 0.5],
    };
  }
  pearls.forEach(([x, y], i) =>
    marker("sun" + i, x, y, 0.45, { collectible: true, points: 1 }),
  );
  marker("flag", checkpoint, 3.45, 0.05, { checkpoint: true });
  marker("gate", finish, 2.45, 1, { finish: true });
  const settings = {
    compactFrameReceipts: true,
    rolling: true,
    jumping: true,
    seconds: 240,
    bounds: 40,
    mode: "proximity",
    goal: pearls.length,
    jumpSpeed: 13,
    gravity: 32,
    acceleration: 35,
    killY: -3,
  };
  const data = {
    bindings,
    settings,
    composition: compositionFor(bindings).tree,
  };
  let lift = 17.5;
  function surface([x, y], limit, previous) {
    for (const [i, [left, top, width]] of shelves.entries()) {
      const start = i === 3 ? lift : left;
      if (
        x >= start - 0.12 &&
        x <= start + width + 0.12 &&
        top <= (previous?.[1] ?? y) - radius + 0.12
      )
        return {
          groundHeight: top,
          normal: { x: 0, y: 1, z: 0 },
          surface: { colliderId: i === 3 ? "lift" : "pad" + i },
        };
    }
    return {
      groundHeight: -1000,
      normal: { x: 0, y: 1, z: 0 },
      surface: { fallZone: true },
    };
  }
  return createSceneRuntime(data, geometry, surface, (p) => {
    lift = p.lift?.[0] ?? 17.5;
  });
}
