/**
 * Regression: a layer restarted while its stop() fade is still running must
 * keep playing. The stale teardown timer used to fire after the restart and
 * kill the new oscillators (pause → play quickly, or a double sequence skip),
 * leaving silence while the UI said "playing".
 */
import { DeferredTeardown } from './deferredTeardown.ts'
import { ToneLayer } from './ToneLayer.ts'

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

class FakeParam {
  value = 0
  cancelScheduledValues() {}
  setValueAtTime(v: number) {
    this.value = v
  }
  linearRampToValueAtTime(v: number) {
    this.value = v
  }
}

class FakeNode {
  connect() {}
  disconnect() {}
}

let liveOscillators = 0
class FakeOscillator extends FakeNode {
  type = 'sine'
  frequency = new FakeParam()
  private started = false
  start() {
    this.started = true
    liveOscillators += 1
  }
  stop() {
    if (this.started) liveOscillators -= 1
    this.started = false
  }
}

const fakeCtx = {
  currentTime: 0,
  createGain: () => Object.assign(new FakeNode(), { gain: new FakeParam() }),
  createOscillator: () => new FakeOscillator(),
} as unknown as AudioContext

// Node has no window.setTimeout; layers use the global one.
;(globalThis as { window?: unknown }).window ??= globalThis

async function main() {
  // DeferredTeardown: cancel drops the pending callback; schedule replaces it.
  {
    let runs = 0
    const t = new DeferredTeardown()
    t.schedule(10, () => (runs += 1))
    t.cancel()
    await sleep(30)
    assert(runs === 0, 'cancelled teardown must not run')
    t.schedule(10, () => (runs += 1))
    t.schedule(10, () => (runs += 10))
    await sleep(30)
    assert(runs === 10, `rescheduled teardown runs once (got ${runs})`)
    assert(!t.isPending(), 'teardown not pending after it ran')
  }

  // ToneLayer: stop with a fade, restart inside the fade, oscillators survive.
  {
    const params = {
      enabled: true,
      frequencyHz: 528,
      gain: 0.12,
      mildDetuneCents: 0,
      eq: { lowDb: 0, midDb: 0, highDb: 0 },
    }
    const tone = new ToneLayer(fakeCtx)
    tone.start(params as never)
    assert(liveOscillators === 2, `tone starts 2 oscillators (${liveOscillators})`)
    tone.stop(0.05) // teardown ~70 ms later
    await sleep(10)
    tone.start(params as never)
    await sleep(120)
    assert(
      liveOscillators === 2,
      `restart during fade keeps oscillators alive (${liveOscillators})`,
    )
    tone.stop(0.05)
    await sleep(120)
    assert(liveOscillators === 0, `stop tears down (${liveOscillators})`)
    tone.dispose()
  }

  console.log('layerRestart.check: ok')
}

void main().catch((err) => {
  console.error(err)
  process.exit(1)
})
