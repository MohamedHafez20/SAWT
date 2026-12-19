import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { earColor, ear } from '../constants.js'

// Each ear's test results as a spec sheet. Numbers count up when scrolled into view.
const Models = ({ models }) => {
  const ref = useRef()
  const sets = [...new Set(models.flatMap(m => Object.keys(m.wer || {})))]

  useGSAP(() => {
    if (!models.length) return
    gsap.utils.toArray('.num').forEach(el => {
      const o = { v: 0 }
      gsap.to(o, {
        v: parseFloat(el.dataset.v), duration: 1.4, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' },
        onUpdate: () => { el.textContent = o.v.toFixed(2) },
      })
    })
  }, { scope: ref, dependencies: [models] })

  return (
    <section id="models" ref={ref} className="py-20 md:py-28">
      <div className="wrap">
        <p className="label">The three ears · word error rate on held-out test sets (lower is better)</p>
        <h2 className="display text-4xl md:text-6xl mt-4">Teaching one dialect <span className="text-aurora">costs</span> another</h2>
        <p className="mt-5 max-w-2xl text-mute">
          Fine-tuning on Common Voice almost halved the error on Modern Standard Arabic. Training further on
          4.4 hours of Egyptian TV speech cut Egyptian errors by 31 points, and gave back most of the Common
          Voice gain: catastrophic forgetting, measured.
        </p>

        <div className="mt-12 grid gap-px overflow-hidden rounded-[28px] border border-white/[0.08] bg-white/[0.08] md:grid-cols-3">
          {models.map(m => {
            const c = earColor(m.key)
            return (
              <article key={m.key} className="bg-night p-6 md:p-8">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs" style={{ color: c }}>{m.run}</span>
                  <span className="pill-line" style={{ borderColor: c, color: c }}>{ear[m.key]?.label}</span>
                </div>
                <h3 className="mt-4 font-sans text-2xl font-medium leading-tight">{m.name.replace(/^R\d+: /, '')}</h3>
                <p className="mt-2 text-sm text-mute">{m.description}</p>
                <dl className="mt-8 space-y-4">
                  {sets.map(s => {
                    const v = m.wer?.[s]
                    return (
                      <div key={s} className="flex items-baseline justify-between border-b border-white/[0.08] pb-3">
                        <dt className="text-sm">{s}</dt>
                        <dd className="font-mono text-2xl tabular-nums" style={{ color: v == null ? undefined : c }}>
                          {v == null
                            ? <span className="text-sm text-mute">not tested</span>
                            : <><span className="num" data-v={v}>{v.toFixed(2)}</span><span className="text-base">%</span></>}
                        </dd>
                      </div>
                    )
                  })}
                </dl>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Models
