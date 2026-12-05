/**
 * One pending "tear down after the fade-out" timer per layer.
 *
 * A layer's `stop()` fades its gain to 0 and schedules a teardown. If the
 * layer is started again before that timer fires (pause → play during the
 * fade, or a bank reused by a quick second crossfade), the stale timer must
 * not run, or it would kill the freshly started nodes and leave the layer
 * silent while the UI still says "playing". `start()` calls {@link cancel}.
 */
export class DeferredTeardown {
  private timer: ReturnType<typeof setTimeout> | null = null

  /** Replace any pending teardown with `fn` after `delayMs`. */
  schedule(delayMs: number, fn: () => void): void {
    this.cancel()
    this.timer = setTimeout(() => {
      this.timer = null
      fn()
    }, Math.max(0, delayMs))
  }

  /** Drop the pending teardown, if any. */
  cancel(): void {
    if (this.timer != null) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  isPending(): boolean {
    return this.timer != null
  }
}
