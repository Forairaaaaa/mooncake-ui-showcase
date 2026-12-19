# Design

## Context

See [proposal](proposal.md) and [motion requirements](specs/scene-motion/spec.md). The current Astro output contains one browser controller. It handles a reversible reveal in two different ways, sampling wheel events directly and starting a separate easing loop after a 160 ms gap. The browser keeps delivering frames during that gap.

## Goals / Non-Goals

Preserve the visual identity, the original two game sessions, zoom, touch ownership, article offsets and project base. Keep animation timing and scene styling adjustable independently. No router migration, smooth scrolling library, Three.js, global telemetry or changes to MooncakeUI and Tab5.

## Decisions

1. Separate gesture ownership from motion. Keep 160 ms only as an input grouping heuristic. While eligible deltas arrive, accumulate a signed target over 0.8 viewport heights and follow it using elapsed milliseconds. A notch can settle after a short gap while the image is still moving. Reaching a full target starts a short final glide immediately. Opposite input retargets from the visible position. A spent wheel burst absorbs the tail, even after commitment. Touch waits for release or cancellation. Native article scrolling retains the original gesture, including at the edge. Coalesce history offset work and update the count only when its label changes.
2. Use pinned GSAP from npm for the browser only. A ticker drives progress, idle effects, switches and the visible game's existing fixed steps. Use paused, seekable tracks per scene for exit, reveal and entrance. The cover owns its separate title lines and deck. Stories own the device and staggered text. Idle tracks only live on the active chapter. Prefer transforms and opacity, limiting mask work to the reveal and intro. Recompute geometry on resize and restore original styles on cleanup. Keep the upstream iframe clock isolated and mount only on commit. Independent event-driven tweens would make exact reversal and cleanup harder.
3. Keep one source of chapter truth. Reuse the existing history, activation, pause and accessibility boundaries. Reduced motion, visibility changes and history traversal cancel obsolete work. Direct card manipulation follows the pointer, with one cancellable release timeline. Offscreen sessions consume no game steps.
4. Compare the original short step and 33-event replay using the same production host and 1920 × 1080 viewport at 2×. Sample clip changes, busy state, frame intervals and device readiness. Target first movement and first gap below 50 ms locally, no additional wait after the final visual frame and under 220 ms from saturating input to usable chapter. Report p95, worst interval and intervals above 1.5 refresh periods. Replay deterministic time steps of 16.67 and 8.33 ms with matching outcomes within two 60 Hz frames. Keep wall-clock noise out of functional CI assertions.

## Risks / Trade-offs

- A quiet interval is an imperfect gesture boundary → cover slow input, strong reversal, decaying tails, reading and three chapters. Keep buttons and keyboard navigation available.
- Extra client bytes and animation work → measure the bundle, include dependency notices and dispose tracks. Keep DOM content static and selectable.
- Headless timing can differ from physical displays → label simulated input, record local results and leave real trackpad feel for hardware review.

## Migration Plan

Capture baseline first. Replace scheduling and choreography in the existing client, then rerun the full release checks. Roll back by restoring the prior client, styles, dependency lock and build tooling together. Preserve the other active change and do not deploy.
