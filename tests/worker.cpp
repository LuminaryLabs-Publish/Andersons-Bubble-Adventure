// Exercise exactly the simulation worker and payload used by NativeActivity on
// Linux.
#include <cstdio>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
struct XrVector3f {
  float x, y, z;
};
#define LOG(...)                                                               \
  do {                                                                         \
    printf(__VA_ARGS__);                                                       \
    printf("\n");                                                              \
  } while (0)
#include "../hosts/android/sim.hpp"
int main() {
  std::ifstream f(".tmp/game.js");
  std::string code((std::istreambuf_iterator<char>(f)), {});
  Sim sim;
  sim.start(code);
  std::vector<float> output;
  Input i{};
  i.focused = true;
  i.probe = true;
  double start = seconds();
  int samples = 0;
  while (seconds() - start < 100 && !sim.failed) {
    sim.publish(i, output);
    i.probe = false;
    if (!output.empty()) {
      if (samples++ == 0)
        LOG("startup %.3f", seconds() - start);
      if (output[3] >= 6) {
        LOG("winning stars in %f s", seconds() - start);
        return 0;
      }
    }
    std::this_thread::sleep_for(std::chrono::milliseconds(6));
  }
  return 1;
}
