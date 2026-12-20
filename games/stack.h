#pragma once

#include <array>
#include <cstdint>
#include <optional>

#include "trail.h"

namespace showcase {

struct Piece {
  int shape = 2;
  int turn = 0;
  int x = 6;
  int y = 1;

  std::array<Cell, 4> Cells() const;
  bool operator==(const Piece&) const = default;
};

struct Stack {
  static constexpr int kWidth = 14;
  static constexpr int kHeight = 20;
  static constexpr uint16_t kFull = (1 << kWidth) - 1;
  std::array<uint16_t, kHeight> rows = [] {
    std::array<uint16_t, kHeight> field{};
    field[19] = 0x0f;
    return field;
  }();
  Piece piece{2, 0, 7, 10};
  Piece next{1};
  State state = State::kPlaying;
  int score = 0;
  int clear_top = kHeight;
  int clear_bottom = -1;
  int ticks = 0;
  uint32_t seed = 97;

  bool Fits(const Piece& candidate) const;
  bool Press(Direction key);
  void Start(uint32_t round_seed);
  bool Step(bool automatic = false);
  std::optional<Direction> Plan() const;
  bool Fall();
  void Drop();
  void Lock();
};

}
