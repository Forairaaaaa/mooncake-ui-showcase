#include "bricks.h"

#include <algorithm>
#include <cstdlib>

#include "random.h"

namespace showcase {

void Bricks::Start(uint32_t seed) {
  *this = {};
  ball.x = kLeft + (4 + Pick(seed, kWidth - 8)) * kPitch + kRadius;
  velocity.x = Pick(seed, 2) ? 1 : -1;
  // Vary the gaps while leaving a brick in the path of the opening shot.
  const int distance = ball.y - Center(0, kRows - 1).y - kHalfTile - kRadius;
  const int first = (ball.x + velocity.x * distance - kLeft) / kBrickPitch;
  for (int y = 0; y < kRows; ++y) {
    wall[y].fill(true);
    int gap = Pick(seed, kColumns);
    if (y == kRows - 1 && gap == first) gap = (gap + 1) % kColumns;
    wall[y][gap] = false;
    remaining += kColumns - 1;
  }
}

bool Bricks::Press(Direction key) {
  if (state != State::kPlaying) return false;
  // A reversal starts at the visible paddle, even during a queued tap.
  if (key == Direction::kLeft && paddle_target > 0)
    paddle_target = std::max(0, std::min(paddle, paddle_target) - kPitch);
  else if (key == Direction::kRight && paddle_target < kPaddleLimit)
    paddle_target = std::min(kPaddleLimit, std::max(paddle, paddle_target) + kPitch);
  else return false;
  return true;
}

bool Bricks::Step(bool automatic, int axis) {
  if (state != State::kPlaying) return false;
  if (ball.x <= kLeft + kRadius) velocity.x = 1;
  if (ball.x >= kLeft + kWidth * kPitch - kRadius) velocity.x = -1;
  if (ball.y <= kTop) velocity.y = 1;
  ball.x += velocity.x;
  ball.y += velocity.y;

  // Follow the ball continuously. Hand control over at the visible position.
  const int x = ball.x - kLeft;
  if (automatic) {
    const int aim = std::clamp(x - kPaddleSpan / 2, 0, kPaddleLimit);
    paddle += std::clamp(aim - paddle, -1, 1);
    paddle_target = paddle;
  } else {
    // A tap finishes one cell. A hold extends the trip only one tick ahead,
    // so lifting a finger stops the paddle without an extra cell of travel.
    if (axis < 0) paddle_target = std::max(0, std::min(paddle_target, paddle - 2));
    if (axis > 0) paddle_target = std::min(kPaddleLimit, std::max(paddle_target, paddle + 2));
    paddle += std::clamp(paddle_target - paddle, -2, 2);
  }
  if (velocity.y > 0 && ball.y == kPaddleY - kHalfTile - kRadius) {
    const int offset = x - paddle;
    if (offset < 0 || offset >= kPaddleSpan) {
      state = State::kLost;
    } else {
      if (offset < kPitch) velocity.x = -1;
      if (offset >= (kPaddleWidth - 1) * kPitch) velocity.x = 1;
      velocity.y = -1;
    }
    return true;
  }

  for (int row = 0; row < kRows; ++row) {
    if (std::abs(ball.y - Center(0, row).y) > kHalfTile + kRadius) continue;
    for (int col = 0; col < kColumns; ++col) {
      if (!wall[row][col]) continue;
      const Cell center = Center(col, row);
      const int dx = std::clamp(ball.x, center.x - kHalfBrick, center.x + kHalfBrick) - ball.x;
      const int dy = std::clamp(ball.y, center.y - kHalfTile, center.y + kHalfTile) - ball.y;
      if (dx * dx + dy * dy > kRadius * kRadius) continue;

      // Keep the contact and outward face normal after the ball moves away.
      hit = {ball.x + dx, ball.y + dy};
      if (std::abs(dx) > std::abs(dy)) {
        velocity.x *= -1;
        normal = {velocity.x, 0};
      } else {
        velocity.y *= -1;
        normal = {0, velocity.y};
      }
      wall[row][col] = false;
      ++score;
      if (!--remaining) state = State::kWon;
      return true;
    }
  }
  return true;
}

}
