import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { SplitText } from 'gsap/all'
import { useEffect, useRef, useState } from 'react'
import { prompts } from '../constants.js'
import { toWav16k } from '../audio.js'
import Sphere from './Sphere.jsx'

const PromptCycler = () => {
  const [i, setI] = useState(0)
  const ref = useRef()
  useEffect(() => {
    const id = setInterval(() => {
      gsap.to(ref.current, {
        opacity: 0, y: -8, duration: 0.3, ease: 'power2.in',
        onComplete: () => {
          setI(n => (n + 1) % prompts.length)
          gsap.fromTo(ref.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' })
        },
      })
    }, 4000)
    return () => clearInterval(id)
  }, [])
  const p = prompts[i]
  return (
    <div ref={ref} className="text-center">
      <p className="font-arabic text-xl md:text-2xl text-bone" dir="rtl" lang="ar">«{p.text}»</p>
      <p className="label mt-1 !tracking-[0.15em]">try saying · {p.dialect}</p>
    </div>
  )
}

const Hero = ({ started, onClip, onError }) => {
  const ref = useRef()
  const recRef = useRef(null)
  const fileRef = useRef()
  const [stream, setStream] = useState(null)
  const [secs, setSecs] = useState(0)

  useEffect(() => {
    if (!stream) return
    const t0 = performance.now()
    const id = setInterval(() => setSecs((performance.now() - t0) / 1000), 100)
    return () => clearInterval(id)
  }, [stream])

  useGSAP(() => {
    if (!started) return
    const split = new SplitText('.hero-h', { type: 'lines', linesClass: 'overflow-hidden pb-1' })
    const inner = new SplitText(split.lines, { type: 'lines' })
    gsap.from(inner.lines, { yPercent: 105, duration: 1.3, ease: 'expo.out', stagger: 0.12, delay: 0.2 })
    gsap.from('.hero-in', { opacity: 0, y: 14, duration: 1, ease: 'power2.out', stagger: 0.1, delay: 0.7 })
    gsap.from('.sphere', { opacity: 0, scale: 0.85, duration: 2.2, ease: 'expo.out' })
  }, { scope: ref, dependencies: [started] })

  async function finish(blob, label) {
    try {
      const { wav, seconds, peaks } = await toWav16k(blob)
      onClip({ wav, url: URL.createObjectURL(wav), seconds, peaks, label })
    } catch (e) {
      onError(`Could not decode that audio: ${e.message}`)
    }
  }

  async function toggle() {
    if (stream) return recRef.current?.stop()
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(s)
      const parts = []
      rec.ondataavailable = e => parts.push(e.data)
      rec.onstop = () => {
        s.getTracks().forEach(t => t.stop())
        setStream(null)
        finish(new Blob(parts, { type: rec.mimeType }), 'Your voice')
      }
      rec.start()
      recRef.current = rec
      setSecs(0)
      setStream(s)
    } catch (e) {
      onError(`Microphone not available: ${e.message}`)
    }
  }

  return (
    <section id="home" ref={ref} className="relative min-h-dvh overflow-hidden"
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; f && finish(f, f.name) }}>
      <div className="grain pointer-events-none absolute inset-0 opacity-[0.06]" />
      <Sphere stream={stream} className="sphere absolute left-1/2 top-[42%] h-[86vmin] w-[86vmin] -translate-x-1/2 -translate-y-1/2 md:left-[64%]" />

      {/* record control in the middle of the sphere */}
      <div className="absolute left-1/2 top-[42%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 md:left-[64%]">
        <button onClick={toggle} aria-label={stream ? 'Stop recording' : 'Start recording'}
          className={`hero-in group relative grid size-24 place-items-center rounded-full border backdrop-blur-md transition-colors-colors
            ${stream ? 'border-signal bg-signal/20' : 'border-white/25 bg-white/[0.04] hover:border-copper'}`}>
          {stream && <span className="absolute inset-0 animate-ping rounded-full border border-signal/60" />}
          {stream
            ? <span className="size-6 rounded-[5px] bg-signal" />
            : <svg viewBox="0 0 24 24" className="size-8 text-bone transition group-hover:text-copper" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>}
        </button>
        <span className={`hero-in font-mono text-xs tabular-nums tracking-[0.2em] ${stream ? 'text-signal' : 'text-mute'}`}>
          {stream ? `● REC ${secs.toFixed(1)} s` : 'TAP TO SPEAK'}
        </span>
      </div>

      <div className="hero-in absolute left-1/2 top-[76%] hidden w-max -translate-x-1/2 md:left-[64%] md:block">
        <PromptCycler />
      </div>

      <div className="wrap absolute inset-x-0 bottom-0 pb-10 md:pb-14">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="label hero-in">Arabic speech recognition · Whisper</p>
            <h1 className="hero-h display mt-4 text-[13vw] md:text-[6.6vw]">
              One voice.<br /><span className="text-aurora">Three ears.</span>
            </h1>
            <p className="hero-in mt-6 flex max-w-xl gap-3 text-base text-bone/80 md:text-lg">
              <span className="text-copper">+</span>
              <span>Speak once. Whisper small as OpenAI released it, after we taught it Modern Standard Arabic,
              and after we taught it Egyptian: each tells you what it heard.</span>
            </p>
          </div>
          <div className="hero-in flex flex-row gap-6 md:flex-col md:items-end md:gap-3">
            <button onClick={toggle} className="mono-link text-left">{stream ? 'Stop recording ↗' : 'Record ↗'}</button>
            <button onClick={() => fileRef.current.click()} className="mono-link text-left">Upload a clip ↗</button>
            <input ref={fileRef} type="file" accept="audio/*" hidden
              onChange={e => e.target.files[0] && finish(e.target.files[0], e.target.files[0].name)} />
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
