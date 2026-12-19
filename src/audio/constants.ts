import { NEUTRAL_LAYER_EQ, type EngineParams } from './types'

/** Classic solfeggio set (Hz) for the tone picker. */
export const SOLFEGGIO_FREQUENCIES = [
  174, 285, 396, 417, 528, 639, 741, 852, 963,
] as const

export type SolfeggioHz = (typeof SOLFEGGIO_FREQUENCIES)[number]

/**
 * Pitches offered for singing bowls and tuning forks (Hz): A2, the common
 * 128 Hz body fork, 136.1 Hz "OM", 174 Hz, middle-C 256 Hz, 432 and 528 Hz.
 */
export const RESONANCE_PITCHES = [110, 128, 136.1, 174, 256, 432, 528] as const

export const RESONANCE = {
  instruments: ['bowl', 'fork'] as const,
  pitchMin: 60,
  pitchMax: 1000,
  intervalMin: 5,
  intervalMax: 60,
  defaultInstrument: 'bowl' as const,
  defaultPitchHz: 136.1,
  defaultIntervalSec: 12,
} as const

export const GAIN = {
  masterDefault: 0.45,
  masterMax: 0.85,
  noiseDefault: 0.22,
  noiseMax: 0.55,
  brownNoiseDefault: 0.14,
  toneDefault: 0.12,
  toneMax: 0.4,
  beatDefault: 0.1,
  beatMax: 0.35,
  natureDefault: 0.2,
  natureMax: 0.45,
  resonanceDefault: 0.22,
  resonanceMax: 0.5,
} as const

export const FREQ = {
  carrierMin: 80,
  carrierMax: 2000,
  beatMin: 0.5,
  beatMax: 40,
  hpfMin: 20,
  hpfMax: 2000,
  lpfMin: 200,
  lpfMax: 16_000,
  solfeggioFineTuneHz: 12,
  defaultToneHz: 528,
  defaultBeatCarrierHz: 220,
  defaultBeatHz: 6,
  natureSounds: ['rain', 'shore', 'wind', 'forest'] as const,
  defaultNatureSound: 'rain' as const,
  defaultNatureBrightness: 0.5,
} as const

export const RAMP_SEC = {
  gain: 0.04,
  filter: 0.08,
  frequency: 0.05,
  fadeMin: 0.05,
} as const

export const DEFAULT_ENGINE_PARAMS: EngineParams = {
  masterGain: GAIN.masterDefault,
  fadeInSec: 4,
  fadeOutSec: 4,
  noise: {
    enabled: true,
    kind: 'pink',
    gain: GAIN.noiseDefault,
    highpassHz: 40,
    lowpassHz: 8000,
    eq: { ...NEUTRAL_LAYER_EQ },
  },
  tone: {
    enabled: true,
    frequencyHz: FREQ.defaultToneHz,
    gain: GAIN.toneDefault,
    mildDetuneCents: 0,
    eq: { ...NEUTRAL_LAYER_EQ },
  },
  beat: {
    enabled: false,
    mode: 'off',
    carrierHz: FREQ.defaultBeatCarrierHz,
    beatHz: FREQ.defaultBeatHz,
    gain: GAIN.beatDefault,
    pulseDepth: 0.85,
    headphonesAcknowledged: false,
    eq: { ...NEUTRAL_LAYER_EQ },
  },
  nature: {
    enabled: false,
    soundId: null,
    gain: GAIN.natureDefault,
    brightness: FREQ.defaultNatureBrightness,
    eq: { ...NEUTRAL_LAYER_EQ },
  },
  resonance: {
    enabled: false,
    instrument: RESONANCE.defaultInstrument,
    pitchHz: RESONANCE.defaultPitchHz,
    intervalSec: RESONANCE.defaultIntervalSec,
    gain: GAIN.resonanceDefault,
    eq: { ...NEUTRAL_LAYER_EQ },
  },
}
