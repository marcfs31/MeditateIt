/**
 * Pure strike recipes for the sound healing layer (no Web Audio here, so the
 * shape is checkable in Node).
 *
 * Singing bowl: a few inharmonic partials (roughly 1 : 2.7 : 5.2 : 8.3, the
 * spread measured on Himalayan bowls). Each partial is a slightly detuned
 * pair, which gives the slow "wah-wah" beating bowls are known for. Higher
 * partials die away sooner, so the strike starts bright and settles into
 * the low hum.
 *
 * Tuning fork: an almost pure sine with a long ring, plus the brief metallic
 * "clang" partial (~6.3×) that vanishes in a fraction of a second.
 */

import { RESONANCE } from './constants'
import { clamp } from './ramp'
import type { ResonanceInstrument } from './types'

export interface StrikePartial {
  /** Partial frequency in Hz. */
  hz: number
  /** Peak amplitude (all partials of one strike sum to ≤ 1). */
  amp: number
  /** Seconds from peak to −60 dB. */
  decaySec: number
  /**
   * Hz offset of the paired oscillator that beats against this partial.
   * 0 = single oscillator.
   */
  beatHz: number
}

export interface StrikeShape {
  /** Seconds from strike to peak (mallet softness). */
  attackSec: number
  partials: StrikePartial[]
}

interface PartialSpec {
  ratio: number
  amp: number
  decaySec: number
  beatHz: number
}

const BOWL: readonly PartialSpec[] = [
  { ratio: 1, amp: 1, decaySec: 22, beatHz: 0.6 },
  { ratio: 2.71, amp: 0.55, decaySec: 13, beatHz: 1.1 },
  { ratio: 5.15, amp: 0.26, decaySec: 7, beatHz: 1.7 },
  { ratio: 8.27, amp: 0.11, decaySec: 4, beatHz: 2.3 },
]

const FORK: readonly PartialSpec[] = [
  { ratio: 1, amp: 1, decaySec: 14, beatHz: 0 },
  { ratio: 6.27, amp: 0.16, decaySec: 0.35, beatHz: 0 },
]

/** Strike peaks stay well under the soft limiter when several overlap. */
const STRIKE_HEADROOM = 0.6
/** Partials above this are dropped (inaudible / aliasing risk). */
const MAX_PARTIAL_HZ = 12_000

export function clampResonancePitch(hz: number): number {
  return clamp(hz, RESONANCE.pitchMin, RESONANCE.pitchMax)
}

export function clampResonanceInterval(sec: number): number {
  return clamp(sec, RESONANCE.intervalMin, RESONANCE.intervalMax)
}

/**
 * Partials for one strike. Ring time is capped to a few strike intervals so
 * fast repeats don't pile up dozens of voices.
 */
export function strikeShape(
  instrument: ResonanceInstrument,
  pitchHz: number,
  intervalSec: number,
): StrikeShape {
  const pitch = clampResonancePitch(pitchHz)
  const maxRing = clampResonanceInterval(intervalSec) * 3
  const specs = instrument === 'fork' ? FORK : BOWL
  const kept = specs.filter((p) => pitch * p.ratio <= MAX_PARTIAL_HZ)
  const total = kept.reduce((sum, p) => sum + p.amp, 0) || 1
  return {
    attackSec: instrument === 'fork' ? 0.004 : 0.012,
    partials: kept.map((p) => ({
      hz: pitch * p.ratio,
      amp: (p.amp / total) * STRIKE_HEADROOM,
      decaySec: Math.min(p.decaySec, maxRing),
      beatHz: p.beatHz,
    })),
  }
}

/** Next gap between strikes: the set interval ±15 %, never machine-even. */
export function nextStrikeDelaySec(
  intervalSec: number,
  random: () => number = Math.random,
): number {
  return clampResonanceInterval(intervalSec) * (0.85 + random() * 0.3)
}
