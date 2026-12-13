// All times are simulation ticks. Geometry returned here drives both hit testing and drawing.
const { sin, cos, abs, min, max, PI } = Math;
const clamp = (a, b, v) => max(a, min(b, v));
export const trials = {
  10: [0, 2],
  20: [1, 0, 2],
  30: [2, 1, 0],
  40: [1, 2, 0],
  50: [0, 2, 1],
};
export const padX = (actor, i) => actor.x - 3 + i * 3;
export function encounters(course) {
  const actors = course.actors.map((def) => ({
    ...def,
    age: 0,
    active: false,
    visible: false,
    phase: 0,
    trace: new Float32Array(90),
  }));
  let grace = 0,
    slide = 0,
    prev = false,
    completed = 0;
  function reset(death = false) {
    grace = death ? 90 : 0;
    slide = 0;
    prev = false;
    if (!death || !cleared()) completed = 0;
    for (const a of actors) {
      a.age = 0;
      a.visible = a.active = false;
      a.jet = a.wave = a.push = 0;
      a.trace.fill(0);
    }
  }
  const cleared = () =>
    !course.boss || completed >= trials[actors[4].id].length;
  function advance(game, x) {
    const s = game.state,
      [px, py] = s.position,
      landed = s.grounded && !prev;
    prev = s.grounded;
    grace = max(0, grace - 1);
    let wind = 0,
      bounce = false,
      hit = false;
    if (course.number === 7 && px > 6) {
      slide = slide * 0.93 + x * 0.07;
      x = slide;
    }
    for (const a of actors) {
      const { id, top } = a,
        dx = px - a.x,
        h = py - top;
      a.visible = abs(dx) < 15;
      if (!a.visible) {
        a.age = 0;
        continue;
      }
      a.bridge = null;
      if (!a.age && abs(dx) > (trials[id] ? 8.5 : 6.1)) {
        a.px = a.x;
        a.py = top + (trials[id] ? 2.8 : 0.46);
        a.active = false;
        a.phase = 0;
        continue;
      }
      if (!a.age) {
        a.target = 0;
        a.height = 1;
        a.trace.fill(0);
      }
      const age = a.age++,
        cycle = age % 180,
        t = age / 60,
        r = (cycle / 180) * 2 * PI,
        w = sin(r),
        attack = cycle >= 75 && cycle < 125;
      a.phase = cycle < 30 ? 0 : cycle < 75 ? 1 : attack ? 2 : 3;
      if (cycle === 30 || cycle === 74) {
        a.target = clamp(-2, 2, dx);
        a.height = clamp(0.5, 2.6, h);
      }
      let u = 0,
        v = 0.46,
        width = 0.67,
        tall = 0.75,
        danger = attack;
      const near = abs(dx) < 1.2 && h >= 0 && h < 1.05;
      a.wave = 0;
      a.push = 0;
      a.jet = 0;
      a.spring = false;
      if (trials[id]) {
        a.next = trials[id][completed];
        a.cleared = cleared();
        a.px = a.x;
        a.py = top + 2.85 + 0.18 * w;
        a.active = !a.cleared && attack;
        if (a.cleared) continue;
        const offset = px - padX(a, a.next);
        if (
          (landed || (s.grounded && id === 10)) &&
          abs(offset) < 1.15 &&
          h < 0.8 &&
          !attack
        ) {
          completed++;
          grace = 85;
          a.next = trials[id][completed];
          a.cleared = cleared();
          s.events.push({ type: "lock", position: [px, py, 0] });
        }
        if (attack && h < 0.88 && h > 0 && abs(offset) > 1.1) {
          if (id === 10 || (id === 50 && completed === 0)) hit ||= abs(dx) < 4;
          else if (id === 20 || id === 40) hit ||= abs(dx) < 4;
          else hit ||= abs(dx - ((cycle - 75) * 0.18 - 4.5)) < 0.55;
        }
        continue;
      }
      switch (id) {
        case 1:
          u = 1.05 * w;
          danger = age > 50;
          break;
        case 2:
          v = attack ? 0.25 : 0.68;
          danger = !attack && age > 45;
          break;
        case 3:
        case 17:
        case 27:
          a.spring = true;
          bounce ||= near && s.grounded;
          danger = false;
          v = id === 27 && attack ? 1 : 0.3;
          break;
        case 4:
          u = 1.6 * cos(r);
          v = 1.1 - 1.35 * w;
          danger = age > 45 && v > 0;
          break;
        case 5:
          u = a.target;
          v = attack ? 0.42 + abs(cycle - 100) * 0.103 : 3;
          break;
        case 6:
          u = 1.55 * sin(2 * r);
          danger = age > 55;
          break;
        case 7:
          a.jet = attack ? 2.2 : 0;
          tall += a.jet;
          v += a.jet / 2;
          break;
        case 8:
        case 36:
          width = 1.05;
          break;
        case 9:
          u = attack ? (cycle - 100) * 0.08 : 0;
          v = 0.55 + 0.27 * abs(sin(4 * r));
          break;
        case 11:
        case 15:
        case 43:
        case 45:
          danger = false;
          v = 1.6 + 0.32 * w;
          if (abs(dx) < 3 && attack && (id !== 43 || s.grounded))
            a.push = wind =
              id === 43 ? -0.6 : id === 15 ? 0.45 * w : id === 45 ? -0.48 : 0.6;
          break;
        case 12:
        case 22:
        case 47:
          v = 1.2 + 0.95 * w;
          u = id === 47 ? 1.4 * cos(r) : 0;
          danger = false;
          a.spring = true;
          bounce ||= s.grounded && abs(dx - u) < 0.72 && h < 1;
          break;
        case 13:
          u = 2 * w;
          v = 0.55 + 1.4 * abs(w);
          danger = age > 45;
          break;
        case 14:
          v = a.height;
          u = attack ? (cycle - 100) * 0.13 : -3.25;
          break;
        case 16:
          v = 0.46 + 1.55 * abs(sin(2 * r - 1.05));
          danger = age > 45;
          break;
        case 18:
        case 42:
          a.wave = attack
            ? ((cycle - 75) % (id === 42 ? 25 : 50)) * (id === 42 ? 0.12 : 0.06)
            : 0;
          hit ||= attack && abs(abs(dx) - a.wave) < 0.37 && h < 0.75 && h > 0;
          v = 2.4;
          danger = false;
          break;
        case 19:
          width = attack ? 1.6 : 0.48;
          break;
        case 21:
          v = attack ? 3 - (cycle - 75) * 0.05 : 0.5 + (cycle % 75) / 30;
          u = -0.65;
          break;
        case 23:
          u = clamp(-1.6, 1.6, -dx);
          danger = age > 60;
          break;
        case 24:
          if (landed && abs(dx) < 2) a.target = dx;
          u = a.target;
          danger = cycle >= 90 && cycle < 125;
          v = danger ? 0.4 + abs(cycle - 110) * 0.08 : 2.8;
          break;
        case 25:
        case 48: {
          v = 1 + 0.4 * w;
          danger = false;
          u = 2 * w;
          const deck = course.shelves[a.deck],
            before = course.shelves[a.deck - 1];
          if (cycle < (id === 25 ? 115 : 145))
            a.bridge = [
              before[0] + before[2],
              deck[1],
              deck[0] - before[0] - before[2],
            ];
          break;
        }
        case 26:
          u = 2 * w;
          v = 0.55 - 0.45 * w;
          danger = cycle < 90 && age > 40;
          break;
        case 28:
        case 38:
          danger = false;
          v = 1.8;
          u = 1.7 * w;
          if (attack && abs(dx) < 2 && s.grounded) x *= 0.35;
          break;
        case 29:
          v = attack ? 1.9 : 3.1;
          tall = 1.45;
          break;
        case 31:
          u = 2 - (4 * cycle) / 180;
          danger = age > 45;
          break;
        case 32:
          u = attack
            ? clamp(-2, 2, (cycle - 100) * 0.1 * Math.sign(a.target || 1))
            : 0;
          break;
        case 33:
          v = 2 + w;
          danger = false;
          if (abs(dx) < 2) slide = x;
          break;
        case 34:
          v =
            cycle < 75 ? 3 : attack ? max(0.42, 3 - (cycle - 75) * 0.16) : 0.42;
          break;
        case 35:
          u = 1.6 * w;
          v = 0.31;
          danger = attack && dx < u && dx > -2;
          width = 2;
          break;
        case 37:
          u = attack ? (cycle - 100) * 0.08 : -2;
          v = 0.39 + (attack ? 2 * cos(((cycle - 100) * PI) / 50) : 0);
          break;
        case 39:
          u = 1.6 * sin(r * 2);
          v = 0.4 + 1.3 * abs(cos(2 * r));
          danger = age > 90;
          break;
        case 41:
          u = 2 * sin(r * 3);
          v = 0.33;
          width = 1.15;
          break;
        case 44:
          v = 2.8;
          u = 2 * w;
          danger = false;
          if (abs(dx) < 2) a.push = wind = 0.46 * w;
          break;
        case 46:
          danger = cycle >= 75 && cycle < 125;
          v = danger ? 0.8 : 0.25;
          tall = danger ? 1.25 : 0.6;
          bounce ||= cycle >= 125 && near && s.grounded;
          break;
        case 49:
          u = a.trace[age % 90];
          a.trace[age % 90] = clamp(-2.4, 2.4, dx);
          danger = age >= 90;
          break;
        default:
          throw Error("Unknown enemy " + id);
      }
      a.px = a.x + u;
      a.py = top + v;
      a.active = danger && age >= 54;
      a.width = width;
      a.tall = tall;
      hit ||= a.active && abs(dx - u) < width && abs(h - v) < tall;
    }
    if (hit && !grace) {
      // Send contact through the Engine recovery path so the flag and score survive.
      game.engine.n.actionLocomotion.update({
        position: { x: -1, y: -6, z: 0 },
        velocity: { x: 0, y: -1, z: 0 },
      });
      grace = 90;
    }
    return { x: clamp(-1, 1, x + wind), bounce: bounce && !hit };
  }
  return {
    advance,
    reset,
    actors,
    cleared,
    get grace() {
      return grace;
    },
    get completed() {
      return completed;
    },
  };
}
