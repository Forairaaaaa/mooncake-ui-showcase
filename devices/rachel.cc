// Rachel's original Smooth Menu drives the launcher and SelectMenu. MooncakeUI
// draws their frames in place of the hardware display and LovyanGFX callbacks.
#include "display.h"
#include "mooncake_ui/render/canvas.h"
#include "app_ble_gamepad/assets/icon_app_ble_gamepad.hpp"
#include "app_music/assets/icon_app_music.hpp"
#include "app_raylib_games/assets/icon_app_raylib_games.hpp"
#include "app_screencast/assets/icon_app_screen_cast.hpp"
#include "app_settings/assets/icon_app_settings.hpp"
#include "launcher/assets/launcher_bottom_panel.hpp"
#include "utils/system/ui/select_menu/select_menu.h"
#include <emscripten.h>
#include <algorithm>
#include <cstdio>
#include <cstring>
#include <optional>
#include <span>

namespace {
using namespace mcui::render;
constexpr Color dark = Color::FromHex(0x313031);
constexpr Color light = Color::FromHex(0xefefef);
constexpr Rect lcd{0, 0, 240, 240};

struct Menu;
struct Item {
  const char* text;
  const Menu* child = nullptr;
  bool exits = false;
};
struct Menu {
  const char* title;
  std::span<const Item> rows;
  // Date and time pickers generate numbered rows as they scroll.
  int first = 0;
  int numbers = 0;

  int size() const { return numbers ? numbers : static_cast<int>(rows.size()); }
  Item at(int index) const {
    if (!numbers) return rows[index];
    static char value[8];
    std::snprintf(value, sizeof(value), "%d", first + index);
    return {value};
  }
};

constexpr Item backItem{"Back", nullptr, true}, quitItem{"Quit", nullptr, true};
constexpr Item powerItems[] = {{"Power Off"}, {"Reboot"}, backItem};
constexpr Item displayItems[] = {{"Brightness     127"}, backItem};
constexpr Item soundItems[] = {{"Button sound    ON"}, backItem};
constexpr Menu hours{"[SET HOUR]", {}, 0, 24}, years{"[SET YEAR]", {}, 2023, 55};
// At the start of the entrance all the rows can overlap the selector.
StaticDisplayList<2 + 2 * (years.numbers + 1)> commands;
constexpr Item weekdays[] = {{"Sunday"}, {"Monday"}, {"Tuesday"}, {"Wednesday"},
                             {"Thursday"}, {"Friday"}, {"Saturday"}};
constexpr Menu weekday{"[SET WEEKDAY]", weekdays};
constexpr Item timeItems[] = {{"Set time", &hours}, {"Set date", &years},
                              {"Set weekday", &weekday}, backItem};
constexpr Menu power{"[POWER]", powerItems}, display{"[DISPLAY]", displayItems},
               sound{"[SOUND]", soundItems}, timeMenu{"[TIME]", timeItems};
constexpr Item aboutItems[] = {{"Project Rachel"}, backItem};
constexpr Menu about{"[ABOUT]", aboutItems};
constexpr Item settingsItems[] = {{"Power", &power}, {"Display", &display}, {"Sound", &sound},
                                  {"Time", &timeMenu}, {"About", &about}, quitItem};
constexpr Item gameItems[] = {{"Arkanoid"}, {"Snake"}, {"Tetris"}, quitItem};
constexpr Item songs[] = {{"harrypotter.json"}, {"nokia.json"}, quitItem};
constexpr Menu settings{"[SETTINGS]", settingsItems}, games{"[RAYLIB GAMES]", gameItems},
               music{"[MUSIC]", songs};
struct App {
  const char* name;
  const uint16_t* icon;
  const Menu* menu;
};
constexpr App apps[] = {
  {"Settings", image_data_icon_app_settings, &settings},
  {"Ble Gamepad", image_data_icon_app_ble_gamepad, nullptr},
  {"Screen Cast", image_data_icon_app_screen_cast, nullptr},
  {"Raylib Games", image_data_icon_app_raylib_games, &games},
  {"Music", image_data_icon_app_music, &music},
};

struct Selection {
  const Menu* menu;
  int row;
};
Selection path[4] = {{nullptr, 1}}; // launcher → Settings → Time → picker
int depth = 0;
bool dirty = true;
int clockMinute = -1;

int16_t px(int v) { return static_cast<int16_t>(v); }
int textWidth(const char* str) { return 12 * static_cast<int>(std::strlen(str)); }

enum class Press { Idle, Held, Preview, Confirming };

// The firmware's Simple_Menu stores non-owning pointers to its items. Keep
// their storage with the view, including generated hour and year labels.
struct View {
  std::vector<SMOOTH_MENU::Item_t> items;
  SMOOTH_MENU::Simple_Menu menu{240, 240};
  int now = 0;
  Press press = Press::Idle;
  int releaseAt = 0;

  explicit View(Selection screen)
      : items(screen.menu ? screen.menu->size() + 1 : std::size(apps)) {
    auto selector = menu.getSelector()->config();
    auto camera = menu.getCamera()->config();
    auto entrance = menu.getMenu()->config();
    if (screen.menu) {
      // utils/system/ui/select_menu/select_menu.cpp, including the title at 0.
      constexpr SYSTEM::UI::SelectMenu::Config_t cfg;
      menu.setFirstItem(screen.row + cfg.first_item);
      selector.animPath_y = cfg.selector_anim_path;
      selector.animTime_y = cfg.selector_anim_time;
      camera.animPath_y = cfg.camera_anim_path;
      camera.animTime_y = cfg.camera_anim_time;
      entrance = {cfg.menu_open_anim_path, cfg.menu_open_anim_time};
    } else {
      // launcher/view/menu.cpp
      menu.setFirstItem(screen.row);
      selector.animPath_x = LVGL::ease_out;
      selector.animTime_x = 300;
      entrance = {LVGL::ease_out, 1000};
    }
    menu.getSelector()->config(selector);
    menu.getCamera()->config(camera);
    menu.getCamera()->reset(0);
    menu.getMenu()->config(entrance);
    menu.setMenuLoopMode(true);

    for (int i = 0; i < items.size(); ++i) {
      auto& item = items[i];
      if (screen.menu) {
        item.tag = i ? screen.menu->at(i - 1).text : screen.menu->title;
        item.x = item.x_target = 10;
        item.y = item.y_target = 10 + 29 * i;
        item.width = textWidth(item.tag.c_str());
        item.height = 24;
      } else {
        item.tag = apps[i].name;
        item.x = item.x_target = 16 + 78 * i;
        item.y = item.y_target = 47;
        item.width = item.height = 62;
      }
      menu.getMenu()->addItem(&item);
    }
    menu.update(0, false);
  }

  void select(int index) {
    press = Press::Idle;
    // Input can arrive while the rows are still spreading out. Aim at the
    // destination so the selector still lines up when the entrance ends.
    auto& item = items[index];
    item.x = item.x_target;
    item.y = item.y_target;
    menu.getSelector()->goToItem(index);
    menu.getCamera()->goToItem(index);
    menu.getSelector()->update(now, false);
    menu.getCamera()->update(now, false);
  }

  void squeeze(Press state) {
    if (press != Press::Held) {
      auto* selector = menu.getSelector();
      selector->pressed();
      releaseAt = now + selector->config().animTime_height;
    }
    press = state;
  }

  void release(Press state = Press::Idle) {
    menu.getSelector()->released();
    press = state;
  }

  void advance(int dt) {
    // Even a quick tap on a preview gets the selector's full squeeze.
    if (press == Press::Preview && now + dt >= releaseAt) {
      menu.getSelector()->update(std::max(now, releaseAt), false);
      release();
    }
    const int end = menu.getMenu()->config().animTime_open;
    // Menu_t samples its previous update time. Prime it with this frame's
    // timestamp and visit the endpoint even if a browser frame skips past it.
    if (now < end) {
      const int sample = std::min(now + dt, end);
      menu.getMenu()->update(sample);
      if (now + dt > end) menu.getMenu()->update(end);
    }
    now += dt;
    menu.update(now, false);
  }

  bool moving() {
    return now < menu.getMenu()->config().animTime_open ||
           !menu.getSelector()->isAnimFinished() || !menu.getCamera()->isAnimFinished();
  }
};

View home(path[0]);
std::optional<View> rows;

LVGL::Anim_Path animation(int from, int to, int duration, int start = 0) {
  LVGL::Anim_Path path;
  path.setAnim(LVGL::ease_out, from, to, duration);
  path.resetTime(start);
  return path;
}

auto statusBar = animation(0, 24, 600, 1000);
auto bottomPanel = animation(240, 158, 600);
constexpr int appDuration = 360;
LVGL::Anim_Path app;
int appTime = appDuration;

void select(int index) {
  path[depth].row = index;
  if (rows) rows->select(index + 1);
  else home.select(index);
  dirty = true;
}

void showScreen() {
  rows.reset();
  if (path[depth].menu) rows.emplace(path[depth]);
  dirty = true;
}

void back() {
  if (!depth) return;
  if (!--depth) {
    app = animation(320, 62, appDuration);
    appTime = 0;
  }
  showScreen();
}

void open() {
  const auto [menu, row] = path[depth];
  if (!depth) {
    app = animation(62, 320, appDuration);
    appTime = 0;
    path[++depth] = {apps[row].menu, 0};
  } else {
    if (!menu) return;
    const Item item = menu->at(row);
    if (!item.child && !item.exits) {
      rows->squeeze(Press::Preview);
      dirty = true;
      return;
    }
    if (rows->press == Press::Held) {
      rows->release(Press::Confirming);
      dirty = true;
      return;
    }
    if (item.exits) return back();
    path[++depth] = {item.child, 0};
  }
  showScreen();
}

void centre(Canvas& canvas, int id, const char* text, int y, Color color) {
  canvas.Text(id, {px(121 - textWidth(text) / 2), px(y)}, text, 2, color);
}

SurfaceView image(const uint16_t* data, int w, int h) {
  return SurfaceView::FromRgb565(data, w, h, w, PixelFormat::kRgb565Swapped);
}

void launcher(Canvas& canvas) {
  const int bar = statusBar.getValue(home.now);
  const int panel = bottomPanel.getValue(home.now);
  canvas.FillRect(2, {0, 0, 240, px(bar)}, light);
  if (clockMinute >= 0) {
    char text[6];
    std::snprintf(text, sizeof(text), "%02d:%02d", clockMinute / 60, clockMinute % 60);
    centre(canvas, 3, text, bar - 19, dark);
  }
  canvas.BlitSurface(4, image(image_data_launcher_bottom_panel, 240, 82), {0, px(panel)});
  const auto& selector = home.menu.getSelector()->getRenderAttribute();
  for (const auto& item : home.items) {
    // launcher/view/menu_render_callback.hpp keeps the selector in the centre.
    const int dx = item.x - selector.x;
    canvas.BlitSurface(5 + item.id, image(apps[item.id].icon, 62, 62),
                       {px(89 + dx), px(item.y + std::abs(dx) / 3)});
  }
  centre(canvas, 10, apps[selector.targetItem].name, panel + 15 + 4, dark);
  if (appTime < appDuration) {
    const int side = app.getValue(appTime);
    const int offset = side / 2;
    canvas.RoundRect(11, {px(120 - offset), px(78 - offset), px(side), px(side)},
                     px(std::min(offset, 60)), light);
  }
}

void list(Canvas& canvas) {
  const int offset = rows->menu.getCamera()->getRenderAttribute().y;
  const auto& s = rows->menu.getSelector()->getRenderAttribute();
  const int y = s.y - offset + (rows->items[s.targetItem].height - s.height) / 2;
  const Rect highlight{px(s.x), px(y), px(s.width), px(s.height)};
  canvas.RoundRect(2, highlight, 6, Color::FromHex(0xcccccc));
  for (const auto& item : rows->items) {
    const int top = item.y - offset;
    if (top >= 240) break;
    if (top <= -item.height) continue;
    const Point pos{px(item.x + 1), px(top + 5)};
    canvas.Text(3 + 2 * item.id, pos, item.tag.c_str(), 2, light);
    // Invert only the part of the text crossed by the moving selector.
    if (!highlight.Empty() && top < y + s.height && top + item.height > y) {
      canvas.SetClip(highlight);
      canvas.Text(4 + 2 * item.id, pos, item.tag.c_str(), 2, Color::FromHex(0x101010));
      canvas.ResetClip();
    }
  }
}
}

extern "C" EMSCRIPTEN_KEEPALIVE const char* rachel_label() {
  const auto [menu, row] = path[depth];
  return menu ? menu->at(row).text : apps[path[0].row].name;
}

extern "C" EMSCRIPTEN_KEEPALIVE const char* rachel_screen() {
  if (!depth) return "Launcher";
  return path[depth].menu ? path[depth].menu->title : apps[path[0].row].name;
}

extern "C" EMSCRIPTEN_KEEPALIVE void rachel_hold(bool down) {
  if (!rows || rows->press == Press::Confirming) return;
  if (down) rows->squeeze(Press::Held);
  else if (rows->press == Press::Held) rows->release();
  else return;
  dirty = true;
}

extern "C" EMSCRIPTEN_KEEPALIVE void rachel_input(int direction) {
  if (direction == 2) return back();
  if (rows && rows->press == Press::Confirming) open();
  if (direction == 0) return open();
  const auto [menu, row] = path[depth];
  if (depth && !menu) return;
  const int count = menu ? menu->size() : std::size(apps);
  select((row + count + direction) % count);
}

extern "C" EMSCRIPTEN_KEEPALIVE void rachel_tap(int x, int y) {
  if (!depth) {
    if (y >= 207 && x >= 80 && x < 160) return;
    rachel_input(x < 80 ? -1 : x >= 160 && y < 207 ? 1 : 0);
    return;
  }
  const auto [menu, row] = path[depth];
  if (!menu) return;
  const int local = y + rows->menu.getCamera()->getRenderAttribute().y - 37;
  if (local < 0 || local / 29 >= menu->size()) return back();
  if (local / 29 == row) rachel_input(0);
  else select(local / 29);
}

extern "C" EMSCRIPTEN_KEEPALIVE int rachel_frame(int dt, int minute, bool reduced) {
  if (!dirty && clockMinute == minute) return 0;
  clockMinute = minute;
  if (reduced) dt = 2000;

  // Launcher::_play_app_anim holds the last launcher frame on the way in,
  // and resumes drawing it under the shrinking square on the way out.
  const int step = std::min(dt, appDuration - appTime);
  appTime += step;
  if (!depth) home.advance(dt);
  else if (rows) {
    rows->advance(dt - step);
    if (rows->press == Press::Confirming && rows->menu.getSelector()->isAnimFinished()) {
      open();
      if (reduced && rows) rows->advance(dt);
    }
  }
  const bool moving = appTime < appDuration ||
    (!depth && (home.moving() || !statusBar.isFinished(home.now))) ||
    (rows && rows->moving());

  commands.List().Clear();
  Canvas canvas(commands.List(), lcd);
  canvas.Clear(1, dark);
  if (!depth || appTime < appDuration) launcher(canvas);
  else if (rows) list(canvas);
  else {
    const auto& app = apps[path[0].row];
    canvas.BlitSurface(2, image(app.icon, 62, 62), {89, 70});
    centre(canvas, 3, app.name, 155, light);
  }
  presentFrame(commands.List());
  dirty = moving;
  return moving ? 2 : 1;
}
