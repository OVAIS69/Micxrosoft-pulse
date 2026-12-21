import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { DownloadButton, LogoMark } from './Brand';

const links = [
  { label: 'Features', href: '#features' },
  { label: 'System Audio', href: '#system' },
  { label: 'How to run', href: '#how-to-run' },
  { label: 'Editions', href: '#editions' },
  { label: 'Download', href: '#download' },
];

type NavbarProps = {
  downloadHref: string;
};

export function Navbar({ downloadHref }: NavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <motion.nav
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6"
    >
      <a
        href="#top"
        aria-label="Micxrosoft PulseFX home"
        className="text-white transition-colors hover:text-brand"
      >
        <LogoMark className="h-8 w-8" />
      </a>

      <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex">
        {links.map((link, i) => (
          <motion.a
            key={link.href}
            href={link.href}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05, duration: 0.45, ease: 'easeOut' }}
            className="text-sm font-medium text-white/70 transition-colors hover:text-white"
          >
            {link.label}
          </motion.a>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:block">
          <DownloadButton href={downloadHref} />
        </div>
        <button
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-white transition-colors hover:bg-white/10 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="liquid-glass absolute left-4 right-4 top-[72px] z-40 rounded-2xl p-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-white/75 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="mt-3">
              <DownloadButton href={downloadHref} full />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.nav>
  );
}
