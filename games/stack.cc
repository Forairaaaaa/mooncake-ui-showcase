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

void Stack::Start(uint32_t round_seed) {
  *this = {};
  seed = round_seed;
  rows.fill(0);
  // Start with a grounded piece and one in flight, leaving room to steer either way.
  Piece base{Pick(seed, 4), Pick(seed, 4), 2 + Pick(seed, kWidth - 4), 2};
  while (Fits(base)) ++base.y;
  --base.y;
  for (const auto& [x, y] : base.Cells()) rows[y] |= 1u << x;
  piece = {Pick(seed, 4), Pick(seed, 4), 4 + Pick(seed, kWidth - 8), 6 + Pick(seed, 5)};
  next = Piece{Pick(seed, 4)};
}

bool Stack::Fits(const Piece& candidate) const {
  for (const auto& [x, y] : candidate.Cells()) {
    if (x < 0 || x >= kWidth || y < 0 || y >= kHeight || (rows[y] & (1u << x))) return false;
  }
  return true;
}

void Stack::Lock() {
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
    case Direction::kDown: ++candidate.y; ticks = 0; break;
  }
  if (Fits(candidate)) {
    piece = candidate;
  } else if (key == Direction::kDown) {
    Lock();
  } else {
    return false;
  }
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

Direction Stack::Plan() const {
  // Try only placements reachable by turning, sliding and then dropping.
  // Execute one input per beat so a player can take over anywhere in the move.
  int best = std::numeric_limits<int>::max();
  Direction action = Direction::kDown;
  Piece rotated = piece;
  for (int turns = 0; turns < 4 && Fits(rotated); ++turns) {
    for (int step : {-1, 1}) {
      Piece slide = rotated;
      if (step == 1) ++slide.x;
      for (; Fits(slide); slide.x += step) {
        Stack trial = *this;
        trial.piece = slide;
        while (trial.Fits(trial.piece)) ++trial.piece.y;
        --trial.piece.y;
        trial.Lock();
        const int cost = Cost(trial) - (trial.score - score) + turns +
                         std::abs(slide.x - piece.x) + (trial.state == State::kLost ? 10000 : 0);
        if (cost >= best) continue;
        best = cost;
        if (turns) action = Direction::kUp;
        else if (slide.x == piece.x) action = Direction::kDown;
        else action = step < 0 ? Direction::kLeft : Direction::kRight;
      }
    }
    if (piece.shape == 3) break;
    rotated.turn = (rotated.turn + 1) % 4;
  }
  return action;
}

bool Stack::Step(bool automatic) {
  if (state != State::kPlaying || (!automatic && ++ticks < 30)) return false;
  ticks = 0;
  return Press(automatic ? Plan() : Direction::kDown);
}

}
