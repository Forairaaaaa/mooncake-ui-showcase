# First implementation review

## Reproduction

The [project README](../../../README.md) lists the local build and preview commands. The [workflow](../../../.github/workflows/pages.yml) lists the release checks. Tested on macOS with Node 26.14.0, npm 11.21.3, CMake 4.3.4 and the checkout-local Emscripten 4.0.23. A separate temporary project fetched the pinned repositories and SDK with no sibling checkouts. Both directories ran the release and test sequence. The local previews served the project path only.

| Check | Result |
| --- | --- |
| Astro check and production build | Zero diagnostics from Astro check. Both WASM targets staged, HTML and links validated. |
| Native CTest and Node WASM smoke | Passed. Fixed-step rules, repeated redraws with no operator new calls, reference pixels, null handle, frame size and ten create/destroy cycles. |
| Content and staging | Passed. Real MDX builds covered a hidden draft, a longer right-hand case, rejected metadata and missing descriptions. A missing binary, missing notice or wrong base failed the staging check. |
| Playwright | 24 tests each on Chromium and WebKit. Includes keyboard, pointer and touch input, interruption, recovery, navigation history, no-script reading and reduced motion. |
| OpenSpec | The active change passed strict validation. |

No Showcase C++ compiler warnings were observed. npm reported an unapproved optional fsevents install script. Node also reported a conflicting NO_COLOR setting in the test runner. Neither affected the test results.

## Local startup measurements

Run `node tools/measure.mjs` with the production preview at port 4321. Each figure is a median of five new browser contexts at 1920 × 1080 on loopback. First contentful paint is a proxy for first visible text. Runtime readiness is recorded when the front board pixels are copied or the standalone device reports a painted frame. Network figures come from resource timing, sampled 300 ms after fonts and the runtime are ready. Browser lazy image behavior can change the total. These local numbers do not predict hosted network performance.

| Browser and entry | First contentful paint | Runtime ready | Transferred bytes | Encoded WASM bytes |
| --- | ---: | ---: | ---: | ---: |
| Chromium cover | 16 ms | 30 ms | 129,339 | 49,423 |
| WebKit cover | 22 ms | 38 ms | 150,802 | 49,473 |
| Chromium Tab5 | 16 ms | 83 ms | 999,235 | 527,785 |
| WebKit Tab5 | 20 ms | 93 ms | 658,832 | 528,203 |

Raw binaries were 112,014 bytes for the games and 3,055,500 bytes for Tab5. Tab5 loads independently, with a 953,414 byte recording requested only inside its music experience. The cover avoids downloading the two article figures at startup.

## Visual and input review

- At 1920 × 1080 the cover lines start at y=185 and y=416. The 360 px deck centers on (503,715). The count centers on (1856,1038). Reviewed both card positions, the initial disc, the intermediate reveal, reversal and the settled device. The rest of the article now waits for its heading and intro during the reveal.
- The Figma device placeholder is filled with the real 128:80 shell and a 16:9 LCD. The page count reflects two published chapters. Future circle, watch and portrait compositions were checked as layout fixtures. They are absent from the public menu.
- Tested 1920 × 1080, 1366 × 768, 360 × 800 and 844 × 390, including 200% text sizing and long links. Compact screens stack the device before the article. The illustrated copy uses two local screenshots and a rich intro that enters as a group.
- Tested a mouse drag, loss of capture, a quick throw, keyboard play, emulated touch, wheel reversals and decaying scroll deltas. Physical trackpad tuning remains open. On hardware, start a two-finger scroll over the note, coast to its top, lift, then swipe again to return to the cover. Check a quick reversal and confirm a single gesture never skips a chapter.
- The workflow is manual. No deployment, repository settings change or library changes were made. Confirm upstream artwork and audio provenance before public release. The pinned Tab5 tree has no separate recording credit for `canon_in_d.mp3`.
