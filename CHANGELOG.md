# Changelog

All notable changes to MeditateIt are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning](https://semver.org/), and each release has an annotated
`vX.Y.Z` tag on `main`. Versions before 1.1.0 were tagged and described
retroactively from the git history.

## [Unreleased]

## [1.7.0] — 2026-12-19

### Added

- Installed apps now update themselves. The app checks for a new release
  every 30 minutes, whenever it comes back to the foreground and when the
  device goes back online, then installs it in the background and switches
  over the next time nothing is playing. Before, an app left open or resumed
  from the background could keep running an old release until relaunched.
- Settings shows the app version, with a note that updates are automatic.
- A license (`LICENSE`): MeditateIt is © 2026 Marc Fors, all rights reserved.
  The source stays public to read and the app is free for personal use;
  copying, changing or reusing the code needs written permission. The Terms
  page has a new Ownership and license section.

## [1.6.0] — 2026-12-19

### Added

- **100 sound healing mixes.** 92 new presets join the 8 from 1.5.0, grouped
  by intention: Rest, Sleep, Clarity, Focus, Balance, Calm, Grounding,
  Renewal, Meditation and Release. Each pairs a singing bowl or tuning fork
  with a Solfeggio tone, a beat suited to the intention and a nature bed, and
  is named after what you hear, for example "Rest: 174 Hz bowl + 285 Hz".
- **6 more sound healing sessions** (sequences): Evening release, Morning
  renewal, Heart opening, Grounding, Deep meditation and Sleep sound bath.
- A **Sound healing** badge on every healing preset in the Home list, on the
  session screen and in the preset switcher. Searching for "sound healing"
  (in any language) finds them.

### Changed

- The session's preset switcher shows the generated healing mixes only for
  the intention you are already in, so it stays short. Home lists them all.

### Fixed

- The 8 sound healing presets from 1.5.0 showed English names in Spanish,
  Catalan, French and Portuguese.

## [1.5.0] — 2026-12-19

### Added

- **Bowls & forks**, a new sound layer in every session: synthesized Himalayan
  singing bowl or tuning fork strikes that ring out and fade. Pick the
  instrument, a pitch (110, 128, 136.1, 174, 256, 432 or 528 Hz) and how often
  it is struck (every 5 to 60 seconds). Bowls have the slow, wavering hum of a
  real bowl; forks ring with one clear pitch. Strikes keep their timing with
  the screen off, like the nature sounds.
- **Sound healing** category with 8 presets that combine bowls and forks with
  Solfeggio tones, beats and nature sounds, chosen by intention: Singing bowls,
  Tuning fork, Sound bath, Body ease (rest), Clear mind (clarity), Heart
  balance (emotional balance), Forest bowls and Solfeggio forks.
- **Sound healing journey** sequence: tuning fork arrival, then a sound bath,
  then Body ease.
- A short guide to sound healing on Home when the Sound healing category is
  selected, covering bowls, binaural beats, tuning forks, Solfeggio
  frequencies and nature sounds, and how to choose by intention.
- All new text in English, Spanish, Catalan, French and Portuguese.

### Changed

- Saved presets, sequences and backups now store the Bowls & forks layer.
  Ones saved by earlier versions still load, with the layer switched off.

## [1.4.0] — 2026-12-09

### Added

- Open MeditateIt in a given language with `?lang=` in the address (for
  example `https://marcfs31.github.io/MeditateIt/?lang=ca`). It applies to that
  visit only and isn't saved; choosing a language in Settings still saves it.
  Apps that show MeditateIt inside their own page use this to match their
  language.

### Changed

- CI runs on GitHub-hosted runners again. No Blacksmith runner serves this
  repository, so every CI job waited a day for one and was cancelled.

## [1.3.0] — 2026-12-05

### Added

- The Fors Corp logo in the footer ("Made by"), in all five languages. The
  wordmark follows the active theme, so it reads in light and dark themes.

## [1.2.0] — 2026-12-05

### Added

- 50 system presets, including the full Solfeggio set with Hz in titles,
  with strings in all five languages (from Fors-Corp/MeditateIt).
- `AGENTS.md` with the repo's commands, conventions and release rules.
- Changelog entries for every release back to 0.1.0.

### Changed

- CI runs lint, test and build on Blacksmith runners.
- README states the new catalog size (50 presets).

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

First public release, hosted on GitHub Pages.

### Added

- The app is published on GitHub Pages at `/MeditateIt/`, built and deployed
  by a workflow that lints, tests and builds on every push to `main`.
- Mobile-ready PWA chrome: an Install button in the header and a smarter
  service-worker update prompt.
- README with a feature list and a generated architecture diagram.

### Changed

- Header controls and the preset list use rounded chrome.

### Removed

- Vercel hosting. GitHub Pages is the only public host.

## [0.7.0] — 2026-11-11

### Added

- Language switch at the top of the app, with browser language auto-detect.
- Remaining UI strings and Hz helpers moved into the message catalog.
- Theme control in the header chrome.
- Vercel SPA config with security headers.

### Fixed

- Critical and High audit findings in i18n, privacy and EEG band names.
- The header shows the effective locale flag and a settings gear.
- The header language control is always visible; the duplicate language notes
  in Settings are gone.

## [0.6.0] — 2026-11-09

### Added

- Expanded system tracks, grouped into categories with search.

## [0.5.0] — 2026-11-09

### Added

- Light and dark themes plus named calm themes.
- Spanish, Catalan, French and Portuguese, with a live language preference.

## [0.4.0] — 2026-11-09

### Added

- Save, list and delete your own sequences, included in backups.
- English message catalog with stable error codes.
- Replay links on Home.
- Erase-all, session history retention and a clearer backup description.
- Audio resumes when the tab becomes visible again, Media Session gains Stop,
  and the noise worklet is hash-pinned.
- `npm test` check harness.

### Fixed

- Backup import and stored recipes are validated and bounded, so a crafted
  backup can't inject bad data.
- Focus is trapped in modals and the import control shows focus.
- Stricter CSP, accessible preset chips and a safer PWA update flow.
- Clinical-sounding copy softened; privacy and terms stubs added.
- Fraunces and Figtree fonts are self-hosted instead of loaded from Google.

## [0.3.0] — 2026-11-09

### Added

- Procedural nature layer: rain, shore, wind and forest.
- About 2 second crossfade when switching presets while playing, and Media
  Session controls.
- Noise generated in an AudioWorklet, plus offline PWA polish.
- Multi-stage sequence player with system templates.
- Backup export/import and session history.
- Per-layer 3-band EQ with session controls.

## [0.2.0] — 2026-11-09

### Added

- Installable PWA.
- Save your own presets from the session screen.

## [0.1.0] — 2026-11-09

### Added

- Vite + React + TypeScript app shell.
- Web Audio engine with noise, tone and binaural/isochronic beat layers.
- System preset recipes with local persistence.
- Home and live session screens wired to the audio engine and presets.

[Unreleased]: https://github.com/marcfs31/MeditateIt/compare/v1.7.0...HEAD
[1.7.0]: https://github.com/marcfs31/MeditateIt/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/marcfs31/MeditateIt/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/marcfs31/MeditateIt/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/marcfs31/MeditateIt/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/marcfs31/MeditateIt/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/marcfs31/MeditateIt/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/marcfs31/MeditateIt/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/marcfs31/MeditateIt/compare/v0.7.0...v1.0.0
[0.7.0]: https://github.com/marcfs31/MeditateIt/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/marcfs31/MeditateIt/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/marcfs31/MeditateIt/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/marcfs31/MeditateIt/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/marcfs31/MeditateIt/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/marcfs31/MeditateIt/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/marcfs31/MeditateIt/commits/v0.1.0
