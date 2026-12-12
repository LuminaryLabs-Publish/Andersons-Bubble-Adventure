// QuickJS-NG CLI probe only. This host handles plain scene records.
if (!globalThis.structuredClone && globalThis.bjson)
  globalThis.structuredClone = (v) => {
    const b = bjson.write(v, bjson.WRITE_OBJ_REFERENCE);
    return bjson.read(b, 0, b.byteLength, bjson.READ_OBJ_REFERENCE);
  };
if (!globalThis.structuredClone)
  globalThis.structuredClone = function clone(v) {
    if (v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map(clone);
    if (
      Object.getPrototypeOf(v) !== Object.prototype &&
      Object.getPrototypeOf(v) !== null
    )
      throw Error("Unsupported scene record");
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)]));
  };
if (!globalThis.TextEncoder)
  globalThis.TextEncoder = class {
    encode(s) {
      return Uint8Array.from(unescape(encodeURIComponent(s)), (c) =>
        c.charCodeAt(0),
      );
    }
  };
