# Playable deck

## Purpose

Let visitors watch three MooncakeUI games, take control of the current round and switch games on the cover and in the Games chapter.

## ADDED Requirements

### Requirement: One active game

Each deck SHALL run one game at a time on a single 360 × 360 canvas rendered by MooncakeUI WebAssembly. Each new round SHALL start with a randomized opening and zero points. After the opening, Stack and Trail SHALL use one-second beats in autoplay. Bricks SHALL animate both the ball and paddle continuously in both modes.

#### Scenario: First visit

- **WHEN** the game module loads on the cover
- **THEN** Stack starts in front with a nearly complete bottom row, short ledges above it, a falling piece, a preview and a score, with Trail and Bricks peeking out behind it
- **AND** the three white cards have thin grey outlines and charcoal graphics. The preview, pickup and ball share Stack's red (`#f56e6e`).

#### Scenario: Switch and switch back

- **WHEN** the visitor cycles from Stack through Trail and Bricks back to Stack
- **THEN** each swap moves the same canvas, score element and hint to the incoming card, clears prior input and starts that game in autoplay
- **AND** the visible numeric score appears on Stack and Bricks
- **AND** Arcade uses the chapter paper with the same grain, charcoal ink and red accents as the cover, with the playfield filling the card and no grips

### Requirement: Direct card manipulation

The cards SHALL drift independently at rest and tilt toward a hovering mouse. A primary pointer drag SHALL follow both axes and retain ownership until release or cancellation. A drag SHALL switch games only on a committed sideways release. Each switch SHALL change depth once and leave chapter history untouched.

#### Scenario: Commit or return

- **WHEN** the visitor pulls the front card far enough sideways or flings it sideways
- **THEN** it clears the incoming card, passes behind it and springs into place
- **WHEN** a short, predominantly vertical or cancelled pull ends
- **THEN** the card returns to its original position without switching, tapping or turning the page

#### Scenario: Select without dragging

- **WHEN** the visitor taps the exposed edge, activates its switch button or presses Enter on the focused play surface
- **THEN** the next game comes forward and its name and controls are announced

#### Scenario: Reduced motion

- **WHEN** reduced motion is active
- **THEN** the card keeps its resting slant, follows direct input and resolves releases immediately, with drift, hover tilt, openings and decorative feedback disabled

### Requirement: Take over the visible round

An eligible direction or tap SHALL focus the play surface, end any opening animation and take over the current round. WASD and the arrows SHALL map to up, left, down and right. Stack and Trail SHALL use the dominant axis for a tap outside the central square. Bricks SHALL use horizontal position only. A centre tap SHALL take over without steering.

#### Scenario: First direction

- **WHEN** the visitor presses A or Left on the bare cover or focused play surface
- **THEN** the game receives the same left action immediately and the page stays put

#### Scenario: Tap during a switch

- **WHEN** a tap lands before the committed cards cross
- **THEN** the latest pending tap applies to the incoming game once it becomes frontmost
- **WHEN** a tap lands while that card is settling
- **THEN** the incoming game accepts it immediately

#### Scenario: Respect another input owner

- **WHEN** another control owns focus, a menu is open, text is being composed, Ctrl, Alt or Meta is held, or a drag or crossing is in progress
- **THEN** game shortcuts leave those keystrokes alone and never replay them later

### Requirement: Takeover feedback

With ordinary motion the first takeover SHALL show “Over to You!” above a combined WASD and arrow guide beside the front card. The caption and guide SHALL stay aligned with the card and fade together over 250 ms starting eight seconds after the first direction. The play surface SHALL expose accessible instructions, game name and score.

#### Scenario: Take over before steering

- **WHEN** the visitor taps the centre of the card
- **THEN** the caption and guide stay visible until the first direction starts the timer
- **AND** later directions highlight the corresponding keys while the guide is visible without restarting the timer or replaying the caption

#### Scenario: Take over with reduced motion

- **WHEN** the visitor takes control with reduced motion enabled
- **THEN** manual play starts with the status announcement and the animated hint stays hidden

### Requirement: Trail rules

Trail SHALL steer a four-cell starting trail on a 20 × 20 board, queue at most two perpendicular turns and advance every 160 ms in manual play. A pickup SHALL grow the trail by one, add one point and trigger directional feedback with ordinary motion.

#### Scenario: Turn, grow and finish

- **WHEN** a turn reaches a pickup
- **THEN** the next pickup occupies a free interior cell when possible, and manual play may use the outer margin
- **WHEN** the visitor requests a reversal
- **THEN** the trail keeps its accepted heading
- **WHEN** the head hits the boundary or its body, or fills the playable area
- **THEN** the round ends in a loss or a full-board win respectively

### Requirement: Stack rules

Stack SHALL move left and right, rotate clockwise on up and hard-drop on down. Manual gravity SHALL advance every 600 ms. Blocked descent SHALL lock the piece, clear full rows together, award ten points per row up to 999999 and promote the previewed piece.

#### Scenario: Drop a single piece

- **WHEN** a visitor presses Down or S or taps near the bottom of the card
- **THEN** the piece drops to the first obstruction and locks immediately
- **AND** holding the key leaves the next piece under normal gravity

#### Scenario: First clear

- **WHEN** a fresh Stack round runs unattended
- **THEN** the first piece takes four beats to line up with the opening in the bottom row
- **AND** on beat five it clears exactly one row, earns ten points and promotes the preview

#### Scenario: Steer during autoplay

- **WHEN** the automatic player chooses a move
- **THEN** it may slide one column or rotate once while descending one row on the same beat
- **AND** once aligned in the bottom eight rows it holds its position until the next beat, then drops and locks in one move
- **AND** taking over before this beat cancels the automatic drop and resumes manual gravity
- **AND** a piece that cannot descend locks and gives way to the preview

#### Scenario: Rotate, land and clear

- **WHEN** a turn or lateral move would overlap a settled cell or cross the board edge
- **THEN** the piece keeps its last legal pose
- **WHEN** the piece lands and completes a row
- **THEN** the rows above compact, the score updates and the cleared area receives visual feedback with ordinary motion
- **AND** a blocked spawn ends the round

### Requirement: Bricks rules

Bricks SHALL use a four-cell paddle and a red ball. Each brick cleared SHALL award one point. Clearing the wall SHALL win the round and a missed return SHALL end it.

#### Scenario: Wall opening and contact

- **WHEN** Bricks opens with motion enabled
- **THEN** the wall grows about a single centre and settles with a two-pixel gap on both axes
- **WHEN** the ball breaks a brick
- **THEN** the ball reflects at the contacted face and two pairs of strokes fan out from the brick on either side of the returning ball

#### Scenario: Take control during autoplay

- **WHEN** the visitor taps a side of the card or presses Left, Right, A or D during autoplay
- **THEN** the paddle starts sliding from its visible position, travels one cell in 80 ms and repeats like Stack’s horizontal controls
- **AND** the ball keeps moving at the same speed and bounces off the visible paddle

### Requirement: Round and chapter lifecycle

When a round ends, the game SHALL start the next round in the current mode. Manual control SHALL return to autoplay after 60 seconds of inactivity with no direction held. A committed chapter departure SHALL stop game updates and clear manual control.

#### Scenario: End a manual round

- **WHEN** a collision ends manual play
- **THEN** the board flashes twice with ordinary motion or restarts immediately with reduced motion
- **AND** the next round keeps manual control and the existing inactivity deadline

#### Scenario: Release focus or hide the document

- **WHEN** the visitor presses Escape on the card or moves focus away
- **THEN** held directions clear and manual control remains active until its normal timeout
- **WHEN** the document is hidden
- **THEN** simulation stops and hidden time produces no backlog of game steps

#### Scenario: Return to the cover

- **WHEN** the visitor leaves for a story and later returns
- **THEN** the selected game starts a fresh automatic round on the same front card
- **AND** its opening plays once the cover arrives, or the board appears immediately with reduced motion

#### Scenario: Cancel a chapter turn

- **WHEN** a turn away from the cover reverses before commitment
- **THEN** the ongoing round remains in place
