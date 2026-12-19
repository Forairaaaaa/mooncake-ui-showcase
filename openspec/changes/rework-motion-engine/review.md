# Motion review

## Response to wheel input

The previous wheel handler wrote styles on every event and waited for 160 ms of silence before settling. The new controller follows the input on GSAP ticks. A complete turn immediately starts a short glide. Further deltas in the same burst stay with that gesture, so the visible destination can accept input while the trackpad is still coasting.

Numbers below compare the original Showcase preview → the new build, in milliseconds except counts. Each row is one automatic replay in a fresh browser context on the same local production host. Run `node tools/measure-motion.mjs` with `npm run preview` on port 4321. The viewport is 1920 × 1080 at 2×. The step sends 100 CSS pixels. The quick trace sends five large deltas. Inertia appends a decaying tail for 33 events total, one per observed frame.

First update measures a nonzero reveal style after dispatch. Next update gap shows the pause that visitors could feel after a wheel notch. Interactive measures time from dispatch to the new address and removal of the chapter input lock. Full input to interactive starts when cumulative distance reaches 80% of viewport height. Device ready is the upstream paint signal measured from the first wheel event. The new code schedules the first change on the display clock, so its first style write can land later even as the following gap shrinks.

| Browser | Input | First update | Next update gap | Interactive | Full input to interactive | Device ready | Count mutations |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| chromium | step | 6 → 17.4 | 160.6 → 16.2 | 825.1 → 509 | – | 905.1 → 587.7 | 44 → 2 |
| chromium | quick | 3.8 → 17.3 | 13.3 → 15.9 | 231.4 → 202.3 | 163.9 → 136.1 | 305 → 270.4 | 8 → 2 |
| chromium | inertia | 3.4 → 16.1 | 13.8 → 17 | 700.4 → 201.9 | 633.3 → 134.9 | 787.9 → 269.8 | 36 → 2 |
| webkit | step | 6 → 23 | 159 → 25 | 821 → 504 | – | 901 → 583 | 44 → 2 |
| webkit | quick | 4 → 18 | 21 → 16 | 239 → 203 | 165 → 135 | 311 → 273 | 8 → 2 |
| webkit | inertia | 5 → 17 | 14 → 16 | 701 → 203 | 630 → 136 | 772 → 270 | 36 → 2 |

## Observed browser frame intervals

| Browser | Input | Median | p95 | Worst | Long frames |
| --- | --- | ---: | ---: | ---: | ---: |
| chromium | step | 16.7 → 16.7 | 16.8 → 16.8 | 16.8 → 16.8 | 0 → 0 |
| chromium | quick | 16.7 → 16.7 | 16.7 → 16.7 | 16.7 → 16.7 | 0 → 0 |
| chromium | inertia | 16.7 → 16.7 | 16.7 → 16.8 | 16.8 → 16.8 | 0 → 0 |
| webkit | step | 17 → 17 | 18 → 24 | 35 → 26 | 1 → 1 |
| webkit | quick | 17 → 17 | 18 → 17 | 18 → 17 | 0 → 0 |
| webkit | inertia | 17 → 17 | 18 → 17 | 22 → 17 | 0 → 0 |

Long frames exceed 1.5 times the median interval in that sample. The local WebKit notch still has one long interval, and its p95 rose from 18 to 24 ms. Browser callbacks and DOM mutation timestamps cannot establish physical display latency. Real hardware and other loads can produce different results.

## Cost and behavior

The raw client bundle grew from 12,720 to 86,611 bytes. Five fresh contexts per browser with `node tools/measure.mjs` gave the following median cover results.

| Engine | Total transfer in bytes | First contentful paint | Board ready |
| --- | ---: | ---: | ---: |
| Chromium | 129,339 → 157,103 | 16 → 16 ms | 30 → 31 ms |
| WebKit | 150,802 → 178,584 | 22 → 27 ms | 38 → 34 ms |

GSAP 3.15.1 is pinned in the website lockfile. Its package header and version are checked in the release artifact. No game code, Tab5 source or MooncakeUI library changes were needed. Adjust [scene transitions](../../../src/client/motion.ts), [idle motion](../../../src/client/idle.ts) and [gesture timing](../../../src/client/travel.ts) independently.

## Verification

Inspected the two cover positions, small disc, expanding arc, staggered intro, reversal, live Tab5, article end and phone layout. The menu stays clear of the transition and the device loading label stays hidden until entry. The browser suite covers cancellation, hover settling, hidden tabs, touch controls, direction keys, keyboard traversal, retry, history and reading. The deterministic progression tests replay equivalent sequences with 60 and 120 Hz time steps. A physical trackpad and 120 Hz display were unavailable for direct assessment.

The final production build, Astro check, native CTest, WASM smoke test, MDX and staging fixtures, 62 browser tests and both strict OpenSpec validations passed. The tooling emitted npm's optional fsevents install-script warning and the Playwright process reported conflicting terminal color flags. The project compiled without warnings. No upload, deployment, archive or repository settings change was performed.
