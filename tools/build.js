import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
async function bundle(entry, globalName) {
  const r = await build({
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    globalName,
    write: false,
    minify: true,
    target: "es2022",
  });
  return r.outputFiles[0].text;
}
const board = await bundle("hosts/browser/main.js");
const html = readFileSync("hosts/browser/index.html", "utf8");
writeFileSync(
  "dist/2d.html",
  html.replace("/*board*/", () => board.replaceAll("</script", "<\\/script")),
);
writeFileSync("dist/simulation.js", await bundle("src/game.js", "Bubbly"));
await import("./web.js")
