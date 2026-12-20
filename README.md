# MooncakeUI Showcase

Play Stack and Trail on the cover, then explore how [MooncakeUI](https://github.com/Forairaaaaa/mooncake-ui) handles touch in the live Tab5 demo.

Tap the centre of the front card to take over without steering. Steer with WASD, the arrow keys or a tap near an edge. Drag sideways, tap the exposed rear edge or press Enter on the focused card to start the other game. Use the chapter menu or Page Down to open Tab5.

```sh
npm ci
npm run build
npm run preview
```

[Local preview](http://127.0.0.1:4321/mooncake-ui-showcase/)

With the preview running, use `node tools/measure.mjs` for startup and `node tools/measure-motion.mjs` for chapter transitions. Both use Playwright Chromium and WebKit. If the preview uses a different port, set `SHOWCASE_PORT` to match.
