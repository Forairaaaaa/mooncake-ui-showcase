# Tasks

## 1. Static shell and publishing model

- [x] 1.1 Set up the locked Astro, MDX and TypeScript project, preview under `/mooncake-ui-showcase/`, browser tests and ignored build directories. Verify `npm ci`, `npm run check` and a production build.
- [x] 1.2 Define the story schema, stable ordering, demo registry and Figure component from design §2. Add build fixtures that accept left and right placements and reject duplicate orders, duplicate or reserved slugs, unknown demos and undescribed images with file-specific errors.
- [x] 1.3 Render the cover, menu and article in document order. Check navigation, article text and the upstream link with JavaScript disabled. Document how to try an unpublished story.

## 2. Cover and editorial layout

- [x] 2.1 Stage local fonts and their notices. Compare the loaded cover at 1920 × 1080 against index1 and index2 for offset baselines, whitespace, card area, masthead and page count. Check fallback fonts cannot obscure controls.
- [x] 2.2 Build both story orientations with responsive device slots and reserved figures. Verify the Tab5, circle, watch and portrait compositions using test-only fixtures at 1920 × 1080 and 1366 × 768 with no accidental overlap.
- [x] 2.3 Check compact flow at 360 × 800 and 844 × 390 with 200% text, long links and delayed fonts. Verify the final link is reachable, the title responds to measured width and the page stays within the viewport.

## 3. Chapter transitions and reading

- [x] 3.1 Implement ordered menu links, a passive count, chapter focus and saved reading offsets. Test direct entry, unknown fragments, Page Up/Down, home, Back/Forward and a third chapter fixture. Keep the masthead and browser title stable.
- [x] 3.2 Implement the gesture ownership table and wheel burst handling from design §3. Replay short, continuous, reversed and inertial gestures over short and overflowing notes. Verify an edge needs a fresh gesture and the outer limits do not wrap.
- [x] 3.3 Clip the whole higher-index chapter around the count. Test reversal and resizing. Keep text and device layout fixed during the reveal. Assert cancellation leaves history unchanged and only one section interactive.
- [x] 3.4 Add reduced-motion, font-change and interrupted-navigation handling. Test switching motion preference mid-reveal, quick backtracking and late font loading. Verify the settled note is fully visible and accessible text is unique. Document navigation keys and article edge behavior.

## 4. MooncakeUI card games

- [x] 4.1 Pin the MooncakeUI checkout and local SDK in the build tooling. Configure C++20 native tests and the small Emscripten target from design §4. Verify zero-warning compilation of Showcase sources with exceptions and RTTI disabled and no global SDK dependency.
- [x] 4.2 Implement Trail and fixed-step input. Run native CTest cases for first turn, queued turns, reversal, boundary and self collisions, vacating tail, pickup growth, full-board win and deterministic restart.
- [x] 4.3 Implement Stack with separate state and fixed-step gravity. Verify seeded previews, legal and blocked rotations, soft drop, locking, simultaneous line clears, scoring, failed spawn and restart in CTest.
- [x] 4.4 Render both games with MooncakeUI L1 on a reusable 32-bit surface. Test reference pixels, allocation-free redraws, frame length, invalid handles, seeded openings, scoring effects and cleanup.
- [x] 4.5 Start Stack on the shared canvas, advance Stack and Trail once per second in autoplay and keep the ball moving continuously in Bricks and start a fresh seeded round on each swap and cover return. Verify off-cover suspension, retry and abandoned loads.
- [x] 4.6 Test card hover, both drag axes, short pulls, fast flings, lost capture, rear-edge taps and keyboard selection. Verify one swap at most, unchanged chapter history and takeover taps before and after the cards cross.
- [x] 4.7 Test WASD, arrows, centre and edge taps, takeover hints and the eight-second fade after the first direction. Check held input, focus loss, hidden tabs, modifiers, automatic restarts, the inactivity deadline and reduced motion.

## 5. Live Tab5 and the first article

- [x] 5.1 Build the pinned Tab5 site target and stage the local LCD host, upstream screen adapter, JS, WASM and audio. Record source revisions and check the included notices.
- [x] 5.2 Fit the 16:9 LCD inside the 128:80 shell. Test WebGL2 and software fallback, desktop and mobile input, hover settling, off-device release and focus traversal. Confirm a tap opens the matching panel without scrolling the story.
- [x] 5.3 Handle first paint, failure, timeout, retry and disposal. Exercise blocked WASM, exit during load and repeated re-entry. Verify no stale frame, sound, input capture or active off-page animation remains.
- [x] 5.4 Use the live Tab5 screen to illustrate the RTC Setting and GPIO TEST note. Include source links and verify the released article has no inline screenshots. Exercise optional thumbnail and full-width figures in fixtures.
- [x] 5.5 Document device integration and content authoring. Verify the instructions with a draft fixture that changes orientation, theme and article length without altering the public chapter count.

## 6. Delivery and end-to-end acceptance

- [x] 6.1 Add a staged-site checker and a manual Pages workflow with separate validation and deployment jobs. Test a missing binary, incorrect base URL and missing notice. Each must fail before deployment. Document the preview, release prerequisites and rollback.
- [x] 6.2 Build from a fresh checkout and serve the project path. Verify both games, direct Tab5 reload, script-disabled reading, runtime isolation, asset paths and retry in Chromium and WebKit. Record transfer sizes, first contentful paint and runtime readiness.
- [ ] 6.3 Review the cover → Tab5 → cover journey on a physical trackpad, including a reversal and a fresh gesture at the article edge. Compare with the mouse, keyboard, emulated touch and reduced-motion checks. Confirm a completed return starts a fresh automatic round on the selected card.
- [x] 6.4 Run `openspec validate add-interactive-showcase --strict` and the complete documented native, build and browser checks. Attach the results and any remaining visual differences to the review without deploying or changing repository settings.
