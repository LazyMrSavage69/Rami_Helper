import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const BG = [0x00, 0x7a, 0xff];
const WHITE = [255, 255, 255];
const HEART = [255, 59, 48];

function roundedRectSDF(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

function heartSDF(x, y) {
  const nx = x / 1.35;
  const ny = -y / 1.45 + 0.12;
  const a = nx * nx + ny * ny - 1;
  return a * a * a - nx * nx * ny * ny * ny;
}

function renderIcon(size, glyphScale) {
  const SS = 3;
  const rgba = Buffer.alloc(size * size * 4);
  const cardW = size * 0.30 * glyphScale;
  const cardH = size * 0.42 * glyphScale;
  const corner = size * 0.055 * glyphScale;
  const angle = (-12 * Math.PI) / 180;
  const heartR = size * 0.092 * glyphScale;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let aCount = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = px + (sx + 0.5) / SS;
          const y = py + (sy + 0.5) / SS;

          r += BG[0];
          g += BG[1];
          b += BG[2];

          const dx = x - size / 2;
          const dy = y - size / 2;
          const rx = dx * Math.cos(angle) - dy * Math.sin(angle) + size * 0.02 * glyphScale;
          const ry = dx * Math.sin(angle) + dy * Math.cos(angle);

          if (roundedRectSDF(rx, ry, 0, 0, cardW / 2, cardH / 2, corner) < 0) {
            r += WHITE[0] - BG[0];
            g += WHITE[1] - BG[1];
            b += WHITE[2] - BG[2];

            if (heartSDF(rx / heartR, ry / heartR) < 0) {
              r += HEART[0] - WHITE[0];
              g += HEART[1] - WHITE[1];
              b += HEART[2] - WHITE[2];
            }
          }
          aCount++;
        }
      }
      const idx = (py * size + px) * 4;
      rgba[idx] = Math.round(r / aCount);
      rgba[idx + 1] = Math.round(g / aCount);
      rgba[idx + 2] = Math.round(b / aCount);
      rgba[idx + 3] = 255;
    }
  }
  return encodePng(size, rgba);
}

const targets = [
  ['icon-192.png', 192, 0.9],
  ['icon-512.png', 512, 0.9],
  ['icon-512-maskable.png', 512, 0.68],
  ['apple-touch-icon.png', 180, 0.9],
];

for (const [name, size, scale] of targets) {
  writeFileSync(join(outDir, name), renderIcon(size, scale));
  console.log(`icône générée : public/icons/${name}`);
}
