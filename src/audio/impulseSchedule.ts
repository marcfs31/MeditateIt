/**
 * Lookahead planning for sparse nature impulses (rain drops, chirps, …).
 *
 * Firing each impulse from its own `setTimeout` breaks with the screen off:
 * background timers are throttled to ~1 Hz (or frozen for a while), so rain
 * thins out to one drop a second. Instead a slow pump schedules every impulse
 * due in the next few seconds at exact `AudioContext` times, which the audio
 * thread plays on time no matter how late the next timer fires.
 */

/** How far ahead impulses are scheduled (must exceed background timer gaps). */
export const IMPULSE_LOOKAHEAD_SEC = 3
/** Pump interval while visible; throttled timers just fire less often. */
export const IMPULSE_PUMP_MS = 250
/** Behind by more than this (timers were frozen) → restart from now, no burst. */
const MAX_LAG_SEC = 0.25
/** Safety cap per pump. */
const MAX_PER_PUMP = 256

export interface ImpulsePlan {
  /** Context times to start an impulse at, ascending. */
  times: number[]
  /** Time of the first impulse not yet scheduled. */
  nextAt: number
}

export function planImpulses(
  nextAt: number,
  now: number,
  nextDelaySec: () => number,
  lookaheadSec: number = IMPULSE_LOOKAHEAD_SEC,
): ImpulsePlan {
  let at = nextAt < now - MAX_LAG_SEC ? now + 0.05 : Math.max(nextAt, now)
  const horizon = now + lookaheadSec
  const times: number[] = []
  while (at < horizon && times.length < MAX_PER_PUMP) {
    times.push(at)
    at += Math.max(0.01, nextDelaySec())
  }
  return { times, nextAt: at }
}
