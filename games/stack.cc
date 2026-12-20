#include "stack.h"

#include <algorithm>
#include <cstdlib>
#include <limits>

#include "random.h"

namespace showcase {

std::array<Cell, 4> Piece::Cells() const {
  constexpr Cell kShapes[][4] = {
      {{-1, 0}, {0, 0}, {1, 0}, {2, 0}},
      {{0, -1}, {0, 0}, {0, 1}, {-1, 1}},
      {{0, -1}, {0, 0}, {-1, 0}, {0, 1}},
      {{0, 0}, {1, 0}, {0, 1}, {1, 1}},
  };
  std::array<Cell, 4> cells{};
  for (int i = 0; i < 4; ++i) {
    auto [dx, dy] = kShapes[shape][i];
    for (int n = 0; n < turn && shape != 3; ++n) {
      const int prev = dx;
      dx = -dy;
      dy = prev;
    }
    cells[i] = {x + dx, y + dy};
  }
  return cells;
}

namespace {
// Give each shape the same odds, then choose a flat bottom for the opening
// composition. The L has two such poses. The T rests on its crossbar.
Piece OpeningPiece(uint32_t& seed) {
  const int shape = Pick(seed, 4);
  if (shape == 1) return {shape, Pick(seed, 2)};
  if (shape == 2) return {shape, 1};
  return {shape};
}
}

void Stack::Start(uint32_t round_seed) {
  *this = {};
  seed = round_seed;
  rows.fill(0);
  // Start with a grounded piece and one in flight, leaving room to steer either way.
  auto base = OpeningPiece(seed);
  base.x = 2 + Pick(seed, kWidth - 4);
  base.y = 2;
  while (Fits(base)) ++base.y;
  --base.y;
  for (const auto& [x, y] : base.Cells()) rows[y] |= 1u << x;
  piece = OpeningPiece(seed);
  piece.x = 4 + Pick(seed, kWidth - 8);
  piece.y = 6 + Pick(seed, 5);
  next = OpeningPiece(seed);
}

bool Stack::Fits(const Piece& candidate) const {
  for (const auto& [x, y] : candidate.Cells()) {
    if (x < 0 || x >= kWidth || y < 0 || y >= kHeight || (rows[y] & (1u << x))) return false;
  }
  return true;
}

bool Stack::Fall() {
  Piece below = piece;
  ++below.y;
  if (!Fits(below)) return false;
  piece = below;
  return true;
}

void Stack::Drop() {
  while (Fall()) {}
  Lock();
}

void Stack::Lock() {
  ticks = 0;
  for (const auto& [x, y] : piece.Cells()) rows[y] |= 1u << x;
  clear_top = kHeight;
  clear_bottom = -1;
  int dest = kHeight;
  for (int y = kHeight - 1; y >= 0; --y) {
    if (rows[y] == kFull) {
      clear_top = y;
      if (clear_bottom < 0) clear_bottom = y;
    } else {
      rows[--dest] = rows[y];
    }
  }
  std::fill_n(rows.begin(), dest, 0);
  score = std::min(score + dest * 10, 999999);
  piece = next;
  next = Piece{Pick(seed, 4)};
  if (!Fits(piece)) state = State::kLost;
}

bool Stack::Press(Direction key) {
  if (state == State::kLost) return false;
  Piece candidate = piece;
  switch (key) {
    case Direction::kUp: candidate.turn = (candidate.turn + 1) % 4; break;
    case Direction::kRight: ++candidate.x; break;
    case Direction::kLeft: --candidate.x; break;
    case Direction::kDown: Drop(); return true;
  }
  if (!Fits(candidate)) return false;
  piece = candidate;
  return true;
}

namespace {
// Prefer flat landings and complete rows. Count empty cells below the surface
// after the line clear so gaps under an overhang carry a real cost.
int Cost(const Stack& field) {
  int height = 0, holes = 0, slope = 0, previous = 0;
  for (int x = 0; x < Stack::kWidth; ++x) {
    int column = 0;
    for (int y = 0; y < Stack::kHeight; ++y) {
      if (field.rows[y] & (1u << x)) {
        if (!column) column = Stack::kHeight - y;
      } else if (column) {
        ++holes;
      }
    }
    height += column;
    if (x) slope += std::abs(column - previous);
    previous = column;
  }
  return 5 * height + 38 * holes + 4 * slope;
}
}

std::optional<Direction> Stack::Plan() const {
  // Each turn or slide costs one row of travel. Only score paths that
  // can descend after every adjustment, including the last one.
  int best = std::numeric_limits<int>::max();
  std::optional<Direction> action;
  const auto consider = [&](Stack trial, int moves, std::optional<Direction> first) {
    trial.Drop();
    const int cost = Cost(trial) - (trial.score - score) + moves +
                     (trial.state == State::kLost ? 10000 : 0);
    if (cost < best) {
      best = cost;
      action = first;
    }
  };

  Stack rotated = *this;
  for (int turns = 0; turns < 4; ++turns) {
    if (turns && (!rotated.Press(Direction::kUp) || !rotated.Fall())) break;
    consider(rotated, turns, turns ? std::optional{Direction::kUp} : std::nullopt);
    for (auto dir : {Direction::kLeft, Direction::kRight}) {
      Stack slide = rotated;
      int moves = turns;
      while (slide.Press(dir) && slide.Fall()) {
        consider(slide, ++moves, turns ? Direction::kUp : dir);
      }
    }
    if (piece.shape == 3) break;
  }
  return action;
}

bool Stack::Step(bool automatic) {
  if (state != State::kPlaying || (!automatic && ++ticks < 30)) return false;
  ticks = 0;
  if (automatic) {
    if (const auto steer = Plan()) Press(*steer);
  }
  if (!Fall()) Lock();
  return true;
}

}
