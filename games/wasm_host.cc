#include <new>
#include <optional>

#include <emscripten.h>

#include "renderer.h"

namespace showcase {

struct GameHost {
  explicit GameHost(bool mono) : mono(mono) {}

  Board board;
  const bool mono;
  std::optional<Renderer> renderer;
  bool dirty = true;
  bool dim = false;
  float pop = 0;
  float burst = 0;
  int intro_ms = -1;
};

static bool Select(GameHost& host, int kind) {
  auto& board = host.board;
  switch (kind) {
    case 0: board.emplace<Trail>(); break;
    case 1: board.emplace<Stack>(); break;
    case 2: board.emplace<Bricks>(); break;
    case 3: board.emplace<Flight>(); break;
    default: return false;
  }
  const bool wide = std::holds_alternative<Flight>(board);
  if (!host.renderer || (host.renderer->width() == Flight::kWidth) != wide) {
    host.renderer.emplace(host.mono, wide);
  }
  return true;
}

extern "C" {

EMSCRIPTEN_KEEPALIVE GameHost* Create(int board, int mono) {
  auto* host = new (std::nothrow) GameHost(mono != 0);
  if (host && !Select(*host, board)) {
    delete host;
    return nullptr;
  }
  return host;
}

EMSCRIPTEN_KEEPALIVE void Destroy(GameHost* host) { delete host; }

EMSCRIPTEN_KEEPALIVE void Restart(GameHost* host, int board, uint32_t seed) {
  if (!host || !Select(*host, board)) return;
  std::visit([seed](auto& game) { game.Start(seed); }, host->board);
  host->dirty = true;
}

EMSCRIPTEN_KEEPALIVE void Input(GameHost* host, int key) {
  if (!host || key < 0 || key > 3) return;
  const auto direction = static_cast<Direction>(key);
  std::visit([direction](auto& game) { game.Press(direction); }, host->board);
  host->dirty = true;
}

// A second turn can be requested before the next cell is drawn.
EMSCRIPTEN_KEEPALIVE int TrailHeading(GameHost* host) {
  const auto* trail = host ? std::get_if<Trail>(&host->board) : nullptr;
  return trail ? static_cast<int>(trail->Heading()) : 0;
}

EMSCRIPTEN_KEEPALIVE void Step(GameHost* host, int automatic, int axis) {
  if (!host) return;
  if (auto* bricks = std::get_if<Bricks>(&host->board)) {
    host->dirty |= bricks->Step(automatic, axis);
  } else if (auto* flight = std::get_if<Flight>(&host->board)) {
    host->dirty |= flight->Step(automatic, axis);
  } else {
    host->dirty |= std::visit([automatic](auto& game) { return game.Step(automatic); }, host->board);
  }
}

EMSCRIPTEN_KEEPALIVE const uint8_t* Paint(GameHost* host, float pop, int dim, int intro_ms, float burst) {
  if (!host || (!host->dirty && host->pop == pop && host->dim == dim &&
                host->intro_ms == intro_ms && host->burst == burst)) return nullptr;
  if (!host->renderer->Paint(host->board, pop, dim, intro_ms, burst)) return nullptr;
  host->burst = burst;
  host->intro_ms = intro_ms;
  host->dirty = false;
  host->pop = pop;
  host->dim = dim;
  return host->renderer->pixels();
}

EMSCRIPTEN_KEEPALIVE int Width(GameHost* host) {
  return host ? host->renderer->width() : 0;
}

EMSCRIPTEN_KEEPALIVE size_t Length(GameHost* host) {
  return host ? host->renderer->length() : 0;
}

EMSCRIPTEN_KEEPALIVE int Ended(GameHost* host) {
  return host && std::visit([](const auto& game) { return game.state != State::kPlaying; }, host->board);
}

EMSCRIPTEN_KEEPALIVE int Score(GameHost* host) {
  if (!host) return 0;
  if (const auto* trail = std::get_if<Trail>(&host->board)) return trail->length - 4;
  if (const auto* stack = std::get_if<Stack>(&host->board)) return stack->score;
  if (const auto* bricks = std::get_if<Bricks>(&host->board)) return bricks->score;
  return std::get<Flight>(host->board).score;
}

}
}
