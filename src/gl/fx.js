/** One draw call of soft particles: dust, steam, aroma, halos. */
import * as T from 'three';
import { TAU, clamp, hash, lerp } from '../util.js';
import { BEAT, CYCLE, lin, STANCE, TRUCK_X, V, playerX } from '../story.js';
import { U } from './hero.js';
const MAX = 900;
export function makeFx() {
  const g = new T.BufferGeometry(), P = new Float32Array(MAX * 3), C = new Float32Array(MAX * 4), S = new Float32Array(MAX * 2);
  const at = (n, a, k) => { const b = new T.BufferAttribute(a, k).setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; }, bp = at('position', P, 3), bc = at('tint', C, 4), bs = at('size', S, 2);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { k: { value: 1 } },
    vertexShader: 'attribute vec4 tint; attribute vec2 size; uniform float k; varying vec4 c; varying float a; void main(){ c=tint; a=size.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size.x*k/-p.z; }',
    fragmentShader: 'varying vec4 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=a>.5? exp(-d*d*5.)-.007 : smoothstep(1.,.15,d); s=max(0.,s)*c.a; gl_FragColor=vec4(sRGBTransferOETF(vec4(c.rgb,1.)).rgb*s, a>.5?0.:s); }' });
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; let n = 0; const col = new T.Color();
  const put = (x, y, z, s, c, a, add) => { if (n >= MAX || a <= 0.003) return; P.set([x, y, z], n * 3); col.set(c); C.set([col.r, col.g, col.b, a], n * 4); S.set([s, add ? 1 : 0], n * 2); n++; };
  return {
    root: pts, put, begin() { n = 0; }, end(k) { m.uniforms.k.value = k; g.setDrawRange(0, n); bp.needsUpdate = bc.needsUpdate = bs.needsUpdate = true; },
    dust(t) {
      const puff = (x, a, k, seed, dir) => { for (let i = 0; i < k; i++) { const h = hash(seed + i * 3); put(x * U + dir * (0.1 + 0.8 * h) * a + (h - 0.5) * 0.15, 0.06 + 0.42 * a * hash(seed + i), 0.1 + (hash(seed * 3 + i) - 0.5) * 0.5, (0.2 + 0.36 * h) * (0.5 + a), '#d9cbd6', 0.32 * (1 - a) * (1 - a)); } };
      for (let q = 0; q < 16; q++) { const s = (q * CYCLE) / 2, a = (t - s) / 0.5; if (a > 0 && a < 1 && s < BEAT.brake && !(s > BEAT.takeoff - 0.05 && s < BEAT.land)) puff(playerX(s) + (V * CYCLE * STANCE) / 2, a, 6, q * 11, -1); }
      const la = (t - BEAT.land) / 0.6; if (la > 0 && la < 1) { puff(playerX(BEAT.land) + 40, la, 12, 77, -1); puff(playerX(BEAT.land) + 40, la, 12, 99, 1); }
      for (let i = 0; i < 16; i++) { const s = BEAT.brake + 0.06 + i * 0.035, a = (t - s) / 0.7; if (a > 0 && a < 1) puff(playerX(s) + 84, a, 6, 200 + i * 5, 1); }
    },
    steam(x, y, z, t, k) { for (let j = 0; j < 14; j++) { const p = (lin(t, 0.42, 1) + j / 14) % 1; put(x + (hash(j) - 0.5) * 0.55 + Math.sin(p * 5 + j + lin(t, 1)) * 0.09, y + p * 1.05, z + (hash(j * 3) - 0.5) * 0.3, 0.24 + 0.5 * p, '#fff4e6', 0.2 * k * Math.sin(Math.PI * p)); } },
    aroma(t, k, nose) { if (k <= 0) return; const x0 = TRUCK_X * U + 0.9, L = Math.min(5.6 * k, Math.max(0.4, x0 - nose)); for (let j = 0; j < 2; j++) for (let i = 0; i < 46; i++) { const u = i / 45; put(x0 - u * L, 3.05 + j * 0.42 + 0.28 * Math.sin(u * 3) + Math.sin(u * 8.5 - t * 6 + j * 2.4) * 0.17 * (0.3 + u), -0.55 + 0.5 * u, 0.3 - 0.08 * u, i % 2 ? '#8df0bd' : '#fff6e4', 0.34 * k * Math.sin(Math.PI * clamp(u * 0.92 + 0.06))); } },
  };
}
