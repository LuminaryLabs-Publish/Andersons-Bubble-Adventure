import { courses } from "./courses.js";
import { stage } from "./scene/stage.js";
export function readSave(raw) {
  if (!raw) return 0;
  try {
    const data = JSON.parse(raw);
    if (
      (data?.version === 1 || data?.version === 2) &&
      Number.isInteger(data.cleared) &&
      data.cleared >= 0 &&
      data.cleared <= (data.version === 1 ? 10 : 100)
    )
      return data.cleared;
  } catch {}
  return null;
}
export const nodeAt = (i) => [
  (i < 5 ? i : 9 - i) * 3.1 - 6.2,
  (i < 5 ? 1 : -1) * 1.62 + Math.sin(i * 2) * 0.27,
];
export function campaign(raw, save = () => {}) {
  const stored = readSave(raw);
  let cleared = stored ?? 0,
    selected = Math.min(cleared, 9),
    level = null,
    locked = false,
    held = false,
    dir = 0,
    time = 0,
    won = 0,
    saveError = stored === null;
  const buffer = new Float32Array(12288),
    idle = { status: "map", jumps: 0, respawns: 0, score: 0, events: [] };
  function open(i) {
    if (i < 0 || i > cleared || !courses[i]) return false;
    selected = i;
    level = stage(courses[i]);
    locked = true;
    won = 0;
    return true;
  }
  function map() {
    level = null;
    held = true;
    dir = 0;
    won = 0;
  }
  function update(dt, input = {}) {
    const fire = !!(input.jump || input.click),
      down = fire && !held;
    held = fire;
    if (level) {
      if (locked) {
        if (fire) return;
        locked = false;
      }
      if (level.state.status === "won") {
        won += dt;
        if (won > 0.45 && down) {
          selected = Math.min(9, selected + 1);
          map();
        }
        return;
      }
      level.update(dt, input);
      if (level.state.status === "won" && selected === cleared) {
        cleared++;
        if (stored !== null)
          try {
            save(JSON.stringify({ version: 1, cleared }));
            saveError = false;
          } catch {
            saveError = true;
          }
      }
      return;
    }
    time += Math.min(dt, 0.1);
    let move = Math.abs(input.x) > 0.55 ? Math.sign(input.x) : 0;
    if (move && move !== dir)
      selected = Math.max(0, Math.min(9, cleared, selected + move));
    dir = move;
    if (down && input.click && input.aim) {
      for (let j = 0; j < 10; j++) {
        const [x, y] = nodeAt(j);
        if (
          Math.abs(input.aim[0] - x) < 1.4 &&
          Math.abs(input.aim[1] - y) < 1.1
        ) {
          open(j);
          return;
        }
      }
    } else if (down && input.jump) open(selected);
  }
  function draw(aim, debug = false) {
    if (level) return level.draw(aim, debug);
    buffer.fill(0, 0, 14);
    let off = 14;
    for (let mesh = 0; mesh < 7; mesh++) {
      function add(k, x, y, z, w, h, d, c, r = 0, m = 0) {
        if (k !== mesh) return;
        buffer[mesh]++;
        buffer.set(
          [
            x,
            y,
            z,
            w,
            h,
            d,
            (c >> 16) / 255,
            ((c >> 8) & 255) / 255,
            (c & 255) / 255,
            0,
            r,
            m,
          ],
          off,
        );
        off += 12;
      }
      add(0, 0, 0, 0, 180, 180, 180, 0, 0, 4);
      for (let j = 0; j < 30; j++) {
        const x = (j % 10) * 3.6 - 16,
          y =
            j < 10
              ? -6.6 + Math.cos(j)
              : j < 20
                ? 6.9 + Math.sin(j)
                : Math.sin(j * 1.9) * 6;
        if (j < 20) add(6, x, y, -6, 2.3, 1.48, 1.5, 0xfff4fc);
        else
          add(
            3,
            x,
            y + 0.24 * Math.sin(time * 1.7 + j),
            -5,
            0.12,
            0.12,
            0.15,
            0xffef94,
            time * 0.33 + j,
            1,
          );
      }
      for (let i = 0; i < 10; i++) {
        const [x, y] = nodeAt(i),
          c = courses[i],
          sel = i === selected,
          unlocked = i <= cleared;
        const rock = unlocked ? c.rock : 0x554e88,
          cap = unlocked ? c.cap : 0x8379ad;
        if (i) {
          const [a, b] = nodeAt(i - 1);
          add(
            1,
            (x + a) / 2,
            (y + b) / 2,
            -0.47,
            Math.hypot(a - x, b - y) / 2,
            0.05,
            0.05,
            unlocked ? 0xffdf49 : 0xbeb1ed,
            Math.atan2(y - b, x - a),
          );
        }
        add(4, x, y - 0.32, 0, 1.06, 0.48, 0.82, rock);
        add(1, x, y + 0.15, 0, 1.15, 0.18, 0.78, cap);
        if (sel)
          add(
            2,
            x,
            y,
            0.09,
            1.34 + 0.05 * Math.sin(time * 4),
            1.23,
            0.56,
            0xfff576,
            0,
            1,
          );
        for (let j = -1; j <= 1; j++)
          add(
            0,
            x + 0.42 * j,
            y - 0.28,
            0.68,
            0.054,
            0.054,
            0.054,
            unlocked ? 0xfff798 : 0xbab5e2,
          );
        if (!unlocked) {
          add(2, x, y + 0.58, 0.04, 0.21, 0.24, 0.4, 0xffffff);
          add(1, x, y + 0.42, 0.13, 0.29, 0.19, 0.21, 0xfffaff);
        } else {
          for (let j = -1; j <= 1; j++)
            add(
              i < cleared ? 3 : 6,
              x + j * 0.55,
              y + 0.58 + (j ? 0 : 0.18),
              0.1,
              0.26,
              0.26,
              0.3,
              i < cleared ? 0xffcd39 : c.accent,
              0.15 * Math.sin(time * 3 + i),
            );
        }
        add(
          5,
          -2,
          -5,
          -13,
          13 - i * 0.49,
          13 - i * 0.49,
          1,
          i < cleared ? c.cap : i % 2 ? 0xc3aff7 : 0xe2caf9,
          0,
          1,
        );
      }
      if (aim) add(2, ...aim, 0.92, 0.15, 0.15, 0.16, 0xffffff, 0, 1);
    }
    return buffer.subarray(0, off);
  }
  return {
    draw,
    update,
    map,
    open,
    reset() {
      if (level) {
        level.reset();
        won = 0;
      }
    },
    get state() {
      return level?.state ?? idle;
    },
    get level() {
      return level;
    },
    get selected() {
      return selected;
    },
    get cleared() {
      return cleared;
    },
    get saveError() {
      return saveError;
    },
    get tick() {
      return level?.tick ?? 0;
    },
    get paused() {
      return level?.paused ?? false;
    },
    get effects() {
      return level?.effects ?? 0;
    },
  };
}
