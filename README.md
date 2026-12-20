# MooncakeUI Showcase

Play Stack and Trail on the cover, then explore how [MooncakeUI](https://github.com/Forairaaaaa/mooncake-ui) handles touch on Tab5, StopWatch and an iPod classic.

Tap the centre of the front card to take over without steering. Steer with WASD, the arrow keys or a tap near an edge. Drag sideways, tap the exposed rear edge or press Enter on the focused card to start the other game. Use the chapter menu or Page Down to continue.

- **Tab5** runs the [web demo](https://github.com/m5stack/M5Tab5-UserDemo) in the tablet.
- **Stopwatch** runs the [M5Stack stopwatch model and view](https://github.com/m5stack/M5StopWatch-UserDemo/tree/main/main/apps/app_stopwatch) in a web host. The [C152 structure model](https://github.com/m5stack/M5_Hardware/tree/master/Products/C152_StopWatch/Structures) defines the face and button profiles. Blue (B) starts or stops, yellow (A) records a lap or resets. Press red to reset or turn on, double press to turn off. Drag the lap list to scroll.
- **iPod** runs [Cover Flow](https://github.com/Forairaaaaa/mooncake-ui/tree/main/examples/apps/l1_cover_flow) on a 640 × 480 canvas in a separate silver case. The [iPod classic dimensions](https://support.apple.com/en-us/112601) and [silver front view](https://support.apple.com/en-us/103823) determine the screen opening and wheel placement. Turn the wheel, drag the screen or use the arrow keys. Select opens a sleeve and Menu closes it. Play changes the indicator only. There is no audio.

Cover Flow and Stopwatch send MooncakeUI display lists to WebGL 2. When WebGL is unavailable, the software renderer draws to a 32-bit surface. The web port bakes covers and draws the track list and status bar in ARGB8888. It skips the firmware's RGB565 shelf cache. Changes to the pinned sources are applied to build copies by `devices/web.patch`.

The first build needs Git, CMake, Ninja and Python 3 with pip. The build uses the Tab5 Emscripten SDK and installs Pillow under `build/devices` if missing. Cover Flow bakes Inter Tight and iTunes album art at build time, with the upstream fallback catalog available offline. The deployed page loads its demos from local files. See `dist/notices/revisions.json` for pins and the number of fetched albums.

```sh
npm ci
npm run build
npm run preview
```

[Local preview](http://127.0.0.1:4321/mooncake-ui-showcase/)

With the preview running, use `node tools/measure.mjs` for startup and `node tools/measure-motion.mjs` for chapter transitions. Both use Playwright Chromium and WebKit. If the preview uses a different port, set `SHOWCASE_PORT` to match.
