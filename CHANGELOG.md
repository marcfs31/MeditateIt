# Changelog

All notable changes to MeditateIt are listed here. Versions follow
[Semantic Versioning](https://semver.org/), and each release is tagged
`vX.Y.Z` on `main`.

## [Unreleased]

### Added

- 50 system presets, including Solfeggio Hz tones, with strings in all five
  languages (from Fors-Corp/MeditateIt).

### Changed

- CI runs lint, test and build on Blacksmith runners.

## [1.1.0] — 2026-12-05

### Fixed

- Audio no longer goes silent when you press Play again while the pause
  fade-out is still running. A stale per-layer teardown timer used to fire
  after the restart and stop the new sound while the button showed "Pause".
- Skipping two sequence stages quickly no longer leaves the sequence silent
  (same cause).
- The session timer keeps counting down after you turn "open-ended" off
  mid-session, so the session stops on time again.
- Replaying a session after its timer ran out reuses the length you picked
  instead of the preset's default.
- Audio keeps playing with the screen off on iOS and Android (#1, #2).

### Added

- Binaural presets in the session player now ask about headphones before the
  first play, like sequences. The dialog offers "Use speakers instead", which
  swaps binaural beats for speaker-safe isochronic pulses.
- On sequences, Cancel in the headphone dialog no longer starts binaural
  playback anyway.
- Your saved presets appear in the session's preset switcher.
- A "Page not found" screen for unknown addresses instead of an empty page.
- CI workflow that lints, tests and builds every pull request.
- Regression check for restarting a layer during its fade-out.

### Changed

- README now states the real catalog size (23 presets, 3 sequences).
- `package.json` version now matches the release tags.

## [1.0.0] — 2026-11-19

First public release on GitHub Pages. Earlier pre-releases are tagged
`v0.1.0` to `v0.7.0`.
