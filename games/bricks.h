#pragma once

#include "trail.h"

namespace showcase {

struct Bricks {
  // Moving parts and contact points use board pixels. One input spans a cell.
  static constexpr int kColumns = 6, kRows = 3, kWidth = kColumns * 3, kPaddleWidth = 4;
  static constexpr int kPitch = 16, kBrickPitch = 3 * kPitch, kRadius = 8;
  static constexpr int kPaddleSpan = kPaddleWidth * kPitch;
  static constexpr int kPaddleLimit = kWidth * kPitch - kPaddleSpan;
  static constexpr int kLeft = (360 - kWidth * kPitch) / 2, kTop = 44, kPaddleY = 324;
  static constexpr int kHalfBrick = kBrickPitch / 2 - 1, kHalfTile = kPitch / 2 - 1;
  static constexpr Cell Center(int col, int row) {
    return {kLeft + col * kBrickPitch + kBrickPitch / 2, 68 + row * kPitch};
  }

  std::array<std::array<bool, kColumns>, kRows> wall{};
  int paddle = kPaddleLimit / 2, paddle_target = paddle;
  Cell ball{180, 148}, velocity{1, -1};
  Cell hit{-1, -1}, normal{};
  int score = 0, remaining = 0;
  State state = State::kPlaying;

  void Start(uint32_t seed);
  bool Press(Direction key);
  bool Step(bool automatic = false, int axis = 0);
};

}
