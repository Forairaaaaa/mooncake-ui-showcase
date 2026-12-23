# Scene motion

## Purpose

Keep interactive scenes responsive during navigation, direct manipulation and interruptions across display refresh rates.

## ADDED Requirements

### Requirement: Continuous response

An eligible wheel turn SHALL begin moving by the next available animation frames, continue between input samples and follow changed intent before commitment. A single circular clip SHALL reveal the chapter as a whole while preserving native article scrolling.

#### Scenario: Reveal origin

- **WHEN** a new turn starts
- **THEN** the circle starts at a randomly sampled point within 16 CSS pixels of the page number's centre
- **AND** reversing, clicking or resizing during the same turn preserves its offset from the number

#### Scenario: Single step or nudge

- **WHEN** a visitor starts turning in either direction and stops before halfway
- **THEN** the disc moves on consecutive frames and holds its position without adding a history entry
- **AND** subsequent light wheel steps or swipes continue from that position in either direction
- **AND** the current device remains visible and accepts the first interaction on its exposed controls
- **AND** a fresh reading gesture over the exposed article returns the preview and scrolls the text when there is room

#### Scenario: Choose a visible chapter

- **WHEN** a visitor clicks or taps the spread during a moving or paused turn
- **THEN** the chapter visible at that point fills the viewport, in either direction
- **AND** selecting the original chapter preserves its reading position and running device without adding a history entry
- **AND** selecting the other chapter completes the turn without activating a control behind it

#### Scenario: Reverse before completion

- **WHEN** a visitor reverses a partial turn or cancels a touch
- **THEN** motion returns from the visible position without a jump, a stale clip or a new address

#### Scenario: A device lands after the wipe

- **WHEN** the wipe enters the final fifth of its radius
- **THEN** the incoming device or game deck rises and grows into view, slowing to rest at its final height and size without overshooting, even if scrolling stops or the wipe finishes
- **AND** crossing the threshold in reverse changes the spring target while preserving position and velocity
- **AND** resizing preserves the positions of both the wipe and the device
- **AND** the incoming chapter accepts reading and device input only after it lands

#### Scenario: A gesture ends just short of the chapter

- **WHEN** scrolling stops or a finger lifts close to the destination
- **THEN** the chapter completes the remaining distance and restores interaction without a second gesture
- **AND** a reversal can interrupt the automatic arrival from the displayed position
- **AND** a deliberate pause in the middle keeps the two chapters on screen

### Requirement: Ready on arrival

A completed transition SHALL expose the destination immediately. The interval between reveals SHALL absorb residual movement without affecting the reading offset. Sustained scrolling SHALL continue into the next reveal.

#### Scenario: Inertia after a fast turn

- **WHEN** a long sequence of decreasing deltas continues past a full turn
- **THEN** the next page is usable before the final delta, with one history entry and one active chapter
- **AND** the device can begin loading independently of the remaining deltas

#### Scenario: Reading a long article

- **WHEN** a note extends beyond the viewport
- **THEN** the article scrolls natively by wheel, touch or keyboard
- **AND** a thin draggable scrollbar beside the note indicates reading progress and fades away after scrolling stops
- **AND** the display title stays fixed behind the article, including with reduced motion
- **AND** the title fades as the article overlaps it, disappears when the article reaches its top and reappears as the reader scrolls back

#### Scenario: Fresh input after the tail

- **WHEN** a new gesture starts in a scrollable article
- **THEN** the article keeps the gesture until its tail ends, and a fresh gesture switches chapters only if the note has no remaining space in that direction

### Requirement: Interruptible scenes

During a turn the outgoing screen SHALL remain live and both visible cases SHALL keep floating while navigation owns input. A new screen SHALL begin its startup sequence only after commitment and panel rest. The moving device SHALL keep its floating pose through the handoff. Only the active chapter SHALL run idle effects at rest. Interruptions SHALL leave one usable chapter, correct game ownership and no stranded frames or hidden controls.

#### Scenario: A reader pauses before landing

- **WHEN** the reader holds the wipe with a new case already in position
- **THEN** its screen remains off and releasing into the destination starts the display from the beginning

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
