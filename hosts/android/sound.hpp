#pragma once
#include <aaudio/AAudio.h>
#include <atomic>
#include <cmath>
// A short synthesized note. Only the audio callback owns oscillator state.
class Chime {
  AAudioStream *stream = nullptr;
  std::atomic<int> requested{0};
  double phase = 0, delta = 0;
  float volume = 0;
  static aaudio_data_callback_result_t play(AAudioStream *stream, void *owner,
                                            void *data, int32_t frames) {
    auto &voice = *static_cast<Chime *>(owner);
    int note = voice.requested.exchange(0);
    if (note > 0) {
      voice.phase = 0;
      voice.delta = 6.283185307 * note / AAudioStream_getSampleRate(stream);
      voice.volume = note < 350 ? .032f : .068f;
    }
    float *samples = static_cast<float *>(data);
    for (int i = 0; i < frames; i++) {
      samples[i] = voice.volume * std::sin(voice.phase);
      voice.phase += voice.delta;
      voice.volume = voice.volume < .00001f ? 0 : voice.volume * .99954f;
    }
    return AAUDIO_CALLBACK_RESULT_CONTINUE;
  }

public:
  void init() {
    AAudioStreamBuilder *b = nullptr;
    if (AAudio_createStreamBuilder(&b) != AAUDIO_OK)
      return;
    AAudioStreamBuilder_setFormat(b, AAUDIO_FORMAT_PCM_FLOAT);
    AAudioStreamBuilder_setChannelCount(b, 1);
    AAudioStreamBuilder_setUsage(b, AAUDIO_USAGE_GAME);
    AAudioStreamBuilder_setDataCallback(b, play, this);
    if (AAudioStreamBuilder_openStream(b, &stream) == AAUDIO_OK)
      AAudioStream_requestStart(stream);
    AAudioStreamBuilder_delete(b);
  }
  void note(int hz) {
    if (stream && hz > 0)
      requested.store(hz);
  }
  ~Chime() {
    if (stream) {
      AAudioStream_requestStop(stream);
      AAudioStream_close(stream);
    }
  }
};
