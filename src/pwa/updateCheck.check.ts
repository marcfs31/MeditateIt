/**
 * Background release checks for the installed app. Run via `npm test`.
 */
import assert from 'node:assert/strict'
import { createUpdateChecker } from './updateCheck.ts'

async function main() {
  let clock = 0
  let online = true
  let installing = false
  let calls = 0
  let fail = false
  const check = createUpdateChecker({
    update: async () => {
      calls += 1
      if (fail) throw new Error('offline blip')
    },
    isInstalling: () => installing,
    isOnline: () => online,
    now: () => clock,
    minGapMs: 60_000,
  })

  assert.equal(await check(), true, 'first check runs')
  assert.equal(calls, 1)
  clock += 30_000
  assert.equal(await check(), false, 'throttled inside the gap')
  clock += 31_000
  online = false
  assert.equal(await check(), false, 'skipped while offline')
  online = true
  installing = true
  assert.equal(await check(), false, 'skipped while a worker installs')
  installing = false
  fail = true
  assert.equal(await check(), true, 'a failing check still counts as run')
  assert.equal(calls, 2)
  fail = false
  clock += 61_000
  // Two overlapping calls → only one update().
  const [a, b] = await Promise.all([check(), check()])
  assert.deepEqual([a, b].sort(), [false, true])
  assert.equal(calls, 3)

  console.log('updateCheck.check: ok')
}

void main().catch((err) => {
  console.error(err)
  process.exit(1)
})
