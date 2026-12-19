import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { dialects, earColor } from '../constants.js'

const MAX = 130 // top of the scale, in % WER

// Eight dialects from west to east, untrained vs MSA-trained, on the Casablanca test set.
const Dialects = () => {
  const ref = useRef()
  useGSAP(() => {
    gsap.from('.d-bar', {
      scaleY: 0, transformOrigin: 'bottom', duration: 1.2, ease: 'expo.out', stagger: 0.04,
      scrollTrigger: { trigger: ref.current, start: 'top 70%' },
    })
    gsap.from('.d-val', {
      opacity: 0, duration: 0.6, delay: 0.6, stagger: 0.04,
      scrollTrigger: { trigger: ref.current, start: 'top 70%' },
    })
  }, { scope: ref })

  return (
    <section id="dialects" ref={ref} className="bg-night-2 py-20 md:py-28">
      <div className="wrap">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="label">Across the Arab world · west → east</p>
            <h2 className="display text-4xl md:text-6xl mt-4">Training on MSA helps where the model <span className="text-aurora">made things up</span>, and hurts where it didn't</h2>
          </div>
          <div className="lg:col-span-5 space-y-3 text-mute">
            <p>
              Word error rate on the Casablanca test set (6,818 clips). The untrained model loops in the
              Maghrebi dialects, inventing more words than were spoken, so it goes above 100%.
            </p>
            <div className="flex gap-4 font-mono text-xs">
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: earColor('small') }} />Untrained</span>
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: earColor('r6') }} />R6 · MSA ear</span>
            </div>
          </div>
        </div>

        <div className="mt-14 overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="relative h-72 border-b border-white/30">
              <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-signal/70"
                style={{ bottom: `${(100 / MAX) * 85}%` }}>
                <span className="absolute -top-5 right-0 font-mono text-[11px] text-signal">100% · as many errors as words</span>
              </div>
              <div className="grid h-full grid-cols-8 gap-3 md:gap-5">
                {dialects.map(d => (
                  <div key={d.name} className="flex h-full items-end justify-center gap-1.5">
                    {[['small', d.small], ['r6', d.r6]].map(([k, v]) => (
                      <div key={k} className="flex h-full w-1/3 flex-col items-center justify-end">
                        <span className="d-val mb-1 font-mono text-[11px] tabular-nums" style={{ color: earColor(k) }}>{Math.round(v)}</span>
                        <div className="d-bar w-full rounded-t-md" style={{ height: `${(Math.min(v, MAX) / MAX) * 85}%`, background: earColor(k) }} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-8 gap-3 md:gap-5">
              {dialects.map(d => {
                const better = d.r6 < d.small
                return (
                  <div key={d.name}>
                    <p className="mt-3 text-center font-medium">{d.name}</p>
                    <p className="text-center font-arabic text-sm text-mute" dir="rtl">{d.ar}</p>
                    <p className={`mt-1 text-center font-mono text-[11px] ${better ? 'text-sky' : 'text-signal'}`}>
                      {better ? '−' : '+'}{Math.abs(d.r6 - d.small).toFixed(1)} pts
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Dialects
