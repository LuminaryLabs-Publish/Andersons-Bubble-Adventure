#include "quickjs.h"
#ifdef __ANDROID__
#include "sound.hpp"
#endif
#include "hash.hpp"
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdio>
#include <fstream>
#include <mutex>
#include <thread>
using Clock = std::chrono::steady_clock;
static double seconds() {
  return std::chrono::duration<double>(Clock::now().time_since_epoch()).count();
}
static JSValue copyValue(JSContext *ctx, JSValueConst, int,
                         JSValueConst *args) {
  size_t n;
  auto buf = JS_WriteObject(ctx, &n, args[0], JS_WRITE_OBJ_REFERENCE);
  if (!buf)
    return JS_EXCEPTION;
  auto v = JS_ReadObject(ctx, buf, n, JS_READ_OBJ_REFERENCE);
  js_free(ctx, buf);
  return v;
}
static JSValue utf8(JSContext *ctx, JSValueConst, int, JSValueConst *args) {
  size_t n;
  const char *s = JS_ToCStringLen(ctx, &n, args[0]);
  if (!s)
    return JS_EXCEPTION;
  auto v = JS_NewArrayBufferCopy(ctx, (const uint8_t *)s, n);
  JS_FreeCString(ctx, s);
  return v;
}
struct Input {
  float x = 0, y = 0, press = 0;
  bool fire = false, reset = false, focused = false, probe = false,
       valid = false;
  XrVector3f o{}, d{};
};
struct Sim {
  std::atomic<bool> traceWon{false};
  std::mutex lock;
  Input next{};
  std::vector<float> frame;
  std::atomic<bool> stop{false}, failed{false};
  std::thread worker;
  ~Sim() {
    stop = true;
    if (worker.joinable())
      worker.join();
  }
  void start(std::string script, std::string path = "") {
    worker = std::thread([this, script, path] {
#ifdef __ANDROID__
      Chime chime;
      chime.init();
#endif
      auto rt = JS_NewRuntime();
      JS_SetMaxStackSize(rt, 512 * 1024);
      auto ctx = JS_NewContext(rt);
      auto global = JS_GetGlobalObject(ctx);
      JS_SetPropertyStr(ctx, global, "lagoonDigest",
                        JS_NewCFunction(ctx, digest, "lagoonDigest", 1));
      JS_SetPropertyStr(ctx, global, "structuredClone",
                        JS_NewCFunction(ctx, copyValue, "structuredClone", 1));
      JS_SetPropertyStr(ctx, global, "utf8",
                        JS_NewCFunction(ctx, utf8, "utf8", 1));
      auto check = [&](JSValue v) {
        if (JS_IsException(v)) {
          auto ex = JS_GetException(ctx);
          auto msg = JS_ToCString(ctx, ex);
          LOG("JS error %s", msg ? msg : "unknown");
          JS_FreeCString(ctx, msg);
          JS_FreeValue(ctx, ex);
          failed = true;
        }
      };
      if (!path.empty()) {
        std::ifstream saved(path);
        std::string json;
        if (std::getline(saved, json) && json.size() < 512)
          JS_SetPropertyStr(ctx, global, "savedRun",
                            JS_NewString(ctx, json.c_str()));
      }
      auto built = JS_Eval(ctx, script.c_str(), script.size(), "lagoon.js",
                           JS_EVAL_TYPE_GLOBAL);
      check(built);
      JS_FreeValue(ctx, built);
      auto fn = JS_GetPropertyStr(ctx, global, "advance");
      double last = seconds();
      std::vector<double> times;
      bool wasFocused = false;
      int lastWon = 0;
      while (!stop && !failed) {
        Input i;
        {
          std::lock_guard<std::mutex> guard(lock);
          i = next;
          next.probe = next.reset = false;
          next.press = next.fire = 0;
        }
        double now = seconds(), dt = i.focused && wasFocused ? now - last : 0;
        last = now;
        wasFocused = i.focused;
        if (i.probe)
          times.clear();
        double args[] = {dt,
                         i.x,
                         i.y,
                         i.press,
                         double(i.fire),
                         double(i.reset),
                         double(i.focused),
                         double(i.probe),
                         double(i.valid),
                         i.o.x,
                         i.o.y,
                         i.o.z,
                         i.d.x,
                         i.d.y,
                         i.d.z};
        JSValue av[15];
        for (int j = 0; j < 15; j++)
          av[j] = JS_NewFloat64(ctx, args[j]);
        auto res = JS_Call(ctx, fn, global, 15, av);
        check(res);
        for (auto v : av)
          JS_FreeValue(ctx, v);
        if (!failed) {
          size_t size = 0;
          auto data = (float *)JS_GetArrayBuffer(ctx, &size, res);
          if (!data || size != 12288 * sizeof(float)) {
            failed = true;
            LOG("Invalid scene stream");
          } else {
            int count = 14;
            for (int k = 0; k < 14; k++)
              count += 12 * int(data[k]);
            if (count < 14 || count > 12283)
              failed = true;
            else {
              std::lock_guard<std::mutex> guard(lock);
              frame.assign(data, data + count);
            }
            auto tail = data + 12283;
            if (i.focused)
              times.push_back((seconds() - now) * 1000.);
            if (times.size() >= 300 || (!lastWon && tail[4])) {
              std::sort(times.begin(), times.end());
              if (!times.empty())
                LOG("tick %.0f stars %.0f jumps %.0f falls %.0f won %.0f "
                    "simulation ms p50 %.2f p95 %.2f p99 %.2f",
                    tail[0], tail[1], tail[2], tail[3], tail[4],
                    times[times.size() / 2], times[times.size() * 95 / 100],
                    times[times.size() * 99 / 100]);
              times.clear();
            }
            lastWon = tail[4];
            if (lastWon && tail[0] == 290 && tail[1] == 3 && tail[2] == 5 &&
                tail[3] == 0)
              traceWon = true;
          }
        }
#ifdef __ANDROID__
        if (i.focused && !failed) {
          auto note = JS_GetPropertyStr(ctx, global, "lagoonNote");
          int32_t hz = 0;
          if (JS_IsNumber(note) && JS_ToInt32(ctx, &hz, note) == 0)
            chime.note(hz);
          JS_FreeValue(ctx, note);
        }
#endif
        JS_FreeValue(ctx, res);
        if (!path.empty()) {
          auto save = JS_GetPropertyStr(ctx, global, "nextSave");
          if (JS_IsString(save)) {
            auto json = JS_ToCString(ctx, save);
            if (json) {
              std::ofstream file(path + ".new");
              file << json;
              file.close();
              if (file &&
                  std::rename((path + ".new").c_str(), path.c_str()) == 0)
                JS_SetPropertyStr(ctx, global, "nextSave", JS_UNDEFINED);
              else
                LOG("Unable to save campaign");
              JS_FreeCString(ctx, json);
            }
          }
          JS_FreeValue(ctx, save);
        }
        std::this_thread::sleep_until(
            Clock::time_point(std::chrono::duration_cast<Clock::duration>(
                std::chrono::duration<double>(now +
                                              (i.focused ? 1. / 60. : .05)))));
      }
      JS_FreeValue(ctx, fn);
      JS_FreeValue(ctx, global);
      JS_FreeContext(ctx);
      JS_FreeRuntime(rt);
    });
  }
  void publish(Input input, std::vector<float> &copy) {
    std::lock_guard<std::mutex> guard(lock);
    if (input.focused && next.focused) {
      input.reset |= next.reset;
      input.probe |= next.probe;
      input.fire |= next.fire;
      input.press = std::max(next.press, input.press);
    }
    next = input;
    copy = frame;
  }
};
