#include <emscripten.h>
#include <algorithm>
#include <cmath>
#include <memory>
#include <optional>
#include <variant>
#include "hal/hal.h"
#include "stopwatch_view.h"
#include <apps/app_launcher/view/view.h>
#include <apps/app_alarm_clock/view/view.h>
#include <apps/app_alarm_clock/view/trigger_alarm.h>
#include <apps/app_watch_face/view/watch_face.h>
#include <apps/app_badge/view/view.h>
#include <apps/app_imu/view/view.h>
#include <apps/app_fft/view/view.h>
#include <apps/app_lucky_wheel/view/view.h>
#include <apps/app_setup/view/view.h>
#include <icon_clock.h>
#include <icon_watch_face.h>
#include <icon_stopwatch.h>
#include <icon_badge.h>
#include <icon_imu.h>
#include <icon_fft.h>
#include <icon_lucky_wheel.h>
#include <icon_setup.h>

namespace {
using namespace view;
enum Page { Home, Alarm, Face, Timer, Badge, Imu, Fft, Wheel, Settings };
enum Result { Painted = 1, EditBadge = 2 };

// Eight apps in C152 firmware order. No boot sound, logo or first-use guide.
std::vector<mooncake::AppProps_t> apps() {
  using namespace stopwatch_assets;
  return {
    {Alarm, {"AlarmClock", &icon_clock}}, {Face, {"WatchFace", &icon_watch_face}},
    {Timer, {"Stopwatch", &icon_stopwatch}}, {Badge, {"Badge", &icon_badge}},
    {Imu, {"IMU", &icon_imu}}, {Fft, {"Audio.FFT", &icon_fft}},
    {Wheel, {"LuckyWheel", &icon_lucky_wheel}}, {Settings, {"Settings", &icon_setup}},
  };
}

// Run the firmware views on the browser's single frame clock. Only the active
// app owns rendering buffers. The alarm model also runs behind the launcher.
struct Watch {
  Hal& hal = GetHAL();
  Page page = Timer;
  Page selected = Timer;
  model::AlarmClock alarms;
  std::optional<AlarmTriggerView> alert;
  std::variant<StopwatchView, LauncherView, AlarmClockView, WatchFaceManager,
               BadgeView, ImuView, FftView, LuckyWheelView, SettingsView> active;
  int aboutTaps = 0;

  Watch() {
    alarms.init();
    alarms.setTriggerCallback([this](const auto& time){ alert.emplace(time); });
  }

  void open(Page next) {
    page = next;
    if (page != Home) selected = next;
    hal.invalid = false;
    switch (page) {
      case Home: active.emplace<LauncherView>(apps(),selected,false); break;
      case Alarm: active.emplace<AlarmClockView>(alarms); break;
      case Face: active.emplace<WatchFaceManager>(); break;
      case Timer: active.emplace<StopwatchView>(); break;
      case Badge: active.emplace<BadgeView>().loadImage(); break;
      case Imu: active.emplace<ImuView>(); break;
      case Fft: active.emplace<FftView>(); break;
      case Wheel: active.emplace<LuckyWheelView>(); break;
      case Settings:
        aboutTaps = 0;
        active.emplace<SettingsView>();
        break;
    }
  }

  int update() {
    alarms.update();
    if (alert) {
      if (!alert->update()) return hal.display.flush() ? Painted : 0;
      alert.reset();
      hal.invalid = true;
    }
    if (page == Home) {
      int id = std::get<LauncherView>(active).update();
      if (id >= 0) open(static_cast<Page>(id));
    }
    const bool left = hal.btnA.wasClicked(), right = hal.btnB.wasClicked();
    int result = 0;
    switch (page) {
      case Home: break;
      case Timer:
        std::get<StopwatchView>(active).update();
        return Painted;
      case Alarm: std::get<AlarmClockView>(active).update(); break;
      case Face: {
        auto& face = std::get<WatchFaceManager>(active);
        if (left) face.goPrevious();
        if (right) face.goNext();
        face.update();
        break;
      }
      case Badge: {
        auto& badge = std::get<BadgeView>(active);
        if (left || right) badge.loadImage(left ? -1 : 1);
        if (badge.update()) result |= EditBadge;
        break;
      }
      case Imu: {
        auto& imu = std::get<ImuView>(active);
        // Dragging supplies a virtual tilt without requesting sensor access.
        float x = hal.touch.num ? (hal.touch.x-233)/233.f : 0.f;
        float y = hal.touch.num ? (hal.touch.y-233)/233.f : 0.f;
        const float radius = std::hypot(x,y);
        x /= std::max(1.f,radius);
        y /= std::max(1.f,radius);
        imu.setBallOffset(x,y);
        imu.setBallSize(std::min(1.f,radius));
        imu.setOrbitBallAngle(std::atan2(y,x) * 57.29578f);
        imu.setAccelLabelValues(x,y,std::sqrt(std::max(0.f,1-x*x-y*y)));
        imu.update();
        break;
      }
      case Fft: {
        hal.updateAudioSpectrum();
        const auto& spectrum = hal.getAudioSpectrum();
        std::get<FftView>(active).update(spectrum.bands,spectrum.peakFrequencyHz);
        break;
      }
      case Wheel: {
        auto& wheel = std::get<LuckyWheelView>(active);
        if (left) wheel.startSpin(SpinDirection::Counterclockwise);
        if (right) wheel.startSpin(SpinDirection::Clockwise);
        wheel.update();
        break;
      }
      case Settings: {
        auto& settings = std::get<SettingsView>(active);
        if (left) settings.back();
        const auto action = settings.update();
        if (action == SettingsView::Action::Version) {
          if (++aboutTaps == 10) { aboutTaps = 0; settings.openAbout(); }
        } else if (action != SettingsView::Action::None) settings.openDateTime(action);
        break;
      }
    }
    return result | (hal.display.flush() ? Painted : 0);
  }
};

std::unique_ptr<Watch> watch;
}

extern "C" {
EMSCRIPTEN_KEEPALIVE int watch_page() { return watch ? watch->page : Timer; }
EMSCRIPTEN_KEEPALIVE int watch_selection() {
  return watch && watch->page == Home ? std::get<LauncherView>(watch->active).selection() : 0;
}
EMSCRIPTEN_KEEPALIVE int watch_brightness() { return GetHAL().getBackLightBrightness(); }

EMSCRIPTEN_KEEPALIVE uint16_t* watch_badge_pixels(unsigned slot) {
  return GetHAL().newBadge(slot);
}

EMSCRIPTEN_KEEPALIVE int watch_frame(uint32_t now, int x, int y, int down, int keys) {
  auto& hal = GetHAL();
  const bool changed = hal.touch.x != x || hal.touch.y != y || hal.touch.num != down ||
                       hal.btnA.down != bool(keys & 1) || hal.btnB.down != bool(keys & 2);
  if (watch && !keys && !changed && watch->page == Timer && !watch->alert &&
      !std::get<view::StopwatchView>(watch->active).animating() && now - hal.now < 1000) return 0;
  hal.now = now;
  hal.touch = {x,y,down};
  hal.btnA.down = keys & 1;
  hal.btnB.down = keys & 2;
  if (!watch || (keys & 4)) watch = std::make_unique<Watch>();
  if (keys & 8) {
    hal.btnA = hal.btnB = {};
    watch->alert.reset();
    if (watch->page != Home) watch->open(Home);
  }
  if (keys & 32) {
    // Cancel a gesture or a simulated button hold without sending a click.
    hal.btnA.previous = hal.btnA.down;
    hal.btnB.previous = hal.btnB.down;
    hal.invalid = true;
  }
  if ((keys & 16) && watch->page == Badge) std::get<view::BadgeView>(watch->active).loadImage();
  int result = watch->update();
  hal.btnA.previous = hal.btnA.down;
  hal.btnB.previous = hal.btnB.down;
  return result;
}
}
