#include <new>

#include <emscripten.h>

#include "renderer.h"

namespace showcase {

struct GameHost {
  Trail trail;
  Stack stack;
  Renderer renderer;
  bool blocks = false;
  bool dirty = true;

  void Pause() {
    trail.Pause();
    stack.Pause();
  }
};

extern "C" {

EMSCRIPTEN_KEEPALIVE GameHost* Create() {
  auto* host = new (std::nothrow) GameHost;
  if (host && !host->renderer.pixels()) {
    delete host;
    return nullptr;
  }
  return host;
}

EMSCRIPTEN_KEEPALIVE void Destroy(GameHost* host) { delete host; }

EMSCRIPTEN_KEEPALIVE void Select(GameHost* host, int board) {
  if (!host || board < 0 || board > 1) return;
  host->Pause();
  host->blocks = board == 1;
  host->dirty = true;
}

EMSCRIPTEN_KEEPALIVE void Pause(GameHost* host) {
  if (host) host->Pause();
}

EMSCRIPTEN_KEEPALIVE void Resume(GameHost* host) {
  if (!host) return;
  auto& state = host->blocks ? host->stack.state : host->trail.state;
  if (state == State::kPaused) state = State::kPlaying;
}

EMSCRIPTEN_KEEPALIVE void Restart(GameHost* host) {
  if (!host) return;
  if (host->blocks) host->stack = {};
  else host->trail = {};
  host->dirty = true;
}

EMSCRIPTEN_KEEPALIVE void Input(GameHost* host, int key, int down) {
  if (!host || !down || key < 0 || key > 3) return;
  const auto direction = static_cast<Direction>(key);
  if (host->blocks) host->dirty |= host->stack.Press(direction);
  else host->trail.Press(direction);
}

EMSCRIPTEN_KEEPALIVE void Step(GameHost* host) {
  if (host) host->dirty |= host->blocks ? host->stack.Step() : host->trail.Step();
}

EMSCRIPTEN_KEEPALIVE const uint8_t* Paint(GameHost* host) {
  if (!host || !host->dirty) return nullptr;
  if (!host->renderer.Paint(host->trail, host->stack, host->blocks)) return nullptr;
  host->dirty = false;
  return host->renderer.pixels();
}

EMSCRIPTEN_KEEPALIVE size_t Length(GameHost* host) {
  return host ? host->renderer.length() : 0;
}

EMSCRIPTEN_KEEPALIVE int Status(GameHost* host) {
  return host ? static_cast<int>(host->blocks ? host->stack.state : host->trail.state) : -1;
}

EMSCRIPTEN_KEEPALIVE int Score(GameHost* host) {
  return host ? (host->blocks ? host->stack.score : host->trail.length - 4) : 0;
}

}
}
