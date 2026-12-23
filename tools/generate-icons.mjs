import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function makePng(size, maskable) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const pad = maskable ? Math.round(size * 0.16) : Math.round(size * 0.08);
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const idx = row + 1 + x * 4;
      let r = 15, g = 41, b = 66, a = 255;
      const inCard = x >= pad && x < size - pad && y >= pad + size * 0.06 && y < size - pad - size * 0.06;
      const stripe = inCard && y < pad + size * 0.24;
      const line1 = inCard && x >= pad + size * 0.1 && x < size - pad - size * 0.18 && y >= size * 0.45 && y < size * 0.51;
      const line2 = inCard && x >= pad + size * 0.1 && x < size - pad - size * 0.30 && y >= size * 0.58 && y < size * 0.64;
      const dot = inCard && Math.hypot(x - (size - pad - size * 0.14), y - (size - pad - size * 0.18)) < size * 0.08;
      if (inCard) { r = 248; g = 250; b = 252; }
      if (stripe) { r = 217; g = 45; b = 32; }
      if (line1 || line2) { r = 15; g = 41; b = 66; }
      if (dot) { r = 14; g = 165; b = 164; }
      raw[idx] = r; raw[idx + 1] = g; raw[idx + 2] = b; raw[idx + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync('public/icons', { recursive: true });
fs.writeFileSync(path.join('public/icons', 'icon-192.png'), makePng(192, false));
fs.writeFileSync(path.join('public/icons', 'icon-512.png'), makePng(512, false));
fs.writeFileSync(path.join('public/icons', 'icon-maskable-512.png'), makePng(512, true));
console.log('PNG icons ready.');
