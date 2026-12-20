# Scene motion

## Purpose

Keep interactive scenes responsive during navigation, direct manipulation and interruptions across display refresh rates.

## ADDED Requirements

### Requirement: Continuous response

An eligible wheel turn SHALL begin moving by the next available animation frames, continue between input samples and follow changed intent before commitment. A single circular clip SHALL reveal the chapter as a whole while preserving native article scrolling.

#### Scenario: Single step or nudge

- **WHEN** a visitor sends a deliberate 100 CSS pixel wheel step on the cover
- **THEN** the disc advances on consecutive frames without waiting for a quiet interval and reaches the next chapter
- **AND** a separate small 12 pixel nudge returns to the source with no new history entry

#### Scenario: Reverse before completion

- **WHEN** a visitor reverses a partial turn or cancels a touch
- **THEN** motion returns from the visible position without a jump, a stale clip or a new address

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

During a turn the circular clip SHALL move while idle motion and cover simulation are suspended. Only the active chapter SHALL run idle effects at rest. Interruptions SHALL leave one usable chapter, correct game ownership and no stranded frames or hidden controls.

#### Scenario: Change motion preferences while switching

- **WHEN** reduced motion becomes active during a turn or card switch
- **THEN** the scene settles immediately, idle movement stops and the front board remains playable

#### Scenario: Interrupt a chapter turn

- **WHEN** the document becomes hidden during a turn
- **THEN** the turn reverts, the current round survives and hidden time produces no accumulated steps
- **WHEN** the visitor traverses history mid-turn
- **THEN** the requested chapter settles and the interrupted turn cannot commit later

#### Scenario: Leave and revisit the cover

- **WHEN** a visitor completes a turn away from the cover
- **THEN** the deck stops stepping and releases manual control
- **WHEN** the visitor returns
- **THEN** the selected card starts a fresh round in autoplay

### Requirement: Timing evidence

A repeatable local check SHALL report input to first motion, animation frame interval percentiles and long frames, chapter availability and first device paint separately. The same timed input SHALL produce equivalent motion at 60 and 120 Hz.

#### Scenario: Compare pacing

- **WHEN** a developer replays a notch and an inertial turn at the reference viewport
- **THEN** the report identifies delays during movement and after visual arrival, and distinguishes synthetic refresh samples from observed browser frames
