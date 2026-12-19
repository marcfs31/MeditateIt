/** Domain types for session recipes and presets (MVP data model). */

import type { PresetCategoryId } from './categories.ts'
import type { ThemeId } from '../theme/ids.ts'

export type { ThemeId }
export type { PresetCategoryId }

export type NoiseKind = 'white' | 'pink' | 'brown'
export type BeatMode = 'off' | 'binaural' | 'isochronic'
export type PresetSource = 'system' | 'user'

export interface LayerGains {
  /** 0–1 capped */
  noise: number
  tone: number
  beat: number
  nature: number
  /**
   * Sound healing layer (bowls / forks). Optional so recipes saved before
   * 1.5.0 still load; {@link normalizeRecipe} always fills it in.
   */
  resonance?: number
}

/**
 * Per-layer 3-band EQ in dB. Omit or leave at 0 for a transparent chain.
 * Values outside −12…+12 are clamped in the audio engine.
 */
export interface LayerEqParams {
  lowDb: number
  midDb: number
  highDb: number
}

export const NEUTRAL_LAYER_EQ: Readonly<LayerEqParams> = {
  lowDb: 0,
  midDb: 0,
  highDb: 0,
}

export interface NoiseParams {
  kind: NoiseKind
  highpassHz?: number
  lowpassHz?: number
  /** Omit → neutral (0 / 0 / 0) */
  eq?: LayerEqParams
}

export interface ToneParams {
  /** Solfeggio catalog or custom Hz */
  frequencyHz: number
  /** e.g. "528" */
  solfeggioId?: string
  mildDetuneCents?: number
  /** Omit → neutral (0 / 0 / 0) */
  eq?: LayerEqParams
}

export interface BeatParams {
  mode: BeatMode
  carrierHz: number
  /** Difference (binaural) or pulse rate (isochronic) */
  beatHz: number
  /** Isochronic pulse depth 0–1 */
  pulseDepth?: number
  /** Omit → neutral (0 / 0 / 0) */
  eq?: LayerEqParams
}

export type NatureSoundId = 'rain' | 'shore' | 'wind' | 'forest'

export interface NatureParams {
  /**
   * Procedural bed id — `"rain" | "shore" | "wind" | "forest"`.
   * `null` + enabled falls back to rain in the audio engine.
   */
  soundId: NatureSoundId | null
  /** 0–1 high-shelf brightness; omit → engine default 0.5 */
  brightness?: number
  /** Omit → neutral (0 / 0 / 0) */
  eq?: LayerEqParams
}

/** Struck resonant instruments for the sound healing layer. */
export type ResonanceInstrument = 'bowl' | 'fork'

export interface ResonanceParams {
  /** `"bowl"` (Himalayan singing bowl) or `"fork"` (tuning fork). */
  instrument: ResonanceInstrument
  /** Fundamental pitch in Hz (60–1000). */
  pitchHz: number
  /** Average seconds between strikes (5–60). */
  intervalSec: number
  /** Omit → neutral (0 / 0 / 0) */
  eq?: LayerEqParams
}

export interface SessionRecipe {
  noise: NoiseParams & { enabled: boolean }
  tone: ToneParams & { enabled: boolean }
  beat: BeatParams & { enabled: boolean }
  nature: NatureParams & { enabled: boolean }
  /**
   * Sound healing layer. Optional so older saved recipes and backups stay
   * valid; {@link normalizeRecipe} fills a disabled default when missing.
   */
  resonance?: ResonanceParams & { enabled: boolean }
  gains: LayerGains
  fadeInSec: number
  fadeOutSec: number
}

export interface Preset {
  id: string
  name: string
  source: PresetSource
  recipe: SessionRecipe
  /** null = open-ended */
  defaultDurationSec: number | null
  /** ISO timestamp */
  updatedAt: string
  /**
   * Browse categories (system presets). User presets may omit.
   * At least one category on every system template.
   */
  categories?: readonly PresetCategoryId[]
  /** Optional light search tags (case-insensitive match on Home). */
  tags?: readonly string[]
}

export interface UserPrefs {
  lastPresetId: string | null
  lastRecipe: SessionRecipe | null
  masterVolume: number
  /** Default fade-in when starting without a recipe fade override */
  defaultFadeInSec: number
  /** Default fade-out on stop / timer end */
  defaultFadeOutSec: number
  preferHeadphonesAck: boolean
  reduceMotion: boolean
  defaultDurationSec: number | null
  /**
   * Saved theme id, or null to follow the OS color scheme.
   * Named extras (dusk / mist / forest) always win over system.
   */
  themeId: ThemeId | null
  /**
   * UI locale preference (`en` | `es` | `ca` | `fr` | `pt`).
   * `null` = follow the browser language when supported, else `en`.
   */
  locale: string | null
}
