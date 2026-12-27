import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace } from 'three';
import { TAU, hash } from '../util.js';

export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: false }), w, h); return c; };
export function tex(w, h, draw, { repeat, data } = {}) {
  const t = new CanvasTexture(canvas(w, h, draw)); t.colorSpace = data ? NoColorSpace : SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); } return t;
}
/** Normal map from a greyscale height canvas. */
export function normalFrom(src, k = 2, repeat) {
  const w = src.width, h = src.height, s = src.getContext('2d').getImageData(0, 0, w, h).data, H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  return tex(w, h, (c) => {
    const o = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      o.data[i] = (dx / l * 0.5 + 0.5) * 255; o.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; o.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; o.data[i + 3] = 255;
    }
    c.putImageData(o, 0, 0);
  }, { data: true, repeat });
}
/** Tileable value noise, 0..1. */
export function noise2(x, y, p) {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = (n) => ((n % p) + p) % p;
  const g = (a, b) => hash(m(a) * 17.3 + m(b) * 91.7);
  return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v;
}
export const fbm = (x, y, p, o = 4) => { let a = 0.5, s = 0, t = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y, p); t += a; x *= 2; y *= 2; p *= 2; a *= 0.5; } return s / t; };
export const glow = (rgb) => tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.25, `rgba(${rgb},.45)`); g.addColorStop(0.6, `rgba(${rgb},.1)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
export { TAU };
