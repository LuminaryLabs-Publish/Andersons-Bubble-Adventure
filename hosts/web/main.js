import { campaign } from "../../src/campaign.js";
import { courses, names } from "../../src/courses.js";
import { unlock, toggle, score } from "./audio.js";
import { mat4, vec3 } from "gl-matrix";
import { stage, unit, heldJump, axis } from "../../src/scene/stage.js";
import { boardHit } from "../openxr/board.js";
import vs from "../../src/scene/board.vert";
import fs from "../../src/scene/board.frag";
import bytes from "../../.tmp/mesh.bin";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  notice = $("#notice");
const gl = canvas.getContext("webgl2", {
  alpha: false,
  antialias: true,
  xrCompatible: !!navigator.xr,
});
canvas.onwebglcontextlost = (e) => {
  e.preventDefault();
  notice.textContent = "Restoring graphics…";
};
canvas.onwebglcontextrestored = () => location.reload();
if (!gl) {
  notice.textContent = "WebGL 2 unavailable. Choose 2D.";
  throw Error("WebGL 2 required");
}
let stored;
try {
  stored = localStorage.getItem("sky-lagoon-v1");
} catch {}
const classic = new URLSearchParams(location.search).has("classic");
const g = classic
    ? stage()
    : campaign(stored, (s) => localStorage.setItem("sky-lagoon-v1", s)),
  program = gl.createProgram();
for (const [type, source] of [
  [gl.VERTEX_SHADER, vs],
  [gl.FRAGMENT_SHADER, fs],
]) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program, shader);
}
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS))
  throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const meshes = [],
  data = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
for (let i = 1; i < data.length; ) {
  const count = data[i++],
    vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    data.subarray(i, i + 6 * count),
    gl.STATIC_DRAW,
  );
  meshes.push({ count, vbo });
  i += count * 6;
}
const instances = gl.createBuffer(),
  vp = gl.getUniformLocation(program, "vp"),
  eye = gl.getUniformLocation(program, "eye");
for (let i = 0; i < 6; i++) {
  gl.enableVertexAttribArray(i);
  if (i >= 2) gl.vertexAttribDivisor(i, 1);
}
gl.enable(gl.DEPTH_TEST);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
function present(matrix, position, frame) {
  gl.uniformMatrix4fv(vp, false, matrix);
  gl.uniform3fv(eye, position);

  let off = 56;
  for (let i = 0; i < 14; i++) {
    if (i === 7) {
      gl.depthMask(false);
      gl.enable(gl.BLEND);
    }
    if (!frame[i]) continue;
    const mesh = meshes[i % 7];
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo);
    for (let k = 0; k < 2; k++)
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    for (let k = 0; k < 4; k++)
      gl.vertexAttribPointer(k + 2, 3, gl.FLOAT, false, 48, off + k * 12);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.count, frame[i]);
    off += frame[i] * 48;
  }
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}
const keys = new Set(),
  buttons = $("#pause");
let angle = 0,
  pitch = 0.17,
  zoom = 1,
  last = null,
  session = null,
  space,
  anchor = null,
  request,
  drag,
  click,
  aim = null,
  tap = false,
  grip = false,
  resetEdge = false,
  recenterEdge = false,
  adjust = 0;
const home = () => {
  angle = 0;
  pitch = 0.17;
  zoom = 1;
  anchor = null;
};
$("#resetView").onclick = home;
function reset() {
  g.reset();
  last = null;
}
function pause() {
  g.update(0, { pause: true, clear: true });
  last = null;
}
$("#reset").onclick = reset;
$("#map").onclick = () => {
  if (classic) location.href = "./index.html";
  else {
    clear();
    g.map();
    home();
  }
};
$("#audio").onclick = () =>
  ($("#audio").textContent = toggle() ? "Sound on" : "Muted");
for (const ev of ["pointerdown", "keydown"])
  addEventListener(ev, unlock, { once: true });

buttons.onclick = pause;
function press(key) {
  if (key === "KeyM") $("#map").click();
  if (key === "Escape" && !classic) $("#map").click();
  if (key === "KeyP") pause();
  if (key === "KeyR") reset();
  if (key === "KeyC") home();
  if (["Space", "ArrowUp", "KeyW"].includes(key) && g.state.status !== "map") tap = true;
  keys.add(key);
}
onkeydown = (e) => {
  if (e.code === "Space") e.preventDefault();
  if (!e.repeat && !e.ctrlKey && !e.metaKey) press(e.code);
};
onkeyup = (e) => keys.delete(e.code);
function clear() {
  keys.clear();
  tap = click = grip = false;
  aim = null;
  last = null;
  g.update(0, { clear: true });
}
onblur = () => {
  clear();
  if (!session && !g.paused && g.state.status === "playing") pause();
};
for (const b of document.querySelectorAll("[data-key]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    press(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
}
let inverse;
function hit(o, d) {
  const h = boardHit({ valid: true, origin: o, direction: d }, [0, 0, 0]);
  return h ? [((h[0] - 0.5) * 1.6) / unit, ((0.5 - h[1]) * 0.9) / unit] : null;
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, angle, pitch];
};
canvas.onpointermove = (e) => {
  if (drag) {
    angle = drag[2] + (e.clientX - drag[0]) * 0.006;
    pitch = Math.max(
      -0.65,
      Math.min(1.2, drag[3] + (e.clientY - drag[1]) * 0.006),
    );
  }
};
canvas.onpointerup = (e) => {
  if (
    drag &&
    inverse &&
    Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) < 6
  ) {
    let pt = (z) =>
        vec3.transformMat4(
          [],
          [
            (e.clientX / innerWidth) * 2 - 1,
            1 - (e.clientY / innerHeight) * 2,
            z,
          ],
          inverse,
        ),
      o = pt(-1);
    aim = hit(o, vec3.sub([], pt(1), o));
    click = true;
  }
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
canvas.onwheel = (e) =>
  (zoom = Math.min(2, Math.max(0.48, zoom * Math.exp(e.deltaY * 0.001))));
function inputs(frame, pose) {
  let x =
      +!!(keys.has("KeyD") || keys.has("ArrowRight")) -
      +!!(keys.has("KeyA") || keys.has("ArrowLeft")),
    y = g.state.status === "map"
      ? +!!(keys.has("ArrowUp") || keys.has("KeyW")) - +!!(keys.has("ArrowDown") || keys.has("KeyS"))
      : 0,
    pressure = 0,
    fire = click,
    restart = false,
    center = false;
  if (frame) {
    if (!anchor) {
      const m = pose.transform.matrix,
        yaw = Math.atan2(m[8], m[10]);
      anchor = mat4.fromYRotation(mat4.create(), yaw);
      mat4.translate(anchor, anchor, [0, 0, -2]);
      anchor[12] += m[12];
      anchor[13] = m[13] + adjust;
      anchor[14] += m[14];
    }
    aim = null;
  }
  const pads = frame
    ? [...session.inputSources]
    : Array.from(navigator.getGamepads?.() || [])
        .filter(Boolean)
        .map((gamepad) => ({ gamepad }));
  for (const source of pads) {
    const pad = source.gamepad;
    if (!pad) continue;
    const b = (i) => pad.buttons[i]?.value || 0;
    const move = axis(pad.axes[frame ? 2 : 0] || 0);
    if (Math.abs(move) > Math.abs(x)) x = move;
    const vertical = -axis(pad.axes[frame ? 3 : 1] || 0);
    if (g.state.status === "map" && Math.abs(vertical) > Math.abs(y)) y = vertical;
    pressure = Math.max(pressure, b(0), b(frame ? 1 : 6), b(frame ? 4 : 7));
    restart ||= frame
      ? source.handedness === "right" && b(3) > 0.5
      : b(9) > 0.5;
    center ||= frame ? source.handedness === "left" && b(3) > 0.5 : b(8) > 0.5;
    if (frame) {
      const ray = frame.getPose(source.targetRaySpace, space);
      if (
        !ray ||
        ray.emulatedPosition ||
        source.targetRayMode !== "tracked-pointer"
      )
        continue;
      const m = mat4.multiply(
        [],
        mat4.invert([], anchor),
        ray.transform.matrix,
      );
      const pos = hit([m[12], m[13], m[14]], [-m[8], -m[9], -m[10]]);
      if (pos && (!aim || source.handedness === "right" || b(5) > 0.5) && !fire)
        aim = pos;
      if (b(5) > 0.5 && pos) {
        fire = true;
        aim = pos;
      }
      const adjustY = axis(pad.axes[3] || 0);
      if (g.state.status === "map" && Math.abs(adjustY) > Math.abs(y)) y = -adjustY;
      if (g.state.status !== "map" && source.handedness === "left" && adjustY) {
        const prev = adjust;
        adjust = Math.min(0.6, Math.max(-0.6, adjust - adjustY * 0.007));
        anchor[13] += adjust - prev;
      }
    }
  }
  if (center && !recenterEdge && frame) anchor = null;
  recenterEdge = center;
  if (restart && !resetEdge) {
    if (classic) reset();
    else {
      g.map();
      home();
    }
  }
  resetEdge = restart;
  grip = heldJump(grip, pressure);
  const jump =
    tap || keys.has("Space") || keys.has("KeyW") || keys.has("ArrowUp") || grip;
  tap = click = false;
  return { x, y, jump, click: fire, aim };
}
function render(now, frame) {
  if (!!frame !== !!session) return;
  if (session) session.requestAnimationFrame(render);
  else request = requestAnimationFrame(render);
  const pose = frame?.getViewerPose(space);
  if (frame && (!pose || session.visibilityState !== "visible")) {
    clear();
    return;
  }
  const input = inputs(frame, pose);
  if (frame && !anchor) return;
  g.update(last === null ? 0 : (now - last) / 1000, input);
  last = now;
  score(g);
  const stream = g.draw(frame ? aim : null);
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  gl.bufferData(gl.ARRAY_BUFFER, stream, gl.DYNAMIC_DRAW);
  if (frame) {
    const layer = session.renderState.baseLayer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const model = mat4.scale([], anchor, [unit, unit, unit]);
    for (const view of pose.views) {
      const v = layer.getViewport(view);
      gl.viewport(v.x, v.y, v.width, v.height);
      const mv = mat4.multiply([], view.transform.inverse.matrix, model);
      present(
        mat4.multiply([], view.projectionMatrix, mv),
        mat4.invert([], mv).slice(12, 15),
        stream,
      );
    }
    return;
  }
  const ratio = Math.min(devicePixelRatio, 2, 1800 / innerWidth);
  const w = Math.round(innerWidth * ratio),
    h = Math.round(innerHeight * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const distance = Math.max(12, (20 * h) / w) * zoom;
  const pos = [
    Math.sin(angle) * distance * Math.cos(pitch),
    Math.sin(pitch) * distance,
    Math.cos(angle) * distance * Math.cos(pitch),
  ];
  const matrix = mat4.multiply(
    [],
    mat4.perspective([], 1, w / h, 0.09, 300),
    mat4.lookAt([], pos, [0, 0, 0], [0, 1, 0]),
  );
  inverse = mat4.invert([], matrix);
  present(matrix, pos, stream);
  const s = g.state,
    status = g.paused ? "paused" : s.status;
  Object.assign(canvas.dataset, {
    score: s.score,
    jumps: s.jumps,
    status,
    respawns: s.respawns,
    bubbles: g.effects,
    tick: g.tick,
  });
  $("#stars").textContent = "★".repeat(s.score) + "☆".repeat(3 - s.score);
  const course = courses[g.selected];
  $("#level").textContent = classic
    ? "Sky Lagoon"
    : g.selected + 1 + " · " + course.name;
  if (status === "map") {
    $("#stars").textContent = "★ " + g.cleared * 3 + " / 300";
    notice.textContent = g.saveError
      ? "Save unavailable · Play this session"
      : g.cleared === 100
        ? "Rainbow restored! Choose an island"
        : "Select a glowing island or jump to play";
    $("#hint").textContent = "← → ↑ ↓ Choose level　 Space Play　 Click to select";
    buttons.hidden = true;
    return;
  }
  buttons.hidden = false;
  $("#hint").textContent = "← → Move　 Space Jump　 M Map　 Drag Orbit";
  buttons.textContent = g.paused ? "Resume" : "Pause";
  notice.textContent = g.paused
    ? "Paused"
    : s.status === "won"
      ? classic
        ? "Lagoon cleared!"
        : (g.saveError ? "Save unavailable" : "Island cleared!") +
          " · Jump for map"
      : s.status === "lost"
        ? "Time’s up"
        : s.secondsLeft <= 30
          ? s.secondsLeft + " s"
          : s.elapsed < 4
            ? classic
              ? "Collect three stars and reach the ring"
              : course.tip
            : !classic &&
                g.level.actors.actors[4].visible &&
                !g.level.actors.cleared()
              ? names[course.number * 5 - 1] +
                " · Land on the glowing pad when safe"
              : "";
}
const vr = $("#vr");
if (navigator.xr)
  navigator.xr
    .isSessionSupported("immersive-vr")
    .then((ok) => (vr.hidden = !ok))
    .catch(() => {});
vr.onclick = async () => {
  if (session) return session.end();
  let next;
  try {
    next = await navigator.xr.requestSession("immersive-vr", {
      optionalFeatures: ["local-floor"],
    });
    await gl.makeXRCompatible();
    space = await next
      .requestReferenceSpace("local-floor")
      .catch(() => next.requestReferenceSpace("local"));
    next.updateRenderState({
      baseLayer: new XRWebGLLayer(next, gl),
      depthNear: 0.04,
      depthFar: 35,
    });
    cancelAnimationFrame(request);
    session = next;
    anchor = null;
    clear();
    if (g.paused) pause();
    vr.textContent = "Exit VR";
    space.onreset = () => (anchor = null);
    session.onend = () => {
      session = null;
      clear();
      vr.textContent = "Enter VR";
      request = requestAnimationFrame(render);
    };
    session.requestAnimationFrame(render);
  } catch (e) {
    await next?.end().catch(() => {});
    vr.textContent = "Retry VR";
    console.error(e);
  }
};
request = requestAnimationFrame(render);
