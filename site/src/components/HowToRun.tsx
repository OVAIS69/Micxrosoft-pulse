import { motion } from 'motion/react';
import { SectionEyebrow } from './Brand';

const STEPS = [
  {
    step: '01',
    title: 'Download & install',
    body: 'Grab PulseFX-1.0.0-setup.exe and run it. The one-click installer needs no options and adds desktop + Start Menu shortcuts. Prefer no install? Use the portable .exe instead.',
  },
  {
    step: '02',
    title: 'Play music in PulseFX',
    body: 'Open PulseFX from the shortcut, click + Add files or drag & drop songs, then pick a preset and fine-tune the 10-band EQ and effects.',
  },
  {
    step: '03',
    title: 'Set up System Audio (optional)',
    body: 'Open the System Audio tab and click Set up VB-CABLE. PulseFX downloads the official package from vb-audio.com, verifies VB-Audio\'s digital signature and opens the installer. Approve the Windows prompt, click Install Driver, and reboot only if Windows asks.',
  },
  {
    step: '04',
    title: 'Start enhancing everything',
    body: 'Return to PulseFX — the cable is detected automatically. Press Start system audio. Stopping or closing PulseFX restores your normal playback device.',
  },
];

export function HowToRun() {
  return (
    <section
      id="how-to-run"
      className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-10 px-6 py-20 md:py-28"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-2xl"
      >
        <SectionEyebrow label="How to run" tag="Step by step" />
        <h2 className="mt-5 text-3xl font-semibold leading-[1.02] tracking-tight md:text-5xl">
          From download to
          <br />
          enhanced sound.
        </h2>
        <p className="mt-6 max-w-lg text-base leading-[1.6] text-white/60">
          Player mode works the moment you open PulseFX. System Audio is an optional
          one-time setup for enhancing Spotify, browsers, games and videos on your PC.
        </p>
      </motion.div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((item, i) => (
          <motion.div
            key={item.step}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.65, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#ffb3dd]">
                Step {item.step}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff9ccf] shadow-[0_0_8px_rgba(255,156,207,0.55)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold tracking-tight text-white">
              {item.title}
            </h3>
            <p className="mt-2 text-xs leading-[1.6] text-white/55">{item.body}</p>
          </motion.div>
        ))}
      </div>

      <p className="mt-6 max-w-2xl text-xs leading-[1.6] text-white/35">
        VB-CABLE is free donationware from VB-Audio Software and is not bundled with PulseFX.
        If the in-app download fails, click Download manually in the app to open vb-audio.com.
      </p>
    </section>
  );
}
