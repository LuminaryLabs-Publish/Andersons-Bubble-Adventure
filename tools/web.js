import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { atlas } from "./geometry.js";
import { createHash } from "node:crypto";
import { createWebStaticTargetProvider } from "nexusengine/domains/build/target/web-static";
mkdirSync(".tmp", { recursive: true });
const meshes = atlas();
writeFileSync(".tmp/mesh.bin", new Uint8Array(meshes.buffer));
const sourceRecords = [
  {
    package: "nexusengine",
    revision: readFileSync(".agent/spine.jsonl", "utf8")
      .split("\n")
      .filter(Boolean)
      .map((x) => JSON.parse(x))
      .find((x) => x.source).source.engine,
  },
];
const path = "hosts/web/main.js";
const result = await build({
  entryPoints: [path],
  bundle: true,
  write: false,
  minify: true,
  target: "es2022",
  metafile: true,
  loader: { ".bin": "binary", ".vert": "text", ".frag": "text" },
});
const html = readFileSync("hosts/web/index.html", "utf8").replace(
  "/*app*/",
  () => result.outputFiles[0].text.replaceAll("</script", "<\\/script"),
);
const closureHash = createHash("sha256").update(html).digest("hex");
const linker = {
  plan: () => ({
    errors:
      result.metafile.outputs[Object.keys(result.metafile.outputs)[0]].imports,
  }),
  async link({ stage }) {
    writeFileSync(stage + "/index.html", html);
    return {
      closureHash,
      sourceRecords,
      entryModule: path,
      toolchain: "esbuild",
    };
  },
};
const provider = createWebStaticTargetProvider({ linker });
const context = {
  stage: "dist",
  projectSource: { files: [{ path }] },
  irValidation: { ok: !!result.metafile.inputs[path] },
  moduleGraph: { externalPackages: [] },
  targetEntry: path,
  plan: { id: closureHash },
  sourceRecords,
};
const targetPlan = provider.plan(context);
if (!(await provider.execute({ ...context, targetPlan })).ok)
  throw Error("Web target failed");
writeFileSync(
  "dist/NOTICE.txt",
  ["nexusengine/LICENSE", "three/LICENSE", "gl-matrix/LICENSE.md"]
    .map((p) => readFileSync("node_modules/" + p, "utf8"))
    .join("\n"),
);

// Optional build-domain live preview, isolated from the distributable static site.
if (process.argv.includes("--live")) {
  const { createWebLiveTargetProvider } = await import(
    "nexusengine/domains/build/target/web-live"
  );
  const stage = ".tmp/live";
  mkdirSync(stage, { recursive: true });
  const compiled = result.outputFiles[0].text;
  const liveHtml = readFileSync("hosts/web/index.html", "utf8").replace(
    /<script>\s*\/\*app\*\/\s*<\/script>/,
    '<script type="module" src="./nexusengine-live-loader.mjs"></script>',
  );
  const live = createWebLiveTargetProvider({
    linker: {
      plan: linker.plan,
      async link() {
        writeFileSync(stage + "/index.html", liveHtml);
        writeFileSync(stage + "/game.mjs", compiled);
        for (const file of ["2d.html", "NOTICE.txt"])
          copyFileSync("dist/" + file, stage + "/" + file);
        return {
          entryModule: "game.mjs",
          sourceRecords,
          closureHash: "sha256:" + closureHash,
          toolchain: "esbuild",
        };
      },
      async collectFiles() {
        return [
          "index.html",
          "game.mjs",
          "2d.html",
          "NOTICE.txt",
          "nexusengine-live-loader.mjs",
        ].map((path) => ({
          path,
          integrity:
            "sha256:" +
            createHash("sha256")
              .update(readFileSync(stage + "/" + path))
              .digest("hex"),
        }));
      },
    },
  });
  const livePlan = live.plan(context);
  if (!(await live.execute({ ...context, targetPlan: livePlan, stage })).ok)
    throw Error("Live preview failed");
}
