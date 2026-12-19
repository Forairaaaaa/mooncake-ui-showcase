#include "trail.h"

#include <algorithm>

#include "random.h"

namespace showcase {

constexpr Cell kMoves[] = {{0, -1}, {1, 0}, {0, 1}, {-1, 0}};

static constexpr bool Inside(Cell p, int inset) {
  return p.x >= inset && p.y >= inset && p.x < Trail::kWidth - inset && p.y < Trail::kWidth - inset;
}

void Trail::Start(uint32_t round_seed) {
  *this = {};
  seed = round_seed;
  direction = static_cast<Direction>(Pick(seed, 4));
  const Cell move = kMoves[static_cast<int>(direction)];
  const Cell head{6 + Pick(seed, 8), 6 + Pick(seed, 8)};
  for (int i = 0; i < length; ++i) body[i] = {head.x - i * move.x, head.y - i * move.y};
  PlacePickup(true);
}

void Trail::Press(Direction key) {
  if (state == State::kLost || state == State::kWon) return;
  const auto previous = pending ? queue[pending - 1] : direction;
  if (pending == 2 || (static_cast<int>(key) & 1) == (static_cast<int>(previous) & 1)) return;
  queue[pending++] = key;
}

void Trail::PlacePickup(bool automatic) {
  // Manual play can put part of the body in the margin. Only count the
  // occupied interior cells when deciding whether the margin is needed.
  constexpr int span = kWidth - 2 * kInset;
  int free = span * span;
  std::array<bool, kCapacity> occupied{};
  for (int i = 0; i < length; ++i) {
    occupied[body[i].y * kWidth + body[i].x] = true;
    if (Inside(body[i], kInset)) --free;
  }
  if (length == kCapacity || (automatic && !free)) {
    state = State::kWon;
    return;
  }
  const int inset = free ? kInset : 0;
  int choice = Pick(seed, free ? free : kCapacity - length);
  for (int y = inset; y < kWidth - inset; ++y) {
    for (int x = inset; x < kWidth - inset; ++x) {
      if (!occupied[y * kWidth + x] && choice-- == 0) {
        pickup = {x, y};
        return;
      }
    }
  }
}

Direction Trail::Steer() const {
  // Search from the head. The tail leaves its cell on the next step.
  std::array<int, kCapacity> first{};
  first.fill(-1);
  const auto index = [](Cell p) { return p.y * kWidth + p.x; };
  for (int i = 0; i < length - 1; ++i) first[index(body[i])] = -2;
  std::array<Cell, kCapacity> path;
  path[0] = body[0];
  int count = 1;
  for (int i = 0; i < count; ++i) {
    const auto [x, y] = path[i];
    for (int d = 0; d < 4; ++d) {
      Cell p{x + kMoves[d].x, y + kMoves[d].y};
      if (!Inside(p, kInset)) continue;
      auto& step = first[index(p)];
      if (step != -1) continue;
      step = i ? first[index(path[i])] : d;
      if (p == pickup) return static_cast<Direction>(step);
      path[count++] = p;
    }
  }
  // With food cut off, follow the moving tail or head into open space.
  const int tail = first[index(body[length - 1])];
  if (tail >= 0) return static_cast<Direction>(tail);
  if (count > 1) return static_cast<Direction>(first[index(path[count - 1])]);
  return direction;
}

bool Trail::Step(bool automatic) {
  if (state != State::kPlaying || (!automatic && ++ticks < 8)) return false;
  ticks = 0;
  if (automatic) {
    direction = Steer();
    pending = 0;
  } else if (pending) {
    direction = queue[0];
    queue[0] = queue[1];
    --pending;
  }

  const auto move = kMoves[static_cast<int>(direction)];
  const Cell head{body[0].x + move.x, body[0].y + move.y};
  const bool eat = head == pickup;
  const auto end = body.begin() + length - (eat ? 0 : 1);
  if (!Inside(head, automatic ? kInset : 0) ||
      std::find(body.begin(), end, head) != end) {
    state = State::kLost;
    return true;
  }
  std::move_backward(body.begin(), end, end + 1);
  body[0] = head;
  if (eat) {
    ++length;
    eaten = head;
    bite_direction = move;
    PlacePickup(automatic);
  }
  return true;
}

}
