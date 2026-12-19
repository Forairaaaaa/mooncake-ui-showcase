#include "renderer.h"

#include <algorithm>
#include <cmath>

#include "mooncake_ui/render/canvas.h"

namespace showcase {
namespace {

using mcui::render::Canvas;
using mcui::render::Color;
using mcui::render::Rect;

// A brief, local stretch and tilt. The logical cells never leave the grid.
Rect Tile(int x, int y, int pivot_x, int pivot_y, int size, float pop) {
  const float dx = x + size / 2 - pivot_x, dy = y + size / 2 - pivot_y;
  const auto side = static_cast<int16_t>(std::round(size + 4 * pop));
  return {int16_t(std::round(x + pop * (.25f * dx + .16f * dy - 2))),
          int16_t(std::round(y + pop * (.25f * dy - .16f * dx - 2))), side, side};
}

// Every cell in a shape shares its pivot and spring.
struct Entrance {
  int cx, cy;
  float scale = 1;

  Entrance(int ms, int delay, Rect bounds)
      : cx(bounds.x + bounds.width / 2), cy(bounds.y + bounds.height / 2) {
    if (ms < 0) return;
    const float t = std::max(0, ms - delay) * .001f;
    scale = 1 - std::exp(-14 * t) * (std::cos(26 * t) + 14.f / 26 * std::sin(26 * t));
  }

  void Draw(Canvas& canvas, uint32_t id, Rect rect, Color color, bool circle = false) const {
    if (scale != 1) {
      const auto size = int16_t(std::round(rect.width * scale));
      if (size == 0) return;
      rect.x = int16_t(std::round(cx + (rect.x - cx) * scale));
      rect.y = int16_t(std::round(cy + (rect.y - cy) * scale + 8 * (1 - scale)));
      rect.width = rect.height = size;
    }
    canvas.RoundRect(id, rect, circle ? rect.width / 2 : 2, color);
  }
};

// Authored in the direction of travel. Short accents follow the main stroke
// by a frame or two, then their tails catch up with the tips.
struct Stroke {
  int x, y, dx, dy;
  float delay;
};

void Flick(Canvas& canvas, uint32_t id, Cell origin, Cell forward, Stroke mark,
           Color ink, float progress) {
  const float t = (progress - mark.delay) / (1 - mark.delay);
  if (t <= 0 || t >= 1) return;
  const float draw = std::min(1.f, t * 3.4f);
  const float tip = draw * (2 - draw);
  const float tail = std::max(0.f, (t - .42f) / .58f);
  const auto point = [&](float u) {
    const float x = mark.x + mark.dx * u, y = mark.y + mark.dy * u;
    return mcui::render::Point{
        int16_t(std::round(origin.x + forward.x * x - forward.y * y)),
        int16_t(std::round(origin.y + forward.y * x + forward.x * y))};
  };
  ink.a = uint8_t(std::round(255 * (1 - tail * tail)));
  canvas.Line(id, point(tail), point(tip), 3, ink);
}

void BiteMarks(Canvas& canvas, const Trail& trail, float progress, Color ink) {
  // Leave the neck open. Keep the fan at the bite even after a quick turn.
  constexpr Stroke fan[] = {
      {-3, -14, -2, -6, .13f}, {6, -14, 4, -10, .05f}, {14, -7, 11, -6, 0},
      {15, 1, 15, 1, .02f}, {12, 10, 8, 7, .09f}, {2, 14, 1, 6, .15f},
  };
  const Cell center{trail.eaten.x * 18 + 9, trail.eaten.y * 18 + 9};
  const auto step = trail.bite_direction;
  const int space = step.x ? (step.x > 0 ? 360 - center.x : center.x)
                           : (step.y > 0 ? 360 - center.y : center.y);
  uint32_t id = 403;
  for (auto mark : fan) {
    if (mark.dx > 0) mark.dx = std::min(mark.dx, space - 3 - mark.x);
    if (mark.x >= space - 3) continue;
    Flick(canvas, id++, center, step, mark, ink, progress);
  }
}

void ClearMarks(Canvas& canvas, Rect band, float progress, Color ink) {
  // One pair of outward fans spans the cleared band, even for several rows.
  const int half = band.height / 2;
  const Cell left{band.x, band.y + half}, right{band.Right(), band.y + half};
  Flick(canvas, 403, left, {-1, 0}, {4, half, 10, 8, .06f}, ink, progress);
  Flick(canvas, 404, left, {-1, 0}, {5, 0, 14, 1, 0}, ink, progress);
  Flick(canvas, 405, left, {-1, 0}, {3, -half, 9, -6, .12f}, ink, progress);
  Flick(canvas, 406, right, {1, 0}, {3, -half, 11, -5, .09f}, ink, progress);
  Flick(canvas, 407, right, {1, 0}, {5, 0, 13, -2, .03f}, ink, progress);
  Flick(canvas, 408, right, {1, 0}, {4, half, 8, 6, .15f}, ink, progress);
}

void DrawTrail(Canvas& canvas, const Trail& trail, float pop, bool dim, int intro_ms, float burst) {
  canvas.Clear(1, Color::FromHex(0xe8e2fc));
  constexpr auto red = Color::FromHex(0xfa474b);
  constexpr auto violet = Color::FromHex(0x816cbe);
  if (burst > 0 && trail.eaten.x >= 0) BiteMarks(canvas, trail, burst, violet);
  const auto cell = [](Cell p) {
    return Rect{int16_t(p.x * 18 + 1), int16_t(p.y * 18 + 1), 16, 16};
  };
  const auto head = trail.body[0];
  // The opening snake is straight, so its endpoints enclose the whole group.
  const Entrance body(intro_ms, 0, cell(head).Union(cell(trail.body[trail.length - 1])));
  for (int i = 0; i < trail.length; ++i) {
    const auto [x, y] = trail.body[i];
    // Taper the effect down the body even when a long trail doubles back.
    const auto tile = Tile(x * 18 + 1, y * 18 + 1, head.x * 18 + 9, head.y * 18 + 9, 16,
                           pop * std::max(0.f, 1.f - i / 6.f));
    body.Draw(canvas, 2 + i, tile, dim ? Color::FromHex(0xcfc5ed) : violet);
  }
  if (trail.state != State::kWon) {
    const auto dot = cell(trail.pickup);
    Entrance(intro_ms, 210, dot).Draw(canvas, 402, dot, red, true);
  }
}

void DrawStack(Canvas& canvas, const Stack& stack, float pop, bool dim, int intro_ms, float burst) {
  canvas.Clear(1, Color::FromHex(0xe8f0ff));
  constexpr int kPitch = 16, kTile = kPitch - 2;
  const auto blue = Color::FromHex(dim ? 0xc3d4ef : 0x6282b6);
  constexpr auto red = Color::FromHex(0xf56e6e);
  constexpr int kDivider = 270, kCenter = (360 + kDivider) / 2;
  constexpr int kLeft = (kDivider - kPitch * Stack::kWidth) / 2 + 1;
  constexpr int kTop = (360 - kPitch * Stack::kHeight) / 2 + 1;
  const auto cell = [](int x, int y) {
    return Rect{int16_t(kLeft + kPitch * x), int16_t(kTop + kPitch * y), kTile, kTile};
  };
  const float grow = intro_ms < 0 ? 1.f : std::clamp((intro_ms - 90) / 230.f, 0.f, 1.f);
  const int half = int(146 * grow * (2 - grow));
  if (half) canvas.FillRect(2, {kDivider - 1, int16_t(180 - half), 2, int16_t(2 * half)},
                            Color::FromHex(0xc9dcfa));
  uint32_t id = 3;
  Rect base{};
  if (intro_ms >= 0) {
    for (int y = 0; y < Stack::kHeight; ++y) {
      for (int x = 0; x < Stack::kWidth; ++x) {
        if (stack.rows[y] & (1u << x)) base = base.Union(cell(x, y));
      }
    }
  }
  const Entrance grounded(intro_ms, 0, base);
  for (int y = 0; y < Stack::kHeight; ++y) {
    for (int x = 0; x < Stack::kWidth; ++x) {
      if (stack.rows[y] & (1u << x)) grounded.Draw(canvas, id++, cell(x, y), blue);
    }
  }
  const auto& piece = stack.piece;
  const auto active = piece.Cells();
  Rect bounds{};
  for (auto [x, y] : active) bounds = bounds.Union(cell(x, y));
  const Entrance falling(intro_ms, 135, bounds);
  for (auto [x, y] : active) {
    const auto tile = Tile(kLeft + kPitch * x, kTop + kPitch * y,
                           kLeft + piece.x * kPitch + kTile / 2,
                           kTop + piece.y * kPitch + kTile / 2, kTile, pop);
    falling.Draw(canvas, id++, tile, blue);
  }
  // Center the occupied bounds, including asymmetric shapes and the long bar.
  const auto preview = stack.next.Cells();
  const auto [left, right] = std::minmax_element(preview.begin(), preview.end(),
      [](Cell a, Cell b) { return a.x < b.x; });
  const auto [top, bottom] = std::minmax_element(preview.begin(), preview.end(),
      [](Cell a, Cell b) { return a.y < b.y; });
  const Entrance upcoming(intro_ms, 260, {kCenter, 66, 0, 0});
  for (auto [x, y] : preview) {
    const auto px = kCenter - kTile / 2 + kPitch * (2 * x - left->x - right->x) / 2;
    const auto py = 66 - kTile / 2 + kPitch * (2 * y - top->y - bottom->y) / 2;
    upcoming.Draw(canvas, id++, {int16_t(px), int16_t(py), kTile, kTile}, red);
  }
  if (burst > 0 && stack.clear_bottom >= 0) {
    const auto band = cell(0, stack.clear_top).Union(cell(Stack::kWidth - 1, stack.clear_bottom));
    ClearMarks(canvas, band, burst, blue);
  }
}

}

Renderer::Renderer()
    : compositor_(*this, rasterizer_,
                  {.primary_surface = mcui::render::Surface::FromArgb8888(surface_.data(), kSide, kSide, kSide),
                   .prev_cmd_storage = history_.List().MutableData(),
                   .prev_cmd_capacity = history_.List().Capacity()}) {}

// Match the CSS card behind the canvas without a round trip through RGB565.
mcui::render::DisplayCaps Renderer::Caps() const {
  return {kSide, kSide, 1, 1, mcui::render::PixelFormat::kArgb8888};
}

void Renderer::Present(const Rect& area, const mcui::render::Surface& src) {
  // Both boards have opaque backgrounds. Only reorder changed pixels for ImageData.
  for (int y = 0; y < area.height; ++y) {
    const auto* row = src.RowArgb8888(y);
    auto* out = rgba_.data() + ((area.y + y) * kSide + area.x) * 4;
    for (int x = 0; x < area.width; ++x) {
      const uint32_t pixel = row[x];
      *out++ = static_cast<uint8_t>(pixel >> 16);
      *out++ = static_cast<uint8_t>(pixel >> 8);
      *out++ = static_cast<uint8_t>(pixel);
      *out++ = static_cast<uint8_t>(pixel >> 24);
    }
  }
}

bool Renderer::Paint(const Trail& trail, const Stack& stack, bool blocks,
                     float pop, bool dim, int intro_ms, float burst) {
  auto& list = current_.List();
  list.Clear();
  Canvas canvas(list, {0, 0, kSide, kSide});
  if (blocks) DrawStack(canvas, stack, pop, dim, intro_ms, burst);
  else DrawTrail(canvas, trail, pop, dim, intro_ms, burst);
  return compositor_.RenderFrame(list).status == mcui::render::RenderStatus::kOk;
}

}
