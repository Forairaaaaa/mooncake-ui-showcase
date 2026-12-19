# Case studies

## Purpose

Pair an operable device with a readable, illustrated account of the design choices visitors can experience on that device.

## ADDED Requirements

### Requirement: Published design notes

Each published case SHALL have a stable slug, editorial order, title, theme, device placement, interactive demo and article. The article SHALL support headings, paragraphs, emphasis, links, lists, quotations and captioned images with alternative text. Readers SHALL be able to select, copy and search the text.

#### Scenario: Read the first case

- **WHEN** the visitor opens Tab5
- **THEN** the pale blue chapter presents a working Tab5 alongside a short account of a specific interaction, its design reasoning, a linked reference and at least one explanatory figure with a caption

#### Scenario: A figure loads late or fails

- **WHEN** an inline illustration is delayed or unavailable
- **THEN** the layout reserves its intended aspect ratio, a description remains available and the reader can continue without an unexpected chapter change

#### Scenario: Incorrect content metadata

- **WHEN** a published entry has a duplicate slug or order, an unknown demo or a missing required image description
- **THEN** the build identifies the offending entry and refuses to publish a partial or ambiguous index

### Requirement: Composition follows device shape and viewport

Desktop cases SHALL support a device to either side of the text, with a large tinted title, a contrasting article heading and readable body type. The device SHALL retain its aspect ratio and stay visible while a long desktop note scrolls. Narrow or short screens SHALL allow the content to flow vertically without horizontal scrolling or clipping.

#### Scenario: Complementary layouts

- **WHEN** Tab5 and a right-device test entry are viewed at desktop size
- **THEN** Tab5 appears on the left of its article and the test device on the right of its article, with no collision between interactive targets and text

#### Scenario: Read on a phone or zoom the page

- **WHEN** a visitor opens the chapter at 360 CSS pixels wide or increases text size to 200 percent
- **THEN** the title, device, full article and page controls remain reachable, long links wrap, and no text overlaps the device or fixed controls

### Requirement: Editorial motion preserves reading

The case title and opening lines SHALL enter in staggered, vertically clipped groups. Text below the introduction SHALL stay in normal reading order. Once a case settles, reading, resizing or a font change SHALL NOT restart its entrance or expose duplicate accessible text.

#### Scenario: Interrupted entrance

- **WHEN** a visitor reverses a transition during the text reveal and then re-enters the case
- **THEN** each line is presented once in its final position with no residual clipping, transparent text or overlapping duplicate

#### Scenario: Read with motion disabled

- **WHEN** a reduced-motion visitor opens a case
- **THEN** all headings and paragraphs are readable immediately without masking or scroll-triggered hiding

### Requirement: Live Tab5 within the article

The Tab5 chapter SHALL host the standalone touchscreen inside a proportional device frame. It SHALL accept real pointer and touch interaction at the displayed scale. The host SHALL steady the device during interaction and isolate input from page gestures. Only the visible chapter SHALL keep a running demo.

#### Scenario: Operate the floating device

- **WHEN** the visitor points at or touches the screen and selects a visible panel at desktop and phone sizes
- **THEN** motion settles without displacing the touch target, the corresponding Tab5 panel opens and the article and chapter stay put

#### Scenario: Release outside or exit

- **WHEN** a pointer leaves the device mid-gesture, the gesture is cancelled or the visitor leaves the chapter
- **THEN** the device cannot leave a stuck press, page controls remain usable and a departed demo stops rendering and playing audio

#### Scenario: Screen fails to initialize

- **WHEN** a required runtime asset fails or the device cannot initialize
- **THEN** the reserved device area offers an accessible status, retry and a link to the upstream demo while the article and navigation stay functional
