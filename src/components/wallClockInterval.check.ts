/**
 * Wall-clock countdown tick: catches up after throttled / frozen timers
 * (screen lock, background tab). Run via: npm test
 */
import { setWallClockSecondInterval } from './wallClockInterval'

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg)
}

// Minimal fake `window.setInterval` — we drive ticks by hand.
let tick: (() => void) | null = null
;(globalThis as unknown as { window: unknown }).window = {
  setInterval: (fn: () => void) => {
    tick = fn
    return 1
  },
}

let clock = 0
const reports: number[] = []
setWallClockSecondInterval((sec) => reports.push(sec), () => clock)
assert(tick != null, 'interval registered')

clock = 400
tick!()
assert(reports.length === 0, 'sub-second tick reports nothing')

clock = 1000
tick!()
assert(reports.join() === '1', 'one second reported')

// Timers frozen for 95.7 s (screen locked), then one tick fires.
clock = 96_700
tick!()
assert(reports.join() === '1,95', 'catches up whole seconds after a freeze')

// Remainder (0.7 s) is carried, not lost.
clock = 97_000
tick!()
assert(reports.join() === '1,95,1', 'fractional remainder carried over')

console.log('wallClockInterval.check: ok')
