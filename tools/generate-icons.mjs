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

function inRoundedRect(x, y, left, top, right, bottom, radius) {
  if (x < left || x >= right || y < top || y >= bottom) return false;
  const cx = x < left + radius ? left + radius : x >= right - radius ? right - radius : x;
  const cy = y < top + radius ? top + radius : y >= bottom - radius ? bottom - radius : y;
  return Math.hypot(x - cx, y - cy) <= radius;
}

function makePng(size, maskable) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  // Maskable safe zone: inner circle radius <= 0.40 * size (Android adaptive icons).
  // Card corners sit at hypot(0.27, 0.22) = 0.348 * size from center — never clipped.
  const padX = maskable ? size * 0.23 : size * 0.11;
  const padY = maskable ? size * 0.28 : size * 0.17;
  const left = padX;
  const right = size - padX;
  const top = padY;
  const bottom = size - padY;
  const cardW = right - left;
  const cardH = bottom - top;
  const radius = cardH * 0.13;

  const stripeBottom = top + cardH * 0.26;
  const line1Left = left + cardW * 0.12;
  const line1Right = left + cardW * 0.68;
  const line1Top = top + cardH * 0.44;
  const line1Bottom = top + cardH * 0.53;
  const line2Right = left + cardW * 0.50;
  const line2Top = top + cardH * 0.64;
  const line2Bottom = top + cardH * 0.73;
  const dotCx = right - cardW * 0.18;
  const dotCy = bottom - cardH * 0.27;
  const dotR = cardH * 0.11;

  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const idx = row + 1 + x * 4;
      let r = 15, g = 41, b = 66, a = 255;
      const inCard = inRoundedRect(x, y, left, top, right, bottom, radius);
      if (inCard) {
        r = 248; g = 250; b = 252;
        if (y < stripeBottom) {
          r = 217; g = 45; b = 32;
        } else if (
          (x >= line1Left && x < line1Right && y >= line1Top && y < line1Bottom) ||
          (x >= line1Left && x < line2Right && y >= line2Top && y < line2Bottom)
        ) {
          r = 15; g = 41; b = 66;
        } else if (Math.hypot(x - dotCx, y - dotCy) <= dotR) {
          r = 14; g = 165; b = 164;
        }
      }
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
