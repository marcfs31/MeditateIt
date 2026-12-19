/**
 * Sound healing layer: strike recipes + scheduling with a fake AudioContext.
 * Run via: npm test
 */
import { ResonanceLayer } from './ResonanceLayer.ts'
import {
  clampResonanceInterval,
  clampResonancePitch,
  nextStrikeDelaySec,
  strikeShape,
} from './resonanceVoice.ts'
import type { ResonanceParams } from './types.ts'

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ─── Pure strike shapes ─────────────────────────────────────────────────
{
  const bowl = strikeShape('bowl', 136.1, 12)
  assert(bowl.partials.length === 4, `bowl has 4 partials (${bowl.partials.length})`)
  assert(Math.abs(bowl.partials[0].hz - 136.1) < 1e-9, 'bowl fundamental at pitch')
  assert(
    bowl.partials.every((p) => p.beatHz > 0),
    'every bowl partial beats against a detuned twin',
  )
  for (let i = 1; i < bowl.partials.length; i++) {
    const a = bowl.partials[i - 1]
    const b = bowl.partials[i]
    assert(b.hz > a.hz, 'bowl partials rise in pitch')
    assert(b.decaySec <= a.decaySec, 'higher bowl partials die away sooner')
    // Inharmonic: not whole-number multiples of the fundamental.
    const ratio = b.hz / bowl.partials[0].hz
    assert(Math.abs(ratio - Math.round(ratio)) > 0.1, `partial ${i} is inharmonic`)
  }
  const sum = bowl.partials.reduce((s, p) => s + p.amp, 0)
  assert(sum <= 1 && sum > 0.3, `bowl peak sum stays under 1 (${sum})`)

  const fork = strikeShape('fork', 128, 9)
  assert(fork.partials.length === 2, 'fork = fundamental + clang partial')
  assert(fork.partials[0].amp > fork.partials[1].amp * 4, 'fork is mostly pure')
  assert(fork.partials[1].decaySec < 1, 'fork clang vanishes quickly')
  assert(fork.partials.every((p) => p.beatHz === 0), 'fork has no beating twin')
  assert(fork.attackSec < bowl.attackSec, 'fork attack is sharper than bowl')

  // Fast repeats cap ring time so voices don't pile up.
  const fast = strikeShape('bowl', 136.1, 5)
  assert(
    fast.partials.every((p) => p.decaySec <= 15),
    'ring capped to 3 × interval',
  )

  // Even the highest pitch keeps every partial under the 12 kHz ceiling.
  const high = strikeShape('bowl', 1000, 12)
  assert(high.partials.every((p) => p.hz <= 12_000), 'no partial above 12 kHz')

  assert(clampResonancePitch(5) === 60, 'pitch floor')
  assert(clampResonancePitch(5000) === 1000, 'pitch ceiling')
  assert(clampResonanceInterval(1) === 5, 'interval floor')
  assert(clampResonanceInterval(600) === 60, 'interval ceiling')
  assert(Math.abs(nextStrikeDelaySec(10, () => 0) - 8.5) < 1e-9, 'gap −15 %')
  assert(Math.abs(nextStrikeDelaySec(10, () => 1) - 11.5) < 1e-9, 'gap +15 %')
}

// ─── Layer scheduling with a fake context ───────────────────────────────
class FakeParam {
  value = 0
  cancelScheduledValues() {}
  setValueAtTime(v: number) {
    this.value = v
  }
  linearRampToValueAtTime(v: number) {
    this.value = v
  }
  exponentialRampToValueAtTime(v: number) {
    this.value = v
  }
}

class FakeNode {
  connect() {}
  disconnect() {}
}

const starts: number[] = []
let cancelled = 0
class FakeOscillator extends FakeNode {
  type = 'sine'
  frequency = new FakeParam()
  onended: (() => void) | null = null
  private at = -1
  start(when: number) {
    this.at = when
    starts.push(when)
  }
  stop(when?: number) {
    if (when === undefined && this.at > fakeCtx.currentTime) cancelled += 1
  }
}

const fakeCtx = {
  currentTime: 100,
  createGain: () => Object.assign(new FakeNode(), { gain: new FakeParam() }),
  createOscillator: () => new FakeOscillator(),
  createStereoPanner: () => Object.assign(new FakeNode(), { pan: new FakeParam() }),
} as unknown as AudioContext & { currentTime: number }

;(globalThis as { window?: unknown }).window ??= globalThis

const params: ResonanceParams = {
  enabled: true,
  instrument: 'bowl',
  pitchHz: 136.1,
  intervalSec: 5,
  gain: 0.3,
  eq: { lowDb: 0, midDb: 0, highDb: 0 },
}

async function main() {
  // A bowl strike is 4 partials × 2 detuned oscillators; the first lands
  // within the 3 s lookahead (first strike ~0.25 s after start).
  const layer = new ResonanceLayer(fakeCtx)
  layer.start(params)
  assert(starts.length === 8, `first bowl strike = 8 oscillators (${starts.length})`)
  assert(
    starts.every((t) => t >= 100.25 && t < 103),
    'strikes scheduled inside the lookahead window',
  )

  // Unchanged params don't restart the pump (no duplicate strike).
  layer.setParams({ ...params })
  assert(starts.length === 8, `same params keep the pattern (${starts.length})`)

  // Switching to a fork restarts the pattern: queued future strikes dropped.
  layer.setParams({ ...params, instrument: 'fork', pitchHz: 128 })
  assert(cancelled === 8, `queued bowl strike cancelled on change (${cancelled})`)
  assert(starts.length === 10, `fork strike = 2 oscillators (${starts.length})`)

  // Disabling stops scheduling and drops anything queued ahead.
  layer.setParams({ ...params, instrument: 'fork', pitchHz: 128, enabled: false })
  assert(cancelled === 10, `disable cancels queued fork strike (${cancelled})`)
  const before = starts.length
  await sleep(300) // a pump tick would have fired here
  assert(starts.length === before, 'disabled layer schedules nothing')

  // Re-enable inside a stop fade → keeps playing (stale teardown cancelled).
  layer.setParams(params)
  layer.stop(0.05)
  await sleep(10)
  layer.start(params)
  const afterRestart = starts.length
  await sleep(120)
  fakeCtx.currentTime = 106 // time passes; next pump tops up the lookahead
  await sleep(300)
  assert(
    starts.length > afterRestart,
    `restart during fade keeps striking (${afterRestart} → ${starts.length})`,
  )

  layer.dispose()
  const disposedAt = starts.length
  fakeCtx.currentTime = 120
  await sleep(300)
  assert(starts.length === disposedAt, 'disposed layer schedules nothing')

  console.log('resonance.check: ok')
}

void main().catch((err) => {
  console.error(err)
  process.exit(1)
})
