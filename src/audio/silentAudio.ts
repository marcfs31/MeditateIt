/**
 * A short, fully silent PCM WAV, generated at runtime.
 *
 * Played on a loop through a normal `<audio>` element while a session runs,
 * so the OS sees ordinary media playback: iOS keeps the page's audio session
 * active with the screen locked, and Android shows the media notification /
 * lock-screen controls wired up in `mediaSession.ts`. Neither treats a bare
 * Web Audio graph (or a MediaStream) that way.
 *
 * Served as a `data:` URL (CSP: `media-src 'self' data:`) so it needs no
 * network and no service-worker range-request support.
 */

/** Chrome only promotes media ≥ 5 s to a media notification. */
export const SILENT_LOOP_SEC = 8
const SAMPLE_RATE = 8000

/** Mono 16-bit PCM WAV of digital silence. */
export function createSilentWav(
  seconds: number = SILENT_LOOP_SEC,
  sampleRate: number = SAMPLE_RATE,
): Uint8Array {
  const samples = Math.max(1, Math.round(seconds * sampleRate))
  const dataBytes = samples * 2
  const bytes = new Uint8Array(44 + dataBytes)
  const view = new DataView(bytes.buffer)
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      bytes[offset + i] = text.charCodeAt(i)
    }
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true) // fmt chunk size
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true) // byte rate
  view.setUint16(32, 2, true) // block align
  view.setUint16(34, 16, true) // bits per sample
  ascii(36, 'data')
  view.setUint32(40, dataBytes, true)
  // Sample bytes are already 0 (silence).
  return bytes
}

let cachedUri: string | null = null

/** `data:audio/wav;base64,…` for {@link createSilentWav}; cached. */
export function silentWavDataUri(): string {
  if (cachedUri) return cachedUri
  const bytes = createSilentWav()
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  cachedUri = `data:audio/wav;base64,${btoa(binary)}`
  return cachedUri
}
