# Proposal

## Why

A wheel notch stalls the first reveal for roughly 160 ms. In the existing 33-event inertia replay the fully revealed chapter stayed inaccessible for another 634–635 ms, even with regular frame callbacks.

## What Changes

- Advance input-driven motion continuously and unlock the destination on visual completion. Consume the rest of a gesture without triggering another turn.
- Give the cover, story and deck reusable, interruptible animation tracks driven by one clock. Keep the existing layouts, WASM sessions, navigation and readable HTML.
- Record input latency, frame intervals, long frames, time to usable chapter and device startup separately. Replay at 60 and 120 Hz.

## Capabilities

### New Capabilities

- `scene-motion` covers frame scheduling, gesture response, scene lifetime and timing evidence.

### Modified Capabilities

None. The initial chapter and deck contracts are still in the active `add-interactive-showcase` change.

## Impact

The Showcase browser bundle gains GSAP. The frontend controller, scene styles, tests, notices and documentation change. Astro, MDX, GitHub Pages, game rules and upstream device code stay in place. No publishing, engine changes, new artwork or 3D dependencies are included.
