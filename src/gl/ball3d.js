import * as T from 'three';
import { clamp } from '../util.js';
import { phys } from './hero.js';
import { normalFrom, tex, canvas } from './tex.js';
let SHARED;
/** Classic 32-panel ball: panels solved per texel, stitched seams in the normal map. */
export function makeBall() {
  if (!SHARED) {
    const g = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, g), P = [], H = []; for (const a of [-1, 1]) for (const b of [-g, g]) P.push([0, a / l, b / l], [a / l, b / l, 0], [b / l, 0, a / l]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) H.push([a, b, c].map((v) => v / Math.sqrt(3))); const m = Math.sqrt(3); H.push([0, a / g / m, b * g / m], [a / g / m, b * g / m, 0], [b * g / m, 0, a / g / m]); }
    const W = 768, h = 384, col = canvas(W, h, () => {}), hg = canvas(W, h, () => {}), ci = col.getContext('2d').createImageData(W, h), hi = hg.getContext('2d').createImageData(W, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W * Math.PI * 2, v = (y + 0.5) / h * Math.PI, d = [-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)]; let a = -2, b = -2, pent = 0;
      for (const p of P) { const k = (d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) - 0.0; const s = k * 1.0 + (0.0); const q = s - 0.0; const e = q - 0.018; if (e > a) { b = a; a = e; pent = 1; } else if (e > b) b = e; }
      for (const p of H) { const e = d[0] * p[0] + d[1] * p[1] + d[2] * p[2]; if (e > a) { b = a; a = e; pent = 0; } else if (e > b) b = e; }
      const seam = clamp((a - b) / 0.012), i = (y * W + x) * 4, c = pent ? [24, 18, 26] : [250, 247, 242], s = 0.35 + 0.65 * seam; for (let q = 0; q < 3; q++) { ci.data[i + q] = pent ? c[q] : c[q] * s; hi.data[i + q] = 255 * clamp((a - b) / 0.03); } ci.data[i + 3] = hi.data[i + 3] = 255;
    }
    col.getContext('2d').putImageData(ci, 0, 0); hg.getContext('2d').putImageData(hi, 0, 0); const map = new T.CanvasTexture(col); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    SHARED = [new T.SphereGeometry(0.27, 48, 32), phys({ map, normalMap: normalFrom(hg, 2.5), roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 })];
  }
  const m = new T.Mesh(...SHARED), g = new T.Group(); m.rotation.x = 0.45; m.castShadow = m.receiveShadow = true; g.add(m); return g;
}
