# Design

## Context

[Proposal and scope](proposal.md) · [Chapters](specs/chapter-navigation/spec.md) · [Deck](specs/playable-deck/spec.md) · [Stories](specs/case-studies/spec.md) · [Release](specs/static-release/spec.md)

The Showcase is an independent static site. The [MooncakeUI workbench](https://forairaaaaa.github.io/mooncake-ui/) and [Tab5 web host](https://github.com/m5stack/M5Tab5-UserDemo/tree/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/web) remain separate projects. The behaviour below follows the shipped client and its browser tests. The [design draft](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-634) supplies layout references.

## Goals / Non-Goals

- Let visitors play on the cover, try the interaction described in a story and read at desktop, phone and zoomed sizes.
- Keep each input with one owner and load each runtime only where needed. Preserve readable HTML and navigation if either runtime fails.
- Keep the game host, device integration and stories local to this site. Upstream libraries, the workbench, the public C++ API and cross-session saves are outside the scope.

## Decisions

### 1. Compose the cover and stories

All three cover cards share a single address. At 1920 × 1080, the 245 px front card centres near (589,690) below the first display line. The count centres near (1856,1038). A bounded 25:12 composition scales the offset lines together. Between them, the opening phrase from the MooncakeUI README appears on a clear line. Two bands of overlapping excerpts frame it. Screen readers skip the decorative copies. Narrow portrait screens centre the phrase and place the deck below the title.

On the cover, the MooncakeUI wordmark opens the library repository and the GitHub icon at the top right opens the showcase repository. Both open in a new tab. During a turn or on any other page, the wordmark returns to the cover in the same tab. The chapter menu uses the widest label to reserve space, opens under that label and uses the active chapter’s paper colour. Its thin border darkens light paper and lightens dark paper. The count ignores pointer events. The wordmark and chapter toggle dim on hover. The GitHub icon belongs to the cover so the circular wipe covers and reveals it as the page turns. It aligns with the count and darkens on hover or keyboard focus. The open menu keeps its red hover, focus and current chapter labels.

The [Tab5 story](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-635) uses ice blue paper, a tinted display title and a high-contrast article heading. In the two-column layout the note takes 43.45% of the spread and the column gap takes 6.25%. At 1920 × 1080 the lower gradient starts just below “on the glass.” and extends 64 px into the following paragraph. The rest of the note and both links scroll fully into view. The display title and article share a scroll position and keep their original colours. Long notes scroll natively. The slim scroll indicator beside the note takes its colour from the display title. The text fades into a fine grain below the masthead and a smooth gradient above the page count. The device cases cast their shadows at two thirds of the original opacity. The cover keeps its own shadow settings. The device stays in view beside the note on desktop and scrolls with it on narrow screens. Short landscape screens keep the columns where they fit. The [layout tests](../../../tests/layout.spec.ts) exercise other device shapes as unpublished fixtures.

Self-host Cormorant Garamond for display type, Lora for the article and Libre Baskerville for the page count. Select the entry section, paper, menu label, count and saved offset before the deferred client runs. Reserve space for the card or tablet during font loading. Reveal type when fonts settle, with a system-font fallback after 1.2 seconds.

### 2. Publish a single static document

The [Vite build](../../../src/site/showcase.tsx) renders the cover and published Markdown entries as linked sections in document order. The bare project path and `#cover` open the cover. The first case is `#tab5`. The [catalog](../../../src/catalog.ts) filters drafts, checks published identifiers, then sorts entries by order. The menu and count use that same list.

| Entry fields | Use |
| --- | --- |
| `slug`, `order`, `draft` | Unique lowercase kebab slug excluding `cover`, unique positive integer order and explicit draft flag |
| `title`, `heading`, `description`, `lang` | Display title, accessible article heading, metadata and language |
| `titleAlign`, `titleScale` | Auto, left or right alignment and a scale from 0.5 to 1.5. Auto aligns wide words and titles on right-device stories to the left. |
| `theme`, `side`, `demo` | Registered colour pair, left or right device placement and the registered demo key |
| Markdown body | Selectable prose, links and optional captioned figures |

To try a draft, copy [the Tab5 entry](../../../src/stories/tab5/index.md) to a separate story folder, set `draft: true` and choose a new slug and order. Use the registered `tab5` demo for layout experiments. The [content fixtures](../../../tests/content.mjs) build an alternate theme, orientation and title treatment outside the live collection.

The live LCD illustrates the Tab5 note. The text invites the reader to open RTC Setting, close it and try GPIO TEST while the panel moves. It links to the mapping geometry and web host. Optional [figures](../../../src/site/stories.tsx) use local images with alt text and a caption. The build reads dimensions from the source file. A thumbnail expands independently. Full-width figures and text remain readable without scripting.

### 3. Route gestures and reveal the whole chapter

| Input | Owner and release |
| --- | --- |
| Chapter menu | Follow the selected fragment, including Cover. Escape closes the menu and restores focus to its label. |
| Page Up or Page Down | Scroll a focused article while it has room in that direction. Otherwise navigate to the next or previous chapter. |
| Card mouse drag | Capture on press. A movement of at least 5 CSS px starts a two-axis drag. A shorter release is a tap. |
| Eligible directions on the cover | Hand control to the front game. Leave menus, unrelated controls, composing text and browser shortcuts alone. |
| Game cards and device screens | A vertical swipe or wheel controls the chapter, including inside the Tab5 iframe. A tap activates the control on release. Mouse drags keep their original target. |
| Article wheel or touch | Preserve native reading through the end of each gesture. A fresh outward gesture at an edge or any vertical gesture on a note that fits controls the page. |
| Vertical wheel or touch outside claimed surfaces | Move through the chapters continuously. Pause or reverse at any point. Escape restores the last full chapter. |

[Gestures](../../../src/client/navigation/gestures.ts) normalizes wheel units and groups events across gaps under 160 ms. [Travel](../../../src/client/navigation/travel.ts) tracks signed movement across chapters. One reveal spans 0.8 viewport heights on a wheel or 0.6 on touch. An equally long interval of fully visible paper absorbs momentum before another reveal. A fresh gesture on a full chapter can move immediately in either direction. A cancelled touch restores its starting progress. A keyboard or menu action drives the paper for up to 570 ms. Reduced motion uses discrete steps.

[Motion](../../../src/client/motion/transition.ts) clips the higher-index chapter as a single surface. The radius reaches 50 px at 12% progress, then grows to the farthest viewport corner plus 2 px. The underlying spread moves slightly towards the upper left as the radius grows. When the last fifth of the radius begins, the upper chapter’s [panel](../../../src/client/motion/panel.ts) rises and grows into view, then settles gently from just above its resting position. The title, note and device move together on separate layers to keep the reading gradients behind the device. The device tilts over the display title and keeps floating. Scrolling back shrinks the same mask, restores the underlying spread and changes the spring target when it crosses the threshold. Resizing remeasures the mask and panel at their respective positions. The [motion design](../rework-motion-engine/design.md) describes scheduling and interruptions.

[Chapters](../../../src/client/navigation/chapters.ts) saves the departing scroll position, pushes one fragment on a completed user turn and restores the saved offset on history traversal. A reverted turn or card switch leaves history alone. Unknown fragments resolve to the cover. The browser title stays “MooncakeUI showcase”. The settled chapter receives focus and a position announcement. Reduced motion skips the reveal and idle effects. An interrupted turn leaves a single usable chapter.

### 4. Share one game surface

The front game owns a single 360 × 360 canvas, a score element and one takeover hint. The canvas and score scale together. The cover opens with Stack in front. Thin grey outlines separate the white cards. The games use the title's charcoal ink and Stack's red accent. The playfield takes up 73.5% of the card width, leaving the bottom quarter for a directional pad and two buttons. A shallow recess between the controls reveals the straight edge of the card behind it.

The Arcade chapter opens with Bricks in front of Stack and Trail. The title and paper pick up the red of the ball. All three cards use the chapter paper with the cover’s charcoal ink, red accents and grain. The bottom edge stays straight and the controls appear only on the cover. The playfield sits 3.125% inside all four edges. The three cards form a centred stack. Their thin outlines and staggered edges show the depth without a drop shadow. Each deck keeps its own selection while sharing the same WASM module. [Card motion](../../../src/client/motion/card-motion.ts) moves the game and any controls to the incoming card at the depth change. Each card keeps its paper colour and takes the slant of its current position. They drift independently and tilt together toward a hovering mouse.

**Selection.** Tap the exposed rear edge, press Enter on the focused card or pull sideways. Horizontal travel must exceed 80% of vertical travel. A qualifying pull switches cards at 28% of the width, or at 12% with an outward release speed over 550 px/s. Otherwise the card springs back. The last tap before crossing is held for the incoming game. After crossing, a tap works immediately during the return spring. Reduced motion resolves releases immediately.

**Control.** [Deck](../../../src/client/runtime/deck.ts) starts a fresh seeded round on initial load, each swap and cover re-entry. Stack and Trail autoplay once per second. Bricks keeps the same ball speed during autoplay and manual play. A tap in the central 30% square takes over without steering. Other taps use the dominant axis in Stack and Trail. Bricks responds to the left and right sides. The first eligible input ends the opening. Arrow keys and WASD share the direction map. Enter switches games on the focused card. Escape releases focus. Blur clears held input while manual mode continues.

**Feedback.** With motion enabled, “Over to You!” sits above the combined key guide. The first direction starts an eight-second delay and both fade together over 250 ms. Later input can highlight keys during that interval. Scoring produces a short directional burst. An ended round flashes twice and starts again in the same mode. Reduced motion skips these effects. A minute of inactivity with no held key starts a new automatic round. A round ending by itself leaves that deadline unchanged.

**Clock.** The GSAP ticker advances the active game. Manual play in Stack and Trail uses 20 ms steps. Bricks moves one pixel per axis every 10 ms and checks for contact before drawing the next frame. Catch-up is capped at 100 ms. The controller ignores OS repeat and handles held Stack and Bricks directions itself. The visible deck continues playing while navigation owns input. Hiding the document pauses simulation. Leaving a deck removes the game tick, releases input and restores automatic mode. Cancelling a turn keeps the round.

| Game | Manual controls and rules |
| --- | --- |
| Stack | A/D or left/right slide, W/up rotates clockwise, and S/down drops and locks one piece per press. The 14 × 20 field starts with a gap in the bottom row and one or two short ledges above it. The first piece lines up in four turns or slides and clears one row on beat five. The planner allows one row of descent per adjustment. Once aligned in the bottom eight rows, the piece drops and locks in a single beat. Taking control switches to 600 ms manual gravity. Full rows clear together and award ten points each, capped at 999999. A blocked spawn ends the round. |
| Trail | WASD or arrows steer a four-cell trail seeded with a varying position and direction. The 20 × 20 board advances every 160 ms and accepts two queued perpendicular turns. Pickups grow the trail and add one point. Autoplay stays one cell inside the edge. Manual play can use the full field. An ordinary move can enter the vacating tail. A wall or body collision ends the round and filling the playable area wins. |
| Bricks | The four-cell paddle follows the ball continuously during autoplay. Each tap or key press slides it one cell in 80 ms. Contact is tested against its visible position. The brick wall enters as a group, with two pixels between adjacent bricks on both axes. Two pairs of strokes flare back from the struck face on either side of the ball. Each brick scores one point. Clearing the wall wins and missing the ball ends the round. |

The [C++20 renderer](../../../games/renderer.h) links `mcui::render`, uses a 32-bit surface and reuses an RGBA buffer of 518,400 bytes. The [private host](../../../games/wasm_host.cc) exposes Create, Restart, Input, Step, Paint, Length, Ended, Score and Destroy. The [browser adapter](../../../src/client/runtime/games.ts) checks the handle and frame bounds, then copies changed pixels into the canvas. A failed load offers retry. Late callbacks cannot reactivate a departed cover.

### 5. Embed the Tab5 web renderer

The [device shell](../../../src/components/Tab5.tsx) uses a 128:80 bezel and a 16:9 LCD. Its same-origin iframe runs the [local host](../../../tools/tab5.html) with the pinned web build and upstream screen adapter. WebGL2 provides the LCD filter and popup rendering. Software fallback downsamples the framebuffer while retaining the same logical touch coordinates. The shell projection and emulated accelerometer share pitch and yaw. Hover and contact steady the tablet and its shadow.

[Device activation](../../../src/client/runtime/tab5.ts) mounts the frame once the turn has committed and the case has settled, checks its identity and observes the loading output until the first successful frame. Failure or a 15-second timeout exposes retry and the upstream link. Leaving or retrying disconnects observers, clears the timeout and removes the whole frame. A return creates a fresh device. Article history remains independent.

### 6. Stage and verify the release

Build under `/mooncake-ui-showcase/`. [Upstream pins](../../../tools/upstreams.json) select the game library, Tab5 source and repository-local Emscripten version. Tab5 resolves its own dependencies. The [build script](../../../tools/build-demos.mjs) runs `python3 fetch_repos.py` and `./platforms/web/build.sh` in the pinned checkout. It stages the site build’s Tab5 JS, WASM and audio with the LCD host and a loader revision derived from the JS and WASM.

CMake and Ninja build the games with the same SDK. Vite bundles local fonts and the pinned GSAP client. The staged artifact includes revisioned demo folders and notices. The [site checker](../../../tools/check-site.mjs) validates asset paths, binaries, notices, revisions and the WebGL host contract. The [manual workflow](../../../.github/workflows/pages.yml) validates the artifact before any requested deployment from main.

## Risks / Trade-offs

- Wheel grouping depends on hardware. Check real trackpad inertia, reversal and a fresh gesture at an article edge alongside deterministic input replays.
- A blocked runtime can leave a blank surface. Preserve the article, navigation and retry path while isolating late responses.
- Font metrics and user zoom change line breaks. Exercise delayed fonts, compact layouts, long links and 200% text.
- Before public release, verify Pages availability and the distribution basis for upstream artwork and audio. Keep the last verified artifact and source revision for rollback by redeployment or rebuild.
