'use strict';

const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  session,
  screen,
  shell,
  net,
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { spawn, spawnSync } = require('node:child_process');

const SMOKE = process.argv.includes('--smoke');
const APP_NAME = 'PulseFX';
const MIN_WIDTH = 1000;
const MIN_HEIGHT = 660;
const VB_CABLE_URL = 'https://vb-audio.com/Cable/';
// Official VB-CABLE driver package linked from https://vb-audio.com/Cable/.
// PulseFX never bundles the driver: it downloads the official package on
// demand, verifies VB-Audio's Authenticode signature, then opens the installer.
const VB_CABLE_PACK_URL = 'https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack46.zip';
const VB_CABLE_ALLOWED_HOSTS = new Set(['vb-audio.com', 'www.vb-audio.com', 'download.vb-audio.com']);
const VB_CABLE_SIGNER_RE = /BUREL VINCENT|VB[- ]?AUDIO/i;
const VB_CABLE_MAX_BYTES = 64 * 1024 * 1024;

// Keep automated smoke runs away from the real user settings / saved devices.
if (SMOKE) {
  try {
    app.setPath('userData', path.join(os.tmpdir(), 'PulseFX-smoke-profile'));
  } catch {
    /* ignore */
  }
}

const AUDIO_EXTENSIONS = [
  'mp3', 'wav', 'flac', 'ogg', 'oga', 'opus', 'm4a', 'aac', 'webm',
];

// ---------------------------------------------------------------------------
// Settings store (JSON in userData)
// ---------------------------------------------------------------------------
let store = { window: {}, app: {}, system: {} };
let storePath = null;
let saveTimer = null;

function loadStore() {
  storePath = path.join(app.getPath('userData'), 'settings.json');
  try {
    const raw = fs.readFileSync(storePath, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      store = {
        window: parsed.window && typeof parsed.window === 'object' ? parsed.window : {},
        app: parsed.app && typeof parsed.app === 'object' ? parsed.app : {},
        system: parsed.system && typeof parsed.system === 'object' ? parsed.system : {},
      };
    }
  } catch {
    store = { window: {}, app: {}, system: {} };
  }
}

function writeStore() {
  if (!storePath) return;
  try {
    const tmp = `${storePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, storePath);
  } catch (err) {
    console.error('[settings] failed to save:', err.message);
  }
}

function scheduleStoreWrite() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeStore();
  }, 250);
}

// ---------------------------------------------------------------------------
// Window bounds helpers
// ---------------------------------------------------------------------------
function boundsAreVisible(bounds) {
  if (!bounds || typeof bounds.x !== 'number' || typeof bounds.y !== 'number') {
    return false;
  }
  return screen.getAllDisplays().some((display) => {
    const wa = display.workArea;
    const overlapX =
      Math.min(bounds.x + bounds.width, wa.x + wa.width) - Math.max(bounds.x, wa.x);
    const overlapY =
      Math.min(bounds.y + bounds.height, wa.y + wa.height) - Math.max(bounds.y, wa.y);
    return overlapX >= 120 && overlapY >= 80;
  });
}

function getSavedBounds() {
  const saved = store.window || {};
  const bounds = {
    width: Math.max(MIN_WIDTH, Number(saved.width) || 1280),
    height: Math.max(MIN_HEIGHT, Number(saved.height) || 800),
  };
  if (typeof saved.x === 'number' && typeof saved.y === 'number') {
    bounds.x = Math.round(saved.x);
    bounds.y = Math.round(saved.y);
    if (!boundsAreVisible(bounds)) {
      delete bounds.x;
      delete bounds.y;
    }
  }
  return bounds;
}

// ---------------------------------------------------------------------------
// System audio routing (VB-CABLE virtual audio device)
// ---------------------------------------------------------------------------
// Windows' WASAPI loopback capture always taps the mix that is still audible
// on the default output. Capturing and replaying the enhanced copy on the same
// device therefore doubles every sound (and recaptures our own output).
//
// PulseFX instead routes audio through a virtual audio cable:
//   1. switch the Windows default playback device to "CABLE Input"
//   2. other apps play into CABLE Input -> CABLE Output
//   3. PulseFX captures CABLE Output, enhances it, and plays it to the real
//      speakers / headphones via AudioContext.setSinkId
//   4. stopping (or quitting) restores the previous default playback device.
const CABLE_RENDER_RE = /^(CABLE(?:-[A-D])?|VoiceMeeter(?: Aux)?|Hi-Fi Cable) Input\b/i;
const NON_PHYSICAL_RE = /16ch|CABLE In\b|CABLE(?:-[A-D])? (?:Input|Output)|VoiceMeeter|Hi-Fi Cable/i;

let audioHelperPath = null;

function ensureAudioHelper() {
  if (audioHelperPath && fs.existsSync(audioHelperPath)) return audioHelperPath;
  try {
    const source = fs.readFileSync(path.join(__dirname, 'native', 'audio-devices.ps1'), 'utf8');
    const targetDir = app.getPath('userData');
    fs.mkdirSync(targetDir, { recursive: true });
    const target = path.join(targetDir, 'audio-devices.ps1');
    let existing = '';
    try {
      existing = fs.readFileSync(target, 'utf8');
    } catch {
      /* first run */
    }
    if (existing !== source) fs.writeFileSync(target, source, 'utf8');
    audioHelperPath = target;
    return target;
  } catch (err) {
    console.error('[system-audio] helper unavailable:', err.message);
    return null;
  }
}

function runAudioHelper(action, id, timeout = 15000) {
  const script = ensureAudioHelper();
  if (!script) return { ok: false, error: 'The Windows audio helper is unavailable.', lines: [] };
  const args = [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    script,
    '-Action',
    action,
  ];
  if (id) args.push('-Id', id);
  const result = spawnSync('powershell.exe', args, {
    encoding: 'utf8',
    windowsHide: true,
    timeout,
  });
  if (result.error) return { ok: false, error: result.error.message, lines: [] };
  if (result.status !== 0) {
    const detail = String(result.stderr || result.stdout || '').trim() || `PowerShell exited with code ${result.status}`;
    return { ok: false, error: detail, lines: [] };
  }
  const lines = String(result.stdout || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0);
  return { ok: true, lines };
}

function detectAudioDevicesRaw() {
  const res = runAudioHelper('detect');
  if (!res.ok) {
    return { ok: false, error: res.error, render: [], capture: [], default: null, cable: null, lastOutput: null };
  }
  let defaultDevice = null;
  const render = [];
  const capture = [];
  for (const line of res.lines) {
    const parts = line.split('\t');
    if (parts[0] === 'DEFAULT' && parts.length >= 3) {
      defaultDevice = { id: parts[1], name: parts[2] };
    } else if (parts[0] === 'RENDER' && parts.length >= 4) {
      render.push({ id: parts[1], name: parts[2], state: Number(parts[3]) || 0 });
    } else if (parts[0] === 'CAPTURE' && parts.length >= 4) {
      capture.push({ id: parts[1], name: parts[2], state: Number(parts[3]) || 0 });
    }
  }
  // Match "CABLE Input", "CABLE-A Input", "VoiceMeeter Input", "Hi-Fi Cable Input".
  const cableMatch = render.find((d) => CABLE_RENDER_RE.test(d.name) && !/16ch/i.test(d.name)) || null;
  const cable = cableMatch
    ? {
        id: cableMatch.id,
        name: cableMatch.name,
        captureName: cableMatch.name.replace(/\bInput\b/i, 'Output'),
      }
    : null;
  const lastOutput =
    store.system && store.system.lastOutput && store.system.lastOutput.id ? store.system.lastOutput : null;
  return {
    ok: true,
    render,
    capture,
    default: defaultDevice || render[0] || null,
    cable,
    lastOutput,
  };
}

function systemDetect() {
  const info = detectAudioDevicesRaw();
  if (SMOKE && process.env.PULSEFX_SMOKE_NO_CABLE === '1') info.cable = null;
  return info;
}

function setDefaultRender(endpointId) {
  const res = runAudioHelper('setdefault', endpointId);
  if (!res.ok) return { ok: false, error: res.error, hr: '' };
  const resultLine = res.lines.find((line) => line.startsWith('RESULT\t')) || '';
  const hr = (resultLine.split('\t')[1] || '').toUpperCase();
  return { ok: hr === '00000000', hr: hr || 'unknown', error: hr === '00000000' ? '' : `Windows rejected the default-device change (0x${hr})` };
}

function getPendingRestore() {
  return store.system && store.system.pendingRestore ? store.system.pendingRestore : null;
}

function saveSystemStore(patch) {
  if (!store.system || typeof store.system !== 'object') store.system = {};
  Object.assign(store.system, patch);
  for (const key of Object.keys(store.system)) {
    if (store.system[key] === undefined) delete store.system[key];
  }
  writeStore();
}

function savePendingRestore(pending) {
  saveSystemStore({ pendingRestore: pending || undefined });
}

function saveLastOutput(device) {
  if (!device || !device.id) return;
  saveSystemStore({ lastOutput: { id: device.id, name: device.name } });
}

function isVirtualRender(device) {
  return !device || CABLE_RENDER_RE.test(device.name) || NON_PHYSICAL_RE.test(device.name);
}

// Never restore Windows' default playback to a virtual cable endpoint (for
// example "CABLE In 16ch"). Prefer the saved physical device, then a built-in
// speakers/headphones endpoint, then the first real output that is available.
function pickRestoreOutput(info, excludedId, preferred) {
  const physical = (info.render || []).filter((d) => d.id !== excludedId && !isVirtualRender(d));
  const wanted = [
    preferred && preferred.restoreId,
    preferred && preferred.restoreName,
    info.lastOutput && info.lastOutput.id,
    info.lastOutput && info.lastOutput.name,
  ].filter(Boolean);
  for (const key of wanted) {
    const hit = physical.find((d) => d.id === key || d.name === key);
    if (hit) return hit;
  }
  return (
    physical.find((d) => /Realtek|Speakers|Headphones|Earphones/i.test(d.name)) ||
    physical[0] ||
    null
  );
}

function activateSystemAudio() {
  const info = systemDetect();
  if (!info.ok) return { ok: false, reason: 'helper-error', error: info.error || 'Could not query audio devices.' };
  if (!info.cable) {
    return { ok: false, reason: 'no-cable', cable: null, default: info.default, render: info.render, lastOutput: info.lastOutput };
  }
  const cable = info.cable;
  const currentDefault = info.default;

  if (currentDefault && currentDefault.id === cable.id) {
    // Already routed to the cable (for example, set by the installer or a
    // previous session). Make sure we still know where to restore audio to.
    let pending = getPendingRestore();
    if (!pending || pending.cableId !== cable.id || isVirtualRender({
      name: pending.restoreName || '',
      id: pending.restoreId || '',
    })) {
      const chosen = pickRestoreOutput(info, cable.id, pending);
      pending = {
        cableId: cable.id,
        cableName: cable.name,
        restoreId: chosen ? chosen.id : null,
        restoreName: chosen ? chosen.name : null,
      };
      savePendingRestore(pending);
    }
    const enforced = setDefaultRender(cable.id);
    return {
      ok: true,
      alreadyDefault: true,
      cable,
      restore: pending.restoreId ? { id: pending.restoreId, name: pending.restoreName } : null,
      default: { id: cable.id, name: cable.name },
      render: info.render,
      lastOutput: info.lastOutput,
      warning: enforced.ok ? '' : enforced.error,
    };
  }

  let restore = null;
  if (currentDefault && !isVirtualRender(currentDefault)) {
    restore = { id: currentDefault.id, name: currentDefault.name };
  } else {
    const chosen = pickRestoreOutput(info, cable.id, null);
    if (chosen) restore = { id: chosen.id, name: chosen.name };
  }
  savePendingRestore({
    cableId: cable.id,
    cableName: cable.name,
    restoreId: restore ? restore.id : null,
    restoreName: restore ? restore.name : null,
  });
  const switched = setDefaultRender(cable.id);
  if (!switched.ok) {
    savePendingRestore(null);
    return { ok: false, reason: 'set-default-failed', error: switched.error || 'Could not switch the Windows playback device.', cable, restore, render: info.render };
  }
  if (restore) saveLastOutput(restore);
  return {
    ok: true,
    alreadyDefault: false,
    cable,
    restore,
    default: { id: cable.id, name: cable.name },
    render: info.render,
    lastOutput: restore,
  };
}

function deactivateSystemAudio() {
  const pending = getPendingRestore();
  if (!pending) return { ok: true, restored: false, default: null };
  const info = detectAudioDevicesRaw();
  if (!info.ok) {
    return { ok: false, restored: false, error: info.error || 'Could not query audio devices.', default: null };
  }
  const current = info.default;
  const currentIsVirtual =
    current && (current.id === pending.cableId || isVirtualRender(current));
  if (!current || !currentIsVirtual) {
    // The user (or Windows) already moved the default to a real output device.
    savePendingRestore(null);
    return { ok: true, restored: false, default: current };
  }
  const chosen = pickRestoreOutput(info, pending.cableId, pending);
  if (!chosen) {
    savePendingRestore(null);
    return { ok: false, restored: false, error: 'No speakers or headphones are available to restore playback to.', default: current };
  }
  const switched = setDefaultRender(chosen.id);
  if (!switched.ok) {
    return { ok: false, restored: false, error: switched.error || 'Could not restore the default playback device.', default: current };
  }
  savePendingRestore(null);
  return { ok: true, restored: true, default: { id: chosen.id, name: chosen.name } };
}

function recoverPendingDefaultOnStartup() {
  const pending = getPendingRestore();
  if (!pending) return;
  try {
    const result = deactivateSystemAudio();
    if (result.restored) {
      console.log('[system-audio] restored default playback device after an unclean shutdown');
    } else if (!result.ok) {
      console.error('[system-audio] startup restore failed:', result.error || 'unknown error');
    }
  } catch (err) {
    console.error('[system-audio] startup restore failed:', err.message);
  }
}

// ---------------------------------------------------------------------------
// One-click VB-CABLE setup (download -> verify signature -> launch installer)
// ---------------------------------------------------------------------------
let vbInstallRunning = false;

function sendVbInstallProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('system:vb-install-progress', payload);
  }
}

async function downloadVbCablePackage(destPath, onProgress) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180000);
  try {
    let res;
    try {
      res = await net.fetch(VB_CABLE_PACK_URL, {
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'PulseFX VB-CABLE setup' },
      });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('The VB-CABLE download timed out. Check your connection and try again.');
      }
      throw new Error('Could not reach vb-audio.com to download VB-CABLE. Check your internet connection and try again.');
    }
    if (!res.ok) throw new Error(`The VB-CABLE download failed (HTTP ${res.status}).`);

    let finalUrl;
    try {
      finalUrl = new URL(res.url || VB_CABLE_PACK_URL);
    } catch {
      throw new Error('The VB-CABLE download redirected to an invalid address.');
    }
    if (finalUrl.protocol !== 'https:' || !VB_CABLE_ALLOWED_HOSTS.has(finalUrl.hostname.toLowerCase())) {
      throw new Error('The VB-CABLE download redirected to an unexpected host.');
    }

    const total = Number(res.headers.get('content-length')) || 0;
    if (total > VB_CABLE_MAX_BYTES) throw new Error('The VB-CABLE package is larger than expected.');
    if (!res.body) throw new Error('The VB-CABLE download returned no data.');

    const out = fs.createWriteStream(destPath);
    const reader = res.body.getReader();
    let received = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > VB_CABLE_MAX_BYTES) throw new Error('The VB-CABLE package is larger than expected.');
        if (!out.write(Buffer.from(value))) {
          await new Promise((resolve, reject) => {
            out.once('drain', resolve);
            out.once('error', reject);
          });
        }
        onProgress(received, total);
      }
      await new Promise((resolve, reject) => {
        out.once('error', reject);
        out.end(resolve);
      });
    } catch (err) {
      out.destroy();
      throw err;
    }
    return { bytes: received, total };
  } finally {
    clearTimeout(timeout);
  }
}

function extractZipPackage(zipPath, destDir) {
  const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;
  const script = [
    "$ErrorActionPreference='Stop';",
    `Expand-Archive -LiteralPath ${quote(zipPath)} -DestinationPath ${quote(destDir)} -Force;`,
  ].join(' ');
  const res = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    { encoding: 'utf8', windowsHide: true, timeout: 60000 }
  );
  if (res.error) return { ok: false, error: res.error.message };
  if (res.status !== 0) {
    const detail = String(res.stderr || res.stdout || '').trim() || `PowerShell exited with code ${res.status}`;
    return { ok: false, error: detail };
  }
  return { ok: true };
}

function verifyInstallerSignature(exePath) {
  const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;
  const script = [
    "$ErrorActionPreference='Stop';",
    `$sig = Get-AuthenticodeSignature -LiteralPath ${quote(exePath)};`,
    "if ($null -eq $sig) { Write-Output 'STATUS=NoSignature'; exit 0 }",
    "Write-Output ('STATUS=' + $sig.Status.ToString());",
    "$cert = $sig.SignerCertificate;",
    "if ($cert) { Write-Output ('SUBJECT=' + $cert.Subject); Write-Output ('THUMBPRINT=' + $cert.Thumbprint) }",
  ].join(' ');
  const res = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    { encoding: 'utf8', windowsHide: true, timeout: 30000 }
  );
  if (res.error) return { ok: false, error: res.error.message };
  const out = String(res.stdout || '').replace(/^\uFEFF/, '');
  const status = (out.match(/^STATUS=(.+)$/m) || [])[1] || '';
  const subject = (out.match(/^SUBJECT=(.+)$/m) || [])[1] || '';
  if (status !== 'Valid') {
    return {
      ok: false,
      error: `The downloaded installer's digital signature could not be verified (${status || 'unknown'}).`,
      status,
      subject,
    };
  }
  if (!VB_CABLE_SIGNER_RE.test(subject)) {
    return {
      ok: false,
      error: 'The downloaded installer is not signed by VB-Audio. Setup was cancelled.',
      status,
      subject,
    };
  }
  return { ok: true, status, subject };
}

async function installVbCable() {
  if (SMOKE && process.env.PULSEFX_SMOKE_VB_DRY_RUN !== '1') {
    return { ok: false, error: 'VB-CABLE setup is disabled during smoke tests.' };
  }
  if (vbInstallRunning) {
    return { ok: false, busy: true, error: 'VB-CABLE setup is already in progress.' };
  }
  vbInstallRunning = true;
  const baseDir = path.join(app.getPath('temp'), 'PulseFX-vbcable-setup');
  try {
    try {
      fs.rmSync(baseDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
    fs.mkdirSync(baseDir, { recursive: true });
    const zipPath = path.join(baseDir, 'VBCABLE_Driver_Pack.zip');
    const extractDir = path.join(baseDir, 'package');

    sendVbInstallProgress({ stage: 'downloading', percent: 0 });
    await downloadVbCablePackage(zipPath, (received, total) => {
      const percent = total ? Math.min(100, Math.round((received / total) * 100)) : 0;
      sendVbInstallProgress({ stage: 'downloading', percent });
    });

    sendVbInstallProgress({ stage: 'extracting', percent: 100 });
    const extracted = extractZipPackage(zipPath, extractDir);
    if (!extracted.ok) {
      return { ok: false, error: `Could not unpack the VB-CABLE package: ${extracted.error}` };
    }

    const exePath = path.join(extractDir, 'VBCABLE_Setup_x64.exe');
    if (!fs.existsSync(exePath)) {
      return { ok: false, error: 'The VB-CABLE package did not contain VBCABLE_Setup_x64.exe.' };
    }

    sendVbInstallProgress({ stage: 'verifying', percent: 100 });
    const signature = verifyInstallerSignature(exePath);
    if (!signature.ok) return { ok: false, error: signature.error };

    if (SMOKE && process.env.PULSEFX_SMOKE_VB_DRY_RUN === '1') {
      return {
        ok: true,
        dryRun: true,
        verified: true,
        signer: signature.subject,
        bytes: fs.statSync(zipPath).size,
      };
    }

    sendVbInstallProgress({ stage: 'launching', percent: 100 });
    const launchError = await shell.openPath(exePath);
    if (launchError) {
      return { ok: false, error: `Could not open the VB-CABLE installer: ${launchError}` };
    }
    return { ok: true, launched: true, signer: signature.subject };
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Could not set up VB-CABLE.' };
  } finally {
    vbInstallRunning = false;
  }
}

// ---------------------------------------------------------------------------
// Track helpers
// ---------------------------------------------------------------------------
function toTrack(filePath) {
  const name = path.basename(filePath);
  return {
    path: filePath,
    url: pathToFileURL(filePath).href,
    name,
  };
}

function existingTracks(filePaths) {
  const seen = new Set();
  const tracks = [];
  for (const p of Array.isArray(filePaths) ? filePaths : []) {
    if (typeof p !== 'string' || seen.has(p)) continue;
    const ext = path.extname(p).slice(1).toLowerCase();
    if (!AUDIO_EXTENSIONS.includes(ext)) continue;
    seen.add(p);
    tracks.push(toTrack(p));
  }
  return tracks;
}

// ---------------------------------------------------------------------------
// Main window
// ---------------------------------------------------------------------------
let mainWindow = null;

function createWindow() {
  const bounds = getSavedBounds();
  const iconPath = path.join(__dirname, 'assets', 'icon.png');

  mainWindow = new BrowserWindow({
    ...bounds,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    show: false,
    frame: false,
    backgroundColor: '#0a0508',
    title: APP_NAME,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  if (store.window && store.window.maximized) {
    mainWindow.maximize();
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('maximize', () => {
    if (mainWindow) mainWindow.webContents.send('window:maximized-changed', true);
  });
  mainWindow.on('unmaximize', () => {
    if (mainWindow) mainWindow.webContents.send('window:maximized-changed', false);
  });

  const rememberBounds = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const maximized = mainWindow.isMaximized();
    const b = maximized ? mainWindow.getNormalBounds() : mainWindow.getBounds();
    store.window = {
      x: b.x,
      y: b.y,
      width: b.width,
      height: b.height,
      maximized,
    };
    scheduleStoreWrite();
  };
  mainWindow.on('resize', rememberBounds);
  mainWindow.on('move', rememberBounds);
  mainWindow.on('maximize', rememberBounds);
  mainWindow.on('unmaximize', rememberBounds);
  mainWindow.on('close', () => {
    rememberBounds();
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    writeStore();
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Keep navigation inside the app.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });

  if (SMOKE) {
    mainWindow.webContents.on('console-message', (event) => {
      console.log('[renderer]', event.message);
    });
  }

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  if (SMOKE) runSmokeTest(mainWindow);
}

// Generates a short stereo test tone so the smoke test can verify real playback.
function writeSmokeWav() {
  const sampleRate = 44100;
  const seconds = 5;
  const channels = 2;
  const frames = sampleRate * seconds;
  const dataSize = frames * channels * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * 2, 28);
  buf.writeUInt16LE(channels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 40) * Math.max(0, Math.min(1, (seconds - t) * 5));
    const left =
      0.3 * Math.sin(2 * Math.PI * 220 * t) +
      0.16 * Math.sin(2 * Math.PI * 880 * t) +
      0.08 * Math.sin(2 * Math.PI * 3520 * t);
    const right =
      0.3 * Math.sin(2 * Math.PI * 220 * t + 0.7) +
      0.16 * Math.sin(2 * Math.PI * 1100 * t) +
      0.08 * Math.sin(2 * Math.PI * 5280 * t);
    const l = Math.max(-32768, Math.min(32767, Math.round(left * env * 32767)));
    const r = Math.max(-32768, Math.min(32767, Math.round(right * env * 32767)));
    buf.writeInt16LE(l, 44 + i * 4);
    buf.writeInt16LE(r, 46 + i * 4);
  }
  const file = path.join(app.getPath('temp'), 'PulseFX Test - Smoke Tone.wav');
  fs.writeFileSync(file, buf);
  return file;
}

async function captureSmoke(win, name) {
  try {
    const image = await win.capturePage();
    const out = path.join(app.getPath('temp'), name);
    fs.writeFileSync(out, image.toPNG());
    console.log('[smoke] screenshot:', out);
  } catch (err) {
    console.error('[smoke] screenshot failed:', err.message);
  }
}

async function runSmokeTest(win) {
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  try {
    await new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
    await delay(1200);

    let diagnostics = null;
    try {
      diagnostics = await win.webContents.executeJavaScript(
        'window.__pulsefxSmoke ? window.__pulsefxSmoke() : null'
      );
    } catch (err) {
      console.error('[smoke] diagnostics failed:', err);
    }
    console.log('[smoke] diagnostics:', JSON.stringify(diagnostics));
    await delay(350);
    await captureSmoke(win, 'pulsefx-smoke.png');

    // Real playback through the Web Audio graph.
    try {
      const wav = writeSmokeWav();
      const payload = {
        path: wav,
        url: pathToFileURL(wav).href,
        name: path.basename(wav),
      };
      const playback = await win.webContents.executeJavaScript(
        `window.__pulsefxSmokePlayback ? window.__pulsefxSmokePlayback(${JSON.stringify(payload)}) : null`
      );
      console.log('[smoke] playback:', JSON.stringify(playback));
      await delay(200);
      await captureSmoke(win, 'pulsefx-smoke-playing.png');
      await win.webContents.executeJavaScript(
        'window.__pulsefxSmokeStopPlayback ? window.__pulsefxSmokeStopPlayback() : null'
      );
    } catch (err) {
      console.error('[smoke] playback failed:', err);
    }

    // System audio view (routed through VB-CABLE when available).
    try {
      await win.webContents.executeJavaScript(
        "document.getElementById('tab-system').click()"
      );
      await delay(900);
      const beforeDetect = systemDetect();
      console.log('[smoke] endpoint before:', JSON.stringify(beforeDetect.default), 'cable:', JSON.stringify(beforeDetect.cable && beforeDetect.cable.name));
      const started = await win.webContents.executeJavaScript(
        'window.__pulsefxSmokeSystemStart ? window.__pulsefxSmokeSystemStart() : null'
      );
      console.log('[smoke] system start:', JSON.stringify(started));
      if (started && started.captureActive) {
        const during = systemDetect();
        console.log('[smoke] endpoint during capture:', JSON.stringify(during.default));
        // Play a real test tone into the default device (now the virtual cable)
        // and confirm it shows up in PulseFX's capture graph.
        const toneWav = writeSmokeWav();
        const escapedWav = toneWav.replace(/'/g, "''");
        spawn(
          'powershell.exe',
          [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            `(New-Object Media.SoundPlayer '${escapedWav}').Play(); Start-Sleep -Seconds 3`,
          ],
          { stdio: 'ignore', windowsHide: true }
        );
        await delay(1500);
        const sample = await win.webContents.executeJavaScript(
          'window.__pulsefxSmokeSystemSample ? window.__pulsefxSmokeSystemSample() : null'
        );
        console.log('[smoke] system sample:', JSON.stringify(sample));
        if (process.env.PULSEFX_SMOKE_QUIT_LIVE === '1') {
          // Exercise the "app closes while system audio is live" path: main's
          // will-quit handler must restore the Windows default device.
          console.log('[smoke] quitting while system capture is live');
          await captureSmoke(win, 'pulsefx-smoke-system-live.png');
          return;
        }
      }
      await delay(150);
      await captureSmoke(
        win,
        process.env.PULSEFX_SMOKE_NO_CABLE === '1'
          ? 'pulsefx-smoke-system-setup.png'
          : 'pulsefx-smoke-system.png'
      );
      if (process.env.PULSEFX_SMOKE_NO_CABLE === '1' && process.env.PULSEFX_SMOKE_VB_DRY_RUN === '1') {
        try {
          const cardDeadline = Date.now() + 8000;
          while (Date.now() < cardDeadline) {
            const visible = await win.webContents.executeJavaScript(
              "Boolean(document.getElementById('system-setup') && !document.getElementById('system-setup').hidden)"
            );
            if (visible) break;
            await delay(200);
          }
          await win.webContents.executeJavaScript(
            "document.getElementById('system-install-btn') && document.getElementById('system-install-btn').click()"
          );
          const deadline = Date.now() + 30000;
          let setupState = null;
          while (Date.now() < deadline) {
            setupState = await win.webContents.executeJavaScript(`(() => {
              const btn = document.getElementById('system-install-btn');
              const status = document.getElementById('system-install-status');
              return {
                label: btn ? btn.textContent : null,
                disabled: btn ? btn.disabled : null,
                status: status ? status.textContent : null,
                statusHidden: status ? status.hidden : null,
                statusClass: status ? status.className : null,
              };
            })()`);
            if (setupState && (setupState.label === 'Open installer again' || setupState.label === 'Try again')) break;
            await delay(250);
          }
          console.log('[smoke] vb-cable setup dry run:', JSON.stringify(setupState));
          await captureSmoke(win, 'pulsefx-smoke-vbcable-setup.png');
        } catch (err) {
          console.error('[smoke] vb-cable setup dry run failed:', err);
        }
      }
      const stopped = await win.webContents.executeJavaScript(
        'window.__pulsefxSmokeSystemStop ? window.__pulsefxSmokeSystemStop() : null'
      );
      console.log('[smoke] system stop:', JSON.stringify(stopped));
      await delay(600);
      const after = systemDetect();
      console.log(
        '[smoke] endpoint after stop:',
        JSON.stringify(after.default),
        'pendingRestore:',
        JSON.stringify(getPendingRestore())
      );
      // Switch back to the player and confirm playback still works through
      // the restored default device.
      await win.webContents.executeJavaScript(
        "document.getElementById('tab-player').click()"
      );
      await delay(300);
      const replay = await win.webContents.executeJavaScript(
        'window.__pulsefxSmokeReplay ? window.__pulsefxSmokeReplay() : null'
      );
      console.log('[smoke] playback after system stop:', JSON.stringify(replay));
    } catch (err) {
      console.error('[smoke] system view failed:', err);
    }
  } catch (err) {
    console.error('[smoke] error:', err);
  } finally {
    setTimeout(() => app.quit(), 250);
  }
}

// ---------------------------------------------------------------------------
// Permissions (audio capture from CABLE Output + choosing the output device)
// ---------------------------------------------------------------------------
function configurePermissions() {
  const ses = session.defaultSession;
  const allowed = new Set(['media', 'speaker-selection']);
  const isMainWindow = (webContents) =>
    Boolean(mainWindow && webContents && webContents.id === mainWindow.webContents.id);

  ses.setPermissionCheckHandler((webContents, permission) => {
    return allowed.has(permission) && (!webContents || isMainWindow(webContents));
  });
  ses.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(allowed.has(permission) && isMainWindow(webContents));
  });
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------
function registerIpc() {
  ipcMain.on('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });
  ipcMain.on('window:toggle-maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.on('window:close', () => {
    if (mainWindow) mainWindow.close();
  });
  ipcMain.handle('window:is-maximized', () => {
    return Boolean(mainWindow && mainWindow.isMaximized());
  });

  ipcMain.handle('app:get-bootstrap', () => {
    return {
      name: APP_NAME,
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      platform: process.platform,
      systemRouting: 'vb-cable',
      store: store.app || {},
    };
  });

  ipcMain.handle('app:save-settings', (_event, data) => {
    if (!data || typeof data !== 'object') return false;
    store.app = data;
    scheduleStoreWrite();
    return true;
  });

  ipcMain.handle('app:open-external', (_event, url) => {
    try {
      const parsed = new URL(String(url || ''));
      const allowedHost = parsed.hostname === 'vb-audio.com' || parsed.hostname.endsWith('.vb-audio.com');
      if (parsed.protocol !== 'https:' || !allowedHost) return false;
      shell.openExternal(parsed.toString()).catch(() => {});
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('system:detect', () => systemDetect());
  ipcMain.handle('system:activate', () => activateSystemAudio());
  ipcMain.handle('system:deactivate', () => deactivateSystemAudio());
  ipcMain.handle('system:install-vb-cable', () => installVbCable());

  ipcMain.handle('files:open', async () => {
    if (!mainWindow) return [];
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Add audio files',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Audio files',
          extensions: AUDIO_EXTENSIONS,
        },
        { name: 'All files', extensions: ['*'] },
      ],
    });
    if (result.canceled) return [];
    return existingTracks(result.filePaths);
  });

  ipcMain.handle('files:tracks-from-paths', (_event, paths) => {
    return existingTracks(paths);
  });
}

// ---------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  if (process.platform === 'win32') {
    app.setAppUserModelId('com.pulsefx.app');
  }

  app.whenReady().then(() => {
    // Always smoke-test from a clean slate (default preferences, no pending restore).
    if (SMOKE) {
      try {
        fs.rmSync(path.join(app.getPath('userData'), 'settings.json'), { force: true });
      } catch {
        /* ignore */
      }
    }
    loadStore();
    if (SMOKE) {
      console.log('[smoke] startup endpoint:', JSON.stringify(systemDetect().default));
    }
    recoverPendingDefaultOnStartup();
    configurePermissions();
    registerIpc();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  // Never leave Windows' default playback device on the virtual cable after
  // PulseFX exits, even if the renderer never got a chance to clean up.
  app.on('will-quit', () => {
    try {
      if (getPendingRestore()) deactivateSystemAudio();
    } catch (err) {
      console.error('[system-audio] quit restore failed:', err.message);
    }
  });
}
