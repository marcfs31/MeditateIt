/**
 * Sound healing layer in recipes: older recipes without it still load, bad
 * values are clamped or dropped, and good values round-trip.
 * Run via `npm test` (scripts/run-checks.ts).
 */
import assert from 'node:assert/strict'
import {
  createBlankRecipe,
  DEFAULT_RESONANCE_GAIN,
  normalizeRecipe,
  recipeResonance,
  recipeResonanceGain,
} from './recipe.ts'
import type { SessionRecipe } from './types.ts'

// A recipe saved before 1.5.0 (no resonance section, no resonance gain).
const legacy = createBlankRecipe() as SessionRecipe
delete legacy.resonance
delete legacy.gains.resonance
assert.equal(recipeResonance(legacy).enabled, false, 'legacy: layer off')
assert.equal(recipeResonanceGain(legacy), DEFAULT_RESONANCE_GAIN)

const legacyNormalized = normalizeRecipe(JSON.parse(JSON.stringify(legacy)))
assert.ok(legacyNormalized, 'legacy recipe still normalizes')
assert.deepEqual(legacyNormalized!.resonance, {
  enabled: false,
  instrument: 'bowl',
  pitchHz: 136.1,
  intervalSec: 12,
  eq: { lowDb: 0, midDb: 0, highDb: 0 },
})
assert.equal(legacyNormalized!.gains.resonance, DEFAULT_RESONANCE_GAIN)

// Malformed section: never rejects the recipe, just comes back off.
for (const bad of ['bowl', 42, null, [1, 2]]) {
  const r = normalizeRecipe({ ...legacy, resonance: bad })
  assert.ok(r, `malformed resonance ${JSON.stringify(bad)} keeps recipe`)
  assert.equal(r!.resonance!.enabled, false)
}

// Unknown instrument → bowl; out-of-range numbers clamped; junk keys dropped.
const wild = normalizeRecipe({
  ...legacy,
  resonance: {
    enabled: true,
    instrument: 'gong',
    pitchHz: 99_999,
    intervalSec: 0.1,
    eq: { lowDb: 40, midDb: 'x', highDb: -3 },
    evil: '<script>',
  },
  gains: { ...legacy.gains, resonance: 7 },
})
assert.ok(wild)
assert.deepEqual(wild!.resonance, {
  enabled: true,
  instrument: 'bowl',
  pitchHz: 1000,
  intervalSec: 5,
  eq: { lowDb: 12, midDb: 0, highDb: -3 },
})
assert.equal(wild!.gains.resonance, 1)

// Good values round-trip.
const fork = normalizeRecipe({
  ...legacy,
  resonance: { enabled: true, instrument: 'fork', pitchHz: 128, intervalSec: 9 },
  gains: { ...legacy.gains, resonance: 0.3 },
})
assert.equal(fork!.resonance!.instrument, 'fork')
assert.equal(fork!.resonance!.pitchHz, 128)
assert.equal(fork!.resonance!.intervalSec, 9)
assert.equal(fork!.gains.resonance, 0.3)
assert.deepEqual(normalizeRecipe(fork), fork, 'normalize is idempotent')

console.log('resonance (recipe).check: ok')
