import { motion } from 'motion/react';
import {
  Gauge,
  Maximize2,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  Waypoints,
} from 'lucide-react';
import { SectionEyebrow } from './Brand';

const BARS = [2, 1.5, 1, 0, -0.5, 0.5, 1.5, 2, 2.5, 2];
const BAND_LABELS = ['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];

type EffectCard = {
  icon: typeof Volume2;
  title: string;
  copy: string;
  meta: string;
  span?: string;
};

const CARDS: EffectCard[] = [
  {
    icon: SlidersHorizontal,
    title: '10-band equalizer',
    copy:
      'Thirty-one hertz to sixteen kilohertz, ±12 dB per band. Nudge a slider, scroll over it, or double-click to snap it back to zero. Every change is smoothed so it never clicks.',
    meta: '31 Hz — 16 kHz · ±12 dB · 0.5 dB steps',
    span: 'md:col-span-2',
  },
  {
    icon: Volume2,
    title: 'Bass Boost',
    copy: 'A low shelf around 110 Hz that adds weight without smothering the mids.',
    meta: 'Up to +16 dB',
  },
  {
    icon: Sparkles,
    title: 'Clarity',
    copy: 'Presence at 2.6 kHz plus air at 7.5 kHz for voices, guitars and details.',
    meta: '2.6 kHz + 7.5 kHz',
  },
  {
    icon: Radio,
    title: 'Ambience',
    copy: 'A lush stereo reverb built from a generated impulse response. Turn it down for dry.',
    meta: 'Convolution reverb',
  },
  {
    icon: Maximize2,
    title: 'Surround',
    copy: 'Mid/side widening pushes the stage past your speakers — without losing the centre.',
    meta: 'Up to 2.6× side gain',
  },
  {
    icon: Gauge,
    title: 'Dynamic Boost',
    copy:
      'Gentle compression and makeup gain lift quiet passages and keep the loud ones clean. A soft limiter watches the peaks for you.',
    meta: 'Compressor + makeup gain + limiter',
    span: 'md:col-span-2',
  },
  {
    icon: Waypoints,
    title: 'Echo-free System Audio',
    copy: 'Route any app through VB-CABLE and hear only the enhanced copy.',
    meta: 'Jump to System Audio →',
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-10 px-6 py-20 md:py-28">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-2xl"
      >
        <SectionEyebrow label="Inside the engine" tag="Real-time DSP" />
        <h2 className="mt-5 text-3xl font-semibold leading-[1.02] tracking-tight md:text-5xl">
          Five knobs. Ten bands.
          <br />
          Zero mud.
        </h2>
        <p className="mt-6 max-w-lg text-base leading-[1.6] text-white/60">
          Every effect is a small, musical move — not a preset black box. Stack the ones
          you want, save the result as your own preset, and switch it all off with one
          keystroke.
        </p>
      </motion.div>

      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        {CARDS.map((card, index) => {
          const Icon = card.icon;
          const isEq = index === 0;
          const isLink = index === CARDS.length - 1;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{
                duration: 0.65,
                delay: 0.05 * (index % 3),
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -4 }}
              className={`liquid-glass group relative flex flex-col rounded-2xl p-6 ${
                card.span ?? ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-[#ffb3dd] transition-colors group-hover:border-brand/40 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/30">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>

              <h3 className="mt-5 text-lg font-semibold tracking-tight text-white">
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-[1.6] text-white/55">{card.copy}</p>

              {isEq ? (
                <div className="mt-6 flex h-24 items-end gap-2 rounded-xl border border-white/10 bg-black/30 px-3 pb-3 pt-4">
                  {BARS.map((value, i) => {
                    const pct = 50 + (value / 12) * 42;
                    return (
                      <div
                        key={BAND_LABELS[i]}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <div className="relative h-full w-full max-w-[10px]">
                          <div className="absolute inset-x-0 bottom-0 top-0 rounded-full bg-white/[0.05]" />
                          <div
                            className="absolute inset-x-0 top-1/2 w-full rounded-full bg-gradient-to-t from-brand to-[#ffb3dd]"
                            style={{
                              height: `${Math.abs(value / 12) * 50}%`,
                              top: value >= 0 ? `${50 - (value / 12) * 50}%` : '50%',
                            }}
                          />
                          <div
                            className="absolute left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,45,135,0.3)]"
                            style={{ top: `${50 - (value / 12) * 50}%` }}
                          />
                        </div>
                        <span className="text-[8px] font-medium text-white/35">{BAND_LABELS[i]}</span>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <div className="mt-5 text-[11px] font-medium tracking-wide text-white/35">
                {isLink ? (
                  <a href="#system" className="transition-colors hover:text-[#ffb3dd]">
                    {card.meta}
                  </a>
                ) : (
                  card.meta
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
