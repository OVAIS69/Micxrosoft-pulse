import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AudioLines,
  Heart,
  ListMusic,
  Music2,
  Play,
  Repeat,
  Search,
  Settings2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

type Preset = {
  id: string;
  name: string;
  dot: string;
  eq: number[];
  fx: number[];
};

const BANDS = ['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
const FX_NAMES = ['Bass Boost', 'Clarity', 'Ambience', 'Surround', 'Dynamic Boost'];

const PRESETS: Preset[] = [
  {
    id: 'music',
    name: 'Music',
    dot: '#ff2d87',
    eq: [2, 1.5, 1, 0, -0.5, 0.5, 1.5, 2, 2.5, 2],
    fx: [25, 30, 18, 30, 25],
  },
  {
    id: 'movies',
    name: 'Movies',
    dot: '#ff9ccf',
    eq: [3, 2.5, 1.5, 0, 0, 1, 2, 3, 3, 2],
    fx: [38, 35, 30, 45, 40],
  },
  {
    id: 'gaming',
    name: 'Gaming',
    dot: '#ff6fb0',
    eq: [3, 2.5, 1, 0, -1, 0.5, 2, 3, 3.5, 3],
    fx: [40, 45, 8, 55, 42],
  },
  {
    id: 'bass',
    name: 'Bass Boost',
    dot: '#ffb3dd',
    eq: [6, 5, 3, 1, 0, 0, 0, 0, 0, 0],
    fx: [72, 10, 0, 20, 22],
  },
  {
    id: 'flat',
    name: 'Flat',
    dot: '#a3a3a3',
    eq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    fx: [0, 0, 0, 0, 0],
  },
];

const TRACKS = [
  { name: 'Midnight Drive', artist: 'Neon Harbour', ext: 'FLAC', time: '3:18', active: true },
  { name: 'Slow Static', artist: 'Ivory Bloom', ext: 'MP3', time: '2:54', active: false },
  { name: 'Glass Skyline', artist: 'Kaito Row', ext: 'WAV', time: '4:06', active: false },
  { name: 'Afterglow (PulseFX edit)', artist: 'Mireille', ext: 'FLAC', time: '3:42', active: false },
];

const NAV_ITEMS = [
  { label: 'Player', icon: Music2, active: true },
  { label: 'System Audio', icon: AudioLines, active: false },
  { label: 'Presets', icon: SlidersHorizontal, active: false, count: '9' },
  { label: 'Queue', icon: ListMusic, active: false, count: '4' },
  { label: 'Favorites', icon: Heart, active: false },
  { label: 'Settings', icon: Settings2, active: false },
];

const BAR_LEVELS = Array.from({ length: 44 }, (_, i) => {
  const base =
    0.3 + 0.32 * Math.abs(Math.sin(i * 0.55 + 0.4)) + 0.22 * Math.abs(Math.cos(i * 0.21 + 1.3));
  return [
    0.16,
    Math.min(1, base),
    0.24 + 0.4 * Math.abs(Math.sin(i * 0.37 + 2)),
    Math.min(1, base * 0.82),
    0.14,
  ];
});

function formatDb(value: number) {
  if (Math.abs(value) < 0.01) return '0';
  return `${value > 0 ? '+' : ''}${Number.isInteger(value) ? value : value.toFixed(1)}`;
}

export function AppMockup() {
  const [presetId, setPresetId] = useState('music');
  const active = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  return (
    <section id="workspace" className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-10 px-6 py-16 md:py-24">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#120a10]/90 shadow-[0_40px_120px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
      >
        {/* Title bar */}
        <div className="relative flex h-11 items-center justify-between border-b border-white/10 bg-white/[0.02] px-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <span className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-xs text-white/50">
            Micxrosoft PulseFX — Workspace
          </div>
          <div className="hidden items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ffb3dd] sm:inline-flex">
            <Sparkles className="h-3 w-3" />
            Pulse Pink
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-12 lg:h-[588px]">
          {/* Sidebar */}
          <aside className="hidden flex-col gap-5 border-r border-white/10 bg-black/30 p-4 lg:col-span-3 lg:flex">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black transition-colors hover:bg-white/90"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Start enhancing
            </button>

            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                      item.active
                        ? 'bg-white/10 text-white'
                        : 'text-white/60 transition-colors hover:bg-white/5 hover:text-white/85'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.count ? <span className="text-[10px] text-white/35">{item.count}</span> : null}
                  </div>
                );
              })}
            </nav>

            <div className="mt-auto">
              <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                Sound presets
              </div>
              <div className="flex flex-col gap-1">
                {PRESETS.map((preset) => {
                  const isActive = preset.id === active.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPresetId(preset.id)}
                      aria-pressed={isActive}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-brand/15 text-white shadow-[inset_0_0_0_1px_rgba(255,45,135,0.4)]'
                          : 'text-white/55 hover:bg-white/5 hover:text-white/85'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: preset.dot,
                          boxShadow: isActive ? `0 0 10px ${preset.dot}` : 'none',
                        }}
                      />
                      {preset.name}
                      {isActive ? (
                        <span className="ml-auto flex h-3 items-end gap-[2px]">
                          <i className="eq-bar h-full w-[2px] rounded-full bg-[#ff9ccf]" />
                          <i
                            className="eq-bar h-full w-[2px] rounded-full bg-[#ff9ccf]"
                            style={{ animationDelay: '-0.35s' }}
                          />
                          <i
                            className="eq-bar h-full w-[2px] rounded-full bg-[#ff9ccf]"
                            style={{ animationDelay: '-0.6s' }}
                          />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Center: visualizer + player + queue */}
          <div className="col-span-12 flex min-w-0 flex-col md:col-span-7 md:border-r md:border-white/10 lg:col-span-5">
            <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3 text-xs text-white/40">
              <Search className="h-3.5 w-3.5" />
              <span>Search library</span>
              <span className="ml-auto hidden rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/35 sm:inline">
                FLAC · WAV · MP3
              </span>
            </div>

            {/* Visualizer */}
            <div className="p-3 pb-0">
              <div className="relative h-[196px] overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(120%_140%_at_50%_115%,rgba(255,45,135,0.28),transparent_62%),linear-gradient(180deg,rgba(31,14,24,0.92),rgba(15,7,12,0.94))]">
                <div
                  className="absolute inset-0 opacity-60"
                  style={{
                    backgroundImage:
                      'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
                    backgroundSize: '30px 30px',
                    maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.75), transparent 84%)',
                    WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.75), transparent 84%)',
                  }}
                />
                <div className="absolute left-3 right-3 top-3 z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-black/40 px-2.5 py-1 text-[9px] font-bold tracking-[0.14em] text-white backdrop-blur-md">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff9ccf] shadow-[0_0_8px_#ff9ccf]" />
                    LIVE SPECTRUM
                  </span>
                  <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[10px] font-medium text-white/60 backdrop-blur-md">
                    {active.name}
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 flex h-full items-end gap-[3px] px-4 pb-4 pt-14">
                  {BAR_LEVELS.map((levels, i) => (
                    <motion.div
                      key={i}
                      animate={{ scaleY: levels }}
                      transition={{
                        duration: 1.15 + (i % 7) * 0.11,
                        delay: -(i % 9) * 0.09,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        ease: 'easeInOut',
                      }}
                      style={{ transformOrigin: 'bottom' }}
                      className="h-full flex-1 rounded-full bg-gradient-to-t from-brand via-[#ff9ccf] to-white/90 shadow-[0_0_14px_rgba(255,45,135,0.25)]"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Now playing */}
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand via-[#ff6fb0] to-[#ffc2e2] text-white shadow-[0_8px_22px_rgba(255,45,135,0.35)]">
                <Music2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">Midnight Drive</div>
                <div className="truncate text-[11px] text-white/45">Neon Harbour · 48 kHz stereo</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Shuffle"
                  className="grid h-7 w-7 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Previous"
                  className="grid h-7 w-7 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <SkipBack className="h-3.5 w-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  aria-label="Play"
                  className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-[#ff8fc4] text-white shadow-[0_5px_18px_rgba(255,45,135,0.45)] transition-transform hover:scale-105"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </button>
                <button
                  type="button"
                  aria-label="Next"
                  className="grid h-7 w-7 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <SkipForward className="h-3.5 w-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  aria-label="Repeat"
                  className="hidden h-7 w-7 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white sm:grid"
                >
                  <Repeat className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 px-4 pb-3 text-[10px] font-medium tabular-nums text-white/35">
              <span>1:24</span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[42%] rounded-full bg-gradient-to-r from-brand to-[#ff9ccf]" />
              </div>
              <span>3:18</span>
            </div>

            {/* Queue */}
            <div className="flex-1 border-t border-white/10 px-4 py-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                  Queue
                </span>
                <span className="text-[10px] text-white/30">4 tracks</span>
              </div>
              <div className="flex flex-col gap-0.5">
                {TRACKS.map((track, i) => (
                  <div
                    key={track.name}
                    className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 ${
                      track.active ? 'bg-brand/10' : ''
                    }`}
                  >
                    <span className="grid h-5 w-4 place-items-center text-[10px] tabular-nums text-white/30">
                      {track.active ? (
                        <span className="flex h-3 items-end gap-[2px]">
                          <i className="eq-bar h-full w-[2px] rounded-full bg-[#ff9ccf]" />
                          <i
                            className="eq-bar h-full w-[2px] rounded-full bg-[#ff9ccf]"
                            style={{ animationDelay: '-0.4s' }}
                          />
                          <i
                            className="eq-bar h-full w-[2px] rounded-full bg-[#ff9ccf]"
                            style={{ animationDelay: '-0.65s' }}
                          />
                        </span>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`truncate text-xs font-medium ${
                          track.active ? 'text-white' : 'text-white/65'
                        }`}
                      >
                        {track.name}
                      </div>
                      <div className="truncate text-[10px] text-white/35">{track.artist}</div>
                    </div>
                    <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.08em] text-white/40">
                      {track.ext}
                    </span>
                    <span className="w-8 text-right text-[10px] tabular-nums text-white/35">
                      {track.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: EQ + effects */}
          <div className="hidden min-w-0 flex-col md:col-span-5 md:flex lg:col-span-4">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-xs font-semibold text-white/80">Equalizer</span>
              <span className="text-[10px] text-white/35">±12 dB</span>
            </div>

            <div className="px-4 pb-2 pt-5">
              <div className="flex h-[196px] items-stretch gap-1">
                {BANDS.map((label, i) => {
                  const value = active.eq[i];
                  const ratio = value / 12;
                  const pos = 50 - ratio * 50;
                  return (
                    <div key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                      <span className="text-[9px] font-semibold tabular-nums text-white/55">
                        {formatDb(value)}
                      </span>
                      <div className="relative w-full flex-1">
                        <div className="absolute bottom-0 left-1/2 top-0 w-[5px] -translate-x-1/2 rounded-full bg-white/[0.055]">
                          <div className="absolute left-0 right-0 top-1/2 h-px bg-white/10" />
                          <motion.div
                            animate={{
                              top: value >= 0 ? `${pos}%` : '50%',
                              height: `${Math.abs(ratio) * 50}%`,
                            }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute left-0 right-0 rounded-full bg-gradient-to-t from-brand to-[#ffb3dd]"
                          />
                          <motion.div
                            animate={{ top: `${pos}%` }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white shadow-[0_0_0_3px_rgba(255,45,135,0.28)]"
                          />
                        </div>
                      </div>
                      <span className="text-[9px] font-medium tracking-tight text-white/35">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-auto border-t border-white/10 px-4 py-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                  Effects
                </span>
                <span className="text-[10px] text-white/30">5 one-knob</span>
              </div>
              <div className="flex flex-col gap-2.5">
                {FX_NAMES.map((name, i) => {
                  const value = active.fx[i];
                  return (
                    <div key={name}>
                      <div className="mb-1 flex items-center justify-between text-[10px]">
                        <span className="text-white/60">{name}</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            value > 0 ? 'text-[#ffb3dd]' : 'text-white/30'
                          }`}
                        >
                          {value}
                        </span>
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <motion.div
                          animate={{ width: `${value}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-gradient-to-r from-brand to-[#ffb3dd]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/10 px-4 py-2.5 text-[10px] text-white/30">
              Pulse Pink · Electron + Web Audio API
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
