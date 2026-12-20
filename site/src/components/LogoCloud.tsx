import { motion } from 'motion/react';

const NAMES = ['Spotify', 'Chrome', 'YouTube', 'Steam', 'Discord', 'VLC', 'Edge', 'TIDAL'];

export function LogoCloud() {
  return (
    <section className="relative z-10 mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="text-center text-xs uppercase tracking-widest text-white/40"
      >
        Plays nicely with everything on your desktop
      </motion.p>
      <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-8">
        {NAMES.map((name, i) => (
          <motion.span
            key={name}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.45, delay: i * 0.05, ease: 'easeOut' }}
            className="text-center text-sm font-semibold tracking-tight text-white/50 transition-colors duration-300 hover:text-white"
          >
            {name}
          </motion.span>
        ))}
      </div>
    </section>
  );
}
