// QuickJS adapter for the pinned foundation digest. Constants come from that
// same implementation at build time. Accept owned, contiguous ArrayBuffers.
#include "../../.tmp/constants.hpp"
#include <cstring>
static JSValue digest(JSContext *ctx, JSValueConst, int argc,
                      JSValueConst *args) {
  size_t size = 0;
  if (argc != 1)
    return JS_ThrowTypeError(ctx, "Expected a buffer");
  auto p = JS_GetArrayBuffer(ctx, &size, args[0]);
  if (!p)
    return JS_EXCEPTION;
  uint32_t hash[8];
  memcpy(hash, INITIAL, sizeof hash);
  auto rot = [](uint32_t x, int n) { return (x >> n) | (x << (32 - n)); };
  const size_t total = (size + 72) & ~size_t(63);
  for (size_t base = 0; base < total; base += 64) {
    uint32_t w[64] = {};
    for (int j = 0; j < 64; j++) {
      size_t i = base + j;
      uint8_t b = i < size    ? p[i]
                  : i == size ? 128
                  : i >= total - 8
                      ? uint8_t((uint64_t(size) * 8) >> (8 * (total - i - 1)))
                      : 0;
      w[j / 4] = (w[j / 4] << 8) | b;
    }
    uint32_t a = hash[0], b = hash[1], c = hash[2], d = hash[3], e = hash[4],
             f = hash[5], g = hash[6], h = hash[7];
    for (int i = 0; i < 64; i++) {
      if (i >= 16) {
        auto x = w[i - 15], y = w[i - 2];
        w[i] = w[i - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >> 3)) + w[i - 7] +
               (rot(y, 17) ^ rot(y, 19) ^ (y >> 10));
      }
      auto t = h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) +
               ((e & f) ^ (~e & g)) + ROUND[i] + w[i];
      auto u =
          (rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c));
      h = g;
      g = f;
      f = e;
      e = d + t;
      d = c;
      c = b;
      b = a;
      a = t + u;
    }
    hash[0] += a;
    hash[1] += b;
    hash[2] += c;
    hash[3] += d;
    hash[4] += e;
    hash[5] += f;
    hash[6] += g;
    hash[7] += h;
  }
  char out[64];
  for (int i = 0; i < 64; i++)
    out[i] = "0123456789abcdef"[(hash[i / 8] >> (28 - 4 * (i % 8))) & 15];
  return JS_NewStringLen(ctx, out, 64);
}
