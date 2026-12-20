# Motion review

## Reproduction

Run `node tools/measure-motion.mjs` against the [local preview](../../../README.md) with Playwright Chromium and WebKit. The probe waits for cover autoplay and font readiness. Each replay uses a fresh context at 1920 × 1080 with a device scale factor of 2.

The step sends 100 CSS pixels. The quick turn sends five large deltas. The inertia trace extends those five to 33 events with a decaying tail. The probe dispatches one event per observed frame.

## Local measurements

Times are milliseconds. First change measures the first nonzero chapter clip after dispatch. First gap measures the time to the next distinct clip. Usable means the URL has changed and the turn has released input. After full input measures from reaching 80% of viewport height to usability. Device paint measures from dispatch to the Tab5 ready signal. Frame gaps above 1.5 times the median count as long frames.

### Continuous scrolling

The production preview on port 4334 held the 100 px step at a partial reveal in both engines. The count and URL stayed on the cover. The quick and inertia replays each advanced the count once. The two worst-gap columns separate intervals fully before and after the chapter became usable.

| Engine | Input | First change | First gap | Usable | After full input | Device paint | Median gap | p95 | Worst before | Worst after | Long frames |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium | step | 40.2 | 1.7 | — | — | — | 16.7 | 16.8 | 16.8 | — | 0 |
| Chromium | quick | 36.3 | 1.6 | 822.1 | 754.6 | 1082 | 16.7 | 33.4 | 66.7 | 16.7 | 5 |
| Chromium | inertia | 37.9 | 1.9 | 414.1 | 347.5 | 590.8 | 16.7 | 66.6 | 49.9 | 683.3 | 7 |
| WebKit | step | 74 | 117 | — | — | — | 17 | 17 | 150 | — | 1 |
| WebKit | quick | 46 | 90 | 889 | 723 | 1118 | 17 | 71 | 118 | 71 | 3 |
| WebKit | inertia | 51 | 94 | 508 | 341 | 714 | 17 | 99 | 129 | 94 | 5 |

With two 150 ms filters, input stays on the timeline until the visible chapter arrives. The former 220 ms target after full input is exceeded in both engines. WebKit also exceeded the first-gap target. The Chromium inertia trace included a long frame after navigation unlocked. The probe measures the remaining input and device initialization together. It cannot isolate the cause of that frame.

### Earlier automatic turns at `f30e9d4`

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
