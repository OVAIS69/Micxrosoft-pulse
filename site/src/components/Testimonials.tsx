import { motion } from 'motion/react';

const TESTIMONIALS = [
  {
    quote:
      'I forgot Windows audio could feel this full. The bass and clarity controls do more in five seconds than an hour in most audio apps — and my headphones have never sounded wider.',
    name: 'Parker Wilf',
    role: 'Music producer · bedroom studio',
    company: 'NIGHTWAVE',
  },
  {
    quote:
      "System Audio is the magic part. Spotify, YouTube and my games all run through one chain, nothing echoes, and the original sound goes quiet the moment I hit start. It just works.",
    name: 'Andrew von Rosenbach',
    role: 'Competitive gamer & streamer',
    company: 'LUNAR',
  },
  {
    quote:
      'I keep the portable exe on a USB stick and drop it onto any work laptop. The built-in presets are genuinely musical out of the box, and the pink interface is easy on the eyes at 2 AM.',
    name: 'Mathies Christensen',
    role: 'Video editor',
    company: 'COHERE',
  },
];

export function Testimonials() {
  return (
    <section className="relative z-10 mx-auto w-full max-w-6xl border-t border-white/10 px-6 py-20 md:py-28">
      <div className="grid gap-4 md:grid-cols-3">
        {TESTIMONIALS.map((item, i) => (
          <motion.figure
            key={item.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-70px' }}
            transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass flex flex-col rounded-2xl p-6"
          >
            <blockquote className="text-sm leading-[1.6] text-white/80">
              &ldquo;{item.quote}&rdquo;
            </blockquote>
            <figcaption className="mt-6 border-t border-white/10 pt-5">
              <div className="text-sm font-semibold text-white">{item.name}</div>
              <div className="mt-0.5 text-xs text-white/50">{item.role}</div>
              <div className="mt-2 text-xs font-semibold uppercase tracking-wide text-white">
                {item.company}
              </div>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
