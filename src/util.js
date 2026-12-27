export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
/** Smoothstep of v across [a, b]. */
export const ss = (a, b, v) => smooth(inv(a, b, v));
export const easeOut = (t, p = 3) => 1 - Math.pow(1 - t, p);
export const backOut = (t, k = 1.7) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
/** Rises over [a,b], holds, falls over [c,d]. */
export const bell = (a, b, c, d, v) => ss(a, b, v) * (1 - ss(c, d, v));
/** Stable pseudo-random in [0,1) so every frame is reproducible. */
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const rot = (x, y, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: x * c - y * s, y: x * s + y * c };
};
/** Numeric deep-mix of two same-shaped objects. */
export const mix = (a, b, w) => {
  if (w <= 0) return a;
  if (w >= 1) return b;
  if (typeof a === 'number') return a + (b - a) * w;
  const o = {};
  for (const k in a) o[k] = mix(a[k], b[k], w);
  return o;
};
/** Keyframe track: [[t, value], ...], smoothstep between keys. Values may be objects. */
export const track = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ss(keys[i - 1][0], keys[i][0], t));
  }
  return keys[keys.length - 1][1];
};
/** Catmull-Rom through points with a position parameter u in [0,1] (uniform knots given as k). */
export const spline = (pts, u) => {
  let i = 0;
  while (i < pts.length - 2 && u > pts[i + 1].u) i++;
  const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] || p1, p3 = pts[i + 2] || p2;
  const h = p2.u - p1.u, s = clamp((u - p1.u) / h), s2 = s * s, s3 = s2 * s;
  const out = {};
  for (const k of ['x', 'y', 'r']) {
    const m1 = p2.u === p0.u ? 0 : ((p2[k] - p0[k]) / (p2.u - p0.u)) * h;
    const m2 = p3.u === p1.u ? 0 : ((p3[k] - p1[k]) / (p3.u - p1.u)) * h;
    out[k] = (2 * s3 - 3 * s2 + 1) * p1[k] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2[k] + (s3 - s2) * m2;
  }
  return out;
};
