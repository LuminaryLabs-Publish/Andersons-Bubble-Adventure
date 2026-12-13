import { padX, trials } from "../encounters.js";
const { sin, cos, abs, PI } = Math;
// One recipe per creature. Parts share the same seven instanced meshes on both hosts.
const recipes = [
  "drop snail cap fish bell",
  "crab whale shell slug king",
  "pear seed kite bird mole",
  "berry coil bat twin maestro",
  "gecko facet mink stone eel",
  "gear pup owl spider keeper",
  "sled ram finch imp seal",
  "wisp frog lamp hare moon",
  "stoat toad gull pulley yak",
  "beetle otter weaver fox sun",
]
  .join(" ")
  .split(" ");
const colors = [
  0x2cbdec, 0xff895a, 0xf2488d, 0x8368fa, 0xfdb429, 0x3cd9b5, 0x9b67ee,
];
export function drawCast(add, group, cam, t) {
  for (const a of group.actors) {
    if (!a.visible || !Number.isFinite(a.px)) continue;
    const { id, active } = a,
      x = a.px - cam - 8.5,
      y = a.py - 3.6,
      kind = recipes[id - 1],
      boss = trials[id];
    if (abs(x) > 10 && !boss) continue;
    const q = sin(t * 7 + id),
      wave = sin(t * 12),
      paint = colors[(id * 3) % 7],
      cream = 0xfff2cf,
      ink = 0x36205f,
      c = a.cleared ? 0x40ffd5 : active ? 0xff4469 : paint,
      scale =
        (boss ? 1.65 : 1) *
        Math.min(1, Math.max(0.1, (10 - abs(x)) * 1.2)) *
        (a.cleared ? 0.55 : 1);
    const part = (k, X, Y, Z, w, h, d, col, rot = 0, ry = 0) =>
      add(
        k,
        x + X * scale,
        y + Y * scale,
        Z * scale,
        w * scale,
        h * scale,
        d * scale,
        col,
        ry,
        rot,
      );
    const orb = (X, Y, Z, r, col) => part(6, X, Y, Z, r, r, r, col);
    const pair = (fn) => {
      fn(-1);
      fn(1);
    };
    const wing = (sign) =>
      part(
        0,
        sign * 0.53,
        0.18 + wave * 0.12,
        0,
        0.36,
        0.12,
        0.18,
        cream,
        sign * wave * 0.6,
      );
    const ear = (sign) =>
      part(6, sign * 0.26, 0.41, 0.02, 0.13, 0.28, 0.14, c, -sign * 0.35);
    const wheel = () => part(2, 0, 0, 0.04, 0.61, 0.61, 0.72, cream, t);
    const tail = () =>
      part(0, -0.55, 0.1 * q, -0.08, 0.35, 0.15, 0.14, cream, 0.43 * q);
    const pulse =
      a.phase === 1
        ? -0.055 * abs(wave)
        : a.phase === 2
          ? 0.06
          : a.phase === 3
            ? 0.03 * q
            : 0;
    part(0, 0, 0, 0, 0.46 - pulse, 0.42 + q * 0.025 + pulse, 0.38, c);
    if (a.spring) add(5, x, y + 0.6, 0.1, 0.29, 0.23, 0.26, 0x36ffd6, 0, 0, 1);
    pair((d) => {
      orb(0.22 * d, -0.34 + 0.05 * d * q, 0.1, 0.123, ink);
    });
    switch (kind) {
      case "drop":
        orb(0, 0.39, 0.01, 0.17, paint);
        orb(0.08, 0.55, 0, 0.075, cream);
        break;
      case "snail":
      case "lamp":
      case "slug":
        orb(-0.32, 0.16, -0.15, 0.42, 0xffbf46);
        part(2, -0.36, 0.18, 0.25, 0.25, 0.25, 0.43, cream);
        pair((d) => {
          part(1, d * 0.18, 0.47, 0, 0.028, 0.23, 0.03, ink, -d * 0.18);
          orb(d * 0.23, 0.69, 0, 0.1, kind === "lamp" ? 0xfffc66 : c);
        });
        if (kind === "slug") orb(-0.62, 0.59, 0, 0.16, 0x66ffff);
        break;
      case "cap":
      case "berry":
      case "coil":
        part(
          0,
          0,
          0.28,
          0.02,
          0.66,
          0.25 + q * 0.05,
          0.45,
          kind === "berry" ? 0xf3386e : 0xff81da,
        );
        for (let j = -1; j <= 1; j++) orb(j * 0.29, 0.35, 0.39, 0.085, cream);
        if (kind === "coil")
          for (let j = 0; j < 3; j++)
            part(2, 0, -0.24 + j * 0.18, 0, 0.58, 0.1, 0.4, 0xffea4b);
        break;
      case "fish":
      case "whale":
      case "seal":
        tail();
        pair(wing);
        if (kind === "whale") orb(0, 0.43, 0, 0.14, 0x42c3ff);
        if (kind === "fish") part(3, -0.63, 0.08, 0, 0.23, 0.25, 0.27, c, q);
        break;
      case "bell":
      case "bat":
      case "bird":
      case "finch":
      case "gull":
        pair(wing);
        if (kind === "bat") pair(ear);
        if (kind === "bell") orb(0, -0.45, 0, 0.15, 0xffcf24);
        if (kind === "bird" || kind === "gull")
          part(
            1,
            0,
            -0.05,
            0.45,
            kind === "bird" ? 0.09 : 0.2,
            0.07,
            0.27,
            0xffae36,
          );
        if (kind === "finch") part(1, 0, 0.36, 0, 0.46, 0.1, 0.26, cream);
        break;
      case "crab":
      case "facet":
      case "king":
        pair((d) => {
          orb(d * 0.56, 0.12 + 0.12 * q, 0.02, 0.22, c);
          orb(d * 0.68, 0.28 + 0.11 * q, 0.02, 0.11, cream);
        });
        if (kind === "facet")
          part(4, 0, 0.32, 0, 0.52, 0.17, 0.48, 0x69fff3, q * 0.3);
        break;
      case "shell":
      case "beetle":
        pair((d) =>
          part(
            0,
            0.28 * d,
            0.25,
            0.03,
            0.31,
            0.32,
            0.35,
            cream,
            d * (active ? 0.95 : 0.22),
          ),
        );
        break;
      case "pear":
      case "seed":
      case "wisp":
        part(0, 0.12, 0.54, 0.05, 0.26, 0.11, 0.13, 0x71ee58, 0.57);
        if (kind === "seed")
          for (let j = 0; j < 8; j++)
            orb(
              0.46 * cos(j * 0.785),
              0.46 * sin(j * 0.785),
              -0.1,
              0.18,
              cream,
            );
        if (kind === "wisp") wheel();
        break;
      case "kite":
        part(1, 0, 0, -0.1, 0.52, 0.52, 0.1, 0xff677f, PI / 4);
        pair(ear);
        break;
      case "mole":
      case "pup":
      case "owl":
      case "otter":
        pair((d) => {
          orb(0.32 * d, 0.31, 0, 0.18, c);
          part(2, d * 0.17, 0.05, 0.36, 0.14, 0.14, 0.25, cream);
        });
        if (kind === "pup") part(1, 0, -0.46, 0, 0.26, 0.24, 0.24, ink);
        if (kind === "owl") pair(wing);
        if (kind === "otter") wheel();
        break;
      case "twin":
        pair((d) => orb(d * (active ? 1 : 0.48), 0.01, 0, 0.28, paint));
        part(1, 0, 0, 0, active ? 1 : 0.5, 0.08, 0.08, cream);
        break;
      case "gecko":
      case "mink":
      case "stoat":
      case "fox":
        tail();
        pair(ear);
        if (kind === "gecko") pair(wing);
        if (kind === "fox")
          part(0, -0.65, 0.28, -0.12, 0.41, 0.16, 0.16, c, -0.6);
        if (kind === "stoat") part(3, 0, 0.46, 0, 0.19, 0.24, 0.3, 0xffd828, t);
        break;
      case "stone":
      case "imp":
        part(
          4,
          0,
          0.28,
          0,
          0.38,
          0.32,
          0.36,
          cream,
          kind === "imp" ? PI : 0,
          t,
        );
        break;
      case "eel":
        for (let j = 0; j < 6; j++)
          orb(
            -0.39 - j * 0.15,
            0.19 * sin(t * 5 + j),
            -0.2,
            0.2 - 0.02 * j,
            colors[j],
          );
        break;
      case "gear":
      case "keeper":
      case "sun":
        wheel();
        for (let j = 0; j < 10; j++) {
          let r = t + (j * PI) / 5;
          part(
            kind === "sun" ? 3 : 1,
            0.67 * cos(r),
            0.67 * sin(r),
            0,
            0.13,
            0.11,
            0.15,
            0xffb824,
            r,
          );
        }
        break;
      case "spider":
      case "weaver":
      case "pulley":
        for (let j = 0; j < 3; j++)
          pair((d) =>
            part(
              1,
              d * 0.47,
              0.2 * j - 0.18,
              0,
              0.27,
              0.045,
              0.05,
              kind === "weaver" ? cream : ink,
              d * (0.4 * j - 0.4 + 0.15 * q),
            ),
          );
        part(1, 0, 1.6, -0.16, 0.02, 1.36, 0.02, cream);
        if (kind === "pulley") wheel();
        break;
      case "sled":
        part(1, 0, -0.36, 0, 0.72, 0.085, 0.29, cream);
        break;
      case "ram":
      case "yak":
        pair((d) => {
          part(2, d * 0.42, 0.29, 0.02, 0.23, 0.23, 0.67, cream);
          if (kind === "yak") orb(d * 0.26, 0.31, 0.13, 0.23, ink);
        });
        break;
      case "frog":
      case "toad":
        pair((d) => orb(d * 0.25, 0.29, 0.05, 0.18, 0x81ec72));
        part(0, 0, -0.18, 0.28, kind === "toad" ? 0.4 : 0.32, 0.18, 0.1, cream);
        break;
      case "hare":
        pair((d) =>
          part(0, 0.19 * d, 0.61, 0, 0.11, 0.42, 0.11, cream, 0.12 * d * q),
        );
        break;
      case "moon":
        part(2, -0.2, 0.09, 0, 0.63, 0.63, 1.6, 0xffe266);
        break;
      case "maestro":
        part(1, 0.54, 0.23, 0.18, 0.03, 0.44, 0.03, cream, q);
        break;
    }
    pair((d) => {
      orb(d * 0.16, 0.05, 0.36, 0.082, ink);
      orb(d * 0.16 - 0.02, 0.08, 0.43, 0.026, 0xffffff);
    });
    if (a.phase === 1 && !a.cleared) {
      part(1, 0, 0.88, 0.14, 0.045, 0.12, 0.04, 0xff3458);
      orb(0, 0.67, 0.14, 0.05, 0xff3458);
    }
    if (active && !boss)
      add(2, x, y, 0.1, a.width, a.tall, 0.22, 0xff3155, 0, 0, 1);
    if (a.bridge) {
      const [l, b, w] = a.bridge;
      add(1, l + w / 2 - cam - 8.5, b - 3.66, 0, w / 2, 0.06, 0.65, 0x5cffee);
    }
    if (a.jet) add(1, x, y, 0, 0.15, 1.25, 0.12, 0x47deff);
    if (a.push)
      for (let j = 0; j < 3; j++)
        add(
          1,
          x + j * 0.6 * Math.sign(a.push),
          y - 0.5 + j * 0.2,
          0,
          0.36,
          0.035,
          0.03,
          cream,
        );
    if (a.wave)
      pair((d) =>
        add(2, x + d * a.wave, a.top - 3.4, 0, 0.22, 0.22, 0.4, 0xff525a),
      );
    if (boss) {
      for (let j = 0; j < 3; j++) {
        const px = padX(a, j) - cam - 8.5,
          on = j === a.next;
        add(
          1,
          px,
          a.top - 3.55,
          0.03,
          1.05,
          0.08,
          0.8,
          on ? (active ? 0xff3756 : 0x42ff9b) : 0x806399,
        );
        if (on)
          add(
            3,
            px,
            a.top - 2.5 + 0.11 * q,
            -0.5,
            0.29,
            0.29,
            0.25,
            active ? 0xff3756 : 0xffdf19,
            t,
          );
      }
      if (active) {
        if (id === 30 || (id === 50 && group.completed > 0))
          add(
            1,
            x + (((a.age - 1) % 180) - 100) * 0.18,
            a.top - 3.34,
            0,
            0.55,
            0.24,
            0.22,
            0xff3765,
          );
        else
          for (let j = -4; j < 4; j += 0.25)
            if (Math.abs(j + 3 - a.next * 3) > 1.1)
              add(
                1,
                x + j,
                a.top - 3.34,
                0,
                0.13,
                0.24,
                0.22,
                0xff3765,
                0,
                0,
                2,
              );
      }
      if (!a.cleared)
        for (let j = 0; j < boss.length; j++) {
          const angle = (j - (boss.length - 1) * 0.5) * 0.58;
          part(
            3,
            0.65 * sin(angle),
            0.65 * cos(angle),
            0,
            0.17,
            0.23,
            0.23,
            j < group.completed ? 0x45ffd0 : 0xffd72c,
            angle,
          );
        }
      else wheel();
    }
  }
}
export function scenery(add, c, cam, t) {
  for (let i = 0; i < 7; i++) {
    let x = i * 4 - 12 - ((cam * 0.3) % 4),
      y = -2 + sin(i * 3) * 1.2,
      z = -7 - (i % 2) * 3,
      n = c.number;
    const obj = (k, dx, dy, w, h, col, rz = 0) =>
      add(k, x + dx, y + dy, z, w, h, 0.53, col, 0, rz);
    if (n === 1 || n === 3 || n === 4) {
      obj(0, 0, -1.8, 1.67, 0.48, c.rock);
      obj(1, 0, 0, 0.14, 1.8, c.rock);
      obj(0, 0, 1.6, 1.28, n === 4 ? 0.65 : 1.32, c.cap);
      obj(0, 0.52, 1.4, 0.43, 0.48, c.accent);
    }
    if (n === 2 || n === 8) {
      obj(0, 0, 0, 1.6, 0.26, c.cap);
      obj(1, 0, 0.92, 0.06, 0.94, c.rock);
      obj(n === 8 ? 1 : 6, 0, 1.95, 0.38, 0.52, c.accent);
    }
    if (n === 5 || n === 7)
      for (let j = -1; j <= 1; j++)
        obj(
          4,
          j * 0.65,
          0,
          0.49,
          2.4 - j * 0.67,
          j ? c.cap : c.accent,
          PI + j * 0.25,
        );
    if (n === 6 || n === 10) {
      obj(2, 0, 1, 1.3, 1.3, c.accent);
      for (let j = 0; j < 6; j++)
        obj(1, 0, 1, 0.08, 1.38, c.cap, t * 0.35 + (j * PI) / 6);
    }
    if (n === 9) {
      obj(1, 0, 0, 0.3, 2.7, c.rock);
      obj(2, 0, 2.8, 0.57, 0.57, c.cap);
      obj(1, 2, 2.8, 2, 0.035, c.accent);
    }
  }
}
