import { useEffect, useRef } from 'react'

const N = 1400 // points on the sphere

// Points spread evenly over a sphere (Fibonacci lattice).
const lattice = Array.from({ length: N }, (_, i) => {
  const y = 1 - (i / (N - 1)) * 2
  const r = Math.sqrt(1 - y * y)
  const a = i * Math.PI * (3 - Math.sqrt(5))
  return [Math.cos(a) * r, y, Math.sin(a) * r, i % 128]
})

// A glowing particle sphere that slowly turns and ripples with the microphone.
const Sphere = ({ stream, className = '' }) => {
  const ref = useRef()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const size = () => {
      canvas.width = canvas.clientWidth * dpr
      canvas.height = canvas.clientHeight * dpr
    }
    size()
    window.addEventListener('resize', size)

    let analyser, freq, audioCtx, raf, level = 0
    if (stream) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      analyser = audioCtx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8
      audioCtx.createMediaStreamSource(stream).connect(analyser)
      freq = new Uint8Array(analyser.frequencyBinCount)
    }

    const draw = t => {
      const w = canvas.width, h = canvas.height
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.34
      ctx.clearRect(0, 0, w, h)

      let target = 0
      if (analyser) {
        analyser.getByteFrequencyData(freq)
        target = freq.reduce((s, v) => s + v, 0) / freq.length / 255
      }
      level += (target - level) * 0.15

      // warm core glow behind the points
      const g = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.05, cx, cy, R * 1.5)
      g.addColorStop(0, `rgba(238,159,94,${0.32 + level * 0.5})`)
      g.addColorStop(0.45, 'rgba(149,131,255,0.10)')
      g.addColorStop(1, 'rgba(7,7,11,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      const ry = t / 9000, rx = 0.35 + Math.sin(t / 7000) * 0.1
      const cosY = Math.cos(ry), sinY = Math.sin(ry), cosX = Math.cos(rx), sinX = Math.sin(rx)
      for (const [x0, y0, z0, bin] of lattice) {
        const ripple = analyser
          ? (freq[bin] / 255) * 0.22
          : 0.025 * Math.sin(t / 900 + y0 * 6 + x0 * 3)
        const k = 1 + ripple + level * 0.12
        let x = x0 * k, y = y0 * k, z = z0 * k
        const xz = x * cosY - z * sinY; z = x * sinY + z * cosY; x = xz
        const yz = y * cosX - z * sinX; z = y * sinX + z * cosX; y = yz
        const depth = (z + 1.3) / 2.6 // 0 far … 1 near
        const px = cx + x * R, py = cy + y * R
        // copper on top, violet to blue towards the bottom: like a rim light
        const m = (y0 + 1) / 2
        const r = Math.round(238 - m * 132), gg = Math.round(159 - m * 30), b = Math.round(94 + m * 161)
        ctx.fillStyle = `rgba(${r},${gg},${b},${0.12 + depth * 0.85})`
        const s = (0.6 + depth * 1.6) * dpr * (1 + ripple * 2)
        ctx.fillRect(px - s / 2, py - s / 2, s, s)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); audioCtx?.close() }
  }, [stream])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}

export default Sphere
