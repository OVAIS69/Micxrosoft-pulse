import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(here, '..');
const rootDir = path.resolve(siteDir, '..');
const outDir = path.join(siteDir, 'dist', 'downloads');

const files = [
  'PulseFX-1.0.0-setup.exe',
  'PulseFX-1.0.0-portable.exe',
];

fs.mkdirSync(outDir, { recursive: true });

let copied = 0;
for (const name of files) {
  const from = path.join(rootDir, 'dist', name);
  if (!fs.existsSync(from)) {
    console.warn(`[copy-downloads] missing ${from} — run "npm run dist" in the app folder first`);
    continue;
  }
  const to = path.join(outDir, name);
  fs.copyFileSync(from, to);
  const mb = (fs.statSync(to).size / (1024 * 1024)).toFixed(1);
  console.log(`[copy-downloads] ${name} (${mb} MB) -> site/dist/downloads/`);
  copied += 1;
}

if (copied === 0) {
  console.warn('[copy-downloads] no installers were copied.');
}
