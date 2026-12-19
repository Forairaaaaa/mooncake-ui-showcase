# Tasks

## 1. Static shell and publishing model

- [x] 1.1 Set up the locked Astro, MDX and TypeScript project with a preview under `/mooncake-ui-showcase/`, browser tests and ignored build directories. Verify a clean `npm ci`, `npm run check` and static shell build using only the documented README commands.
- [x] 1.2 Define the story schema, stable ordering, demo registry and Figure component from design §2. Add build fixtures that accept left and right placements and reject duplicate orders, duplicate or reserved slugs, unknown demos and undescribed images with file-specific errors.
- [x] 1.3 Render semantic cover, navigation and article markup before enhancement. Verify a no-script browser can follow anchored links in order, read a long fixture, select text and reach its external demo link. Document how to add an unpublished story.

## 2. Cover and editorial layout

- [x] 2.1 Stage local fonts and their notices. Compare the loaded cover at 1920 × 1080 against index1 and index2 for offset baselines, whitespace, card area, masthead and page count. Check fallback fonts cannot obscure controls.
- [x] 2.2 Build both story orientations with responsive device slots and reserved figures. Verify the Tab5, circle, watch and portrait compositions using test-only fixtures at 1920 × 1080 and 1366 × 768 with no accidental overlap.
- [x] 2.3 Implement compact and zoomed flow. Add layout assertions at 360 × 800, 844 × 390 and 200% zoom with long links and delayed or broken figures. Check that all controls and the last paragraph can be reached without horizontal scrolling.

## 3. Chapter transitions and reading

- [x] 3.1 Implement one committed chapter, ordered fragment links, active focus and saved reading offsets. Test direct entry, unknown fragments, previous/next, home, keyboard focus, Back/Forward and adding a third fixture without hardcoded counts.
- [x] 3.2 Implement the gesture ownership table and wheel burst handling from design §3. Replay short, continuous, reversed and inertial gestures over short and overflowing notes. Verify an edge needs a fresh gesture and the outer limits do not wrap.
- [x] 3.3 Implement the count-centered circular reveal and progress-based heading and intro masks. Capture start, both Figma transition states, reversal and final coverage after resize. Assert a cancelled transition leaves the URL unchanged and only one section interactive.
- [x] 3.4 Add reduced-motion, font-change and interrupted-navigation handling. Test switching motion preference mid-reveal, quick backtracking and late font loading. Verify the settled note is fully visible and accessible text is unique. Document navigation keys and article edge behavior.

## 4. MooncakeUI card games

- [x] 4.1 Pin the MooncakeUI checkout and local SDK in the build tooling. Configure C++20 native tests and the small Emscripten target from design §4. Verify zero-warning compilation of Showcase sources with exceptions and RTTI disabled and no global SDK dependency.
- [x] 4.2 Implement Trail and fixed-step input. Run native CTest cases for first turn, queued turns, reversal, boundary and self collisions, vacating tail, pickup growth, full-board win and deterministic restart.
- [x] 4.3 Implement Stack with separate state and fixed-step gravity. Verify seeded previews, legal and blocked rotations, soft drop, locking, simultaneous line clears, scoring, failed spawn and restart in CTest.
- [x] 4.4 Render both games through MooncakeUI L1 and expose the private instance adapter. Check native reference frames, framebuffer size, zero redraw allocation after initialization, invalid handles, failure cleanup and repeated create/destroy in a WASM smoke test.
- [x] 4.5 Load the game module on cover activation. Assert real rendered pixels change after legal actions, hidden boards remain frozen and blocked or delayed module requests permit retry without duplicate clocks.
- [x] 4.6 Build floating cards, capture, cancellation, release and depth switching. Compare both resting poses to the draft, then exercise a slow short pull, fast fling, lost capture, vertical scroll, touch switch and keyboard switch. Assert one swap at most and unchanged chapter history.
- [x] 4.7 Map all eight keys and equivalent touch controls. Test first-key play, focus escape, repeat, composition, modifiers, blur, hidden tabs, drag, exit, resume and independent restarts. Compare scores and boards after equivalent input traces. Document gameplay and visible help.

## 5. Live Tab5 and the first article

- [x] 5.1 Fetch the pinned Tab5 dependencies and build standalone Tab5 with the commands in design §6. Verify the staged HTML, loader, WASM and audio assets are present, record revisions and check applicable notices for every distributed asset.
- [x] 5.2 Fit the isolated touchscreen in the floating device shell. Test the same panel at desktop and mobile scales, hover settling, direct touch, off-device release and keyboard traversal past the frame. Confirm the matching panel opens without moving the story.
- [x] 5.3 Handle first paint, failure, timeout, retry and disposal. Exercise blocked WASM, exit during load and repeated re-entry. Verify no stale frame, sound, input capture or active off-page animation remains.
- [x] 5.4 Author the illustrated Tab5 note using a reproducible live interaction, local captures, captions and source links. Verify the described steps against the embedded device, review the written claims and image attribution, and check the production order contains only cover and Tab5.
- [x] 5.5 Document device integration and content authoring. Verify the instructions with a draft fixture that changes orientation, theme and article length without altering the public chapter count.

## 6. Delivery and end-to-end acceptance

- [x] 6.1 Add a staged-site checker and a manual Pages workflow with separate validation and deployment jobs. Test a missing binary, incorrect base URL and missing notice. Each must fail before deployment. Document the preview, release prerequisites and rollback.
- [x] 6.2 Run an uncached release build with no sibling repositories. Serve only the project path. Verify both games, direct Tab5 reload, script-disabled reading, runtime isolation, asset paths and retry in Chromium and WebKit. Record transfer sizes and time to first text and playable frame.
- [ ] 6.3 Review the cover → Tab5 → cover journey with mouse, trackpad, keyboard, touch and reduced motion. Capture the reference desktop states, narrow layouts and intermediate reveals. Confirm articles scroll to their end, boards resume correctly and no draft, SDK, checkout or generated binary is tracked.
- [x] 6.4 Run `openspec validate add-interactive-showcase --strict` and the complete documented native, build and browser checks. Attach the results and any remaining visual differences to the review without deploying or changing repository settings.
