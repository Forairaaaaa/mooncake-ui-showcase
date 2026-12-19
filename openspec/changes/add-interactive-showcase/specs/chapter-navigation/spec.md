# Chapter navigation

## Purpose

Let visitors move between a playable cover and individually addressable design stories without losing their reading position or accidentally navigating during an interaction.

## ADDED Requirements

### Requirement: Cover and chapter identity

The site SHALL open on a white cover with a two-line offset MooncakeUI showcase title, a playable deck below the first line on the left, a small centered masthead and a lower-right page count. Published cases SHALL follow the cover in editorial order. The count SHALL include the cover exactly once.

#### Scenario: Two playable states share an address

- **WHEN** only Tab5 is published and a visitor switches games on the cover
- **THEN** the count remains 1/2, the cover address stays unchanged and no history entry is added

#### Scenario: Publish another case

- **WHEN** a third chapter is published after Tab5
- **THEN** the count becomes 1/3 on the cover and 2/3 on Tab5, and the third chapter is reachable in both directions without exposing drafts

### Requirement: Reversible transition from the page count

Ordinary vertical scrolling outside a claimed interaction SHALL drive a continuous circular reveal centered on the lower-right page count. The incoming background SHALL fill every corner before settling. Reversing the scroll SHALL retrace the same transition. The masthead and count SHALL remain readable.

#### Scenario: Scrub between cover and Tab5

- **WHEN** forward scrolling begins on the cover
- **THEN** the deck recedes, a pale blue circle grows from the count, the old title gives way to the device and new type, and the settled page reads 2/2 for the two-chapter release

#### Scenario: Reverse or resize before committing

- **WHEN** the visitor partially reveals Tab5, resizes the viewport and scrolls back to the cover
- **THEN** the reveal stays anchored, retracts without flashing a rectangular edge and restores the original chapter without adding a history entry or enabling two input targets

### Requirement: One owner for each interaction

A pointer sequence SHALL retain its initial owner until release or cancellation. Game keys, device input, text selection, links, browser shortcuts and page navigation SHALL remain independent. A single wheel or touch gesture SHALL commit at most one adjacent chapter, including inertial events.

#### Scenario: Captured gesture crosses a boundary

- **WHEN** a card drag or device interaction leaves its bounds, crosses the article and ends or is cancelled
- **THEN** it neither selects article text nor changes chapters, and the next independent page gesture works

#### Scenario: Read through the last paragraph

- **WHEN** a long article can scroll in the requested direction
- **THEN** the article consumes the gesture, including its momentum at the edge, while a subsequent outward gesture at that edge can navigate to the adjacent chapter

#### Scenario: Reach the outer limits

- **WHEN** the visitor scrolls up from the cover or down past the final case
- **THEN** the site keeps that chapter active without wrapping, reloading or queuing an additional transition

### Requirement: Addressable and accessible navigation

Each settled chapter SHALL have a stable fragment address. Direct links, Back and Forward, explicit previous and next controls, a return to the cover and keyboard navigation SHALL work without dragging or using the wheel. Only the current chapter SHALL expose interactive controls in the enhanced view.

#### Scenario: Follow and revisit a case

- **WHEN** a visitor opens the Tab5 fragment, reads part of the essay, returns to the cover and uses Back
- **THEN** Tab5 is restored with the saved reading position and a consistent count, and no duplicate history entry is pushed

#### Scenario: Invalid link or keyboard-only navigation

- **WHEN** a visitor opens an unknown chapter and uses Tab and Enter to advance
- **THEN** the site starts on the cover, shows visible focus, advances to the first published case and announces its title and position once

#### Scenario: Reduced motion

- **WHEN** reduced motion is requested before or during a transition
- **THEN** chapter changes resolve without expanding masks, parallax or staggered text, and all navigation and game controls remain usable
