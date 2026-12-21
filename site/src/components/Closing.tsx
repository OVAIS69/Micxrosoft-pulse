import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { DownloadButton, LogoMark } from './Brand';

type FinalCTAProps = {
  downloadHref: string;
};

export function FinalCTA({ downloadHref }: FinalCTAProps) {
  return (
    <section id="download" className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-10 px-6 py-20 md:py-32">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="liquid-glass relative overflow-hidden rounded-3xl px-8 py-16 text-center md:py-24"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(600px circle at 50% 0%, rgba(255,255,255,0.15), transparent 70%)',
            opacity: 0.3,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(520px circle at 50% 100%, rgba(255,45,135,0.18), transparent 72%)',
            opacity: 0.7,
          }}
        />

        <div className="relative">
          <h2 className="text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl">
            Press play.
            <br />
            Hear everything.
          </h2>
          <p className="mx-auto mt-6 max-w-md text-sm leading-[1.6] text-white/60">
            Download Micxrosoft PulseFX for Windows and hear your music, games and videos the
            way they were meant to sound. Free, private, and running in seconds.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <DownloadButton href={downloadHref} label="Download PulseFX" />
            <a
              href="#system"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-white/5"
            >
              System Audio guide
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>
          <p className="mt-5 text-xs text-white/35">
            Windows 10 / 11 · 64-bit · No account needed
          </p>
        </div>
      </motion.div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="h-6 w-6 text-white" />
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">
              Micxrosoft PulseFX
            </div>
            <div className="mt-0.5 text-xs text-white/40">
              The download installs as PulseFX — your desktop sound enhancer.
            </div>
          </div>
        </div>
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-white/50">
          <a href="#features" className="transition-colors hover:text-white">
            Features
          </a>
          <a href="#system" className="transition-colors hover:text-white">
            System Audio
          </a>
          <a href="#how-to-run" className="transition-colors hover:text-white">
            How to run
          </a>
          <a href="#editions" className="transition-colors hover:text-white">
            Editions
          </a>
          <a href="#download" className="transition-colors hover:text-white">
            Download
          </a>
        </nav>
      </div>
      <div className="mx-auto max-w-6xl px-6 pb-10 text-[11px] leading-[1.6] text-white/30">
        Built with Electron and the Web Audio API. System Audio mode uses VB-CABLE by
        VB-Audio Software (www.vb-audio.com), downloaded on demand from VB-Audio by the
        in-app setup button and not bundled with PulseFX. PulseFX is an independent desktop
        sound enhancer.
      </div>
    </footer>
  );
}
