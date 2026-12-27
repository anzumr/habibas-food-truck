/** "Habiba's": hand-plotted centre-lines for the lettering, plus the green-sauce underline. */
import { clamp, lerp, ss } from './util.js';

// x-height 92, ascender 205, baseline 0, slight forward lean baked in.
const A = (o) => [[74, -78], [48, -94], [16, -78], [2, -40], [14, -6], [42, -4], [66, -34], [78, -82], [72, -34], [80, -6], [100, -10]].map(([x, y]) => [x + o, y]);
const B = (o) => [[34, -196], [24, -140], [14, -60], [10, -12], [38, 2], [70, -16], [78, -56], [56, -84], [28, -72], [12, -44]].map(([x, y]) => [x + o, y]);
const RAW = [
  [[30, -198], [24, -140], [10, -60], [2, 2]],
  [[128, -206], [118, -140], [104, -60], [104, -8], [122, 0]],
  [[-22, -78], [18, -100], [62, -96], [112, -108], [150, -122]],
  A(146), B(262), [[372, -88], [364, -44], [370, -6], [392, -10]], B(414), A(510),
  [[650, -204], [648, -184], [634, -162]],
  [[706, -80], [680, -96], [654, -78], [664, -52], [692, -34], [690, -6], [658, 2], [634, -12]],
  [[386, -136], [387, -135]],
];
const smoothPts = (p, seg = 14) => {
  if (p.length === 2) return p;
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]); return out;
};
const HOP = 46; // travel spent moving the bottle between strokes
let total = 0;
export const STROKES = RAW.map((r) => {
  const pts = smoothPts(r); let l = 0;
  const cum = pts.map((p, i) => (i ? (l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0));
  const s = { pts, cum, len: Math.max(l, 14), at: total }; total += s.len + HOP; return s;
});
total -= HOP;
export const TOTAL = total;
export const BOX = { x: -46, y: -240, w: 800, h: 330 };
/** The underline, laid down last by the green bottle. */
export const SWOOSH = smoothPts([[-20, 62], [90, 44], [260, 40], [430, 48], [590, 46], [728, 28], [690, 58], [560, 72]], 18);
export const DRIPS = [[120, 44, 34], [262, 42, 58], [470, 50, 42], [640, 44, 26]]; // x, y, length

/** Nozzle position for overall progress k. */
export function nozzle(k) {
  const d = k * total;
  for (let i = 0; i < STROKES.length; i++) {
    const s = STROKES[i];
    if (d <= s.at + s.len) {
      const L = d - s.at; let j = 1; while (j < s.pts.length - 1 && s.cum[j] < L) j++;
      const f = clamp((L - s.cum[j - 1]) / (s.cum[j] - s.cum[j - 1] || 1)); return { x: lerp(s.pts[j - 1][0], s.pts[j][0], f), y: lerp(s.pts[j - 1][1], s.pts[j][1], f), on: 1 };
    }
    const n = STROKES[i + 1];
    if (n && d < n.at) { const f = ss(0, 1, (d - s.at - s.len) / HOP), a = s.pts[s.pts.length - 1], b = n.pts[0]; return { x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f) - 18 * Math.sin(f * Math.PI), on: 0 }; }
  }
  const e = STROKES[STROKES.length - 1].pts[1]; return { x: e[0], y: e[1], on: 0 };
}
