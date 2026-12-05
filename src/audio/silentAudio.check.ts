/**
 * Silent keep-alive WAV: valid header, all-zero samples, long enough for a
 * media notification. Run via: npm test
 */
import { SILENT_LOOP_SEC, createSilentWav, silentWavDataUri } from './silentAudio'

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg)
}

const wav = createSilentWav(1, 8000)
const view = new DataView(wav.buffer)
const text = (o: number, n: number) =>
  String.fromCharCode(...wav.subarray(o, o + n))

assert(text(0, 4) === 'RIFF' && text(8, 4) === 'WAVE', 'RIFF/WAVE header')
assert(text(12, 4) === 'fmt ' && text(36, 4) === 'data', 'fmt/data chunks')
assert(view.getUint16(20, true) === 1, 'PCM format')
assert(view.getUint32(24, true) === 8000, 'sample rate')
assert(view.getUint32(40, true) === 16000, 'data size = 1 s of 16-bit mono')
assert(view.getUint32(4, true) === wav.length - 8, 'RIFF size')
assert(wav.length === 44 + 16000, 'total length')
assert(wav.subarray(44).every((b) => b === 0), 'samples are silent')

assert(SILENT_LOOP_SEC >= 5, 'loop ≥ 5 s (Chrome media notification)')
const uri = silentWavDataUri()
assert(uri.startsWith('data:audio/wav;base64,UklGR'), 'data URI starts with RIFF')
assert(silentWavDataUri() === uri, 'data URI cached')

console.log('silentAudio.check: ok')
