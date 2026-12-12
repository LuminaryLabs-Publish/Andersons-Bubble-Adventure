import { shelves, pearls, checkpoint, finish } from "./game.js";
export function painter(c, touch) {
  const tau = Math.PI * 2;
  function gradient(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    return g;
  }
  function fill(color, line, width = 2) {
    c.fillStyle = color;
    c.fill();
    if (line) {
      c.lineWidth = width;
      c.strokeStyle = line;
      c.stroke();
    }
  }
  function box(x, y, w, h, r, ...colors) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(...colors);
  }
  function oval(x, y, w, h, ...colors) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    fill(...colors);
  }
  function dot(x, y, r, ...colors) {
    oval(x, y, r, r, ...colors);
  }
  function label(str, x, y, size, color = "white", align = "center") {
    c.font = "900 " + size + 'px "Trebuchet MS",system-ui,sans-serif';
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  function star(x, y, r, n = 5, color = "#ffe650", line = "#fffac4") {
    c.beginPath();
    for (let j = 0; j < n * 2; j++) {
      let a = (j * Math.PI) / n,
        d = j % 2 ? r * (n === 4 ? 0.25 : 0.54) : r;
      c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
    }
    c.closePath();
    fill(color, line, r * 0.11);
  }
  function bubble(x, y, r) {
    const g = c.createRadialGradient(x - r * 0.2, y - r * 0.3, 1, x, y, r);
    g.addColorStop(0, "#ffffff03");
    g.addColorStop(0.78, "#99fcff22");
    g.addColorStop(1, "#fff1ff70");
    dot(x, y, r, g, "#f4ffffaa", 1.6);
    oval(x - r * 0.39, y - r * 0.58, r * 0.24, r * 0.11, "#ffffffcc");
    dot(x + r * 0.56, y + r * 0.42, r * 0.085, "#fff");
  }
  function cloud(x, y, s, color) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    for (let [a, b, r] of [
      [0, 0, 46],
      [59, -28, 62],
      [119, -5, 44],
      [153, 12, 28],
    ])
      dot(a, b, r, color);
    box(-46, -1, 226, 45, 23, color);
    c.restore();
  }
  function island(x, y, w, i) {
    const moving = i === 3;
    box(
      x + 5,
      y + 10,
      w - 10,
      64,
      30,
      gradient(y, 70, "#5452c4", "#623ab4", "#352778"),
      "#30276f",
      5,
    );
    for (let j = 28; j < w - 18; j += 31) {
      const l = 16 + Math.sin(j * 12) * 9;
      box(x + j - 9, y + 44, 18, l, 9, "#8969df");
      dot(x + j, y + 48, 3, "#be9eff");
    }
    box(x - 3, y, w + 6, 44, 22, moving ? "#ff6593" : "#1d9ece", "#312773", 5);
    box(
      x - 2,
      y + 1,
      w + 4,
      31,
      16,
      moving
        ? gradient(y, 32, "#fff197", "#ff9859")
        : gradient(y, 30, "#cdfff7", "#48f2cd"),
      "#f1ffff",
      3,
    );
    box(x + 14, y + 7, w * 0.36, 5, 3, "#ffffffcc");
    if (moving) label("‹   ›", x + w / 2, y + 24, 24, "#913568");
    else
      for (let a = w - 48; a < w - 15; a += 15) dot(x + a, y + 15, 4, "#fff9");
  }
  function pip(x, y, face, air, t, moving) {
    c.save();
    c.translate(x, y);
    c.scale(face, 1);
    const bounce = air ? 0 : Math.sin(t * (moving ? 24 : 4));
    c.rotate(air ? 0.14 : bounce * 0.04);
    c.scale(1 - bounce * 0.025, 1 + bounce * 0.025);
    for (let s of [-1, 1]) {
      oval(s * 15, 26 + 4 * s * bounce, 13, 8, "#ff669a", "#4c276e", 3);
      c.save();
      c.translate(s * 12, -18);
      c.rotate(s * 0.31 - 0.15);
      oval(0, -12, 10, 18, "#ff91bc", "#552f76", 3);
      oval(0, -14, 5, 12, "#ffe5ee");
      c.restore();
    }
    dot(
      0,
      0,
      32,
      gradient(-34, 65, "white", "#ffecfe", "#ed93e8"),
      "#45246f",
      4,
    );
    oval(4, 2, 26, 21, gradient(-18, 40, "#292058", "#634693"));
    for (let s of [-1, 1]) {
      oval(5 + s * 11, 1, 4, Math.sin(t * 2.5) > 0.994 ? 1 : 7, "white");
      oval(4 + s * 17, 9, 4, 2.5, "#ff8fc1");
    }
    c.beginPath();
    c.arc(5, 7, 4, 0, Math.PI);
    c.strokeStyle = "white";
    c.lineWidth = 2.5;
    c.stroke();
    oval(-14, -21, 7, 3, "white");
    c.restore();
  }
  return function draw(s, t, particles, face, moving) {
    c.lineJoin = "round";
    const [px, py] = s.position,
      cam = Math.max(0, Math.min(16, px - 5.3)),
      X = (x) => (x - cam) * 76 + 12,
      Y = (y) => 617 - y * 76;
    c.fillStyle = gradient(
      0,
      720,
      "#4937b7",
      "#626dee",
      "#66ceff",
      "#f3cbf9",
      "#fca1ce",
    );
    c.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 54; i++)
      star(
        (i * 439 + 1300 - cam * 6) % 1300,
        30 + ((i * 79) % 354),
        2 + 3 * (1 + Math.sin(i + t * 2)),
        4,
        "#fffc",
        null,
      );
    const sunX = 1010 - cam * 8;
    for (let r of [124, 103, 86]) dot(sunX, 206, r, "#fff4ce29");
    dot(sunX, 206, 73, gradient(130, 144, "#fffbd4", "#ffe897", "#ffbd99"));
    for (let i = 0; i < 9; i++)
      cloud(
        i * 254 - 150 - cam * 19,
        315 + Math.sin(i * 3.5) * 73,
        0.7 + (i % 3) * 0.35,
        "#eadbff9a",
      );
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 18; i++) {
        const x = i * 166 - cam * (25 + j * 12) - 60,
          y = 420 + 80 * Math.sin(i * 8 + j) + j * 100;
        box(
          x,
          y,
          198,
          520,
          99,
          gradient(
            y,
            320,
            ...(j ? ["#8f78e3", "#6652bf"] : ["#a8acfa", "#ffc8f2"]),
          ),
        );
        oval(x + 52, y + 51, 12, 22, "#fff2");
      }
    }
    for (let i = 0; i < 22; i++)
      bubble(
        ((i * 739 + 1560 - cam * 40) % 1500) - 50,
        710 - ((i * 179 + t * (7 + (i % 6))) % 760),
        6 + ((i * 23) % 36),
      );
    for (let i = 0; i < 15; i++)
      cloud(
        i * 149 - 70 - ((cam * 50) % 149),
        690 + Math.sin(i * 2 + t) * 12,
        1,
        "#b4aeff",
      );
    for (let i = 0; i < 15; i++)
      cloud(
        i * 146 - 90 - ((cam * 62) % 146),
        737 + Math.sin(i + t) * 14,
        1.08,
        "#eedbff",
      );
    for (const [i, [left, y, w]] of shelves.entries()) {
      const x = i === 3 ? (s.platforms.lift?.[0] ?? left) : left;
      if (X(x) > 1300 || X(x + w) < -30) continue;
      island(X(x), Y(y), w * 76, i);
      if (px >= x && px <= x + w && py >= y)
        oval(X(px), Y(y) + 7, 24, 6, "#2b288855");
    }
    const fx = X(checkpoint),
      fy = Y(3.5);
    box(fx - 3, fy - 100, 6, 100, 3, "white");
    dot(fx, fy - 103, 7, "#ffe66d");
    box(
      fx,
      fy - 96,
      50,
      32,
      7,
      s.checkpoint ? "#16daaf" : "#ea528f",
      "white",
      2,
    );
    label(s.checkpoint ? "✓" : "⚑", fx + 24, fy - 72, 21);
    const ready = s.score === pearls.length;
    oval(
      X(finish),
      Y(2.45),
      44,
      68,
      "#492980a0",
      ready ? "#68ffca" : "#d497ff",
      12,
    );
    label(ready ? "➜" : s.score + "/3", X(finish), Y(2.45) + 10, 27);
    pearls.forEach(([x, y], i) => {
      if (s.collected.includes("sun" + i)) return;
      const a = X(x),
        b = Y(y) + Math.sin(t * 3 + i) * 6;
      bubble(a, b, 34);
      star(a, b + 3, 25, 5, "#fa842f", "#ff9935");
      star(a, b, 25);
      star(a + 27, b - 24, 9, 4, "white");
    });

    for (let p of particles) {
      c.globalAlpha = Math.min(1, p.life * 3);
      bubble(X(p.x), Y(p.y), p.r);
      c.globalAlpha = 1;
    }
    pip(X(px), Y(py), face, !s.grounded, t, moving);
    const ink = "#241754c9";
    box(30, 26, 275, 62, 31, ink, "#ffffff55");
    dot(63, 57, 22, "#7655eb");
    label("01", 63, 64, 19);
    label("Sky Lagoon", 99, 66, 26, "white", "left");
    box(1080, 26, 170, 62, 31, ink, "#ffffff55");
    for (let i = 0; i < 3; i++)
      star(
        1117 + i * 48,
        57,
        18,
        5,
        i < s.score ? "#ffe450" : "#4e4089",
        i < s.score ? "#fffade" : "#a798d8",
      );
    if (s.secondsLeft <= 30) label(s.secondsLeft + " s", 640, 67, 24);
    if (!s.jumps && !s.respawns && s.elapsed < 10) {
      box(388, 28, 504, 56, 28, ink);
      label("Collect 3 stars and reach the ring", 640, 64, 22);
    }
    if (!touch && s.elapsed < 12) {
      box(365, 647, 550, 49, 24, ink);
      label(
        "←  →   Move      Space   Jump      P   Pause      R   Reset",
        640,
        679,
        17,
      );
    }
    if (s.paused || s.status !== "playing") {
      c.fillStyle = "#25154688";
      c.fillRect(0, 0, 1280, 720);
      box(372, 245, 536, 230, 45, "#34236a", "#d1bdff", 5);
      label(
        s.paused
          ? "Paused"
          : s.status === "won"
            ? "Lagoon cleared!"
            : "Time’s up",
        640,
        347,
        48,
      );
      label(
        s.paused ? "Press P or tap to resume" : "Press R or tap to play again",
        640,
        411,
        23,
        "#9cffe6",
      );
    }
  };
}
