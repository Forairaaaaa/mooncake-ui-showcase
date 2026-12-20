# Showcase review

## Verification

The local build used the client and games from `f30e9d4` on macOS with Node 26.14.0, npm 11.21.3 and checkout-local Emscripten 4.0.23. A fresh clone fetched the sources pinned in [upstreams.json](../../../tools/upstreams.json). The [README](../../../README.md) gives the preview commands and the [workflow](../../../.github/workflows/pages.yml) lists the release checks.

| Check | Result |
| --- | --- |
| `npm ci`, `npm run check`, `npm run build` | Passed. Astro reported zero errors, warnings or hints. The site checker verified both binaries, notices and project paths. |
| `npm run test:native` | CTest passed, including seeded rules, autoplay, reference pixels and redraw allocation checks. |
| `node tests/wasm.mjs` | Passed for both game modes, including opening frames, scoring feedback, invalid handles and seeded restarts. |
| `node tests/staging.mjs` and `node tests/content.mjs` | Passed. The fixtures exercise missing notices and binaries, incorrect base paths, unpublished drafts, invalid metadata, title overrides and optional figures. |
| `npm test` | All 110 tests passed across Chromium and WebKit. |
| `openspec validate --all --strict` | Both active changes passed. |

## Interaction and layout

- Stack opens in front. The same canvas moves to the incoming card and starts a fresh automatic round. Tests cover takeover before and after crossing, centre taps, directional input, hint timing, collisions and inactivity.
- A single circular clip reveals the whole chapter. The count is passive. Selecting a menu link, returning home and traversing history preserve the masthead layout and browser title. Cancelling a turn preserves play. Completing a trip back to the cover starts a fresh round on the selected card.
- Tab5 demonstrates the interaction on the live LCD. The release test verifies that the note contains no inline figures. Browser tests open a panel with mouse, emulated touch and the software fallback. They also cover retry, timeout, off-device release and leaving during startup.
- Reviewed Chromium cover and Tab5 captures at 1366 × 768 and 360 × 800. The desktop tablet sits beside the article and the phone layout places it above the text. Layout tests also check 1920 × 1080, 844 × 390, 200% text, long links, late fonts and the last article link.

## Local startup measurements

Run `node tools/measure.mjs` against the production preview. This run used `SHOWCASE_PORT=4322`. Each value is the median of five fresh contexts at 1920 × 1080 on loopback. The cover reports readiness when it enters autoplay. Tab5 reports readiness after the host completes its first frame. A readiness signal can precede the browser’s first contentful paint. Transfer totals use resource timing 300 ms after fonts and runtime readiness.

| Browser and entry | First contentful paint | Runtime ready | Transferred bytes | Encoded WASM bytes |
| --- | ---: | ---: | ---: | ---: |
| Chromium cover | 36 ms | 28 ms | 204,323 | 49,116 |
| WebKit cover | 23 ms | 52 ms | 269,272 | 49,153 |
| Chromium Tab5 | 44 ms | 120 ms | 713,187 | 545,862 |
| WebKit Tab5 | 42 ms | 133 ms | 778,548 | 546,293 |

Raw binaries measured 111,832 bytes for the games and 3,105,386 bytes for Tab5. The [motion review](../rework-motion-engine/review.md) records the wheel replays separately.

## Open checks

- [Task 6.3](tasks.md) needs a physical trackpad. Scroll to the top of the note, let inertia finish, lift and swipe again. Confirm the second gesture returns to the cover, the selected game opens in autoplay and a quick reversal can cancel a turn.
- Before publishing, confirm upstream artwork and audio provenance. The pinned Tab5 tree has no separate recording credit for `canon_in_d.mp3`. No deployment or repository settings change was performed.
