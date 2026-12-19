#pragma once

#include <cstdint>

namespace showcase {

// One stream per round, shared by the opening layout and subsequent spawns.
inline int Pick(uint32_t& seed, int count) {
  seed = seed * 1664525u + 1013904223u;
  return static_cast<int>((uint64_t{seed} * count) >> 32);
}

}
