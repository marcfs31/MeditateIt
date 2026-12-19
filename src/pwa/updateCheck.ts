/**
 * Periodic service-worker update checks.
 *
 * Browsers only look for a new service worker on navigation (and at most once
 * a day). An installed app that stays open or is resumed from the background
 * never navigates, so it would keep running the old release. These checks ask
 * the browser to fetch sw.js again; PwaChrome then applies the waiting worker
 * once audio is quiet.
 */

/** Regular check while the app stays open. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000
/** Minimum gap between checks triggered by focus / reconnect. */
export const UPDATE_CHECK_MIN_GAP_MS = 10 * 60 * 1000

export type UpdateCheckState = {
  now: number
  lastCheckAt: number | null
  online: boolean
  visible: boolean
  /** A new worker is already installing or waiting: nothing to look for. */
  updatePending: boolean
}

export function shouldCheckForUpdate(state: UpdateCheckState): boolean {
  if (!state.online || !state.visible || state.updatePending) return false
  if (state.lastCheckAt == null) return true
  return state.now - state.lastCheckAt >= UPDATE_CHECK_MIN_GAP_MS
}

type UpdatableRegistration = Pick<
  ServiceWorkerRegistration,
  'update' | 'installing' | 'waiting'
>

type Target = 'window' | 'document'

export type CheckEnv = {
  now: () => number
  isOnline: () => boolean
  isVisible: () => boolean
  setInterval: (fn: () => void, ms: number) => number
  clearInterval: (id: number) => void
  addEventListener: (target: Target, type: string, fn: () => void) => void
  removeEventListener: (target: Target, type: string, fn: () => void) => void
  warn: (message: string, error: unknown) => void
}

function browserEnv(): CheckEnv {
  const targetOf = (target: Target) => (target === 'window' ? window : document)
  return {
    now: () => Date.now(),
    isOnline: () => navigator.onLine,
    isVisible: () => document.visibilityState === 'visible',
    setInterval: (fn, ms) => window.setInterval(fn, ms),
    clearInterval: (id) => window.clearInterval(id),
    addEventListener: (target, type, fn) => targetOf(target).addEventListener(type, fn),
    removeEventListener: (target, type, fn) =>
      targetOf(target).removeEventListener(type, fn),
    warn: (message, error) => console.warn(message, error),
  }
}

/** Starts the checks and returns a function that stops them. */
export function startUpdateChecks(
  registration: UpdatableRegistration,
  env: CheckEnv = browserEnv(),
): () => void {
  let lastCheckAt: number | null = null

  const check = () => {
    const now = env.now()
    const due = shouldCheckForUpdate({
      now,
      lastCheckAt,
      online: env.isOnline(),
      visible: env.isVisible(),
      updatePending: registration.installing != null || registration.waiting != null,
    })
    if (!due) return
    lastCheckAt = now
    registration.update().catch((error: unknown) => {
      env.warn('MeditateIt: update check failed, will retry later', error)
    })
  }

  const onVisibility = () => {
    if (env.isVisible()) check()
  }

  const intervalId = env.setInterval(check, UPDATE_CHECK_INTERVAL_MS)
  env.addEventListener('document', 'visibilitychange', onVisibility)
  env.addEventListener('window', 'online', check)

  return () => {
    env.clearInterval(intervalId)
    env.removeEventListener('document', 'visibilitychange', onVisibility)
    env.removeEventListener('window', 'online', check)
  }
}
