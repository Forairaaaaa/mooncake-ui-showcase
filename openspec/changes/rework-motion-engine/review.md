# Motion review

## Reproduction

Run `node tools/measure-motion.mjs` against the [local preview](../../../README.md) with Playwright Chromium and WebKit. This run used `SHOWCASE_PORT=4322` and the client from `f30e9d4`. The probe waits for cover autoplay and font readiness. Each replay uses a fresh context at 1920 × 1080 with a device scale factor of 2.

The step sends 100 CSS pixels. The quick turn sends five large deltas. The inertia trace extends those five to 33 events with a decaying tail. The probe dispatches one event per observed frame.

## Local measurements

Times are milliseconds. First change measures the first nonzero chapter clip after dispatch. First gap measures the time to the next distinct clip. Usable means the URL has changed and the turn has released input. After full input measures from reaching 80% of viewport height to usability. Device paint measures from dispatch to the Tab5 ready signal. Frame gaps above 1.5 times the median count as long frames.

| Engine | Input | First change | First gap | Usable | After full input | Device paint | Median gap | p95 | Worst | Long frames |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium | step | 16.4 | 16.8 | 503 | — | 601.8 | 16.7 | 16.7 | 16.8 | 0 |
| Chromium | quick | 16.4 | 16.5 | 201 | 134.2 | 268.1 | 16.7 | 16.8 | 16.8 | 0 |
| Chromium | inertia | 16.6 | 16.6 | 201.3 | 134.8 | 267.4 | 16.7 | 33.4 | 183.3 | 3 |
| WebKit | step | 58 | 6 | 521 | — | 623 | 17 | 28 | 72 | 2 |
| WebKit | quick | 44 | 5 | 220 | 138 | 308 | 17 | 57 | 57 | 2 |
| WebKit | inertia | 42 | 8 | 220 | 137 | 305 | 25 | 44 | 50 | 2 |

Each replay updated the count once. Both inertia replays reached a usable chapter within 140 ms of full input. The original pre-GSAP measurements in the repository recorded 633.3 ms in Chromium and 630 ms in WebKit on that trace. These are separate local runs and machine load can affect timing.

The WebKit step took 58 ms to show the first clip change, above the 50 ms local target. Chromium recorded a 183.3 ms worst interval during the inertia sample. The probe includes device startup and the remaining wheel tail in its frame samples. A single run cannot attribute an interval to a particular operation or establish physical display latency.

## Functional checks

- The [motion suite](../../../tests/motion.spec.ts) checks continuous movement between wheel events, a single circular chapter clip, consumption of momentum after arrival, hidden documents and reduced motion. The title, article, cards and device keep their layout under the moving clip.
- The [deck suite](../../../tests/deck.spec.ts) checks the shared canvas, fresh rounds, takeover during a switch, the combined guide and inactivity. A cancelled page turn keeps the round. A completed return to the cover starts autoplay on the selected card.
- The [timing tests](../../../tests/travel.spec.ts) replay matched 60 Hz and 120 Hz time steps. Hardware trackpad feel remains open. See the [showcase review](../add-interactive-showcase/review.md) for startup measurements and release verification.
