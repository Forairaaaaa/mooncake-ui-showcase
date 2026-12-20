# Design

## Context

See [proposal](proposal.md) and [motion requirements](specs/scene-motion/spec.md). The chapter controller owns navigation, and the GSAP ticker supplies elapsed time. Separating input grouping from animation lets a chapter become interactive while the previous gesture is still coasting.

## Goals / Non-Goals

Preserve zoom, touch ownership, article offsets, the shared game canvas and the project base. Keep animation timing and scene styling adjustable independently. No router migration, smooth scrolling library, Three.js, global telemetry or changes to MooncakeUI and Tab5.

## Decisions

1. Separate gesture ownership from motion. Keep 160 ms only as an input grouping heuristic. Follow signed distance using elapsed milliseconds. Alternate reveals and fully visible chapters, allowing a pause at any fraction. Remove the chapter ticker once it reaches the requested position. A cancelled drag restores its starting point. On a settled note, check the live scroll range and direction on the first vertical delta. Keep the entire gesture with its owner, then let fresh outward input at a boundary control the timeline. Coalesce history offset work and update the count only when its label changes.
2. The wheel target feeds two time-based filters. The scroll position follows the input and the timeline playhead follows the scroll position. The time constant for each stage is 150 ms for the wheel and 48 ms for touch. The GSAP ticker advances both filters with the exact elapsed-time solution. A paused timeline combines tracks over the earlier and later scenes. The current track clips the higher-index section around the live count centre. Resize restores the original layer styles and rebuilds at the same normalized progress.
   The navigation phases are `settled`, `scrubbing`, `held` and `jumping`. Only `settled` exposes reading and device input. A hold can prepare the visible device while the spread remains inert. The header stays available. Input, focus and history transfer when the complete timeline reaches its destination.
3. Keep one committed chapter. During a turn suspend idle effects and game steps. Hiding the document cancels an unfinished turn. A history change resolves to its requested chapter. Enabling reduced motion settles the nearest endpoint, clears idle movement and resolves an in-flight card release. Card drags follow both axes. A spring carries release velocity through a single depth change. A tap before crossing belongs to the incoming game, which accepts input as soon as it comes forward.
4. Keep the game module available while the page lives. Only the front game advances on the shared canvas. An interrupted turn keeps the round. An actual return to the cover or card swap starts a new round in autoplay. See [deck lifecycle](../add-interactive-showcase/specs/playable-deck/spec.md).
5. Compare the original short step and 33-event replay using the same production host and 1920 × 1080 viewport at 2×. Sample clip changes, busy state, frame intervals and device readiness. Target first movement and first gap below 50 ms locally and no additional wait after the final visual frame. Record the duration of the interpolated movement separately from device startup. Report p95, worst interval and intervals above 1.5 refresh periods. Replay deterministic time steps of 16.67 and 8.33 ms with matching outcomes within two 60 Hz frames. Keep wall-clock noise out of functional CI assertions.

## Risks / Trade-offs

- A quiet interval is an imperfect gesture boundary → cover slow input, strong reversal, decaying tails, reading and three chapters. Keep the chapter menu and keyboard navigation available.
- Extra client bytes and animation work → measure the bundle, include dependency notices and remove inactive ticker callbacks. Keep DOM content static and selectable.
- Headless timing can differ from physical displays → label simulated input, record local results and leave real trackpad feel for hardware review.
