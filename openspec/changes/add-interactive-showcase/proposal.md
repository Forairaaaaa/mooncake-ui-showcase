# Proposal

## Why

MooncakeUI can show a running interface in a browser, but a visitor currently has to piece together the design story from a workbench, source files and separate demos. A playable cover followed by a working device and a short design note lets visitors try an interaction and read why it works in the same place.

## What Changes

### Scope

- Publish an independent, static collection on GitHub Pages. Start with the cover and Tab5. Derive navigation from published entries so adding a case does not require rewriting the cover.
- Open on an autoplaying Stack card. Let visitors take over with a tap, WASD or arrows. Switching between Stack and Trail moves the shared canvas to a fresh round on the incoming card.
- Anchor reversible chapter transitions at the page number. Keep scrolling an essay, operating a device, playing a game and browsing chapters independent.
- Use the live Tab5 screen to illustrate a short design note. Other stories can include captioned figures. Support both left and right device placements, short and long articles, narrow screens, keyboard access and reduced motion.
- Extend the same layout and content model to the Stopwatch, Monica and iPod concepts in the [design draft](https://www.figma.com/design/PYp3tbaS9XSAkbF6d0GGlH/mooncakeui?node-id=24-634) as future work.

### Non-Goals

- No changes to the MooncakeUI engine, public C++ API, workbench, Tab5 upstream repository or Figma file.
- No placeholder chapters, fixed six-page catalog, CMS, account system, cross-session game saves or analytics.
- No repository visibility change, production deployment or upstream publication as part of planning.

## Capabilities

### New Capabilities

- `chapter-navigation` — cover composition, ordered navigation, reversible motion and input ownership.
- `playable-deck` — floating cards, drag and keyboard selection, two playable WASM games and their lifecycles.
- `case-studies` — responsive layouts, selectable articles, optional figures and live Tab5 integration.
- `static-release` — reproducible builds, delivery below the repository path, failure isolation and release checks.

### Modified Capabilities

None. This is the first change in the independent Showcase repository.

## Impact

The proposed site adds Astro, MDX, TypeScript, GSAP, local font assets, a small C++20 game host, a pinned MooncakeUI dependency, a pinned Tab5 web build in a dedicated iframe and a Pages workflow. Browser code owns composition and input routing. The games and device own their rendered pixels. The host allocates bounded game state and runs only visible, active content. There is no new public engine API, ABI or lower-layer memory requirement.
