#include "renderer.h"

#include <cstdio>

#include "mooncake_ui/render/canvas.h"

namespace showcase {
namespace {

using mcui::render::Canvas;
using mcui::render::Color;
using mcui::render::Rect;

void DrawTrail(Canvas& canvas, const Trail& trail) {
  canvas.Clear(1, Color::FromHex(0xe8e2fc));
  for (int i = 0; i < trail.length; ++i) {
    const auto [x, y] = trail.body[i];
    canvas.RoundRect(2 + i, Rect{int16_t(x * 18 + 1), int16_t(y * 18 + 1), 16, 16},
                     2, Color::FromHex(0x816cbe));
  }
  if (trail.state != State::kWon) {
    const auto [x, y] = trail.pickup;
    canvas.RoundRect(402, Rect{int16_t(x * 18 + 1), int16_t(y * 18 + 1), 16, 16},
                     8, Color::FromHex(0xfa474b));
  }
}

void DrawStack(Canvas& canvas, const Stack& stack) {
  canvas.Clear(1, Color::FromHex(0xe8f0ff));
  constexpr auto kBlue = Color::FromHex(0x6282b6);
  canvas.FillRect(2, {271, 34, 2, 292}, Color::FromHex(0xc9dcfa));
  uint32_t id = 3;
  const auto block = [&](int x, int y, Color color) {
    canvas.RoundRect(id++, {int16_t(x), int16_t(y), 16, 16}, 2, color);
  };
  for (int y = 0; y < Stack::kHeight; ++y) {
    for (int x = 0; x < Stack::kWidth; ++x) {
      if (stack.rows[y] & (1u << x)) block(9 + 18 * x, 1 + 18 * y, kBlue);
    }
  }
  for (auto [x, y] : stack.piece.Cells()) block(9 + 18 * x, 1 + 18 * y, kBlue);
  auto preview = stack.next;
  preview.x = 0;
  preview.y = 0;
  for (auto [x, y] : preview.Cells()) {
    block(297 + x * 18, 65 + y * 18, Color::FromHex(0xf56e6e));
  }
  char digits[8];
  std::snprintf(digits, sizeof(digits), "%03d", stack.score);
  canvas.Text(400, {int16_t(stack.score < 1000 ? 292 : 280), 296}, digits, 2, kBlue);
}

}

Renderer::Renderer()
    : compositor_(backend_, rasterizer_,
                  {.primary_surface = {surface_.data(), 360, 360, 360},
                   .prev_cmd_storage = history_.List().MutableData(),
                   .prev_cmd_capacity = history_.List().Capacity()}) {}

bool Renderer::Paint(const Trail& trail, const Stack& stack, bool blocks) {
  if (!pixels()) return false;
  auto& list = current_.List();
  list.Clear();
  Canvas canvas(list, {0, 0, 360, 360});
  if (blocks) DrawStack(canvas, stack);
  else DrawTrail(canvas, trail);
  return compositor_.RenderFrame(list).status == mcui::render::RenderStatus::kOk;
}

}
