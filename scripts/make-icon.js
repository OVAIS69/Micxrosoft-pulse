'use strict';

/*
 * Generates assets/icon.png (256x256) with no external dependencies.
 * Run with: npm run icon
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const SIZE = 256;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Signed distance to a rounded rectangle centred at (cx, cy).
function sdRoundRect(px, py, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(px - cx) - (halfW - radius);
  const qy = Math.abs(py - cy) - (halfH - radius);
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - radius;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

const BARS = [
  { cx: 52, h: 66 },
  { cx: 90, h: 118 },
  { cx: 128, h: 160 },
  { cx: 166, h: 126 },
  { cx: 204, h: 72 },
];
const BAR_W = 22;

function sample(px, py) {
  // Rounded square background
  const bgDist = sdRoundRect(px, py, 128, 128, 120, 120, 56);
  const bgAlpha = 1 - smoothstep(-1, 1, bgDist);

  // Diagonal gradient: Pulse Pink (hot pink -> soft rose pink)
  const t = clamp((px * 0.55 + py * 0.75) / (256 * 1.3), 0, 1);
  const r = Math.round(mix(0xff, 0xff, t));
  const g = Math.round(mix(0x2d, 0xb6, t));
  const b = Math.round(mix(0x87, 0xe0, t));

  let cr = r;
  let cg = g;
  let cb = b;
  let alpha = bgAlpha;

  // Subtle top highlight
  const highlight = clamp(1 - py / 150, 0, 1) * 0.12 * bgAlpha;
  cr = Math.round(mix(cr, 255, highlight));
  cg = Math.round(mix(cg, 255, highlight));
  cb = Math.round(mix(cb, 255, highlight));

  // White waveform bars
  let barCoverage = 0;
  for (const bar of BARS) {
    const dist = sdRoundRect(px, py, bar.cx, 128, BAR_W / 2, bar.h / 2, BAR_W / 2);
    const coverage = 1 - smoothstep(-0.8, 0.8, dist);
    if (coverage > barCoverage) barCoverage = coverage;
  }

  if (barCoverage > 0) {
    const a = Math.ceil(barCoverage * 255) / 255;
    cr = Math.round(mix(cr, 255, a));
    cg = Math.round(mix(cg, 255, a));
    cb = Math.round(mix(cb, 255, a));
  }

  return [cr, cg, cb, Math.round(clamp(alpha, 0, 1) * 255)];
}

function buildPixels() {
  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  let offset = 0;
  // 2x2 supersampling for clean antialiased edges
  const offsets = [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ];
  for (let y = 0; y < SIZE; y++) {
    raw[offset++] = 0; // filter type: none
    for (let x = 0; x < SIZE; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (const [ox, oy] of offsets) {
        const [sr, sg, sb, sa] = sample(x + ox, y + oy);
        const af = sa / 255;
        r += sr * af;
        g += sg * af;
        b += sb * af;
        a += sa;
      }
      const n = offsets.length;
      const alpha = a / n;
      const af = alpha / 255;
      raw[offset++] = af > 0 ? Math.round(r / n / af) : 0;
      raw[offset++] = af > 0 ? Math.round(g / n / af) : 0;
      raw[offset++] = af > 0 ? Math.round(b / n / af) : 0;
      raw[offset++] = Math.round(alpha);
    }
  }
  return raw;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(raw, width, height) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(outputDir, { recursive: true });
const png = encodePng(buildPixels(), SIZE, SIZE);
const outputPath = path.join(outputDir, 'icon.png');
fs.writeFileSync(outputPath, png);
console.log(`Wrote ${outputPath} (${png.length} bytes)`);
