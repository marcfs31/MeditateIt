/**
 * Generated sound healing mixes: 100 in the category, distinct names in every
 * locale, sensible recipes, and healing sequences that point at real presets.
 * Run via `npm test` (scripts/run-checks.ts).
 */
import assert from 'node:assert/strict'
import {
  getMessages,
  LOCALES,
  setActiveLocale,
  systemPresetBlurb,
  systemPresetLabel,
  systemSequenceLabel,
  systemStageLabel,
  type LocaleCode,
} from '../i18n/index.ts'
import { listSystemSequences } from '../sequences/system.ts'
import {
  HEALING_INTENTIONS,
  HEALING_MIX_PRESETS,
  HEALING_MIX_SPECS,
} from './healingMixes.ts'
import { normalizeRecipe } from './recipe.ts'
import { isHealingPreset, isSystemPresetId, listSystemPresets } from './system.ts'

assert.equal(HEALING_MIX_PRESETS.length, 92, 'generated mixes')
assert.equal(HEALING_MIX_SPECS.length, HEALING_MIX_PRESETS.length)

const healing = listSystemPresets().filter(isHealingPreset)
assert.equal(healing.length, 100, 'Sound healing category holds 100 mixes')

for (const intention of HEALING_INTENTIONS) {
  const n = HEALING_MIX_SPECS.filter((s) => s.intention === intention).length
  assert.ok(n >= 9, `intention ${intention} has ${n} mixes`)
}

for (const preset of HEALING_MIX_PRESETS) {
  const r = preset.recipe
  assert.ok(r.resonance?.enabled, `${preset.id} rings a bowl or fork`)
  assert.ok(r.tone.enabled, `${preset.id} has a Solfeggio tone`)
  // Recipes survive normalization unchanged in what matters.
  const n = normalizeRecipe(r)
  assert.ok(n, `${preset.id} normalizes`)
  assert.equal(n!.resonance!.pitchHz, r.resonance!.pitchHz)
  assert.equal(n!.resonance!.intervalSec, r.resonance!.intervalSec)
  for (const [k, v] of Object.entries(r.gains)) {
    assert.ok(v >= 0 && v <= 0.35, `${preset.id} gain ${k}=${v} stays gentle`)
  }
  // The beat layer is off exactly when the mode is.
  assert.equal(r.beat.enabled, r.beat.mode !== 'off')
}

const previous = 'en' as LocaleCode
for (const locale of LOCALES) {
  setActiveLocale(locale as LocaleCode)
  const names = new Set<string>()
  for (const preset of healing) {
    const name = systemPresetLabel(preset.id, '')
    assert.ok(name.length > 3, `${locale} ${preset.id} has a name`)
    assert.ok(!names.has(name), `${locale} duplicate healing name "${name}"`)
    names.add(name)
    const blurb = systemPresetBlurb(preset.id)
    assert.ok(blurb && blurb.length > 5, `${locale} ${preset.id} has a blurb`)
    if (preset.id.startsWith('heal-')) {
      assert.match(name, /Hz/, `${locale} ${preset.id} name shows Hz`)
    } else {
      // Hand-named healing presets must be in this locale's catalog
      // (1.5.0 shipped them in the wrong section, so they fell back to EN).
      assert.ok(
        getMessages().systemPresets[preset.id],
        `${locale} systemPresets.${preset.id} missing`,
      )
    }
  }
  if (locale !== 'en') {
    // Localized, not the English fallback.
    assert.notEqual(
      systemPresetLabel('heal-rest-1', ''),
      HEALING_MIX_PRESETS[0].name,
      `${locale} localizes generated names`,
    )
  }
  for (const seq of listSystemSequences()) {
    assert.ok(systemSequenceLabel(seq.id, 'name', '').length > 0, `${locale} ${seq.id} name`)
    for (const st of seq.stages) {
      assert.ok(systemStageLabel(seq.id, st.id, '').length > 0, `${locale} ${seq.id}/${st.id}`)
    }
  }
}
setActiveLocale(previous)

assert.equal(systemPresetLabel('heal-rest-1', 'x'), 'Rest: 110 Hz bowl + 174 Hz')
setActiveLocale('fr')
assert.match(systemPresetLabel('heal-sleep-3', 'x'), /^Sommeil : bol 1\d\d(,\d)? Hz \+ \d+ Hz$/)
setActiveLocale(previous)

// Every sequence stage that names a preset points at a real system preset,
// and there are at least 7 sound healing journeys.
let healingJourneys = 0
for (const seq of listSystemSequences()) {
  let allHealing = true
  for (const st of seq.stages) {
    if ('presetId' in st && st.presetId) {
      assert.ok(isSystemPresetId(st.presetId), `${seq.id}/${st.id} → ${st.presetId}`)
      const p = listSystemPresets().find((x) => x.id === st.presetId)!
      if (!isHealingPreset(p)) allHealing = false
    } else {
      allHealing = false
    }
  }
  if (allHealing) healingJourneys += 1
}
assert.ok(healingJourneys >= 7, `expected ≥7 healing sequences, got ${healingJourneys}`)

console.log(`healingMixes.check: ok (${healing.length} healing presets, ${healingJourneys} healing sequences)`)
