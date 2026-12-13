// Run only with trusted local builds. This tests the Android JS adapter on V8.
import { TextEncoder } from "node:util";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";

const routes = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.equal(routes.length, 10);
const extract = (apk) => execFileSync("unzip", ["-p", apk, "assets/game.js"], {
  maxBuffer: 8 << 20,
});
const code = extract(process.argv[3]);
assert.ok(code.equals(extract(process.argv[4])));
const host = Object.assign(globalThis, {
  utf8: (s) => new TextEncoder().encode(s).buffer,
  lagoonDigest: (bytes) => createHash("sha256").update(new Uint8Array(bytes)).digest("hex"),
});
vm.runInThisContext(code.toString());
function step(dt, x = 0, jump = 0) {
  const frame = host.advance(dt, x, jump, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0);
  return Array.from(new Float32Array(frame).slice(-5));
}
for (const [i, route] of routes.entries()) {
  step(0, 0, 1);
  step(0);
  let tail;
  for (const [x, jump] of route) tail = step(1 / 60, x, jump);
  const [tick, stars, jumps, falls, won] = tail;
  console.log({ level: i + 1, tick, stars, jumps, falls, won });
  assert.deepEqual([stars, falls, won], [3, 0, 1]);
  assert.equal(JSON.parse(host.nextSave).cleared, i + 1);
  for (let j = 0; j < 36; j++) step(1 / 60);
  step(1 / 60, 0, 1);
  step(0);
}
