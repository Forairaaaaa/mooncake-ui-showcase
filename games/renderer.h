#pragma once

#include <array>
#include <cstdint>

#include "mooncake_ui/render/compositor.h"
#include "mooncake_ui/render/software_rasterizer.h"
#include "stack.h"
#include "trail.h"
#include "wasm_backend.h"

namespace showcase {

class Renderer {
 public:
  Renderer();
  bool Paint(const Trail& trail, const Stack& stack, bool blocks);
  const uint8_t* pixels() const { return backend_.RgbaFramebuffer(); }
  size_t length() const { return backend_.RgbaByteCount(); }

 private:
  std::array<uint16_t, 360 * 360> surface_{};
  mcui::render::StaticDisplayList<420> current_;
  mcui::render::StaticDisplayList<420> history_;
  mcui::backend::WasmBackend backend_{{360, 360}};
  mcui::render::SoftwareRasterizer rasterizer_;
  mcui::render::Compositor compositor_;
};

}
