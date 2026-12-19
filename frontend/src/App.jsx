import { useEffect, useMemo, useState } from 'react'
import { API } from './constants.js'
import Preloader from './components/Preloader.jsx'
import TopBar from './components/TopBar.jsx'
import Hero from './components/Hero.jsx'
import Mix from './components/Mix.jsx'
import Dialects from './components/Dialects.jsx'
import Models from './components/Models.jsx'
import Footer from './components/Footer.jsx'

const GlowLine = ({ x }) => <div className="glow-line" style={{ '--x': x }} />

export default function App() {
  const [models, setModels] = useState([])
  const [health, setHealth] = useState(null)
  const [clip, setClip] = useState(null)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  // The preloader waits for the backend (with its own time limit).
  const ready = useMemo(() =>
    Promise.all([fetch(`${API}/api/health`), fetch(`${API}/api/models`)])
      .then(async ([h, m]) => {
        if (!h.ok || !m.ok) throw new Error('backend answered with an error')
        setHealth(await h.json()); setModels(await m.json())
      })
      .catch(e => setError(`Cannot reach the backend (${e.message}). Start it with: uvicorn app:app --port 8000`)),
  [])

  useEffect(() => { document.body.style.overflow = loaded ? '' : 'hidden' }, [loaded])

  function onClip(c) {
    if (clip?.url) URL.revokeObjectURL(clip.url)
    setError('')
    setClip(c)
    setTimeout(() => document.getElementById('mix')?.scrollIntoView({ behavior: 'smooth' }), 250)
  }

  return (
    <>
      {!loaded && <Preloader ready={ready} onDone={() => setLoaded(true)} />}
      <TopBar health={health} />
      <main>
        <Hero started={loaded} onClip={onClip} onError={setError} />
        {error && (
          <div className="wrap">
            <p className="my-6 rounded-2xl border border-signal/40 bg-signal/10 px-5 py-3 text-signal">{error}</p>
          </div>
        )}
        <GlowLine x="18%" />
        <Mix clip={clip} models={models} onError={setError} />
        <GlowLine x="64%" />
        <Dialects />
        <GlowLine x="36%" />
        <Models models={models} />
      </main>
      <Footer />
    </>
  )
}
