# Micxrosoft PulseFX

<div align="center">

<img src="assets/icon.png" alt="PulseFX icon" width="112" height="112" />

**Your sound. Revitalized.**

A free, open-source desktop sound enhancer for Windows — a 10-band equalizer, five musical effects, a built-in player, and echo-free system-wide audio for every app on your PC.

[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?style=flat-square&logo=windows11&logoColor=white)](#requirements)
[![Electron](https://img.shields.io/badge/Electron-45-47848F?style=flat-square&logo=electron&logoColor=white)](#tech-stack)
[![React](https://img.shields.io/badge/Landing%20page-React%2018%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black)](#landing-page)
[![License](https://img.shields.io/badge/license-MIT-ff2d87?style=flat-square)](LICENSE)

</div>

![PulseFX desktop app](docs/screenshots/app.png)

> **Naming:** **Micxrosoft PulseFX** is the project and landing-page brand. The Windows application, installer and portable executable are named **PulseFX** — that is what you see on your desktop, in the Start Menu and in the title bar.

---

## Overview

PulseFX makes everything your PC plays sound bigger, deeper and clearer. Load your own music into the built-in player, or switch to **System Audio** mode to enhance Spotify, browsers, games, videos and calls in real time.

- **Zero dependencies at runtime** — Electron + the Web Audio API, no native compilation.
- **Private by design** — all processing happens locally on your machine; no account, telemetry or network connection is required.
- **Free and unlocked** — every feature is included.
- **Pulse Pink** — one signature hot-pink theme across the entire app, including the app icon.

## Features

| | |
| --- | --- |
| **10-band graphic equalizer** | 31 Hz – 16 kHz, ±12 dB per band. Double-click a band to reset it, or scroll over it to nudge it in 0.5 dB steps. |
| **Five one-knob effects** | **Bass Boost** (low shelf around 110 Hz, up to +16 dB), **Clarity** (presence at 2.6 kHz + air at 7.5 kHz), **Ambience** (convolution reverb with a generated stereo impulse response), **Surround** (mid/side widening up to 2.6×), and **Dynamic Boost** (compression + makeup gain + limiter). |
| **9 built-in presets** | Music, Movies, Gaming, Vocals, Rock, Electronic, Bass Boost, Late Night and Flat. |
| **Custom presets** | Save your own sound with one click and delete them any time. |
| **Instant bypass** | Click the **Effects On** chip or press `B` to A/B your sound with a click-free crossfade. |
| **Built-in music player** | Add files with the button or drag & drop, with queue, seek, shuffle, repeat (all / one), volume/mute and a live spectrum visualizer. |
| **Echo-free System Audio** | Route any app on your PC through the free VB-CABLE virtual audio device, shape the sound, and hear only the enhanced copy on your speakers or headphones. No doubling, no feedback loop. PulseFX can download and launch VB-CABLE's official installer for you from inside the app. |
| **Automatic device restore** | PulseFX remembers your Windows playback device and restores it on stop, mode switch, quit — or on the next launch after a crash. |
| **Pulse Pink UI** | Custom frameless window, smooth animations, keyboard shortcuts, and settings remembered between sessions. |

## Screenshots

| Desktop app | Landing page |
| --- | --- |
| ![PulseFX app](docs/screenshots/app.png) | ![Micxrosoft PulseFX landing page](docs/screenshots/landing.png) |

## Tech stack

| Layer | Technology |
| --- | --- |
| Desktop app | Electron 45, vanilla JavaScript, HTML, CSS, Web Audio API |
| Audio routing | Windows PowerShell 5.1 + in-memory C#/COM CoreAudio helper (`IPolicyConfig`) |
| Landing page | React 18, TypeScript, Vite 6, Tailwind CSS 3, `motion/react`, `lucide-react` |
| Packaging | electron-builder (NSIS one-click installer + portable `.exe`) |
| Icon generation | Zero-dependency Node.js PNG/ICO generator (`scripts/make-icon.js`, `scripts/make-ico.js`) |

## Requirements

- **Windows 10 or 11 (64-bit)** to run the app.
- **Node.js 18+** and npm to build from source.
- **VB-CABLE** (free donationware by VB-Audio Software) only if you want to use **System Audio** mode. It is **optional and not bundled** — open the **System Audio** tab in PulseFX and click **Set up VB-CABLE** to download the official package from <https://vb-audio.com/Cable/> and launch its installer (PulseFX verifies VB-Audio's digital signature first). PulseFX detects the cable automatically once installed.

## Getting started

### Run the installed app (Windows)

1. Download `PulseFX-1.0.0-setup.exe` from the [latest release](https://github.com/OVAIS69/Micxrosoft-pulse/releases/latest) (or use the download button on the landing page). Prefer no installation? Use `PulseFX-1.0.0-portable.exe` instead.
2. Run the installer — it is a one-click install with no options and creates **PulseFX** shortcuts on your desktop and in the Start Menu.
3. Open **PulseFX** from the desktop shortcut or Start Menu.
4. **Player mode:** click **+ Add files** (or drag & drop audio files) and pick a preset. Everything works immediately — no extra components.
5. **System Audio mode (optional):**
   1. Open the **System Audio** tab and click **Set up VB-CABLE**.
   2. PulseFX downloads the official VB-CABLE package from `download.vb-audio.com`, verifies VB-Audio's digital signature, and opens the installer.
   3. Approve the Windows permission prompt (UAC), click **Install Driver** in the VB-CABLE installer, and reboot only if Windows asks.
   4. Return to PulseFX — the cable is detected automatically (or click **Re-check**), the status changes to **Ready**, and you can press **Start system audio**.
   5. Press **Stop capturing** (or close PulseFX) to restore your normal playback device.

### Run from source

```bash
git clone https://github.com/OVAIS69/Micxrosoft-pulse.git
cd Micxrosoft-pulse

npm install
npm start
```

> If Electron was installed without its binary (some newer npm versions block install scripts), run
> `node node_modules/electron/install.js` once, then `npm start`.

### Build installers

```bash
npm run dist
```

This produces two artifacts in `dist/`:

- `PulseFX-1.0.0-setup.exe` — NSIS installer with **one-click install**; creates desktop and Start Menu shortcuts. System Audio mode requires the optional VB-CABLE driver, which is not bundled — PulseFX downloads the official package from VB-Audio, verifies its signature, launches the installer, and detects the cable automatically once installed.

- `PulseFX-1.0.0-portable.exe` — single-file portable build, no installation required. Same engine, presets and Pulse Pink theme. Runs from any folder or USB stick. No shortcuts are created.

Prebuilt binaries are published on the [GitHub Releases](https://github.com/OVAIS69/Micxrosoft-pulse/releases/latest)
page, which is also where the landing page's download buttons point.

> **Which file do I need?** Only one — `PulseFX-1.0.0-setup.exe` (installer) **or** `PulseFX-1.0.0-portable.exe` (portable). Both are the complete app. VB-CABLE is optional and only needed for enhancing system audio (Spotify, browsers, games).

Other useful scripts:

| Command | Description |
| --- | --- |
| `npm start` | Launch PulseFX |
| `npm run smoke` | Run the automated smoke test (see [Testing](#testing)) |
| `npm run icon` | Regenerate the pink app icons at `assets/icon.png` and `assets/icon.ico` |
| `npm run pack` | Build an unpacked app into `dist/win-unpacked` |
| `npm run dist` | Build the portable executable and NSIS installer |

### Landing page

The marketing site lives in `site/` and is built separately.

```bash
cd site
npm install
npm run dev        # local dev server
npm run build      # production build -> site/dist
```

The download buttons point to the installer and portable executables published on GitHub Releases
(`/releases/latest/download/...`), so the site works on any static host without shipping large
binaries in git. To bundle the installers next to a locally built site (for example for an offline
copy), run `npm run copy-downloads`; it copies both `.exe` files from `dist/` into
`site/dist/downloads/`.

### Deploying to Vercel

The landing page lives in `site/`, so Vercel must use that folder as its project root:

1. Import `OVAIS69/Micxrosoft-pulse` at [vercel.com/new](https://vercel.com/new).
2. Click **Edit** next to **Root Directory** and select `site`.
3. Vercel auto-detects **Vite** — Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`. Deploy.

Every push to `main` redeploys automatically. If the project was imported without a Root Directory, update
**Settings → Build and Deployment → Root Directory** to `site` and redeploy.

> Why aren't the `.exe` files served by Vercel? Each installer is over 100 MB — too large for a
> normal GitHub commit and above Vercel's static file upload limit. They are hosted as GitHub
> Release assets instead and linked from the site.

## Using PulseFX

### Player mode

1. Click **+ Add files** (or drag & drop audio files onto the window).
2. Pick a preset on the left, then fine-tune the EQ and effects on the right.
3. Use the transport controls or the keyboard shortcuts below.

Supported formats: MP3, WAV, FLAC, OGG/Opus, M4A/AAC and WebM audio.

### System Audio mode

1. Switch to the **System Audio** tab at the top.
2. Click **Set up VB-CABLE**. PulseFX downloads the official VB-CABLE package from `download.vb-audio.com`, verifies VB-Audio's digital signature, and opens `VBCABLE_Setup_x64.exe`.
3. Approve the Windows UAC prompt, click **Install Driver** in the VB-CABLE installer, and reboot only if Windows asks.
4. Return to PulseFX — it checks for VB-CABLE automatically (every 2.5 seconds and whenever the window regains focus), or click **Re-check** — the status changes to **Ready**. Then press **Start system audio**.
5. Press **Stop capturing** (or simply close PulseFX) to return Windows to your normal playback device.

If the automatic download fails (for example, no internet connection), click **Download manually** to open <https://vb-audio.com/Cable/> and install VB-CABLE yourself. PulseFX detects it automatically once installed.

#### How echo-free routing works

Windows' own loopback capture always taps the mix that is *still audible* on the default output, so
capturing and replaying the enhanced copy on the same device would double every sound. Instead, when
you press **Start system audio**, PulseFX:

1. remembers your current Windows default playback device and switches Windows' default playback to **CABLE Input** (via the CoreAudio `IPolicyConfig` API);
2. captures **CABLE Output** with echo cancellation, noise suppression and auto gain turned off;
3. runs that stream through the same EQ/effects graph and sends the result only to your real speakers or headphones (`AudioContext.setSinkId`);
4. on **Stop**, switching back to **Player** mode, or closing/quitting PulseFX, restores your previous default playback device. If the app is killed or crashes while active, the next launch restores the saved device automatically (as long as Windows' default still points at the cable).

Notes:

- Every app that plays to the **default** playback device is enhanced. Apps pinned to another output — or games using exclusive-mode WASAPI — stay on that device and are not enhanced.
- PulseFX must stay running while System Audio mode is active; it is the processor between the virtual cable and your speakers.
- The first audio started after switching can take a fraction of a second to appear; that is normal for the virtual device.
- Start with a moderate volume, since boosts stack.

### Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Play / Pause | `Space` |
| Seek ±5 s | `←` / `→` |
| Previous / Next track | `Ctrl` + `←` / `→` |
| Volume ±5 | `↑` / `↓` |
| Mute | `M` |
| Bypass effects | `B` |
| Shuffle | `S` |
| Repeat (off → all → one) | `R` |
| Add files | `Ctrl` + `O` |

## Architecture

```
source ──► input ──┬─► dryGain ───────────────────────────────────────┐
                   │                                                  ▼
                   └─► 10-band EQ ─► Bass ─► Clarity ─► M/S widen    busGain ─► master ─► output
                                                               │        ▲
                                                               ▼        │
                                                Dynamic Boost ─► Limiter ─► wetGain
                                                     │
                                                     └─► Ambience send ─► Convolver ─► Limiter
```

- **Renderer** (`src/engine.js`) builds the Web Audio graph once in an `AudioContext`. Sources are either a `<audio>` element (`MediaElementAudioSourceNode`) for local files or a `MediaStreamAudioSourceNode` from the VB-CABLE capture stream. Parameter changes are smoothed with `setTargetAtTime`, and the dry/wet crossfade provides click-free bypass. `setOutputDevice` uses `AudioContext.setSinkId` to send processed system audio to a chosen physical output while the Windows default is the cable.
- **UI** (`src/app.js`, `src/index.html`, `src/styles.css`, `src/presets.js`) manages presets, EQ/effect controls, the playlist and player transport, the live spectrum visualizer, settings and the System Audio workflow.
- **Main process** (`main.js`) owns the frameless window, the JSON settings store (`%APPDATA%/PulseFX/settings.json`), file dialogs, permission handlers (`media`, `speaker-selection`) and the System Audio routing IPC. It runs `native/audio-devices.ps1` with Windows PowerShell 5.1 to enumerate CoreAudio endpoints and switch the Windows default playback device, and keeps a `pendingRestore` record so an unclean shutdown is recovered on the next launch. For System Audio setup it downloads the official VB-CABLE package from `download.vb-audio.com`, extracts it, verifies the installer's Authenticode signature with `Get-AuthenticodeSignature`, and only then opens the installer.
- **Audio helper** (`native/audio-devices.ps1`) is a self-contained C#/COM helper compiled in memory with `Add-Type` on each run — no extra modules or toolchain needed. It lists active render/capture endpoints and calls `IPolicyConfig::SetDefaultEndpoint` for the console, multimedia and communications roles. The main process copies it to `%APPDATA%/PulseFX/` at runtime so it works from inside the packaged `app.asar`.
- **Preload** (`preload.js`) exposes a minimal, context-isolated API (`window.pulse`) for window controls, settings, files and system-audio routing.

## Project structure

```
.
├─ main.js                     Electron main process (window, IPC, audio routing, settings)
├─ preload.js                  contextBridge API (window controls, files, settings, audio)
├─ native/
│  └─ audio-devices.ps1        CoreAudio endpoint detection + default device switching (C#/COM)
├─ src/
│  ├─ index.html               Application layout
│  ├─ styles.css               Pulse Pink theme and responsive layout
│  ├─ presets.js               EQ bands, effects, built-in presets, palette
│  ├─ engine.js                Web Audio processing graph
│  └─ app.js                   UI state, player, equalizer, system audio, visualizer
├─ site/                       Landing page (React 18 + TypeScript + Vite + Tailwind)
│  ├─ src/                     Components, styles and download link config
│  ├─ scripts/copy-downloads.mjs  Copies built installers into site/dist/downloads
│  └─ public/                  Favicon
├─ scripts/
│  ├─ make-icon.js             Zero-dependency pink PNG icon generator
│  └─ make-ico.js              Converts icon.png into a Windows .ico
├─ assets/
│  ├─ icon.png                 Pulse Pink app icon
│  └─ icon.ico                 Windows/NSIS icon
├─ docs/
│  └─ screenshots/             README screenshots
├─ package.json                App scripts, Electron and electron-builder config
└─ README.md
```

## Landing page

The `site/` project is a premium, dark, motion-driven landing page for **Micxrosoft PulseFX**, built with React 18, TypeScript, Vite, Tailwind CSS, `motion/react` and `lucide-react`.

- Fixed looping background video with liquid-glass panels, animated gradient headline and noise-filtered typography.
- Interactive workspace mockup of the PulseFX desktop app — switch presets to see the equalizer and effects animate.
- Sections for features, echo-free System Audio, compatibility, testimonials, a step-by-step **How to run** guide, editions and final download CTA.
- **Direct downloads** for the installer and portable builds hosted on GitHub Releases, plus a toggle that switches the primary buttons between both editions. VB-CABLE links to the official VB-Audio page.
- Fully responsive, including a snap-scrolling editions carousel on mobile.

## Testing

`npm run smoke` launches PulseFX, drives the renderer through its built-in smoke hooks, verifies UI wiring, engine parameters and real audio playback, exercises System Audio routing through VB-CABLE (default-device switch, capture, sink routing and restore), and writes screenshots to `%TEMP%`.

Environment flags:

| Variable | Effect |
| --- | --- |
| `PULSEFX_SMOKE_NO_CABLE=1` | Skip the VB-CABLE route and test the setup screen instead |
| `PULSEFX_SMOKE_VB_DRY_RUN=1` | With `PULSEFX_SMOKE_NO_CABLE=1`, exercise the VB-CABLE download + signature verification without launching the installer |
| `PULSEFX_SMOKE_QUIT_LIVE=1` | Quit while System Audio is active to verify recovery on next launch |

## Limitations

- PulseFX is an application-level enhancer, not a kernel audio driver/APO, so local music is enhanced inside the built-in player and other apps' audio through System Audio mode.
- System Audio mode requires the free VB-CABLE virtual audio device. PulseFX can download, verify and launch the official installer for you, but does not bundle or redistribute the driver.
- Apps pinned to a non-default output device, exclusive-mode audio, and audio played while PulseFX is not running are not enhanced.
- Music streaming services with DRM-protected output may still be captured by the cable (it is a device-level capture), but protected-content policies vary by service.
- Packet-loss/echo-cancellation style processing and multi-device routing are out of scope.

## Disclaimer

Micxrosoft PulseFX is an independent project and is not affiliated with, endorsed by or sponsored by
Microsoft Corporation, FxSound or VB-Audio Software. Windows is a trademark of Microsoft Corporation.
VB-CABLE is a product of VB-Audio Software and is not bundled with this project.

## License

Released under the [MIT License](LICENSE).
