// Turn any audio the browser can decode (a recording, an mp3, an m4a...)
// into a 16 kHz mono WAV file the backend reads without ffmpeg, plus the
// samples so the page can draw the waveform.

const TARGET_SR = 16000

export async function toWav16k(blob) {
  const buf = await blob.arrayBuffer()
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  let decoded
  try {
    decoded = await ctx.decodeAudioData(buf)
  } finally {
    ctx.close()
  }
  const frames = Math.max(1, Math.ceil(decoded.duration * TARGET_SR))
  const offline = new OfflineAudioContext(1, frames, TARGET_SR)
  const src = offline.createBufferSource()
  src.buffer = decoded // multi-channel input is mixed down to the 1 output channel
  src.connect(offline.destination)
  src.start()
  const rendered = await offline.startRendering()
  const samples = rendered.getChannelData(0)
  return { wav: encodeWav(samples, TARGET_SR), seconds: decoded.duration, peaks: peaksOf(samples, 160) }
}

// Loudest absolute sample in each of n equal slices, scaled so the loudest slice is 1.
function peaksOf(samples, n) {
  const size = Math.max(1, Math.floor(samples.length / n))
  const out = Array.from({ length: n }, (_, i) => {
    let m = 0
    for (let j = i * size; j < Math.min((i + 1) * size, samples.length); j++) m = Math.max(m, Math.abs(samples[j]))
    return m
  })
  const top = Math.max(...out, 1e-6)
  return out.map(v => v / top)
}

function encodeWav(samples, sr) {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const str = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); out.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE')
  str(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true)
  out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true)
  str(36, 'data'); out.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]))
    out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true)
  }
  return new Blob([out], { type: 'audio/wav' })
}
