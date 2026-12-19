import { useCallback, useEffect, useRef, useState } from 'react'
import {
  bindMediaSessionHandlers,
  bindVisibilityAudioResume,
  setMediaSessionPlaybackState,
  setSessionMediaMetadata,
} from '../../audio'
import {
  getMessages,
  messageForPresetError,
  systemPresetLabel,
} from '../../i18n'
import { setWallClockSecondInterval } from '../wallClockInterval'
import { cloneRecipe } from '../../presets'
import type { Preset, SessionRecipe } from '../../presets'
import {
  blankCustomPreset,
  CROSSFADE_SEC,
  createSessionAudio,
  loadSessionPrefs,
  loadSystemPresets,
  loadUserPresets,
  persistHeadphonesAck,
  persistMasterVolume,
  persistUserPreset,
  recipeLayerEq,
  recipeResonance,
  recipeResonanceGain,
  recordFinishedSession,
  rememberLastPreset,
  resolveSessionPreset,
  type BeatMode,
  type LayerEqParams,
  type NatureSoundId,
  type NoiseKind,
  type ResonanceInstrument,
  type SessionAudioEngine,
} from './bridges'
import type { SolfeggioHz } from '../../audio'

export type LayerId = 'noise' | 'tone' | 'beat' | 'nature' | 'resonance'
export type EqLayerId = LayerId
export type EqBandId = keyof LayerEqParams

export interface SessionController {
  ready: boolean
  preset: Preset
  recipe: SessionRecipe
  playing: boolean
  crossfading: boolean
  switchablePresets: Preset[]
  masterVolume: number
  remainingSec: number | null
  openEnded: boolean
  headphonesAck: boolean
  showHeadphoneWarning: boolean
  /** True when the headphone dialog is holding back a Play press. */
  headphoneWarningForPlay: boolean
  showSavePreset: boolean
  savePresetName: string
  savePresetError: string | null
  savePresetBusy: boolean
  canOverwritePreset: boolean
  engineStatus: string
  /** True when auto-resume after background was blocked — show tap affordance. */
  needsAudioGesture: boolean
  togglePlay: () => Promise<void>
  continueAudio: () => Promise<void>
  switchPreset: (presetId: string) => void
  setMasterVolume: (value: number) => void
  setFadeIn: (sec: number) => void
  setFadeOut: (sec: number) => void
  setOpenEnded: (open: boolean) => void
  setDurationMinutes: (minutes: number) => void
  toggleLayer: (layer: LayerId) => void
  setNoiseKind: (kind: NoiseKind) => void
  setLayerGain: (layer: keyof SessionRecipe['gains'], value: number) => void
  setSolfeggio: (hz: SolfeggioHz) => void
  setBeatMode: (mode: BeatMode) => void
  setBeatHz: (hz: number) => void
  setNatureSound: (soundId: NatureSoundId) => void
  setNatureBrightness: (brightness: number) => void
  setResonanceInstrument: (instrument: ResonanceInstrument) => void
  setResonancePitch: (pitchHz: number) => void
  setResonanceInterval: (intervalSec: number) => void
  setLayerEqBand: (layer: EqLayerId, band: EqBandId, valueDb: number) => void
  resetLayerEq: (layer: EqLayerId) => void
  acknowledgeHeadphones: () => void
  dismissHeadphoneWarning: () => void
  /** Swap binaural beats for isochronic pulses and play (speaker-safe). */
  playWithSpeakers: () => Promise<void>
  openSavePreset: () => void
  dismissSavePreset: () => void
  setSavePresetName: (name: string) => void
  savePresetAsNew: () => Promise<void>
  overwritePreset: () => Promise<void>
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

function usesBinaural(recipe: SessionRecipe): boolean {
  return recipe.beat.enabled && recipe.beat.mode === 'binaural'
}

export function useSessionController(
  routePresetId: string | undefined,
): SessionController {
  const [ready, setReady] = useState(false)
  const [preset, setPreset] = useState<Preset>(() => blankCustomPreset())
  const [recipe, setRecipe] = useState<SessionRecipe>(
    () => blankCustomPreset().recipe,
  )
  const [playing, setPlaying] = useState(false)
  const [crossfading, setCrossfading] = useState(false)
  const [switchablePresets, setSwitchablePresets] = useState<Preset[]>(() =>
    loadSystemPresets(),
  )
  const [masterVolume, setMasterVolumeState] = useState(0.45)
  const [remainingSec, setRemainingSec] = useState<number | null>(10 * 60)
  const [openEnded, setOpenEndedState] = useState(false)
  const [headphonesAck, setHeadphonesAck] = useState(false)
  const [showHeadphoneWarning, setShowHeadphoneWarning] = useState(false)
  const [headphoneWarningForPlay, setHeadphoneWarningForPlay] =
    useState(false)
  const [showSavePreset, setShowSavePreset] = useState(false)
  const [savePresetName, setSavePresetName] = useState('')
  const [savePresetError, setSavePresetError] = useState<string | null>(null)
  const [savePresetBusy, setSavePresetBusy] = useState(false)
  const [engineStatus, setEngineStatus] = useState('idle')
  const [needsAudioGesture, setNeedsAudioGesture] = useState(false)

  const engineRef = useRef<SessionAudioEngine | null>(null)
  const timerRef = useRef<number | null>(null)
  const crossfadePollRef = useRef<number | null>(null)
  const recipeRef = useRef(recipe)
  const masterRef = useRef(masterVolume)
  const playingRef = useRef(playing)
  const fadeOutRef = useRef(10)
  const presetRef = useRef(preset)
  const togglePlayRef = useRef<() => Promise<void>>(async () => undefined)
  const stopPlaybackRef = useRef<() => void>(() => undefined)
  const openEndedRef = useRef(openEnded)
  const headphonesAckRef = useRef(false)
  const configuredDurationRef = useRef<number | null>(10 * 60)
  /** ISO start time of the current play bout; null when idle. */
  const sessionStartedAtRef = useRef<string | null>(null)

  useEffect(() => {
    recipeRef.current = recipe
    masterRef.current = masterVolume
    playingRef.current = playing
    fadeOutRef.current = recipe.fadeOutSec
    presetRef.current = preset
    openEndedRef.current = openEnded
  }, [recipe, masterVolume, playing, preset, openEnded])

  const pushToEngine = useCallback((next: SessionRecipe, volume: number) => {
    engineRef.current?.applyRecipe(next, volume)
  }, [])

  const updateRecipe = useCallback(
    (updater: (prev: SessionRecipe) => SessionRecipe) => {
      setRecipe((prev) => {
        const next = updater(prev)
        if (playingRef.current) {
          pushToEngine(next, masterRef.current)
        }
        return next
      })
    },
    [pushToEngine],
  )

  useEffect(() => {
    let cancelled = false
    const engine = createSessionAudio()
    engineRef.current = engine

    ;(async () => {
      const [prefs, resolved, userPresets] = await Promise.all([
        loadSessionPrefs(),
        resolveSessionPreset(routePresetId),
        loadUserPresets(),
      ])
      if (cancelled) return

      // Saved presets first, then the system catalog.
      setSwitchablePresets([...userPresets, ...loadSystemPresets()])

      setEngineStatus(engine.getStatus())
      setMasterVolumeState(prefs.masterVolume)
      setHeadphonesAck(prefs.preferHeadphonesAck)
      headphonesAckRef.current = prefs.preferHeadphonesAck

      setPreset(resolved)
      setRecipe(cloneRecipe(resolved.recipe))
      const open = resolved.defaultDurationSec == null
      setOpenEndedState(open)
      openEndedRef.current = open
      configuredDurationRef.current = open ? null : resolved.defaultDurationSec
      setRemainingSec(open ? null : resolved.defaultDurationSec)
      setReady(true)

      if (resolved.id !== 'custom') {
        void rememberLastPreset(resolved.id, resolved.recipe)
      }
    })()

    return () => {
      cancelled = true
      if (timerRef.current != null) {
        window.clearInterval(timerRef.current)
      }
      if (crossfadePollRef.current != null) {
        window.clearInterval(crossfadePollRef.current)
      }
      // Leaving the session while playing still counts as a finished bout.
      const startedAt = sessionStartedAtRef.current
      if (startedAt) {
        sessionStartedAtRef.current = null
        const current = presetRef.current
        void recordFinishedSession({
          startedAt,
          presetId: current.id === 'custom' ? null : current.id,
          presetName: current.name,
          sequenceId: null,
        })
      }
      engineRef.current?.stop(0.05)
    }
  }, [routePresetId])

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const commitSessionHistory = useCallback(() => {
    const startedAt = sessionStartedAtRef.current
    if (!startedAt) return
    sessionStartedAtRef.current = null
    const current = presetRef.current
    void recordFinishedSession({
      startedAt,
      presetId: current.id === 'custom' ? null : current.id,
      presetName: current.name,
      sequenceId: null,
    })
  }, [])

  const stopPlayback = useCallback(() => {
    clearTimer()
    if (crossfadePollRef.current != null) {
      window.clearInterval(crossfadePollRef.current)
      crossfadePollRef.current = null
    }
    engineRef.current?.stop(fadeOutRef.current)
    setPlaying(false)
    setCrossfading(false)
    setNeedsAudioGesture(false)
    setEngineStatus(engineRef.current?.getStatus() ?? 'idle')
    setMediaSessionPlaybackState('paused')
    commitSessionHistory()
  }, [clearTimer, commitSessionHistory])

  const continueAudio = useCallback(async () => {
    if (!playingRef.current) return
    const result = await engineRef.current?.resumeContext()
    if (result === 'running') {
      setNeedsAudioGesture(false)
      setMediaSessionPlaybackState('playing')
    } else if (result === 'suspended') {
      setNeedsAudioGesture(true)
    }
  }, [])

  const startTimer = useCallback(() => {
    clearTimer()
    // Read the ref, not state: callers (open-ended toggle, duration chips)
    // change the flag in the same tick, before React re-renders.
    if (openEndedRef.current) return
    timerRef.current = setWallClockSecondInterval((elapsed) => {
      setRemainingSec((prev) => {
        if (prev == null) return prev
        if (prev <= elapsed) {
          stopPlayback()
          return 0
        }
        return prev - elapsed
      })
    })
  }, [clearTimer, stopPlayback])

  const togglePlay = useCallback(async () => {
    if (playing) {
      stopPlayback()
      return
    }

    const engine = engineRef.current
    if (!engine) return

    // Binaural presets need headphones: ask before the first play.
    if (usesBinaural(recipeRef.current) && !headphonesAckRef.current) {
      setHeadphoneWarningForPlay(true)
      setShowHeadphoneWarning(true)
      return
    }

    pushToEngine(recipeRef.current, masterRef.current)
    await engine.start(recipeRef.current.fadeInSec)
    sessionStartedAtRef.current = new Date().toISOString()
    setPlaying(true)
    setNeedsAudioGesture(false)
    setEngineStatus(engine.getStatus())
    {
      const current = presetRef.current
      const m = getMessages()
      setSessionMediaMetadata({
        title: systemPresetLabel(current.id, current.name),
        artist: m.app.brand,
        album: m.media.liveSession,
      })
    }
    setMediaSessionPlaybackState('playing')
    if (!openEnded && (remainingSec == null || remainingSec <= 0)) {
      // Replay after the timer ran out: reuse the length the listener chose.
      setRemainingSec(
        configuredDurationRef.current ?? preset.defaultDurationSec ?? 10 * 60,
      )
    }
    startTimer()
  }, [
    playing,
    stopPlayback,
    pushToEngine,
    openEnded,
    remainingSec,
    preset.defaultDurationSec,
    startTimer,
  ])

  useEffect(() => {
    togglePlayRef.current = togglePlay
    stopPlaybackRef.current = stopPlayback
  }, [togglePlay, stopPlayback])

  // Media Session play/pause/stop while a session screen is mounted.
  useEffect(() => {
    const unbind = bindMediaSessionHandlers({
      onPlay: async () => {
        if (!playingRef.current) {
          await togglePlayRef.current()
        } else {
          // User gesture from media keys — good chance to clear a blocked resume.
          const result = await engineRef.current?.resumeContext()
          if (result === 'running') setNeedsAudioGesture(false)
        }
      },
      onPause: () => {
        if (playingRef.current) {
          stopPlaybackRef.current()
        }
      },
      onStop: () => {
        if (playingRef.current) {
          stopPlaybackRef.current()
        }
      },
    })
    return unbind
  }, [])

  // Foreground / pageshow: resume suspended context or ask for a tap.
  useEffect(() => {
    return bindVisibilityAudioResume({
      shouldBePlaying: () => playingRef.current,
      resumeContext: async () => {
        const engine = engineRef.current
        if (!engine) return 'none'
        if (engine.getContextState() === 'running') return 'running'
        return engine.resumeContext()
      },
      onResumed: () => {
        setNeedsAudioGesture(false)
        setMediaSessionPlaybackState('playing')
      },
      onBlocked: () => {
        setNeedsAudioGesture(true)
      },
    })
  }, [])

  const watchCrossfade = useCallback(() => {
    if (crossfadePollRef.current != null) {
      window.clearInterval(crossfadePollRef.current)
    }
    setCrossfading(true)
    crossfadePollRef.current = window.setInterval(() => {
      const still = engineRef.current?.isCrossfading() ?? false
      if (!still) {
        setCrossfading(false)
        if (crossfadePollRef.current != null) {
          window.clearInterval(crossfadePollRef.current)
          crossfadePollRef.current = null
        }
      }
    }, 80)
  }, [])

  const switchPreset = useCallback(
    (presetId: string) => {
      if (presetId === presetRef.current.id) return
      const next = switchablePresets.find((p) => p.id === presetId)
      if (!next) return

      const nextRecipe = cloneRecipe(next.recipe)
      setPreset(next)
      setRecipe(nextRecipe)
      presetRef.current = next
      recipeRef.current = nextRecipe

      {
        const m = getMessages()
        setSessionMediaMetadata({
          title: systemPresetLabel(next.id, next.name),
          artist: m.app.brand,
          album: m.media.liveSession,
        })
      }

      if (playingRef.current) {
        engineRef.current?.crossfadeToRecipe(
          nextRecipe,
          masterRef.current,
          CROSSFADE_SEC.default,
        )
        watchCrossfade()
      }

      if (next.id !== 'custom') {
        void rememberLastPreset(next.id, nextRecipe)
      }

      // Keep remaining time; only adopt open-ended flag from the template
      // when not currently playing a timed session.
      if (!playingRef.current) {
        const open = next.defaultDurationSec == null
        setOpenEndedState(open)
        openEndedRef.current = open
        configuredDurationRef.current = open ? null : next.defaultDurationSec
        setRemainingSec(open ? null : next.defaultDurationSec)
      }
    },
    [switchablePresets, watchCrossfade],
  )

  const setMasterVolume = useCallback(
    (value: number) => {
      const next = clamp01(value)
      setMasterVolumeState(next)
      if (playingRef.current) {
        pushToEngine(recipeRef.current, next)
      }
      void persistMasterVolume(next)
    },
    [pushToEngine],
  )

  const setFadeIn = useCallback(
    (sec: number) => {
      updateRecipe((r) => ({ ...r, fadeInSec: Math.max(0, sec) }))
    },
    [updateRecipe],
  )

  const setFadeOut = useCallback(
    (sec: number) => {
      updateRecipe((r) => ({ ...r, fadeOutSec: Math.max(0, sec) }))
    },
    [updateRecipe],
  )

  const setOpenEnded = useCallback(
    (open: boolean) => {
      setOpenEndedState(open)
      openEndedRef.current = open
      if (open) {
        configuredDurationRef.current = null
        setRemainingSec(null)
        clearTimer()
      } else {
        const fallback =
          configuredDurationRef.current ??
          preset.defaultDurationSec ??
          10 * 60
        configuredDurationRef.current = fallback
        setRemainingSec(fallback)
        if (playingRef.current) startTimer()
      }
    },
    [clearTimer, preset.defaultDurationSec, startTimer],
  )

  const setDurationMinutes = useCallback(
    (minutes: number) => {
      const sec = Math.max(1, Math.round(minutes)) * 60
      setOpenEndedState(false)
      openEndedRef.current = false
      configuredDurationRef.current = sec
      setRemainingSec(sec)
      if (playingRef.current) startTimer()
    },
    [startTimer],
  )

  const toggleLayer = useCallback(
    (layer: LayerId) => {
      updateRecipe((r) => {
        if (layer === 'resonance') {
          const current = recipeResonance(r)
          const enabling = !current.enabled
          const gain = recipeResonanceGain(r)
          return {
            ...r,
            resonance: { ...current, enabled: enabling },
            gains: {
              ...r.gains,
              resonance: enabling && gain <= 0 ? 0.22 : gain,
            },
          }
        }
        if (layer === 'beat') {
          const enabling = !r.beat.enabled
          return {
            ...r,
            beat: {
              ...r.beat,
              enabled: enabling,
              mode: enabling
                ? r.beat.mode === 'off'
                  ? 'isochronic'
                  : r.beat.mode
                : 'off',
            },
          }
        }
        if (layer === 'nature') {
          const enabling = !r.nature.enabled
          return {
            ...r,
            nature: {
              ...r.nature,
              enabled: enabling,
              soundId: enabling
                ? (r.nature.soundId ?? 'rain')
                : r.nature.soundId,
              brightness: r.nature.brightness ?? 0.5,
            },
            gains: {
              ...r.gains,
              nature:
                enabling && r.gains.nature <= 0 ? 0.2 : r.gains.nature,
            },
          }
        }
        return {
          ...r,
          [layer]: { ...r[layer], enabled: !r[layer].enabled },
        }
      })
    },
    [updateRecipe],
  )

  const setNoiseKind = useCallback(
    (kind: NoiseKind) => {
      updateRecipe((r) => ({
        ...r,
        noise: { ...r.noise, kind, enabled: true },
      }))
    },
    [updateRecipe],
  )

  const setLayerGain = useCallback(
    (layer: keyof SessionRecipe['gains'], value: number) => {
      updateRecipe((r) => ({
        ...r,
        gains: { ...r.gains, [layer]: clamp01(value) },
      }))
    },
    [updateRecipe],
  )

  const setSolfeggio = useCallback(
    (hz: SolfeggioHz) => {
      updateRecipe((r) => ({
        ...r,
        tone: {
          ...r.tone,
          enabled: true,
          frequencyHz: hz,
          solfeggioId: String(hz),
        },
      }))
    },
    [updateRecipe],
  )

  const setBeatMode = useCallback(
    (mode: BeatMode) => {
      if (mode === 'binaural' && !headphonesAck) {
        setShowHeadphoneWarning(true)
        return
      }
      updateRecipe((r) => ({
        ...r,
        beat: {
          ...r.beat,
          mode,
          enabled: mode !== 'off',
        },
      }))
    },
    [headphonesAck, updateRecipe],
  )

  const setBeatHz = useCallback(
    (hz: number) => {
      const clamped = Math.min(40, Math.max(0.5, hz))
      updateRecipe((r) => ({
        ...r,
        beat: { ...r.beat, beatHz: clamped },
      }))
    },
    [updateRecipe],
  )

  const setNatureSound = useCallback(
    (soundId: NatureSoundId) => {
      updateRecipe((r) => ({
        ...r,
        nature: {
          ...r.nature,
          enabled: true,
          soundId,
          brightness: r.nature.brightness ?? 0.5,
        },
        gains: {
          ...r.gains,
          nature: r.gains.nature <= 0 ? 0.2 : r.gains.nature,
        },
      }))
    },
    [updateRecipe],
  )

  const setNatureBrightness = useCallback(
    (brightness: number) => {
      updateRecipe((r) => ({
        ...r,
        nature: {
          ...r.nature,
          brightness: clamp01(brightness),
        },
      }))
    },
    [updateRecipe],
  )

  const updateResonance = useCallback(
    (
      patch: Partial<ReturnType<typeof recipeResonance>>,
    ) => {
      updateRecipe((r) => {
        const gain = recipeResonanceGain(r)
        return {
          ...r,
          resonance: { ...recipeResonance(r), ...patch, enabled: true },
          gains: { ...r.gains, resonance: gain <= 0 ? 0.22 : gain },
        }
      })
    },
    [updateRecipe],
  )

  const setResonanceInstrument = useCallback(
    (instrument: ResonanceInstrument) => updateResonance({ instrument }),
    [updateResonance],
  )

  const setResonancePitch = useCallback(
    (pitchHz: number) =>
      updateResonance({ pitchHz: Math.min(1000, Math.max(60, pitchHz)) }),
    [updateResonance],
  )

  const setResonanceInterval = useCallback(
    (intervalSec: number) =>
      updateResonance({
        intervalSec: Math.min(60, Math.max(5, Math.round(intervalSec))),
      }),
    [updateResonance],
  )

  const setLayerEqBand = useCallback(
    (layer: EqLayerId, band: EqBandId, valueDb: number) => {
      updateRecipe((r) => {
        const section =
          layer === 'resonance' ? recipeResonance(r) : r[layer]
        const current = recipeLayerEq(section.eq)
        return {
          ...r,
          [layer]: {
            ...section,
            eq: recipeLayerEq({ ...current, [band]: valueDb }),
          },
        }
      })
    },
    [updateRecipe],
  )

  const resetLayerEq = useCallback(
    (layer: EqLayerId) => {
      updateRecipe((r) => ({
        ...r,
        [layer]: {
          ...(layer === 'resonance' ? recipeResonance(r) : r[layer]),
          eq: recipeLayerEq(undefined),
        },
      }))
    },
    [updateRecipe],
  )

  const acknowledgeHeadphones = useCallback(() => {
    setHeadphonesAck(true)
    headphonesAckRef.current = true
    setShowHeadphoneWarning(false)
    void persistHeadphonesAck(true)
    if (headphoneWarningForPlay) {
      // The dialog was holding back Play; the recipe is already binaural.
      setHeadphoneWarningForPlay(false)
      void togglePlayRef.current()
      return
    }
    updateRecipe((r) => ({
      ...r,
      beat: {
        ...r.beat,
        mode: 'binaural',
        enabled: true,
      },
    }))
  }, [headphoneWarningForPlay, updateRecipe])

  const dismissHeadphoneWarning = useCallback(() => {
    setShowHeadphoneWarning(false)
    setHeadphoneWarningForPlay(false)
  }, [])

  const playWithSpeakers = useCallback(async () => {
    setShowHeadphoneWarning(false)
    setHeadphoneWarningForPlay(false)
    const next: SessionRecipe = {
      ...recipeRef.current,
      beat: { ...recipeRef.current.beat, mode: 'isochronic', enabled: true },
    }
    recipeRef.current = next
    setRecipe(next)
    await togglePlayRef.current()
  }, [])

  const canOverwritePreset =
    preset.source === 'user' && preset.id !== 'custom'

  const openSavePreset = useCallback(() => {
    const m = getMessages()
    const defaultName =
      preset.id === 'custom' || preset.source === 'system'
        ? preset.name === 'Custom' || preset.name === m.session.customName
          ? m.session.myPreset
          : m.session.mineSuffix(preset.name)
        : preset.name
    setSavePresetName(defaultName)
    setSavePresetError(null)
    setShowSavePreset(true)
  }, [preset])

  const dismissSavePreset = useCallback(() => {
    if (savePresetBusy) return
    setShowSavePreset(false)
    setSavePresetError(null)
  }, [savePresetBusy])

  const durationForSave = useCallback((): number | null => {
    if (openEndedRef.current) return null
    return configuredDurationRef.current
  }, [])

  const commitPreset = useCallback(
    async (mode: 'new' | 'overwrite') => {
      const name = savePresetName.trim()
      if (!name) {
        setSavePresetError(getMessages().errors.preset.nameRequired)
        return
      }
      setSavePresetBusy(true)
      setSavePresetError(null)
      try {
        const saved = await persistUserPreset({
          id: mode === 'overwrite' && canOverwritePreset ? preset.id : undefined,
          name,
          recipe: recipeRef.current,
          defaultDurationSec: durationForSave(),
        })
        setPreset(saved)
        setSwitchablePresets((list) => [
          saved,
          ...list.filter((p) => p.id !== saved.id),
        ])
        setRecipe(cloneRecipe(saved.recipe))
        setShowSavePreset(false)
      } catch (err) {
        setSavePresetError(messageForPresetError(err))
      } finally {
        setSavePresetBusy(false)
      }
    },
    [canOverwritePreset, durationForSave, preset.id, savePresetName],
  )

  const savePresetAsNew = useCallback(async () => {
    await commitPreset('new')
  }, [commitPreset])

  const overwritePreset = useCallback(async () => {
    if (!canOverwritePreset) return
    await commitPreset('overwrite')
  }, [canOverwritePreset, commitPreset])

  return {
    ready,
    preset,
    recipe,
    playing,
    crossfading,
    switchablePresets,
    masterVolume,
    remainingSec,
    openEnded,
    headphonesAck,
    showHeadphoneWarning,
    headphoneWarningForPlay,
    showSavePreset,
    savePresetName,
    savePresetError,
    savePresetBusy,
    canOverwritePreset,
    engineStatus,
    needsAudioGesture,
    togglePlay,
    continueAudio,
    switchPreset,
    setMasterVolume,
    setFadeIn,
    setFadeOut,
    setOpenEnded,
    setDurationMinutes,
    toggleLayer,
    setNoiseKind,
    setLayerGain,
    setSolfeggio,
    setBeatMode,
    setBeatHz,
    setNatureSound,
    setNatureBrightness,
    setResonanceInstrument,
    setResonancePitch,
    setResonanceInterval,
    setLayerEqBand,
    resetLayerEq,
    acknowledgeHeadphones,
    dismissHeadphoneWarning,
    playWithSpeakers,
    openSavePreset,
    dismissSavePreset,
    setSavePresetName,
    savePresetAsNew,
    overwritePreset,
  }
}
