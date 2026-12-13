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
export function createGame(course, encounter) {
  const {
    shelves: pads,
    pearls: stars,
    checkpoint: flag,
    finish: ring,
  } = course ?? { shelves, pearls, checkpoint, finish };
  const origin = pads[3][0],
    deck = pads[3][1];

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
    lift: {
      collisionPosition: [origin + pads[3][2] / 2, deck - 0.2, 0],
      position: [origin, deck, 0],
    },
  };
  function marker(id, x, y, h, b) {
    bindings[id] = b;
    geometry[id] = {
      position: [x, y, 0],
      collisionPosition: [x, y, 0],
      halfExtents: [0.3, h, 0.5],
    };
  }
  stars.forEach(([x, y], i) =>
    marker("sun" + i, x, y, 0.45, { collectible: true, points: 1 }),
  );
  marker("flag", flag, (course ? pads[4][1] : 3.5) - 0.05, 0.05, {
    checkpoint: true,
  });
  marker("gate", ring, pads[course ? 10 : 5][1] + 0.9, 1, { finish: true });
  const settings = {
    compactFrameReceipts: true,
    rolling: true,
    jumping: true,
    seconds: course ? Number.MAX_SAFE_INTEGER : 240,
    bounds: course ? ring + 4 : 40,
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
  let lift = origin;
  function surface([x, y], limit, previous) {
    if (encounter)
      for (const a of encounter.actors) {
        if (!a.visible || !a.bridge) continue;
        const [start, top, w] = a.bridge;
        if (
          x >= start &&
          x <= start + w &&
          top <= (previous?.[1] ?? y) - radius + 0.12
        )
          return {
            groundHeight: top,
            normal: { x: 0, y: 1, z: 0 },
            surface: { colliderId: "thread" + a.id },
          };
      }
    for (let i = pads.length - 1; i >= 0; i--) {
      const [left, top, width] = pads[i];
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
  const scene = createSceneRuntime(data, geometry, surface, (p) => {
    if (encounter) settings.goal = encounter.cleared() ? 3 : 4;
    lift = p.lift?.[0] ?? origin;
  });
  // No sequence nodes are mounted by this game. Skip dispatch of unused frame events.
  scene.engine.driveSequenceNodesWithTick = false;
  return scene;
}
