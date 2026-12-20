#pragma once

#include <cstdint>
#include "display.h"

// The firmware view polls one touch and two edge-triggered hardware keys.
struct Button {
  bool down = false;
  bool previous = false;
  bool wasPressed() const { return down && !previous; }
  bool wasReleased() const { return !down && previous; }
};

struct WatchHAL {
  struct Touch { int x, y, num; };
  uint32_t now = 0;
  Button btnA, btnB;
  Touch touch{};

  uint32_t millis() const { return now; }
  Touch getTouchPoint() const { return touch; }
};

WatchHAL& GetHAL();
