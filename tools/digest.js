import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const source = readFileSync(
  "node_modules/nexusengine/src/foundation/sha256.js",
  "utf8",
);
const constants = source.split("const rotateRight")[0].match(/0x[0-9a-f]{8}/g);
if (constants.length !== 72) throw Error("Changed foundation constants");
writeFileSync(
  ".tmp/constants.hpp",
  "static constexpr uint32_t INITIAL[]={" +
    constants.slice(0, 8) +
    "}, ROUND[]={" +
    constants.slice(8) +
    "};\n",
);
export const vectors = [1, 55, 56, 64, 1000].map((n) => [
  n,
  createHash("sha256").update("a".repeat(n)).digest("hex"),
]);
export const digestPlugin = {
  name: "worker-digest",
  setup(b) {
    b.onLoad({ filter: /\/src\/foundation\/sha256\.js$/ }, ({ path }) => {
      if (readFileSync(path, "utf8") !== source)
        throw Error("Unexpected digest implementation");
      return {
        contents: source.replace(
          "const bitLength =",
          "if(source.length && globalThis.lagoonDigest) return globalThis.lagoonDigest(source.length===source.buffer.byteLength ? source.buffer : source.slice().buffer); const bitLength =",
        ),
      };
    });
  },
};
