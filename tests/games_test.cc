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
    assert(pixel(16, 351)[0] < 125 && pixel(16, 351)[2] > 155);
    assert(head[0] > 220 && rgba == renderer->pixels());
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
  for (int i = 0; i < game.length; ++i) assert(game.pickup != game.body[i]);
  advance();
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
  game.Pause();
  for (int i = 0; i < 200; ++i) assert(!game.Step());
  game.length = Trail::kCapacity;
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

int main() {
  showcase::TestRenderer();
  showcase::TestTrail();
  showcase::TestStack();
}
