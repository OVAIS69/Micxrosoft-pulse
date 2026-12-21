/*
 * PulseFX Instagram Reel renderer (Electron 45 native H.264 + AAC MP4).
 *
 * Usage:
 *   electron promo/render.js --snapshots   # export PNG frames for visual QA
 *   electron promo/render.js               # record 1080x1920 MP4 with audio
 */
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, ipcMain } = require('electron');

const args = process.argv.slice(2);
const SNAPSHOTS_ONLY = args.includes('--snapshots');
const OUT_DIR = path.join(__dirname);
const MP4_PATH = path.join(OUT_DIR, 'pulsefx-instagram-reel.mp4');
const SNAP_DIR = args.find((a) => a.startsWith('--snap-dir='))
  ? args.find((a) => a.startsWith('--snap-dir=')).split('=')[1]
  : path.join(OUT_DIR, 'snapshots');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

const SNAP_TIMES = [
  { name: '01-hook.png', t: 1.85 },
  { name: '02-brand-drop.png', t: 4.35 },
  { name: '03-eq-bass.png', t: 7.75 },
  { name: '04-effects.png', t: 11.75 },
  { name: '05-showcase.png', t: 15.1 },
  { name: '06-blitz.png', t: 18.2 },
  { name: '07-cta.png', t: 20.65 },
];

const LOG_PATH = path.join(OUT_DIR, 'render.log');
try { fs.unlinkSync(LOG_PATH); } catch {}
function log(msg) {
  const line = `[${new Date().toISOString()}] [reel] ${msg}\n`;
  try { fs.appendFileSync(LOG_PATH, line); } catch {}
  process.stdout.write(line);
}
process.on('uncaughtException', (e) => { log('UNCAUGHT: ' + (e && e.stack || e)); process.exit(1); });
process.on('unhandledRejection', (e) => { log('UNHANDLED: ' + (e && e.stack || e)); process.exit(1); });

let writeStream = null;
ipcMain.handle('reel:open', (_e, meta) => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  writeStream = fs.createWriteStream(MP4_PATH);
  log(`Recording stream opened (${meta.mimeType})`);
  return true;
});
ipcMain.handle('reel:chunk', (_e, buf) => {
  if (writeStream) writeStream.write(Buffer.from(buf));
  return true;
});
ipcMain.handle('reel:close', async () => {
  if (!writeStream) return 0;
  await new Promise((r) => writeStream.end(r));
  writeStream = null;
  const sz = fs.statSync(MP4_PATH).size;
  return sz;
});

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 540,
    height: 960,
    show: !SNAPSHOTS_ONLY,
    useContentSize: true,
    backgroundColor: '#050306',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      preload: path.join(__dirname, 'render-preload.js'),
    },
  });

  const htmlUrl = 'file://' + path.join(__dirname, 'reel.html').replace(/\\/g, '/') + '?render=1';
  log(`Loading ${htmlUrl}`);
  win.webContents.on('console-message', (_e, level, message, line) => {
    log(`[page:${level}] ${message} (L${line})`);
  });
  await win.loadURL(htmlUrl);
  log('Page loaded, waiting for ready...');
  await win.webContents.executeJavaScript('window.__PULSE_REEL__.ready');
  log('Assets ready!');

  if (SNAPSHOTS_ONLY) {
    log(`Creating snap dir: ${SNAP_DIR}`);
    fs.mkdirSync(SNAP_DIR, { recursive: true });
    for (const s of SNAP_TIMES) {
      log(`Rendering ${s.name} @ t=${s.t}s`);
      const dataUrl = await win.webContents.executeJavaScript(
        `window.__PULSE_REEL__.renderAt(${s.t})`
      );
      const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      const dest = path.join(SNAP_DIR, s.name);
      fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
      log(`Saved snapshot ${s.name} (${Math.round(b64.length * 0.75 / 1024)} KB)`);
    }
    app.quit();
    return;
  }

  log('Starting 22.0s real-time 1080x1920 H.264/AAC capture...');
  const result = await win.webContents.executeJavaScript(`(async () => {
    const api = window.__PULSE_REEL__;
    if (window.__reelBridge) {
      const { mimeType, size, base64 } = await api.recordMP4();
      const bin = atob(base64);
      const total = bin.length;
      await window.__reelBridge.open({ mimeType, size: total });
      const step = 512 * 1024;
      for (let i = 0; i < total; i += step) {
        const end = Math.min(total, i + step);
        const arr = new Uint8Array(end - i);
        for (let j = i; j < end; j++) arr[j - i] = bin.charCodeAt(j);
        await window.__reelBridge.chunk(arr);
      }
      const written = await window.__reelBridge.close();
      return { mimeType, written };
    }
    return { error: 'Missing bridge' };
  })()`);

  if (result.error) {
    log(`ERROR: ${result.error}`);
    process.exitCode = 1;
  } else {
    try {
      const { patchMp4Duration } = require('./patch-mp4');
      const info = patchMp4Duration(MP4_PATH);
      log(`Patched MP4 duration: ${info.durationSec}s`);
    } catch (e) {
      log(`Duration patch skipped: ${e.message}`);
    }
    log(`DONE! Saved ${MP4_PATH} (${(result.written / 1024 / 1024).toFixed(2)} MB, ${result.mimeType})`);
  }
  app.quit();
}).catch((err) => {
  log(`FATAL: ${err && err.stack || err}`);
  process.exit(1);
});
