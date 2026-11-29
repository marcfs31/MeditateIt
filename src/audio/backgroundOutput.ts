/**
 * Background / lock-screen playback support.
 *
 * Mobile browsers treat a bare `AudioContext → destination` graph as
 * "ambient" sound: iOS suspends it when the screen locks or the app goes to
 * the background, and Android may drop it without a media notification.
 * Real media playback (an `<audio>` element) is allowed to keep running.
 *
 * So we route the engine's final output into a `MediaStreamAudioDestinationNode`
 * and play that stream through a hidden `<audio>` element. The OS then sees a
 * normal media session (lock-screen controls, background playback), while the
 * generative graph stays exactly the same.
 *
 * On iOS 17+ we additionally set `navigator.audioSession.type = 'playback'`,
 * which also makes audio ignore the silent switch, like any music app.
 *
 * Everything degrades gracefully: if the stream route is unavailable or its
 * `play()` is rejected, the graph is connected straight to `ctx.destination`
 * as before.
 */

interface AudioSessionLike {
  type: string
}

/** Ask iOS Safari (17+) for a "playback" audio session. No-op elsewhere. */
export function requestPlaybackAudioSession(): void {
  if (typeof navigator === 'undefined') return
  const session = (navigator as Navigator & { audioSession?: AudioSessionLike })
    .audioSession
  if (!session) return
  try {
    if (session.type !== 'playback') session.type = 'playback'
  } catch {
    /* read-only or unsupported value */
  }
}

export type OutputRoute = 'media-element' | 'direct'

/**
 * Owns the last hop of the graph: `source → (media element | destination)`.
 * Call {@link play} from a user gesture (start / resume) and {@link pause}
 * once the engine has faded out.
 */
export class BackgroundOutput {
  private readonly ctx: AudioContext
  private readonly source: AudioNode
  private streamDest: MediaStreamAudioDestinationNode | null = null
  private element: HTMLAudioElement | null = null
  private route: OutputRoute = 'direct'

  constructor(ctx: AudioContext, source: AudioNode) {
    this.ctx = ctx
    this.source = source
    if (!this.tryMediaElementRoute()) {
      this.connectDirect()
    }
  }

  getRoute(): OutputRoute {
    return this.route
  }

  /**
   * Start / resume the media element. Must run inside the user-gesture task
   * the first time (autoplay policy). Falls back to a direct route if the
   * browser refuses to play the stream.
   */
  async play(): Promise<void> {
    const el = this.element
    if (this.route !== 'media-element' || !el) return
    if (!el.paused) return
    try {
      await el.play()
    } catch {
      // Autoplay refused or stream playback unsupported — keep sound working
      // in the foreground at least.
      this.fallbackToDirect()
    }
  }

  /** Pause the media element (after the engine fade-out has completed). */
  pause(): void {
    if (this.route !== 'media-element' || !this.element) return
    try {
      this.element.pause()
    } catch {
      /* ignore */
    }
  }

  private tryMediaElementRoute(): boolean {
    if (typeof document === 'undefined') return false
    if (typeof this.ctx.createMediaStreamDestination !== 'function') return false
    try {
      const streamDest = this.ctx.createMediaStreamDestination()
      const el = document.createElement('audio')
      el.setAttribute('playsinline', '')
      el.setAttribute('aria-hidden', 'true')
      el.preload = 'auto'
      el.autoplay = false
      el.loop = false
      el.style.display = 'none'
      el.srcObject = streamDest.stream
      document.body.appendChild(el)

      this.source.connect(streamDest)
      this.streamDest = streamDest
      this.element = el
      this.route = 'media-element'
      return true
    } catch {
      this.teardownElement()
      return false
    }
  }

  private fallbackToDirect(): void {
    if (this.route === 'direct') return
    try {
      if (this.streamDest) this.source.disconnect(this.streamDest)
    } catch {
      /* already disconnected */
    }
    this.teardownElement()
    this.connectDirect()
  }

  private connectDirect(): void {
    this.source.connect(this.ctx.destination)
    this.route = 'direct'
  }

  private teardownElement(): void {
    if (this.element) {
      try {
        this.element.pause()
        this.element.srcObject = null
        this.element.remove()
      } catch {
        /* ignore */
      }
    }
    this.element = null
    this.streamDest = null
  }
}
