import { execFileSync } from "node:child_process";
import {
  readFileSync,
  symlinkSync,
  mkdirSync,
  existsSync,
  realpathSync,
} from "node:fs";
import { resolve } from "node:path";
const pins = readFileSync(".agent/spine.jsonl", "utf8")
  .trimEnd()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line).source?.engine)
  .filter((pin) => pin !== undefined);
if (pins.length !== 1) throw Error("Expected exactly one source.engine pin");
const [sha] = pins;
if (!/^[a-f0-9]{40}$/.test(sha)) throw Error("Expected a full engine SHA");
const dir = resolve(".tmp", sha),
  dest = "node_modules/nexusengine";
mkdirSync(dir, { recursive: true });
const git = (...args) =>
  execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
if (!existsSync(dir + "/.git")) git("init", "-q");
if (!existsSync(dir + "/package.json")) {
  git(
    "fetch",
    "--depth=1",
    "https://github.com/LuminaryLabs-Dev/NexusEngine.git",
    sha,
  );
  git("checkout", "--detach", "FETCH_HEAD");
}
if (git("rev-parse", "HEAD") !== sha || git("status", "--porcelain"))
  throw Error("Expected clean engine " + sha);
if (!existsSync(dest)) symlinkSync(dir, dest, "junction");
if (realpathSync(dest) !== realpathSync(dir))
  throw Error("Run npm ci to clear old links");
console.log("NexusEngine", sha);
