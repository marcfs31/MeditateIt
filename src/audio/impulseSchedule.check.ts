/**
 * Nature impulse lookahead planning. Run via: npm test
 */
import { IMPULSE_LOOKAHEAD_SEC, planImpulses } from './impulseSchedule'

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg)
}

// Rain-like spacing: 0.1 s fixed.
const step = () => 0.1

const first = planImpulses(10.05, 10, step)
assert(first.times.length === 30, `fills lookahead window (${first.times.length})`)
assert(Math.abs(first.times[0] - 10.05) < 1e-9, 'starts at nextAt')
assert(first.nextAt >= 10 + IMPULSE_LOOKAHEAD_SEC, 'nextAt past horizon')

// Throttled timer: next pump 1 s later only tops up, keeps spacing.
const second = planImpulses(first.nextAt, 11, step)
assert(second.times.length === 10, `tops up 1 s worth (${second.times.length})`)
assert(Math.abs(second.times[0] - first.nextAt) < 1e-9, 'continues sequence')

// Frozen timers (fell behind): restart near now, no burst of stale drops.
const late = planImpulses(5, 60, step)
assert(late.times[0] > 60 && late.times[0] < 60.1, 'restarts near now')
assert(late.times.length <= 31, 'no burst after freeze')

// Sparse sounds (chirps every few seconds) may schedule 0 or 1 per pump.
const sparse = planImpulses(20, 15, () => 2)
assert(sparse.times.length === 0 && sparse.nextAt === 20, 'nothing due yet')

// Degenerate delay never loops forever.
const capped = planImpulses(0, 0, () => 0)
assert(capped.times.length <= 300, 'per-pump cap')

console.log('impulseSchedule.check: ok')
