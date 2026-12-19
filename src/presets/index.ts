/**
 * Presets — system templates + recipe helpers.
 * Persistence (save/load/delete user presets, prefs) lives in `src/storage`.
 */

export type {
  BeatMode,
  BeatParams,
  LayerEqParams,
  LayerGains,
  NatureParams,
  NatureSoundId,
  NoiseKind,
  NoiseParams,
  Preset,
  PresetCategoryId,
  PresetSource,
  ResonanceInstrument,
  ResonanceParams,
  SessionRecipe,
  ToneParams,
  ThemeId,
  UserPrefs,
} from './types.ts'

export { NEUTRAL_LAYER_EQ } from './types.ts'

export {
  isPresetCategoryId,
  PRESET_CATEGORY_IDS,
} from './categories.ts'

export {
  cloneLayerEq,
  cloneRecipe,
  createBlankRecipe,
  createDefaultResonance,
  DEFAULT_FADE_IN_SEC,
  DEFAULT_RESONANCE_GAIN,
  DEFAULT_FADE_OUT_SEC,
  DEFAULT_GAINS,
  isValidRecipe,
  normalizeRecipe,
  recipeResonance,
  recipeResonanceGain,
} from './recipe.ts'

export {
  englishHealingMixName,
  getHealingMixSpec,
  HEALING_INTENTIONS,
  HEALING_MIX_PRESETS,
  HEALING_MIX_SPECS,
} from './healingMixes.ts'
export type { HealingIntention, HealingMixSpec } from './healingMixes.ts'

export {
  cloneAsUserPreset,
  isHealingPreset,
  getSystemPreset,
  isSystemPresetId,
  listSystemPresets,
  SYSTEM_PRESETS,
} from './system.ts'
