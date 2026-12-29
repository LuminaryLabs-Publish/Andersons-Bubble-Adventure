import { digestPlugin, vectors } from "./digest.js";
import { stage as createStage } from "../src/scene/stage.js";
import { build } from "esbuild";
import { createBuildDomain } from "nexusengine/domains/build";
import { questDeviceProfiles, questDeviceProfileIds } from "./quest-profiles.js";
import {
  copyFileSync as cp,
  readFileSync as read,
  writeFileSync as write,
  existsSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { randomBytes, createHash } from "node:crypto";
const root = resolve(".tmp"),
  sdk = root + "/sdk",
  out = resolve("dist"),
  key = process.env.LAGOON_KEYSTORE || root + "/debug.p12";
const run = (exe, args, cwd = root) =>
  execFileSync(exe, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
mkdirSync(out, { recursive: true });
const password = root + "/debug-password";
if (!process.env.LAGOON_PASSWORD) {
  if (process.env.LAGOON_KEYSTORE)
    throw Error("Provide LAGOON_PASSWORD with the signing key");
  if (!existsSync(password))
    write(password, randomBytes(24).toString("hex"), { mode: 0o600 });
  process.env.LAGOON_PASSWORD = read(password, "utf8");
}
if (!existsSync(key)) {
  if (process.env.LAGOON_KEYSTORE) throw Error("Signing key not found");
  run("keytool", [
    "-genkeypair",
    "-alias",
    "lagoon",
    "-keystore",
    key,
    "-storepass:env",
    "LAGOON_PASSWORD",
    "-dname",
    "CN=Sky Lagoon Test, O=Luminary Labs",
    "-keyalg",
    "RSA",
    "-keysize",
    "3072",
    "-validity",
    "3650",
  ]);
}
const js = await build({
  plugins: [digestPlugin],
  entryPoints: ["hosts/android/runtime.js"],
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  write: false,
});
const payload =
  "globalThis.TextEncoder=class{encode(s){return new Uint8Array(utf8(String(s)))}};\n" +
  "for(const [n,h] of " +
  JSON.stringify(vectors) +
  '){if(lagoonDigest(utf8("a".repeat(n)))!==h)throw Error("Digest mismatch")}\n' +
  js.outputFiles[0].text;
write(root + "/game.js", payload);
const startup = createStage();
startup.update(0, { pause: true });
const splash = startup.draw(null);
const proof = {};
for (const device of ["Quest"]) {
  const id = "dev.luminarylabs.bubbly.campaign.quest",
    label = "Andersons Bubble Adventure · Quest 2 & 3";
  const stage = root + "/package-" + device,
    assets = stage + "/assets",
    libs = stage + "/lib/arm64-v8a",
    apk = out + "/Andersons-Bubble-Adventure-Quest-2-3.apk";
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  mkdirSync(libs, { recursive: true });
  const builder = async (ctx) => {
    const t = ctx.targetPlan.androidToolchain,
      app = ctx.targetPlan.androidApp;
    const manifest = `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${app.applicationId}" android:versionCode="${app.versionCode}" android:versionName="${app.versionName}">
 <uses-sdk android:minSdkVersion="${app.minSdk}" android:targetSdkVersion="${app.targetSdk}"/>
 <uses-feature android:name="android.hardware.vr.headtracking" android:version="1" android:required="true"/>
 <uses-feature android:glEsVersion="0x00030000" android:required="true"/>
 <uses-permission android:name="org.khronos.openxr.permission.OPENXR"/>
 <uses-permission android:name="org.khronos.openxr.permission.OPENXR_SYSTEM"/>
 <queries><provider android:authorities="org.khronos.openxr.runtime_broker;org.khronos.openxr.system_runtime_broker"/><intent><action android:name="org.khronos.openxr.OpenXRRuntimeService"/></intent><intent><action android:name="org.khronos.openxr.OpenXRApiLayerService"/></intent></queries>
 <application android:label="${app.label}" android:hasCode="false" android:extractNativeLibs="true" android:allowBackup="false" android:theme="@android:style/Theme.Black.NoTitleBar.Fullscreen">
 <meta-data android:name="com.oculus.supportedDevices" android:value="${app.supportedDevices.join("|")}"/>
 <activity android:name="android.app.NativeActivity" android:exported="true" android:resizeableActivity="false" android:screenOrientation="landscape" android:launchMode="singleTask" android:configChanges="density|keyboard|keyboardHidden|navigation|orientation|screenLayout|screenSize|uiMode">
 <meta-data android:name="android.app.lib_name" android:value="lagoon"/>
 <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/><category android:name="org.khronos.openxr.intent.category.IMMERSIVE_HMD"/>
 <category android:name="com.oculus.intent.category.VR"/>
 </intent-filter></activity></application></manifest>`;
    write(stage + "/AndroidManifest.xml", manifest);
    write(
      assets + "/start.bin",
      new Uint8Array(splash.buffer, 0, splash.byteLength),
    );
    write(assets + "/game.js", payload);
    cp(root + "/mesh.bin", assets + "/mesh.bin");
    for (const name of ["board.vert", "board.frag"])
      cp("src/scene/" + name, assets + "/" + name);
    write(
      assets + "/profile.txt",
      "Quest 2 + Quest 3 · 100 levels · left stick move/navigate · A/X or grip jump · B/Y bubble burst",
    );
    cp(root + "/obj/liblagoon.so", libs + "/liblagoon.so");
    cp(
      sdk + "/loader/jni/arm64-v8a/libopenxr_loader.so",
      libs + "/libopenxr_loader.so",
    );
    write(
      assets + "/licenses.txt",
      [
        "dist/NOTICE.txt",
        root + "/quickjs/LICENSE",
        sdk + "/loader/META-INF/LICENSE",
        sdk + "/android-ndk-r27c/sources/android/native_app_glue/NOTICE",
      ]
        .map((x) => read(x, "utf8"))
        .join("\n"),
    );
    run(
      t.aapt2,
      [
        "link",
        "-I",
        t.androidJar,
        "--manifest",
        "AndroidManifest.xml",
        "-A",
        "assets",
        "-o",
        "base.apk",
      ],
      stage,
    );
    run("zip", ["-qr", "base.apk", "lib"], stage);
    run(t.zipalign, ["-f", "-P", "16", "4", "base.apk", "aligned.apk"], stage);
    run(
      t.apksigner,
      [
        "sign",
        "--ks",
        key,
        "--ks-pass",
        "env:LAGOON_PASSWORD",
        "--out",
        apk,
        "aligned.apk",
      ],
      stage,
    );
    const cert = run(
      t.apksigner,
      ["verify", "--verbose", "--print-certs", apk],
      stage,
    );
    const desc = run(t.aapt2, ["dump", "badging", apk], stage);
    if (
      !desc.includes("name='" + id + "'") ||
      !desc.includes("android.app.NativeActivity") ||
      !desc.includes("arm64-v8a")
    )
      throw Error(desc);
    run("unzip", ["-tq", apk]);
    run(t.zipalign, ["-c", "-P", "16", "4", apk]);
    for (const path of [
      "assets/game.js",
      "assets/start.bin",
      "assets/mesh.bin",
      "assets/board.vert",
      "assets/board.frag",
      "lib/arm64-v8a/liblagoon.so",
      "lib/arm64-v8a/libopenxr_loader.so",
    ]) {
      const bytes = execFileSync("unzip", ["-p", apk, path], {
        maxBuffer: 16000000,
      });
      if (!bytes.equals(read(stage + "/" + path)))
        throw Error(path + " payload mismatch");
    }
    const packageValidation = {
      status: "package-proven",
      apkIntegrity: createHash("sha256").update(read(apk)).digest("hex"),
      certificate: cert
        .split("\n")
        .find((s) => s.includes("certificate SHA-256 digest")),
      id,
      hardware: false,
    };
    return { ok: true, packageValidation };
  };
  const domain = createBuildDomain({
    stateRoot: root,
    toolchainDiscovery: { timeoutMs: 30000 },
    deviceProfiles: questDeviceProfiles,
    targets: {
      androidXr: {
        androidApp: {
          applicationId: id,
          label,
          versionCode: 110,
          versionName: "0.11.0",
        },
        packageBuilder: builder,
      },
    },
  });
  const services = domain.services,
    provider = services.targetRegistry.get("android-xr"),
    deviceResolution = services.targetRegistry.resolveDeviceProfiles(questDeviceProfileIds);
  const targetPlan = provider.plan({
    executionSelection: { mode: "javascript" },
    deviceProfiles: deviceResolution,
    toolchains: services.toolchainDiscovery.discover(),
    javascriptFallback: {
      available:
        existsSync(root + "/obj/quickjs.o") &&
        existsSync(root + "/quickjs/quickjs.c"),
    },
    toolchainSources: services.toolchainSource.list(),
  });
  if (targetPlan.status !== "ready")
    throw Error(JSON.stringify(targetPlan.requirements));
  const result = await provider.execute({ targetPlan, stage });
  const validation = await provider.validate({ result });
  if (!validation.ok) throw Error("Package validation failed");
  proof[device] = {
    target: "android-xr",
    deviceProfiles: deviceResolution.profileIds,
    supportedDevices: targetPlan.androidApp.supportedDevices,
    packageValidation: result.packageValidation,
    hardware: "not-tested",
  };
  console.log("Quest 2 + Quest 3", proof[device]);
}
write(root + "/proof.json", JSON.stringify(proof, null, 2));
