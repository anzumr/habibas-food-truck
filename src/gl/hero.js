/** The player, sculpted. update() takes the same pose objects the 2D choreography produces. */
import * as T from 'three';
import { TAU, clamp, hash, lerp } from '../util.js';
import { blend, cap, ell, len, sculpt, smax, smin, sph } from './sdf.js';
import { canvas, normalFrom, tex } from './tex.js';
import { torso } from '../story.js';

export const U = 0.01;
export const SKIN = '#d8996a', SKIN_WARM = '#e0815f', HAIR = '#1f120f', RED = '#c8141f', RED_D = '#9c0d18';
const V3 = T.Vector3;

export const phys = (o) => new T.MeshPhysicalMaterial(o);
let KNIT;
const knit = () => KNIT || (KNIT = canvas(64, 64, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#a9a9a9' : '#505050'; c.beginPath(); c.ellipse(x * 4 + 2, y * 4 + 2, 1.5, 1.9, 0, 0, TAU); c.fill(); } }));
export const cloth = (o, rep = [14, 14]) => phys({ roughness: 0.78, sheen: 0.22, sheenRoughness: 0.5, sheenColor: new T.Color('#ff7a70'), normalMap: normalFrom(knit(), 1.4, rep), normalScale: new T.Vector2(0.35, 0.35), ...o });
export const skinMat = (o = {}) => phys({ vertexColors: true, roughness: 0.52, sheen: 0.55, sheenRoughness: 0.45, sheenColor: new T.Color('#ff7a4d'), clearcoat: 0.12, clearcoatRoughness: 0.5, ...o });

// ── Head ────────────────────────────────────────────────────────────────────
function headField(x, y, z) {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 0.13, -0.06, 0.41, 0.42, 0.44);
  d = smin(d, ell(x, y, z, 0, -0.12, 0.04, 0.355, 0.40, 0.37), 0.16);
  d = smin(d, ell(x, y, z, 0, -0.36, 0.12, 0.225, 0.17, 0.22), 0.16);
  d = smin(d, sph(ax, y, z, 0.2, -0.13, 0.25, 0.12), 0.12);           // cheeks
  d = smin(d, cap(ax, y, z, [0.07, 0.115, 0.385], [0.26, 0.12, 0.29], 0.035), 0.09); // brow
  d = smax(d, -sph(ax, y, z, 0.155, 0.01, 0.475, 0.105), 0.1);        // sockets
  d = smin(d, cap(x, y, z, [0, 0.05, 0.39], [0, -0.085, 0.475], 0.036, 0.062), 0.07); // nose
  d = smin(d, sph(ax, y, z, 0.058, -0.105, 0.425, 0.04), 0.045);
  // ears
  let e = ell(ax, y, z, 0.425, -0.02, -0.03, 0.05, 0.125, 0.085); e = smax(e, -ell(ax, y, z, 0.475, -0.01, 0.0, 0.035, 0.075, 0.045), 0.04);
  d = smin(d, e, 0.05);
  return smin(d, cap(x, y, z, [0, -0.3, -0.06], [0, -0.44, -0.08], 0.165, 0.165), 0.1);
}
/** Negative inside the bearded area. */
function beardMask(x, y, z) {
  const ax = Math.abs(x);
  const jaw = y - lerp(-0.245, -0.13, clamp((ax - 0.12) / 0.24)); // cheek line rises to the ear
  const burn = Math.max(Math.abs(ax - 0.4) - 0.09, y - 0.2, Math.abs(z - 0.02 - y * 0.12) - 0.085); // sideburns
  const tash = cap(ax, y, z, [0.0, -0.165, 0.46], [0.15, -0.235, 0.38], 0.045, 0.05);
  let m = smin(Math.max(jaw, -z - 0.02), burn, 0.05); m = smin(m, tash, 0.05);
  const lip = ell(x, y, z, 0, -0.245, 0.45, 0.1, 0.03, 0.14);
  return Math.max(smax(m, -lip, 0.03), -y - 0.6);
}
const fuzz = (x, y, z, k) => Math.sin(x * k + Math.sin(y * k * 0.7) * 1.7) * Math.sin(y * k * 1.1 + z * 9) * Math.sin(z * k + x * 13);

let FACE;
/** Sculpting is the slow part, so identical pieces are only ever carved once per page. */
const carved = new Map(), once = (k, f) => { if (!carved.has(k)) carved.set(k, f()); return carved.get(k); };
export function headParts(look) {
  const g = new T.Group();
  const face = FACE || (FACE = sculpt(headField, [-0.56, -0.92, -0.58], [0.56, 0.62, 0.62], 0.021, (x, y, z) => {
    let c = SKIN; const ax = Math.abs(x);
    c = blend(c, SKIN_WARM, 0.55 * clamp(1 - sph(ax, y, z, 0.24, -0.1, 0.33, 0) / 0.15));
    c = blend(c, SKIN_WARM, 0.5 * clamp(1 - sph(x, y, z, 0, -0.09, 0.5, 0) / 0.1));
    c = blend(c, '#a35a3c', 0.6 * clamp(1 - sph(ax, y, z, 0.46, -0.02, 0, 0) / 0.09));
    c = blend(c, '#8f5136', 0.5 * clamp((-0.42 - y) / 0.1));
    return blend(c, '#9b5b3d', 0.45 * clamp(1 - Math.abs(sph(ax, y, z, 0.155, 0.01, 0.4, 0.105)) / 0.045));
  }));
  const mFace = new T.Mesh(face, skinMat({ color: look.skin || '#fff' })); g.add(mFace);
  const mask = look.tash ? (x, y, z) => cap(Math.abs(x), y, z, [0, -0.17, 0.46], [0.17, -0.235, 0.36], 0.06, 0.04) : beardMask;
  const beard = once(look.tash ? 'tash' : 'beard', () => sculpt((x, y, z) => smax(headField(x, y, z) - 0.03 - 0.012 * fuzz(x, y, z, 62), mask(x, y, z), 0.045), [-0.52, -0.66, -0.2], [0.52, 0.24, 0.62], 0.0165));
  g.add(new T.Mesh(beard, phys({ color: look.hair, roughness: 0.62, sheen: 0.6, sheenColor: new T.Color('#8a5a48'), sheenRoughness: 0.4 })));

  // Eyes: white, iris texture, wet cornea. Lids are half shells that rotate shut.
  const iris = tex(256, 128, (c) => {
    c.fillStyle = '#fbf6ef'; c.fillRect(0, 0, 256, 128); const X = 64, Y = 64;
    c.save(); c.translate(X, Y); c.scale(1, 1);
    const gr = c.createRadialGradient(0, 0, 4, 0, 0, 21); gr.addColorStop(0, '#1a0a06'); gr.addColorStop(0.5, '#2a120a'); gr.addColorStop(0.62, '#5a2d16'); gr.addColorStop(0.9, '#3a1a0c'); gr.addColorStop(1, '#170905');
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill(); c.restore();
  });
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new T.Group(); e.position.set(0.155 * s, 0.012, 0.318); g.add(e);
    const ball = new T.Mesh(new T.SphereGeometry(0.108, 32, 20), phys({ map: iris, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03 })); e.add(ball);
    const glint = new T.Mesh(new T.SphereGeometry(0.0145, 10, 8), new T.MeshBasicMaterial({ color: '#fff' })); glint.position.set(0.035, 0.045, 0.1); e.add(glint);
    const shell = (a, b) => new T.SphereGeometry(0.117, 28, 14, 0, TAU, a, b);
    const lidM = phys({ color: '#b9774b', roughness: 0.55 });
    const up = new T.Mesh(shell(0, Math.PI / 2), lidM), lo = new T.Mesh(shell(Math.PI / 2, Math.PI / 2), lidM); e.add(up, lo);
    // Lash line
    const lash = new T.Mesh(new T.TorusGeometry(0.118, 0.0095, 8, 28, Math.PI), new T.MeshStandardMaterial({ color: '#120806', roughness: 0.6 })); lash.rotation.set(Math.PI / 2, 0, 0); up.add(lash);
    eyes.push({ ball, up, lo });
  }
  // Brows
  const brows = [-1, 1].map((s) => {
    const curve = new T.CatmullRomCurve3([new V3(-0.115, -0.012, 0.012), new V3(-0.04, 0.022, 0.03), new V3(0.05, 0.026, 0.016), new V3(0.13, -0.016, -0.05)]);
    const geo = new T.TubeGeometry(curve, 24, 0.034, 10), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const t = uv.getX(i), c = curve.getPoint(t), k = (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.16))) * (1 + 0.12 * Math.sin(t * 60 + uv.getY(i) * 14)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k * 0.92, c.z + (p.getZ(i) - c.z) * k * 0.7); }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, phys({ color: look.hair, roughness: 0.7, sheen: 0.4, sheenColor: new T.Color('#8a5a48') })); m.scale.x = s; m.position.set(0.16 * s, 0.155, 0.427); if (s < 0) m.material.side = T.BackSide; g.add(m); return m;
  });
  // Mouth: a patch hugging the beard, repainted as the grin changes
  const mc = document.createElement('canvas'); mc.width = 256; mc.height = 160; const mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace; mt.anisotropy = 4;
  const pg = new T.PlaneGeometry(0.36, 0.225, 24, 14), pp = pg.attributes.position;
  const solid = (x, y, z) => Math.min(headField(x, y, z) - 0.036, 9);
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i) - 0.285; let z = 0.75; for (let k = 0; k < 40; k++) { const d = solid(x, y, z); if (d < 0.0015) break; z -= d * 0.8; } pp.setXYZ(i, x, y, z + 0.012); }
  pg.computeVertexNormals();
  const mouth = new T.Mesh(pg, phys({ map: mt, transparent: true, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 })); mouth.renderOrder = 2; g.add(mouth);
  let shown = -1;
  const paintMouth = (m) => {
    m = Math.round(clamp(m, 0, 1.3) * 40) / 40; if (m === shown) return; shown = m;
    const c = mc.getContext('2d'); c.clearRect(0, 0, 256, 160); const k = clamp(m), w = lerp(48, 92, k), o = lerp(9, 78, k), y0 = lerp(66, 46, k), sm = lerp(4, 18, k);
    const lipPath = (gr) => { const p = new Path2D(); p.moveTo(128 - w - gr, y0 - sm); p.quadraticCurveTo(128, y0 + 6 - gr, 128 + w + gr, y0 - sm); p.quadraticCurveTo(128 + w * 0.82 + gr, y0 + o + gr, 128, y0 + o + gr); p.quadraticCurveTo(128 - w * 0.82 - gr, y0 + o + gr, 128 - w - gr, y0 - sm); p.closePath(); return p; };
    c.fillStyle = '#a4503f'; c.fill(lipPath(7)); c.fillStyle = '#3a0c10'; const p = lipPath(0); c.fill(p);
    c.save(); c.clip(p);
    c.fillStyle = '#c4525a'; c.beginPath(); c.ellipse(128, y0 + o + 2, w * 0.62, o * 0.42, 0, 0, TAU); c.fill();
    const tg = c.createLinearGradient(0, y0 - 20, 0, y0 + o * 0.6); tg.addColorStop(0, '#d9d2c8'); tg.addColorStop(0.4, '#fffdf8'); c.fillStyle = tg;
    c.beginPath(); c.moveTo(0, y0 - 40); c.lineTo(256, y0 - 40); c.lineTo(256, y0 - sm + 8); c.quadraticCurveTo(128, y0 + 10 + o * 0.56, 0, y0 - sm + 8); c.fill();
    c.strokeStyle = 'rgba(120,90,80,.35)'; c.lineWidth = 1.5; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(128 + i * 19 + (i ? 0 : 0), y0 - 30); c.lineTo(128 + i * 18.4, y0 + o); c.stroke(); }
    c.fillStyle = 'rgba(40,6,8,.4)'; c.fillRect(0, y0 - 40, 256, 40 - sm + 8 * k); c.restore(); mt.needsUpdate = true;
  };
  return { g, eyes, brows, paintMouth };
}

function curls(look) {
  const g = new T.Group();
  const base = sculpt((x, y, z) => {
    let d = ell(x, y, z, 0, 0.27, -0.12, 0.47, 0.41, 0.47); d = smin(d, ell(x, y, z, 0, 0.0, -0.2, 0.44, 0.36, 0.36), 0.12);
    d = smax(d, -(len(x * 0.92, (y + 0.02) * 0.92, z - 0.72) - 0.5), 0.08);     // hairline
    return smax(d, -(z + 0.3) * 0.7 + (-y - 0.12) * 0.9, 0.08);
  }, [-0.62, -0.5, -0.72], [0.62, 0.8, 0.5], 0.034);
  g.add(new T.Mesh(base, phys({ color: new T.Color(look.hair).multiplyScalar(0.7), roughness: 0.9 })));
  // Corkscrew curls, a few hundred of them, laid over the volume
  class Coil extends T.Curve { getPoint(t, o = new V3()) { const a = t * TAU * 1.75, r = 0.05 * (1 - 0.35 * t); return o.set(Math.cos(a) * r, (t - 0.3) * 0.085, Math.sin(a) * r); } }
  const path = new Coil(), coil = new T.TubeGeometry(path, 13, 0.0195, 5), N = 560, pts = [], cp = coil.attributes.position, cu = coil.attributes.uv, cc = new V3();
  for (let i = 0; i < cp.count; i++) { const t = cu.getX(i), k = Math.min(1, 1.35 * Math.sqrt(Math.max(0.004, Math.sin(Math.PI * t)))); path.getPointAt(t, cc); cp.setXYZ(i, cc.x + (cp.getX(i) - cc.x) * k, cc.y + (cp.getY(i) - cc.y) * k, cc.z + (cp.getZ(i) - cc.z) * k); }
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 1.62, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * r, y, Math.sin(a) * r];
    const p = [d[0] * 0.475, 0.27 + d[1] * 0.42, -0.12 + d[2] * 0.475];
    if (y < 0) { p[0] = d[0] * 0.45; p[1] = 0.27 + y * 0.62; p[2] = -0.16 + d[2] * 0.42; }
    // Keep the face and ears clear
    if (p[2] > 0.17 && p[1] < 0.34 - 0.1 * Math.abs(p[0])) continue;
    if (p[1] < 0.2 && p[2] > -0.12) continue; if (p[1] < 0.02 && p[2] > -0.24) continue; if (p[1] < -0.28) continue;
    pts.push([p, d, i]);
  }
  const m = new T.InstancedMesh(coil, phys({ color: '#fff', roughness: 0.6, sheen: 0.4, sheenColor: new T.Color('#9a6248'), sheenRoughness: 0.4 }), pts.length);
  const o = new T.Object3D(), up = new V3(0, 1, 0), n = new V3(), q = new T.Quaternion(), c = new T.Color();
  pts.forEach(([p, d, i], k) => {
    n.set(d[0], d[1], d[2]).normalize(); o.position.set(p[0], p[1], p[2]).addScaledVector(n, 0.02 + 0.075 * hash(i)); n.x += (hash(i * 3) - 0.5) * 1.1; n.y += (hash(i * 5) - 0.5) * 1.1; n.z += (hash(i * 7) - 0.5) * 1.1; n.normalize();
    q.setFromUnitVectors(up, n); o.quaternion.copy(q); o.rotateY(hash(i * 11) * TAU); o.scale.setScalar(0.95 + 0.7 * hash(i * 13)); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
    m.setColorAt(k, c.set(look.hair).lerp(new T.Color('#5b3423'), 0.04 + 0.34 * hash(i * 17) * clamp(d[1] + 0.3)));
  });
  m.userData.noShadow = true; g.add(m); return g;
}

// ── Limbs ───────────────────────────────────────────────────────────────────
/** Tube skinned along a bent centre line, rewritten every frame. */
export class Limb {
  constructor(rings, sides, radius, mat, { flat = 1, caps = true, uvRep } = {}) {
    this.R = rings; this.S = sides; this.radius = radius; this.flat = flat;
    const g = this.geo = new T.BufferGeometry(), n = (rings + 1) * (sides + 1);
    this.p = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage); this.n = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    const uv = new Float32Array(n * 2), ix = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; uv[k * 2] = j / sides; uv[k * 2 + 1] = i / rings; if (i < rings && j < sides) { const a = k, b = k + 1, c = k + sides + 1, d = c + 1; ix.push(a, b, c, b, d, c); } }
    g.setAttribute('position', this.p); g.setAttribute('normal', this.n); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
    this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  /** a→b→c is the bone chain; [t0,t1] the stretch of it this piece covers. */
  set(a, b, c, t0 = 0, t1 = 1, ref = Z) {
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), L = l1 + l2, w = Math.min(l1, l2) * 0.42, P = this._P || (this._P = Array.from({ length: this.R + 1 }, () => new V3()));
    for (let i = 0; i <= this.R; i++) {
      const s = lerp(t0, t1, i / this.R) * L, o = P[i];
      if (s < l1 - w) o.lerpVectors(a, b, s / l1); else if (s > l1 + w) o.lerpVectors(b, c, (s - l1) / l2);
      else { const k = (s - l1 + w) / (2 * w); X1.lerpVectors(a, b, (l1 - w) / l1); X2.lerpVectors(b, c, w / l2); o.set(0, 0, 0).addScaledVector(X1, (1 - k) * (1 - k)).addScaledVector(b, 2 * k * (1 - k)).addScaledVector(X2, k * k); }
    }
    let q = 0; const S = this.S, p = this.p.array, nn = this.n.array;
    for (let i = 0; i <= this.R; i++) {
      TG.subVectors(P[Math.min(this.R, i + 1)], P[Math.max(0, i - 1)]).normalize(); BN.crossVectors(ref, TG).normalize(); NM.crossVectors(TG, BN);
      const t = i / this.R, r = this.radius(t), dr = (this.radius(Math.min(1, t + 0.02)) - this.radius(Math.max(0, t - 0.02))) / (0.04 * (t1 - t0) * L || 1);
      for (let j = 0; j <= S; j++, q += 3) {
        const A = (j / S) * TAU, cx = Math.cos(A), sx = Math.sin(A);
        p[q] = P[i].x + (BN.x * cx + NM.x * sx * this.flat) * r; p[q + 1] = P[i].y + (BN.y * cx + NM.y * sx * this.flat) * r; p[q + 2] = P[i].z + (BN.z * cx + NM.z * sx * this.flat) * r;
        nn[q] = BN.x * cx + NM.x * sx - TG.x * dr; nn[q + 1] = BN.y * cx + NM.y * sx - TG.y * dr; nn[q + 2] = BN.z * cx + NM.z * sx - TG.z * dr;
      }
    }
    this.p.needsUpdate = this.n.needsUpdate = true;
  }
}
const Z = new V3(0, 0, 1), X1 = new V3(), X2 = new V3(), TG = new V3(), BN = new V3(), NM = new V3();
/** Piecewise-smooth radius profile. */
export const prof = (...k) => (t) => { let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const [a, u] = k[i], [b, v] = k[i + 1], s = clamp((t - a) / (b - a)); return lerp(u, v, s * s * (3 - 2 * s)); };

function boot() {
  const f = (x, y, z) => {
    let up = cap(x, y, z, [-0.02, -0.02, 0], [0.2, -0.1, 0], 0.115, 0.085); up = smin(up, cap(x, y, z, [-0.03, 0.06, 0], [-0.03, -0.08, 0], 0.115, 0.12), 0.08);
    up = smin(up, ell(x, y, z, 0.28, -0.115, 0, 0.13, 0.072, 0.1), 0.06);
    const sole = Math.max(ell(x, y, z, 0.13, -0.17, 0, 0.31, 0.6, 0.125), Math.abs(y + 0.165) - 0.02);
    return Math.max(smin(up, sole, 0.022), -y - 0.186);
  };
  return sculpt(f, [-0.26, -0.24, -0.2], [0.5, 0.22, 0.2], 0.0135, (x, y, z) => {
    let c = blend('#fbf8f2', '#1a9e69', (-0.07 - x + (y + 0.1) * 0.25) / 0.02); c = blend(c, '#cfc9d4', (0.03 - Math.abs(z)) / 0.014 * (y > -0.09 && x > 0.04 && x < 0.24 ? 1 : 0));
    return blend(c, '#f2a900', (-0.135 - y) / 0.012);
  });
}
export function handGeo(kind) {
  const F = kind === 'fist'
    ? (x, y, z) => { let d = ell(x, y, z, 0.06, 0, 0, 0.095, 0.085, 0.075); for (let i = 0; i < 4; i++) d = smin(d, cap(x, y, z, [0.12, -0.05 + i * 0.035, 0.045 - Math.abs(i - 1.5) * 0.006], [0.105, -0.05 + i * 0.035, -0.045], 0.026), 0.018); return smin(d, cap(x, y, z, [0.02, 0.07, 0.03], [0.1, 0.075, 0.05], 0.028), 0.03); }
    : (x, y, z) => { let d = ell(x, y, z, 0.075, 0, 0, 0.095, 0.09, 0.042); d = smin(d, cap(x, y, z, [-0.03, 0, 0], [0.03, 0, 0], 0.052), 0.05);
      for (const [a, l, b] of [[-0.42, 0.115, -0.062], [-0.13, 0.15, -0.024], [0.13, 0.155, 0.018], [0.4, 0.135, 0.056]]) d = smin(d, cap(x, y, z, [0.13, b, 0], [0.145 + Math.cos(a) * l, b + Math.sin(a) * l, kind === 'palm' ? 0.012 : -0.028], 0.029, 0.024), 0.022);
      return smin(d, cap(x, y, z, [0.02, 0.06, 0.012], [0.1, 0.165, 0.025], 0.032, 0.026), 0.03); };
  return sculpt(F, [-0.1, -0.2, -0.13], [0.36, 0.25, 0.13], 0.0115, (x, y, z) => blend(SKIN, SKIN_WARM, kind !== 'fist' && x > 0.24 ? 0.4 : 0.12));
}

const digit = (c, x, y, h) => { c.save(); c.translate(x, y); c.scale(h / 38, h / 38); c.beginPath(); c.moveTo(-8, -12); c.lineTo(0, -19); c.lineTo(6, -19); c.lineTo(6, 19); c.lineTo(-3, 19); c.lineTo(-3, -9); c.lineTo(-8, -5); c.closePath(); c.fill(); c.restore(); };

function shirt() {
  // Loft from hem to collar. Rows: height, half-width, half-depth, forward shift
  const rows = [[-0.2, 0.4, 0.315, 0], [-0.12, 0.392, 0.305, 0], [0.1, 0.35, 0.27, 0.01], [0.35, 0.36, 0.275, 0.02], [0.6, 0.4, 0.29, 0.03], [0.82, 0.43, 0.285, 0.02], [0.96, 0.425, 0.25, 0], [1.05, 0.37, 0.215, -0.01], [1.12, 0.27, 0.19, -0.015], [1.17, 0.195, 0.175, -0.015], [1.2, 0.172, 0.165, -0.01], [1.205, 0.15, 0.145, -0.01], [1.17, 0.14, 0.135, -0.01]];
  const S = 56, R = 60, pos = [], uv = [], ix = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i <= R; i++) {
    const f = (i / R) * (rows.length - 1), k = Math.min(rows.length - 2, Math.floor(f)), t = f - k, g = (q) => cr((rows[k - 1] || rows[k])[q], rows[k][q], rows[k + 1][q], (rows[k + 2] || rows[k + 1])[q], t), [y, a, b, s] = [g(0), g(1), g(2), g(3)];
    for (let j = 0; j <= S; j++) {
      const A = (j / S) * TAU, c = Math.cos(A), sn = Math.sin(A), e = 0.86, x = Math.sign(c) * Math.pow(Math.abs(c), e) * a, z = Math.sign(sn) * Math.pow(Math.abs(sn), e) * b + s;
      const fold = 0.007 * Math.sin(A * 7 + y * 9) * Math.sin(y * 7 + 1) * clamp(1 - y) + 0.006 * Math.sin(A * 13) * clamp((0.05 - y) * 5), v = clamp((y - 0.7) / 0.5);
      pos.push(x * (1 + fold * 3), y - 0.055 * v * v * Math.max(0, sn) * clamp((y - 1.1) * 12), z * (1 + fold * 4)); uv.push(1 - j / S, (y + 0.2) / 1.41);
      if (i < R && j < S) { const p = i * (S + 1) + j, q = p + S + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const W = 1536, H = 1024, front = W * 0.75;
  const map = tex(W, H, (c) => {
    c.fillStyle = RED; c.fillRect(0, 0, W, H);
    // Tonal pinstripe, like a proper kit
    c.globalAlpha = 0.16; c.fillStyle = '#6d0610'; for (let x = 0; x < W; x += 32) c.fillRect(x, 0, 12, H); c.globalAlpha = 1;
    // Side panels and hem
    c.fillStyle = RED_D; for (const x of [0, W / 2, W]) c.fillRect(x - 34, 230, 68, H); c.fillStyle = '#fff4ea'; c.fillRect(0, H - 16, W, 7);
    for (const x of [W / 2 - 34, W / 2 + 32, 34, W - 36]) { c.globalAlpha = 0.7; c.fillRect(x - 1, 230, 3, H); } c.globalAlpha = 1;
    // V-neck
    c.fillStyle = '#8f5136'; c.beginPath(); c.moveTo(front - 128, 0); c.lineTo(front, 176); c.lineTo(front + 128, 0); c.fill();
    c.strokeStyle = '#fff4ea'; c.lineWidth = 27; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(front - 142, -12); c.lineTo(front, 184); c.lineTo(front + 142, -12); c.stroke(); c.fillStyle = '#fff4ea'; c.fillRect(0, 0, front - 118, 30); c.fillRect(front + 118, 0, W, 30);
    c.fillStyle = '#fff8f0'; digit(c, front - 60, 500, 268); digit(c, front + 74, 500, 268); digit(c, W * 0.25 - 80, 420, 350); digit(c, W * 0.25 + 96, 420, 350);
  });
  const m = new T.Mesh(g, cloth({ map, side: T.DoubleSide }, [22, 18])); m.castShadow = m.receiveShadow = true; return m;
}

/** Two-bone IK in the pose plane, then lifted into depth. */
function bend(S, H, l1, l2, k) {
  const dx = H.x - S.x, dy = H.y - S.y, d = Math.max(1, len(dx, dy)), D = Math.min(d, l1 + l2 - 0.5), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * k, s = d / D;
  return { x: S.x + (dx / d) * a * s + (dy / d) * h, y: S.y + (dy / d) * a * s - (dx / d) * h };
}

export function makeHero() {
  const root = new T.Group(), look = { hair: HAIR };
  const head = new T.Group(), H = headParts(look), hair = curls(look); H.g.add(hair); head.add(H.g); root.add(head); H.g.scale.setScalar(1.16);
  const body = new T.Group(), top = shirt(); body.add(top); root.add(body);
  const pelvis = new T.Mesh(new T.SphereGeometry(1, 28, 18), cloth({ color: RED })); pelvis.scale.set(0.352, 0.29, 0.272); root.add(pelvis);
  const red = cloth({ color: RED }, [10, 20]), skin = skinMat({ vertexColors: false, color: SKIN }), white = cloth({ color: '#fbf5ee' }, [10, 3]), sockM = cloth({ color: RED }, [8, 26]);
  const shortTex = tex(512, 256, (c) => { c.fillStyle = RED; c.fillRect(0, 0, 512, 256); c.fillStyle = '#fff4ea'; c.fillRect(0, 0, 512, 15); c.fillStyle = '#fff8f0'; c.save(); c.translate(512, 0); c.scale(-1, 1); digit(c, 226, 78, 74); digit(c, 256, 78, 74); c.restore(); });
  const plainShort = tex(64, 256, (c) => { c.fillStyle = RED; c.fillRect(0, 0, 64, 256); c.fillStyle = '#fff4ea'; c.fillRect(0, 0, 64, 15); });
  const bg = once('boot', boot), bm = phys({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const HG = { open: once('open', () => handGeo('open')), fist: once('fist', () => handGeo('fist')), palm: once('palm', () => handGeo('palm')) };
  const side = (near) => {
    const s = {
      leg: new Limb(30, 18, prof([0, 0.2], [0.18, 0.19], [0.38, 0.155], [0.6, 0.16], [0.88, 0.1], [1, 0.1]), skin),
      sock: new Limb(26, 18, prof([0, 0.158], [0.12, 0.176], [0.32, 0.182], [0.75, 0.125], [1, 0.118]), sockM),
      cuff: new Limb(6, 18, prof([0, 0.168], [0.3, 0.19], [0.7, 0.192], [1, 0.178]), white),
      short: new Limb(16, 26, prof([0, 0.13], [0.25, 0.235], [0.55, 0.272], [1, 0.315]), cloth({ map: near ? shortTex : plainShort, side: T.DoubleSide }, [10, 6]), { flat: 0.96 }),
      arm: new Limb(30, 18, prof([0, 0.178], [0.06, 0.18], [0.3, 0.165], [0.5, 0.138], [0.62, 0.135], [0.94, 0.102], [1, 0.098]), red),
      band: new Limb(4, 18, prof([0, 0.104], [0.3, 0.113], [0.7, 0.113], [1, 0.106]), white),
      strap: near ? new Limb(6, 18, prof([0, 0.168], [0.3, 0.176], [0.7, 0.174], [1, 0.166]), cloth({ color: '#efe9ee' }, [6, 3])) : null,
      cap: new T.Mesh(new T.SphereGeometry(0.171, 20, 14), red), boot: new T.Mesh(bg, bm), hand: new T.Mesh(HG.open, skinMat()), kind: 'open',
    };
    for (const k of ['leg', 'sock', 'cuff', 'short', 'arm', 'band', 'strap']) if (s[k]) root.add(s[k].mesh);
    root.add(s.boot, s.hand, s.cap); return s;
  };
  const neck = new Limb(8, 18, prof([0, 0.17], [0.5, 0.152], [1, 0.16]), skin); root.add(neck.mesh);
  const near = side(true), far = side(false);
  root.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !o.userData.noShadow; } });
  const w = (p, z, o) => (o || new V3()).set(p.x * U, -p.y * U, z);
  const q = new T.Quaternion(), e = new T.Euler(), xAxis = new V3(1, 0, 0), dir = new V3();

  function update(p, f, { lag = { x: 0, y: 0 }, grip = {} } = {}) {
    const Tq = torso(p.hip, p.lean, p.yaw), th = p.yaw * 1.22; // body heading, 0 = facing us
    const hip = w({ x: p.hip.x, y: p.hip.y }, 0);
    body.position.copy(hip); body.rotation.set(0, 0, 0); body.rotateZ(-p.lean); body.rotateY(th);
    pelvis.position.set(hip.x, hip.y - 0.06, 0); pelvis.rotation.set(0, th, 0);
    for (const [s, sg, foot, hand, sh] of [[near, 1, p.near, p.nearHand, Tq.near], [far, -1, p.far, p.farHand, Tq.far]]) {
      // Legs
      const hz = sg * 0.17 * Math.sin(th), hipJ = { x: p.hip.x - sg * 17 * Math.cos(th), y: p.hip.y + 6 }, kn = bend(hipJ, foot, 84, 80, 1);
      const fz = sg * (0.05 + 0.1 * Math.sin(th)) + (foot.z || 0), a = w(hipJ, hz), b = w(kn, lerp(hz, fz, 0.5) + sg * 0.02), c = w(foot, fz);
      s.leg.set(a, b, c, 0.2, 1); s.sock.set(a, b, c, 0.665, 0.985); s.cuff.set(a, b, c, 0.645, 0.7); s.strap?.set(a, b, c, 0.55, 0.61);
      const hem = b.clone().sub(a).multiplyScalar(0.36).add(a); s.short.set(a.clone().add(new V3(0, 0.05, 0)), hem, a.clone().lerp(b, 0.76));
      s.boot.position.copy(c); s.boot.rotation.set(0, lerp(0.42, 0.06, clamp(p.yaw)) * -sg * (sg > 0 ? -1 : 1) * 0 + lerp(sg > 0 ? -0.7 : -0.25, 0, clamp(p.yaw * 1.6)), -foot.r);
      // Arms
      const shz = sg * Math.sqrt(Math.max(0, 0.36 ** 2 - (Math.abs(sh.x - (p.hip.x + Math.sin(p.lean) * 103)) * U) ** 2)) * (p.yaw > 0.02 ? 1 : 0) * clamp(p.yaw * 2.2), el = bend(sh, hand, 60, 56, hand.k);
      const hndz = hand.z ?? shz * 0.82 + 0.06, A = w(sh, shz * 0.86), B = w(el, lerp(shz, hndz, 0.5) + sg * 0.07 * p.yaw), C = w(hand, hndz);
      s.cap.position.copy(A); s.arm.set(A, B, C); s.band.set(A, B, C, 0.915, 0.975);
      s.hand.position.copy(C); dir.subVectors(C, B).normalize();
      const g = grip[sg > 0 ? 'near' : 'far'], kind = g ? 'palm' : p.yaw < 0.5 || hand.open ? 'open' : 'fist';
      if (kind !== s.kind) { s.kind = kind; s.hand.geometry = HG[kind]; }
      if (g) { s.hand.quaternion.setFromUnitVectors(xAxis, new V3(sg > 0 ? -1 : 1, 0.12, 0.25).normalize()); s.hand.rotateX(sg > 0 ? -Math.PI / 2 : Math.PI / 2); }
      else { s.hand.quaternion.setFromUnitVectors(xAxis, dir); if (kind === 'open') { s.hand.rotateX(sg > 0 ? Math.PI : 0); } }
    }
    // Head
    const hc = w({ x: Tq.neck.x + 5 * p.head.yaw + Math.sin(p.lean) * 30, y: Tq.neck.y - 52 }, 0);
    { const nb = w(Tq.neck, 0), top = hc.clone().add(new V3(-0.05 * Math.sin(p.head.yaw), -0.36, -0.06)); nb.y -= 0.12; neck.set(nb, nb.clone().lerp(top, 0.5), top); }
    head.position.copy(hc); e.set(-0.02, p.head.yaw * 0.98, 0, 'YXZ'); head.rotation.set(0, 0, -p.head.tilt); head.children[0].rotation.copy(e); head.children[0].rotation.x = -0.03;
    hair.rotation.z = -lag.x * 0.012; hair.position.y = -lag.y * 0.0022; hair.scale.set(1 + lag.y * 0.002, 1 - lag.y * 0.003, 1);
    H.eyes.forEach((y, i) => {
      y.ball.rotation.set(f.look.y * 0.35, f.look.x * 0.55 * (1 - 0.35 * p.head.yaw), 0);
      const o = clamp(f.open, 0, 1.25); y.up.rotation.x = lerp(0.3, -0.66, o); y.lo.rotation.x = lerp(0.34, 0.66, clamp(o));
    });
    H.brows.forEach((b, i) => { b.position.y = 0.15 + f.brow * 0.035; b.rotation.z = (i ? 1 : -1) * (-0.06 + f.brow * 0.07); });
    H.paintMouth(f.mouth);
  }
  return { root, update, near, far, head: H.g };
}
