#pragma once

#include "display.h"
#include "watch_display.h"
#include <apps/common/common.h>
#include <hal/touch_contacts.h>
#include <hal/wifi_status.h>
#include <mooncake_ui/render/compositor.h>
#include <mooncake_ui/render/owned_surface.h>
#include <mooncake_ui/render/std_allocator.h>
#include <array>
#include <chrono>
#include <cstdint>
#include <ctime>
#include <vector>

struct Button {
  bool down = false;
  bool previous = false;
  bool wasPressed() const { return down && !previous; }
  bool wasReleased() const { return !down && previous; }
  bool wasClicked() const { return wasReleased(); }
  bool isReleased() const { return !down; }
  bool isHolding() const { return down; }
};

struct TimeHms {
  uint8_t hour, minute, second;
  bool isValid() const { return hour < 24 && minute < 60 && second < 60; }
};
struct DateYmd {
  uint16_t year;
  uint8_t month, day;
  static int daysInMonth(int y, int m) {
    using namespace std::chrono;
    return unsigned((std::chrono::year{y} / m / last).day());
  }
};
struct AlarmStorageSnapshot {
  static constexpr size_t maxAlarmCount = 16;
  struct Entry {
    uint8_t hour, minute, enabled, reserved;
    bool isValid() const { return hour < 24 && minute < 60 && enabled <= 1; }
  };
  uint8_t count = 0;
  std::array<Entry, maxAlarmCount> alarms{};
};

struct Hal {
  using WifiStatus = stopwatch::WifiStatus;
  using WifiMode = stopwatch::WifiMode;
  struct ButtonConfig { bool sfxEnabled = true, vibrateEnabled = true; };
  struct Touch { int x, y, num; };
  struct Imu { float accelX = 0, accelY = 0, accelZ = 1; };

  uint32_t now = 0;
  Button btnA, btnB;
  Touch touch{};
  Imu imu;
  WatchDisplay display;
  mcui::render::StdHeapAllocator allocator;
  bool invalid = false;

  uint32_t millis() const { return now; }
  Touch getTouchPoint() const { return touch; }
  bool supportsMultiTouch() const { return false; }
  input::TouchContacts getTouchContacts() const { return {}; }
  void updateButtonStates() {}
  void updateImuData() {}
  Imu getImuData() const { return imu; }
  WatchDisplay& getMooncakeDisplay() { return display; }
  bool refreshMooncakeFrameIfNeeded(mcui::render::Compositor& compositor);
  uint16_t* newBadge(unsigned slot);
  bool loadBadgeImage(mcui::render::OwnedSurface& image, mcui::render::PixelFormat format, int direction);

  // These settings and the RTC offset are local to this watch instance.
  int getBatteryLevel() const { return 86; }
  bool isBatteryCharging() const { return false; }
  int getBackLightBrightness() const { return brightness; }
  void setBackLightBrightness(int value, bool) { brightness = value; }
  // Use the desktop simulator's spectrum, without microphone or sound access.
  struct AudioSpectrumFrame {
    static constexpr size_t bandCount = 20;
    std::array<float, bandCount> bands{};
    float peakFrequencyHz = 0;
  };
  const AudioSpectrumFrame& getAudioSpectrum() const { return _audio_spectrum; }
  int getSpeakerVolume(bool load = false);
  void setSpeakerVolume(int value, bool save);
  int getAudioSampleRate();
  void updateAudioSpectrum();
  void audioRecord(std::vector<int16_t>& data, uint16_t duration, float gain);
  void audioPlay(std::vector<int16_t>& data, bool async);
  void audio_init();
  void playBootSfx();
  ButtonConfig getButtonConfig() const { return buttons; }
  void setButtonConfig(ButtonConfig config, bool) { buttons = config; }
  WifiStatus getWifiStatus() const { return wifi; }
  void setWifiEnabled(bool enabled);
  std::time_t clockTime() const { return std::time(nullptr) + offset; }
  DateYmd getDateYmd() const;
  TimeHms getTimeHms() const;
  bool setDateYmd(DateYmd date);
  bool setTimeHms(TimeHms time);
  bool loadAlarmStorage(AlarmStorageSnapshot& out) const { out = alarms; return true; }
  bool saveAlarmStorage(const AlarmStorageSnapshot& in) { alarms = in; return true; }

 private:
  bool setClock(std::tm time);
  std::vector<std::vector<uint16_t>> badges;
  int badgeIndex = 0;
  std::time_t offset = 0;
  int brightness = 100, _spk_volume = 50;
  AudioSpectrumFrame _audio_spectrum;
  ButtonConfig buttons;
  WifiStatus wifi;
  AlarmStorageSnapshot alarms;
};

Hal& GetHAL();
