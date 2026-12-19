# Scene motion

## Purpose

Keep interactive scenes responsive during navigation, direct manipulation and interruptions across display refresh rates.

## ADDED Requirements

### Requirement: Continuous response

An eligible wheel turn SHALL begin moving by the next available animation frames, continue between input samples and follow changed intent before commitment. The original circular reveal, ordered type entrance and native article scrolling SHALL remain available.

#### Scenario: Single step or nudge

- **WHEN** a visitor sends a deliberate 100 CSS pixel wheel step on the cover
- **THEN** the disc advances on consecutive frames without waiting for a quiet interval and reaches the next chapter
- **AND** a separate small 12 pixel nudge returns to the source with no new history entry

#### Scenario: Reverse before completion

- **WHEN** a visitor reverses a partial turn or cancels a touch
- **THEN** motion returns from the visible position without a jump, a stale mask or a new address

### Requirement: Ready on arrival

A completed transition SHALL expose the destination immediately and consume subsequent momentum from the same gesture without changing the chapter or its reading offset.

#### Scenario: Inertia after a fast turn

- **WHEN** a long sequence of decreasing deltas continues past a full turn
- **THEN** the next page is usable before the final delta, with one history entry and one active chapter
- **AND** the device can begin loading independently of the remaining deltas

#### Scenario: Fresh input after the tail

- **WHEN** a new gesture starts in a scrollable article
- **THEN** it scrolls the article normally and a later outward gesture at its edge may turn a page

### Requirement: Interruptible scenes

Only the current scene and its transition partner SHALL have active visual tracks. Interruptions SHALL leave one usable chapter, correct game ownership and no stranded frames or hidden controls.

#### Scenario: Change motion preferences while switching

- **WHEN** reduced motion becomes active during a turn or card switch
- **THEN** the scene settles immediately, idle movement stops and the front board remains playable

#### Scenario: Leave during play or return during navigation

- **WHEN** a visitor switches chapters, traverses history or hides the document
- **THEN** the old motion cannot commit later, hidden game time is discarded and each board retains its independent state

### Requirement: Timing evidence

A repeatable local check SHALL report input to first motion, animation frame interval percentiles and long frames, chapter availability and first device paint separately. The same timed input SHALL produce equivalent motion at 60 and 120 Hz.

#### Scenario: Compare pacing

- **WHEN** a developer replays a notch and an inertial turn at the reference viewport
- **THEN** the report identifies delays during movement and after visual arrival, and distinguishes synthetic refresh samples from observed browser frames
