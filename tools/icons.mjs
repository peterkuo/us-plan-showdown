// Minimalist dual-curve comparison icon on forest green background.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const len2 = vx * vx + vy * vy;
  const t = len2 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return Math.hypot(dx, dy);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.042;
  const pad = n * 0.22;
  const left = pad, right = n - pad, top = pad, bottom = n - pad;
  const midX = n * 0.52;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5, py = y + 0.5;
      // Baseline axes
      const axis = distToSegment(px, py, left, bottom, right, bottom) < stroke * 0.65 ||
                   distToSegment(px, py, left, top, left, bottom) < stroke * 0.65;
      // Curve 1 (HDHP+HSA): starts lower, steeper middle, levels off
      const d1 = Math.min(
        distToSegment(px, py, left, bottom - n * 0.08, midX, n * 0.48),
        distToSegment(px, py, midX, n * 0.48, right, top + n * 0.08)
      );
      // Curve 2 (PPO): starts higher, gentler slope
      const d2 = Math.min(
        distToSegment(px, py, left, n * 0.52, midX, n * 0.40),
        distToSegment(px, py, midX, n * 0.40, right, n * 0.34)
      );
      const isLine1 = d1 < stroke;
      const isLine2 = d2 < stroke * 0.85;
      let color = 0x345747; // Forest green background
      if (isLine1) color = 0xf5f3ec; // Warm paper primary curve
      else if (isLine2) color = 0xe3b28e; // Warm ochre comparison curve
      else if (axis) color = 0x9db4a7; // Muted axis
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
