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

  // Round shared grid lines once so neighbouring cells leave the same gap
  // horizontally and vertically, including during the overshoot.
  void DrawCell(Canvas& canvas, uint32_t id, Rect cell, Color color) const {
    const auto x = [&](int px) { return int(std::round(cx + (px - cx) * scale)); };
    const auto y = [&](int py) { return int(std::round(cy + (py - cy) * scale + 8 * (1 - scale))); };
    const int gap = std::max(1, int(std::round(2 * scale)));
    const int left = x(cell.x), top = y(cell.y);
    const int width = x(cell.Right()) - left - gap, height = y(cell.Bottom()) - top - gap;
    if (width <= 0 || height <= 0) return;
    canvas.RoundRect(id, {int16_t(left + gap / 2), int16_t(top + gap / 2),
                          int16_t(width), int16_t(height)}, 2, color);
  }

  void Draw(Canvas& canvas, uint32_t id, Rect rect, Color color, bool circle = false) const {
    if (scale != 1) {
      rect.width = int16_t(std::round(rect.width * scale));
      rect.height = int16_t(std::round(rect.height * scale));
      if (!rect.width || !rect.height) return;
      rect.x = int16_t(std::round(cx + (rect.x - cx) * scale));
      rect.y = int16_t(std::round(cy + (rect.y - cy) * scale + 8 * (1 - scale)));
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

void HitMarks(Canvas& canvas, Cell center, Cell step, float progress, Color ink) {
  // Leave the incoming path open. Keep the fan anchored at the hit.
  constexpr Stroke fan[] = {
      {-3, -14, -2, -6, .13f}, {6, -14, 4, -10, .05f}, {14, -7, 11, -6, 0},
      {15, 1, 15, 1, .02f}, {12, 10, 8, 7, .09f}, {2, 14, 1, 6, .15f},
  };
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

constexpr int kDotSize = 16;
constexpr auto kDotRed = Color::FromHex(0xfa474b);
constexpr auto kStackRed = Color::FromHex(0xf56e6e);

struct Palette {
  Color paper, ink, dim, accent;
  Color divider{};
};

// The card supplies the paper colour under the ink on both decks.
constexpr Palette kMono{Color::FromHex(0, 0), Color::FromHex(0x414141),
                        Color::FromHex(0xcccccc), kStackRed, Color::FromHex(0xdddddd)};

constexpr Palette Colors(const Flight&) { return kMono; }

constexpr Palette Colors(const Trail&) {
  return {Color::FromHex(0xe8e2fc), Color::FromHex(0x816cbe), Color::FromHex(0xcfc5ed), kDotRed};
}

constexpr Palette Colors(const Stack&) {
  return {Color::FromHex(0xe8f0ff), Color::FromHex(0x6282b6), Color::FromHex(0xc3d4ef),
          kStackRed, Color::FromHex(0xc9dcfa)};
}

constexpr Palette Colors(const Bricks&) {
  return {Color::FromHex(0xdff5e8), Color::FromHex(0x498f73), Color::FromHex(0xbadfce), kDotRed};
}

void Draw(Canvas& canvas, const Trail& trail, const Palette& palette,
          float pop, bool dim, int intro_ms, float burst) {
  if (burst > 0 && trail.eaten.x >= 0) {
    const Cell center{trail.eaten.x * 18 + 9, trail.eaten.y * 18 + 9};
    HitMarks(canvas, center, trail.bite_direction, burst, palette.ink);
  }
  const auto cell = [](Cell p) {
    return Rect{int16_t(p.x * 18 + 1), int16_t(p.y * 18 + 1), kDotSize, kDotSize};
  };
  const auto head = trail.body[0];
  // The opening snake is straight, so its endpoints enclose the whole group.
  const Entrance body(intro_ms, 0, cell(head).Union(cell(trail.body[trail.length - 1])));
  for (int i = 0; i < trail.length; ++i) {
    const auto [x, y] = trail.body[i];
    // Taper the effect down the body even when a long trail doubles back.
    const auto tile = Tile(x * 18 + 1, y * 18 + 1, head.x * 18 + 9, head.y * 18 + 9, 16,
                           pop * std::max(0.f, 1.f - i / 6.f));
    body.Draw(canvas, 2 + i, tile, dim ? palette.dim : palette.ink);
  }
  if (trail.state != State::kWon) {
    const auto dot = cell(trail.pickup);
    Entrance(intro_ms, 210, dot).Draw(canvas, 402, dot, palette.accent, true);
  }
}

// Stack and Bricks use the same matrix cells.
constexpr int kPitch = Bricks::kPitch, kTile = kPitch - 2;
static_assert(Bricks::kRadius * 2 == kDotSize);

void Draw(Canvas& canvas, const Stack& stack, const Palette& palette,
          float pop, bool dim, int intro_ms, float burst) {
  const auto ink = dim ? palette.dim : palette.ink;
  constexpr int kDivider = 270, kCenter = (360 + kDivider) / 2;
  constexpr int kLeft = (kDivider - kPitch * Stack::kWidth) / 2 + 1;
  constexpr int kTop = (360 - kPitch * Stack::kHeight) / 2 + 1;
  const auto cell = [](int x, int y) {
    return Rect{int16_t(kLeft + kPitch * x), int16_t(kTop + kPitch * y), kTile, kTile};
  };
  const float grow = intro_ms < 0 ? 1.f : std::clamp((intro_ms - 90) / 230.f, 0.f, 1.f);
  const int half = int(146 * grow * (2 - grow));
  if (half) canvas.FillRect(2, {kDivider - 1, int16_t(180 - half), 2, int16_t(2 * half)},
                            palette.divider);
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
      if (stack.rows[y] & (1u << x)) grounded.Draw(canvas, id++, cell(x, y), ink);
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
    falling.Draw(canvas, id++, tile, ink);
  }
  // The score sits on the last row. Centre each preview five rows above it.
  constexpr int kPreviewY = kTop + (Stack::kHeight - 6) * kPitch + kTile / 2;
  const auto preview = stack.next.Cells();
  const auto [left, right] = std::minmax_element(preview.begin(), preview.end(),
      [](Cell a, Cell b) { return a.x < b.x; });
  const auto [top, bottom] = std::minmax_element(preview.begin(), preview.end(),
      [](Cell a, Cell b) { return a.y < b.y; });
  const Entrance upcoming(intro_ms, 260, {kCenter, kPreviewY, 0, 0});
  for (auto [x, y] : preview) {
    const auto px = kCenter - kTile / 2 + kPitch * (2 * x - left->x - right->x) / 2;
    const auto py = kPreviewY - kTile / 2 + kPitch * (2 * y - top->y - bottom->y) / 2;
    upcoming.Draw(canvas, id++, {int16_t(px), int16_t(py), kTile, kTile}, palette.accent);
  }
  if (burst > 0 && stack.clear_bottom >= 0) {
    const auto band = cell(0, stack.clear_top).Union(cell(Stack::kWidth - 1, stack.clear_bottom));
    ClearMarks(canvas, band, burst, ink);
  }
}

void Draw(Canvas& canvas, const Bricks& game, const Palette& palette,
          float pop, bool dim, int intro_ms, float burst) {
  uint32_t id = 2;

  constexpr int paddleY = Bricks::kPaddleY;
  const int paddleX = Bricks::kLeft + game.paddle;
  const Rect paddle{int16_t(paddleX), paddleY - kPitch / 2, Bricks::kPaddleSpan, kPitch};
  const Entrance bar(intro_ms, 0, paddle);
  for (int i = 0; i < Bricks::kPaddleWidth; ++i) {
    const auto tile = Tile(paddleX + i * kPitch + 1, paddleY - kTile / 2,
                           paddleX + paddle.width / 2, paddleY, kTile, pop);
    bar.Draw(canvas, id++, tile, dim ? palette.dim : palette.ink);
  }

  // Scale the gaps and the bricks about one pivot, as in Stack's opening.
  constexpr auto brick = [](int x, int y) {
    const auto [cx, cy] = Bricks::Center(x, y);
    return Rect{int16_t(cx - Bricks::kBrickPitch / 2), int16_t(cy - kPitch / 2),
                Bricks::kBrickPitch, kPitch};
  };
  const Entrance wall(intro_ms, 110, brick(0, 0).Union(brick(Bricks::kColumns - 1, Bricks::kRows - 1)));
  for (int y = 0; y < Bricks::kRows; ++y) {
    for (int x = 0; x < Bricks::kColumns; ++x) {
      if (game.wall[y][x]) wall.DrawCell(canvas, id, brick(x, y), palette.ink);
      ++id;
    }
  }
  if (burst > 0 && game.hit.x >= 0) {
    // Two pairs flare back from the face, leaving the ball clear in the middle.
    Flick(canvas, 403, game.hit, game.normal, {3, -20, 6, -10, .06f}, palette.ink, burst);
    Flick(canvas, 404, game.hit, game.normal, {5, -14, 11, -5, 0}, palette.ink, burst);
    Flick(canvas, 405, game.hit, game.normal, {4, 14, 11, 5, .03f}, palette.ink, burst);
    Flick(canvas, 406, game.hit, game.normal, {3, 20, 6, 10, .08f}, palette.ink, burst);
  }
  const Rect ball{int16_t(game.ball.x - Bricks::kRadius), int16_t(game.ball.y - Bricks::kRadius),
                  kDotSize, kDotSize};
  Entrance(intro_ms, 260, ball).Draw(canvas, id, ball, palette.accent, true);
}

void Draw(Canvas& canvas, const Flight& game, const Palette& palette,
          float pop, bool dim, int intro_ms, float burst) {
  // The same inset cells and group entrance as the bricks, on a finer grid.
  constexpr int pitch = Flight::kPitch;
  const auto plane = [&](uint32_t id, Cell center, const auto& shape,
                         int delay, Color ink, float scale) {
    const Entrance entrance(intro_ms, delay, {int16_t(center.x), int16_t(center.y), 0, 0});
    for (const Cell offset : shape) {
      const auto [x,y] = Flight::Center(center, offset);
      const auto cell = Tile(x - pitch / 2 + 1, y - pitch / 2 + 1,
                             center.x, center.y, pitch - 2, scale);
      entrance.Draw(canvas, id++, cell, ink);
    }
  };
  plane(2, game.player, Flight::kPlayer, 0, dim ? palette.dim : palette.ink, pop * .55f);
  uint32_t id = 32;
  int delay = 95;
  for (const auto& fighter : game.enemies) {
    plane(id, fighter.pos, Flight::kEnemy, delay, palette.ink, 0);
    delay += 48;
    id += 16;
  }
  const auto shots = [&](const auto& stream, Color color) {
    for (const auto& shot : stream) {
      if (shot.active) {
        constexpr auto half = Flight::kShotHalf;
        const Rect dash{int16_t(shot.pos.x - half.x), int16_t(shot.pos.y - half.y),
                        2 * half.x, 2 * half.y};
        Entrance(intro_ms, 175, dash).Draw(canvas, id, dash, color);
      }
      ++id;
    }
  };
  shots(game.red, palette.accent);
  shots(game.black, palette.ink);
  if (burst > 0 && game.hit.x >= 0) {
    // Leave the line of fire clear between the two fans.
    for (int sign : {-1, 1}) {
      const Cell direction{0, sign};
      Flick(canvas, id++, game.hit, direction, {5, 0, 14, 1, 0}, palette.ink, burst);
      Flick(canvas, id++, game.hit, direction, {4, 6, 9, 9, .06f}, palette.ink, burst);
      Flick(canvas, id++, game.hit, direction, {3, -6, 8, -11, .12f}, palette.ink, burst);
    }
  }
}

}

Renderer::Renderer(bool mono, bool wide)
    : mono_(mono), width_(wide ? Flight::kWidth : kSide), height_(wide ? Flight::kHeight : kSide),
      compositor_(*this, rasterizer_,
                  {.primary_surface = mcui::render::Surface::FromArgb8888(surface_.data(), width_, height_, width_),
                   .prev_cmd_storage = history_.List().MutableData(),
                   .prev_cmd_capacity = history_.List().Capacity(),
                   .clear_color = Color::FromHex(0, 0)}) {}

// Match the CSS card behind the canvas without a round trip through RGB565.
mcui::render::DisplayCaps Renderer::Caps() const {
  return {width_, height_, 1, 1, mcui::render::PixelFormat::kArgb8888};
}

void Renderer::Present(const Rect& area, const mcui::render::Surface& src) {
  // ImageData expects straight alpha, including at antialiased edges.
  for (int y = 0; y < area.height; ++y) {
    const auto* row = src.RowArgb8888(y);
    auto* out = rgba_.data() + ((area.y + y) * width_ + area.x) * 4;
    for (int x = 0; x < area.width; ++x) {
      const auto pixel = Color::FromPremulArgb8888(row[x]);
      *out++ = pixel.r;
      *out++ = pixel.g;
      *out++ = pixel.b;
      *out++ = pixel.a;
    }
  }
}

bool Renderer::Paint(const Board& board,
                     float pop, bool dim, int intro_ms, float burst) {
  auto& list = current_.List();
  list.Clear();
  Canvas canvas(list, {0, 0, width_, height_});
  std::visit([&](const auto& game) {
    const auto palette = mono_ ? kMono : Colors(game);
    if (palette.paper.a) canvas.Clear(1, palette.paper);
    Draw(canvas, game, palette, pop, dim, intro_ms, burst);
  }, board);
  return compositor_.RenderFrame(list).status == mcui::render::RenderStatus::kOk;
}

}
