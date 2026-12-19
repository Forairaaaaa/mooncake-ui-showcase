#include <algorithm>
#include <cassert>
#include <cstdlib>
#include <memory>
#include <new>

#include "renderer.h"

#include "stack.h"
#include "trail.h"

namespace {
int allocations;
}

void* operator new(std::size_t bytes) {
  ++allocations;
  if (void* ptr = std::malloc(bytes ? bytes : 1)) return ptr;
  std::abort();
}

void* operator new[](std::size_t bytes) { return ::operator new(bytes); }
void operator delete(void* ptr) noexcept { std::free(ptr); }
void operator delete[](void* ptr) noexcept { std::free(ptr); }
void operator delete(void* ptr, std::size_t) noexcept { std::free(ptr); }
void operator delete[](void* ptr, std::size_t) noexcept { std::free(ptr); }

namespace showcase {

void TestRenderer() {
  auto renderer = std::make_unique<Renderer>();
  const Trail trail;
  const Stack stack;
  const auto* rgba = renderer->pixels();
  assert(rgba && renderer->length() == 360 * 360 * 4);
  const auto pixel = [&](int x, int y) { return rgba + (y * 360 + x) * 4; };
  const int initial = allocations;
  for (int i = 0; i < 10; ++i) {
    assert(renderer->Paint(trail, stack, false));
    const auto* head = pixel(9 * 18 + 8, 8 * 18 + 8);
    assert(head[2] > head[0] && head[0] < 155 && head[3] == 255);
    assert(pixel(10, 10)[0] > 220);
    assert(renderer->Paint(trail, stack, true));
    assert(pixel(31, 332)[0] < 125 && pixel(31, 332)[2] > 155);
    assert(pixel(31, 351)[0] > 220);
    assert(head[0] > 220 && rgba == renderer->pixels());
  }
  for (int shape = 0; shape < 4; ++shape) {
    auto board = stack;
    board.next.shape = shape;
    assert(renderer->Paint(trail, board, true));
    int left = 360, top = 360, right = 0, bottom = 0;
    for (int y = 0; y < 120; ++y) {
      for (int x = 270; x < 360; ++x) {
        if (pixel(x, y)[1] > 150) continue;
        left = std::min(left, x);
        top = std::min(top, y);
        right = std::max(right, x);
        bottom = std::max(bottom, y);
      }
    }
    assert(left + right == 2 * 315 - 1 && top + bottom == 2 * 66 - 1);
  }
  assert(allocations == initial);
}

void TestTrail() {
  Trail game;
  const auto advance = [&] {
    for (int i = 0; i < 7; ++i) assert(!game.Step());
    assert(game.Step());
  };
  game.Press(Direction::kDown);
  assert(game.pending == 0);
  game.pickup = {8, 8};
  game.Press(Direction::kLeft);
  game.Press(Direction::kRight);
  game.Press(Direction::kDown);
  game.Press(Direction::kRight);
  assert(game.pending == 2);
  advance();
  assert(game.length == 5 && game.body[0] == (Cell{8, 8}));
  assert(game.eaten == (Cell{8, 8}));
  assert(game.bite_direction == (Cell{-1, 0}));
  for (int i = 0; i < game.length; ++i) assert(game.pickup != game.body[i]);
  advance();
  assert(game.eaten == (Cell{8, 8}));
  assert(game.bite_direction == (Cell{-1, 0}));
  game.Press(Direction::kRight);
  advance();
  assert(game.state == State::kLost);
  game = {};
  game.Press(Direction::kUp);
  for (int i = 0; i < 9; ++i) advance();
  assert(game.state == State::kLost);
  game = {};
  game.body[2] = {8, 9};
  game.body[3] = {8, 8};
  game.Press(Direction::kLeft);
  advance();
  assert(game.body[0] == (Cell{8, 8}) && game.state == State::kPlaying);
}

void TestPickupMargin() {
  Trail game;
  game.length = 0;
  const Cell gap{7, 11};
  const auto edge = [](Cell p) {
    return !p.x || !p.y || p.x == Trail::kWidth - 1 || p.y == Trail::kWidth - 1;
  };
  // A manual snake can be longer than the size of the interior and still
  // leave a single usable cell inside it.
  game.body[game.length++] = {0, 0};
  game.body[game.length++] = {1, 0};
  for (int y = 1; y < Trail::kWidth - 1; ++y) {
    for (int x = 1; x < Trail::kWidth - 1; ++x) {
      if (Cell{x, y} != gap) game.body[game.length++] = {x, y};
    }
  }
  game.PlacePickup();
  assert(game.state == State::kPlaying && game.pickup == gap);
  game.body[game.length++] = gap;
  Trail automatic = game;
  automatic.PlacePickup(true);
  assert(automatic.state == State::kWon);
  while (game.length < Trail::kCapacity) {
    game.PlacePickup();
    assert(game.state == State::kPlaying && edge(game.pickup));
    for (int i = 0; i < game.length; ++i) assert(game.body[i] != game.pickup);
    game.body[game.length++] = game.pickup;
  }
  game.PlacePickup();
  assert(game.state == State::kWon);
}

void TestStack() {
  Stack game;
  game.Press(Direction::kUp);
  assert(game.piece.turn == 1);
  game.piece = {0, 1, 0, 7};
  const auto before = game.piece;
  assert(!game.Press(Direction::kUp) && !game.Press(Direction::kLeft));
  assert(game.piece == before);
  game.Press(Direction::kDown);
  assert(game.piece.y == 8);
  for (int i = 0; i < 30; ++i) game.Step();
  assert(game.piece.y == 9);
  game.rows[17] = 8;
  game.rows[18] = game.rows[19] = Stack::kFull - 3;
  game.piece = {3, 0, 0, 18};
  const Piece preview = game.next;
  game.Press(Direction::kDown);
  assert(game.piece == preview && game.score == 20 && game.rows[19] == 8);
  assert(game.clear_top == 18 && game.clear_bottom == 19);
  const auto next = game.next;
  game = {};
  game.piece = {3, 0, 0, 18};
  game.rows[18] = game.rows[19] = 0;
  game.rows[1] = 1 << 6;
  game.Press(Direction::kDown);
  assert(game.next == next && game.state == State::kLost);
  assert(!game.Press(Direction::kLeft));
}

}

void TestOpenings() {
  using namespace showcase;
  Stack stack;
  Trail trail;
  unsigned shapes = 0, previews = 0, directions = 0;
  for (uint32_t i = 0; i < 512; ++i) {
    const uint32_t seed = i * 2654435761u;
    stack.Start(seed);
    assert(stack.score == 0 && stack.Fits(stack.piece) && stack.Fits(stack.next));
    assert(stack.rows.back() != 0);
    int count = 0;
    for (const auto row : stack.rows) {
      assert((row & ~Stack::kFull) == 0);
      for (int x = 0; x < Stack::kWidth; ++x) count += (row >> x) & 1u;
    }
    assert(count == 4);
    shapes |= 1u << stack.piece.shape;
    previews |= 1u << stack.next.shape;
    assert(stack.Step(true));

    trail.Start(seed);
    directions |= 1u << static_cast<int>(trail.direction);
    assert(trail.length == 4);
    const auto inside = [](Cell p) {
      return p.x > 0 && p.x < Trail::kWidth - 1 && p.y > 0 && p.y < Trail::kWidth - 1;
    };
    assert(inside(trail.pickup));
    trail.PlacePickup(false);
    assert(inside(trail.pickup));
    for (int j = 0; j < trail.length; ++j) {
      assert(inside(trail.body[j]) && trail.body[j] != trail.pickup);
    }
    assert(trail.Step(true) && trail.state == State::kPlaying);
  }
  assert(shapes == 15 && previews == 15 && directions == 15);
}

void TestAutoplay() {
  using namespace showcase;
  Trail trail;
  Stack stack;
  const int initial = allocations;
  const auto inside = [](Cell p) {
    return p.x > 0 && p.x < Trail::kWidth - 1 && p.y > 0 && p.y < Trail::kWidth - 1;
  };
  assert(trail.Step(true) && trail.body[0] != (Cell{9, 8}));
  const auto before = stack.piece;
  assert(stack.Step(true) && stack.piece != before);
  for (int i = 0; i < 360; ++i) {
    trail.Step(true);
    stack.Step(true);
    assert(inside(trail.pickup));
    for (int j = 0; j < trail.length; ++j) assert(inside(trail.body[j]));
  }
  Trail manual;
  for (int i = 0; i < 64; ++i) manual.Step();
  assert(manual.body[0].y == 0 && manual.state == State::kPlaying);
  assert(trail.length >= 9);
  assert(stack.score >= 10);
  assert(allocations == initial);
}

int main() {
  TestOpenings();
  TestAutoplay();
  showcase::TestRenderer();
  showcase::TestTrail();
  showcase::TestPickupMargin();
  showcase::TestStack();
}
