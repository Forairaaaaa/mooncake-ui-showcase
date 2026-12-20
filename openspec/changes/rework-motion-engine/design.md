# Design

## Context

See [proposal](proposal.md) and [motion requirements](specs/scene-motion/spec.md). The chapter controller owns navigation, and the GSAP ticker supplies elapsed time. Separating input grouping from animation lets a chapter become interactive while the previous gesture is still coasting.

## Goals / Non-Goals

Preserve zoom, touch ownership, article offsets, the shared game canvas and the project base. Keep animation timing and scene styling adjustable independently. No router migration, smooth scrolling library, Three.js, global telemetry or changes to MooncakeUI and Tab5.

## Decisions

1. Separate gesture ownership from motion. Keep 160 ms only as an input grouping heuristic. While eligible deltas arrive, accumulate a signed target over 0.8 viewport heights and follow it using elapsed milliseconds. A notch can settle after a short gap while the image is still moving. Reaching a full target starts a short final glide immediately. Opposite input retargets from the visible position. A spent wheel burst absorbs the tail, even after commitment. Touch waits for release or cancellation. Native article scrolling retains the original gesture, including at the edge. Coalesce history offset work and update the count only when its label changes.
2. Use the pinned GSAP ticker for the chapter transition, idle motion, card springs and active game. Each turn clips the higher-index section around the live count centre. Interpolate the radius with the same progress in both directions and measure it again on resize. Leave the chapter contents in place. Only the count changes label halfway through. Clear the clip and stacking order at rest. Keep the Tab5 iframe clock isolated and mount it only on entry.
3. Keep one committed chapter. During a turn suspend idle effects and game steps. Hiding the document cancels an unfinished turn. A history change resolves to its requested chapter. Enabling reduced motion settles the nearest endpoint, clears idle movement and resolves an in-flight card release. Card drags follow both axes. A spring carries release velocity through a single depth change. A tap before crossing belongs to the incoming game, which accepts input as soon as it comes forward.
4. Keep the game module available while the page lives. Only the front game advances on the shared canvas. An interrupted turn keeps the round. An actual return to the cover or card swap starts a new round in autoplay. See [deck lifecycle](../add-interactive-showcase/specs/playable-deck/spec.md).
5. Compare the original short step and 33-event replay using the same production host and 1920 × 1080 viewport at 2×. Sample clip changes, busy state, frame intervals and device readiness. Target first movement and first gap below 50 ms locally, no additional wait after the final visual frame and under 220 ms from saturating input to usable chapter. Report p95, worst interval and intervals above 1.5 refresh periods. Replay deterministic time steps of 16.67 and 8.33 ms with matching outcomes within two 60 Hz frames. Keep wall-clock noise out of functional CI assertions.

## Risks / Trade-offs

- A quiet interval is an imperfect gesture boundary → cover slow input, strong reversal, decaying tails, reading and three chapters. Keep the chapter menu and keyboard navigation available.
- Extra client bytes and animation work → measure the bundle, include dependency notices and remove inactive ticker callbacks. Keep DOM content static and selectable.
- Headless timing can differ from physical displays → label simulated input, record local results and leave real trackpad feel for hardware review.
