#pragma once
#include <array>
#include <mooncake_ui/render/display_backend.h>

// The factory apps present small RGB565 strips. Keep them in a single
// persistent LCD image and upload at most once per changed animation frame.
class WatchDisplay final : public mcui::render::IDisplayBackend {
 public:
  static constexpr int size = 466;
  mcui::render::DisplayCaps Caps() const override { return {.width=size, .height=size}; }
  void Present(const mcui::render::Rect& area, const mcui::render::Surface& src) override;
  bool flush();

 private:
  std::array<uint16_t, size * size> pixels{};
  uint32_t revision = 0;
  bool dirty = false;
};
