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

An eligible vertical wheel or touch gesture SHALL drive a single circular clip on the higher-index chapter, centered on the lower-right page count. Each chapter SHALL keep its internal layout and typography in place throughout the reveal. The incoming background SHALL fill every corner before settling. Reversing the scroll SHALL retrace the same transition. The masthead and count SHALL remain readable.

#### Scenario: Scrub between cover and Tab5

- **WHEN** forward scrolling begins on the cover
- **THEN** the pale blue chapter expands over the cover as one surface, the count changes halfway through and the settled page reads 2/2

#### Scenario: Reverse or resize before committing

- **WHEN** the visitor partially reveals Tab5, resizes the viewport and scrolls back to the cover
- **THEN** the reveal stays anchored, retracts without flashing a rectangular edge and restores the original chapter without adding a history entry or enabling two input targets

### Requirement: One owner for each interaction

A pointer sequence SHALL retain its initial owner until release or cancellation. Game keys, device input, text selection, links, browser shortcuts and page navigation SHALL remain independent. Page input SHALL support continuous travel across chapters with an interval of fully visible content between reveals.

#### Scenario: Captured gesture crosses a boundary

- **WHEN** a card drag or device interaction leaves its bounds, crosses the article and ends or is cancelled
- **THEN** it neither selects article text nor changes chapters, and the next independent page gesture works

#### Scenario: Read through the last paragraph

- **WHEN** wheel or touch input begins in a settled chapter's article with room to scroll in that direction
- **THEN** the article retains that gesture through its inertial tail, including when it reaches an edge
- **AND** a fresh outward gesture at the edge or a gesture on a note that fits controls the chapter transition immediately
- **AND** a new gesture in the margins controls chapter progress independently of the reading offset

#### Scenario: Cross the article during a turn

- **WHEN** the pointer or a new swipe lands over either article during an active or paused transition
- **THEN** the chapter timeline retains control and both reading offsets remain unchanged until the destination settles or the turn is cancelled

#### Scenario: Reach the outer limits

- **WHEN** the visitor scrolls up from the cover or down past the final case
- **THEN** the site keeps that chapter active without wrapping, reloading or queuing an additional transition

### Requirement: Addressable and accessible navigation

Each settled chapter SHALL have a stable fragment address. Direct links, Back and Forward, the chapter menu and Page Up/Down SHALL work without dragging or using the wheel. The page count SHALL be a passive label. Only the current chapter SHALL expose interactive controls in the enhanced view.

#### Scenario: Open a repository

- **WHEN** a visitor follows the MooncakeUI wordmark or the GitHub icon on the settled cover
- **THEN** the wordmark opens [MooncakeUI](https://github.com/Forairaaaaa/mooncake-ui) and the GitHub link opens [the showcase](https://github.com/Forairaaaaa/mooncake-ui-showcase) in a new tab
- **AND** the original tab stays on the cover
- **WHEN** a visitor selects the wordmark on another chapter or during a page turn
- **THEN** the site returns to the cover in the same tab

#### Scenario: Stable first paint and navigation

- **WHEN** the site opens or reloads at a chapter fragment while scripts or fonts are delayed
- **THEN** the selected chapter occupies its final layout before enhancement and the browser title remains “MooncakeUI showcase”
- **WHEN** the visitor opens the chapter menu
- **THEN** its links appear beneath the current chapter label on matching paper, with the current link highlighted and the masthead in place
- **AND** Escape closes the menu and returns focus to its label

#### Scenario: Follow and revisit a case

- **WHEN** a visitor opens the Tab5 fragment, reads part of the essay, returns to the cover and uses Back
- **THEN** Tab5 is restored with the saved reading position and a consistent count, and no duplicate history entry is pushed

#### Scenario: Invalid link or keyboard-only navigation

- **WHEN** a visitor opens an unknown chapter and uses Tab and Enter to advance
- **THEN** the site starts on the cover, shows visible focus, advances to the first published case and announces its title and position once

#### Scenario: Reduced motion

- **WHEN** reduced motion is requested before or during a transition
- **THEN** the site settles on one chapter without further circle animation, and all navigation and game controls remain usable
