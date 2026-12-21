// Phoebe's launcher, widgets and default dial, drawn in MooncakeUI. The
// transitions come from the same Smooth UI Toolkit v1.1.2 as the firmware.
#include "display.h"
#include "mooncake_ui/render/canvas.h"
#include "mooncake_ui/render/font.h"
#include "mooncake_ui/render/owned_surface.h"
#include "mooncake_ui/render/software_rasterizer.h"
#include "mooncake_ui/render/std_allocator.h"
#include "transition2d/transition2d.h"
#include <emscripten.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>

namespace {
using namespace mcui::render;
using namespace SmoothUIToolKit;
#include "phoebe_fonts.h"

constexpr Color black = Color::FromHex(0), white = Color::FromHex(0xffffff);
constexpr Rect lcd{0, 0, 144, 168};
int16_t px(int v) { return static_cast<int16_t>(v); }
Point point(int x, int y) { return {px(x), px(y)}; }
Rect rect(int x, int y, int w, int h) { return {px(x), px(y), px(w), px(h)}; }

uint32_t now = 0;
bool dirty = true;
struct Block {
  Transition2D position, size;

  Block(int x, int y, int w, int h, EasingPath_t path = EasingPath::easeOutBack)
      : position(x,y), size(w,h) {
    position.setTransitionPath(path);
    size.setTransitionPath(EasingPath::easeOutBack);
  }
  void move(int x, int y, int ms, int delay = 0, int extraX = 0) {
    position.setDuration(ms);
    position.setEachDelay(delay + extraX, delay);
    position.moveTo(x,y);
    position.update(now);
  }
  void resize(int w, int h, int ms, int delay = 0) {
    size.setDuration(ms);
    size.setDelay(delay);
    size.moveTo(w,h);
    size.update(now);
  }
  bool advance() {
    position.update(now);
    size.update(now);
    return !position.isFinish() || !size.isFinish();
  }
  Rect bounds() {
    const auto p = position.getValue(), s = size.getValue();
    return rect(p.x,p.y,s.width,s.height);
  }
};

enum Page { Notifications, Face, Widgets, Apps };
Page page = Face;
Block face{0,0,144,168,EasingPath::easeOutQuad};
Block widgets[] = {{150,100,20,40,EasingPath::easeOutQuad}, {150,100,20,40,EasingPath::easeOutQuad}};
Block notifications[] = {{0,-20,52,17}, {0,-20,52,17}, {0,-20,52,17}, {0,-20,52,17}};
Block apps{0,175,186,172};
Block ball{150,69,12,30}, highlight{150,69,12,30};
Block menu{0,168,144,168,EasingPath::easeOutBackHalf};
bool editing = false, choosing = false, held = false;
int slot = 0, option = 0;
enum Widget { Time, Date, Battery, Weather };
constexpr const char* names[] = {"time","date","battery","weather"};
int contents[] = {Time, Date};

void changePage(Page next) {
  if (next == page) return;
  // page_watch_face.cpp and page_widgets.cpp use independent clocks for
  // translation and expansion. Reversing either starts at the current pixel.
  if (page == Face) {
    face.move(150,32,300,100);
    face.resize(20,40,800);
  } else if (next == Face) {
    face.move(0,0,300);
    face.resize(144,168,800,100);
  }
  for (int i=0; i<2; ++i) {
    if (page == Widgets) {
      widgets[i].move(150,100,200,100+(1-i)*50);
      widgets[i].resize(20,40,600,(1-i)*100);
    } else if (next == Widgets) {
      widgets[i].move(10,10+80*i,300,i*100);
      widgets[i].resize(124,68,800,100+i*100);
    }
  }
  // These two unfinished launcher pages contain only the moving outlines.
  for (int i=0; i<4; ++i) {
    if (page == Notifications) {
      notifications[i].move(0,-20,600,i*20);
      notifications[i].resize(52,17,400,i*20);
    } else if (next == Notifications) {
      notifications[i].move(0,6+i*47,600,i*30);
      notifications[i].resize(132,40,1000,(3-i)*30);
    }
  }
  if (page == Apps) apps.move(0,175,600);
  if (next == Apps) apps.move(0,20,700);
  page = next;
}

int width(const BitmapFont& font, const char* text) {
  return font.MeasureText(text,std::strlen(text)).width;
}

// smooth_widget/mouse.cpp. The corner ball and the menu highlight use
// different squeeze ratios. Both aim at the final bounds of a moving target.
void cursor(bool press = false, bool release = false) {
  auto& mouse = choosing ? highlight : ball;
  const int x = choosing ? 8 : 10+124-13;
  const int y = choosing ? 8+option*26 : 10+slot*80+68-13;
  const int w = choosing ? width(font16,names[option])+4 : 18;
  const int h = choosing ? font16.line_height+4 : 18;
  if (press) {
    mouse.move(x+w/(choosing ? 16 : 6),y+h/6,400);
    mouse.resize(choosing ? w*7/8 : w*2/3,h*2/3,400);
  } else {
    mouse.move(x,y,300);
    mouse.resize(w,h,release ? 600 : mouse.size.getXTransition().getDuration());
  }
}

void input(int action) {
  dirty = true;
  if (held) cursor(false,true);
  held = false;
  if (choosing) {
    if (action == 0 || action == 2) {
      if (action == 0) contents[slot] = option;
      choosing = false;
      menu.move(0,168,400,action == 0 ? 300 : 0);
    } else {
      option = (option+action+4)%4;
      cursor();
    }
  } else if (editing) {
    if (action == 2) {
      editing = false;
      ball.move(150,69,400,0,100);
      ball.resize(12,30,ball.size.getXTransition().getDuration());
    } else if (action == 0) {
      choosing = true;
      option = contents[slot];
      menu.move(0,50,600);
      highlight = Block{150,69,12,30};
      cursor();
    } else {
      slot = 1-slot;
      cursor();
    }
  } else if (action == 2) {
    changePage(Face);
  } else if (action == 0 && page == Widgets) {
    editing = true;
    slot = 0;
    cursor();
  } else if (action == -1 || action == 1) {
    changePage(static_cast<Page>(std::clamp(int(page)+action,0,3)));
  }
}

struct Clock {
  int year, month, day, weekday, seconds;
  const char* weekdayName() const {
    constexpr const char* days[] = {"SUN","MON","TUE","WED","THU","FRI","SAT"};
    return days[weekday];
  }
  void time(char* text) const {
    std::snprintf(text,6,"%02d:%02d",seconds/3600,seconds/60%60);
  }
  void hands(Canvas& c, int id, int x, int y, bool small) const {
    auto line = [&](int index, int period, int length, int weight) {
      const double angle = (seconds%period)*6.283185307179586/period;
      c.Line(id+index,point(x,y),point(x+int(length*std::sin(angle)),y-int(length*std::cos(angle))),
             weight,small ? black : white);
    };
    line(0,43200,small ? 13 : 26,5);
    line(1,3600,small ? 20 : 40,4);
    line(2,60,small ? 30 : 60,2);
  }
};

StdHeapAllocator allocator;
SoftwareRasterizer raster;
OwnedSurface strip, screen;
StaticDisplayList<48> commands;
void right(Canvas& c, int id, int x, int y, const char* text, const BitmapFont& font, Color ink) {
  c.Text(id,point(x-width(font,text),y),text,font,ink);
}

void dial(Canvas& c, const Clock& clock) {
  const auto r = face.bounds();
  if (r.x >= lcd.width) return;
  c.RoundRect(10,rect(r.x-2,r.y-2,r.width+4,r.height+4),7,white,2,black);
  c.SetClip(r);
  const int edge = r.Right();
  c.RoundRect(11,rect(edge-128,r.y,128,168),5,black);
  char text[32];
  clock.time(text);
  right(c,12,edge-6,r.y+90,text,font48,white);
  std::snprintf(text,sizeof(text),"%d.%d %s.",clock.month,clock.day,clock.weekdayName());
  right(c,13,edge-6,r.y+135,text,font24,white);
  clock.hands(c,14,r.x+94,r.y+45,false);

  // The two vertical labels on the original face share a quarter turn.
  StaticDisplayList<4> labels;
  Canvas s(labels.List(),{0,0,162,32});
  s.FillRect(1,{0,16,162,16},white);
  s.Text(2,{0,0},"STEPS: 2333",font16,white);
  std::snprintf(text,sizeof(text),"%d.%d.%d BAT: 66%%",clock.year,clock.month,clock.day);
  s.Text(3,{0,18},text,font16,black);
  strip.RenderTo(raster,labels.List(),black);
  c.BlitTransform(17,strip.View(),{0,1,-1,0,float(r.x+32),float(r.y+3)},SampleMode::kNearest);
  c.ResetClip();
}

void widget(Canvas& c, int i, const Clock& clock) {
  const auto r = widgets[i].bounds();
  if (r.x >= lcd.width) return;
  const int id = 20+i*8;
  c.RoundRect(id,r,16,white,2,black);
  c.SetClip(rect(r.x+2,r.y+2,r.width-4,r.height-4));
  const int x = r.Right()-10, y = r.y+2;
  char text[20];
  switch (contents[i]) {
    case Time:
      clock.hands(c,id+1,r.x+32,y+30,true);
      clock.time(text);
      right(c,id+4,x,y+12,"TIME",font16,black);
      right(c,id+5,x,y+32,text,font24,black);
      break;
    case Date:
      std::snprintf(text,sizeof(text),"%d %s.",clock.year,clock.weekdayName());
      right(c,id+1,x,y+9,text,font16,black);
      std::snprintf(text,sizeof(text),"%d/%d",clock.month,clock.day);
      right(c,id+2,x,y+27,text,font36,black);
      break;
    case Battery: {
      const int top = r.y+(r.height-43)/2;
      const int height = 35*(66+(clock.seconds%8)*5)/100;
      c.RoundRect(id+1,rect(x-97,top,25,43),7,white,2,black);
      c.RoundRect(id+2,rect(x-93,top+39-height,17,height),4,black);
      right(c,id+3,x,y+12,"BATTERY",font16,black);
      right(c,id+4,x,y+32,"66%",font24,black);
      break;
    }
    // The original factory offers weather but has no view for it.
    case Weather: break;
  }
  c.ResetClip();
}

void draw(const Clock& clock) {
  auto& list = commands.List();
  list.Clear();
  Canvas c(list,lcd);
  c.Clear(1,white);
  for (int i=3; i>=0; --i) {
    auto r = notifications[i].bounds();
    r.x = (144-r.width)/2;
    if (r.Bottom() > 0) c.RoundRect(2+i,r,16,white,2,black);
  }
  if (page != Face) dial(c,clock);
  for (int i=0; i<2; ++i) widget(c,i,clock);
  auto app = apps.bounds();
  app.x = -21;
  app.y -= 2;
  if (app.y < 168) c.RoundRect(6,app,42,white,2,black);
  if (page == Face) dial(c,clock);
  if (ball.bounds().x < 144) c.RoundRect(36,ball.bounds(),18,black);
  const auto sheet = menu.bounds();
  if (sheet.y < 168) {
    c.RoundRect(37,sheet,10,white,2,black);
    auto r = highlight.bounds();
    r.x += 2;
    r.y += sheet.y+2;
    c.RoundRect(38,r,5,black);
    for (int i=0; i<4; ++i) {
      c.Text(39+i,point(12,sheet.y+12+26*i),names[i],font16,i==option ? white : black);
    }
  }

  // The Sharp memory LCD decides between two colours after compositing,
  // including at the antialiased edges of text and the clock hands.
  screen.RenderTo(raster,list,white);
  const auto pixels = screen.MutableSurface();
  for (int y=0; y<168; ++y) {
    auto row = pixels.RowArgb8888(y);
    for (int x=0; x<144; ++x) row[x] = (row[x]&255)>168 ? 0xffeff3e9 : 0xff151b19;
  }
  list.Clear();
  c.BlitSurface(1,screen.View(),{0,0},screen.Version());
  presentFrame(list);
}
} // namespace

extern "C" EMSCRIPTEN_KEEPALIVE const char* phoebe_screen() {
  constexpr const char* pages[] = {"Notifications","Watch face","Widgets","Apps"};
  return choosing ? "Choose widget" : editing ? "Select widget" : pages[page];
}

extern "C" EMSCRIPTEN_KEEPALIVE const char* phoebe_label() {
  if (choosing) return names[option];
  if (editing) return names[contents[slot]];
  return "";
}

extern "C" EMSCRIPTEN_KEEPALIVE void phoebe_input(int action) { input(action); }

extern "C" EMSCRIPTEN_KEEPALIVE void phoebe_hold(bool down) {
  if (!editing || down == held) return;
  held = down;
  cursor(down,!down);
  dirty = true;
}

extern "C" EMSCRIPTEN_KEEPALIVE void phoebe_tap(int y) {
  if (choosing) {
    const int local = y-menu.bounds().y-6;
    if (local < 0 || local >= 104) return input(2);
    option = local/26;
    cursor();
    input(0);
  } else if (page == Widgets) {
    const int target = y < 84 ? 0 : 1;
    if (editing && target == slot) return input(0);
    if (!editing) input(0);
    if (slot != target) input(1);
  } else {
    input(page == Face ? 1 : 2);
  }
}

extern "C" EMSCRIPTEN_KEEPALIVE int phoebe_frame(int dt, int year, int month, int day,
                                                int weekday, int seconds, bool reduced) {
  static int lastSecond = -1;
  if (!dirty && seconds == lastSecond) return 0;
  lastSecond = seconds;
  if (!screen.Valid()) {
    screen.Create(allocator,144,168,PixelFormat::kArgb8888);
    strip.Create(allocator,162,32,PixelFormat::kArgb8888);
  }
  now += reduced ? 1500 : dt;
  dirty = false;
  for (auto block : {&face,&widgets[0],&widgets[1],&ball,&menu,&highlight,&apps,
                     &notifications[0],&notifications[1],&notifications[2],&notifications[3]}) {
    if (block->advance()) dirty = true;
  }
  draw({year,month,day,weekday,seconds});
  return dirty ? 2 : 1;
}
