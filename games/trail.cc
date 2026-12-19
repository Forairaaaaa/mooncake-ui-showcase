#include "trail.h"

#include <algorithm>

namespace showcase {

void Trail::Press(Direction key) {
  if (state == State::kLost || state == State::kWon) return;
  state = State::kPlaying;
  const auto previous = pending ? queue[pending - 1] : direction;
  if (pending == 2 || (static_cast<int>(key) & 1) == (static_cast<int>(previous) & 1)) return;
  queue[pending++] = key;
}

void Trail::Pause() {
  if (state == State::kPlaying) state = State::kPaused;
  pending = 0;
}

void Trail::PlacePickup() {
  if (length == kCapacity) {
    state = State::kWon;
    return;
  }
  std::array<bool, kCapacity> occupied{};
  for (int i = 0; i < length; ++i) occupied[body[i].y * kWidth + body[i].x] = true;
  seed = seed * 1664525u + 1013904223u;
  int choice = seed % (kCapacity - length);
  for (int i = 0; i < kCapacity; ++i) {
    if (!occupied[i] && choice-- == 0) {
      pickup = {i % kWidth, i / kWidth};
      return;
    }
  }
}

bool Trail::Step() {
  if (state != State::kPlaying || ++ticks < 8) return false;
  ticks = 0;
  if (pending) {
    direction = queue[0];
    queue[0] = queue[1];
    --pending;
  }
  constexpr Cell kMoves[] = {{0, -1}, {1, 0}, {0, 1}, {-1, 0}};
  const auto move = kMoves[static_cast<int>(direction)];
  const Cell head{body[0].x + move.x, body[0].y + move.y};
  const bool eat = head == pickup;
  const auto end = body.begin() + length - (eat ? 0 : 1);
  if (head.x < 0 || head.x >= kWidth || head.y < 0 || head.y >= kWidth ||
      std::find(body.begin(), end, head) != end) {
    state = State::kLost;
    return true;
  }
  std::move_backward(body.begin(), end, end + 1);
  body[0] = head;
  if (eat) {
    ++length;
    PlacePickup();
  }
  return true;
}

}
