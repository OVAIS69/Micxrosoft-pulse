/*
 * Renders cinema-reel.html (20.2s Bézier-style kinetic typography reel) via Electron 45.
 */
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, ipcMain } = require('electron');

const args = process.argv.slice(2);
const SNAPSHOTS_ONLY = args.includes('--snapshots');
const OUT_DIR = path.join(__dirname);
const MP4_PATH = path.join(OUT_DIR, 'pulsefx-cinema-reel.mp4');
const SNAP_DIR = path.join(OUT_DIR, 'cinema-snapshots');
const LOG_PATH = path.join(OUT_DIR, 'cinema-render.log');

try { fs.unlinkSync(LOG_PATH); } catch {}
function log(msg) {
  const line = `[${new Date().toISOString()}] [cinema] ${msg}\n`;
  try { fs.appendFileSync(LOG_PATH, line); } catch {}
  process.stdout.write(line);
}
process.on('uncaughtException', (e) => { log('UNCAUGHT: ' + (e && e.stack || e)); process.exit(1); });
process.on('unhandledRejection', (e) => { log('UNHANDLED: ' + (e && e.stack || e)); process.exit(1); });

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

const SNAP_TIMES = [
  { name: '01-wave.png', t: 0.45 },
  { name: '02-wait.png', t: 1.45 },
  { name: '03-deeper.png', t: 3.45 },
  { name: '04-wider.png', t: 5.45 },
  { name: '05-clearer.png', t: 7.25 },
  { name: '06-play-dark.png', t: 9.05 },
  { name: '07-play-question.png', t: 10.5 },
  { name: '08-play-tunnel.png', t: 11.85 },
  { name: '09-mesh-3d.png', t: 14.7 },
  { name: '10-hear-it.png', t: 16.9 },
  { name: '11-lockup.png', t: 19.3 },
];

let ws = null;
ipcMain.handle('reel:open', (_e, meta) => {
  ws = fs.createWriteStream(MP4_PATH);
  log(`Recording stream opened (${meta.mimeType})`);
  return true;
});
ipcMain.handle('reel:chunk', (_e, buf) => {
  if (ws) ws.write(Buffer.from(buf));
  return true;
});
ipcMain.handle('reel:close', async () => {
  if (!ws) return 0;
  await new Promise((r) => ws.end(r));
  ws = null;
  return fs.statSync(MP4_PATH).size;
});

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 540,
    height: 960,
    show: !SNAPSHOTS_ONLY,
    useContentSize: true,
    backgroundColor: '#1a1a1d',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      preload: path.join(__dirname, 'render-preload.js'),
    },
  });

  const url = 'file://' + path.join(__dirname, 'cinema-reel.html').replace(/\\/g, '/') + '?render=1';
  await win.loadURL(url);
  await win.webContents.executeJavaScript('window.__PULSE_REEL__.ready');

  if (SNAPSHOTS_ONLY) {
    fs.mkdirSync(SNAP_DIR, { recursive: true });
    for (const s of SNAP_TIMES) {
      const dataUrl = await win.webContents.executeJavaScript(`window.__PULSE_REEL__.renderAt(${s.t})`);
      const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      fs.writeFileSync(path.join(SNAP_DIR, s.name), Buffer.from(b64, 'base64'));
      log(`Saved ${s.name} @ t=${s.t}s`);
    }
    app.quit();
    return;
  }

  log('Starting 20.2s real-time 1080x1920 H.264/AAC capture...');
  const result = await win.webContents.executeJavaScript(`(async () => {
    const { mimeType, size, base64 } = await window.__PULSE_REEL__.recordMP4();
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
  })()`);

  const { patchMp4Duration } = require('./patch-mp4');
  const info = patchMp4Duration(MP4_PATH);
  log(`Patched MP4 duration: ${info.durationSec}s`);
  log(`DONE! Saved ${MP4_PATH} (${(result.written / 1024 / 1024).toFixed(2)} MB, ${result.mimeType})`);
  app.quit();
}).catch((err) => {
  log('FATAL: ' + (err && err.stack || err));
  process.exit(1);
});
