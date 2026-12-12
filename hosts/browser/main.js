import { createGame, step } from "../../src/game.js";
import { painter } from "../../src/art.js";
const canvas = document.querySelector("canvas"),
  draw = painter(
    canvas.getContext("2d"),
    matchMedia("(pointer:coarse)").matches,
  );
const game = createGame(),
  s = game.state,
  keys = new Set(),
  jumpKeys = ["Space", "ArrowUp", "KeyW"];
let time = 0,
  acc = 0,
  last = null,
  face = 1,
  particles = [],
  pending = false;
function burst([x, y], n) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      d = 1.1 + (i % 5) * 0.45;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * d,
      vy: Math.sin(a) * d + 1.4,
      life: 0.42 + i * 0.018,
      r: 4 + (i % 6) * 1.9,
    });
  }
  if (particles.length > 96) particles.splice(0, particles.length - 96);
}
function release() {
  keys.clear();
  pending = false;
  acc = 0;
  last = null;
}
function reset() {
  release();
  game.reset();
  particles = [];
  time = 0;
  face = 1;
}
function pause() {
  release();
  game.pause();
}
function press(key) {
  if (keys.has(key)) return;
  if (key === "KeyR") return reset();
  if (key === "KeyP" && s.status === "playing") return pause();
  if (s.paused || s.status !== "playing") return;
  if (jumpKeys.includes(key) && !jumpKeys.some((k) => keys.has(k)))
    pending = true;
  keys.add(key);
}
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ([...jumpKeys, "ArrowLeft", "ArrowRight"].includes(e.code))
    e.preventDefault();
  if (!e.repeat) press(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  release();
  if (s.status === "playing" && !s.paused) pause();
});
document.querySelectorAll("button").forEach((button) => {
  const key = button.dataset.key;
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId);
    press(key);
  };
  button.onlostpointercapture = () => keys.delete(key);
});
canvas.onpointerdown = (e) => {
  if (s.paused) return pause();
  if (s.status !== "playing") return reset();
  const b = canvas.getBoundingClientRect();
  burst(
    [
      (((e.clientX - b.left) * 1280) / b.width - 12) / 76 +
        Math.max(0, Math.min(16, s.position[0] - 5.3)),
      (617 - ((e.clientY - b.top) * 720) / b.height) / 76,
    ],
    12,
  );
};
function frame(now) {
  acc += last === null ? 0 : Math.min(0.1, (now - last) / 1000);
  last = now;
  const x =
    Number(keys.has("ArrowRight") || keys.has("KeyD")) -
    Number(keys.has("ArrowLeft") || keys.has("KeyA"));
  if (x) face = x;
  while (acc >= step) {
    acc -= step;
    if (s.paused || s.status !== "playing") continue;
    time += step;
    game.step(step, {
      x,
      y: 0,
      jump: pending || jumpKeys.some((k) => keys.has(k)),
    });
    pending = false;
    for (const e of s.events)
      if (e.type !== "land" || time > 0.1)
        burst(
          e.type === "jump" || e.type === "land"
            ? [e.position[0], e.position[1] - 0.42]
            : e.position,
          e.type === "pickup" ? 16 : 7,
        );
    for (const p of particles) {
      p.life -= step;
      p.x += p.vx * step;
      p.y += p.vy * step;
    }
    particles = particles.filter((p) => p.life > 0);
  }
  draw(s, time, particles, face, x);
  canvas.dataset.status = s.paused ? "paused" : s.status;
  canvas.dataset.score = s.score;
  canvas.dataset.jumps = s.jumps;
  canvas.dataset.respawns = s.respawns;
  canvas.dataset.bubbles = particles.length;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
