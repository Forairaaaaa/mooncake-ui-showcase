#include <emscripten.h>
#include <optional>
#include "hal/hal.h"
#include "stopwatch_view.h"

WatchHAL& GetHAL() {
  static WatchHAL hal;
  return hal;
}

extern "C" EMSCRIPTEN_KEEPALIVE bool watch_frame(
    uint32_t now, int x, int y, int down, int keys) {
  auto& hal = GetHAL();
  static std::optional<view::StopwatchView> watch;
  const bool changed = hal.touch.x != x || hal.touch.y != y || hal.touch.num != down ||
                       hal.btnA.down != bool(keys & 1) || hal.btnB.down != bool(keys & 2);
  // The clock polls once a second. Wake immediately for button and touch edges.
  if (watch && !keys && !changed && !watch->animating() && now - hal.now < 1000) return false;
  hal.now = now;
  hal.touch = {x, y, down};
  hal.btnA.down = keys & 1;
  hal.btnB.down = keys & 2;
  if (!watch || (keys & 4)) watch.emplace();
  watch->update();
  hal.btnA.previous = hal.btnA.down;
  hal.btnB.previous = hal.btnB.down;
  return true;
}
