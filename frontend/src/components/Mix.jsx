import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { API, earColor, ear } from '../constants.js'

// Loose Arabic comparison: no diacritics, unified alef/hamza, no punctuation.
const norm = w => w
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[^\p{L}\p{N}]/gu, '')

// Words a model wrote that none of the other models wrote: where the ears disagree.
function uniqueWords(results) {
  const sets = Object.fromEntries(results.map(r => [r.key, new Set(r.text.split(/\s+/).map(norm).filter(Boolean))]))
  return Object.fromEntries(results.map(r => {
    const others = results.filter(o => o.key !== r.key).map(o => sets[o.key])
    return [r.key, w => others.length > 0 && others.every(s => !s.has(norm(w)))]
  }))
}

const Wave = ({ peaks, color, progress }) => (
  <svg viewBox={`0 0 ${peaks.length * 4} 40`} preserveAspectRatio="none" className="h-12 w-full" aria-hidden="true">
    {peaks.map((p, i) => {
      const h = Math.max(2, p * 36)
      const played = i / peaks.length < progress
      return <rect key={i} x={i * 4} y={20 - h / 2} width="2.4" height={h} rx="1.2"
        fill={color} opacity={played ? 1 : 0.32} />
    })}
  </svg>
)

const Mix = ({ clip, models, onError }) => {
  const [selected, setSelected] = useState(null)
  const [guards, setGuards] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const audioRef = useRef()
  const ref = useRef()
  const chosen = selected ?? models.map(m => m.key)

  useEffect(() => { setResult(null); setProgress(0); setPlaying(false) }, [clip])

  useEffect(() => {
    if (!playing) return
    let raf
    const tick = () => {
      const a = audioRef.current
      if (a) setProgress(a.duration ? a.currentTime / a.duration : 0)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  useGSAP(() => {
    if (!clip) return
    gsap.from('.lane', { x: -30, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.08 })
  }, { scope: ref, dependencies: [clip] })

  useGSAP(() => {
    if (!result) return
    gsap.from('.transcript', { opacity: 0, y: 10, duration: 0.7, ease: 'power2.out', stagger: 0.1 })
  }, { scope: ref, dependencies: [result] })

  async function transcribe() {
    setBusy(true); setResult(null)
    const form = new FormData()
    form.append('file', clip.wav, 'clip.wav')
    form.append('models', chosen.join(','))
    form.append('guards', String(guards))
    try {
      const r = await fetch(`${API}/api/transcribe`, { method: 'POST', body: form })
      const body = await r.json()
      if (!r.ok) throw new Error(body.detail || r.status)
      setResult(body)
    } catch (e) {
      onError(`Transcription failed: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  const play = () => {
    const a = audioRef.current
    if (!a) return
    if (a.paused) { a.play(); setPlaying(true) } else { a.pause(); setPlaying(false) }
  }
  const toggle = k => setSelected(chosen.includes(k) ? chosen.filter(x => x !== k) : [...chosen, k])
  const byKey = Object.fromEntries((result?.results ?? []).map(r => [r.key, r]))
  const isUnique = result ? uniqueWords(result.results) : {}

  return (
    <section id="mix" ref={ref} className="py-20 md:py-28">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="label">Compare</p>
            <h2 className="display text-4xl md:text-6xl mt-4">The same sound,<br /><span className="text-aurora">three transcripts</span></h2>
          </div>
          <p className="max-w-sm text-mute">
            Each lane is one model listening to your clip. Underlined words are ones only that model heard,
            which is where the ears disagree.
          </p>
        </div>

        <div className="glass mt-10 overflow-hidden">
          {/* Transport */}
          <div className="flex flex-wrap items-center gap-4 border-b border-white/[0.08] px-5 py-4 md:px-7">
            <button onClick={play} disabled={!clip} aria-label={playing ? 'Pause' : 'Play'}
              className="flex size-11 items-center justify-center rounded-full border border-white/25 transition hover:bg-bone hover:text-night disabled:opacity-30">
              {playing
                ? <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" /></svg>
                : <svg viewBox="0 0 24 24" className="size-4 translate-x-px" fill="currentColor"><path d="M7 5l12 7-12 7z" /></svg>}
            </button>
            <div className="min-w-0">
              <p className="font-medium">{clip ? clip.label : 'No clip yet'}</p>
              <p className="font-mono text-xs text-mute">
                {clip ? `${clip.seconds.toFixed(1)} s · 16 kHz mono` : 'Record or drop a file above'}
              </p>
            </div>
            {clip && <audio ref={audioRef} src={clip.url} onEnded={() => { setPlaying(false); setProgress(1) }} />}
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-mute" title="Our E1 setting: blocks repeated phrases">
                <span className={`relative h-5 w-9 rounded-full transition ${guards ? 'bg-copper' : 'bg-white/15'}`}>
                  <span className={`absolute top-0.5 size-4 rounded-full bg-night transition-all ${guards ? 'left-[18px]' : 'left-0.5'}`} />
                </span>
                <input type="checkbox" className="hidden" checked={guards} onChange={e => setGuards(e.target.checked)} />
                Loop guards
              </label>
              <button className="pill-light" onClick={transcribe} disabled={!clip || busy || chosen.length === 0}>
                {busy ? 'Listening…' : 'Transcribe'}
              </button>
            </div>
          </div>

          {/* Lanes */}
          <div className="relative divide-y divide-white/[0.08]">
            {models.map(m => {
              const on = chosen.includes(m.key)
              const c = earColor(m.key)
              const r = byKey[m.key]
              return (
                <div key={m.key} className="lane">
                <div className={`grid gap-4 px-5 py-5 md:grid-cols-[240px_1fr] md:px-7 transition-opacity ${on ? '' : 'opacity-40'}`}>
                  <button onClick={() => toggle(m.key)} className="flex items-start gap-3 text-left">
                    <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-md border-2"
                      style={{ borderColor: c, background: on ? c : 'transparent' }}>
                      {on && <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="white" strokeWidth="2"><path d="M2.5 6.5l2.5 2.5 4.5-5" /></svg>}
                    </span>
                    <span>
                      <span className="font-mono text-xs" style={{ color: c }}>{m.run} · {ear[m.key]?.label}</span>
                      <span className="block font-medium leading-tight">{m.name.replace(/^R\d+: /, '')}</span>
                      {r && <span className="font-mono text-xs text-mute">{r.seconds} s</span>}
                    </span>
                  </button>
                  <div className="min-w-0">
                    {clip
                      ? <Wave peaks={clip.peaks} color={c} progress={progress} />
                      : <div className="h-12 rounded-lg border border-dashed border-white/[0.08]" />}
                    <p className="transcript mt-3 min-h-[2.5rem] font-arabic text-2xl leading-relaxed md:text-[1.7rem]" dir="rtl" lang="ar">
                      {busy && on && <span className="inline-block h-6 w-2/3 animate-pulse rounded bg-white/10 align-middle" />}
                      {!busy && r && (r.text
                        ? r.text.split(/(\s+)/).map((w, i) => /\s+/.test(w) ? w
                          : <span key={i} className={isUnique[m.key]?.(w) ? 'underline decoration-2 underline-offset-[10px]' : ''}
                              style={isUnique[m.key]?.(w) ? { textDecorationColor: c } : undefined}>{w}</span>)
                        : <span className="text-mute">(heard nothing)</span>)}
                      {!busy && !r && <span className="font-sans text-base text-mute">{clip ? 'Press Transcribe' : '—'}</span>}
                    </p>
                  </div>
                </div>
                </div>
              )
            })}
          </div>
        </div>
        {result && (
          <p className="mt-4 font-mono text-xs text-mute">
            {result.duration_s} s of audio · {result.device.toUpperCase()} · loop guards {result.guards ? 'on' : 'off'} · greedy decoding, Arabic forced
          </p>
        )}
      </div>
    </section>
  )
}

export default Mix
