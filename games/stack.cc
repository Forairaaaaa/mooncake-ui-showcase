#include "stack.h"

#include <algorithm>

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

bool Stack::Fits(const Piece& candidate) const {
  for (const auto& [x, y] : candidate.Cells()) {
    if (x < 0 || x >= kWidth || y < 0 || y >= kHeight || (rows[y] & (1u << x))) return false;
  }
  return true;
}

void Stack::Lock() {
  for (const auto& [x, y] : piece.Cells()) rows[y] |= 1u << x;
  int dest = kHeight;
  for (int y = kHeight - 1; y >= 0; --y) {
    if (rows[y] != kFull) rows[--dest] = rows[y];
  }
  std::fill_n(rows.begin(), dest, 0);
  score = std::min(score + dest * 10, 999999);
  piece = next;
  seed = 1664525u * seed + 1013904223u;
  next = Piece{static_cast<int>(seed >> 30)};
  if (!Fits(piece)) state = State::kLost;
}

bool Stack::Press(Direction key) {
  if (state == State::kLost) return false;
  state = State::kPlaying;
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

bool Stack::Step() {
  return state == State::kPlaying && ++ticks >= 30 && Press(Direction::kDown);
}

void Stack::Pause() {
  if (state == State::kPlaying) state = State::kPaused;
}

}
