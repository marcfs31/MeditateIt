import { GAIN, RAMP_SEC, RESONANCE } from './constants'
import { DeferredTeardown } from './deferredTeardown'
import { IMPULSE_PUMP_MS, planImpulses } from './impulseSchedule'
import { clamp, rampParam } from './ramp'
import {
  clampResonanceInterval,
  clampResonancePitch,
  nextStrikeDelaySec,
  strikeShape,
} from './resonanceVoice'
import type { ResonanceInstrument, ResonanceParams } from './types'

/** Floor for exponential decays (−60 dB relative to peak). */
const DECAY_FLOOR = 0.001

/**
 * Sound healing layer: synthesized singing bowl or tuning fork strikes.
 *
 * Graph per strike: partial oscillators (each optionally paired with a
 * slightly detuned twin for bowl beating) → envelope gain → panner →
 * layer output gain.
 *
 * Strikes are planned with the same lookahead pump as nature impulses so they
 * stay on time with the screen off (see `impulseSchedule.ts`).
 */
export class ResonanceLayer {
  private readonly ctx: AudioContext
  private readonly output: GainNode
  private running = false
  private disposed = false
  private readonly teardown = new DeferredTeardown()
  private pumpTimer: number | null = null
  /** Oscillators scheduled ahead (start time), dropped on change / stop. */
  private readonly pending = new Map<OscillatorNode, number>()
  private voiceKey = ''
  private instrument: ResonanceInstrument = RESONANCE.defaultInstrument
  private pitchHz: number = RESONANCE.defaultPitchHz
  private intervalSec: number = RESONANCE.defaultIntervalSec

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    this.output = ctx.createGain()
    this.output.gain.value = 0
  }

  connect(destination: AudioNode): void {
    this.output.connect(destination)
  }

  start(params: ResonanceParams): void {
    if (this.disposed) return
    this.teardown.cancel()
    this.running = true
    this.voiceKey = ''
    this.applyParams(params)
  }

  stop(fadeSec: number = RAMP_SEC.gain): void {
    if (!this.running) return
    const t = this.ctx.currentTime
    rampParam(this.output.gain, 0, t, fadeSec)
    this.clearPump()
    const stopAt = t + Math.max(RAMP_SEC.fadeMin, fadeSec) + 0.02
    this.teardown.schedule(
      Math.ceil((stopAt - this.ctx.currentTime) * 1000),
      () => {
        this.running = false
        this.voiceKey = ''
      },
    )
  }

  setParams(params: ResonanceParams): void {
    if (this.disposed || !this.running) return
    this.applyParams(params)
  }

  dispose(): void {
    this.disposed = true
    this.running = false
    this.teardown.cancel()
    this.clearPump()
    try {
      this.output.disconnect()
    } catch {
      /* already disconnected */
    }
  }

  private applyParams(params: ResonanceParams): void {
    const t = this.ctx.currentTime
    const target = params.enabled ? clamp(params.gain, 0, GAIN.resonanceMax) : 0
    rampParam(this.output.gain, target, t, RAMP_SEC.gain)

    this.instrument = params.instrument === 'fork' ? 'fork' : 'bowl'
    this.pitchHz = clampResonancePitch(params.pitchHz)
    this.intervalSec = clampResonanceInterval(params.intervalSec)

    if (!params.enabled) {
      this.clearPump()
      this.voiceKey = ''
      return
    }
    // Restart the pump only when the strike pattern changes; ringing strikes
    // keep decaying naturally.
    const key = `${this.instrument}:${this.pitchHz}:${this.intervalSec}`
    if (key === this.voiceKey && this.pumpTimer != null) return
    this.voiceKey = key
    this.schedulePump()
  }

  private schedulePump(): void {
    this.clearPump()
    const key = this.voiceKey
    let nextAt = this.ctx.currentTime + 0.25

    const pump = () => {
      this.pumpTimer = null
      if (!this.running || this.disposed || this.voiceKey !== key) return
      const plan = planImpulses(nextAt, this.ctx.currentTime, () =>
        nextStrikeDelaySec(this.intervalSec),
      )
      nextAt = plan.nextAt
      for (const when of plan.times) this.fireStrike(when)
      this.pumpTimer = window.setTimeout(pump, IMPULSE_PUMP_MS)
    }
    pump()
  }

  private fireStrike(when: number): void {
    const shape = strikeShape(this.instrument, this.pitchHz, this.intervalSec)
    const velocity = 0.8 + Math.random() * 0.2
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = this.instrument === 'bowl' ? Math.random() * 0.6 - 0.3 : 0
    pan.connect(this.output)

    let lastEnd = when
    for (const partial of shape.partials) {
      const env = this.ctx.createGain()
      const peak = partial.amp * velocity
      const peakAt = when + shape.attackSec
      const endAt = peakAt + partial.decaySec
      env.gain.setValueAtTime(0, when)
      env.gain.linearRampToValueAtTime(peak, peakAt)
      env.gain.exponentialRampToValueAtTime(
        Math.max(1e-5, peak * DECAY_FLOOR),
        endAt,
      )
      env.connect(pan)
      lastEnd = Math.max(lastEnd, endAt)

      const freqs =
        partial.beatHz > 0
          ? [partial.hz - partial.beatHz / 2, partial.hz + partial.beatHz / 2]
          : [partial.hz]
      const share = 1 / freqs.length
      for (const hz of freqs) {
        const osc = this.ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = hz
        let node: AudioNode = osc
        if (share < 1) {
          const half = this.ctx.createGain()
          half.gain.value = share
          osc.connect(half)
          node = half
        }
        node.connect(env)
        this.track(osc, when)
        osc.start(when)
        osc.stop(endAt + 0.05)
      }
    }
    // Free the panner once the whole strike has rung out.
    const lingerMs = Math.ceil((lastEnd - this.ctx.currentTime + 0.2) * 1000)
    window.setTimeout(() => {
      try {
        pan.disconnect()
      } catch {
        /* already disconnected */
      }
    }, lingerMs)
  }

  private track(osc: OscillatorNode, when: number): void {
    this.pending.set(osc, when)
    osc.onended = () => {
      this.pending.delete(osc)
    }
  }

  private clearPump(): void {
    if (this.pumpTimer != null) {
      window.clearTimeout(this.pumpTimer)
      this.pumpTimer = null
    }
    // Drop strikes queued ahead; let ones already ringing decay.
    const now = this.ctx.currentTime
    for (const [osc, when] of this.pending) {
      if (when <= now) continue
      try {
        osc.stop()
      } catch {
        /* already stopped */
      }
      this.pending.delete(osc)
    }
  }
}
