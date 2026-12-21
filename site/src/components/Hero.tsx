import type { CSSProperties } from 'react';
import { motion } from 'motion/react';
import { DownloadButton, LogoMark } from './Brand';

const gradientStyle: CSSProperties = {
  backgroundImage:
    'linear-gradient(to right, #ff2d87 0%, #ffc2e2 16%, #ff5aa5 32%, #ffb3dd 50%, #ff2d87 66%, #ff9ccf 82%, #ff2d87 100%)',
  backgroundSize: '200% auto',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
  filter: 'url(#c3-noise)',
};

type HeroProps = {
  downloadHref: string;
};

export function Hero({ downloadHref }: HeroProps) {
  return (
    <section
      id="top"
      className="relative z-10 flex flex-col items-center pb-20 pt-16 text-center md:pt-28"
    >
      <motion.h1
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="px-6 text-4xl font-semibold leading-[0.9] tracking-tight md:text-7xl"
      >
        <span className="block text-white">Your sound.</span>
        <span className="animate-shiny block" style={gradientStyle}>
          Revitalized
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="mt-8 max-w-md px-6 text-base leading-[1.5] text-white/60 md:px-0"
      >
        Micxrosoft PulseFX is the studio-grade sound enhancer for Windows. It turns
        everything your PC plays — music, games, videos, calls — into a wider, deeper,
        clearer signal with a 10-band EQ, five one-knob effects and echo-free system audio.
        Installer optionally includes VB-CABLE virtual audio driver for System Audio mode.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="mt-9 flex flex-col items-center gap-4"
      >
        <DownloadButton href={downloadHref} />
        <p className="text-xs text-white/40">
          Download for Windows 10 / 11 · x64 · Free
        </p>
      </motion.div>
    </section>
  );
}

const menuItems = ['File', 'Audio', 'Effects', 'View', 'Window', 'Help'];

export function MenuBarStrip() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.9, duration: 0.5 }}
      className="relative z-10 w-full border-t border-b border-white/10 bg-black/40 backdrop-blur-md"
    >
      <div className="mx-auto flex h-10 max-w-6xl items-center justify-between px-6 text-xs">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="flex items-center gap-1.5 text-white">
            <LogoMark className="h-3.5 w-3.5" />
            <span className="font-bold tracking-tight">Micxrosoft PulseFX</span>
          </div>
          {menuItems.map((item, i) => (
            <span
              key={item}
              className={`font-medium text-white/55 ${
                i > 3 ? 'hidden md:inline' : i > 2 ? 'hidden sm:inline' : ''
              }`}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2 text-white/55">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <span className="hidden sm:inline">Wed May 6 1:09 PM</span>
          <span className="inline-flex items-center gap-1.5 sm:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Live
          </span>
        </div>
      </div>
    </motion.div>
  );
}
