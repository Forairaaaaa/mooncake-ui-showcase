# Case studies

## Purpose

Pair an operable device with a readable account of the design choices visitors can experience on that device.

## ADDED Requirements

### Requirement: Published design notes

Each published case SHALL have a stable slug, editorial order, title, theme, device placement, interactive demo and article. The article SHALL support headings, paragraphs, emphasis, links, lists, quotations and captioned images with alternative text. Readers SHALL be able to select, copy and search the text.

#### Scenario: Read the first case

- **WHEN** the visitor opens Tab5
- **THEN** the pale blue chapter presents a working Tab5 alongside instructions for trying RTC Setting and GPIO TEST, an explanation of touch mapping and links to the implementation. The live screen demonstrates the interaction without inline screenshots

#### Scenario: Play the final chapter

- **WHEN** the visitor opens Games after iPod
- **THEN** the three cards use the cover’s stacking order and controls with Bricks initially on top
- **AND** the note includes expandable screenshots of the Glyph Matrix and the honk in Untitled Goose Game

#### Scenario: Optional article figures

- **WHEN** an author includes a captioned figure with dimensions and alternative text
- **THEN** it occupies the article width by default, and a thumbnail can expand and collapse independently of other figures and chapter navigation

#### Scenario: A figure loads late or fails

- **WHEN** an inline illustration is delayed or unavailable
- **THEN** the layout reserves its intended aspect ratio, a description remains available and the reader can continue without an unexpected chapter change

#### Scenario: Incorrect content metadata

- **WHEN** a published entry has a duplicate slug or order, an unknown demo or a missing required image description
- **THEN** the build identifies the offending entry and refuses to publish a partial or ambiguous index

### Requirement: Composition follows device shape and viewport

Desktop cases SHALL support a device to either side of the text, with a large tinted title, a contrasting article heading and readable body type. The device SHALL retain its aspect ratio and stay visible while a long desktop note scrolls. Narrow screens SHALL stack the device above the article. Short landscape screens SHALL retain two columns when they fit, with vertical scrolling and no horizontal clipping.

#### Scenario: Complementary layouts

- **WHEN** Tab5 and a right-device test entry are viewed at desktop size
- **THEN** Tab5 appears on the left of its article and the test device on the right of its article, with no collision between interactive targets and text

#### Scenario: Responsive title

- **WHEN** the display title is wider than the available text column or the device is on the right
- **THEN** automatic alignment places the title on the left, while short titles beside a left-hand device align right
- **AND** the author can override title alignment and scale per story

#### Scenario: Read on a phone or zoom the page

- **WHEN** a visitor opens the chapter at 360 CSS pixels wide or increases text size to 200 percent
- **THEN** the title, device, full article and page controls remain reachable, long links wrap, and no text overlaps the device or fixed controls

### Requirement: Reading through a chapter transition

The title, heading and article SHALL remain in their final positions under the chapter clip. Text SHALL stay in reading order throughout navigation, resizing and font changes.

#### Scenario: Interrupted entrance

- **WHEN** a visitor reverses a transition during the circular reveal and then re-enters the case
- **THEN** each line is presented once in its final position with no residual clipping, transparent text or overlapping duplicate

#### Scenario: Read with motion disabled

- **WHEN** a reduced-motion visitor opens a case
- **THEN** all headings and paragraphs are readable immediately without masking or scroll-triggered hiding

### Requirement: Live Tab5 within the article

The Tab5 chapter SHALL host the upstream web renderer in a dedicated iframe inside a proportional device frame. The screen SHALL use WebGL2 where available and support a software fallback. It SHALL accept real pointer and touch interaction at the displayed scale. The host SHALL steady the device during interaction and isolate input from page gestures. Only the visible chapter SHALL keep a running demo.

#### Scenario: Operate the floating device

- **WHEN** the visitor points at or touches the screen and selects a visible panel at desktop and phone sizes
- **THEN** motion settles without displacing the touch target, the corresponding Tab5 panel opens and the article and chapter stay put

#### Scenario: WebGL2 unavailable

- **WHEN** the browser cannot create a WebGL2 context
- **THEN** the smaller software canvas fills the same LCD area and a tap opens the corresponding panel at the same logical coordinates

#### Scenario: Release outside or exit

- **WHEN** a pointer leaves the device mid-gesture, the gesture is cancelled or the visitor leaves the chapter
- **THEN** the device cannot leave a stuck press, page controls remain usable and a departed demo stops rendering and playing audio

#### Scenario: Screen fails to initialize

- **WHEN** a required runtime asset fails or the device cannot initialize
- **THEN** the reserved device area offers an accessible status, retry and a link to the upstream demo while the article and navigation stay functional
