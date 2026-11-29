/**
 * A once-per-second countdown tick that measures real elapsed time.
 *
 * Plain `setInterval(…, 1000)` counting ticks drifts badly when a phone locks
 * or the tab is backgrounded: browsers throttle or freeze timers, so a 10-min
 * session could last much longer while audio keeps playing. This helper
 * reports how many whole seconds actually passed since the last report, so
 * countdowns catch up as soon as JS runs again.
 *
 * Returns the interval id (clear with `window.clearInterval`).
 */
export function setWallClockSecondInterval(
  onSeconds: (elapsedSec: number) => void,
  now: () => number = () => Date.now(),
): number {
  let last = now()
  return window.setInterval(() => {
    const elapsed = Math.floor((now() - last) / 1000)
    if (elapsed < 1) return
    last += elapsed * 1000
    onSeconds(elapsed)
  }, 250)
}
