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
  bool dim = false;
  float pop = 0;
  float burst = 0;
  int intro_ms = -1;
};

extern "C" {

EMSCRIPTEN_KEEPALIVE GameHost* Create(int board) {
  if (board < 0 || board > 1) return nullptr;
  auto* host = new (std::nothrow) GameHost;
  if (host) host->blocks = board == 1;
  return host;
}

EMSCRIPTEN_KEEPALIVE void Destroy(GameHost* host) { delete host; }

EMSCRIPTEN_KEEPALIVE void Restart(GameHost* host, int board, uint32_t seed) {
  if (!host || board < 0 || board > 1) return;
  host->blocks = board == 1;
  if (host->blocks) host->stack.Start(seed);
  else host->trail.Start(seed);
  host->dirty = true;
}

EMSCRIPTEN_KEEPALIVE void Input(GameHost* host, int key) {
  if (!host || key < 0 || key > 3) return;
  const auto direction = static_cast<Direction>(key);
  if (host->blocks) host->dirty |= host->stack.Press(direction);
  else host->trail.Press(direction);
}

EMSCRIPTEN_KEEPALIVE void Step(GameHost* host, int automatic) {
  if (host) host->dirty |= host->blocks ? host->stack.Step(automatic) : host->trail.Step(automatic);
}

EMSCRIPTEN_KEEPALIVE const uint8_t* Paint(GameHost* host, float pop, int dim, int intro_ms, float burst) {
  if (!host || (!host->dirty && host->pop == pop && host->dim == dim &&
                host->intro_ms == intro_ms && host->burst == burst)) return nullptr;
  if (!host->renderer.Paint(host->trail, host->stack, host->blocks, pop, dim, intro_ms, burst)) return nullptr;
  host->burst = burst;
  host->intro_ms = intro_ms;
  host->dirty = false;
  host->pop = pop;
  host->dim = dim;
  return host->renderer.pixels();
}

EMSCRIPTEN_KEEPALIVE size_t Length(GameHost* host) {
  return host ? host->renderer.length() : 0;
}

EMSCRIPTEN_KEEPALIVE int Ended(GameHost* host) {
  return host && (host->blocks ? host->stack.state : host->trail.state) != State::kPlaying;
}

EMSCRIPTEN_KEEPALIVE int Score(GameHost* host) {
  return host ? (host->blocks ? host->stack.score : host->trail.length - 4) : 0;
}

}
}
