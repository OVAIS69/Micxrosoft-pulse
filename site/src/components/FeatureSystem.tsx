import { motion } from 'motion/react';
import { SectionEyebrow } from './Brand';

const CHIPS = ['No echo', 'No feedback loop', 'Auto device restore', 'One-click VB-CABLE setup'];

const CHAIN = [
  {
    step: '01',
    title: 'Source apps',
    dot: '#ff2d87',
    lines: ['Spotify · Chrome · Games · VLC', 'Anything playing to the default device'],
  },
  {
    step: '02',
    title: 'Virtual cable',
    dot: '#ff9ccf',
    lines: ['CABLE Input → CABLE Output', 'Free VB-CABLE by VB-Audio Software'],
  },
  {
    step: '03',
    title: 'PulseFX engine',
    dot: '#ffffff',
    lines: ['10-band EQ + five one-knob effects', '48 kHz stereo · zero feedback'],
  },
  {
    step: '04',
    title: 'Your output',
    dot: '#a3a3a3',
    lines: ['Speakers or headphones', 'Windows default restored when you stop'],
  },
];

export function FeatureSystem() {
  return (
    <section
      id="system"
      className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-10 px-6 py-20 md:py-28"
    >
      <div className="grid items-start gap-10 md:grid-cols-2 md:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <SectionEyebrow label="System Audio" tag="Echo-free" />
          <h2 className="mt-5 text-3xl font-semibold leading-[1.02] tracking-tight md:text-5xl">
            Every app on your PC.
            <br />
            One cleaner signal.
          </h2>
          <p className="mt-6 max-w-md text-base leading-[1.6] text-white/60">
            PulseFX routes your PC's sound through the free VB-CABLE virtual device, shapes
            it with your EQ and effects, then plays only the enhanced copy on your speakers
            or headphones. Original apps go quiet — so there is no doubling, no echo and no
            repeating tail.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {CHIPS.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/70"
              >
                {chip}
              </span>
            ))}
          </div>
          <p className="mt-6 max-w-sm text-xs leading-[1.6] text-white/35">
            In the System Audio tab, click <span className="text-white/60">Set up VB-CABLE</span> —
            PulseFX downloads the official package from vb-audio.com, verifies VB-Audio's
            signature and opens the installer. Stopping the capture, switching back to the
            Player, or quitting PulseFX restores your previous Windows playback device.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass rounded-2xl p-5"
        >
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-medium text-white/50">Live chain · Windows 11</span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#ffb3dd]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff9ccf] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff9ccf]" />
              </span>
              Live
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {CHAIN.map((item) => (
              <div key={item.title} className="liquid-glass rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                    style={{ backgroundColor: item.dot, boxShadow: `0 0 8px ${item.dot}66` }}
                  />
                  <span className="text-xs font-semibold text-white">{item.title}</span>
                  <span className="ml-auto text-[10px] font-medium tabular-nums text-white/30">
                    {item.step}
                  </span>
                </div>
                <div className="mt-2 flex flex-col gap-1 pl-3.5">
                  {item.lines.map((line) => (
                    <span key={line} className="text-xs leading-[1.45] text-white/55">
                      {line}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between px-1 text-[10px] text-white/30">
            <span>No audio leaves your PC</span>
            <span className="font-medium text-white/45">VB-CABLE is not bundled</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
