import { motion } from 'motion/react';
import { DOWNLOAD_PORTABLE, DOWNLOAD_SETUP, VB_CABLE_URL } from '../lib/downloads';

type Plan = {
  id: string;
  tier: string;
  price: string;
  desc: string;
  features: string[];
  cta: string;
  href: string;
  external?: boolean;
  pro?: boolean;
};

const PLANS: Plan[] = [
  {
    id: 'installer',
    tier: 'Installer',
    price: 'Free',
    desc: 'Install PulseFX on this PC with System Audio mode option. Complete app — includes optional VB-CABLE virtual audio driver that enhances Spotify, browsers, and games. Creates desktop and Start Menu shortcuts.',
    features: [
      'Everything unlocked — no account, no upsells',
      '10-band EQ, 9 built-in presets and 5 effects',
      'Built-in music player and echo-free System Audio',
      'Desktop and Start Menu shortcuts',
      'Windows 10 / 11 · 64-bit · ~116 MB',
      'Optional VB-CABLE virtual audio driver included during install',
    ],
    cta: 'Download installer',
    href: DOWNLOAD_SETUP,
  },
  {
    id: 'portable',
    tier: 'Portable',
    price: 'Free',
    desc: 'The same complete app in one .exe — no setup. Alternative to the installer.',
    features: [
      'Runs straight from any folder or USB stick',
      'Same engine, presets and Pulse Pink theme',
      'Leaves no shortcuts or installer entries',
      'Great for work laptops and quick demos',
      'Windows 10 / 11 · 64-bit · ~106 MB',
    ],
    cta: 'Download portable',
    href: DOWNLOAD_PORTABLE,
    pro: true,
  },
  {
    id: 'cable',
    tier: 'VB-CABLE · optional',
    price: 'Free',
    desc: 'Only needed for System Audio mode. PulseFX works as a player without it. Can be installed during PulseFX setup or downloaded separately from vb-audio.com.',
    features: [
      'By VB-Audio Software — free donationware',
      'Required only for System Audio mode',
      'Not bundled with PulseFX — official download',
      'One-time driver install, then click Re-check',
      'Works with any app on your default device',
    ],
    cta: 'Get VB-CABLE',
    href: VB_CABLE_URL,
    external: true,
  },
];

type EditionsProps = {
  portable: boolean;
  onTogglePortable: (value: boolean) => void;
};

export function Editions({ portable, onTogglePortable }: EditionsProps) {
  return (
    <section id="editions" className="c3-pricing-section relative z-10 scroll-mt-10">
      {/* Pricing watermark noise filter */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="c3-noise">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.5"
              numOctaves="2"
              stitchTiles="stitch"
            />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.075" />
            </feComponentTransfer>
            <feComposite in2="SourceGraphic" operator="in" result="noise" />
            <feBlend in="SourceGraphic" in2="noise" mode="overlay" />
          </filter>
        </defs>
      </svg>

      <motion.div
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="c3-watermark-container"
      >
        <div className="c3-watermark-main">
          <span className="c3-watermark-line-1">Your sound.</span>
          <span className="c3-watermark-line-2">Revitalized</span>
        </div>
      </motion.div>

      <div className="c3-grid">
        {PLANS.map((plan, i) => (
          <motion.article
            key={plan.id}
            initial={{ opacity: 0, y: 34 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.75, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] }}
            className={`c3-card ${plan.pro ? 'c3-card-pro' : ''}`}
          >
            <div className="c3-tier-small">{plan.tier}</div>
            <div className="c3-tier-large">{plan.price}</div>
            <p className="c3-desc">{plan.desc}</p>

            <ul className="c3-list">
              {plan.features.map((feature) => (
                <li key={feature}>
                  <span className="c3-check">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5 text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <a
              href={plan.href}
              {...(plan.external
                ? { target: '_blank', rel: 'noreferrer' }
                : /^https?:\/\//i.test(plan.href)
                  ? {}
                  : { download: '' })}
              className="c3-btn"
            >
              {plan.cta}
            </a>
          </motion.article>
        ))}
      </div>

      <p className="relative z-10 mt-8 max-w-xl px-2 text-center text-xs leading-[1.6] text-white/45">
        You only need <span className="text-white/75">one</span> PulseFX download — Installer and
        Portable are the same app. Installer optionally includes VB-CABLE (for System Audio mode),<br/>
        and both create desktop + Start Menu shortcuts. VB-CABLE is optional and only required
        for enhancing system audio (Spotify, browsers, games).
      </p>

      <div className="c3-toggle-wrap">
        <span
          className="c3-toggle-label"
          onClick={() => onTogglePortable(!portable)}
          title="Switch the main download buttons between the installer and the portable build"
        >
          Portable build
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={portable}
          aria-label="Use the portable build for the main download buttons"
          title="Switch the main download buttons between the installer and the portable build"
          onClick={() => onTogglePortable(!portable)}
          className={`c3-toggle ${portable ? 'active' : ''}`}
        >
          <span className="c3-toggle-knob" />
        </button>
      </div>
    </section>
  );
}
