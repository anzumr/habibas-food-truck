import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, hash, lerp } from '../util.js';
import { blend, cap, ell, sculpt, smin } from './sdf.js';
import { phys } from './hero.js';
import { tex } from './tex.js';

const V3 = T.Vector3, D = new T.Object3D();
/** Lumpy blob for chicken, falafel, tomato chunks. */
function lump(seed, detail = 2, amp = 0.22) {
  const raw = new T.IcosahedronGeometry(1, detail); raw.deleteAttribute('uv'); raw.deleteAttribute('normal'); const g = mergeVertices(raw, 1e-4), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 3.7 + seed * 2) + 0.5 * Math.sin(v.z * 6.3 + v.x * 4 + seed); v.multiplyScalar(1 + amp * n); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const inst = (geo, mat, list, colors) => {
  const m = new T.InstancedMesh(geo, mat, list.length), c = new T.Color();
  list.forEach((o, i) => { D.position.set(...o.p); D.rotation.set(...(o.r || [0, 0, 0])); D.scale.set(...(o.s?.length ? o.s : [o.s || 1, o.s || 1, o.s || 1])); D.updateMatrix(); m.setMatrixAt(i, D.matrix); if (colors) m.setColorAt(i, c.set(colors[i % colors.length])); });
  m.receiveShadow = true; m.castShadow = list.length < 100; return m;
};

export const sauceMat = (color) => phys({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.2 });
export const GREEN = '#35c27d', WHITE = '#fff6e6', REDS = '#c9101c';

const mound = (x, z) => 0.05 + 0.3 * Math.exp(-(((x - 0.05) / 0.42) ** 2) - (z / 0.4) ** 2);
/** Height of the food at a point on the plate, for laying sauce. */
export const foodHeight = (x, z) => 0.15 + mound(x + 0.14, z) * 1.02 + (x > 0.1 ? 0.02 : 0);
/** The oval plate. setSauce(0..1) runs the squirt. Origin sits at the plate's underside. */
export function makePlatter() {
  const g = new T.Group();
  const prof = [[0, 0], [0.42, 0], [0.47, 0.02], [0.6, 0.055], [0.76, 0.105], [0.785, 0.118], [0.775, 0.13], [0.74, 0.122], [0.58, 0.075], [0.45, 0.042], [0, 0.036]].map(([x, y]) => new T.Vector2(x, y));
  const plate = new T.Mesh(new T.LatheGeometry(prof, 64), phys({ color: '#fbfaf7', roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1 })); plate.castShadow = plate.receiveShadow = true;
  const food = new T.Group(); g.add(plate, food); g.scale.set(1.04, 1.04, 0.84);
  // Rice: a bed plus loose grains
  const bed = sculpt((x, y, z) => Math.max(ell(x, y, z, 0.22, 0.06, 0, 0.42, 0.23, 0.5) + 0.012 * Math.sin(x * 60) * Math.sin(z * 57 + x * 20) * Math.sin(y * 50), 0.07 - y), [-0.3, 0.02, -0.6], [0.72, 0.36, 0.6], 0.024, (x, y, z) => blend('#e08f00', '#ffb51f', 0.5 + 0.5 * Math.sin(x * 71) * Math.sin(z * 67)));
  const bm = new T.Mesh(bed, phys({ vertexColors: true, roughness: 0.62, sheen: 0.4, sheenColor: new T.Color('#ffdf80') })); bm.castShadow = bm.receiveShadow = true; food.add(bm);
  const grains = []; for (let i = 0; i < 620; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i * 3)) * 0.98, x = 0.22 + Math.cos(a) * r * 0.42, z = Math.sin(a) * r * 0.5, y = 0.04 + 0.25 * Math.sqrt(Math.max(0, 1 - r * r)); grains.push({ p: [x, y + 0.004, z], r: [hash(i * 5) * 0.9 - 0.45, hash(i * 7) * TAU, hash(i * 9) * 0.9 - 0.45], s: 0.85 + hash(i * 11) * 0.4 }); }
  const grain = new T.CapsuleGeometry(0.0085, 0.052, 2, 5); grain.rotateZ(Math.PI / 2); food.add(inst(grain, phys({ roughness: 0.4, clearcoat: 0.3 }), grains, ['#ffb000', '#f29a00', '#ffc22e', '#e68a00']));
  // Lettuce
  const lf = new T.PlaneGeometry(0.34, 0.24, 14, 10), lp = lf.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i), e = Math.max(Math.abs(x) / 0.17, Math.abs(y) / 0.12); lp.setZ(i, 0.045 * e * e * Math.sin(x * 48 + y * 30) + 0.05 * e * e); } lf.computeVertexNormals(); lf.rotateX(-Math.PI / 2);
  const leaves = []; for (let i = 0; i < 26; i++) { const a = lerp(1.9, 4.6, hash(i * 2.3)), r = 0.34 + 0.24 * hash(i * 5); leaves.push({ p: [Math.cos(a) * r - 0.02, 0.13 + 0.08 * hash(i * 7), Math.sin(a) * r * 0.94], r: [hash(i) - 0.5, hash(i * 3) * TAU, hash(i * 4) - 0.5], s: 0.7 + 0.4 * hash(i * 6) }); }
  food.add(inst(lf, phys({ side: T.DoubleSide, roughness: 0.42, clearcoat: 0.35, sheen: 0.3, sheenColor: new T.Color('#e8ff9a') }), leaves, ['#8fd13f', '#b9e868', '#6fb92f', '#d8f29a']));
  // Tomato slices
  const ts = tex(128, 128, (c) => { c.fillStyle = '#c81d14'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ec4a35'; c.beginPath(); c.arc(64, 64, 57, 0, TAU); c.fill(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.save(); c.translate(64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32); c.rotate(a); c.fillStyle = '#ff9a6a'; c.beginPath(); c.ellipse(0, 0, 17, 11, 0, 0, TAU); c.fill(); c.fillStyle = '#ffe6ae'; for (let q = 0; q < 5; q++) c.fillRect(-10 + q * 5, -4 + (q % 2) * 6, 3, 4); c.restore(); } });
  const tm = phys({ map: ts, roughness: 0.18, clearcoat: 0.8 }), rind = phys({ color: '#d32217', roughness: 0.2, clearcoat: 1 }), tg = new T.CylinderGeometry(0.145, 0.145, 0.035, 28); 
  for (const [x, y, z, rx, rz] of [[-0.55, 0.17, 0.2, 0.35, 0.35], [-0.47, 0.15, 0.4, 0.5, 0.2], [-0.62, 0.17, -0.02, 0.15, 0.45]]) { const m = new T.Mesh(tg, [rind, tm, tm]); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; food.add(m); }
  // Chicken, charred at the edges
  const ch = []; for (let i = 0; i < 78; i++) { const a = hash(i * 1.7) * TAU, r = Math.sqrt(hash(i * 3.1)) * 0.36, x = -0.14 + Math.cos(a) * r, z = Math.sin(a) * r * 1.15 + 0.04; ch.push({ p: [x, 0.13 + mound(x + 0.14, z) * 0.92 * (0.75 + 0.3 * hash(i * 5)), z], r: [hash(i) * 6, hash(i * 7) * 6, hash(i * 9) * 6], s: [0.062 + 0.026 * hash(i), 0.036 + 0.014 * hash(i * 2), 0.046 + 0.018 * hash(i * 4)] }); }
  food.add(inst(lump(2, 2, 0.2), phys({ roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 }), ch, ['#c8763a', '#dd9650', '#a9582a', '#e6ab66', '#8a431d', '#cf8342']));
  // Falafel
  const ff = lump(7, 4, 0.045), fp = ff.attributes.position; for (let i = 0; i < fp.count; i++) { const k = 1 + 0.05 * (hash(Math.round(fp.getX(i) * 40) * 7 + Math.round(fp.getY(i) * 40) * 13 + Math.round(fp.getZ(i) * 40)) - 0.5); fp.setXYZ(i, fp.getX(i) * k, fp.getY(i) * k, fp.getZ(i) * k); } ff.computeVertexNormals();
  food.add(inst(ff, phys({ roughness: 0.75 }), [[-0.32, 0.17, 0.52], [-0.12, 0.16, 0.58], [-0.23, 0.29, 0.47]].map((p, i) => ({ p, r: [i, i * 2, 0], s: [0.115, 0.095, 0.115] })), ['#7a441d', '#6a3816', '#86502a']));
  // Sauces, laid along the food's own height
  const hgt = foodHeight;
  const drizzle = (n, z0, amp, col, r, seed) => {
    const pts = []; for (let i = 0; i <= n; i++) { const x = lerp(-0.44, 0.5, i / n), z = z0 + (i % 2 ? amp : -amp) * (0.8 + 0.3 * hash(i + seed)); pts.push(new V3(x, hgt(x, z) + 0.022, z)); }
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal'), geo = new T.TubeGeometry(curve, 220, r, 8), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) - Math.max(0, 0) + 0.004 * Math.sin(x * 60)); }
    const m = new T.Mesh(geo, sauceMat(col)); m.castShadow = true; food.add(m); return (k) => { m.visible = k > 0.001; geo.setDrawRange(0, Math.floor(k * 220) * 8 * 6); };
  };
  const w = drizzle(9, 0.06, 0.27, WHITE, 0.024, 3), gr = drizzle(12, 0.0, 0.3, GREEN, 0.029, 9);
  return { root: g, food, setSauce: (k) => { w(clamp(k * 2.4)); gr(clamp(k * 1.7 - 0.7)); } };
}

/** Squeeze bottle, nozzle tip at the origin, body rising up +y. */
export function makeBottle(color, s = 1) {
  const g = new T.Group(), L = (pts) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 36);
  const body = new T.Mesh(L([[0, 0.7], [0.27, 0.7], [0.31, 0.75], [0.325, 0.9], [0.325, 1.75], [0.31, 1.95], [0.24, 2.05], [0, 2.07]]), phys({ color: '#ffffff', transparent: true, opacity: 0.32, roughness: 0.12, clearcoat: 1, side: T.DoubleSide, depthWrite: false })); body.renderOrder = 3;
  const fill = new T.Mesh(L([[0, 0.72], [0.27, 0.72], [0.3, 0.78], [0.3, 1.62], [0.26, 1.64], [0, 1.64]]), sauceMat(color));
  const cone = new T.Mesh(L([[0.022, 0], [0.05, 0.0], [0.155, 0.5], [0.165, 0.54]]), phys({ color, roughness: 0.3, clearcoat: 0.6, side: T.DoubleSide }));
  const collar = new T.Mesh(L([[0.16, 0.5], [0.29, 0.52], [0.3, 0.56], [0.3, 0.7], [0.28, 0.73], [0, 0.73]]), phys({ color: '#fdfbf6', roughness: 0.35, clearcoat: 0.5 }));
  g.add(fill, cone, collar, body); g.scale.setScalar(s); [fill, cone, collar].forEach((m) => (m.castShadow = true)); g.userData.squeeze = (k) => { body.scale.x = fill.scale.x = 1 - 0.12 * k; }; return g;
}
/** The spit turning in the window. */
export function makeSpit() {
  const f = (x, y, z) => { const a = Math.atan2(z, x), r = lerp(0.26, 0.4, clamp((y + 0.75) / 1.5)); return Math.max(Math.hypot(x, z) - r - 0.022 * Math.sin(y * 34 + 2 * Math.sin(a * 3)) * Math.sin(a * 5 + y * 11) - 0.012 * Math.sin(a * 13 + y * 47), Math.abs(y) - 0.76) ; };
  const g = sculpt(f, [-0.5, -0.85, -0.5], [0.5, 0.85, 0.5], 0.03, (x, y, z) => { const n = Math.sin(Math.atan2(z, x) * 7 + y * 21) * Math.sin(y * 33 + x * 9); return blend('#a9541f', n > 0 ? '#e6a45a' : '#6f2f10', Math.abs(n)); });
  const m = new T.Mesh(g, phys({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, emissive: '#7a2606', emissiveIntensity: 0.35 })), r = new T.Group(); r.add(m);
  const rod = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 2.1, 10), phys({ color: '#ccd3da', metalness: 1, roughness: 0.25 })); r.add(rod); return r;
}
