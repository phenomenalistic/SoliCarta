import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ZIGZAG = new Uint8Array([
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5,
  12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51,
  58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63
]);

const IDCT_COS = new Float64Array(64);
for (let u = 0; u < 8; u++) {
  for (let x = 0; x < 8; x++) {
    IDCT_COS[u * 8 + x] = (u === 0 ? Math.SQRT1_2 : 1) * Math.cos(((2 * x + 1) * u * Math.PI) / 16);
  }
}

function clampByte(v) {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

// ---------- PNG Encoder ----------
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  // Keep filter=0 (None) so raw IDAT scanlines remain directly inspectable by tests/pwa.test.ts
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const dstRow = y * (width * 4 + 1);
    raw[dstRow] = 0;
    rgba.copy(raw, dstRow + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

// ---------- Pure-JS PNG Decoder ----------
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePng(buf) {
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  let palette = null, trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`Unsupported PNG (bitDepth=${bitDepth}, interlace=${interlace}); use 8-bit non-interlaced PNG.`);
  }
  const chMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = chMap[colorType];
  if (!bpp) throw new Error(`Unsupported PNG colorType=${colorType}`);

  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const unfilt = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const srcStart = y * (stride + 1) + 1;
    const dstStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[srcStart + x];
      const a = x >= bpp ? unfilt[dstStart + x - bpp] : 0;
      const b = y > 0 ? unfilt[dstStart - stride + x] : 0;
      const c = y > 0 && x >= bpp ? unfilt[dstStart - stride + x - bpp] : 0;
      let out;
      if (filter === 0) out = val;
      else if (filter === 1) out = val + a;
      else if (filter === 2) out = val + b;
      else if (filter === 3) out = val + ((a + b) >> 1);
      else if (filter === 4) out = val + paeth(a, b, c);
      else throw new Error(`Unknown PNG filter ${filter}`);
      unfilt[dstStart + x] = out & 0xff;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = i * bpp;
    const d = i * 4;
    if (colorType === 6) {
      rgba[d] = unfilt[s]; rgba[d + 1] = unfilt[s + 1]; rgba[d + 2] = unfilt[s + 2]; rgba[d + 3] = unfilt[s + 3];
    } else if (colorType === 2) {
      rgba[d] = unfilt[s]; rgba[d + 1] = unfilt[s + 1]; rgba[d + 2] = unfilt[s + 2]; rgba[d + 3] = 255;
    } else if (colorType === 0) {
      rgba[d] = rgba[d + 1] = rgba[d + 2] = unfilt[s]; rgba[d + 3] = 255;
    } else if (colorType === 4) {
      rgba[d] = rgba[d + 1] = rgba[d + 2] = unfilt[s]; rgba[d + 3] = unfilt[s + 1];
    } else if (colorType === 3 && palette) {
      const idx = unfilt[s];
      rgba[d] = palette[idx * 3];
      rgba[d + 1] = palette[idx * 3 + 1];
      rgba[d + 2] = palette[idx * 3 + 2];
      rgba[d + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }
  return { width, height, rgba };
}

// ---------- Pure-JS Baseline JPEG (SOF0) Decoder ----------
function buildHuffTable(counts, symbols) {
  let code = 0;
  let symIdx = 0;
  const maxCodes = new Int32Array(17);
  const valPtr = new Int32Array(17);
  const minCodes = new Int32Array(17);
  for (let len = 1; len <= 16; len++) {
    const cnt = counts[len - 1];
    minCodes[len] = code;
    valPtr[len] = symIdx;
    code += cnt;
    maxCodes[len] = cnt > 0 ? code - 1 : -1;
    symIdx += cnt;
    code <<= 1;
  }
  return { minCodes, maxCodes, valPtr, symbols };
}

function idct8x8(block, out) {
  const tmp = new Float64Array(64);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      let sum = 0;
      const base = y * 8;
      for (let u = 0; u < 8; u++) sum += block[base + u] * IDCT_COS[u * 8 + x];
      tmp[base + x] = sum;
    }
  }
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      let sum = 0;
      for (let v = 0; v < 8; v++) sum += tmp[v * 8 + x] * IDCT_COS[v * 8 + y];
      out[y * 8 + x] = clampByte(sum * 0.25 + 128);
    }
  }
}

function decodeBaselineJpeg(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('Invalid JPEG signature');
  let pos = 2;
  const qTables = new Array(4);
  const dcTables = new Array(4);
  const acTables = new Array(4);
  let width = 0, height = 0, comps = [], restartInterval = 0;
  let scanComps = [], scanOffset = 0;

  while (pos < buf.length - 1) {
    if (buf[pos] !== 0xff) { pos++; continue; }
    while (buf[pos] === 0xff) pos++;
    const marker = buf[pos++];
    if (marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const len = buf.readUInt16BE(pos);
    const end = pos + len;
    if (marker === 0xdb) {
      let p = pos + 2;
      while (p < end) {
        const pqTq = buf[p++];
        const prec = pqTq >> 4;
        const id = pqTq & 0x0f;
        const tbl = new Int32Array(64);
        for (let k = 0; k < 64; k++) {
          tbl[k] = prec === 0 ? buf[p++] : (buf.readUInt16BE(p), (p += 2), buf.readUInt16BE(p - 2));
        }
        qTables[id] = tbl;
      }
    } else if (marker === 0xc4) {
      let p = pos + 2;
      while (p < end) {
        const tcTh = buf[p++];
        const cls = tcTh >> 4;
        const id = tcTh & 0x0f;
        const counts = new Uint8Array(16);
        let total = 0;
        for (let k = 0; k < 16; k++) { counts[k] = buf[p++]; total += counts[k]; }
        const symbols = new Uint8Array(buf.subarray(p, p + total));
        p += total;
        const tbl = buildHuffTable(counts, symbols);
        if (cls === 0) dcTables[id] = tbl;
        else acTables[id] = tbl;
      }
    } else if (marker === 0xdd) {
      restartInterval = buf.readUInt16BE(pos + 2);
    } else if (marker === 0xc0) {
      const prec = buf[pos + 2];
      if (prec !== 8) throw new Error(`Unsupported JPEG precision ${prec}`);
      height = buf.readUInt16BE(pos + 3);
      width = buf.readUInt16BE(pos + 5);
      const nc = buf[pos + 7];
      comps = [];
      for (let c = 0; c < nc; c++) {
        const hv = buf[pos + 9 + c * 3];
        comps.push({
          id: buf[pos + 8 + c * 3],
          h: hv >> 4,
          v: hv & 0x0f,
          qt: buf[pos + 10 + c * 3],
          dcId: 0,
          acId: 0,
          pred: 0
        });
      }
    } else if (marker === 0xc2) {
      throw new Error('Progressive JPEG (SOF2) is not supported without a progressive decoder; re-save as baseline JPEG or PNG.');
    } else if (marker === 0xda) {
      const ns = buf[pos + 2];
      scanComps = [];
      for (let c = 0; c < ns; c++) {
        const cid = buf[pos + 3 + c * 2];
        const tdTa = buf[pos + 4 + c * 2];
        const comp = comps.find((x) => x.id === cid);
        if (!comp) throw new Error(`Unknown scan component ${cid}`);
        comp.dcId = tdTa >> 4;
        comp.acId = tdTa & 0x0f;
        scanComps.push(comp);
      }
      scanOffset = end;
      break;
    }
    pos = end;
  }
  if (!width || !height || !scanOffset) throw new Error('Malformed JPEG header');

  let maxH = 1, maxV = 1;
  for (const c of comps) {
    if (c.h > maxH) maxH = c.h;
    if (c.v > maxV) maxV = c.v;
  }
  const mcuW = maxH * 8;
  const mcuH = maxV * 8;
  const mcusX = Math.ceil(width / mcuW);
  const mcusY = Math.ceil(height / mcuH);
  for (const c of comps) {
    c.planeW = mcusX * c.h * 8;
    c.planeH = mcusY * c.v * 8;
    c.plane = new Uint8Array(c.planeW * c.planeH);
  }

  let bitBuf = 0, bitCnt = 0, bytePos = scanOffset;
  const readBit = () => {
    if (bitCnt === 0) {
      if (bytePos >= buf.length) return 0;
      let b = buf[bytePos++];
      if (b === 0xff) {
        const next = buf[bytePos];
        if (next === 0x00) bytePos++;
        else if (next >= 0xd0 && next <= 0xd7) { bytePos++; b = buf[bytePos++]; }
      }
      bitBuf = b;
      bitCnt = 8;
    }
    bitCnt--;
    return (bitBuf >> bitCnt) & 1;
  };
  const receiveBits = (n) => {
    if (n === 0) return 0;
    let v = 0;
    for (let i = 0; i < n; i++) v = (v << 1) | readBit();
    return v < (1 << (n - 1)) ? v - ((1 << n) - 1) : v;
  };
  const decodeHuff = (tbl) => {
    let code = 0;
    for (let len = 1; len <= 16; len++) {
      code = (code << 1) | readBit();
      if (tbl.maxCodes[len] >= 0 && code <= tbl.maxCodes[len]) {
        return tbl.symbols[tbl.valPtr[len] + (code - tbl.minCodes[len])];
      }
    }
    throw new Error('Invalid JPEG Huffman code');
  };

  const zzBlock = new Float64Array(64);
  const pixels = new Uint8Array(64);
  let mcuCount = 0;

  for (let my = 0; my < mcusY; my++) {
    for (let mx = 0; mx < mcusX; mx++) {
      if (restartInterval > 0 && mcuCount > 0 && mcuCount % restartInterval === 0) {
        bitCnt = 0;
        for (const c of comps) c.pred = 0;
        while (bytePos < buf.length - 1 && buf[bytePos] !== 0xff) bytePos++;
        if (buf[bytePos] === 0xff && buf[bytePos + 1] >= 0xd0 && buf[bytePos + 1] <= 0xd7) bytePos += 2;
      }
      for (const comp of scanComps) {
        const qt = qTables[comp.qt];
        const dcT = dcTables[comp.dcId];
        const acT = acTables[comp.acId];
        for (let vy = 0; vy < comp.v; vy++) {
          for (let hx = 0; hx < comp.h; hx++) {
            zzBlock.fill(0);
            const s = decodeHuff(dcT);
            comp.pred += receiveBits(s);
            zzBlock[0] = comp.pred * qt[0];
            for (let k = 1; k < 64; ) {
              const rs = decodeHuff(acT);
              if (rs === 0x00) break;
              const run = rs >> 4;
              const sz = rs & 0x0f;
              k += run;
              if (k >= 64) break;
              zzBlock[ZIGZAG[k]] = receiveBits(sz) * qt[k];
              k++;
            }
            idct8x8(zzBlock, pixels);
            const dstX = (mx * comp.h + hx) * 8;
            const dstY = (my * comp.v + vy) * 8;
            for (let py = 0; py < 8; py++) {
              const rowOff = (dstY + py) * comp.planeW + dstX;
              for (let px = 0; px < 8; px++) comp.plane[rowOff + px] = pixels[py * 8 + px];
            }
          }
        }
      }
      mcuCount++;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  if (comps.length === 1) {
    const c0 = comps[0];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const g = c0.plane[y * c0.planeW + x];
        const d = (y * width + x) * 4;
        rgba[d] = rgba[d + 1] = rgba[d + 2] = g;
        rgba[d + 3] = 255;
      }
    }
  } else {
    const [cY, cCb, cCr] = comps;
    const sampleComp = (comp, x, y) => {
      const sx = Math.min(comp.planeW - 1, Math.floor((x * comp.h) / maxH));
      const sy = Math.min(comp.planeH - 1, Math.floor((y * comp.v) / maxV));
      return comp.plane[sy * comp.planeW + sx];
    };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const yy = sampleComp(cY, x, y);
        const cb = sampleComp(cCb, x, y) - 128;
        const cr = sampleComp(cCr, x, y) - 128;
        const d = (y * width + x) * 4;
        rgba[d] = clampByte(yy + 1.402 * cr);
        rgba[d + 1] = clampByte(yy - 0.344136 * cb - 0.714136 * cr);
        rgba[d + 2] = clampByte(yy + 1.772 * cb);
        rgba[d + 3] = 255;
      }
    }
  }
  return { width, height, rgba };
}

function loadRaster(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return decodePng(buf);
  if (buf[0] === 0xff && buf[1] === 0xd8) return decodeBaselineJpeg(buf);
  throw new Error(`Unsupported image format: ${filePath}`);
}

// ---------- Auto-crop, Background Detection & Area-Average Resizer ----------
function detectBackground(img) {
  const { width, height, rgba } = img;
  const patch = Math.max(4, Math.min(20, Math.floor(Math.min(width, height) * 0.03)));
  const corners = [
    [0, 0],
    [width - patch, 0],
    [0, height - patch],
    [width - patch, height - patch]
  ];
  const rs = [], gs = [], bs = [];
  for (const [ox, oy] of corners) {
    for (let y = oy; y < oy + patch; y++) {
      for (let x = ox; x < ox + patch; x++) {
        const i = (y * width + x) * 4;
        if (rgba[i + 3] < 128) continue;
        rs.push(rgba[i]); gs.push(rgba[i + 1]); bs.push(rgba[i + 2]);
      }
    }
  }
  if (rs.length === 0) return [245, 244, 240];
  const med = (arr) => {
    arr.sort((a, b) => a - b);
    return arr[arr.length >> 1];
  };
  return [med(rs), med(gs), med(bs)];
}

function findBoundingBox(img, bg, threshold = 22) {
  const { width, height, rgba } = img;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = rgba[i + 3];
      if (a < 24) continue;
      const dist = Math.hypot(rgba[i] - bg[0], rgba[i + 1] - bg[1], rgba[i + 2] - bg[2]);
      if (dist > threshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return { x: 0, y: 0, w: width, h: height };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function renderFittedIcon(src, bbox, bg, size, maxRadiusRatio, bgSnapThreshold = 8) {
  const dst = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    dst[i * 4] = bg[0];
    dst[i * 4 + 1] = bg[1];
    dst[i * 4 + 2] = bg[2];
    dst[i * 4 + 3] = 255;
  }

  // Fit bbox inside a centered box whose farthest corner sits within maxRadiusRatio * size.
  const halfDiag = Math.hypot(bbox.w / 2, bbox.h / 2);
  const scale = (maxRadiusRatio * size) / halfDiag;
  const drawW = bbox.w * scale;
  const drawH = bbox.h * scale;
  const offX = (size - drawW) / 2;
  const offY = (size - drawH) / 2;

  const { width: srcW, height: srcH, rgba } = src;
  for (let dy = 0; dy < size; dy++) {
    const sy0 = bbox.y + (dy - offY) / scale;
    const sy1 = bbox.y + (dy + 1 - offY) / scale;
    if (sy1 <= bbox.y || sy0 >= bbox.y + bbox.h) continue;
    const iy0 = Math.max(0, Math.floor(sy0));
    const iy1 = Math.min(srcH, Math.ceil(sy1));

    for (let dx = 0; dx < size; dx++) {
      const sx0 = bbox.x + (dx - offX) / scale;
      const sx1 = bbox.x + (dx + 1 - offX) / scale;
      if (sx1 <= bbox.x || sx0 >= bbox.x + bbox.w) continue;
      const ix0 = Math.max(0, Math.floor(sx0));
      const ix1 = Math.min(srcW, Math.ceil(sx1));

      let sumR = 0, sumG = 0, sumB = 0, sumW = 0;
      for (let sy = iy0; sy < iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;
        for (let sx = ix0; sx < ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;
          const w = wx * wy;
          const si = (sy * srcW + sx) * 4;
          const alpha = rgba[si + 3] / 255;
          sumR += (rgba[si] * alpha + bg[0] * (1 - alpha)) * w;
          sumG += (rgba[si + 1] * alpha + bg[1] * (1 - alpha)) * w;
          sumB += (rgba[si + 2] * alpha + bg[2] * (1 - alpha)) * w;
          sumW += w;
        }
      }
      if (sumW > 0) {
        const r = clampByte(sumR / sumW);
        const g = clampByte(sumG / sumW);
        const b = clampByte(sumB / sumW);
        // Snap near-background JPEG mosquito noise cleanly back to solid background.
        const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
        const di = (dy * size + dx) * 4;
        if (dist <= bgSnapThreshold) {
          dst[di] = bg[0]; dst[di + 1] = bg[1]; dst[di + 2] = bg[2];
        } else {
          dst[di] = r; dst[di + 1] = g; dst[di + 2] = b;
        }
      }
    }
  }
  return encodePng(size, size, dst);
}

function resolveSourcePath(argPath) {
  if (argPath) {
    if (!fs.existsSync(argPath)) throw new Error(`Icon source not found: ${argPath}`);
    return argPath;
  }
  const exts = ['.png', '.jpg', '.jpeg'];
  const entries = fs.readdirSync('tools').filter((f) => exts.includes(path.extname(f).toLowerCase())).sort();
  const preferred = entries.find((f) => /^icon-2\./i.test(f))
    || entries.find((f) => /^icon-source\./i.test(f))
    || entries.find((f) => /^icon-.*\.(png|jpe?g)$/i.test(f));
  if (!preferred) throw new Error('No raster icon source found in tools/ (expected icon-2.*, icon-source.*, or icon-*.*).');
  return path.join('tools', preferred);
}

const sourcePath = resolveSourcePath(process.argv[2]);
const src = loadRaster(sourcePath);
const bg = detectBackground(src);
const bbox = findBoundingBox(src, bg, 22);
const bgHex = `#${bg.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

// Standard icons: ~8% outer margin on all sides (content box ~84% of canvas).
// Calculate maxRadiusRatio corresponding to 0.84 * size along the longest bbox dimension.
const anyMaxDim = 0.84;
const anyRadius = anyMaxDim * (Math.hypot(bbox.w / 2, bbox.h / 2) / Math.max(bbox.w, bbox.h));
// Maskable icon: strictly inside safe circle (r <= 0.365 * size < 0.38 test gate < 0.39 Android).
const maskableRadius = 0.375;

fs.mkdirSync('public/icons', { recursive: true });
const png192 = renderFittedIcon(src, bbox, bg, 192, anyRadius, 6);
const png512 = renderFittedIcon(src, bbox, bg, 512, anyRadius, 6);
const pngMask = renderFittedIcon(src, bbox, bg, 512, maskableRadius, 12);

fs.writeFileSync(path.join('public/icons', 'icon-192.png'), png192);
fs.writeFileSync(path.join('public/icons', 'icon-512.png'), png512);
fs.writeFileSync(path.join('public/icons', 'icon-maskable-512.png'), pngMask);

console.log(
  `Source: ${sourcePath} (${src.width}x${src.height}), bg=${bgHex}, bbox=(${bbox.x},${bbox.y} ${bbox.w}x${bbox.h})`
);
console.log(`Generated: icon-192.png (${png192.length} B), icon-512.png (${png512.length} B), icon-maskable-512.png (${pngMask.length} B)`);
