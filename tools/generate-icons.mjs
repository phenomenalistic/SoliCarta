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

function cubicPts(p0, p1, p2, p3, steps = 24) {
  const out = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ]);
  }
  return out;
}

// Exact serif "F" path from public/favicon.svg:
// M116 132H316V196H300C296 172 284 164 260 164H200V256H244
// C260 256 264 244 268 228H284V308H268C264 292 260 280 244 280
// H200V368C200 384 212 392 232 392V412H116V392
// C136 392 148 384 148 368V176C148 160 136 152 116 152Z
function buildFolioFPolygon() {
  const pts = [[116, 132]];
  const line = (x, y) => pts.push([x, y]);
  const curve = (x1, y1, x2, y2, x3, y3) => {
    const p0 = pts[pts.length - 1];
    for (const p of cubicPts(p0, [x1, y1], [x2, y2], [x3, y3])) pts.push(p);
  };
  line(316, 132);
  line(316, 196);
  line(300, 196);
  curve(296, 172, 284, 164, 260, 164);
  line(200, 164);
  line(200, 256);
  line(244, 256);
  curve(260, 256, 264, 244, 268, 228);
  line(284, 228);
  line(284, 308);
  line(268, 308);
  curve(264, 292, 260, 280, 244, 280);
  line(200, 280);
  line(200, 368);
  curve(200, 384, 212, 392, 232, 392);
  line(232, 412);
  line(116, 412);
  line(116, 392);
  curve(136, 392, 148, 384, 148, 368);
  line(148, 176);
  curve(148, 160, 136, 152, 116, 152);
  return pts;
}

const F_POLY = buildFolioFPolygon();

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const crosses = (yi > y) !== (yj > y);
    if (crosses && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function inRoundedRect(x, y, left, top, right, bottom, radius) {
  if (x < left || x >= right || y < top || y >= bottom) return false;
  const cx = x < left + radius ? left + radius : x >= right - radius ? right - radius : x;
  const cy = y < top + radius ? top + radius : y >= bottom - radius ? bottom - radius : y;
  return Math.hypot(x - cx, y - cy) <= radius;
}

// Colors strictly matching public/favicon.svg
const COL_WHITE = [255, 255, 255, 255];      // #FFFFFF
const COL_LIMESTONE = [236, 232, 223, 255];  // #ECE8DF
const COL_OBSIDIAN = [23, 22, 20, 255];      // #171614
const COL_SAGE = [31, 94, 72, 255];          // #1F5E48
const COL_TRANSPARENT = [0, 0, 0, 0];

function sampleArtwork(u, v) {
  // u, v in 512x512 SVG coordinates (layers back-to-front)
  if (u >= 368 && u < 448 && v >= 208 && v < 336) return COL_SAGE;
  if (u >= 64 && u < 384 && v >= 80 && v < 464) {
    if (u >= 115 && u <= 317 && v >= 131 && v <= 413 && inPolygon(u, v, F_POLY)) {
      return COL_WHITE;
    }
    return COL_OBSIDIAN;
  }
  if (u >= 96 && u < 416 && v >= 48 && v < 432) return COL_LIMESTONE;
  return null;
}

function sampleIcon(x, y, size, maskable) {
  if (maskable) {
    // Full-bleed solid #FFFFFF background. Artwork centered at (256, 256).
    // Farthest artwork corner (64, 464) sits at hypot(192, 208) = 283.12 from center.
    // At scale 0.64 -> maxDist / 512 = 0.354 (< 0.38 safe circle & < 0.40 W3C zone).
    const scale = 0.64;
    const u = (x - size / 2) / ((size / 512) * scale) + 256;
    const v = (y - size / 2) / ((size / 512) * scale) + 256;
    return sampleArtwork(u, v) ?? COL_WHITE;
  }
  // Standard "any" icon: exact public/favicon.svg geometry (rx=32 outer white card)
  const u = (x / size) * 512;
  const v = (y / size) * 512;
  if (!inRoundedRect(u, v, 0, 0, 512, 512, 32)) return COL_TRANSPARENT;
  return sampleArtwork(u, v) ?? COL_WHITE;
}

function makePng(size, maskable) {
  const ss = size <= 192 ? 4 : 3;
  const invSamples = 1 / (ss * ss);
  const raw = Buffer.alloc((size * 4 + 1) * size);

  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      let pr = 0, pg = 0, pb = 0, pa = 0;
      for (let sy = 0; sy < ss; sy++) {
        const py = y + (sy + 0.5) / ss;
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss;
          const c = sampleIcon(px, py, size, maskable);
          const alpha = c[3] / 255;
          pr += c[0] * alpha;
          pg += c[1] * alpha;
          pb += c[2] * alpha;
          pa += alpha;
        }
      }
      const idx = row + 1 + x * 4;
      const aNorm = pa * invSamples;
      if (aNorm <= 0) {
        raw[idx] = 0; raw[idx + 1] = 0; raw[idx + 2] = 0; raw[idx + 3] = 0;
      } else {
        raw[idx] = Math.round(pr / pa);
        raw[idx + 1] = Math.round(pg / pa);
        raw[idx + 2] = Math.round(pb / pa);
        raw[idx + 3] = Math.round(aNorm * 255);
      }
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
console.log('Foliario PNG icons ready.');
