#pragma once

#include <array>
#include <cstdint>

namespace showcase {

enum class Direction { kUp, kRight, kDown, kLeft };
enum class State { kPlaying, kLost, kWon };

struct Cell {
  int x;
  int y;
  bool operator==(const Cell&) const = default;
};

struct Trail {
  static constexpr int kWidth = 20;
  static constexpr int kInset = 1;
  static constexpr int kCapacity = kWidth * kWidth;
  std::array<Cell, kCapacity> body{{{9, 8}, {9, 9}, {9, 10}, {9, 11}}};
  int length = 4;
  Cell pickup{11, 16};
  Cell eaten{-1, -1};
  Cell bite_direction{};
  Direction direction = Direction::kUp;
  std::array<Direction, 2> queue{};
  int pending = 0;
  int ticks = 0;
  uint32_t seed = 17;
  State state = State::kPlaying;

  Direction Heading() const { return pending ? queue[pending - 1] : direction; }
  void Press(Direction key);
  void Start(uint32_t round_seed);
  bool Step(bool automatic = false);
  Direction Steer() const;
  void PlacePickup(bool automatic = false);
};

}
