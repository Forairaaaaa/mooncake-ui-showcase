# MooncakeUI Showcase

Play Stack, Trail and Bricks on the cover, then explore how [MooncakeUI](https://github.com/Forairaaaaa/mooncake-ui) handles touch on an iPod classic, Tab5 and StopWatch. Monica makes a guest appearance with a watch face from 2023.

Tap the centre of the front card to take over without steering. Steer with the D-pad, WASD, the arrow keys or a tap near an edge. On the cover, the two round buttons follow the [Game Boy Advance layout](https://www.nintendo.com/eu/media/downloads/support_1/game_boy_advance_4/GBA_Manual_UK_DE_FR.pdf#page=3). In Stack, B drops the piece and A rotates it. Down, S or a tap at the bottom centre also drops it. In Trail, B and A turn left and right. In Bricks, hold either button to move the paddle.

Drag sideways with a mouse, tap the exposed rear edge or press Enter on the focused card to switch games. Use the chapter menu or Page Down to continue.

Scroll over a device or swipe vertically in the margins or on a game card to move between chapters. The iPod, Tab5 and StopWatch displays and the Click Wheel keep touch drags for their own controls. Light strokes add up across pauses. While both chapters are visible, click the one you want to keep. Before the halfway point, the current chapter still responds to the first click on a control or link, and you can scroll its text. Keep scrolling in the margin to continue or reverse the turn, or press Escape to return to the last full chapter. Near the destination, the page finishes turning on its own.

Scroll over a title or note to read it. The title and text move together. Hover over a long note to see its scrollbar. Touch and keyboard scrolling show it briefly too. Drag it to move through the text, or focus the note and use the arrow keys. At the last line, start another downward scroll to continue to the next chapter. The same rule applies in reverse at the first line. A note that fits the screen lets you change chapters immediately. Page Up and Page Down follow the same rules when the note has keyboard focus. Cancelling a turn keeps your place. Revisiting a chapter opens it at the top, including when you use Back or Forward. With reduced motion enabled, navigation goes directly to the selected chapter.

Use the copy icon beside the link at the end of a note to share the original Markdown. It includes the title, author, captions, references and a link back to the chapter. If clipboard access is blocked, the page selects the text for you to copy.

The iPod, Tab5 and StopWatch give short demonstrations when left alone. Hover to steady a device and pause its demonstration. Your first press, tap or key takes control for the rest of the visit. The demonstrations respect reduced motion and stop when the device leaves the screen.

- **iPod** runs [Cover Flow](https://github.com/Forairaaaaa/mooncake-ui/tree/main/examples/apps/l1_cover_flow) on a 640 × 480 canvas in a separate silver case. The [iPod classic dimensions](https://support.apple.com/en-us/112601) and [silver front view](https://support.apple.com/en-us/103823) determine the screen opening and wheel placement. Tap the wheel buttons, trace a circle with a finger or mouse or use the arrow keys. Select opens a sleeve and Menu closes it. Play changes the indicator only. There is no audio.
- **Monica** recreates just the Spring Wreath face from the [original LVGL watch](https://github.com/Forairaaaaa/Monica). Tap the face or press Enter to replay the bloom. The time and date are local, and the step count is the original sample. With reduced motion the flowers start fully open.
- **Tab5** runs the [web demo](https://github.com/m5stack/M5Tab5-UserDemo) in the tablet.
- **Stopwatch** opens directly on the timer. Blue (B) starts or stops, yellow (A) records a lap or resets. Press red to reset or turn on, double press to turn off. Click Home, press the Home key or hold A and B together to reach the launcher. The tour uses A to step through the launcher. Swipe or use A and B to browse the [eight firmware apps](https://github.com/m5stack/M5StopWatch-UserDemo/tree/main/main/apps). Tap the icon or press Enter with the display focused to open an app. In Settings, A goes back. The [C152 structure model](https://github.com/m5stack/M5_Hardware/tree/master/Products/C152_StopWatch/Structures) defines the case and buttons.
- **Arcade** (`#arcade`) brings the same three cards back, starting with Bricks. Move the paddle with A and D, the left and right arrows or a tap on either side of the card. Tap to move one square or hold to keep moving. Catch the ball with an end of the paddle to aim the return.

StopWatch simulates its peripherals locally. Drag in IMU to tilt the ball. Audio.FFT uses the desktop simulator’s sample spectrum. In Badge, hold the screen and choose Edit to pick up to six images. Browse with A and B. No image leaves the tab. Wi-Fi, brightness, alarms and the clock belong to the simulator and reset on leaving the chapter. The web build skips the firmware logo, audio and first-run guide.

Cover Flow and the stopwatch timer send MooncakeUI display lists to WebGL 2. The other StopWatch apps keep the firmware’s RGB565 strip rendering and present a single texture when the image changes. When WebGL is unavailable, the software renderer draws to a 32-bit surface. The web port bakes covers and draws the track list and status bar in ARGB8888. It skips the firmware's RGB565 shelf cache. Changes to the pinned sources are applied to build copies by `devices/web.patch` and `devices/watch.patch`.

## Development

CI uses Node.js 24. The first build needs Git, CMake, Ninja and Python 3 with pip. The build uses the Tab5 Emscripten SDK and installs Pillow under `build/devices` if missing. Cover Flow bakes Inter Tight and iTunes album art at build time, with the upstream fallback catalog available offline. The deployed page loads its demos from local files. See `dist/notices/revisions.json` for pins and the number of fetched albums.

```sh
npm ci
npm run build:demos
npm run dev
```

Open the [local site](http://127.0.0.1:4321/mooncake-ui-showcase/) on the port Vite prints. The demos stay in `public/demos` between edits. Run `npm run build:shell` to rebuild only the frontend. For a checked release, run `npm run build`, then `npm run preview`.

## Where to make changes

- [Vite](vite.config.ts) calls the [static renderer](src/site/showcase.tsx) during development and production builds. Preact renders TSX to HTML at build time. The browser loads the [TypeScript client](src/client/index.ts) and GSAP without hydration.
- Each [scene](src/client/scenes.ts) exposes its root, title, panel and optional article. [Navigation](src/client/navigation/chapters.ts) owns input, history and focus. The [transition](src/client/motion/transition.ts) receives both scenes and progress from 0 to 1. [Runtimes](src/client/runtime/) handle game and device input and rendering.
- The [demo scheduler](src/client/runtime/demo.ts) shares the floating case’s clock. Set pauses and native input paths in the corresponding [runtime](src/client/runtime/). The StopWatch host lives in [devices/stopwatch.cc](devices/stopwatch.cc) and [devices/hal](devices/hal/).
- [Gestures](src/client/navigation/gestures.ts) assigns each wheel burst or swipe to its starting surface. [Travel](src/client/navigation/travel.ts) maps signed page movement to chapter progress. [Reading](src/client/navigation/reading.ts) keeps the title and note together and rewinds a chapter once it leaves the screen.
- Compose chapter effects in [the scene timeline](src/client/motion/transition.ts). Each track receives the same paused GSAP timeline and the earlier and later scenes. Each turn uses one random point within 16 pixels of the page number for the entire wipe, including a reversal or resize. The last fifth of the wipe triggers the [panel spring](src/client/motion/panel.ts). The case rises from below, grows a little past full size and settles in one motion. Reversing the wipe preserves its velocity. Only a committed chapter with a settled case starts its screen.
- To add a note, copy [the Tab5 story](src/stories/tab5/index.md) into a new folder under `src/stories`. Choose a unique slug and order. Add the display name as `author` and an optional HTTP or HTTPS profile as `authorUrl`. Set `draft: true` to exclude it from the site. The [catalog](src/catalog.ts) validates the YAML front matter.
- Put captioned illustrations beside the note. Write `![Alt text](./panel.png "Caption")` in its own paragraph, or use `./panel.png#thumbnail` for an expandable image. The build reads the image dimensions and bundles the file.
- Run `node tools/draw-cover-flow.mjs` to redraw the iPod timing diagram from the recorded positions and angles in the script.
- The [Monica packer](tools/pack-monica.mjs) converts the original LVGL animation frames and Open Sans glyphs to a single WebP sheet and font metrics. The packed files are checked in. To reproduce them, check out the Monica revision in [upstreams.json](tools/upstreams.json), then run `node tools/pack-monica.mjs /path/to/Monica` with Pillow available to Python 3. See the [asset credits and licenses](public/monica/NOTICE.txt).

## Checks

Run `npm run check` for TypeScript and `node tests/content.mjs` for publication fixtures. After building the demos, `SHOWCASE_DEV=1 npm test -- tests/release.spec.ts` exercises Vite dev. Run `npm test` after a full build to check the static site in Chromium and WebKit.

With the preview running, use `node tools/measure.mjs` for startup and `node tools/measure-motion.mjs` for chapter transitions. Both use Playwright Chromium and WebKit. If the preview uses a different port, set `SHOWCASE_PORT` to match.
