/*
 * Patches duration metadata (mvhd, tkhd, mdhd) in-place inside an fMP4
 * produced by Chromium MediaRecorder so players, Windows Explorer, and
 * Instagram see the exact video/audio duration without shifting any offsets.
 */
const fs = require('fs');

function findBoxes(buf, name, start = 0, end = buf.length) {
  const out = [];
  let i = start;
  while (i + 8 <= end) {
    let sz = buf.readUInt32BE(i);
    const type = buf.toString('ascii', i + 4, i + 8);
    let hdr = 8;
    if (sz === 1) { sz = Number(buf.readBigUInt64BE(i + 8)); hdr = 16; }
    if (sz === 0) sz = end - i;
    if (type === name) out.push({ start: i, data: i + hdr, end: i + sz, size: sz });
    if (sz < 8) break;
    i += sz;
  }
  return out;
}

function patchMp4Duration(filePath) {
  const b = fs.readFileSync(filePath);
  const moov = findBoxes(b, 'moov')[0];
  if (!moov) throw new Error('No moov box found');

  const scales = {};
  const traks = {};
  for (const trak of findBoxes(b, 'trak', moov.data, moov.end)) {
    const tkhd = findBoxes(b, 'tkhd', trak.data, trak.end)[0];
    const ver = b[tkhd.data];
    const id = b.readUInt32BE(tkhd.data + (ver === 1 ? 20 : 12));
    const mdia = findBoxes(b, 'mdia', trak.data, trak.end)[0];
    const mdhd = findBoxes(b, 'mdhd', mdia.data, mdia.end)[0];
    const mVer = b[mdhd.data];
    const ts = b.readUInt32BE(mdhd.data + (mVer === 1 ? 20 : 12));
    const hdlr = findBoxes(b, 'hdlr', mdia.data, mdia.end)[0];
    const type = b.toString('ascii', hdlr.data + 8, hdlr.data + 12);
    scales[id] = { type, ts, endTicks: 0 };
    traks[id] = { tkhd, mdhd };
  }

  for (const m of findBoxes(b, 'moof')) {
    for (const traf of findBoxes(b, 'traf', m.data, m.end)) {
      const tfhd = findBoxes(b, 'tfhd', traf.data, traf.end)[0];
      const id = b.readUInt32BE(tfhd.data + 4);
      const flags = b.readUInt32BE(tfhd.data) & 0xffffff;
      let off = tfhd.data + 8;
      if (flags & 0x01) off += 8;
      if (flags & 0x02) off += 4;
      let defDur = 0;
      if (flags & 0x08) { defDur = b.readUInt32BE(off); off += 4; }
      const tfdt = findBoxes(b, 'tfdt', traf.data, traf.end)[0];
      const dt = b[tfdt.data] === 1
        ? Number(b.readBigUInt64BE(tfdt.data + 4))
        : b.readUInt32BE(tfdt.data + 4);
      const trun = findBoxes(b, 'trun', traf.data, traf.end)[0];
      const tFlags = b.readUInt32BE(trun.data) & 0xffffff;
      const count = b.readUInt32BE(trun.data + 4);
      let p = trun.data + 8;
      if (tFlags & 0x01) p += 4;
      if (tFlags & 0x04) p += 4;
      let durSum = 0;
      for (let k = 0; k < count; k++) {
        let d = defDur;
        if (tFlags & 0x100) { d = b.readUInt32BE(p); p += 4; }
        if (tFlags & 0x200) p += 4;
        if (tFlags & 0x400) p += 4;
        if (tFlags & 0x800) p += 4;
        durSum += d;
      }
      if (dt + durSum > scales[id].endTicks) scales[id].endTicks = dt + durSum;
    }
  }

  let maxSec = 0;
  for (const id of Object.keys(scales)) {
    maxSec = Math.max(maxSec, scales[id].endTicks / scales[id].ts);
  }

  const mvhd = findBoxes(b, 'mvhd', moov.data, moov.end)[0];
  const mvVer = b[mvhd.data];
  const mvTs = b.readUInt32BE(mvhd.data + (mvVer === 1 ? 20 : 12));
  const mvDur = Math.round(maxSec * mvTs);
  if (mvVer === 1) b.writeBigUInt64BE(BigInt(mvDur), mvhd.data + 24);
  else b.writeUInt32BE(mvDur, mvhd.data + 16);

  for (const id of Object.keys(scales)) {
    const { tkhd, mdhd } = traks[id];
    const tVer = b[tkhd.data];
    const tDur = Math.round((scales[id].endTicks / scales[id].ts) * mvTs);
    if (tVer === 1) b.writeBigUInt64BE(BigInt(tDur), tkhd.data + 28);
    else b.writeUInt32BE(tDur, tkhd.data + 20);

    const mVer = b[mdhd.data];
    const mDur = scales[id].endTicks;
    if (mVer === 1) b.writeBigUInt64BE(BigInt(mDur), mdhd.data + 24);
    else b.writeUInt32BE(mDur, mdhd.data + 16);
  }

  fs.writeFileSync(filePath, b);
  return { durationSec: Number(maxSec.toFixed(3)), tracks: scales };
}

if (require.main === module) {
  const target = process.argv[2];
  console.log(JSON.stringify(patchMp4Duration(target), null, 2));
}
module.exports = { patchMp4Duration };
