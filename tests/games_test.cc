#include <algorithm>
#include <bit>
#include <cassert>
#include <cstdlib>
#include <memory>
#include <new>

#include "bricks.h"
#include "flight.h"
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

void TestFlight() {
  Flight game;
  game.Start(45);
  const auto opening = game.player;
  const auto shot = game.red[0].pos;
  const auto incoming = game.black[0].pos;
  const int initial = allocations;
  assert(game.Step(false, (1 << int(Direction::kUp)) | (1 << int(Direction::kRight))));
  assert(game.player.x > opening.x && game.player.y < opening.y);
  assert(game.red[0].pos.x > shot.x && game.black[0].pos.x < incoming.x);
  const auto held = game.player;
  assert(game.Step() && game.player == held);
  for (int i = 0; i < 100; ++i) {
    game.Press(Direction::kUp);
    game.Press(Direction::kLeft);
  }
  assert(game.player.x >= 25 && game.player.y >= 25);
  for (int i = 0; i < 100; ++i) {
    game.Press(Direction::kRight);
    game.Press(Direction::kDown);
  }
  assert(game.player.x + 25 <= Flight::kWidth && game.player.y + 25 <= Flight::kHeight);

  game.Start(45);
  game.black[0].pos = {game.player.x + 27, game.player.y};
  for (int i = 0; i < 3; ++i) assert(game.Step() && game.state == State::kPlaying);
  assert(game.Step() && game.state == State::kLost && !game.Step());
  // A shot clears the space above the nose, then catches the wing.
  game.Start(45);
  game.black[0].pos = {game.player.x + 20, game.player.y - 10};
  assert(game.Step() && game.state == State::kPlaying);
  for (int i = 0; i < 4; ++i) game.Step();
  assert(game.state == State::kLost);
  game.Start(45);
  game.enemies[0].pos.x = game.player.x + 35;
  for (int i = 0; i < 3; ++i) assert(game.Step() && game.state == State::kPlaying);
  assert(game.Step() && game.state == State::kLost);
  game.Start(45);
  assert(game.player == opening && game.score == 0 && game.state == State::kPlaying);
  assert(game.red[0].pos == shot && game.black[0].pos == incoming);
  for (int i = 0; i < 120; ++i) assert(game.Step(true));
  assert(game.score > 0 && game.hit.x >= 0 && game.player != opening);
  assert(allocations == initial);
}

void TestRenderer() {
  auto renderer = std::make_unique<Renderer>();
  const Trail trail;
  const Stack stack;
  const auto* rgba = renderer->pixels();
  assert(rgba && renderer->length() == 360 * 360 * 4);
  const auto pixel = [&](int x, int y) { return rgba + (y * 360 + x) * 4; };
  const int initial = allocations;
  for (int i = 0; i < 10; ++i) {
    assert(renderer->Paint(trail));
    const auto* head = pixel(9 * 18 + 8, 8 * 18 + 8);
    assert(head[2] > head[0] && head[0] < 155 && head[3] == 255);
    assert(pixel(10, 10)[0] > 220);
    assert(renderer->Paint(stack));
    assert(pixel(31, 332)[0] < 125 && pixel(31, 332)[2] > 155);
    assert(pixel(31, 351)[0] > 220);
    assert(head[0] > 220 && rgba == renderer->pixels());
  }
  for (int shape = 0; shape < 4; ++shape) {
    auto board = stack;
    board.next.shape = shape;
    assert(renderer->Paint(board));
    int left = 360, top = 360, right = 0, bottom = 0;
    for (int y = 0; y < 360; ++y) {
      for (int x = 270; x < 360; ++x) {
        if (pixel(x, y)[1] > 150) continue;
        left = std::min(left, x);
        top = std::min(top, y);
        right = std::max(right, x);
        bottom = std::max(bottom, y);
      }
    }
    assert(left + right == 2 * 315 - 1 && top + bottom == 2 * 252 - 1);
  }
  Bricks bricks;
  bricks.Start(17);
  assert(renderer->Paint(bricks));
  // The paddle has Stack's four cells and the ball matches Trail's red dot.
  for (int i = 0; i < 4; ++i) {
    const int x = 44 + bricks.paddle + 16 * i;
    assert(pixel(x, 324)[0] == 0x49 && pixel(x + 7, 324)[0] == 0xdf);
  }
  const auto [x, y] = bricks.ball;
  for (int dx = -7; dx < 7; ++dx) {
    const auto* dot = pixel(x + dx, y);
    assert(dot[0] == 0xfa && dot[1] == 0x47 && dot[2] == 0x4b);
  }
  assert(pixel(x - 9, y)[0] == 0xdf && pixel(x + 8, y)[0] == 0xdf);
  for (auto& row : bricks.wall) row.fill(true);
  // Read through the straight middle of each rounded tile. Both gaps are 2 px.
  assert(renderer->Paint(bricks));
  for (int px = 36; px < 324; ++px) {
    const int local = (px - 36) % 48;
    assert((pixel(px, 84)[0] == 0x49) == (local > 0 && local < 47));
  }
  for (int py = 60; py < 108; ++py) {
    const int local = (py - 60) % 16;
    assert((pixel(60, py)[0] == 0x49) == (local > 0 && local < 15));
  }
  // All three rows enter together from the wall centre.
  assert(renderer->Paint(bricks, 0, false, 165));
  assert(pixel(50, 84)[0] == 0xdf);
  int rows = 0;
  for (int py = 60; py < 108; ++py) {
    if (pixel(170, py)[0] == 0x49 && pixel(170, py - 1)[0] != 0x49) ++rows;
  }
  assert(rows == 3);
  // Look for a pair of strokes on either side of the returning ball.
  // No ink should travel into the brick or through the centre of the hit.
  for (const Cell dir : {Cell{1,0}, Cell{-1,0}, Cell{0,1}, Cell{0,-1}}) {
    for (auto& row : bricks.wall) row.fill(false);
    bricks.wall[1][2] = true;
    const auto center = Bricks::Center(2, 1);
    bricks.ball = {center.x - dir.x * 32, center.y - dir.y * 16};
    bricks.velocity = {dir.x ? dir.x : 1, dir.y ? dir.y : 1};
    assert(bricks.Step() && !bricks.wall[1][2] && bricks.normal == (Cell{-dir.x, -dir.y}));
    assert(bricks.velocity.x * dir.x + bricks.velocity.y * dir.y == -1);
    assert(renderer->Paint(bricks, 0, false, -1, .35f));
    int marks[2]{};
    for (int py = 45; py < 125; ++py) {
      for (int px = 90; px < 220; ++px) {
        if (pixel(px, py)[0] != 0x49) continue;
        const int dx = px - bricks.hit.x, dy = py - bricks.hit.y;
        assert(dx * dir.x + dy * dir.y < 0);
        const int side = dx * dir.y - dy * dir.x;
        assert(std::abs(side) > Bricks::kRadius);
        ++marks[side > 0];
      }
    }
    assert(marks[0] > 40 && marks[1] > 40);
  }
  bricks.Start(17);
  for (int i = 0; i < 200; ++i) {
    if (bricks.state != State::kPlaying) bricks.Start(i);
    bricks.Step(true);
    assert(renderer->Paint(bricks));
    for (int x = 270; x < 360; ++x) {
      for (int y = 0; y < 36; ++y) assert(pixel(x, y)[1] == 0xf5);
    }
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

void TestBricks() {
  Bricks game;
  const int initial = allocations;
  game.Start(17);
  const auto start = game;
  assert(!game.Press(Direction::kUp) && !game.Press(Direction::kDown));
  assert(game.Press(Direction::kLeft) && game.paddle_target == start.paddle - Bricks::kPitch);
  assert(game.ball == start.ball && game.paddle == start.paddle);
  for (int i = 1; i <= 8; ++i) {
    assert(game.Step() && game.paddle == start.paddle - 2*i);
  }
  assert(game.Press(Direction::kRight) && game.Step() && game.Step());
  assert(game.paddle == start.paddle - 12);
  assert(game.Press(Direction::kLeft) && game.Step());
  assert(game.paddle == start.paddle - 14);
  for (int i = 0; i < 20; ++i) game.Press(Direction::kRight);
  assert(game.paddle_target == Bricks::kPaddleLimit && !game.Press(Direction::kRight));

  // A hold never pauses after the tap distance or glides on after release.
  game.Start(17);
  assert(game.Press(Direction::kRight));
  for (int i = 1; i <= 34; ++i) {
    assert(game.Step(false, 1) && game.paddle == start.paddle + 2*i);
  }
  assert(game.Step() && game.paddle == start.paddle + 68);
  assert(game.Press(Direction::kLeft) && game.Step(false, -1));
  assert(game.paddle == start.paddle + 66);
  assert(game.Press(Direction::kRight) && game.Step(false, 1));
  assert(game.paddle == start.paddle + 68);
  for (int i = 0; i < 40; ++i) assert(game.Step(false, 1));
  assert(game.paddle == Bricks::kPaddleLimit);
  assert(game.Step(false, -1) && game.paddle == Bricks::kPaddleLimit - 2);

  game.Start(17);
  assert(game.wall == start.wall && game.ball == start.ball);
  for (int i = 0; i < 32; ++i) {
    const Cell before = game.ball;
    assert(game.Step());
    assert(game.ball.y == before.y - 1 && std::abs(game.ball.x - before.x) == 1);
    assert(game.score == 0);
  }
  assert(game.Step() && game.score == 1 && game.remaining == 14);
  assert(game.normal == (Cell{0, 1}) && game.velocity.y == 1);
  assert(game.hit == (Cell{game.ball.x, game.ball.y - Bricks::kRadius}));
  const auto hit = game.hit;
  assert(game.Step() && game.hit == hit);

  game.ball = {Bricks::kLeft + Bricks::kRadius, Bricks::kTop};
  game.velocity = {-1, -1};
  assert(game.Step() && game.velocity == (Cell{1,1}));
  game.ball = {Bricks::kLeft + game.paddle + 6, 308};
  game.velocity = {1, 1};
  assert(game.Step() && game.velocity == (Cell{-1, -1}) && game.state == State::kPlaying);
  game.ball = {55, 308};
  game.velocity = {1, 1};
  assert(game.Step() && game.state == State::kLost && !game.Press(Direction::kRight) && !game.Step());

  // A queued move cannot catch a ball outside the visible paddle.
  game.Start(17);
  game.ball = {Bricks::kLeft + game.paddle - 10, 308};
  game.velocity = {1, 1};
  assert(game.Press(Direction::kLeft) && game.Step() && game.state == State::kLost);

  for (int seed = 1; seed <= 128; ++seed) {
    game.Start(seed);
    assert(game.score == 0 && game.hit.x < 0);
    for (int i = 0; i < 60000 && game.state == State::kPlaying; ++i) {
      const auto previous = game.ball;
      const int paddle = game.paddle;
      assert(game.Step(true));
      assert(std::abs(previous.x - game.ball.x) == 1 && std::abs(previous.y - game.ball.y) == 1);
      assert(std::abs(paddle - game.paddle) <= 1);
      assert(game.paddle >= 0 && game.paddle <= Bricks::kPaddleLimit);
      assert(game.paddle_target == game.paddle);
      assert(game.ball.x >= 44 && game.ball.x <= 316);
      assert(game.ball.y >= Bricks::kTop && game.ball.y < Bricks::kPaddleY);
    }
    assert(game.state == State::kWon && game.remaining == 0 && game.score == 15);
  }
  assert(initial == allocations);
}

void TestStack() {
  Stack game;
  game.Press(Direction::kUp);
  assert(game.piece.turn == 1);
  game.piece = {0, 1, 0, 7};
  const auto before = game.piece;
  assert(!game.Press(Direction::kUp) && !game.Press(Direction::kLeft));
  assert(game.piece == before);
  for (int i = 0; i < 29; ++i) assert(!game.Step());
  assert(game.Step() && game.piece.y == 8);
  // Drop onto the existing base and give the preview a full gravity interval.
  for (int i = 0; i < 29; ++i) assert(!game.Step());
  const auto incoming = game.next;
  assert(game.Press(Direction::kDown));
  assert(game.piece == incoming && game.rows[19] == 0x0f && game.rows[14] == 0);
  for (int i = 15; i <= 18; ++i) assert(game.rows[i] == 1);
  for (int i = 0; i < 29; ++i) assert(!game.Step());
  assert(game.Step() && game.piece.y == incoming.y + 1);
  game = {};
  game.rows[17] = 8;
  game.rows[18] = game.rows[19] = Stack::kFull - 3;
  game.piece = {3, 0, 0, 4};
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
  const auto flat = [](const Piece& piece) {
    const auto cells = piece.Cells();
    const auto bottom = std::max_element(cells.begin(), cells.end(),
        [](Cell a, Cell b) { return a.y < b.y; })->y;
    return std::count_if(cells.begin(), cells.end(), [bottom](Cell p) { return p.y == bottom; }) >= 2;
  };
  unsigned shapes = 0, previews = 0, directions = 0;
  bool left = false, right = false, turned = false;
  for (uint32_t i = 0; i < 512; ++i) {
    const uint32_t seed = i * 2654435761u;
    stack.Start(seed);
    assert(stack.score == 0 && stack.Fits(stack.piece) && stack.Fits(stack.next));
    const auto base = stack.rows;
    const int missing = Stack::kWidth - std::popcount(base.back());
    assert(missing >= 2 && missing <= 4);
    const auto ledges = base[Stack::kHeight - 2];
    assert(std::popcount(ledges) >= 2 && std::popcount(ledges) <= 6);
    assert((ledges & ~base.back()) == 0);
    assert(std::all_of(base.begin(), base.end() - 2, [](auto row) { return row == 0; }));
    assert(flat(stack.piece) && flat(stack.next));
    shapes |= 1u << stack.piece.shape;
    previews |= 1u << stack.next.shape;
    const auto preview = stack.next;
    for (int beat = 1; beat <= 4; ++beat) {
      const auto before = stack.piece;
      assert(stack.Step(true) && stack.piece.y == before.y + 1);
      const int dx = stack.piece.x - before.x;
      const bool turn = before.turn != stack.piece.turn;
      assert(std::abs(dx) + int(turn) == 1);
      assert(flat(stack.piece) && stack.Fits(stack.piece));
      assert(stack.rows == base && stack.next == preview && stack.score == 0);
      left |= dx < 0;
      right |= dx > 0;
      turned |= turn;
    }
    // The fourth adjustment leaves a real opening that can be played by hand.
    Stack manual = stack;
    assert(manual.Press(Direction::kLeft));
    const auto moved = manual.piece;
    for (int j = 0; j < 29; ++j) assert(!manual.Step());
    assert(manual.piece == moved && manual.score == 0);
    assert(manual.Press(Direction::kRight));
    while (manual.Fall()) {}
    auto full = base.back();
    for (auto [x,y] : manual.piece.Cells()) if (y == Stack::kHeight - 1) full |= 1u << x;
    assert(full == Stack::kFull);
    assert(manual.piece.y - stack.piece.y >= 4);
    manual.Lock();
    assert(stack.Plan() == Direction::kDown);
    assert(stack.Step(true) && stack.score == 10 && stack.piece == preview);
    assert(stack.clear_top == Stack::kHeight - 1 && stack.clear_bottom == stack.clear_top);
    assert(stack.rows == manual.rows && stack.next == manual.next && stack.score == manual.score);
    assert((stack.rows.back() & ledges) == ledges);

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
  assert(left && right && turned);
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
  int turns = 0, slides = 0, locks = 0, fast_drops = 0;
  for (int i = 0; i < 360; ++i) {
    trail.Step(true);
    const auto before = stack.piece, preview = stack.next;
    const auto rows = stack.rows;
    auto below = before;
    ++below.y;
    const bool can_fall = stack.Fits(below);
    assert(stack.Step(true));
    if (rows == stack.rows) {
      const auto after = stack.piece;
      assert(stack.Fits(after) && after.shape == before.shape && after.y == before.y + 1);
      const int dx = std::abs(after.x - before.x);
      if (before.turn != after.turn) {
        assert(dx == 0 && after.turn == (before.turn + 1) % 4);
        ++turns;
      } else {
        assert(dx <= 1);
        slides += dx;
      }
    } else {
      assert(stack.piece == preview);
      if (can_fall) ++fast_drops;
      ++locks;
    }
    assert(inside(trail.pickup));
    for (int j = 0; j < trail.length; ++j) assert(inside(trail.body[j]));
  }
  Trail manual;
  for (int i = 0; i < 64; ++i) manual.Step();
  assert(manual.body[0].y == 0 && manual.state == State::kPlaying);
  assert(trail.length >= 9);
  assert(turns && slides && locks && fast_drops > 1 && stack.score >= 10);
  assert(allocations == initial);
}

int main() {
  TestOpenings();
  TestAutoplay();
  showcase::TestRenderer();
  showcase::TestTrail();
  showcase::TestPickupMargin();
  showcase::TestStack();
  showcase::TestBricks();
  showcase::TestFlight();
}
