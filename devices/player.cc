#include <emscripten.h>
#include "common/example_app.h"
#include "mooncake_ui/render/frame_arena.h"
#include "mooncake_ui/render/std_allocator.h"
#include "display.h"

using namespace mcui;
namespace {
render::StdHeapAllocator allocator;
render::FrameArena arena;
render::StaticDisplayList<128> commands;
auto& player = examples::GetExampleApp();
constexpr render::DisplayCaps lcd{.width = 640, .height = 480, .format = render::PixelFormat::kArgb8888};
uint32_t now = 0;
bool dirty = true;
}

extern "C" EMSCRIPTEN_KEEPALIVE bool player_init() {
  return arena.Init(allocator, 65536) == render::RenderStatus::kOk && player.Init({lcd, &allocator});
}

extern "C" EMSCRIPTEN_KEEPALIVE void player_input(int kind, int x, int y) {
  using core::InputEventType;
  core::InputEvent event{.type = static_cast<InputEventType>(kind), .timestamp_ms = now};
  if (event.type == InputEventType::kEncoderDelta) event.encoder_delta = x;
  else if (event.type == InputEventType::kKeyDown) event.key = static_cast<core::KeyCode>(x);
  else event.pos = {static_cast<int16_t>(x), static_cast<int16_t>(y)};
  player.OnInput(event);
  dirty = true;
}

extern "C" EMSCRIPTEN_KEEPALIVE bool player_frame(uint32_t dt) {
  now += dt;
  if (!dirty && !player.NeedsRedraw()) return false;
  player.Update(dt, now);
  arena.Reset();
  commands.List().Clear();
  render::Canvas canvas(commands.List(), {0, 0, lcd.width, lcd.height}, &arena);
  player.Render(canvas);
  presentFrame(commands.List());
  dirty = false;
  return true;
}
