// Dibuja los iconos de la app (dos aros que se cruzan sobre fondo lila) sin programas externos.
// Uso: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x8b, 0x7c, 0xf6];
const FG = [0xff, 0xff, 0xff];

/** Cobertura (0–1) del dibujo en el punto (x, y) con coordenadas de 0 a 1. */
function shape(x, y, inset) {
  const s = 1 - 2 * inset; // los iconos "maskable" dejan margen de seguridad
  const u = (x - 0.5) / s + 0.5;
  const v = (y - 0.5) / s + 0.5;
  const ring = (cx, cy) => Math.abs(Math.hypot(u - cx, v - cy) - 0.2) < 0.035;
  return ring(0.4, 0.5) || ring(0.6, 0.5);
}

function png(size, { round, inset }) {
  const SS = 4;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const r = round ? size * 0.22 : 0;
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let fg = 0;
      let inside = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const X = px + (sx + 0.5) / SS;
          const Y = py + (sy + 0.5) / SS;
          // esquinas redondeadas
          const cx = Math.min(Math.max(X, r), size - r);
          const cy = Math.min(Math.max(Y, r), size - r);
          if (r && Math.hypot(X - cx, Y - cy) > r) continue;
          inside++;
          if (shape(X / size, Y / size, inset)) fg++;
        }
      }
      const total = SS * SS;
      const a = inside / total;
      const t = inside ? fg / inside : 0;
      const o = py * (size * 4 + 1) + 1 + px * 4;
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(BG[c] * (1 - t) + FG[c] * t);
      raw[o + 3] = Math.round(a * 255);
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return c ^ 0xffffffff;
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192, { round: true, inset: 0 }));
writeFileSync('public/icons/icon-512.png', png(512, { round: true, inset: 0 }));
writeFileSync('public/icons/maskable-512.png', png(512, { round: false, inset: 0.1 }));
writeFileSync('public/icons/apple-touch-icon.png', png(180, { round: false, inset: 0 }));
writeFileSync('public/icons/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#8B7CF6"/><g fill="none" stroke="#fff" stroke-width="7"><circle cx="40" cy="50" r="20"/><circle cx="60" cy="50" r="20"/></g></svg>\n`);
console.log('Iconos creados en public/icons');
