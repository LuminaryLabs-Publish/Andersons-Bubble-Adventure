import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { campaign, nodeAt } from "../src/campaign.js";
import { questDeviceProfiles, questDeviceProfileIds } from "../tools/quest-profiles.js";

test("Quest 2 and Quest 3 resolve to one ARM64 OpenXR APK profile", () => {
  assert.deepEqual(questDeviceProfileIds, ["quest-2", "quest-3"]);
  assert.deepEqual(questDeviceProfiles.map((p) => p.packaging.supportedDevices[0]), ["quest2", "quest3"]);
  assert.ok(questDeviceProfiles.every((p) => p.target === "android-xr" && p.architecture === "arm64-v8a"));
  assert.ok(questDeviceProfiles.every((p) => p.requiredCapabilities.includes("openxr") && p.requiredCapabilities.includes("opengles3")));
});

test("100-level world map fits the fixed native 12288-float scene ABI", () => {
  const app = campaign(null);
  const stream = app.draw(null);
  assert.equal(stream.buffer.byteLength, 12288 * Float32Array.BYTES_PER_ELEMENT);
  assert.ok(stream.length <= 12283);
  const instanceCount = stream.slice(0, 14).reduce((sum, count) => sum + count, 0);
  assert.ok(14 + 12 * instanceCount <= 12283);
  for (let i = 0; i < 100; i++) {
    const [x, y] = nodeAt(i);
    assert.ok(Math.abs(x) <= 8.5, "map node x fits board");
    assert.ok(Math.abs(y) <= 4.8, "map node y fits board");
  }
});

test("native QuickJS bridge and Android runtime agree on 15 input arguments", () => {
  const sim = readFileSync("hosts/android/sim.hpp", "utf8");
  const runtime = readFileSync("hosts/android/runtime.js", "utf8");
  const host = readFileSync("hosts/android/host.cpp", "utf8");
  assert.match(sim, /double args\[\] = \{dt,\s*i\.x,\s*i\.y,\s*i\.press,/);
  assert.match(sim, /JSValue av\[15\]/);
  assert.match(sim, /JS_Call\(ctx, fn, global, 15, av\)/);
  assert.match(runtime, /dt,\s*x,\s*y,\s*pressure/);
  assert.match(runtime, /y: axis\(y\)/);
  assert.match(host, /out\.y = st\.currentState\.y/);
});

test("Android package is built through the Build domain for both Quest profiles", () => {
  const build = readFileSync("tools/android.js", "utf8");
  assert.match(build, /createBuildDomain/);
  assert.match(build, /targetRegistry\.resolveDeviceProfiles\(questDeviceProfileIds\)/);
  assert.match(build, /deviceProfiles:\s*deviceResolution/);
  assert.match(build, /get\("android-xr"\)/);
  assert.match(build, /Andersons-Bubble-Adventure-Quest-2-3\.apk/);
});
