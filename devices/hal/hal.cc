#include "hal.h"
#include <mooncake_ui/render/canvas.h>
#include <algorithm>

using namespace mcui::render;

Hal& GetHAL() {
  static Hal hal;
  return hal;
}

void WatchDisplay::Present(const Rect& area, const Surface& src) {
  for (int y = 0; y < area.height; ++y) {
    std::copy_n(src.RowPtr(y), area.width, pixels.data() + (area.y + y) * size + area.x);
  }
  dirty = true;
}

bool WatchDisplay::flush() {
  if (!dirty) return false;
  dirty = false;
  DrawCmd cmd;
  DisplayList list(&cmd, 1);
  Canvas canvas(list, {0,0,size,size});
  canvas.BlitSurface(1, SurfaceView::FromRgb565(pixels.data(),size,size,size), {0,0}, ++revision);
  presentFrame(list);
  return true;
}

bool Hal::refreshMooncakeFrameIfNeeded(Compositor& compositor) {
  if (!invalid) return false;
  compositor.InvalidateAll();
  invalid = false;
  return true;
}

void Hal::setWifiEnabled(bool enabled) {
  wifi.enabled = wifi.connected = enabled;
  wifi.mode = enabled ? WifiMode::Connected : WifiMode::Off;
  wifi.ssid = "Web simulator";
  wifi.ipAddress = "192.0.2.1";
}

uint16_t* Hal::newBadge(unsigned slot) {
  // The device has six slots. A new local selection replaces the old set.
  if (slot >= 6 || slot > badges.size()) return nullptr;
  badges.resize(slot+1);
  badges[slot].resize(WatchDisplay::size * WatchDisplay::size);
  badgeIndex = 0;
  return badges[slot].data();
}

bool Hal::loadBadgeImage(OwnedSurface& image, PixelFormat format, int direction) {
  if (badges.empty()) return false;
  const int count = int(badges.size());
  badgeIndex = (badgeIndex + direction + count) % count;
  const auto& badge = badges[badgeIndex];
  constexpr auto size = WatchDisplay::size;
  if (image.Create(allocator,size,size,format) != RenderStatus::kOk) return false;
  auto surface = image.MutableSurface();
  for (int y = 0; y < size; ++y) std::copy_n(badge.data() + y*size, size, surface.RowPtr(y));
  return true;
}

static std::tm localTime(std::time_t now) {
  std::tm time{};
  localtime_r(&now, &time);
  return time;
}

DateYmd Hal::getDateYmd() const {
  auto time = localTime(clockTime());
  return {uint16_t(time.tm_year + 1900), uint8_t(time.tm_mon + 1), uint8_t(time.tm_mday)};
}
TimeHms Hal::getTimeHms() const {
  auto time = localTime(clockTime());
  return {uint8_t(time.tm_hour), uint8_t(time.tm_min), uint8_t(time.tm_sec)};
}
bool Hal::setClock(std::tm time) {
  time.tm_isdst = -1;
  auto stamp = std::mktime(&time);
  if (stamp == -1) return false;
  offset = stamp - std::time(nullptr);
  return true;
}
bool Hal::setDateYmd(DateYmd date) {
  auto time = localTime(clockTime());
  time.tm_year = date.year - 1900;
  time.tm_mon = date.month - 1;
  time.tm_mday = date.day;
  return setClock(time);
}
bool Hal::setTimeHms(TimeHms value) {
  auto time = localTime(clockTime());
  time.tm_hour = value.hour;
  time.tm_min = value.minute;
  time.tm_sec = value.second;
  return setClock(time);
}
