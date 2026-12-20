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
constexpr int kOpeningMoves = 4;
constexpr int kFastRow = Stack::kHeight * 3 / 5;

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
  piece = OpeningPiece(seed);
  next = OpeningPiece(seed);

  // Build backwards from a reachable landing. Both flat L poses are valid,
  // so an upright L can spend its first beat turning instead of sliding.
  Piece landing = piece;
  landing.x = 0;
  const bool turn = piece.shape == 1 && piece.turn == 0 && Pick(seed, 2);
  if (turn) ++landing.turn;
  const int travel = kOpeningMoves - int(turn);
  const auto cells = landing.Cells();
  const auto [left, right] = std::minmax_element(cells.begin(), cells.end(),
      [](Cell a, Cell b) { return a.x < b.x; });
  const int width = right->x - left->x + 1;
  // Each flat foot spans its full width. Keep two cells on either side
  // of the path for manual steering and a visible ledge beside the gap.
  constexpr int kMargin = 2;
  const int leftmost = kMargin + Pick(seed, kWidth - 2 * kMargin - width - travel + 1);
  const bool go_left = Pick(seed, 2);
  const int gap = leftmost + (go_left ? 0 : travel);
  rows.back() = kFull ^ (((1u << width) - 1) << gap);
  piece.x = leftmost + (go_left ? travel : 0) - left->x;
  piece.y = kFastRow - kOpeningMoves + Pick(seed, 3);

  // Break up the skyline with a short ledge and an occasional smaller one.
  // Both sit on solid cells and leave the whole landing path open.
  const int right_edge = gap + width;
  const int right_span = kWidth - right_edge;
  const bool longer_left = gap > right_span || (gap == right_span && Pick(seed, 2));
  const auto ledge = [&](int start, int span, bool longer) {
    const int length = (longer ? 2 : 0) + Pick(seed, 3);
    const int x = start + Pick(seed, span - length + 1);
    rows[kHeight - 2] |= ((1u << length) - 1) << x;
  };
  ledge(0, gap, longer_left);
  ledge(right_edge, right_span, !longer_left);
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
  // Only accelerate once all useful turns and slides are complete.
  if (!action && piece.y >= kFastRow) return Direction::kDown;
  return action;
}

bool Stack::Step(bool automatic) {
  if (state != State::kPlaying || (!automatic && ++ticks < 30)) return false;
  ticks = 0;
  if (automatic) {
    if (const auto steer = Plan()) {
      Press(*steer);
      if (*steer == Direction::kDown) return true;
    }
  }
  if (!Fall()) Lock();
  return true;
}

}
