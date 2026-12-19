# Design

## Context

[Proposal and scope](proposal.md) · [Chapters](specs/chapter-navigation/spec.md) · [Deck](specs/playable-deck/spec.md) · [Stories](specs/case-studies/spec.md) · [Release](specs/static-release/spec.md)

At baseline `c7524ff` the MIT repository contains only its license. The [MooncakeUI workbench](https://forairaaaaa.github.io/mooncake-ui/) already serves developers. The [Tab5 host](https://github.com/m5stack/M5Tab5-UserDemo/tree/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/web) separates device motion, screen mapping and standalone output. These are useful boundaries for this site.

The owner specified an independent Pages site, playable MooncakeUI WASM cards with WASD and arrows, floating drag selection, illustrated notes and the referenced scrolling and type motion. The proposed first edition, game rules, typography scaling, timing, controls and build choices below are reviewable defaults. No final article text or complete six-entry roster was supplied.

## Goals / Non-Goals

- Preserve a recognizable cover and a continuous reading experience at desktop, phone and zoomed sizes. Let the visitor try the exact behavior discussed in a paragraph.
- Give each input one owner and each live surface one clock. Keep the site operable when a module is slow or unavailable.
- Keep device-specific code and authored content in this repository. Exclude a general game engine, a UI framework inside MooncakeUI, a new editor, and a second rendering path for the games.

## Decisions

### 1. Treat the eight frames as states and case templates

[Page 123](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-634) uses 1920 × 1080 artboards. Coordinates below are reference CSS pixels at that viewport. They measure text boxes and device slots. The dark shapes stand in for working devices. The small gray bar next to the wordmark reserves room for navigation.

| Figma nodes | Composition at the reference size | Role |
| --- | --- | --- |
| [index1](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-643), [index2](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-658) | White. MooncakeUI at (226,185), showcase at (789,416). Deck centered near (503,715). | Two states of one cover |
| [Start](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-684), [mid-reveal](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-711) | Circle centered at (1856,1038). Diameters 100 and 2320. | Two points in one transition |
| [Tab5](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-635) | Ice blue #F0F7FF, title #AED3FF aligned to x=1812, left slot (165,331) 748 × 418, note at (1070,395). | First live story |
| [Stopwatch](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-764) | Butter yellow, left title and note, circular slot (1157,317) 446 × 446. | Future right-side circle |
| [Monica](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-738) | Lilac, left note at (136,395), watch slot (1285,321) 355 × 437. | Future right-side portrait |
| [iPod](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-747) | Neutral gray, left slot (348,225) 390 × 630, right note. | Future Cover Flow study |

Two frames share a Monica layer name. The visible titles distinguish them. Several page numbers repeat. Use published order for the count. Test future compositions with fixtures outside the collection.

**Type and layout.** Use self-hosted Cormorant Garamond 700 for the 250 px cover and 300 px case display type, #414141 on white for the cover. Lora 700 italic at 32 px introduces the article, Lora 400 at 20 px carries it, and Libre Baskerville 700 at 16 px marks the count. Give the tinted display title an equivalent high-contrast heading in the article. Use dark ink for all instructions and controls. Font files need their own notices.

Compose the cover in a centered, bounded aspect-ratio grid. Scale the display coordinates together by the smaller available axis, keeping live text and explicit line breaks. Preserve the negative space between the deck and second line. Use a separate two-column story grid with a sticky device, a note up to 722 px or 64ch and line height around 1.5. Reserve space for the masthead, controls and safe insets. Do not scale body text below 1rem. The miniature mark links home. A compact chapter control beside it reveals the ordered links and previous/next actions by click or keyboard. Escape dismisses it and returns focus. The visible count stays anchored.

Switch to a flowing column below a proposed 900 px width, below 660 px height or whenever either column would clip at the current zoom. The cover keeps the two offset lines, then the deck. A story reads title, device, note, figures. Constrain device height on landscape phones. Keep touch controls at least 44 CSS px per side. Prefer reflow to shrinking a fixed desktop canvas.

### 2. One static document with a published collection

Use [Astro content collections](https://docs.astro.build/en/guides/content-collections/) and [MDX](https://docs.astro.build/en/guides/integrations-guide/mdx/) to emit complete, linked sections in HTML. Filter drafts before sorting or counting. Addresses are `#cover` and `#tab5` under the repository base. Accept the bare project URL as the cover. A separate route per scene would complicate reversal and game retention. Static HTML preserves reading and navigation when scripts fail.

| Entry field | Validation and use |
| --- | --- |
| slug, order, draft | Unique lowercase kebab slug excluding cover, unique positive integer order, explicit publish flag |
| title, heading, description, lang | Display title, accessible article heading, short metadata and text language |
| theme, side, demo | Registered color pair, left or right placement, key resolving to device proportions, loader, status text and fallback URL |
| body | Authored MDX, linked sources and local figures with dimensions, descriptive alt and captions |

Use a Figure component with checked local images and reserve dimensions before decode. A build check enforces the article contract and reports the file and field. Keep examples outside the published glob. Use semantic HTML for emphasis, links, quotes and lists. [Pretext](https://github.com/chenglou/pretext) becomes useful if a moving outline must control individual line widths. Normal text flow supports the current rectangular columns, mixed inline styles, selection and font fallback with less bookkeeping.

**Tab5 editorial brief.** Open with a concrete invitation to open a panel, interrupt its motion and watch the return. Illustrate the start, midpoint and return using actual captured frames with a short caption. Discuss why the touch target must follow the visible panel, linking the [geometry](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/app/graphics/card_warp.cpp) and the [web host](https://github.com/m5stack/M5Tab5-UserDemo/tree/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/web). Verify the described gesture against the shipped demo. Attribute references and do not invent first-person design history or hardware performance claims.

### 3. Route gestures before driving a transition

Enhance only after a valid registry, history handler and input handlers are ready. Keep the active section independently scrollable. Leave other sections inert and hidden, exposing only a decorative incoming layer during a transition. The unenhanced document remains in normal order with working fragment links.

| First eligible target | Owner and release |
| --- | --- |
| Link, button, input, menu, selection, browser zoom or modifier shortcut | Native control or browser. Exclude editable, composing, Ctrl, Alt and Meta events from game shortcuts. |
| Direction control or focused game, or bare cover on first load | Consume only mapped directions while ready, playing or paused. Give game focus on the first valid move. Escape pauses and exits gameplay focus. Tab always leaves normally. |
| Pointer on card | Wait for 8 px of movement. A dominant horizontal change claims a deck drag. A vertical start enters reading or chapter navigation. Once claimed, capture the pointer until release, lost capture or cancel. |
| Pointer inside Tab5 | Keep it inside the standalone screen, including moves outside after capture. Leave an outer margin for page gestures. Never translate a device gesture into a card or chapter action. |
| Scrollable chapter content | Native scroll first, including the tail of the gesture that reaches an edge. Apply overscroll containment. A fresh outward gesture can start navigation. |
| Remaining vertical wheel or touch input | The chapter controller owns one adjacent destination. Explicit links and Page Up/Down also work outside claimed controls. Page keys scroll a long article first. |

On wide screens use the article scroll position even when the wheel starts in the surrounding margin. On compact screens use the full chapter scroll position. Record ownership **at gesture start**. Normalize wheel units, treat 160 ms without input as an initial end-of-burst heuristic, and use touch release as the touch boundary. Ignore decaying momentum after settling. Allow a meaningful reversal before settling. Test this heuristic on physical trackpads. Do not suppress pinch zoom, text selection, native control behavior or scrolling within an article. If direct touch interception conflicts with native scrolling, keep the native path and explicit navigation available.

**Transition state.** Keep one ordered pair of neighboring chapters, a normalized progress value p and the last committed index. The lower index is p=0 and the higher is p=1. Forward and backward travel sample the same composition. Use signed distance over about 0.8 viewport heights, clamped to [0,1]. On release settle to the nearer end, with a directional impulse for a deliberate short wheel notch or quick swipe. A small nudge springs back. Cap a burst at one commit. Repeated explicit navigation cancels obsolete work before changing targets.

The [What Brings You Here section](https://www.eugeniagrab.com/en) provides the reference for scrubbing. Get the reveal center from the live count bounds after layout. Let R be the largest distance from that center to any viewport corner plus two CSS pixels. In the draft the 1160 px intermediate radius still leaves the upper left uncovered. Grow to R and remove the clip on completion. Recompute R at the same p during resize.

| Forward progress | Composition |
| --- | --- |
| 0–0.18 | Pause the outgoing interaction. Settle and withdraw the deck or device. Introduce the small disc behind the count. |
| 0.12–0.85 | Grow the incoming color through a circular clip. Maintain the masthead above it. Withdraw old text within its own line boxes. |
| 0.45–0.75 | Exchange the count visually at halfway. Bring in the new device silhouette at its final aspect ratio. |
| 0.62–1 | Lift the display title, then heading and intro lines into their masks. Let the active runtime replace its reserved silhouette when ready. |

Start with a 720 ms full transition for explicit navigation and a shorter proportional settle for gesture release. Use a single animation clock and progress-derived transforms so interruptions can reverse immediately. Follow the [A24](https://a24.raviklaassens.com/) title and credit rhythm. Offset groups by roughly 45 ms at full speed. Mask vertical displacement of about one line. For a plain introduction use measured line boxes after fonts settle, with decorative copies hidden from assistive technology and pointer input. For complex inline markup animate the paragraph as a unit. Preserve one semantic original. Remove temporary masks at rest and on resize or font invalidation. Never split the whole essay into spans.

**Commit.** Save the departing reading offset in its history entry, push one fragment for a completed user navigation, and restore recorded offsets on history traversal. A revert, failed destination or card change pushes nothing. Resolve unknown slugs to the cover. Handle popstate and hash changes idempotently. Direct loads, history restoration and reduced motion can settle immediately. Update the document title, expose one active heading and announce the settled position once. Move focus out of disappearing content without scrolling the restored article. Reduced motion also disables decorative drift, automatic tilt and line stagger, preserving user-directed play.

### 4. Make the cover a real MooncakeUI application

Use one small C++20 application linked to the pinned [mcui::render and mcui_wasm targets](https://github.com/Forairaaaaa/mooncake-ui/blob/6f4fab742b0ea78ccd1dc6a8967a4f649ecdef2b/CMakeLists.txt). The existing all-examples workbench has its own selector, asset set and keyboard conventions. A dedicated host only needs two deterministic simulations, L1 drawing and a CPU framebuffer. No JS simulation or engine extension is needed.

- **Card art.** At reference size use a 360 px square, 20 px corners, sparse 16 px blocks on an 18 px pitch, a contrasting red signal and tiny score digits. Violet #E8E2FC with #816CBE segments, blue #E8F0FF with a fine preview divider. Preserve the draft's generous empty space. The rear edge peeks out by roughly 38 px. Interpret the Nothing OS reference through the supplied shapes, pixel rhythm and restrained palette.
- **Motion.** Idle motion has distinct 5–8 second periods, about 4–7 px of lift and under 1.5° of extra rotation around resting angles of −3.27° and 0.06°. Ease to steady while focused or playing. In a drag, trace the horizontal pointer delta and clamp total tilt to 12°. Commit after 28% of the width or a fling above 0.6 CSS px/ms with at least 12% travel. Otherwise return. On commit move the outgoing card clear, swap depth once, then settle behind. Disable gameplay until settled. Keep an unobtrusive switch control and a concise focus/touch hint. Show directional buttons on coarse pointers without covering the board.
- **Focus.** A first unmodified direction on a ready bare cover plays immediately. Accept the physical W/A/S/D positions and arrow keys. Use the same action map for four labeled touch buttons. Pause on blur, hidden state, lost focus, navigation or drag. Clear held keys on every exit, including lost pointer capture. Resume on a fresh action. Expose a focusable play surface, status, pause and restart. Announce round results without announcing every tick.
- **Clock.** Keep independent session boards and deterministic seeds. Use fixed 20 ms steps, cap a visible catch-up at five steps and discard elapsed suspension time. Suppress OS key repeat. Queue at most two valid turns for Trail and one action per press for Stack, with a controlled repeat for held lateral and down actions. Consume queued actions in order. Drop excess input without overwriting accepted actions.

| Proposed game | Direction map | Rules used by both tests and play |
| --- | --- | --- |
| Trail | W/↑ north, A/← west, S/↓ south, D/→ east | A 20 × 20 grid starts with four vertical cells. Move every 160 ms. Reject reversals against the last accepted heading. Grow and add one per pickup. Choose from the finite free cells. The vacating tail is free on an ordinary step. Hitting the wall or body ends play. Filling the board wins. |
| Stack | W/↑ rotate clockwise, A/← left, D/→ right, S/↓ soft drop | A 14 × 20 field leaves room for the preview. Draw seeded picks from a short bar, corner, tee and square. Gravity every 600 ms, soft drop every 60 ms. Reject blocked transforms. On blocked descent lock, clear full rows together, compact and award ten per row. Blocked spawn ends play. |

**Private host boundary.** Keep board dimensions and storage fixed. Disable exceptions and RTTI. Construct the allocator, compositor and [WasmBackend](https://github.com/Forairaaaaa/mooncake-ui/blob/6f4fab742b0ea78ccd1dc6a8967a4f649ecdef2b/backends/wasm/wasm_backend.h) once per module instance. A 360 × 360 RGBA surface is 518,400 bytes before compositor storage. Paint each board once for initial and resumed views, reuse the same surface, then copy only changed frames to the selected canvas. Reacquire borrowed views after memory changes. Render into preallocated buffers with no per-tick game allocation. Disable both clocks off-cover. Preserve the boards until page disposal.

Use private Emscripten exports for create, select, direction down/up, pause, restart, fixed step, pixels, byte length, status, score and destroy. Return an invalid handle on failed construction. Check sizes before copies. Never export these operations from MooncakeUI. A single typed browser adapter owns the handle and invalidates old callbacks on disposal or retry.

### 5. Host the Tab5 standalone build in a device shell

Use a same-origin, titled iframe containing the upstream [standalone screen](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/web/standalone/index.html). The upstream full demo would duplicate controls and navigation. A standalone document isolates Emscripten, audio, touch mapping and teardown. Only Tab5 ships initially. Keep a direct [upstream link](https://m5stack.github.io/M5Tab5-UserDemo/) in the article.

The Figma slot approximates a 16:9 display. The actual outer panel is 128:80. Fit the whole shell inside the slot and center it, allowing a small unused margin. Use the [original panel geometry](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/web/index.html) for the bezel and the 1280 × 720 viewport for the display. Do not stretch or crop the LCD. Apply gentle depth to the complete assembly, with a matching shadow. Freeze pose on direct contact, then ease level after release. For hover, settle before pressing. Keep transforms outside the screen so pointer mapping stays in the upstream document.

Instantiate only on chapter commit. Track loading, ready, failed and disposed states using a generation token. A frame load alone cannot prove a painted LCD. Observe the pinned template's loading output, which disappears on first paint, and its explicit failure text. A 15 second startup timeout exposes retry and external access. Remove observers, timers and the entire frame on departure or retry. A departure resets this demo on re-entry. Preserve the independent article offset. Keep a browser focus path past the frame. If the upstream template changes, a contract test must detect it.

### 6. Build everything under the project base

Use [Astro static output on Pages](https://docs.astro.build/en/guides/deploy/github/) with base `/mooncake-ui-showcase/`. Resolve the game factory, WASM files, iframe, fonts and authored media relative to the configured base or their owning module. Use CSS and browser animation primitives for the initial scope. No additional gesture, text layout or animation package is proposed.

| Proposed repository paths | Ownership |
| --- | --- |
| `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `README.md` | Locked Astro, MDX, TypeScript checks, browser tests, commands, ignored output and setup |
| `src/pages/index.astro`, `src/content.config.ts`, `src/stories/tab5/index.mdx`, `src/stories/tab5/panel.webp` | Collection, static order and first story with a verified illustration |
| `src/components/{Masthead,Deck,Chapter,Figure,Tab5}.astro`, `src/styles/{site,deck,story}.css`, `public/fonts/` | Landmarks, device proportions, local type and responsive layout |
| `src/client/{index,chapters,gestures,motion,deck,games,tab5}.ts` | Enhancement, navigation, input, rendering adapters and disposal |
| `games/CMakeLists.txt`, `games/{trail,stack,renderer}.{h,cc}`, `games/wasm_host.cc` | Native rules, L1 drawing and private ES module host |
| `tools/upstreams.json`, `tools/{build-demos,check-site}.mjs`, `public/notices/`, `.github/workflows/pages.yml` | Immutable source inputs, staging, notices, checks and manual release |
| `tests/games_test.cc`, `tests/fixtures/`, `tests/{navigation,deck,stories,release}.spec.ts`, `playwright.config.ts` | Native tests, unpublished stress cases and browser acceptance |

Pin the first game build to MooncakeUI `6f4fab742b0ea78ccd1dc6a8967a4f649ecdef2b` and Tab5 to `5bff566f0166032a9c1c5a23644a7ae075028091`. Use repository-local ignored checkouts and a local SDK. Pin Emscripten 4.0.23 to match the [Tab5 build](https://github.com/m5stack/M5Tab5-UserDemo/blob/5bff566f0166032a9c1c5a23644a7ae075028091/platforms/web/build.sh) and verify the game build against that version. Let Tab5 fetch its own pinned dependencies. Avoid coupling the two MooncakeUI revisions in one linker invocation.

Build the game ES module and binary using CMake with MCUI_BUILD_WASM enabled and unneeded examples, kit and GLES disabled. For Tab5 run `python3 fetch_repos.py` followed by `./platforms/web/build.sh standalone tab5` in its pinned checkout. Stage the complete `build/web/standalone/tab5/` output including index.html, app.js, app.wasm and canon_in_d.mp3. Confirm the distribution basis for audio, fonts, imagery and upstream code individually before publishing. Record origins and notices with the artifact. Use revisioned paths under `dist/demos/` and generate matching URLs during build. Keep binaries, SDKs and checkouts out of Git.

## Risks / Trade-offs

- **A wheel burst can resemble a second gesture** → Log normalized deltas in development and replay real mouse and trackpad captures around article edges, reversals and rapid flings. Explicit controls bypass the heuristic.
- **Type metrics and zoom change line breaks** → Compare loaded and fallback fonts, reserve heading space, use flow and drop masks on invalidation.
- **A slow or blocked binary can strand the reader** → Ship all text first, request only the active runtime, show inline retry and reject stale completions. A failed module must never hide the article or trap focus.
- **Two build toolchains increase CI time** → Cache by SDK and source revisions and verify a clean uncached build. Record binary sizes and first-play timings separately from first text paint.
- **The repository is private and Pages was disabled at inspection** → Verify [Pages eligibility](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) and publication intent before the release action. Keep a local preview available regardless of hosting availability.

## Migration Plan

1. Build a static preview under the exact project path, with the cover and Tab5 only. Validate keyboard navigation and articles first, then enable the two independent runtimes.
2. Compare the eight design references against the matching live states or test fixtures. Test the two-chapter production collection and a longer fixture collection separately. Record desktop, phone, reduced-motion and failure results.
3. Provide a manually dispatched build and deploy workflow. Separate artifact validation from a deployment job restricted to the intended branch and Pages environment. No deploy on pull requests. No automated repository-setting changes.
4. For a later authorized release, verify the project URL, case reload and two playable boards. Retain the last verified artifact and source revision. Roll back by redeploying that artifact or rebuilding its pinned revision. The workbench and upstream Tab5 site remain independent.
