#include "display.h"
#include "gles_backend.h"
#include "mooncake_ui/render/owned_surface.h"
#include "mooncake_ui/render/software_rasterizer.h"
#include "mooncake_ui/render/std_allocator.h"
#include <emscripten.h>
#include <emscripten/html5.h>
#include <cstdio>

using namespace mcui;
using namespace mcui::render;

namespace {
backend::GlesFrameTarget target;
backend::GlesRenderer gpu;
EMSCRIPTEN_WEBGL_CONTEXT_HANDLE context = 0;
StdHeapAllocator allocator;
OwnedSurface software;
SoftwareRasterizer raster;
int draws = 0;

bool startGL() {
  EmscriptenWebGLContextAttributes attrs;
  emscripten_webgl_init_context_attributes(&attrs);
  attrs.majorVersion = 2;
  attrs.depth = attrs.stencil = attrs.alpha = attrs.antialias = EM_FALSE;
  // A stationary shelf and a paused watch can retain a frame between inputs.
  attrs.preserveDrawingBuffer = EM_TRUE;
  context = emscripten_webgl_create_context("#showcase-display", &attrs);
  if (context <= 0 || emscripten_webgl_make_context_current(context) != EMSCRIPTEN_RESULT_SUCCESS)
    return false;
  backend::GlApi api;
  if (!backend::LoadGlApi([](const char* name, void*) {
        return emscripten_webgl_get_proc_address(name);
      }, nullptr, api)) return false;
  if (gpu.Init(api) == RenderStatus::kOk) return true;
  std::fprintf(stderr, "MooncakeUI GLES initialization failed: %s\n", gpu.LastError());
  return false;
}
}

extern "C" EMSCRIPTEN_KEEPALIVE void display_stop() {
  if (context > 0) {
    emscripten_webgl_make_context_current(context);
    gpu.Shutdown();
    emscripten_webgl_destroy_context(context);
    context = 0;
  }
}

extern "C" EMSCRIPTEN_KEEPALIVE int display_init(int width, int height, int use_gl) {
  target.width = width;
  target.height = height;
  if (use_gl && startGL()) return 1;
  display_stop();
  return software.Create(allocator, width, height, PixelFormat::kArgb8888) == RenderStatus::kOk ? 0 : -1;
}

void presentFrame(const DisplayList& list, VectorScratch scratch) {
  if (gpu.Initialized()) {
    const auto stats = gpu.RenderDisplayList(list, target);
    draws = stats.status == RenderStatus::kOk ? stats.native_draw_calls : -1;
    return;
  }
  // The software fallback uses the same full-colour artwork as the GL path.
  raster.SetVectorScratch(scratch);
  if (software.RenderTo(raster, list, Color::FromHex(0)) != RenderStatus::kOk) {
    draws = -1;
    return;
  }
  auto surface = software.MutableSurface();
  for (int y = 0; y < target.height; ++y) {
    auto* row = surface.RowArgb8888(y);
    for (int x = 0; x < target.width; ++x) {
      const uint32_t c = row[x];
      row[x] = (c & 0xff00ff00u) | ((c & 255) << 16) | ((c >> 16) & 255);
    }
  }
}

extern "C" EMSCRIPTEN_KEEPALIVE int display_draws() { return draws; }
extern "C" EMSCRIPTEN_KEEPALIVE const uint32_t* display_pixels() {
  return software.MutableSurface().RowArgb8888(0);
}
