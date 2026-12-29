import { encounters } from "../encounters.js";
import { drawCast, scenery } from "./cast.js";
import {
  createGame,
  step,
  shelves,
  pearls,
  checkpoint,
  finish,
} from "../game.js";
export const unit = 0.094;
export const heldJump = (old, value) => value > (old ? 0.32 : 0.65);
export const axis = (x) =>
  Math.abs(x) < 0.17
    ? 0
    : Math.sign(x) * Math.min(1, (Math.abs(x) - 0.17) / 0.73);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const { sin, cos } = Math;
// The stream contains seven opaque mesh batches followed by seven translucent batches.
export function stage(course = null) {
  const actors = course ? encounters(course) : null;
  const pads = course?.shelves ?? shelves,
    stars = course?.pearls ?? pearls,
    origin = pads[3][0];
  const game = createGame(course, actors),
    s = game.state;
  let batches = Array.from({ length: 14 }, () => []),
    packed = new Float32Array(12288);
  let bank = 0,
    prev = [...s.position],
    oldLift = origin,
    tick = 0,
    pool = Array.from({ length: 60 }, () => ({})),
    fx = [],
    face = 1,
    previous = false,
    pending = false,
    clickHeld = false,
    paused = false;
  function burst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const p = pool.pop() ?? fx.shift();
      p.x = x;
      p.y = y;
      p.a = i * 2.4;
      p.born = tick;
      fx.push(p);
    }
  }
  function reset() {
    game.reset();
    actors?.reset();
    bank = tick = 0;
    face = 1;
    prev = [...s.position];
    oldLift = origin;
    while (fx.length) pool.push(fx.pop());
    pending = previous = clickHeld = paused = false;
  }
  function update(dt, input = {}) {
    if (input.reset) reset();
    if (input.pause) paused = !paused;
    if (input.clear) {
      previous = clickHeld = pending = false;
      bank = 0;
    }
    if (!paused) {
      if (input.jump && !previous) pending = true;
      if (input.click && !clickHeld && input.aim)
        burst(input.aim[0] + camera() + 8.5, input.aim[1] + 3.6, 12);
      bank += clamp(dt, 0, 0.1);
      while (bank + 1e-10 >= step) {
        bank -= step;
        if (s.status !== "playing") continue;
        tick++;
        if (input.x) face = Math.sign(input.x);
        prev = [...s.position];
        oldLift = s.platforms.lift?.[0] ?? origin;
        const control = actors?.advance(game, input.x || 0);
        game.step(step, {
          x: control?.x ?? (input.x || 0),
          y: 0,
          jump: control?.bounce || pending || !!input.jump,
        });
        pending = false;
        for (const e of s.events) {
          if (e.type === "respawn") {
            prev = [...s.position];
            actors?.reset(true);
          }
          if (e.type === "land" && tick < 3) continue;
          burst(
            e.position[0],
            e.position[1] - (e.type === "jump" || e.type === "land" ? 0.4 : 0),
            e.type === "pickup" ? 16 : 6,
          );
        }
      }
    }
    previous = !!input.jump;
    clickHeld = !!input.click;
    while (fx.length && tick - fx[0].born >= 36) pool.push(fx.shift());
  }
  const lerp = (a, b) => a + (b - a) * clamp(bank / step, 0, 1);
  const camera = () =>
    clamp(
      lerp(prev[0], s.position[0]) - 5.5,
      0,
      course ? course.finish - 14 : 16,
    );
  let clouds;
  function draw(aim, diagnostic = false) {
    for (let b of batches) b.length = 0;
    const cam = camera(),
      x = lerp(prev[0], s.position[0]) - cam - 8.5,
      y = lerp(prev[1], s.position[1]) - 3.6,
      t = tick * step;
    function add(k, a, b, z, w, h, d, col, ry = 0, rz = 0, m = 0) {
      batches[k + (m === 2 || m === 3 ? 7 : 0)].push(
        a,
        b,
        z,
        w,
        h,
        d,
        (col >> 16) / 255,
        ((col >> 8) & 255) / 255,
        (col & 255) / 255,
        ry,
        rz,
        m,
      );
    }
    const ball = (a, b, z, r, col, m = 0) =>
      add(0, a, b, z, r, r, r, col, 0, 0, m);
    ball(0, 0, 0, 180, 0, 4);
    for (let j = 0; j < 6; j++)
      add(
        5,
        -7,
        -4,
        -18,
        12 - j * 0.45,
        12 - j * 0.45,
        6,
        [0xff8ba1, 0xffb870, 0xffef8d, 0x68ffd8, 0x61ccff, 0x918aff][j],
        0,
        0,
        1,
      );
    for (let i = 0; i < 18; i++) {
      let a = i * 2.4,
        z = -18 - (i % 4) * 6,
        X = sin(a) * 32 - cam * 0.16;
      add(
        0,
        X,
        -17 + sin(i * 4) * 3,
        z,
        5,
        14,
        5,
        i % 2 ? (course?.rock ?? 0x8986e8) : (course?.accent ?? 0x71b8ef),
      );
    }
    if (clouds) batches[6].push(...clouds);
    else {
      for (let i = 0; i < 32; i++) {
        let a = i * 2.4,
          X = sin(a) * 34,
          Z = cos(a) * 34,
          Y = -11 + sin(i * 8) * 2;
        for (let j = -1; j < 2; j++)
          add(6, X + j * 2.85, Y, Z, 3.35, j === 0 ? 3.5 : 2.2, 3.1, 0xfffaff);
      }
      clouds = batches[6].slice();
    }
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4,
        r = 0.29 + (i % 5) * 0.18;
      ball(17 * sin(a), sin(a * 3 + t * 0.26) * 8, 17 * cos(a), r, 0, 3);
    }
    // Factory-generated scenery is composed from typed content outputs. It is
    // decorative only; collision and interaction remain owned by game/Engine systems.
    if (course?.content) {
      const props = course.content.filter((item) =>
        ["decoration", "background", "terrain", "atmosphere", "environment-effects"].includes(item.factory),
      );
      for (let i = 0; i < props.length; i++) {
        const item = props[i], seed = item.seed >>> 0;
        const px = ((seed % 2100) / 100) - 10.5;
        const py = 1.5 + (((seed >>> 9) % 650) / 100);
        const size = 0.24 + ((seed >>> 17) % 45) / 100;
        add(i % 7, px, py, -8 - (i % 4) * 2, size, size * (1.1 + (i % 3) * .3), size,
          item.visual.color, (seed % 628) / 100, 0, 1);
      }
    }
    for (let i = 0; i < pads.length; i++) {
      const [l, top, w] = pads[i],
        a =
          (i === 3 ? lerp(oldLift, s.platforms.lift?.[0] ?? origin) : l) -
          cam -
          8.5 +
          w / 2,
        b = top - 3.6;
      const r = Math.min(1, (8.5 + w / 2 - Math.abs(a)) / w);
      if (r <= 0) continue;
      const left = Math.max(-8.5, a - w / 2),
        right = Math.min(8.5, a + w / 2),
        half = (right - left) / 2,
        mid = (left + right) / 2;
      if (half < 0.025) continue;
      add(
        4,
        mid,
        b - 1,
        0,
        half * 0.95,
        0.75,
        1.03,
        course?.rock ?? 0x8054cd,
        0.0,
      );
      add(1, mid, b - 0.49, 0, half, 0.34, 1.01, 0x7241ba);
      add(1, mid, b - 0.27, 0, half, 0.16, 1.04, i === 3 ? 0xfe5e4d : 0x149cbb);
      add(
        1,
        mid,
        b - 0.115,
        0,
        half,
        0.115,
        1.05,
        i === 3 ? 0xffac32 : (course?.cap ?? 0x55f3bc),
      );
      for (let j = -1; j <= 1; j++) {
        add(
          0,
          mid + j * half * 0.53,
          b - 0.77,
          0.72,
          half * 0.15,
          0.32 + (j + 1) * 0.11,
          0.22,
          0xab6be8,
        );
        ball(mid + j * half * 0.47, b - 0.48, 1.01, 0.07, 0xffedab, 1);
      }
      if (half > 1) {
        for (let j = 0; j < 5; j++)
          add(
            0,
            mid + half * 0.55 + (j - 2) * 0.1,
            b + 0.14,
            -0.74,
            0.09,
            0.2 + 0.12 * cos(j * 3),
            0.09,
            j % 2 ? 0xff92cf : 0x25cfaa,
            0,
            (2 - j) * 0.43,
          );
      }
      if (x >= left && x <= right && y >= b)
        add(0, x, b + 0.013, 0, 0.48, 0.015, 0.27, 0x331c77, 0, 0, 2);
    }
    for (const [i, [u, v]] of stars.entries()) {
      const a = u - cam - 8.5,
        b = v - 3.6 + sin(t * 3 + i) * 0.09;
      if (Math.abs(a) > 8.5 || s.collected.includes("sun" + i)) continue;
      ball(a, b, 0, 0.59, 0, 3);
      add(
        3,
        a,
        b,
        0,
        0.4,
        0.4,
        0.65,
        0xffca20,
        0.6 * sin(t * 3),
        0.14 * cos(t * 3),
      );
    }
    const flag = (course?.checkpoint ?? checkpoint) - cam - 8.5,
      gate = (course?.finish ?? finish) - cam - 8.5;
    const fy = course ? pads[4][1] - 3.5 : 0,
      gy = course ? pads[10][1] - 1.55 : 0;
    if (Math.abs(flag) < 8.55) {
      add(1, flag, fy + 0.6, -0.42, 0.04, 0.74, 0.04, 0xffffff);
      ball(flag, fy + 1.37, -0.42, 0.1, 0xffda55);
      add(
        1,
        flag + 0.36,
        fy + 0.98,
        -0.43,
        0.37,
        0.24,
        0.06,
        s.checkpoint ? 0x11ff9a : 0xff4487,
      );
      add(3, flag + 0.34, fy + 1, -0.35, 0.14, 0.14, 0.15, 0xffffff);
    }
    if (Math.abs(gate) < 8.5) {
      add(
        2,
        gate,
        gy - 1.03,
        -0.2,
        0.77,
        1.13,
        0.9,
        s.score === 3 && (!actors || actors.cleared()) ? 0x46ffca : 0xff8bfa,
      );
      for (let i = 0; i < 3; i++)
        add(
          3,
          gate + (i - 1) * 0.43,
          gy + 0.37,
          -0.2,
          0.18,
          0.18,
          0.4,
          s.score > i ? 0xffde36 : 0x865bab,
        );
    }
    if (course) {
      scenery(add, course, cam, t);
      drawCast(add, actors, cam, t);
    }
    const dy = s.grounded ? 0.02 * sin(t * 6) : 0.05;
    const stride = s.grounded
      ? Math.min(1, Math.abs(s.position[0] - prev[0]) * 9) * sin(t * 19)
      : 0.46;
    if (actors?.grace) add(2, x, y, 0, 0.63, 0.63, 0.45, 0x65ffdf, 0, 0, 1);
    for (let i of [-1, 1]) {
      add(
        0,
        x + i * 0.2,
        y + 0.37,
        0,
        0.13,
        0.32,
        0.14,
        0xff90c4,
        0,
        -i * 0.29,
      );
      add(
        0,
        x + i * 0.2,
        y + 0.385,
        0.094,
        0.07,
        0.21,
        0.065,
        0xff499a,
        0,
        -i * 0.29,
      );
      add(
        0,
        x + i * (0.22 + 0.06 * stride),
        y - 0.35 + i * 0.09 * stride,
        0.1,
        0.19,
        0.115,
        0.23,
        0xff70a5,
      );
    }
    add(0, x, y, 0, 0.49, 0.46 + dy, 0.45, 0xffefff);
    add(0, x + face * 0.042, y, 0.26, 0.427, 0.344, 0.24, 0x381e68);
    for (let i of [-1, 1]) {
      add(
        0,
        x + i * 0.15 + face * 0.065,
        y + 0.038,
        0.486,
        0.051,
        sin(t * 3) > 0.989 ? 0.015 : 0.092,
        0.03,
        0xffffff,
        0,
        0,
        1,
      );
      add(
        0,
        x + i * 0.24 + face * 0.046,
        y - 0.085,
        0.452,
        0.055,
        0.032,
        0.025,
        0xff84c1,
        0,
        0,
        1,
      );
    }
    add(
      5,
      x + face * 0.054,
      y - 0.07,
      0.503,
      0.066,
      0.061,
      0.1,
      0xffffff,
      0,
      Math.PI,
      1,
    );
    for (let p of fx) {
      let age = (tick - p.born) / 36;
      ball(
        p.x - cam - 8.5 + cos(p.a) * age * 1.5,
        p.y - 3.6 + age * (1.35 + sin(p.a)),
        0.35 + age,
        0.13 * (1 - age) + 0.016,
        0,
        3,
      );
    }
    if (aim) add(2, aim[0], aim[1], 0.65, 0.15, 0.15, 0.15, 0xffffff, 0, 0, 1);
    if (s.status !== "playing" || paused) {
      add(1, 0, 1.6, 1.2, 2.3, 0.78, 0.1, 0x493583);
      if (paused) {
        for (let i of [-1, 1])
          add(1, i * 0.22, 1.6, 1.34, 0.11, 0.38, 0.06, 0xffffff);
      } else
        for (let i = -1; i <= 1; i++)
          add(
            3,
            i * 1.21,
            1.6,
            1.5,
            0.53,
            0.53,
            0.6,
            s.status === "won" ? 0xffdb30 : 0xa48acc,
          );
    }
    if (diagnostic) {
      // Seven segment readout. Left digit identifies the milestone, right digits count simulation ticks.
      const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
      const segments = [
        [0, 0.24],
        [0.115, 0.12],
        [0.115, -0.12],
        [0, -0.24],
        [-0.115, -0.12],
        [-0.115, 0.12],
        [0, 0],
      ];
      add(1, 0, 3.82, 0, 1.23, 0.4, 0.09, 0x291b57);
      const digits = [
        2,
        Math.floor(tick / 100) % 10,
        Math.floor(tick / 10) % 10,
        tick % 10,
      ];
      digits.forEach((n, j) =>
        segments.forEach(([dx, dy], k) => {
          if ((masks[n] >> k) & 1)
            add(
              1,
              (j ? j * 0.43 - 0.55 : -0.84) + dx,
              3.82 + dy,
              0.1,
              dx ? 0.022 : 0.115,
              dx ? 0.116 : 0.022,
              0.013,
              j ? 0xffffff : 0x33ffcc,
              0,
              0,
              1,
            );
        }),
      );
    }
    let off = 14;
    batches.forEach((b, i) => {
      packed[i] = b.length / 12;
      if (off + b.length > packed.length - 5)
        throw Error("Instance stream overflow");
      packed.set(b, off);
      off += b.length;
    });
    return packed.subarray(0, off);
  }
  return {
    update,
    draw,
    reset,
    state: s,
    course,
    actors,
    get paused() {
      return paused;
    },
    get tick() {
      return tick;
    },
    get effects() {
      return fx.length;
    },
  };
}
