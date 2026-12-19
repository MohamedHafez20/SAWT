const Footer = () => (
  <footer className="relative overflow-hidden bg-night-2 text-bone">
    <span className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 select-none font-kufi text-[38vw] font-black leading-none text-bone/[0.05]" aria-hidden="true">
      صوت
    </span>
    <div className="wrap relative grid gap-10 py-20 md:grid-cols-2 md:items-end">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-bone/50">Speech Recognition System · course project</p>
        <p className="mt-5 max-w-md font-sans text-3xl font-medium leading-tight md:text-4xl">
          Benchmarking Whisper on Arabic, fine-tuning it, and measuring what it forgets.
        </p>
      </div>
      <div className="space-y-2 md:text-right">
        <p className="font-sans text-2xl font-medium">Ahmed · Mazin · Mohamed</p>
        <p className="text-bone/60">Alexandria University · Faculty of Engineering</p>
        <p className="font-mono text-xs text-bone/40">Whisper small · Hugging Face Transformers · FastAPI · React · runs locally, no audio leaves this machine</p>
      </div>
    </div>
  </footer>
)

export default Footer
