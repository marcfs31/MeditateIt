/**
 * Background checks for a new deployed release.
 *
 * Browsers only look for a new service worker on navigation (and at most once
 * a day otherwise), so an installed app that stays open, or is resumed from
 * the background on a phone, can run an old release for days. This asks the
 * registration to check now and then: on a timer, when the app comes back to
 * the foreground and when the device comes back online. A found update
 * installs in the background and PwaChrome applies it once audio is quiet.
 */

/** Regular check while the app is open. */
export const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000
/** Never check more often than this (foreground/online events can burst). */
export const UPDATE_CHECK_MIN_GAP_MS = 60 * 1000

export interface UpdateCheckerDeps {
  /** `registration.update()` */
  update: () => Promise<unknown>
  /** True while a new worker is already installing (no need to check). */
  isInstalling: () => boolean
  isOnline: () => boolean
  now: () => number
  minGapMs?: number
}

/**
 * Returns `maybeCheck()`: runs `update()` unless offline, already installing,
 * a check is in flight, or the last one was less than `minGapMs` ago.
 * Resolves true when a check actually ran.
 */
export function createUpdateChecker(deps: UpdateCheckerDeps) {
  const minGap = deps.minGapMs ?? UPDATE_CHECK_MIN_GAP_MS
  let lastAt = Number.NEGATIVE_INFINITY
  let inFlight = false

  return async function maybeCheck(): Promise<boolean> {
    if (inFlight) return false
    if (!deps.isOnline() || deps.isInstalling()) return false
    const t = deps.now()
    if (t - lastAt < minGap) return false
    lastAt = t
    inFlight = true
    try {
      await deps.update()
    } catch {
      // Offline blips / 404 during a deploy: try again next time.
    } finally {
      inFlight = false
    }
    return true
  }
}
