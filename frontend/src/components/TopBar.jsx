import { navLinks } from '../constants.js'

const TopBar = ({ health }) => (
  <header className="fixed top-0 z-40 w-full">
    <div className="wrap flex h-20 items-center justify-between gap-6">
      <a href="#home" className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full border border-white/20 font-kufi text-sm text-copper">ص</span>
        <span className="font-sans text-2xl font-semibold uppercase tracking-[0.08em]">Sawt</span>
      </a>
      <nav className="hidden md:flex items-center gap-8 text-sm text-bone/80">
        {navLinks.map(l => <a key={l.id} href={`#${l.id}`} className="transition hover:text-bone">{l.title}</a>)}
      </nav>
      <div className="flex items-center gap-3">
        <span className="pill-line hidden sm:inline-flex" title="Backend status">
          <span className={`size-1.5 rounded-full ${health ? 'bg-sky shadow-[0_0_8px_#6aa8ff]' : 'bg-signal animate-pulse'}`} />
          {health ? `${health.device.toUpperCase()} · ${health.models.length} ears` : 'offline'}
        </span>
        <a href="#mix" className="pill-light">Compare <span aria-hidden>↗</span></a>
      </div>
    </div>
  </header>
)

export default TopBar
