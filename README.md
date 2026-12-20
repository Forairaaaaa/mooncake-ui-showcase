# MooncakeUI Showcase

Play Stack, Trail and Bricks on the cover, then explore how [MooncakeUI](https://github.com/Forairaaaaa/mooncake-ui) handles touch on Tab5, StopWatch and an iPod classic.

Tap the centre of the front card to take over without steering. Steer with WASD, the arrow keys or a tap near an edge. In Stack, press Down or S, or tap the bottom of the card, to drop the current piece straight into place. Drag sideways with a mouse, tap the exposed rear edge or press Enter on the focused card to switch to the next game. Use the chapter menu or Page Down to continue.

Scroll or swipe vertically in the margins, on a game card or over a device to move between chapters. Light strokes add up across pauses. A click during a small preview closes it and reaches the current page. Farther into a turn, a click briefly expands the circle and leaves both chapters in place. Scroll anywhere on the spread to continue or reverse, or press Escape to return to the last full chapter. Near the destination, the page finishes turning on its own.

Scroll over a title or note to read it. The title and text move together. A thin scrollbar appears beside long notes as you scroll. Drag it to move through the text, or focus the note and use the arrow keys. At the last line, start another downward scroll to continue to the next chapter. The same rule applies in reverse at the first line. A note that fits the screen lets you change chapters immediately. Page Up and Page Down follow the same rules when the note has keyboard focus. With reduced motion enabled, navigation goes directly to the selected chapter.

- **Tab5** runs the [web demo](https://github.com/m5stack/M5Tab5-UserDemo) in the tablet.
- **Stopwatch** runs the [M5Stack stopwatch model and view](https://github.com/m5stack/M5StopWatch-UserDemo/tree/main/main/apps/app_stopwatch) in a web host. The [C152 structure model](https://github.com/m5stack/M5_Hardware/tree/master/Products/C152_StopWatch/Structures) defines the face and button profiles. Blue (B) starts or stops, yellow (A) records a lap or resets. Press red to reset or turn on, double press to turn off. Drag the lap list with a mouse to scroll.
- **iPod** runs [Cover Flow](https://github.com/Forairaaaaa/mooncake-ui/tree/main/examples/apps/l1_cover_flow) on a 640 × 480 canvas in a separate silver case. The [iPod classic dimensions](https://support.apple.com/en-us/112601) and [silver front view](https://support.apple.com/en-us/103823) determine the screen opening and wheel placement. Tap the wheel buttons, turn the wheel with a mouse or use the arrow keys. Select opens a sleeve and Menu closes it. Play changes the indicator only. There is no audio.
- **Games** brings the same three cards back, starting with Bricks. Move the paddle with A and D, the left and right arrows or a tap on either side of the card. Clear the wall without dropping the ball.

Cover Flow and Stopwatch send MooncakeUI display lists to WebGL 2. When WebGL is unavailable, the software renderer draws to a 32-bit surface. The web port bakes covers and draws the track list and status bar in ARGB8888. It skips the firmware's RGB565 shelf cache. Changes to the pinned sources are applied to build copies by `devices/web.patch`.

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
- [Gestures](src/client/navigation/gestures.ts) assigns each wheel burst or swipe to its starting surface. [Travel](src/client/navigation/travel.ts) maps signed page movement to chapter progress. [Reading](src/client/navigation/reading.ts) tracks each native reading position across layout changes and history navigation.
- Compose chapter effects in [the scene timeline](src/client/motion/transition.ts). Each track receives the same paused GSAP timeline and the earlier and later scenes. The last fifth of the wipe triggers the [panel spring](src/client/motion/panel.ts). The case rises from below, grows a little past full size and settles in one motion. Reversing the wipe preserves its velocity. Only a committed chapter with a settled case starts its screen.
- To add a note, copy [the Tab5 story](src/stories/tab5/index.md) into a new folder under `src/stories`. Choose a unique slug and order. Set `draft: true` to exclude it from the site. The [catalog](src/catalog.ts) validates the YAML front matter.
- Put captioned illustrations beside the note. Write `![Alt text](./panel.png "Caption")` in its own paragraph, or use `./panel.png#thumbnail` for an expandable image. The build reads the image dimensions and bundles the file.

## Checks

Run `npm run check` for TypeScript and `node tests/content.mjs` for publication fixtures. After building the demos, `SHOWCASE_DEV=1 npm test -- tests/release.spec.ts` exercises Vite dev. Run `npm test` after a full build to check the static site in Chromium and WebKit.

With the preview running, use `node tools/measure.mjs` for startup and `node tools/measure-motion.mjs` for chapter transitions. Both use Playwright Chromium and WebKit. If the preview uses a different port, set `SHOWCASE_PORT` to match.
