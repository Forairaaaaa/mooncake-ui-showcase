#include "flight.h"

#include <algorithm>
#include <cstdlib>

#include "random.h"

namespace showcase {
namespace {

void Fire(auto& shots, Cell pos, int dy = 0) {
  for (auto& shot : shots) {
    if (!shot.active) {
      shot = {pos, dy, 0, true};
      return;
    }
  }
}

bool Touches(Cell anchor, const auto& shape, Cell point, Cell half) {
  for (const Cell offset : shape) {
    const Cell cell = Flight::Center(anchor, offset);
    if (std::abs(cell.x - point.x) < Flight::kPitch / 2 + half.x &&
        std::abs(cell.y - point.y) < Flight::kPitch / 2 + half.y) return true;
  }
  return false;
}

}

void Flight::Start(uint32_t round_seed) {
  *this = {};
  seed = round_seed;
  const int side = Pick(seed, 2) ? 1 : -1;
  enemies = {{{{402, 71}, 80, 0},
              {{536, 80 + side * 43}, 80 + side * 43, 90},
              {{678, 80 - side * 43}, 80 - side * 43, 90},
              {{850, 80}, 80, 90}}};
  Fire(red, {player.x + 60, player.y});
  Fire(red, {player.x + 172, player.y});
  Fire(black, {444, 80 + side * 36}, -side * 16);
}

void Flight::Move(int dx, int dy) {
  player.x = std::clamp(player.x + dx, 42, kWidth - 42);
  player.y = std::clamp(player.y + dy, 28, kHeight - 28);
}

void Flight::Press(Direction key) {
  if (state != State::kPlaying) return;
  constexpr Cell steps[] = {{0,-1},{1,0},{0,1},{-1,0}};
  const auto step = steps[static_cast<int>(key)];
  Move(step.x * kPitch, step.y * kPitch);
}

void Flight::Spawn(Fighter& enemy) {
  int next = kWidth + 25;
  for (const auto& other : enemies) next = std::max(next, other.pos.x + 94);
  const int lane = 34 + Pick(seed, 93);
  enemy = {{next + Pick(seed, 23), lane}, lane, Pick(seed, 360)};
}

void Flight::Pilot() {
  // Line up a shot, then break away when a projectile approaches the wings.
  const Fighter* target = nullptr;
  for (const auto& enemy : enemies) {
    if (enemy.pos.x > player.x && (!target || enemy.pos.x < target->pos.x)) target = &enemy;
  }
  int goal = target && target->pos.x < 435 ? target->pos.y : kHeight / 2;
  const auto avoid = [&](Cell point) {
    if (point.x < player.x - 18 || point.x > player.x + 116) return;
    const int gap = point.y - player.y;
    if (std::abs(gap) < 30) {
      const bool above = point.y > 98 || (point.y >= 62 && gap >= 0);
      goal = point.y + (above ? -35 : 35);
    }
  };
  for (const auto& enemy : enemies) avoid(enemy.pos);
  for (const auto& shot : black) if (shot.active) avoid(shot.pos);
  const int cruise = 82 + std::abs((ticks / 4) % 120 - 60);
  Move(std::clamp(cruise - player.x, -1, 1), std::clamp(goal - player.y, -1, 1));
}

bool Flight::Step(bool automatic, int directions) {
  if (state != State::kPlaying) return false;
  ++ticks;
  if (automatic) {
    Pilot();
  } else {
    const auto held = [directions](Direction d) { return (directions >> static_cast<int>(d)) & 1; };
    Move(3 * (held(Direction::kRight) - held(Direction::kLeft)),
         2 * (held(Direction::kDown) - held(Direction::kUp)));
  }
  constexpr int muzzle = kPitch + kPitch / 2 + kShotHalf.x + 2;
  if (ticks % 42 == 30) Fire(red, {player.x + muzzle, player.y});
  for (auto& enemy : enemies) {
    auto& p = enemy.pos;
    p.x -= 1 + ticks % 2;
    enemy.phase = (enemy.phase + 1) % 360;
    p.y = enemy.lane + 9 - std::abs(enemy.phase - 180) / 10;
    if (p.x < -25) Spawn(enemy);
    for (const Cell offset : kEnemy) {
      if (Touches(player, kPlayer, Center(p, offset), {kPitch / 2, kPitch / 2})) state = State::kLost;
    }
  }
  if (ticks % 110 == 64) {
    const auto first = Pick(seed, int(enemies.size()));
    for (size_t i = 0; i < enemies.size(); ++i) {
      const Cell p = enemies[(first + i) % enemies.size()].pos;
      if (p.x < player.x + 115 || p.x > kWidth - 24) continue;
      const Cell origin{p.x - muzzle, p.y};
      const int aim = 200 * (player.y - p.y) / (origin.x - player.x);
      Fire(black, origin, std::clamp(aim, -45, 45));
      break;
    }
  }
  for (auto& shot : red) {
    if (!shot.active) continue;
    shot.pos.x += 4;
    if (shot.pos.x > kWidth + 6) shot.active = false;
    for (auto& enemy : enemies) {
      if (enemy.pos.x > kWidth || !Touches(enemy.pos, kEnemy, shot.pos, kShotHalf)) continue;
      hit = enemy.pos;
      shot.active = false;
      score += 10;
      Spawn(enemy);
      break;
    }
  }
  for (auto& shot : black) {
    if (!shot.active) continue;
    shot.pos.x -= 2;
    shot.remainder += shot.dy;
    shot.pos.y += shot.remainder / 100;
    shot.remainder %= 100;
    if (shot.pos.x < -6 || shot.pos.y < 0 || shot.pos.y >= kHeight) shot.active = false;
    if (Touches(player, kPlayer, shot.pos, kShotHalf)) state = State::kLost;
  }
  return true;
}

}
