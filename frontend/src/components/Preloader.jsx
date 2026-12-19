import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'

// "Hello, I'm Sawt" with a thin progress line; leaves when the backend has answered.
const Preloader = ({ ready, onDone }) => {
  const ref = useRef()
  useGSAP(() => {
    const p = { v: 0 }
    const bar = ref.current.querySelector('.bar')
    gsap.from('.hello span', { opacity: 0, y: 14, duration: 0.8, ease: 'power3.out', stagger: 0.18 })
    gsap.to(p, { v: 0.8, duration: 1.8, ease: 'power1.out', onUpdate: () => { bar.style.transform = `scaleX(${p.v})` } })
    const minShow = new Promise(r => setTimeout(r, 1800))
    const safety = new Promise(r => setTimeout(r, 6000))
    Promise.race([Promise.all([ready, minShow]), safety]).then(() => {
      gsap.killTweensOf(p)
      gsap.timeline({ onComplete: onDone })
        .to(p, { v: 1, duration: 0.35, ease: 'none', onUpdate: () => { bar.style.transform = `scaleX(${p.v})` } })
        .to('.hello', { opacity: 0, y: -16, duration: 0.5, ease: 'power3.in' }, '+=0.15')
        .to('.track', { opacity: 0, duration: 0.3 }, '<')
        .to(ref.current, { opacity: 0, duration: 0.7, ease: 'power2.inOut' })
    })
  }, { scope: ref })

  return (
    <div ref={ref} className="fixed inset-0 z-[100] flex items-center justify-center bg-night">
      <p className="hello text-center text-lg leading-snug">
        <span className="block">Hello,</span>
        <span className="block">I'm <span className="text-copper">SAWT</span> <span className="font-kufi text-copper">صوت</span></span>
      </p>
      <div className="track absolute bottom-16 left-1/2 h-px w-[min(360px,70vw)] -translate-x-1/2 bg-white/10">
        <div className="bar h-full origin-left scale-x-0 bg-bone" />
      </div>
    </div>
  )
}

export default Preloader
