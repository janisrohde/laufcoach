// Zeichnet die App-Icons „Arena“: Navy-Fläche, Cyan-Ring mit Glow, zwei Pfeile nach vorn (Tempo).
// Ohne Zusatz-Bibliotheken, mit 4×4-Kantenglättung. Aufruf: node scripts/icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
function png(size, draw) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const S = 4;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) { const c = draw((x + (sx + 0.5) / S) / size, (y + (sy + 0.5) / S) / size); r += c[0]; g += c[1]; b += c[2]; }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = Math.round(r / S / S); raw[o + 1] = Math.round(g / S / S); raw[o + 2] = Math.round(b / S / S); raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const BG = [6, 20, 43], CYAN = [73, 242, 255], DIM = [36, 120, 150];
// Maße im Einheitsquadrat (passt in die 80-%-Schutzzone für „maskable“)
const R = 0.315, W = 0.042;
const chev = (x, y, ox) => Math.min(seg(x, y, 0.40 + ox, 0.355, 0.535 + ox, 0.5), seg(x, y, 0.535 + ox, 0.5, 0.40 + ox, 0.645));
function draw(x, y) {
  const d = Math.hypot(x - 0.5, y - 0.5);
  let c = BG;
  // leichter Glow um den Ring
  const glow = Math.max(0, 1 - Math.abs(d - R) / 0.09);
  c = mix(c, [20, 90, 130], glow * glow * 0.55);
  if (Math.abs(d - R) < W / 2) c = CYAN;
  if (chev(x, y, 0.105) < 0.036) c = DIM;
  if (chev(x, y, -0.025) < 0.036) c = CYAN;
  return c;
}
mkdirSync('public/icons', { recursive: true });
for (const [n, s] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) writeFileSync(`public/icons/${n}`, png(s, draw));
// Logo als SVG (gleiche Form) für Favicon und Unterlagen
writeFileSync('public/icons/logo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#06142B"/><circle cx="50" cy="50" r="31.5" fill="none" stroke="#49F2FF" stroke-width="4.2"/><path d="M48 35.5L61.5 50 48 64.5" fill="none" stroke="#247896" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M37.5 35.5L51 50 37.5 64.5" fill="none" stroke="#49F2FF" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`);
console.log('Icons erstellt');
