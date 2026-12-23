#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <variant>

#include "bricks.h"
#include "flight.h"

#include "mooncake_ui/render/compositor.h"
#include "mooncake_ui/render/display_backend.h"
#include "mooncake_ui/render/software_rasterizer.h"
#include "stack.h"
#include "trail.h"

namespace showcase {

using Board = std::variant<Trail, Stack, Bricks, Flight>;

class Renderer final : private mcui::render::IDisplayBackend {
 public:
  explicit Renderer(bool mono = false, bool wide = false);
  bool Paint(const Board& board,
             float pop = 0, bool dim = false, int intro_ms = -1, float burst = 0);
  const uint8_t* pixels() const { return rgba_.data(); }
  int width() const { return width_; }
  std::size_t length() const { return width_ * height_ * 4; }

 private:
  static constexpr int kSide = 360;
  mcui::render::DisplayCaps Caps() const override;
  void Present(const mcui::render::Rect& area, const mcui::render::Surface& src) override;

  static_assert(Flight::kWidth * Flight::kHeight <= kSide * kSide);
  const bool mono_;
  const int16_t width_, height_;
  std::array<uint32_t, kSide * kSide> surface_{};
  std::array<uint8_t, kSide * kSide * 4> rgba_{};
  mcui::render::StaticDisplayList<420> current_;
  mcui::render::StaticDisplayList<420> history_;
  mcui::render::SoftwareRasterizer rasterizer_;
  mcui::render::Compositor compositor_;
};

}
