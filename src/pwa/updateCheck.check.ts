/**
 * Installed apps look for new releases while they stay open.
 * Run via `npm test` (scripts/run-checks.ts).
 */
import assert from 'node:assert/strict'
import {
  type CheckEnv,
  shouldCheckForUpdate,
  startUpdateChecks,
  UPDATE_CHECK_INTERVAL_MS,
  UPDATE_CHECK_MIN_GAP_MS,
} from './updateCheck.ts'

const base = { now: 1_000_000, lastCheckAt: null, online: true, visible: true, updatePending: false }

assert.equal(shouldCheckForUpdate(base), true, 'first check runs')
assert.equal(shouldCheckForUpdate({ ...base, online: false }), false, 'no check offline')
assert.equal(shouldCheckForUpdate({ ...base, visible: false }), false, 'no check when hidden')
assert.equal(
  shouldCheckForUpdate({ ...base, updatePending: true }),
  false,
  'no check while an update already waits',
)
assert.equal(
  shouldCheckForUpdate({ ...base, lastCheckAt: base.now - UPDATE_CHECK_MIN_GAP_MS + 1 }),
  false,
  'throttled inside the minimum gap',
)
assert.equal(
  shouldCheckForUpdate({ ...base, lastCheckAt: base.now - UPDATE_CHECK_MIN_GAP_MS }),
  true,
  'due again once the gap has passed',
)

function harness() {
  const state = { now: 0, online: true, visible: true }
  const listeners = new Map<string, () => void>()
  let intervalFn: (() => void) | null = null
  let intervalMs = 0
  let cleared = false
  const warnings: unknown[] = []
  const registration = {
    installing: null as ServiceWorker | null,
    waiting: null as ServiceWorker | null,
    updates: 0,
    fail: false,
    update() {
      this.updates++
      return this.fail ? Promise.reject(new Error('offline')) : Promise.resolve(undefined)
    },
  }
  const env: CheckEnv = {
    now: () => state.now,
    isOnline: () => state.online,
    isVisible: () => state.visible,
    setInterval: (fn, ms) => {
      intervalFn = fn
      intervalMs = ms
      return 7
    },
    clearInterval: (id) => {
      cleared = id === 7
    },
    addEventListener: (target, type, fn) => listeners.set(`${target}:${type}`, fn),
    removeEventListener: (target, type) => listeners.delete(`${target}:${type}`),
    warn: (_message, error) => warnings.push(error),
  }
  const stop = startUpdateChecks(
    registration as unknown as Parameters<typeof startUpdateChecks>[0],
    env,
  )
  return {
    state,
    registration,
    warnings,
    stop,
    tick: () => intervalFn?.(),
    fire: (key: string) => listeners.get(key)?.(),
    get intervalMs() {
      return intervalMs
    },
    get cleared() {
      return cleared
    },
    get listenerCount() {
      return listeners.size
    },
  }
}

{
  const h = harness()
  assert.equal(h.intervalMs, UPDATE_CHECK_INTERVAL_MS, 'hourly interval')
  h.tick()
  assert.equal(h.registration.updates, 1, 'interval tick checks for a new release')

  h.state.now = UPDATE_CHECK_MIN_GAP_MS - 1
  h.fire('document:visibilitychange')
  assert.equal(h.registration.updates, 1, 'refocus right after a check does not re-check')

  h.state.now = UPDATE_CHECK_MIN_GAP_MS
  h.fire('document:visibilitychange')
  assert.equal(h.registration.updates, 2, 'refocus after the gap checks again')

  h.state.now += UPDATE_CHECK_MIN_GAP_MS
  h.state.visible = false
  h.fire('document:visibilitychange')
  assert.equal(h.registration.updates, 2, 'going to the background does not check')

  h.state.visible = true
  h.state.online = false
  h.tick()
  assert.equal(h.registration.updates, 2, 'offline tick does not check')

  h.state.online = true
  h.fire('window:online')
  assert.equal(h.registration.updates, 3, 'reconnecting checks')

  h.state.now += UPDATE_CHECK_MIN_GAP_MS
  h.registration.waiting = {} as ServiceWorker
  h.tick()
  assert.equal(h.registration.updates, 3, 'no check while a new worker waits to apply')

  h.stop()
  assert.equal(h.cleared, true, 'stop clears the interval')
  assert.equal(h.listenerCount, 0, 'stop removes the listeners')
}

{
  const h = harness()
  h.registration.fail = true
  h.tick()
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(h.warnings.length, 1, 'a failed check is reported, not thrown')
  h.registration.fail = false
  h.state.now = UPDATE_CHECK_MIN_GAP_MS
  h.tick()
  assert.equal(h.registration.updates, 2, 'checks resume after a failure')
  h.stop()
}

console.log('updateCheck.check: ok')
