#pragma once

#include "trail.h"

namespace showcase {

// The long cover frame runs at a fixed 10 ms step, like Bricks.
struct Flight {
  static constexpr int kWidth = 736, kHeight = 160, kPitch = 10;
  // Both planes are anchored at the intersection of the wing and fuselage.
  static constexpr std::array<Cell, 4> kPlayer{{{0,-1}, {0,0}, {1,0}, {0,1}}};
  static constexpr std::array<Cell, 4> kEnemy{{{0,-1}, {-1,0}, {0,0}, {0,1}}};
  static constexpr Cell kShotHalf{6, 3};
  static constexpr Cell Center(Cell anchor, Cell offset) {
    return {anchor.x + offset.x * kPitch, anchor.y + offset.y * kPitch};
  }

  struct Fighter {
    Cell pos{};
    int lane = 0, phase = 0;
  };
  struct Shot {
    Cell pos{};
    int dy = 0;  // Vertical travel per 100 ticks.
    int remainder = 0;
    bool active = false;
  };

  Cell player{104, 80};
  std::array<Fighter, 4> enemies{};
  std::array<Shot, 8> red{};
  std::array<Shot, 6> black{};
  Cell hit{-1,-1};
  State state = State::kPlaying;
  uint32_t seed = 0;
  int score = 0, ticks = 0;

  void Start(uint32_t round_seed);
  void Press(Direction key);
  bool Step(bool automatic = false, int directions = 0);

 private:
  void Move(int dx, int dy);
  void Pilot();
  void Spawn(Fighter& enemy);
};

}
