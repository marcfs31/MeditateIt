/**
 * Generated sound healing mixes.
 *
 * Each intention (rest, clarity, balance, …) has a fixed palette: which
 * instrument (singing bowl or tuning fork), which pitches, which Solfeggio
 * tones, which beat and which nature beds suit it. Mixes are the pitch × tone
 * combinations of that palette, so every mix in an intention differs by what
 * you actually hear, and names stay short and predictable:
 * "Rest: 174 Hz bowl + 285 Hz".
 *
 * This file is pure data (no i18n import). Localized names and blurbs are
 * built from {@link getHealingMixSpec} in `src/i18n`.
 */

import type { PresetCategoryId } from './categories.ts'
import type {
  BeatMode,
  NatureSoundId,
  NoiseKind,
  Preset,
  ResonanceInstrument,
  SessionRecipe,
} from './types.ts'

export const HEALING_INTENTIONS = [
  'rest',
  'sleep',
  'clarity',
  'focus',
  'balance',
  'calm',
  'grounding',
  'renewal',
  'meditation',
  'release',
] as const

export type HealingIntention = (typeof HEALING_INTENTIONS)[number]

interface IntentionPalette {
  instrument: ResonanceInstrument
  pitches: readonly number[]
  tones: readonly number[]
  /** `off` = no beat layer. */
  beat: { mode: BeatMode; hz: number; carrierHz: number }
  /** Cycled across the intention's mixes; `null` = no nature bed. */
  natures: readonly (NatureSoundId | null)[]
  noise: { kind: NoiseKind; highpassHz: number; lowpassHz: number }
  intervalSec: number
  durationSec: number | null
  categories: readonly PresetCategoryId[]
  /** How many mixes this intention contributes. */
  count: number
}

const PALETTES: Record<HealingIntention, IntentionPalette> = {
  rest: {
    instrument: 'bowl',
    pitches: [110, 128, 136.1, 174, 256],
    tones: [174, 285],
    beat: { mode: 'isochronic', hz: 3, carrierHz: 180 },
    natures: ['rain', 'shore', 'wind'],
    noise: { kind: 'brown', highpassHz: 20, lowpassHz: 450 },
    intervalSec: 16,
    durationSec: 30 * 60,
    categories: ['healing', 'sleep'],
    count: 9,
  },
  sleep: {
    instrument: 'bowl',
    pitches: [110, 128, 136.1],
    tones: [174, 285, 396],
    beat: { mode: 'binaural', hz: 2, carrierHz: 180 },
    natures: ['rain', 'shore', 'wind'],
    noise: { kind: 'brown', highpassHz: 20, lowpassHz: 350 },
    intervalSec: 20,
    durationSec: 45 * 60,
    categories: ['healing', 'sleep', 'beats'],
    count: 9,
  },
  clarity: {
    instrument: 'fork',
    pitches: [256, 432, 528],
    tones: [741, 852, 963],
    beat: { mode: 'isochronic', hz: 10, carrierHz: 240 },
    natures: ['forest', 'wind', null],
    noise: { kind: 'pink', highpassHz: 60, lowpassHz: 6000 },
    intervalSec: 10,
    durationSec: 15 * 60,
    categories: ['healing', 'focus'],
    count: 9,
  },
  focus: {
    instrument: 'fork',
    pitches: [128, 256, 528],
    tones: [528, 741, 417],
    beat: { mode: 'binaural', hz: 14, carrierHz: 260 },
    natures: [null, 'forest', 'rain'],
    noise: { kind: 'pink', highpassHz: 60, lowpassHz: 5500 },
    intervalSec: 12,
    durationSec: 25 * 60,
    categories: ['healing', 'focus', 'beats'],
    count: 9,
  },
  balance: {
    instrument: 'bowl',
    pitches: [174, 256, 432],
    tones: [639, 528, 417],
    beat: { mode: 'binaural', hz: 7, carrierHz: 210 },
    natures: ['wind', 'shore', 'forest'],
    noise: { kind: 'pink', highpassHz: 40, lowpassHz: 4500 },
    intervalSec: 13,
    durationSec: 20 * 60,
    categories: ['healing', 'calm', 'beats'],
    count: 9,
  },
  calm: {
    instrument: 'bowl',
    pitches: [136.1, 174, 256],
    tones: [396, 417, 639],
    beat: { mode: 'isochronic', hz: 8, carrierHz: 200 },
    natures: ['shore', 'rain', 'forest'],
    noise: { kind: 'pink', highpassHz: 40, lowpassHz: 5000 },
    intervalSec: 12,
    durationSec: 15 * 60,
    categories: ['healing', 'calm'],
    count: 9,
  },
  grounding: {
    instrument: 'bowl',
    pitches: [110, 128, 136.1],
    tones: [174, 396, 285],
    beat: { mode: 'off', hz: 6, carrierHz: 220 },
    natures: ['forest', 'rain', 'wind'],
    noise: { kind: 'brown', highpassHz: 20, lowpassHz: 600 },
    intervalSec: 15,
    durationSec: 20 * 60,
    categories: ['healing', 'nature'],
    count: 9,
  },
  renewal: {
    instrument: 'fork',
    pitches: [432, 528, 256],
    tones: [417, 528, 963],
    beat: { mode: 'isochronic', hz: 12, carrierHz: 240 },
    natures: ['shore', 'forest', 'wind'],
    noise: { kind: 'pink', highpassHz: 80, lowpassHz: 7000 },
    intervalSec: 9,
    durationSec: 10 * 60,
    categories: ['healing', 'tones'],
    count: 9,
  },
  meditation: {
    instrument: 'bowl',
    pitches: [110, 136.1, 174, 256],
    tones: [963, 852, 528],
    beat: { mode: 'binaural', hz: 6, carrierHz: 200 },
    natures: [null, 'wind', 'shore'],
    noise: { kind: 'brown', highpassHz: 20, lowpassHz: 700 },
    intervalSec: 14,
    durationSec: null,
    categories: ['healing', 'calm', 'beats'],
    count: 10,
  },
  release: {
    instrument: 'bowl',
    pitches: [128, 174, 256, 432],
    tones: [396, 417, 285],
    beat: { mode: 'binaural', hz: 5, carrierHz: 190 },
    natures: ['rain', 'shore', 'wind'],
    noise: { kind: 'brown', highpassHz: 20, lowpassHz: 500 },
    intervalSec: 15,
    durationSec: 20 * 60,
    categories: ['healing', 'calm', 'beats'],
    count: 10,
  },
}

/** Everything a localized name / blurb needs, by preset id. */
export interface HealingMixSpec {
  id: string
  intention: HealingIntention
  instrument: ResonanceInstrument
  pitchHz: number
  toneHz: number
  intervalSec: number
  beatMode: BeatMode
  beatHz: number
  nature: NatureSoundId | null
}

const STABLE_UPDATED_AT = '2026-12-19T00:00:00.000Z'

function buildSpecs(): HealingMixSpec[] {
  const specs: HealingMixSpec[] = []
  for (const intention of HEALING_INTENTIONS) {
    const p = PALETTES[intention]
    const combos: [number, number][] = []
    for (const pitch of p.pitches) {
      for (const tone of p.tones) combos.push([pitch, tone])
    }
    if (combos.length < p.count) {
      throw new Error(`healing palette ${intention} has too few combinations`)
    }
    // Spread picks across the grid so the first mixes aren't all one pitch.
    const step = combos.length / p.count
    for (let i = 0; i < p.count; i++) {
      const [pitchHz, toneHz] = combos[Math.floor(i * step)]
      specs.push({
        id: `heal-${intention}-${i + 1}`,
        intention,
        instrument: p.instrument,
        pitchHz,
        toneHz,
        // Small per-mix variation in pace keeps neighbours from feeling cloned.
        intervalSec: p.intervalSec + ((i % 3) - 1) * 2,
        beatMode: p.beat.mode,
        beatHz: p.beat.hz,
        nature: p.natures[i % p.natures.length],
      })
    }
  }
  return specs
}

export const HEALING_MIX_SPECS: readonly HealingMixSpec[] = Object.freeze(
  buildSpecs(),
)

const SPEC_BY_ID = new Map(HEALING_MIX_SPECS.map((s) => [s.id, s]))

export function getHealingMixSpec(id: string): HealingMixSpec | undefined {
  return SPEC_BY_ID.get(id)
}

const INTENTION_EN: Record<HealingIntention, string> = {
  rest: 'Rest',
  sleep: 'Sleep',
  clarity: 'Clarity',
  focus: 'Focus',
  balance: 'Balance',
  calm: 'Calm',
  grounding: 'Grounding',
  renewal: 'Renewal',
  meditation: 'Meditation',
  release: 'Release',
}

/** English fallback name (catalogs localize it). */
export function englishHealingMixName(spec: HealingMixSpec): string {
  return `${INTENTION_EN[spec.intention]}: ${spec.pitchHz} Hz ${spec.instrument} + ${spec.toneHz} Hz`
}

function recipeFor(spec: HealingMixSpec, index: number): SessionRecipe {
  const p = PALETTES[spec.intention]
  const beatOn = spec.beatMode !== 'off'
  // Gentle, index-based gain variation (stays well inside layer limits).
  const wobble = ((index % 4) - 1.5) * 0.01
  return {
    noise: { enabled: true, ...p.noise },
    tone: {
      enabled: true,
      frequencyHz: spec.toneHz,
      solfeggioId: String(spec.toneHz),
      mildDetuneCents: index % 2 === 0 ? 2 : 0,
    },
    beat: {
      enabled: beatOn,
      mode: spec.beatMode,
      carrierHz: p.beat.carrierHz,
      beatHz: spec.beatHz,
      pulseDepth: 0.55,
    },
    nature: {
      enabled: spec.nature != null,
      soundId: spec.nature,
      brightness: 0.45,
    },
    resonance: {
      enabled: true,
      instrument: spec.instrument,
      pitchHz: spec.pitchHz,
      intervalSec: spec.intervalSec,
    },
    gains: {
      noise: 0.13 + wobble,
      tone: 0.07,
      beat: beatOn ? 0.09 : 0,
      nature: spec.nature != null ? 0.14 + wobble : 0,
      resonance: 0.27 - wobble,
    },
    fadeInSec: 8,
    fadeOutSec: 16,
  }
}

/** The generated healing mixes as system presets. */
export const HEALING_MIX_PRESETS: readonly Preset[] = Object.freeze(
  HEALING_MIX_SPECS.map((spec, index) => {
    const p = PALETTES[spec.intention]
    return {
      id: spec.id,
      name: englishHealingMixName(spec),
      source: 'system' as const,
      defaultDurationSec: p.durationSec,
      updatedAt: STABLE_UPDATED_AT,
      recipe: recipeFor(spec, index),
      categories: p.categories,
      tags: [
        'sound healing',
        spec.intention,
        spec.instrument === 'bowl' ? 'singing bowl' : 'tuning fork',
        `${spec.pitchHz}`,
        `${spec.toneHz}`,
        ...(spec.nature ? [spec.nature] : []),
        ...(spec.beatMode !== 'off' ? [spec.beatMode] : []),
      ],
    }
  }),
)
