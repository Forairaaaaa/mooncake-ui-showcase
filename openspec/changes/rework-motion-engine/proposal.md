# Proposal

## Why

The original wheel handler waited about 160 ms before settling a single notch. In a 33-event replay the destination remained locked for more than 600 ms after the input reached a full turn. Visitors need a usable chapter as soon as the circle fills the screen.

## What Changes

- Advance input-driven motion continuously and unlock the destination on visual completion. Consume the rest of a gesture without triggering another turn.
- Use the GSAP ticker for the circular chapter reveal, idle movement, card releases and the single active game. Keep chapter contents in place during the reveal and isolate the Tab5 frame clock.
- Record input latency, frame intervals, long frames, time to usable chapter and device startup separately. Replay at 60 and 120 Hz.

## Capabilities

### New Capabilities

- `scene-motion` covers frame scheduling, gesture response, scene lifetime and timing evidence.

### Modified Capabilities

None. The [showcase change](../add-interactive-showcase/proposal.md) defines chapter navigation and the playable deck.

## Impact

The Showcase browser bundle gains GSAP. The frontend controller, scene styles, tests, notices and documentation change. Astro, MDX, GitHub Pages, game rules and upstream device code stay in place. No publishing, engine changes, new artwork or 3D dependencies are included.
