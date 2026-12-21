// Monica's Spring Wreath. Only the keyframe interpolation is baked. The
// display list holds the curves, stems and individual Open Sans glyphs.
#include "display.h"
#include "mooncake_ui/render/canvas.h"
#include <algorithm>
#include <cstdio>
#include <emscripten.h>
#include <iterator>
#include <string_view>

namespace {
using namespace mcui::render;

struct Outline {
  uint32_t offset;
  uint8_t r, g, b, width, count, closed;
};
struct Lettering {
  uint8_t height;
  struct { uint32_t offset; uint8_t advance; } glyphs[128];
};
#include "monica_assets.h"

constexpr Rect lcd{0, 0, 368, 448};
constexpr int last = std::size(frameStarts) - 2;
StaticDisplayList<maxPaths + 48> commands;
// Views must stay valid until presentFrame has consumed the whole list.
PointF points[maxPoints];
PathVerb verbs[maxPoints];
alignas(std::max_align_t) uint8_t scratch[64 * 1024];

void wreath(Canvas& canvas, int frame) {
  auto* p = points;
  auto* v = verbs;
  for (int i = frameStarts[frame]; i < frameStarts[frame+1]; ++i) {
    const auto& o = outlines[i];
    const auto* xy = coordinates + o.offset;
    const auto curves = (o.count - 1) / 3;
    v[0] = PathVerb::kMoveTo;
    std::fill_n(v+1, curves, PathVerb::kCubicTo);
    if (o.closed) v[curves+1] = PathVerb::kClose;
    for (int j = 0; j < o.count; ++j) p[j] = {xy[2*j]/64.f, xy[2*j+1]/64.f};
    const PathView path{v, p, uint16_t(1 + curves + o.closed), o.count};
    const auto ink = Paint::Solid(Color::FromRgb(o.r, o.g, o.b));
    const int id = 2 + i - frameStarts[frame];
    if (o.width) {
      canvas.StrokePath(id, path, ink, {.width = o.width/64.f, .cap = LineCap::kRound});
    } else {
      canvas.FillPath(id, path, ink);
    }
    p += path.point_count;
    v += path.verb_count;
  }
}

void line(Canvas& canvas, int id, const Lettering& font, std::string_view text, int y, int limit) {
  int width = 0;
  for (unsigned char c : text) width += font.glyphs[c].advance;
  // Keep long dates and the sixteen tildes inside the leaves.
  const float scale = std::min(1.f, float(limit)/width);
  float x = (lcd.width - width*scale)/2;
  for (unsigned char c : text) {
    const auto [offset, advance] = font.glyphs[c];
    const auto mask = SurfaceView::FromAlpha8(masks + offset, advance+8, font.height, advance+8);
    canvas.AlphaMaskTransform(id++, mask, {.a = scale, .d = scale, .tx = x-4*scale, .ty = y-font.height*scale*.5f},
                              Color::FromHex(0xeff2a5));
    x += advance*scale;
  }
}
} // namespace

extern "C" EMSCRIPTEN_KEEPALIVE void monica_frame(int frame, int minute, int month, int day, int weekday) {
  static constexpr const char* days[] = {"Sun","Mon","Tues","Wed","Thur","Fri","Sat"};
  char time[6], date[32];
  std::snprintf(time, sizeof(time), "%02d:%02d", minute/60, minute%60);
  std::snprintf(date, sizeof(date), "%d/%d %s.  2333 steps", month, day, days[weekday]);
  auto& list = commands.List();
  list.Clear();
  Canvas canvas(list, lcd);
  canvas.Clear(1, Color::FromHex(0));
  wreath(canvas, std::clamp(frame, 0, last));
  line(canvas, 200, fonts[0], time, 196, 206);
  line(canvas, 210, fonts[1], "~~~~~~~~~~~~~~~~", 236, 204);
  line(canvas, 230, fonts[1], date, 259, 196);
  presentFrame(list, {scratch, sizeof(scratch)});
}
