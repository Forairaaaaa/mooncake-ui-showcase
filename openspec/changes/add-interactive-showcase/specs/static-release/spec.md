# Static release

## Purpose

Deliver the interactive collection as a reproducible static artifact that works under the Showcase repository path and remains readable if a runtime fails.

## ADDED Requirements

### Requirement: Independent project site

The release SHALL work from `/mooncake-ui-showcase/` on a static host without server rewrites or an application server. Local resources SHALL resolve under that base, including nested device assets, fonts, images, scripts and both WASM runtimes.

#### Scenario: Fresh visit under the project path

- **WHEN** the release is served below the project path with no files at the domain root and a visitor reloads `/mooncake-ui-showcase/#tab5`
- **THEN** the correct article and working demo load without a missing local resource, a root-level request for a site asset or an embedded workbench

#### Scenario: Read without client scripting

- **WHEN** JavaScript is disabled
- **THEN** cover text, case titles, articles, any authored figures, sources, chapter links and a link to the external Tab5 experience remain accessible in document order

### Requirement: Independent startup and recovery

The initial page SHALL present meaningful HTML before any game or device starts. Loading one runtime SHALL NOT be a prerequisite for reading or using the other chapter. A failed runtime SHALL leave a useful status and a retry path. Late completions SHALL NOT steal focus or start a departed chapter.

#### Scenario: Cover with blocked WASM

- **WHEN** a visitor opens the cover and the game binary request fails
- **THEN** the title, deck footprint, failure message, retry and chapter navigation remain usable, with no Tab5 binary requested until its chapter is entered

#### Scenario: Direct case visit and stale startup

- **WHEN** the visitor opens Tab5 directly and goes to the cover before its runtime finishes
- **THEN** the game download starts only on the cover, and the previous device cannot take input or start sound after departure

### Requirement: Checked, repeatable release

A fresh build SHALL use locked dependencies and identified upstream revisions, include applicable distribution notices, and check the staged artifact before deployment. Deployment SHALL require an explicit release action targeting this project. Failed checks SHALL leave the previous release intact.

#### Scenario: Verify a clean artifact

- **WHEN** the build runs from a fresh checkout with no sibling source directories
- **THEN** the release can be built and tested with its own dependencies and includes the shared game binary, the Tab5 site renderer and LCD host, local assets, notices including the pinned GSAP version and a record of source revisions

#### Scenario: Incomplete build or unavailable Pages

- **WHEN** a required resource or notice is missing, a smoke test fails or Pages is unavailable for the repository
- **THEN** the release reports the specific failure without replacing the live site or changing repository visibility
