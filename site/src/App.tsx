import { useState } from 'react';
import { DOWNLOAD_PORTABLE, DOWNLOAD_SETUP } from './lib/downloads';
import { Navbar } from './components/Navbar';
import { Hero, MenuBarStrip } from './components/Hero';
import { AppMockup } from './components/AppMockup';
import { FeatureGrid } from './components/FeatureGrid';
import { FeatureSystem } from './components/FeatureSystem';
import { HowToRun } from './components/HowToRun';
import { LogoCloud } from './components/LogoCloud';
import { Testimonials } from './components/Testimonials';
import { Editions } from './components/Editions';
import { FinalCTA, Footer } from './components/Closing';

const VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260508_064122_c4750c0e-7476-4b44-94a2-a85a65c63bf2.mp4';

export default function App() {
  const [portable, setPortable] = useState(false);
  const downloadHref = portable ? DOWNLOAD_PORTABLE : DOWNLOAD_SETUP;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0c0c0c] text-white">
      {/* Root noise filter for the shiny headline */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="c3-noise">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="2"
              stitchTiles="stitch"
            />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0"
            />
            <feComposite in2="SourceGraphic" operator="in" result="noise" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>
        </defs>
      </svg>

      {/* Global background video */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(900px_circle_at_50%_10%,rgba(255,45,135,0.22),transparent_65%),radial-gradient(700px_circle_at_85%_70%,rgba(255,156,207,0.12),transparent_65%),linear-gradient(180deg,#12070d,#080507)]" />
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="pointer-events-none h-full w-full object-cover"
          src={VIDEO_URL}
        />
      </div>

      {/* Readability veil over the video */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-gradient-to-b from-[#0c0c0c]/75 via-[#0c0c0c]/35 to-[#0c0c0c]/90" />

      {/* Container guide lines */}
      <div className="pointer-events-none fixed inset-y-0 left-1/2 z-[5] hidden w-px -translate-x-[calc(50%+36rem)] bg-white/10 md:block" />
      <div className="pointer-events-none fixed inset-y-0 left-1/2 z-[5] hidden w-px translate-x-[calc(-50%+36rem)] bg-white/10 md:block" />

      <div className="relative z-10">
        <Navbar downloadHref={downloadHref} />
        <Hero downloadHref={downloadHref} />
        <MenuBarStrip />
        <AppMockup />
        <FeatureGrid />
        <FeatureSystem />
        <HowToRun />
        <LogoCloud />
        <Testimonials />
        <Editions portable={portable} onTogglePortable={setPortable} />
        <FinalCTA downloadHref={downloadHref} />
        <Footer />
      </div>
    </div>
  );
}
