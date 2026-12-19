# Playable deck

## Purpose

Let visitors discover and play small MooncakeUI games on the cover while keeping each board independent of card motion and chapter navigation.

## ADDED Requirements

### Requirement: Playable MooncakeUI surfaces

The first release SHALL provide a violet trail game and a blue falling-block game rendered by MooncakeUI compiled to WebAssembly. Each front card SHALL display a real initial board before play. Only the front board SHALL receive gameplay input or advance its simulation.

#### Scenario: First visit

- **WHEN** the game module becomes ready on the cover
- **THEN** the violet card displays a short segmented trail and a contrasting pickup, the offset blue card is partly visible behind it and waiting does not cost a life

#### Scenario: Play a second board

- **WHEN** the visitor brings the blue card to the front and plays
- **THEN** the falling piece, next-piece preview and score reflect that game, while the violet board and score remain unchanged

### Requirement: Direct card manipulation

Idle cards SHALL float subtly and independently, settle for play and follow a horizontal drag with a small tilt. Releasing a committed drag SHALL bring the next card forward once. Short or cancelled drags SHALL restore the original order. Keyboard and touch users SHALL have a non-drag selection action.

#### Scenario: Commit and cancel

- **WHEN** the visitor pulls the front card sideways past the release threshold and lets go
- **THEN** that card moves behind its neighbor, the new front settles and the chapter does not change
- **WHEN** the next drag is cancelled or released below threshold at low speed
- **THEN** the current card returns to its resting pose without changing the board or triggering a click

#### Scenario: Touch and keyboard alternatives

- **WHEN** a visitor taps the switch control or activates it with Enter or Space
- **THEN** the same switch occurs once and the new game name and controls are available without hover

#### Scenario: Reduced motion with direct manipulation

- **WHEN** reduced motion is enabled and the visitor changes cards
- **THEN** idle drift and automatic tilt are absent, direct dragging still tracks the pointer and the final order is applied without an animated throw

### Requirement: Equivalent direction controls

The ready front card SHALL accept W/A/S/D and Up/Left/Down/Right respectively. The first eligible direction SHALL start or resume play and apply the requested action. A concise hint and accessible touch controls SHALL expose the same actions. Consumed arrow keys SHALL leave the page in place.

#### Scenario: First move from the cover

- **WHEN** the ready cover itself or its active game has focus and the visitor presses A or Left
- **THEN** the front game applies the same legal left action without a preliminary click, a card switch or a chapter scroll

#### Scenario: Respect another input owner

- **WHEN** focus is on an unrelated control, an editable field or another chapter, a browser modifier is held, text composition is active or the deck is in motion
- **THEN** game shortcuts do not consume those keystrokes or replay them later

#### Scenario: Touch-only play

- **WHEN** the visitor taps a direction on the touch controls
- **THEN** only that direction reaches the front game and no card drag or page transition starts

### Requirement: Trail rules

The trail SHALL move one cell per tick, eat pickups to grow and score, reject an immediate reversal, and end on boundary or body collision. Pickups SHALL occupy free cells. Filling the board SHALL end in a win.

#### Scenario: Turn, grow and finish

- **WHEN** a turn reaches a pickup
- **THEN** the trail grows by one, the score increases and the next pickup appears in a free cell or the full board wins
- **WHEN** the player requests the opposite direction while moving or steers into a wall
- **THEN** reversal is ignored and a wall collision stops the game with its result visible

### Requirement: Falling-block rules

The second game SHALL move the piece left or right with A/D, rotate clockwise with W and soft-drop with S, with equivalent arrows. Gravity SHALL settle pieces, clear complete rows and increase the score. A blocked spawn SHALL end the round.

#### Scenario: Rotate, land and clear

- **WHEN** a move would overlap a settled cell or cross the board edge
- **THEN** the piece retains its last legal pose
- **WHEN** a piece lands and completes a row
- **THEN** the row clears, higher cells descend, the score updates and the previewed piece takes its turn unless its spawn is blocked

### Requirement: Game state and interruptions

Games SHALL pause on deck drag, loss of gameplay focus, chapter exit, window blur or a hidden document. The site SHALL clear held keys and preserve each board during the current visit. A visible restart action SHALL reset only the selected board. Escape SHALL pause play and allow normal focus navigation.

#### Scenario: Resume safely

- **WHEN** the visitor holds a direction, switches away, waits and returns
- **THEN** the board is paused at its saved state with no accumulated ticks or stuck direction until an eligible action resumes it

#### Scenario: Restart after a loss

- **WHEN** a round ends and the visitor activates Restart
- **THEN** the selected game returns to a ready initial board with zero score while the other game retains its state
